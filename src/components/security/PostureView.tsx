import { formatDateTime } from "@/lib/datetime";
import { AREA_LABEL, evaluatePosture, type CheckArea } from "@/lib/security/posture";
import { sessionStats } from "@/lib/security/sessions";
import HostSecurityPanel from "./HostSecurityPanel";
import HostTelemetryPanel from "./HostTelemetryPanel";
import { CheckRow } from "./parts";
import styles from "./security.module.css";

export default function PostureView() {
  const posture = evaluatePosture();
  const sessions = sessionStats();
  const areas = (Object.keys(AREA_LABEL) as CheckArea[]).map((area) => ({ area, checks: posture.checks.filter((c) => c.area === area) })).filter((a) => a.checks.length);
  const counts = { fail: 0, warn: 0, pass: 0, off: 0 };
  for (const c of posture.checks) counts[c.status]++;
  return (
    <section aria-labelledby="posture-heading">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="posture-heading" className="section-title">보안 점검</h2>
          <p className="mt-2 text-sm text-ink-secondary">화면을 열 때마다 다시 점검하고, 자동화가 5분마다 결과를 비교해 나빠지거나 좋아진 항목을 기록합니다.</p>
        </div>
        <div className={styles.grade}><strong>{posture.grade}</strong><span>{posture.score}점 · {formatDateTime(posture.checkedAt)}</span></div>
      </div>
      <p className="mb-5 text-xs text-ink-muted">조치 필요 {counts.fail} · 주의 {counts.warn} · 정상 {counts.pass}{counts.off ? ` · 해당 없음 ${counts.off}` : ""} · 활성 세션 {sessions.active}개(계정 {sessions.users}개, 관리자 세션 {sessions.adminSessions}개)</p>
      <div className={styles.stack}>
        {areas.map(({ area, checks }) => (
          <section key={area} className={styles.panel} aria-label={AREA_LABEL[area]}>
            <div className={styles.panelHead}><h3>{AREA_LABEL[area]}</h3><span className={styles.subtle}>{checks.filter((c) => c.status === "pass").length}/{checks.length} 정상</span></div>
            {checks.map((check) => <CheckRow key={check.id} check={check} />)}
          </section>
        ))}
      </div>
      <details id="host-firewall" className="mt-6 rounded-2xl border border-[var(--border-hairline)] p-5">
        <summary className="cursor-pointer font-semibold text-ink">서버 방화벽 규칙·차단 IP 상세</summary>
        <div className="mt-6"><HostTelemetryPanel /></div>
      </details>
      <details id="host-inventory" className="mt-4 rounded-2xl border border-[var(--border-hairline)] p-5">
        <summary className="cursor-pointer font-semibold text-ink">서버 설정·포트·패키지 상세</summary>
        <div className="mt-6"><HostSecurityPanel /></div>
      </details>
    </section>
  );
}
