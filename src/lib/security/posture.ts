import "server-only";
import { cache } from "react";
import { formatDateTime } from "../datetime";
import { diskUsage } from "../diskGuard";
import { get, getMeta } from "../db";
import { countUsersByRole } from "../userStore";
import { edgeHealth } from "./edge";
import { GEO_STALE_DAYS, geoStatus } from "./geo";
import { eventWriterStatus } from "./events";
import { hostIngestionStatus, hostSecuritySnapshot, hostTelemetry } from "./host";
import { policyMode } from "./policy";
import { ipEnforcementEnabled, ipRuleCounts, MAX_IP_RULES } from "./rules";

// 보안 상태 자동 점검. 화면을 열 때마다 계산하고(요청 단위 캐시), 자동화 루프가 5분마다 결과를 저장해
// 나빠진 항목이 생기면 감사 기록에 남긴다. 각 항목은 "무엇이 문제인지"와 "운영자가 할 일"을 함께 준다.

export type CheckStatus = "pass" | "warn" | "fail" | "off";
export type CheckArea = "app" | "edge" | "host" | "account" | "data";
export interface PostureCheck { id: string; area: CheckArea; status: CheckStatus; title: string; detail: string; fix: string; weight: number }

export const AREA_LABEL: Record<CheckArea, string> = { app: "앱 방어", edge: "웹 서버", host: "서버", account: "계정", data: "저장소" };

function check(id: string, area: CheckArea, weight: number, status: CheckStatus, title: string, detail: string, fix = ""): PostureCheck {
  return { id, area, status, title, detail, fix, weight };
}

export const evaluatePosture = cache((): { score: number; grade: string; checks: PostureCheck[]; checkedAt: string } => {
  const checks: PostureCheck[] = [];
  const production = process.env.NODE_ENV === "production";
  const trusted = process.env.TRUST_PROXY === "1";

  // ── 앱 방어 ──
  checks.push(trusted
    ? check("client-ip", "app", 3, "pass", "요청자 IP 확인", "nginx가 넘긴 실제 IP로 차단·한도를 적용합니다.")
    : check("client-ip", "app", 3, production ? "fail" : "warn", "요청자 IP를 확인할 수 없습니다", "TRUST_PROXY=1이 없어 IP 차단·로그인 한도·위험 점수가 동작하지 않습니다.", "nginx 뒤에서 실행 중이면 .env.production.local에 TRUST_PROXY=1을 두고 다시 배포하십시오."));
  checks.push(ipEnforcementEnabled()
    ? check("enforcement", "app", 2, "pass", "IP 차단 적용", "차단 규칙이 모든 요청(정적 파일 포함)에 적용됩니다.")
    : check("enforcement", "app", 2, "warn", "IP 차단 적용이 꺼져 있습니다", "SECURITY_IP_ENFORCEMENT=0(복구 모드)이라 규칙을 저장만 하고 적용하지 않습니다.", "복구가 끝났으면 SECURITY_IP_ENFORCEMENT 설정을 지우고 다시 배포하십시오."));
  const geo = geoStatus();
  const refresh = geo.refresh ? `${geo.refresh.ok ? "성공" : `실패(${geo.refresh.message})`} ${formatDateTime(geo.refresh.at)}` : "기록 없음";
  checks.push(geo.killSwitch
    ? check("geo", "app", 2, "warn", "국외 접속 차단이 비상 스위치로 꺼져 있습니다", "SECURITY_GEO_BLOCK=0이라 해외 IP의 접속도 받습니다.", "복구가 끝났으면 SECURITY_GEO_BLOCK 설정을 지우고 다시 배포하십시오.")
    : geo.policy === "off"
      ? check("geo", "app", 2, "warn", "국외 접속 차단이 꺼져 있습니다", "나라와 관계없이 접속을 받습니다.", "자동화 설정의 '국외 접속 차단'에서 '국내만 허용'을 고르십시오.")
      : !trusted
        ? check("geo", "app", 2, "warn", "국외 접속 차단이 동작하지 않습니다", "요청자 IP를 알 수 없어(TRUST_PROXY=1 없음) 나라를 판단하지 못합니다.", "nginx 뒤에서 실행 중이면 .env.production.local에 TRUST_PROXY=1을 두고 다시 배포하십시오.")
        : geo.ageDays > GEO_STALE_DAYS
          ? check("geo", "app", 2, "warn", "국외 접속 차단 목록이 오래됐습니다", `기준일 ${geo.sourceDate}(${geo.ageDays}일 전) · 자동 갱신 ${refresh}`, "서버가 ftp.apnic.net에 HTTPS로 접속할 수 있는지 확인하십시오. 저장소에서 npm run geo:update로 기본 목록을 새로 만들어 배포해도 됩니다.")
          : check("geo", "app", 2, "pass", "국외 접속 차단", `한국 대역 밖의 접속을 거절합니다 · IPv4 대역 ${geo.ipv4Ranges}개 · IPv6 ${geo.ipv6Prefixes}개 · 기준일 ${geo.sourceDate}`));
  const mode = policyMode();
  checks.push(mode === "monitor"
    ? check("automation", "app", 2, "warn", "자동 차단이 꺼져 있습니다(감시만)", "차단 기준을 넘은 IP가 운영자 확인 목록에 쌓입니다.", "자동 방어 설정에서 '균형'을 고르면 시스템이 스스로 차단합니다.")
    : check("automation", "app", 2, "pass", "자동 방어 작동", mode === "strict" ? "엄격 정책으로 자동 차단합니다." : "균형 정책으로 자동 차단합니다."));
  const writer = eventWriterStatus();
  checks.push(writer?.failed
    ? check("writer", "app", 3, "fail", "보안 기록 저장 실패", "최근 보안 신호를 DB에 쓰지 못했습니다. 디스크·DB 잠금을 확인해야 합니다.", "시스템 화면에서 디스크 여유와 DB 크기를 확인하십시오.")
    : check("writer", "app", 3, "pass", "보안 기록 저장", "신호를 1초 단위로 묶어 저장하고 있습니다."));
  const rules = ipRuleCounts();
  const used = rules.deny + rules.allow;
  checks.push(used >= MAX_IP_RULES * 0.9
    ? check("rule-capacity", "app", 1, "warn", "차단 규칙 저장소가 거의 찼습니다", `${used}/${MAX_IP_RULES}개 사용 중. 가득 차면 가장 먼저 끝나는 자동 차단부터 비웁니다.`, "오래된 수동 규칙을 정리하십시오.")
    : check("rule-capacity", "app", 1, "pass", "차단 규칙 여유", `${used}/${MAX_IP_RULES}개 사용 중`));

  // ── 웹 서버 ──
  const edge = edgeHealth();
  checks.push(edge.state === "ready"
    ? check("edge-log", "edge", 2, edge.backlogBytes >= 256 * 1024 ? "warn" : "pass", "nginx 로그 수집", edge.backlogBytes >= 256 * 1024 ? `처리 대기 ${Math.ceil(edge.backlogBytes / 1024)}KB — 1초 간격으로 따라잡는 중입니다.` : "10초마다 404·429를 위험 점수에 반영합니다.",
      edge.backlogBytes >= 256 * 1024 ? "보통 몇 분 안에 저절로 따라잡습니다. 계속 늘면 대규모 요청이 오는 중이니 기록 화면의 웹 서버 탭을 확인하십시오." : "")
    : edge.state === "disabled"
      ? check("edge-log", "edge", 2, production ? "warn" : "off", "nginx 로그 수집이 연결되지 않았습니다", "웹 서버가 거절한 요청(429)과 반복 404를 점수에 넣지 못합니다.", "배포 스크립트가 SECURITY_NGINX_LOG를 설정합니다. 수동 실행이면 이 값을 지정하십시오.")
      : check("edge-log", "edge", 2, "fail", "nginx 로그를 읽지 못합니다", "로그 파일이 없거나 읽기 권한이 없습니다.", "sudo ls -l /var/log/aegis-security/ 로 파일과 그룹 권한을 확인하십시오."));
  if (edge.serverErrors >= 20) checks.push(check("server-errors", "edge", 1, "warn", "서버 오류(5xx)가 늘었습니다", `최근 몇 분 동안 nginx가 5xx 응답 ${edge.serverErrors}건을 기록했습니다.`, "시스템 화면의 서버 오류 목록을 확인하십시오."));

  // ── 서버 ──
  const telemetry = hostTelemetry();
  const ingestion = hostIngestionStatus();
  checks.push(telemetry.state === "ready" && !ingestion?.failed
    ? check("host-telemetry", "host", 2, "pass", "서버 실시간 수집", "SSH 인증과 방화벽 상태를 1분마다 받습니다.")
    : telemetry.state === "disabled"
      ? check("host-telemetry", "host", 2, production ? "warn" : "off", "서버 수집이 연결되지 않았습니다", "SSH 무차별 대입을 탐지하지 못합니다.", "배포가 설치하는 aegis-security-collector 타이머 상태를 확인하십시오: systemctl status aegis-security-collector.timer")
      : check("host-telemetry", "host", 2, "fail", telemetry.state === "stale" ? "서버 수집이 멈췄습니다" : "서버 수집 결과를 읽지 못합니다", "수집기 결과가 3분 넘게 갱신되지 않았거나 형식이 맞지 않습니다.", "systemctl status aegis-security-collector.timer 와 journalctl -u aegis-security-collector 로 확인하십시오."));
  const host = hostSecuritySnapshot();
  if (!host) {
    checks.push(check("inventory", "host", 1, production ? "warn" : "off", "서버 설정 점검 결과가 없습니다", "배포 점검(security-inventory.py)이 아직 결과를 쓰지 않았습니다.", "다음 배포 또는 매일 점검 타이머가 결과를 만듭니다."));
  } else {
    const age = Date.now() - Date.parse(host.checkedAt);
    checks.push(age > 3 * 86400_000
      ? check("inventory", "host", 1, "warn", "서버 설정 점검이 3일 넘게 갱신되지 않았습니다", "매일 점검 타이머가 멈췄을 수 있습니다.", "systemctl status aegis-security-inventory.timer 로 확인하십시오.")
      : check("inventory", "host", 1, "pass", "서버 설정 점검", "배포 때와 매일 한 번 포트·SSH·권한을 점검합니다."));
    if (host.runnerIsRoot || host.runnerPasswordlessSudoAll) checks.push(check("privilege", "host", 3, "fail", "서버 전체 권한으로 확대 가능", "배포 러너가 root이거나 암호 없는 전체 sudo를 가집니다. 러너가 뚫리면 서버 전체가 넘어갑니다.", "배포에 필요한 명령만 sudoers에 허용하고 러너 계정을 분리하십시오."));
    else checks.push(check("privilege", "host", 3, "pass", "배포 계정 권한 제한", "러너가 root가 아니고 전체 sudo가 없습니다."));
    if (host.tcpChecked) {
      const exposed = host.listeners.some((r) => [3000, 3001].includes(r.port) && r.scope !== "loopback");
      checks.push(exposed
        ? check("app-port", "host", 3, "fail", "앱 포트가 외부에 열려 있습니다", "3000/3001 포트가 루프백이 아닌 주소에서 대기합니다. nginx를 거치지 않는 접근이 가능할 수 있습니다.", "HOSTNAME=127.0.0.1로 실행되는지와 방화벽을 확인하십시오.")
        : check("app-port", "host", 3, "pass", "앱 포트 내부 전용", "앱은 루프백에서만 대기합니다."));
    }
    if (host.sshChecked) {
      const password = [host.ssh.passwordauthentication, host.ssh.kbdinteractiveauthentication].includes("yes");
      checks.push(password
        ? check("ssh-password", "host", 2, "warn", "SSH 비밀번호 로그인이 허용돼 있습니다", "무차별 대입의 대상이 됩니다.", "키 로그인을 확인한 뒤 /etc/ssh/sshd_config에 PasswordAuthentication no를 두고 sshd를 다시 읽게 하십시오.")
        : check("ssh-password", "host", 2, "pass", "SSH 키 로그인만 허용", "비밀번호 로그인이 꺼져 있습니다."));
      if (host.ssh.permitrootlogin === "yes") checks.push(check("ssh-root", "host", 2, "warn", "SSH root 직접 로그인이 허용돼 있습니다", "root 계정으로 바로 로그인할 수 있습니다.", "PermitRootLogin prohibit-password 또는 no로 바꾸십시오."));
    }
  }
  const broken = telemetry.state === "ready" ? telemetry.data?.firewalls.flatMap((f) => f.blockedIps.filter((r) => ["unreachable", "partial"].includes(r.coverage))) ?? [] : [];
  if (broken.length) checks.push(check("firewall-order", "host", 1, "warn", `방화벽 차단 ${broken.length}건이 적용되지 않습니다`, "앞선 허용 규칙 때문에 서버 방화벽의 IP 차단이 닿지 않는 포트가 있습니다(웹 IP 차단과는 별개).", "서버 방화벽 상세에서 규칙 순서를 확인하십시오."));

  // ── 계정 ──
  const roles = countUsersByRole();
  const allowlist = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  checks.push(roles.admin === 0
    ? check("admins", "account", 2, "fail", "관리자 계정이 없습니다", "운영 화면을 쓸 수 있는 계정이 없습니다.", "ADMIN_EMAILS에 운영자 이메일을 두고 그 계정으로 처음 로그인하십시오.")
    : roles.admin > 3
      ? check("admins", "account", 2, "warn", `관리자가 ${roles.admin}명입니다`, "관리자 권한은 공격자가 가장 노리는 계정입니다.", "회원 화면에서 필요 없는 관리자 권한을 거두십시오.")
      : check("admins", "account", 2, "pass", "관리자 수 적정", `관리자 ${roles.admin}명`));
  if (production && allowlist.length === 0) checks.push(check("admin-allowlist", "account", 1, "warn", "ADMIN_EMAILS가 비어 있습니다", "새 관리자를 지정할 수 없습니다(운영에서는 첫 가입자를 관리자로 만들지 않습니다).", "배포 비밀값 ADMIN_EMAILS를 설정하십시오."));
  checks.push(check("sessions", "account", 1, "pass", "세션 보호", "세션마다 폐기·유휴 만료(관리자 7일, 학습자 14일)를 적용하고 위조 쿠키는 즉시 지웁니다."));

  // ── 저장소 ──
  const disk = diskUsage();
  if (disk) {
    const freeMb = Math.floor(disk.free / 1024 / 1024);
    checks.push(freeMb < 512
      ? check("disk", "data", 2, "fail", "디스크 여유가 부족합니다", `남은 공간 ${freeMb}MB — 큰 쓰기를 거절하고 있습니다.`, "오래된 로그·백업을 정리하거나 볼륨을 늘리십시오.")
      : freeMb < 1536
        ? check("disk", "data", 2, "warn", "디스크 여유가 줄고 있습니다", `남은 공간 ${freeMb}MB`, "로그 회전과 오래된 파일을 확인하십시오.")
        : check("disk", "data", 2, "pass", "디스크 여유", `남은 공간 ${(freeMb / 1024).toFixed(1)}GB`));
  }
  const integrity = getMeta("security_db_check");
  if (integrity) {
    const [result, at] = integrity.split("|");
    checks.push(result === "ok"
      ? check("db-integrity", "data", 2, "pass", "DB 무결성", `매일 점검 · 마지막 ${at && !Number.isNaN(Date.parse(at)) ? formatDateTime(at) : "기록 없음"}`)
      : check("db-integrity", "data", 2, "fail", "DB 무결성 점검 실패", "SQLite quick_check가 오류를 보고했습니다.", "서비스를 멈추고 백업에서 복구할지 검토하십시오."));
  }
  const errors = get<{ n: number }>("SELECT COUNT(*) AS n FROM server_errors WHERE at >= ?", new Date(Date.now() - 3600_000).toISOString())?.n ?? 0;
  if (errors >= 10) checks.push(check("app-errors", "data", 1, "warn", "앱 오류가 늘었습니다", `최근 1시간 서버 오류 ${errors}건`, "시스템 화면에서 오류 내용을 확인하십시오."));

  const scored = checks.filter((c) => c.status !== "off");
  const max = scored.reduce((n, c) => n + c.weight, 0);
  const got = scored.reduce((n, c) => n + (c.status === "pass" ? c.weight : c.status === "warn" ? c.weight / 2 : 0), 0);
  const score = max ? Math.round((got / max) * 100) : 100;
  const grade = score >= 95 ? "A+" : score >= 88 ? "A" : score >= 78 ? "B" : score >= 65 ? "C" : "D";
  const order: Record<CheckStatus, number> = { fail: 0, warn: 1, off: 2, pass: 3 };
  checks.sort((a, b) => order[a.status] - order[b.status] || b.weight - a.weight);
  return { score, grade, checks, checkedAt: new Date().toISOString() };
});
