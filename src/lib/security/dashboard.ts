import "server-only";
import { auditCountsSince, recentAudit } from "./audit";
import { automationHealth } from "./automation";
import { DEFENSE_LEVELS, POLICY_MODES } from "./catalog";
import { engineSnapshot } from "./engine";
import { eventTimeline, securitySummary } from "./events";
import { incidentSummary, listIncidents } from "./incidents";
import { defenseState, policyMode } from "./policy";
import { evaluatePosture } from "./posture";
import { ipEnforcementEnabled, ipRuleCounts } from "./rules";

// 보안 센터 화면이 쓰는 묶음. 화면은 이 값을 그리기만 한다.

export const SECURITY_VIEWS = ["overview", "incidents", "rules", "events", "posture", "automation"] as const;
export type SecurityView = (typeof SECURITY_VIEWS)[number];

/** 메뉴 배지: 확인 필요 사건 수, 차단 중 IP 수, 조치가 필요한 점검 항목 수. */
export function securityNavCounts() {
  const incidents = incidentSummary();
  const rules = ipRuleCounts();
  const failing = evaluatePosture().checks.filter((c) => c.status === "fail").length;
  return { review: incidents.review, deny: rules.deny, failing };
}

export type OverviewState = ReturnType<typeof securityOverview>;

export function securityOverview() {
  const posture = evaluatePosture();
  const incidents = incidentSummary();
  const health = automationHealth();
  const defense = defenseState();
  const mode = policyMode();
  const failing = posture.checks.filter((c) => c.status === "fail");
  const since = new Date(Date.now() - 86400_000).toISOString();
  const actions = auditCountsSince(since);
  const automated = (actions.auto_block ?? 0) + (actions.auto_escalate ?? 0) + (actions.auto_release ?? 0) + (actions.auto_resolve ?? 0) + (actions.self_heal ?? 0);
  const attention = incidents.review + failing.length;
  const status: "stopped" | "attention" | "calm" = health.state !== "ready" || !ipEnforcementEnabled() ? "stopped" : attention > 0 ? "attention" : "calm";
  return {
    status,
    attention,
    health,
    enforcing: ipEnforcementEnabled(),
    defense: { ...defense, label: DEFENSE_LEVELS[defense.level].label, detail: DEFENSE_LEVELS[defense.level].detail },
    mode: { key: mode, label: POLICY_MODES[mode].label },
    posture,
    failing,
    incidents,
    review: listIncidents("review", "", 1, 10).incidents,
    rules: ipRuleCounts(),
    summary: securitySummary(),
    timeline: eventTimeline(24),
    engine: engineSnapshot(8),
    automated,
    actions,
    feed: recentAudit({ who: "system", limit: 10 }).entries,
  };
}

/** 운영자 첫 화면 한 줄: 확인이 필요한 일(사건 + 조치 필요 점검)과 자동화 상태. */
export function securityHeadline() {
  const failing = evaluatePosture().checks.filter((c) => c.status === "fail").length;
  const actions = auditCountsSince(new Date(Date.now() - 86400_000).toISOString());
  return {
    attention: incidentSummary().review + failing,
    stopped: automationHealth().state !== "ready" || !ipEnforcementEnabled(),
    automated: (actions.auto_block ?? 0) + (actions.auto_escalate ?? 0) + (actions.auto_release ?? 0) + (actions.auto_resolve ?? 0) + (actions.self_heal ?? 0),
  };
}
