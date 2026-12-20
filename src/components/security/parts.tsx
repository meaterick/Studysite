import Link from "next/link";
import { formatDateTime } from "@/lib/datetime";
import { AUDIT_ACTIONS, type AuditEntry } from "@/lib/security/audit";
import { INCIDENT_SEVERITY_LABEL, INCIDENT_STATUS, THREAT_FAMILIES, type ThreatFamily } from "@/lib/security/catalog";
import { parseEvidence, type Incident } from "@/lib/security/incidents";
import type { PostureCheck } from "@/lib/security/posture";
import SecurityForm from "./SecurityForm";
import styles from "./security.module.css";

export const base = "/operator/security";
export const eventsHref = (ip: string) => `${base}?view=events&ip=${encodeURIComponent(ip)}`;

const CHECK_MARK = {
  pass: { mark: "✓", label: "정상", cls: styles.markGood },
  warn: { mark: "!", label: "주의", cls: styles.markWarn },
  fail: { mark: "×", label: "조치 필요", cls: styles.markBad },
  off: { mark: "–", label: "해당 없음", cls: styles.markOff },
} as const;

/** 상태는 색만으로 구분하지 않는다: 모양(✓ ! ×)과 글자를 함께 둔다. */
export function StatusMark({ status }: { status: keyof typeof CHECK_MARK }) {
  const m = CHECK_MARK[status];
  return <span className={`${styles.statusMark} ${m.cls}`} role="img" aria-label={m.label}>{m.mark}</span>;
}

export function CheckRow({ check }: { check: PostureCheck }) {
  return (
    <div className={styles.check} data-check={check.id}>
      <StatusMark status={check.status} />
      <div className="min-w-0">
        <h3>{check.title} <span className="ml-1 text-[11px] font-normal text-ink-muted">{CHECK_MARK[check.status].label}</span></h3>
        <p>{check.detail}</p>
        {check.fix && check.status !== "pass" && <p className={styles.fix}>할 일 · {check.fix}</p>}
      </div>
    </div>
  );
}

export function FamilyBars({ families, max }: { families: Partial<Record<ThreatFamily, number>>; max: number }) {
  const rows = (Object.entries(families) as [ThreatFamily, number][]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (!rows.length) return null;
  return (
    <div className={styles.familyList}>
      {rows.map(([family, value]) => (
        <div key={family} className={styles.familyRow}>
          <span>{THREAT_FAMILIES[family]?.short ?? family}</span>
          <div className={styles.meter} aria-hidden="true"><div className={styles.meterFill} style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} /></div>
          <span>{Math.round(value)}</span>
        </div>
      ))}
    </div>
  );
}

const DECISIONS = {
  confirm: "확인함(정상)",
  block: "1일 차단",
  revoke: "이 계정 로그아웃",
  dismiss: "오탐 처리",
  resolve: "종료",
} as const;

function IncidentActions({ incident }: { incident: Incident }) {
  const open = incident.status === "active" || incident.status === "contained";
  if (!open && !incident.needs_review) return null;
  const decisions: (keyof typeof DECISIONS)[] = [];
  if (incident.needs_review) decisions.push("confirm");
  if (incident.suggestion === "block" && incident.ip && incident.status !== "contained") decisions.push("block");
  if (incident.suggestion === "revoke_sessions" && incident.user_id) decisions.push("revoke");
  decisions.push("dismiss", "resolve");
  return (
    <SecurityForm className={styles.actions}>
      <input type="hidden" name="operation" value="incident" />
      <input type="hidden" name="id" value={incident.id} />
      <label className="sr-only" htmlFor={`note-${incident.id}`}>메모</label>
      <input id={`note-${incident.id}`} name="note" maxLength={300} placeholder="메모(선택)" className={styles.noteInput} />
      {decisions.map((d, i) => (
        <button key={d} name="decision" value={d} className={`btn btn-sm ${i === 0 ? "btn-primary" : d === "resolve" ? "btn-ghost" : "btn-secondary"}`}>{DECISIONS[d]}</button>
      ))}
    </SecurityForm>
  );
}

export function IncidentCard({ incident, open = false }: { incident: Incident; open?: boolean }) {
  const evidence = parseEvidence(incident.evidence);
  const severityClass = incident.severity === "warning" ? styles.warning : styles.high;
  return (
    <article className={styles.row} data-incident-id={incident.id}>
      <div className={styles.rowTop}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`${styles.pill} ${severityClass}`}><span className={styles.dot} />{INCIDENT_SEVERITY_LABEL[incident.severity]}</span>
          <span className={styles.pill}>{INCIDENT_STATUS[incident.status]}</span>
          {incident.needs_review ? <span className={`${styles.pill} ${styles.high}`}>확인 필요</span> : null}
        </div>
        <time dateTime={incident.last_at} className="text-[11px] tabular-nums text-ink-muted">{formatDateTime(incident.last_at)}</time>
      </div>
      <h3 className={styles.rowTitle}>{incident.title}</h3>
      <p className="mt-1 text-xs text-ink-secondary">
        {incident.ip ? <Link href={eventsHref(incident.ip)} prefetch={false} className={`${styles.mono} underline underline-offset-4`}>{incident.ip}</Link>
          : incident.user_id ? <Link href={`/operator/members/${encodeURIComponent(incident.user_id)}`} prefetch={false} className="underline underline-offset-4">계정 {incident.user_id.slice(0, 8)}</Link> : "대상 정보 없음"}
        <span className="ml-2 text-ink-muted">처음 {formatDateTime(incident.first_at)} · 최고 위험 점수 {Math.round(incident.score_peak)} · 신호 {incident.signals.toLocaleString()}회</span>
      </p>
      {incident.needs_review ? <p className={styles.reason}>{incident.review_reason}</p> : null}
      {incident.response && <p className="mt-2 text-xs leading-relaxed text-ink-secondary"><strong className="font-semibold text-ink">자동 대응</strong> · {incident.response}</p>}
      {incident.note && <p className="mt-2 text-xs leading-relaxed text-ink-muted">처리 메모 · {incident.note}{incident.closed_by === "system" ? " (시스템)" : ""}</p>}
      <details open={open} className="mt-3">
        <summary className="cursor-pointer text-xs text-ink-secondary">탐지 근거</summary>
        <FamilyBars families={evidence.families} max={Math.max(100, incident.score_peak)} />
        {evidence.paths.length > 0 && <p className={`${styles.evidence} ${styles.mono} whitespace-pre-line`}>{evidence.paths.join("\n")}</p>}
        <p className="mt-2 text-[11px] text-ink-muted">위험 점수는 10분 반감기로 줄어듭니다. 경로는 쿼리를 뺀 최근 경로만 보관합니다.</p>
      </details>
      <IncidentActions incident={incident} />
    </article>
  );
}

export function AuditFeed({ entries, empty }: { entries: AuditEntry[]; empty: string }) {
  if (!entries.length) return <p className={styles.empty}>{empty}</p>;
  return (
    <div className={styles.feed}>
      {entries.map((e) => (
        <div key={e.id} className={styles.feedItem}>
          <time dateTime={e.at}>{formatDateTime(e.at)}</time>
          <p>
            <strong>{AUDIT_ACTIONS[e.action] ?? e.action}</strong>
            {e.target && <span className={`${styles.mono} ml-2 text-ink`}>{e.target}</span>}
            {e.actor !== "system" && <span className="ml-2 text-ink-muted">· {e.actor_name ?? e.actor.slice(0, 8)}</span>}
            {e.detail && <span className="block">{e.detail}</span>}
          </p>
        </div>
      ))}
    </div>
  );
}

export function Pager({ page, pages, total, unit, href }: { page: number; pages: number; total: number; unit: string; href: (page: number) => string }) {
  return (
    <nav aria-label="페이지" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
      <span>{total.toLocaleString()}{unit} · {page}/{pages} 페이지</span>
      <div className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} prefetch={false} className="btn btn-ghost btn-sm">이전</Link>}
        {page < pages && <Link href={href(page + 1)} prefetch={false} className="btn btn-ghost btn-sm">다음</Link>}
      </div>
    </nav>
  );
}

export function remaining(expires: string | null, now: number): string {
  if (!expires) return "만료 없음";
  const minutes = Math.max(0, Math.ceil((Date.parse(expires) - now) / 60_000));
  return minutes >= 1440 ? `${Math.floor(minutes / 1440)}일 ${Math.floor((minutes % 1440) / 60)}시간 남음`
    : minutes >= 60 ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분 남음` : `${minutes}분 남음`;
}
