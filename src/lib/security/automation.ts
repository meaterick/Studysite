import "server-only";
import { exec, get, getMeta, run, setMeta } from "../db";
import { audit, pruneAudit } from "./audit";
import { DEFENSE_LEVELS, type DefenseLevel } from "./catalog";
import { engineActivity, persistEngine, sweepEngine } from "./engine";
import { flushSecurityEvents, logSecurityEvent, pruneSecurityEvents } from "./events";
import { pruneRequestGuards } from "./guard";
import { pruneHostSeen } from "./host";
import { pruneIncidents, resolveQuietIncidents } from "./incidents";
import { defenseState, policyConfig, saveDefenseState } from "./policy";
import { maybeRefreshGeo } from "./geo";
import { evaluatePosture } from "./posture";
import { activeIpRule, expireIpRules, pruneIpHistory } from "./rules";
import { pruneSessions } from "./sessions";

// 자동화 루프: 운영자가 하던 일을 30초마다 대신한다.
// 차단 만료 정리 → 점수 감쇠 → 조용해진 사건 자동 종료 → 공격 규모에 맞춘 방어 단계 조정 → 점수 저장,
// 5분마다 보안 점검 결과 변화 기록, 1시간마다 보관 기한 정리, 하루 한 번 DB 무결성 점검, 매주 국가 IP 목록 갱신.

const TICK_MS = 30_000;
const QUIET_MS = 2 * 3600_000;
const RANK: Record<DefenseLevel, number> = { normal: 0, elevated: 1, high: 2 };

interface LoopState { started: boolean; lastPrune: number; lastPosture: number; lastPersist: number; calmSince: number; failing: string[] }
const holder = globalThis as unknown as { __aegisAutomation?: LoopState };
function loop(): LoopState {
  return (holder.__aegisAutomation ??= { started: false, lastPrune: 0, lastPosture: 0, lastPersist: 0, calmSince: 0, failing: [] });
}

/** 공격 규모(최근 10분의 위험 IP 수·15분의 자동 차단 수)로 방어 단계를 정한다. 내릴 때는 20분 동안 조용해야 한다. */
export function adjustDefenseLevel(now = Date.now()): DefenseLevel {
  const state = defenseState();
  if (state.pinnedUntil && Date.parse(state.pinnedUntil) > now) return state.level;
  const normal = policyConfig(undefined, "normal");
  const attackers = engineActivity(normal.watch);
  const blocks = get<{ n: number }>("SELECT COUNT(*) AS n FROM security_audit WHERE actor = 'system' AND action IN ('auto_block', 'auto_escalate') AND at >= ?",
    new Date(now - 15 * 60_000).toISOString())?.n ?? 0;
  const target: DefenseLevel = attackers >= 20 || blocks >= 10 ? "high" : attackers >= 5 || blocks >= 3 ? "elevated" : "normal";
  const l = loop();
  let next = state.level;
  if (RANK[target] > RANK[state.level]) {
    next = target;
    l.calmSince = 0;
  } else if (RANK[target] < RANK[state.level]) {
    if (!l.calmSince) l.calmSince = now;
    if (now - l.calmSince >= 20 * 60_000) {
      next = target;
      l.calmSince = 0;
    }
  } else {
    l.calmSince = 0;
  }
  if (next !== state.level) {
    const reason = `위험 IP ${attackers}개(10분) · 자동 차단 ${blocks}건(15분)`;
    saveDefenseState({ level: next, since: new Date(now).toISOString(), reason });
    logSecurityEvent("defense_level_changed", { userId: "system", detail: `${DEFENSE_LEVELS[state.level].label} → ${DEFENSE_LEVELS[next].label} · ${reason}` });
    audit("system", "defense_level", "", `${DEFENSE_LEVELS[state.level].label} → ${DEFENSE_LEVELS[next].label} · ${reason}`);
  }
  return next;
}

function releaseExpired(): void {
  const expired = expireIpRules();
  const autos = expired.filter((r) => r.mode === "deny" && r.source === "auto");
  if (autos.length === 1) audit("system", "auto_release", autos[0].ip, "자동 차단 기간이 끝나 해제했습니다. 재발하면 더 길게 차단합니다.");
  else if (autos.length > 1) audit("system", "auto_release", "", `자동 차단 ${autos.length}건의 기간이 끝나 해제했습니다.`);
}

function resolveQuiet(): void {
  const closed = resolveQuietIncidents(QUIET_MS, (ip) => activeIpRule(ip)?.mode === "deny");
  if (closed.length === 1) audit("system", "auto_resolve", closed[0].ip || closed[0].subject, `${closed[0].title} — 2시간 동안 재발 없음`);
  else if (closed.length > 1) audit("system", "auto_resolve", "", `사건 ${closed.length}건 — 2시간 동안 재발 없음`);
}

function watchPosture(): void {
  const { checks } = evaluatePosture();
  const failing = checks.filter((c) => c.status === "fail" || c.status === "warn").map((c) => `${c.status}:${c.id}`);
  const l = loop();
  const previous = new Set(l.failing.length ? l.failing : (getMeta("security_posture_failing") ?? "").split(",").filter(Boolean));
  const added = failing.filter((f) => !previous.has(f));
  const fixed = [...previous].filter((f) => !failing.includes(f));
  for (const f of added) {
    const c = checks.find((x) => `${x.status}:${x.id}` === f);
    if (c) audit("system", "posture", c.id, `${c.status === "fail" ? "조치 필요" : "주의"} · ${c.title}`);
  }
  for (const f of fixed) audit("system", "posture", f.split(":")[1] ?? f, "점검 항목이 정상으로 돌아왔습니다.");
  l.failing = failing;
  setMeta("security_posture_failing", failing.join(","));
}

function prune(): void {
  pruneSecurityEvents();
  pruneAudit();
  pruneIncidents();
  pruneIpHistory();
  pruneSessions();
  pruneRequestGuards();
  pruneHostSeen();
  // 이전 버전(v1) 표: 무중단 배포 중에만 쓰이므로 기한이 지난 행을 비운다.
  run("DELETE FROM security_detection_windows WHERE last_at < ?", Date.now() - 10 * 60_000);
  run("DELETE FROM security_cases WHERE last_at < ?", new Date(Date.now() - 30 * 86400_000).toISOString());
  run("DELETE FROM security_case_history WHERE at < ?", new Date(Date.now() - 30 * 86400_000).toISOString());
  const check = getMeta("security_db_check");
  if (!check || Date.now() - Date.parse(check.split("|")[1] ?? "") > 86400_000) {
    let result = "error";
    try {
      result = (get<{ quick_check: string }>("PRAGMA quick_check(1)")?.quick_check ?? "error") === "ok" ? "ok" : "error";
    } catch {}
    setMeta("security_db_check", `${result}|${new Date().toISOString()}`);
    if (result !== "ok") audit("system", "posture", "db-integrity", "DB 무결성 점검에서 오류가 보고됐습니다.");
    try { exec("PRAGMA optimize"); } catch {}
  }
}

/** 한 번 돌기. 테스트와 루프가 같이 쓴다. 한 단계의 실패가 다른 단계를 막지 않는다. */
export function runAutomationTick(now = Date.now()): void {
  const l = loop();
  const steps: [string, () => void][] = [
    ["flush", flushSecurityEvents],
    ["release", releaseExpired],
    ["sweep", sweepEngine],
    ["resolve", resolveQuiet],
    ["defense", () => { adjustDefenseLevel(now); }],
    ["persist", () => { if (now - l.lastPersist >= 60_000) { persistEngine(); l.lastPersist = now; } }],
    ["posture", () => { if (now - l.lastPosture >= 5 * 60_000) { watchPosture(); l.lastPosture = now; } }],
    ["geo", () => { maybeRefreshGeo(now); }],
    ["prune", () => { if (now - l.lastPrune >= 3600_000) { prune(); l.lastPrune = now; } }],
  ];
  for (const [name, step] of steps) {
    try {
      step();
    } catch {
      console.error(`[security] automation step failed: ${name}`);
    }
  }
  setMeta("security_automation_tick", new Date(now).toISOString());
}

export function startSecurityAutomation(): void {
  const l = loop();
  if (l.started) return;
  l.started = true;
  // 시작 직후 한 번(재시작으로 밀린 만료·정리를 먼저 처리), 이후 30초마다.
  try { runAutomationTick(); } catch {}
  const timer = setInterval(() => runAutomationTick(), TICK_MS);
  timer.unref();
  // Next 서버는 SIGINT/SIGTERM을 받으면 정리 후 process.exit()를 부른다. exit 이벤트는 동기 작업만 되므로
  // 동기 SQLite로 버퍼에 남은 기록(최대 1초 분량)과 점수를 남긴다.
  const flushOnExit = () => { try { flushSecurityEvents(); persistEngine(); } catch {} };
  process.once("exit", flushOnExit);
}

export function automationHealth(): { state: "ready" | "stale" | "stopped"; at: string } {
  const at = getMeta("security_automation_tick") ?? "";
  if (!at) return { state: "stopped", at };
  return { state: Date.now() - Date.parse(at) > 3 * TICK_MS ? "stale" : "ready", at };
}
