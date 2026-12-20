import "server-only";
import { randomBytes } from "node:crypto";
import { all, get, getMeta, run, setMeta, tx } from "../db";
import { cleanLogText } from "./catalog";
import { isBannableIp, normalizeIp } from "./ip";

// IP 차단·허용 규칙. 요청 경로(Proxy)는 DB를 IP마다 조회하지 않고, 활성 규칙 전체를 메모리 스냅숏으로 들고
// 2초마다 리비전 한 줄(meta.security_rules_rev)만 확인한다. 규칙을 바꾸면 리비전이 바뀌어 겹친 다른 프로세스도 2초 안에 반영한다.

export interface IpRule {
  ip: string; mode: "allow" | "deny"; source: "manual" | "auto"; reason: string;
  created_by: string; created_at: string; expires_at: string | null;
}
export interface IpRuleHistory {
  id: number; ip: string; action: "saved" | "removed" | "expired" | "existing";
  mode: "allow" | "deny"; source: "manual" | "auto"; reason: string; actor_id: string; at: string; expires_at: string | null;
}

export const MAX_IP_RULES = 2000;
/** 수동 규칙 기간(분). 자동 차단은 정책의 재범 단계(policy.ts)를 따른다. */
export const RULE_MINUTES = [15, 60, 360, 1440, 10080, 43200] as const;
const REVISION_KEY = "security_rules_rev";
const CHECK_MS = 2000;

interface Snapshot { rev: string; checkedAt: number; rules: Map<string, IpRule> }
const holder = globalThis as unknown as { __aegisRuleSnapshot?: Snapshot };

export function ipEnforcementEnabled(): boolean {
  return process.env.SECURITY_IP_ENFORCEMENT !== "0";
}

function load(): Snapshot {
  const rev = getMeta(REVISION_KEY) ?? "";
  const rows = all<IpRule>("SELECT * FROM security_ip_rules WHERE expires_at IS NULL OR expires_at > ?", new Date().toISOString());
  return { rev, checkedAt: Date.now(), rules: new Map(rows.map((r) => [r.ip, { ...r }])) };
}

function snapshot(): Snapshot {
  const now = Date.now();
  const current = holder.__aegisRuleSnapshot;
  if (current && now - current.checkedAt < CHECK_MS) return current;
  if (current && (getMeta(REVISION_KEY) ?? "") === current.rev) {
    current.checkedAt = now;
    return current;
  }
  return (holder.__aegisRuleSnapshot = load());
}

function bumpRevision(): void {
  setMeta(REVISION_KEY, `${Date.now().toString(36)}.${randomBytes(4).toString("hex")}`);
  holder.__aegisRuleSnapshot = undefined;
}

/** 테스트·관리 작업 뒤 바로 다시 읽게 한다. */
export function invalidateIpRuleCache(): void {
  holder.__aegisRuleSnapshot = undefined;
}

export function activeIpRule(raw: string): IpRule | undefined {
  const ip = normalizeIp(raw);
  if (!ip) return undefined;
  const rule = snapshot().rules.get(ip);
  if (rule?.expires_at && Date.parse(rule.expires_at) <= Date.now()) return undefined;
  return rule;
}

export function listIpRules(): IpRule[] {
  const now = Date.now();
  return [...snapshot().rules.values()]
    .filter((r) => !r.expires_at || Date.parse(r.expires_at) > now)
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || a.ip.localeCompare(b.ip))
    .map((r) => ({ ...r }));
}

export function ipRuleCounts() {
  const rules = listIpRules();
  const deny = rules.filter((r) => r.mode === "deny");
  return { deny: deny.length, allow: rules.length - deny.length, automatic: deny.filter((r) => r.source === "auto").length };
}

function recordRuleChange(rule: IpRule, action: IpRuleHistory["action"], actorId: string, at = new Date().toISOString()): void {
  run(`INSERT INTO security_ip_history (ip, action, mode, source, reason, actor_id, at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    rule.ip, action, rule.mode, rule.source, rule.reason, cleanLogText(actorId, 80), at, rule.expires_at);
}

export function ipRuleHistory(ip: string, requestedPage: number) {
  const params = ip ? [normalizeIp(ip) || ip] : [];
  const where = ip ? "WHERE ip = ?" : "";
  const total = get<{ n: number }>(`SELECT COUNT(*) AS n FROM security_ip_history ${where}`, ...params)?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / 50));
  const page = Math.min(pages, Math.max(1, Math.floor(requestedPage) || 1));
  const entries = all<IpRuleHistory>(`SELECT * FROM security_ip_history ${where} ORDER BY id DESC LIMIT 50 OFFSET ?`, ...params, (page - 1) * 50);
  return { entries, total, pages, page };
}

/** 지난 days일 동안 자동 차단된 횟수(재범 단계 계산용). */
export function autoBlockStrikes(raw: string, days = 30): number {
  const ip = normalizeIp(raw);
  if (!ip) return 0;
  return get<{ n: number }>(`SELECT COUNT(*) AS n FROM security_ip_history WHERE ip = ? AND action = 'saved' AND mode = 'deny' AND source = 'auto' AND at >= ?`,
    ip, new Date(Date.now() - days * 86400_000).toISOString())?.n ?? 0;
}

/** 만료된 규칙을 지우고 이력에 '만료'로 남긴다. 지운 규칙 목록을 돌려준다(자동화 기록용). */
export function expireIpRules(): IpRule[] {
  return tx(() => {
    const now = new Date().toISOString();
    const expired = all<IpRule>("SELECT * FROM security_ip_rules WHERE expires_at IS NOT NULL AND expires_at <= ?", now);
    if (expired.length === 0) return [];
    for (const rule of expired) recordRuleChange(rule, "expired", "", rule.expires_at!);
    run("DELETE FROM security_ip_rules WHERE expires_at IS NOT NULL AND expires_at <= ?", now);
    bumpRevision();
    return expired;
  });
}

export function pruneIpHistory(): void {
  run("DELETE FROM security_ip_history WHERE at < ?", new Date(Date.now() - 90 * 86400_000).toISOString());
  run("DELETE FROM security_ip_history WHERE id IN (SELECT id FROM security_ip_history ORDER BY id DESC LIMIT -1 OFFSET 5000)");
}

export type SaveRuleResult = { rule: IpRule; created: boolean; evicted?: string };

/**
 * 규칙 저장(내부용). 운영자 권한 확인은 management.ts가 한다.
 * - 자동 규칙은 운영자가 만든 규칙(허용 포함)을 절대 덮어쓰지 않는다. 이미 자동 차단 중이면 더 긴 쪽으로만 연장한다.
 * - 저장소가 가득 차면 가장 먼저 끝나는 자동 차단 하나를 비운다. 운영자 규칙은 비우지 않는다.
 */
export function saveIpRule(input: { ip: string; mode: "allow" | "deny"; source: "manual" | "auto"; reason: string; actorId: string; minutes: number }): SaveRuleResult {
  const ip = normalizeIp(input.ip);
  if (!ip || !isBannableIp(ip)) throw new Error("INVALID_IP");
  if (!["allow", "deny"].includes(input.mode) || !["manual", "auto"].includes(input.source)) throw new Error("INVALID_RULE");
  if (!Number.isInteger(input.minutes) || input.minutes < 1 || input.minutes > 43200) throw new Error("INVALID_DURATION");
  if (input.source === "manual" && !RULE_MINUTES.some((m) => m === input.minutes)) throw new Error("INVALID_DURATION");
  const reason = cleanLogText(input.reason, 200).trim();
  if (!reason) throw new Error("REASON_REQUIRED");
  return tx(() => {
    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const old = get<IpRule>("SELECT * FROM security_ip_rules WHERE ip = ? AND (expires_at IS NULL OR expires_at > ?)", ip, now);
    const expires = new Date(nowMs + input.minutes * 60_000).toISOString();
    if (input.source === "auto" && old) {
      if (old.source !== "auto" || old.mode !== "deny" || (old.expires_at && old.expires_at >= expires)) return { rule: old, created: false };
    }
    let evicted: string | undefined;
    if (!old && (get<{ n: number }>("SELECT COUNT(*) AS n FROM security_ip_rules WHERE expires_at IS NULL OR expires_at > ?", now)?.n ?? 0) >= MAX_IP_RULES) {
      const victim = get<IpRule>("SELECT * FROM security_ip_rules WHERE source = 'auto' ORDER BY expires_at ASC LIMIT 1");
      if (!victim) throw new Error("RULE_LIMIT");
      recordRuleChange(victim, "removed", "system");
      run("DELETE FROM security_ip_rules WHERE ip = ?", victim.ip);
      evicted = victim.ip;
    }
    run(`INSERT INTO security_ip_rules (ip, mode, source, reason, created_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (ip) DO UPDATE SET mode = excluded.mode, source = excluded.source, reason = excluded.reason,
      created_by = excluded.created_by, created_at = excluded.created_at, expires_at = excluded.expires_at`,
      ip, input.mode, input.source, reason, cleanLogText(input.actorId, 80), now, expires);
    const saved: IpRule = { ip, mode: input.mode, source: input.source, reason, created_by: cleanLogText(input.actorId, 80), created_at: now, expires_at: expires };
    recordRuleChange(saved, "saved", input.actorId, now);
    bumpRevision();
    return { rule: saved, created: !old, evicted };
  });
}

export function removeIpRule(raw: string, actorId = ""): IpRule | undefined {
  const ip = normalizeIp(raw);
  if (!ip) throw new Error("INVALID_IP");
  return tx(() => {
    const old = get<IpRule>("SELECT * FROM security_ip_rules WHERE ip = ?", ip);
    if (!old) return undefined;
    if (!old.expires_at || Date.parse(old.expires_at) > Date.now()) recordRuleChange(old, "removed", actorId);
    run("DELETE FROM security_ip_rules WHERE ip = ?", ip);
    bumpRevision();
    return old;
  });
}
