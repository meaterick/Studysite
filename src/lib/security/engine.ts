import "server-only";
import { getMeta, setMeta } from "../db";
import { audit } from "./audit";
import { EDGE_SIGNALS, kindDef, THREAT_FAMILIES, type IncidentSeverity, type SecurityKind, type SignalWeight, type ThreatFamily } from "./catalog";
import type { SecurityContext } from "./context";
import { logSecurityEvent } from "./events";
import { upsertIncident, type IncidentEvidence, type Suggestion } from "./incidents";
import { isBannableIp, normalizeIp } from "./ip";
import { blockMinutes, formatExpiry, formatMinutes, policyConfig, type PolicyConfig } from "./policy";
import { activeIpRule, autoBlockStrikes, ipEnforcementEnabled, saveIpRule } from "./rules";
import { isRecentAdminIp } from "./sessions";

// 위험 점수 엔진. 대상(IP 또는 계정)마다 계열별 점수를 메모리에 두고 반감기(10분)로 줄여 간다.
// 신호가 오면 점수를 더하고, 감시 기준을 넘으면 사건을 열고, 차단 기준을 넘으면 정책대로 자동 차단한다.
// 재범이면 차단 기간을 늘리고(15분→1시간→6시간→1일→7일), 자동으로 끝낼 수 없는 경우만 운영자 확인을 요청한다.
// 요청 경로에서 DB를 쓰는 것은 상태가 바뀔 때(감시 시작·차단)와 30초마다 한 번의 사건 갱신뿐이다.

type ActorState = "clear" | "watch" | "blocked" | "review";
interface Actor {
  subject: string;
  ip: string;
  userId: string;
  fam: Partial<Record<ThreatFamily, number>>;
  at: number;
  first: number;
  last: number;
  hits: number;
  paths: string[];
  state: ActorState;
  peak: number;
  syncedAt: number;
  /** 확인 요청을 낸 이유. 이유가 같으면 다시 묻지 않고, 바뀌면(정책 전환·차단 재개 등) 다시 판단한다. */
  reviewKey?: string;
  reviewedAt?: number;
}
interface Engine { actors: Map<string, Actor>; loaded: boolean; dirty: boolean }

const MAX_ACTORS = 5000;
const MAX_PATHS = 16;
const SYNC_MS = 30_000;
/** 확인 대기 중인 대상을 다시 판단하는 간격(정책·허용 목록·관리자 IP가 바뀌었는지). */
const REVIEW_RECHECK_MS = 30_000;
const STATE_KEY = "security_engine_state";

const holder = globalThis as unknown as { __aegisEngine?: Engine };
function engine(): Engine {
  const e = (holder.__aegisEngine ??= { actors: new Map(), loaded: false, dirty: false });
  if (!e.loaded) {
    e.loaded = true;
    try { restore(e); } catch { /* 이전 상태를 못 읽어도 새로 시작한다 */ }
  }
  return e;
}

function decay(actor: Actor, now: number, halfLifeMs: number): void {
  const elapsed = now - actor.at;
  if (elapsed <= 0) return;
  const factor = Math.pow(0.5, elapsed / halfLifeMs);
  for (const key of Object.keys(actor.fam) as ThreatFamily[]) {
    const v = (actor.fam[key] ?? 0) * factor;
    if (v < 0.5) delete actor.fam[key];
    else actor.fam[key] = v;
  }
  actor.at = now;
}

/** 위험 점수 = 도구 신호 합 + min(soft 신호 합, softCap). 계정 대상(IP 없음)은 차단하지 않으므로 soft 상한을 두지 않는다. */
function total(actor: Actor, config: PolicyConfig): number {
  let hard = 0, soft = 0;
  for (const [family, value] of Object.entries(actor.fam) as [ThreatFamily, number][]) {
    const capped = Math.min(value, config.caps[family] ?? Infinity);
    if (THREAT_FAMILIES[family]?.soft) soft += capped;
    else hard += capped;
  }
  return hard + (actor.ip ? Math.min(soft, config.softCap) : soft);
}

function topFamily(actor: Actor): ThreatFamily {
  let best: ThreatFamily = "probe", max = -1;
  for (const [family, value] of Object.entries(actor.fam) as [ThreatFamily, number][]) if (value > max) { best = family; max = value; }
  return best;
}

function evidence(actor: Actor): IncidentEvidence {
  const families: IncidentEvidence["families"] = {};
  for (const [family, value] of Object.entries(actor.fam) as [ThreatFamily, number][]) families[family] = Math.round(value);
  return { families, paths: actor.paths.slice(-12), hits: actor.hits };
}

function severityFor(actor: Actor, blocked: boolean): IncidentSeverity {
  const family = topFamily(actor);
  if (family === "probe" || family === "access" || family === "ssh" || (blocked && family !== "scan" && family !== "flood")) return "high";
  return "warning";
}

function evict(e: Engine, now: number, config: PolicyConfig): void {
  if (e.actors.size <= MAX_ACTORS) return;
  const ranked = [...e.actors.values()].map((a) => { decay(a, now, config.halfLifeMs); return a; })
    .sort((a, b) => total(a, config) - total(b, config) || a.last - b.last);
  for (const a of ranked.slice(0, Math.ceil(MAX_ACTORS * 0.2))) {
    if (a.state === "blocked" || a.state === "review") continue;
    e.actors.delete(a.subject);
  }
}

function subjectFor(signal: SignalWeight, context: SecurityContext): { subject: string; ip: string; userId: string } | null {
  const ip = normalizeIp(context.ip);
  if (ip && isBannableIp(ip)) return { subject: `ip:${ip}`, ip, userId: "" };
  // IP를 알 수 없는 계정 신호(서버 액션 요청 한도·권한 위반)는 계정 단위로 센다.
  if (context.userId && (signal.family === "abuse" || signal.family === "access")) return { subject: `user:${context.userId}`, ip: "", userId: context.userId };
  return null;
}

/** 유도됐을 수 있는 요청은 원래 가중치 그대로 '유도 요청'(soft) 계열로 옮긴다. */
function induce(signal: SignalWeight, context: SecurityContext): SignalWeight {
  return context.induced ? { ...signal, family: "induced" } : signal;
}

/** 보안 기록 종류에 정해진 가중치로 점수를 더한다(signals.ts가 기록과 함께 부른다). */
export function observeKind(kind: SecurityKind, context: SecurityContext): void {
  const signal = kindDef(kind)?.signal;
  if (!signal || context.skipDetection) return;
  observeSignal(induce(signal, context), context);
  // 권한 위반·요청 한도 초과는 IP와 별도로 계정에도 쌓는다(공유 IP 뒤의 계정 남용을 잡는다).
  if (!context.induced && context.userId && (signal.family === "access" || signal.family === "abuse") && normalizeIp(context.ip)) {
    observeSignal(signal, { ...context, ip: "" });
  }
}

export function observeEdge(type: keyof typeof EDGE_SIGNALS, context: SecurityContext): void {
  observeSignal(induce(EDGE_SIGNALS[type], context), context);
}

export function observeSignal(signal: SignalWeight, context: SecurityContext): void {
  const who = subjectFor(signal, context);
  if (!who) return;
  const e = engine();
  const config = policyConfig();
  const now = Date.now();
  let actor = e.actors.get(who.subject);
  const rule = who.ip ? activeIpRule(who.ip) : undefined;
  if (rule?.mode === "deny" && ipEnforcementEnabled()) {
    // 이미 차단된 IP의 신호는 점수에 넣지 않는다(거절 기록은 gate가 남긴다).
    if (actor) actor.last = now;
    return;
  }
  if (!actor) {
    actor = { ...who, fam: {}, at: now, first: now, last: now, hits: 0, paths: [], state: "clear", peak: 0, syncedAt: 0 };
    e.actors.set(who.subject, actor);
    evict(e, now, config);
  }
  decay(actor, now, config.halfLifeMs);
  if (actor.state === "blocked") actor.state = "watch"; // 차단이 끝난 뒤 다시 온 신호: 재범 단계로 다시 판단한다.
  const path = context.path ? context.path.slice(0, 200) : "";
  const novel = !!path && !actor.paths.includes(path);
  if (novel) {
    actor.paths.push(path);
    if (actor.paths.length > MAX_PATHS) actor.paths.shift();
  }
  // 늦게 읽은 신호(서버 로그 등)는 실제로 생긴 시각부터 반감기만큼 줄여서 더한다.
  const age = context.signalAt ? Math.max(0, now - context.signalAt) : 0;
  const weight = (signal.weight + (novel ? signal.novel ?? 0 : 0)) * (age ? Math.pow(0.5, age / config.halfLifeMs) : 1);
  actor.fam[signal.family] = (actor.fam[signal.family] ?? 0) + weight;
  actor.hits++;
  actor.last = now;
  e.dirty = true;
  const score = total(actor, config);
  actor.peak = Math.max(actor.peak, score);

  // 확인 대기 중이라도 기준을 넘으면 30초마다 다시 판단한다. 감시만→균형 전환이나 차단 적용 재개처럼
  // 자동 차단을 막던 이유가 사라졌으면 그때 차단하고, 이유가 그대로면 운영자에게 다시 묻지 않는다.
  if (score >= config.block && (actor.state !== "review" || now - (actor.reviewedAt ?? 0) >= REVIEW_RECHECK_MS)) {
    respond(actor, score, config, rule?.mode === "allow");
  } else if (score >= config.watch && actor.state === "clear") {
    actor.state = "watch";
    sync(actor, score, { status: "active" });
    logSecurityEvent("threat_detected", { ip: actor.ip, userId: actor.userId, detail: `${THREAT_FAMILIES[topFamily(actor)].label} · 위험 점수 ${Math.round(score)}` });
  } else if (actor.state !== "clear" && now - actor.syncedAt >= SYNC_MS) {
    sync(actor, score, {});
  }
}

function sync(actor: Actor, score: number, extra: { status?: "active" | "contained"; response?: string; needsReview?: boolean; reviewReason?: string; suggestion?: Suggestion; severity?: IncidentSeverity }): void {
  try {
    const family = topFamily(actor);
    upsertIncident({
      subject: actor.subject, ip: actor.ip, userId: actor.userId, family,
      title: actor.userId ? `계정의 ${THREAT_FAMILIES[family].short} 반복` : THREAT_FAMILIES[family].label,
      severity: extra.severity ?? severityFor(actor, extra.status === "contained"), score, signals: actor.hits, evidence: evidence(actor),
      status: extra.status, response: extra.response, needsReview: extra.needsReview, reviewReason: extra.reviewReason, suggestion: extra.suggestion,
    });
    actor.syncedAt = Date.now();
  } catch {
    // 사건 저장 실패는 다음 신호에서 다시 시도한다.
  }
}

function requestReview(actor: Actor, score: number, key: string, reason: string, suggestion: Suggestion): void {
  if (actor.state === "review" && actor.reviewKey === key) {
    // 같은 이유로는 다시 묻지 않는다(운영자가 '확인'한 뒤 같은 요청이 되살아나지 않게).
    if (Date.now() - actor.syncedAt >= SYNC_MS) sync(actor, score, {});
    return;
  }
  actor.state = "review";
  actor.reviewKey = key;
  sync(actor, score, { needsReview: true, reviewReason: reason, suggestion });
  audit("system", "auto_review", actor.ip || actor.subject, reason);
}

function respond(actor: Actor, score: number, config: PolicyConfig, allowlisted: boolean): void {
  actor.reviewedAt = Date.now();
  if (!actor.ip) {
    requestReview(actor, score, "account", "IP 차단으로 막을 수 없는 계정 단위 반복입니다. 정상 이용인지 확인하고 필요하면 이 계정의 세션을 끊으십시오.", "revoke_sessions");
    return;
  }
  if (allowlisted) {
    requestReview(actor, score, "allowlisted", "허용 목록에 있는 IP라 자동 차단하지 않았습니다. 허용을 유지할지 확인하십시오.", "block");
    return;
  }
  if (!config.autoBlock || !ipEnforcementEnabled()) {
    requestReview(actor, score, config.autoBlock ? "enforcement-off" : "monitor", config.autoBlock ? "IP 차단 적용이 꺼져 있어(SECURITY_IP_ENFORCEMENT=0) 자동 차단하지 않았습니다." : "감시만 정책이라 자동 차단하지 않았습니다. 차단할지 결정하십시오.", "block");
    return;
  }
  if (isRecentAdminIp(actor.ip)) {
    // 운영자가 쓰는 회선(사무실 NAT 등)을 막아 운영자가 갇히는 일을 막는다.
    requestReview(actor, score, "admin-ip", "최근 24시간 안에 관리자 세션이 쓴 IP라 자동 차단하지 않았습니다. 같은 회선의 다른 사용자인지 확인하십시오.", "block");
    return;
  }
  const strikes = autoBlockStrikes(actor.ip);
  const minutes = blockMinutes(config, strikes);
  const family = topFamily(actor);
  const reason = `${THREAT_FAMILIES[family].label} · 위험 점수 ${Math.round(score)}/${config.block}${strikes ? ` · 재범 ${strikes + 1}회째` : ""}`;
  try {
    const saved = saveIpRule({ ip: actor.ip, mode: "deny", source: "auto", actorId: "system", reason, minutes });
    if (saved.rule.mode !== "deny") {
      requestReview(actor, score, "operator-rule", "운영자가 정한 규칙이 있어 자동 차단하지 않았습니다.", "block");
      return;
    }
    actor.state = "blocked";
    actor.reviewKey = undefined;
    const response = `자동 차단 ${formatMinutes(minutes)}${strikes ? ` (재범 ${strikes + 1}회째, 기간 연장)` : ""} · ${formatExpiry(saved.rule.expires_at)}`;
    sync(actor, score, { status: "contained", response });
    logSecurityEvent("threat_contained", { ip: actor.ip, detail: `${reason} → ${formatMinutes(minutes)} 차단` });
    logSecurityEvent("ip_banned", { ip: actor.ip, userId: "system", detail: `자동 ${formatMinutes(minutes)} 차단 · ${reason}` });
    audit("system", strikes ? "auto_escalate" : "auto_block", actor.ip, `${formatMinutes(minutes)} · ${reason}`);
    if (saved.evicted) audit("system", "self_heal", saved.evicted, "규칙 저장소가 가득 차 가장 먼저 끝나는 자동 차단을 비웠습니다.");
  } catch (err) {
    const full = err instanceof Error && err.message === "RULE_LIMIT";
    requestReview(actor, score, full ? "rule-full" : "save-failed", full ? "차단 규칙 저장소가 운영자 규칙으로 가득 차 자동 차단하지 못했습니다." : "자동 차단을 저장하지 못했습니다.", "block");
  }
}

/** 차단·감시가 끝난 대상을 정리한다(자동화 루프). 자동 해제는 규칙 만료가 한다. */
export function sweepEngine(): void {
  const e = engine();
  const config = policyConfig();
  const now = Date.now();
  for (const [subject, actor] of e.actors) {
    decay(actor, now, config.halfLifeMs);
    if (actor.state === "blocked" && actor.ip && activeIpRule(actor.ip)?.mode !== "deny") actor.state = total(actor, config) >= config.watch ? "watch" : "clear";
    if (actor.state === "review" && now - actor.last > 6 * 3600_000) { actor.state = "clear"; actor.reviewKey = undefined; }
    if (actor.state === "watch" && total(actor, config) < config.watch / 2) actor.state = "clear";
    if (actor.state === "clear" && Object.keys(actor.fam).length === 0) e.actors.delete(subject);
  }
}

/** 운영자가 차단을 풀거나 허용했을 때 그 대상의 점수를 지워 바로 다시 차단되지 않게 한다. */
export function forgetActor(ip: string): void {
  const normalized = normalizeIp(ip);
  if (normalized) engine().actors.delete(`ip:${normalized}`);
}

/** 오탐 처리한 계정 대상(user:)의 점수를 지운다. */
export function forgetUserActor(userId: string): void {
  if (userId) engine().actors.delete(`user:${userId}`);
}

/** 운영자가 사건을 '종료'하면 확인 대기를 풀어 다음 신호에서 처음부터 다시 판단한다(같은 이유라도 새 사건으로 다시 묻는다). */
export function resetReview(subject: string): void {
  const e = engine();
  const actor = e.actors.get(subject);
  if (actor?.state !== "review") return;
  actor.state = "watch";
  actor.reviewKey = undefined;
  actor.reviewedAt = 0;
  e.dirty = true;
}

/** 정책을 바꾸면 확인 대기 중인 대상을 30초 간격을 기다리지 않고 다음 신호에서 바로 다시 판단한다. */
export function recheckReviews(): void {
  for (const actor of engine().actors.values()) if (actor.state === "review") actor.reviewedAt = 0;
}

export interface ActorView { subject: string; ip: string; userId: string; score: number; state: ActorState; families: Partial<Record<ThreatFamily, number>>; paths: string[]; hits: number; first: string; last: string }

export function engineSnapshot(limit = 12) {
  const e = engine();
  const config = policyConfig();
  const now = Date.now();
  const views: ActorView[] = [];
  let watching = 0, recent = 0;
  for (const actor of e.actors.values()) {
    decay(actor, now, config.halfLifeMs);
    const score = total(actor, config);
    if (score >= config.watch) watching++;
    if (now - actor.last < 10 * 60_000 && score >= config.watch) recent++;
    if (score < 1) continue;
    views.push({ subject: actor.subject, ip: actor.ip, userId: actor.userId, score: Math.round(score), state: actor.state, families: evidence(actor).families,
      paths: actor.paths.slice(-6), hits: actor.hits, first: new Date(actor.first).toISOString(), last: new Date(actor.last).toISOString() });
  }
  views.sort((a, b) => b.score - a.score || b.last.localeCompare(a.last));
  return { tracked: e.actors.size, watching, recentAttackers: recent, top: views.slice(0, limit), config };
}

/** 최근 windowMs 안에 신호를 보냈고 점수가 threshold 이상인 대상 수(방어 단계 계산용). */
export function engineActivity(threshold: number, windowMs = 10 * 60_000): number {
  const e = engine();
  const config = policyConfig();
  const now = Date.now();
  let n = 0;
  for (const actor of e.actors.values()) {
    if (now - actor.last >= windowMs || !actor.ip) continue;
    decay(actor, now, config.halfLifeMs);
    if (total(actor, config) >= threshold) n++;
  }
  return n;
}

export function actorScore(ip: string): number {
  const normalized = normalizeIp(ip);
  const actor = normalized ? engine().actors.get(`ip:${normalized}`) : undefined;
  if (!actor) return 0;
  const config = policyConfig();
  decay(actor, Date.now(), config.halfLifeMs);
  return total(actor, config);
}

export function familyScore(ip: string, family: ThreatFamily): number {
  const normalized = normalizeIp(ip);
  const actor = normalized ? engine().actors.get(`ip:${normalized}`) : undefined;
  if (!actor) return 0;
  decay(actor, Date.now(), policyConfig().halfLifeMs);
  return actor.fam[family] ?? 0;
}

/** 재시작(배포) 뒤에도 진행 중인 공격의 점수를 이어 가도록 상위 500개를 저장한다. */
export function persistEngine(): void {
  const e = engine();
  if (!e.dirty) return;
  const config = policyConfig();
  const now = Date.now();
  const rows = [...e.actors.values()].map((a) => { decay(a, now, config.halfLifeMs); return a; })
    .filter((a) => total(a, config) >= 5 || a.state !== "clear")
    .sort((a, b) => total(b, config) - total(a, config)).slice(0, 500)
    .map((a) => ({ s: a.subject, i: a.ip, u: a.userId, f: a.fam, a: a.at, fi: a.first, l: a.last, h: a.hits, p: a.paths.slice(-8), st: a.state, pk: Math.round(a.peak), rk: a.reviewKey }));
  setMeta(STATE_KEY, JSON.stringify({ savedAt: now, rows }));
  e.dirty = false;
}

function restore(e: Engine): void {
  const parsed = JSON.parse(getMeta(STATE_KEY) ?? "null");
  if (!parsed || !Number.isFinite(parsed.savedAt) || Date.now() - parsed.savedAt > 3600_000 || !Array.isArray(parsed.rows)) return;
  for (const r of parsed.rows.slice(0, 500)) {
    if (typeof r?.s !== "string" || !/^(?:ip|user):/.test(r.s) || typeof r.f !== "object" || !r.f) continue;
    const fam: Actor["fam"] = {};
    for (const [k, v] of Object.entries(r.f)) if (Object.hasOwn(THREAT_FAMILIES, k) && Number.isFinite(v)) fam[k as ThreatFamily] = Math.min(10_000, Number(v));
    const state: ActorState = ["clear", "watch", "blocked", "review"].includes(r.st) ? r.st : "clear";
    e.actors.set(r.s, { subject: r.s, ip: normalizeIp(r.i), userId: typeof r.u === "string" ? r.u.slice(0, 80) : "", fam, at: Number(r.a) || Date.now(),
      first: Number(r.fi) || Date.now(), last: Number(r.l) || Date.now(), hits: Number(r.h) || 0, paths: Array.isArray(r.p) ? r.p.map(String).slice(-8) : [],
      state, peak: Number(r.pk) || 0, syncedAt: 0, reviewKey: typeof r.rk === "string" ? r.rk.slice(0, 40) : undefined });
  }
}

/** 테스트용: 엔진을 비운다. */
export function resetEngine(): void {
  holder.__aegisEngine = { actors: new Map(), loaded: true, dirty: false };
}
