import Link from "next/link";
import { INCIDENT_FILTERS, listIncidents, type IncidentFilter } from "@/lib/security/incidents";
import { base, IncidentCard, Pager } from "./parts";
import styles from "./security.module.css";

export default function IncidentsView({ filter, ip, page }: { filter: IncidentFilter; ip: string; page: number }) {
  const result = listIncidents(filter, ip, page);
  const href = (p: number, f: IncidentFilter = filter) => `${base}?${new URLSearchParams({ view: "incidents", filter: f, ...(ip ? { ip } : {}), page: String(p) })}`;
  return (
    <section aria-labelledby="incidents-heading">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="incidents-heading" className="section-title">사건</h2>
          <p className="mt-2 text-sm text-ink-secondary">위험 점수가 감시 기준을 넘으면 사건이 열리고, 자동 차단되면 ‘자동 차단됨’, 2시간 조용하면 스스로 닫힙니다.</p>
        </div>
        <form method="get" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="view" value="incidents" />
          <input type="hidden" name="filter" value={filter} />
          <label className="flex flex-col gap-1 text-xs text-ink-secondary">IP
            <input name="ip" defaultValue={ip} maxLength={45} placeholder="정확한 IP 주소" className="rounded-lg border border-[var(--border-hairline)] bg-card px-3 py-2 text-sm text-ink" />
          </label>
          <button className="btn btn-secondary btn-sm">찾기</button>
          {ip && <Link href={href(1)} prefetch={false} className="btn btn-ghost btn-sm">전체</Link>}
        </form>
      </div>
      <nav aria-label="사건 상태" className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(INCIDENT_FILTERS) as IncidentFilter[]).map((key) => (
          <Link key={key} href={`${base}?${new URLSearchParams({ view: "incidents", filter: key, ...(ip ? { ip } : {}) })}`} prefetch={false} aria-current={filter === key ? "page" : undefined}
            className={`btn btn-sm ${filter === key ? "btn-primary" : "btn-secondary"}`}>{INCIDENT_FILTERS[key]}</Link>
        ))}
      </nav>
      <div className={styles.panel}>
        {result.incidents.length === 0
          ? <p className={styles.empty}>{filter === "review" ? "확인이 필요한 사건이 없습니다. 시스템이 모두 자동으로 처리했습니다." : "조건에 맞는 사건이 없습니다."}</p>
          : result.incidents.map((incident) => <IncidentCard key={incident.id} incident={incident} open={!!incident.needs_review} />)}
      </div>
      <Pager page={result.page} pages={result.pages} total={result.total} unit="건" href={(p) => href(p)} />
      <p className="mt-4 text-xs leading-relaxed text-ink-muted">
        ‘확인함(정상)’은 확인 요청만 내리고 사건은 조용해지면 자동으로 닫힙니다. ‘오탐 처리’는 사건을 닫고 그 IP의 자동 차단을 풉니다.
        종료·오탐 처리 뒤 같은 대상에서 신호가 다시 오면 새 사건으로 엽니다. 종료된 사건은 90일 보관합니다.
      </p>
    </section>
  );
}
