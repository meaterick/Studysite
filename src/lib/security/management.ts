import "server-only";
import { tx } from "../db";
import { bumpSessionVersion, findUserById } from "../userStore";
import { audit } from "./audit";
import { DEFENSE_LEVELS, POLICY_MODES, type DefenseLevel, type PolicyMode } from "./catalog";
import { forgetActor, forgetUserActor, recheckReviews, resetReview } from "./engine";
import { logSecurityEvent } from "./events";
import { GEO_POLICIES, geoKillSwitch, geoVerdict, setGeoPolicy, type GeoPolicy } from "./geo";
import { acknowledgeIncident, closeIncident, containIncident, findIncident } from "./incidents";
import { isBannableIp, normalizeIp } from "./ip";
import { defenseState, formatExpiry, formatMinutes, saveDefenseState, setPolicyMode } from "./policy";
import { activeIpRule, removeIpRule, RULE_MINUTES, saveIpRule } from "./rules";
import { trustSshIp } from "./host";
import { revokeUserSessions } from "./sessions";

// 운영자 조치의 유일한 입구. 행위자는 매번 DB에서 관리자 여부를 다시 읽고, 폼에서 역할·행위자·출처를 받지 않는다.
// 모든 조치는 보안 기록(security_events)과 감사 기록(security_audit)에 남는다.

const ERRORS: Record<string, string> = {
  INVALID_IP: "공인 IPv4 또는 IPv6 주소 하나를 입력해 주십시오. 내부·루프백 주소와 IP 대역은 등록하지 않습니다.",
  INVALID_DURATION: "기간을 선택해 주십시오.",
  REASON_REQUIRED: "사유를 입력해 주십시오.",
  SELF_BAN: "지금 접속한 본인 IP는 차단할 수 없습니다.",
  IP_UNAVAILABLE: "본인 IP를 확인할 수 없어 차단하지 않았습니다(TRUST_PROXY 설정 필요).",
  RULE_LIMIT: "차단 규칙 저장소가 운영자 규칙으로 가득 찼습니다. 필요 없는 규칙을 해제해 주십시오.",
  INVALID_POLICY: "올바른 정책을 선택해 주십시오.",
  INVALID_GEO: "국외 접속 차단 설정을 선택해 주십시오.",
};
export type SecurityChangeResult = { ok: boolean; message: string };

function assertCanBlock(ip: string, ownIp: string): void {
  const own = normalizeIp(ownIp);
  if (process.env.TRUST_PROXY !== "1" || !isBannableIp(own)) throw new Error("IP_UNAVAILABLE");
  if (ip === own) throw new Error("SELF_BAN");
}

export function applySecurityChange(actorId: string, ownIp: string, data: FormData): SecurityChangeResult {
  const actor = findUserById(actorId);
  if (actor?.role !== "admin") throw new Error("FORBIDDEN");
  const value = (key: string, max = 300) => {
    const v = data.get(key);
    return typeof v === "string" ? v.slice(0, max) : "";
  };
  const op = value("operation", 20);
  try {
    return tx((): SecurityChangeResult => {
      if (op === "policy") {
        const mode = value("mode", 20);
        if (!Object.hasOwn(POLICY_MODES, mode)) throw new Error("INVALID_POLICY");
        setPolicyMode(mode as PolicyMode);
        recheckReviews();
        logSecurityEvent("security_policy_changed", { userId: actorId, detail: `자동 방어 정책 → ${POLICY_MODES[mode as PolicyMode].label}` });
        audit(actorId, "policy", "", `자동 방어 정책 → ${POLICY_MODES[mode as PolicyMode].label}`);
        return { ok: true, message: `자동 방어 정책을 '${POLICY_MODES[mode as PolicyMode].label}'(으)로 바꿨습니다. 이미 적용된 차단은 만료 시각까지 유지됩니다.` };
      }
      if (op === "geo") {
        const policy = value("mode", 10);
        if (!Object.hasOwn(GEO_POLICIES, policy)) throw new Error("INVALID_GEO");
        setGeoPolicy(policy as GeoPolicy);
        const label = GEO_POLICIES[policy as GeoPolicy].label;
        logSecurityEvent("security_policy_changed", { userId: actorId, detail: `국외 접속 차단 → ${label}` });
        audit(actorId, "geo", "", `국외 접속 차단 → ${label}`);
        if (policy === "off") return { ok: true, message: "국외 접속 차단을 껐습니다. 나라와 관계없이 접속을 받습니다." };
        if (geoKillSwitch()) return { ok: true, message: "설정은 저장했지만 SECURITY_GEO_BLOCK=0(비상 스위치)이라 아직 적용되지 않습니다." };
        // 관리자 세션은 국외에서도 통과하지만, 로그인이 끊기면 다시 들어올 수 없다는 것을 알려 준다.
        const abroad = geoVerdict(ownIp) === "foreign" && activeIpRule(ownIp)?.mode !== "allow";
        return { ok: true, message: `국외 접속 차단을 켰습니다. 한국 IP 대역 밖의 접속은 바로 거절됩니다.${abroad ? " 지금 접속한 IP는 국외 대역이라 이 관리자 세션으로만 들어올 수 있습니다." : ""}` };
      }
      if (op === "defense") {
        const level = value("level", 20);
        const hours = Number(value("hours", 4));
        if (level === "auto") {
          const state = defenseState();
          saveDefenseState({ level: state.level, since: new Date().toISOString(), reason: "운영자가 자동 조정으로 되돌림" });
          audit(actorId, "defense_level", "", "방어 단계를 자동 조정으로 되돌렸습니다.");
          return { ok: true, message: "방어 단계를 자동 조정으로 되돌렸습니다. 30초 안에 공격 규모에 맞게 다시 정합니다." };
        }
        if (!Object.hasOwn(DEFENSE_LEVELS, level) || ![1, 6, 24].includes(hours)) return { ok: false, message: "올바른 방어 단계와 기간을 선택해 주십시오." };
        const until = new Date(Date.now() + hours * 3600_000).toISOString();
        saveDefenseState({ level: level as DefenseLevel, since: new Date().toISOString(), reason: "운영자가 고정", pinnedUntil: until, pinnedBy: actorId });
        logSecurityEvent("defense_level_changed", { userId: actorId, detail: `운영자 고정 → ${DEFENSE_LEVELS[level as DefenseLevel].label} (${hours}시간)` });
        audit(actorId, "defense_level", "", `${DEFENSE_LEVELS[level as DefenseLevel].label}(으)로 ${hours}시간 고정`);
        return { ok: true, message: `방어 단계를 '${DEFENSE_LEVELS[level as DefenseLevel].label}'(으)로 ${hours}시간 고정했습니다. 끝나면 자동 조정으로 돌아갑니다.` };
      }
      if (op === "incident") return decideIncident(actorId, ownIp, value("id", 24), value("decision", 20), value("note", 300));

      const ip = normalizeIp(value("ip", 64));
      if (!isBannableIp(ip)) throw new Error("INVALID_IP");
      if (op === "unblock") {
        const removed = removeIpRule(ip, actorId);
        forgetActor(ip);
        if (removed) {
          logSecurityEvent("ip_rule_removed", { ip, userId: actorId, detail: `${removed.mode === "deny" ? "차단" : "허용"} 규칙 해제` });
          audit(actorId, "unblock", ip, `${removed.mode === "deny" ? "차단" : "허용"} 규칙 해제 · ${removed.reason}`);
        }
        return { ok: true, message: removed ? "IP 규칙을 해제했습니다." : "이미 해제됐거나 만료된 규칙입니다." };
      }
      if (op !== "block" && op !== "allow") return { ok: false, message: "올바른 작업을 선택해 주십시오." };
      if (op === "block") assertCanBlock(ip, ownIp);
      const minutes = Number(value("minutes", 6));
      if (!RULE_MINUTES.some((m) => m === minutes)) throw new Error("INVALID_DURATION");
      const saved = saveIpRule({ ip, mode: op === "block" ? "deny" : "allow", source: "manual", reason: value("reason", 200), actorId, minutes });
      forgetActor(ip);
      logSecurityEvent(op === "block" ? "ip_banned" : "ip_allowed", { ip, userId: actorId, detail: `수동 ${op === "block" ? "차단" : "허용"} ${formatMinutes(minutes)} · ${saved.rule.reason}` });
      audit(actorId, op, ip, `${formatMinutes(minutes)} · ${saved.rule.reason}`);
      return { ok: true, message: `IP ${op === "block" ? "차단" : "허용"} 규칙을 저장했습니다(${formatMinutes(minutes)}).` };
    });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") throw err;
    return { ok: false, message: err instanceof Error ? ERRORS[err.message] ?? "저장하지 못했습니다. 잠시 후 다시 시도해 주십시오." : "저장하지 못했습니다." };
  }
}

function decideIncident(actorId: string, ownIp: string, id: string, decision: string, note: string): SecurityChangeResult {
  const incident = findIncident(id);
  if (!incident) return { ok: false, message: "사건을 찾지 못했습니다. 새로고침해 주십시오." };
  const record = (label: string) => {
    logSecurityEvent("incident_reviewed", { ip: incident.ip, userId: actorId, detail: `${incident.title} · ${label}${note ? ` · ${note}` : ""}` });
    audit(actorId, "incident", incident.ip || incident.subject, `${incident.title} · ${label}${note ? ` · ${note}` : ""}`);
  };
  if (decision === "confirm") {
    acknowledgeIncident(id, actorId, note);
    const sshLogin = incident.subject.startsWith("ssh-login:") && !!incident.ip;
    if (sshLogin) trustSshIp(incident.ip!);
    record(sshLogin ? "확인 · 이 IP의 SSH 로그인 신뢰" : "확인");
    return { ok: true, message: sshLogin ? "확인했습니다. 이 IP의 다음 SSH 로그인은 기록만 합니다." : "확인했습니다. 사건은 조용해지면 자동으로 닫힙니다." };
  }
  if (decision === "resolve") {
    closeIncident(id, "resolved", actorId, note || "운영자 종료");
    resetReview(incident.subject);
    record("종료");
    return { ok: true, message: "사건을 종료했습니다. 다시 신호가 오면 새 사건으로 엽니다." };
  }
  if (decision === "dismiss") {
    closeIncident(id, "dismissed", actorId, note || "오탐");
    let released = false;
    if (incident.ip && activeIpRule(incident.ip)?.source === "auto") released = !!removeIpRule(incident.ip, actorId);
    if (incident.ip) forgetActor(incident.ip);
    if (incident.subject.startsWith("user:")) forgetUserActor(incident.user_id);
    record(released ? "오탐 · 자동 차단 해제" : "오탐");
    return { ok: true, message: released ? "오탐으로 처리하고 자동 차단을 풀었습니다." : "오탐으로 처리했습니다." };
  }
  if (decision === "block") {
    if (!incident.ip || !isBannableIp(incident.ip)) return { ok: false, message: "이 사건에는 차단할 수 있는 IP가 없습니다." };
    assertCanBlock(incident.ip, ownIp);
    const saved = saveIpRule({ ip: incident.ip, mode: "deny", source: "manual", actorId, minutes: 1440, reason: `사건 검토 후 차단 · ${incident.title}` });
    forgetActor(incident.ip);
    containIncident(id, `운영자 차단 1일 · ${formatExpiry(saved.rule.expires_at)}`);
    logSecurityEvent("ip_banned", { ip: incident.ip, userId: actorId, detail: `사건 검토 후 1일 차단 · ${incident.title}` });
    record("1일 차단");
    return { ok: true, message: "IP를 1일 차단했습니다." };
  }
  if (decision === "revoke") {
    if (!incident.user_id || !findUserById(incident.user_id)) return { ok: false, message: "이 사건에는 세션을 끊을 계정이 없습니다." };
    if (incident.user_id === actorId) return { ok: false, message: "본인 세션은 계정 화면에서 끊어 주십시오." };
    // 먼저 등록된 세션을 끊어 개수를 세고, 세션 버전을 올려 이전 버전 쿠키까지 무효로 만든다.
    const n = revokeUserSessions(incident.user_id, "incident");
    bumpSessionVersion(incident.user_id);
    containIncident(id, `운영자가 계정의 모든 세션 종료(${n}개)`);
    logSecurityEvent("session_revoked", { userId: incident.user_id, detail: `사건 검토 후 운영자가 모든 세션 종료 · ${actorId}` });
    record("계정 세션 종료");
    return { ok: true, message: `이 계정의 모든 세션(${n}개)을 끊었습니다. 다시 로그인해야 합니다.` };
  }
  return { ok: false, message: "올바른 처리를 선택해 주십시오." };
}
