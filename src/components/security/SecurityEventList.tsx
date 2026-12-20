import Link from "next/link";
import { formatDateTime } from "@/lib/datetime";
import { kindDef, SEVERITY_LABEL } from "@/lib/security/catalog";
import type { SecurityEvent } from "@/lib/security/events";

export default function SecurityEventList({ events, ruleModes }: { events: SecurityEvent[]; ruleModes: Map<string, string> }) {
  if (events.length === 0) {
    return <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] px-5 py-12 text-center text-sm text-ink-muted">조건에 맞는 보안 기록이 없습니다.</div>;
  }
  return (
    <div className="space-y-3">
      {events.map((e) => {
        const def = kindDef(e.kind);
        return (
          <article key={e.id} className="rounded-2xl border border-[var(--border-hairline)] bg-card p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-md bg-[var(--surface-card-2)] px-2 py-1 text-xs font-semibold ${e.severity === "high" ? "text-[var(--status-critical)]" : "text-ink-secondary"}`}>{SEVERITY_LABEL[e.severity]}</span>
                  <h3 className="text-sm font-semibold text-ink">{def?.label ?? e.kind}</h3>
                  <span className="text-xs tabular-nums text-ink-muted">{e.count.toLocaleString()}회{e.status ? ` · HTTP ${e.status}` : ""}</span>
                </div>
                <p className="mt-3 break-all font-mono text-xs text-ink-secondary">
                  {e.ip ? <Link href={`/operator/security?view=events&ip=${encodeURIComponent(e.ip)}`} prefetch={false} className="underline underline-offset-4">{e.ip}</Link> : e.user_id === "system" ? "자동 방어" : "IP 정보 없음"}
                  <span className="ml-3 text-ink-muted">{e.ip && ruleModes.get(e.ip) === "deny" ? "차단 중" : e.ip && ruleModes.get(e.ip) === "allow" ? "허용 중" : ""}</span>
                </p>
                {(e.path || e.method) && <p className="mt-2 break-all font-mono text-xs text-ink-muted">{e.method} {e.path || "서버 액션"}</p>}
                {e.detail && <p className="mt-2 break-words text-xs text-ink-secondary">{e.detail}</p>}
              </div>
              <time dateTime={e.last_at} className="text-xs tabular-nums text-ink-muted">{formatDateTime(e.last_at)}</time>
            </div>
            <details className="mt-4 border-t border-[var(--border-hairline)] pt-3">
              <summary className="cursor-pointer text-xs text-ink-secondary">근거·대응 보기</summary>
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-ink-secondary">
                <p>{def?.advice}</p>
                <p className="text-ink-muted">첫 발생 {formatDateTime(e.first_at)} · 마지막 발생 {formatDateTime(e.last_at)}{e.user_id && e.user_id !== "system" ? ` · 계정 ID ${e.user_id}` : ""}</p>
                {e.ip && (
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/operator/security?view=incidents&filter=all&ip=${encodeURIComponent(e.ip)}`} prefetch={false} className="btn btn-secondary btn-sm">이 IP의 사건</Link>
                    <Link href={`/operator/security?view=rules&mode=all&q=${encodeURIComponent(e.ip)}&hip=${encodeURIComponent(e.ip)}`} prefetch={false} className="btn btn-ghost btn-sm">IP 규칙·변경 이력</Link>
                  </div>
                )}
              </div>
            </details>
          </article>
        );
      })}
    </div>
  );
}
