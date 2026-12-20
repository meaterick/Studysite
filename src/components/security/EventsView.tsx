import Link from "next/link";
import { formatDateTime } from "@/lib/datetime";
import { SECURITY_KINDS, SEVERITY_LABEL } from "@/lib/security/catalog";
import { edgeCursor, edgeHealth, recentEdgeEvents } from "@/lib/security/edge";
import { querySecurityEvents, type SecurityFilters } from "@/lib/security/events";
import { listIpRules } from "@/lib/security/rules";
import HostTelemetryPanel from "./HostTelemetryPanel";
import { base, eventsHref, Pager } from "./parts";
import SecurityEventList from "./SecurityEventList";

const input = "rounded-lg border border-[var(--border-hairline)] bg-card px-3 py-2.5 text-sm text-ink";

export default function EventsView({ source, filters }: { source: "app" | "nginx" | "ssh"; filters: SecurityFilters }) {
  const href = (page = 1, extra: Record<string, string> = {}) => `${base}?${new URLSearchParams({
    view: "events", hours: String(filters.hours), kind: filters.kind, group: filters.group, severity: filters.severity, ip: filters.ip, page: String(page), ...extra,
  })}`;
  return (
    <>
      <nav aria-label="기록 출처" className="mb-6 flex flex-wrap gap-2">
        {([["app", "앱 보안 기록"], ["nginx", "nginx 요청"], ["ssh", "SSH 인증"]] as const).map(([key, label]) => (
          <Link key={key} href={`${base}?view=events&source=${key}`} prefetch={false} aria-current={source === key ? "page" : undefined} className={`btn btn-sm ${source === key ? "btn-primary" : "btn-secondary"}`}>{label}</Link>
        ))}
      </nav>
      {source === "app" && <AppEvents filters={filters} href={href} />}
      {source === "nginx" && <EdgeEvents />}
      {source === "ssh" && <HostTelemetryPanel logsOnly />}
    </>
  );
}

function AppEvents({ filters, href }: { filters: SecurityFilters; href: (page?: number, extra?: Record<string, string>) => string }) {
  const result = querySecurityEvents(filters);
  const modes = new Map(listIpRules().map((r) => [r.ip, r.mode]));
  return (
    <section aria-labelledby="events-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="events-heading" className="section-title">앱 보안 기록</h2><span className="text-xs text-ink-muted">한국 시각 · 마지막 발생 순</span></div>
      <div className="mb-4 flex flex-wrap gap-2">
        {([["", "전체"], ["detections", "탐지·자동 대응"], ["changes", "차단·설정 변경"]] as const).map(([key, label]) => (
          <Link key={key} href={href(1, { group: key, kind: "" })} prefetch={false} aria-current={filters.group === key ? "page" : undefined} className={`btn btn-sm ${filters.group === key ? "btn-primary" : "btn-secondary"}`}>{label}</Link>
        ))}
      </div>
      <form className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--border-hairline)] bg-card p-4" method="get">
        <input type="hidden" name="view" value="events" />
        <input type="hidden" name="group" value={filters.group} />
        <label className="flex flex-col gap-1 text-xs text-ink-secondary">기간<select name="hours" defaultValue={filters.hours} className={input}><option value="1">1시간</option><option value="24">24시간</option><option value="168">7일</option><option value="720">30일</option></select></label>
        <label className="flex min-w-0 flex-col gap-1 text-xs text-ink-secondary">종류<select name="kind" defaultValue={filters.kind} className={`${input} max-w-full`}><option value="">전체 종류</option>{Object.entries(SECURITY_KINDS).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-xs text-ink-secondary">위험도<select name="severity" defaultValue={filters.severity} className={input}><option value="">전체</option>{Object.entries(SEVERITY_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className="flex min-w-0 flex-col gap-1 text-xs text-ink-secondary">IP 주소<input name="ip" defaultValue={filters.ip} placeholder="정확한 IP 주소" maxLength={45} className={`${input} max-w-full`} /></label>
        <button className="btn btn-primary btn-sm">조회</button>
        <Link href={`${base}?view=events`} prefetch={false} className="btn btn-ghost btn-sm">초기화</Link>
      </form>
      <p className="mb-4 text-xs leading-relaxed text-ink-muted">같은 요청은 5분 단위로 묶어 횟수만 셉니다(30일·10,000묶음 보관). 요청 본문·쿠키·토큰·쿼리 문자열은 저장하지 않습니다. 기록을 펼치면 근거와 대응을 볼 수 있습니다.</p>
      <SecurityEventList events={result.events} ruleModes={modes} />
      <Pager page={result.page} pages={result.pages} total={result.total} unit="개 묶음" href={(p) => href(p)} />
    </section>
  );
}

function EdgeEvents() {
  const health = edgeHealth();
  const cursor = edgeCursor();
  const edge = recentEdgeEvents();
  return (
    <section aria-labelledby="edge-heading">
      <h2 id="edge-heading" className="section-title mb-3">nginx 요청 기록</h2>
      <p className="mb-3 text-sm text-ink-secondary">웹 서버가 기록한 4xx·5xx 응답입니다. 10초마다 이어 읽어 반복 404는 ‘주소 훑기’, 429는 ‘요청 폭주’ 점수로 반영합니다(줄마다 보안 기록을 남기지는 않습니다).</p>
      <div className="mb-5 rounded-xl bg-[var(--surface-card-2)] p-4 text-xs leading-relaxed text-ink-secondary">
        수집 상태 · {health.state === "ready" ? "정상" : health.state === "disabled" ? "연결 안 됨" : health.state === "stale" ? "45초 넘게 멈춤" : "읽기 실패"}
        {health.checkedAt && ` · 마지막 확인 ${formatDateTime(health.checkedAt)}`}
        {cursor && ` · 연결 이후 ${cursor.processed.toLocaleString()}줄 처리`}
        {health.backlogBytes > 0 && ` · 처리 대기 ${Math.ceil(health.backlogBytes / 1024)}KB`}
      </div>
      {edge.state !== "ready" ? (
        <p role="status" className="callout callout-warn">{edge.state === "disabled" ? "nginx 로그 연결이 설정되지 않았습니다(SECURITY_NGINX_LOG)." : "nginx 로그를 읽지 못했습니다. 파일과 읽기 권한을 확인하십시오."}</p>
      ) : (
        <>
          <p className="mb-4 text-xs text-ink-muted">현재 파일의 마지막 512KB에서 최근 100건{edge.truncated ? " · 그 이전 기록 있음" : ""}</p>
          <div className="space-y-2">
            {edge.events.length ? edge.events.map((e, i) => (
              <article key={i} className="rounded-xl border border-[var(--border-hairline)] bg-card p-4">
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink">
                    HTTP {e.status} · {e.limited ? "요청 한도 초과" : e.probe ? "민감 경로 탐색" : e.status >= 500 ? "서버 오류" : "실패 응답"}
                    {e.induced && <span className="ml-2 font-normal text-ink-muted">다른 사이트가 유도 · 균형 정책에선 단독 차단 없음</span>}
                  </span>
                  <time dateTime={e.at} className="text-ink-muted">{formatDateTime(e.at)}</time>
                </div>
                <p className="mt-2 break-all font-mono text-xs text-ink-secondary"><Link className="underline underline-offset-4" href={eventsHref(e.ip)} prefetch={false}>{e.ip}</Link> · {e.method} {e.path}</p>
              </article>
            )) : <p className="rounded-xl bg-[var(--surface-card-2)] p-5 text-sm text-ink-muted">현재 파일에 표시할 요청이 없습니다.</p>}
          </div>
        </>
      )}
    </section>
  );
}
