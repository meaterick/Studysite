import Link from "next/link";
import { formatDateTime } from "@/lib/datetime";
import { blockedIpActivity } from "@/lib/security/events";
import { formatMinutes } from "@/lib/security/policy";
import { ipEnforcementEnabled, ipRuleHistory, listIpRules, MAX_IP_RULES, RULE_MINUTES } from "@/lib/security/rules";
import { base, eventsHref, Pager, remaining } from "./parts";
import SecurityForm from "./SecurityForm";
import styles from "./security.module.css";

const input = "w-full rounded-lg border border-[var(--border-hairline)] bg-card px-3 py-2.5 text-sm text-ink";
const ACTION_LABEL = { saved: "설정", removed: "해제", expired: "만료", existing: "기존 규칙" } as const;

export default function RulesView({ mode, source, query, page, historyIp, historyPage, ownIp, now }: {
  mode: "deny" | "allow" | "all"; source: "" | "auto" | "manual"; query: string; page: number; historyIp: string; historyPage: number; ownIp: string; now: number;
}) {
  const rules = listIpRules();
  const activity = blockedIpActivity();
  const deny = rules.filter((r) => r.mode === "deny");
  const filtered = rules.filter((r) => (mode === "all" || r.mode === mode) && (!source || r.source === source) && r.ip.includes(query));
  const pages = Math.max(1, Math.ceil(filtered.length / 20));
  const current = Math.min(page, pages);
  const params = (extra: Record<string, string>) => `${base}?${new URLSearchParams({ view: "rules", mode, ...(source ? { source } : {}), ...(query ? { q: query } : {}), ...extra })}`;
  const history = ipRuleHistory(historyIp, historyPage);
  return (
    <section aria-labelledby="rules-heading">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="rules-heading" className="section-title">IP 규칙</h2>
          <p className="mt-2 text-sm text-ink-secondary">자동 차단은 기간이 끝나면 스스로 풀리고, 재범이면 15분→1시간→6시간→1일→7일로 길어집니다. 운영자 규칙(허용 포함)은 자동 차단이 덮어쓰지 않습니다.</p>
        </div>
        <span className="rounded-full bg-[var(--surface-card-2)] px-3 py-2 text-xs text-ink-secondary">현재 IP {ownIp || "확인 불가"}</span>
      </div>
      {!ipEnforcementEnabled() && <p role="status" className="callout callout-warn mb-4">복구 모드 · IP 차단 적용이 꺼져 있습니다(SECURITY_IP_ENFORCEMENT=0). 규칙은 저장되지만 적용하지 않습니다.</p>}

      <dl className={styles.kpis}>
        <div className={styles.kpi}><dt>차단 중</dt><dd>{deny.length}</dd><p>자동 {deny.filter((r) => r.source === "auto").length} · 운영자 {deny.filter((r) => r.source === "manual").length}</p></div>
        <div className={styles.kpi}><dt>허용 목록</dt><dd>{rules.length - deny.length}</dd><p>허용 IP는 자동 차단하지 않고 확인 요청만 올립니다</p></div>
        <div className={styles.kpi}><dt>규칙 저장소</dt><dd>{rules.length}<span className="text-sm font-medium text-ink-muted">/{MAX_IP_RULES}</span></dd><p>가득 차면 가장 먼저 끝나는 자동 차단부터 비웁니다</p></div>
        <div className={styles.kpi}><dt>거절한 요청 · 24시간</dt><dd>{Object.values(activity).reduce((n, a) => n + a.count, 0).toLocaleString()}</dd><p>차단 IP가 보낸 요청</p></div>
      </dl>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <nav aria-label="규칙 종류" className="flex flex-wrap gap-2">
          {([["deny", "차단 중"], ["allow", "허용 목록"], ["all", "전체"]] as const).map(([key, label]) => (
            <Link key={key} href={`${base}?${new URLSearchParams({ view: "rules", mode: key })}`} prefetch={false} aria-current={mode === key ? "page" : undefined} className={`btn btn-sm ${mode === key ? "btn-primary" : "btn-secondary"}`}>{label}</Link>
          ))}
        </nav>
        <form method="get" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="view" value="rules" />
          <input type="hidden" name="mode" value={mode} />
          <label className="text-xs text-ink-secondary">IP 검색<input name="q" defaultValue={query} maxLength={45} placeholder="IP 일부" className={`mt-1 ${input}`} /></label>
          <label className="text-xs text-ink-secondary">설정 방식<select name="source" defaultValue={source} className={`mt-1 ${input}`}><option value="">전체</option><option value="auto">자동 탐지</option><option value="manual">운영자</option></select></label>
          <button className="btn btn-secondary btn-sm">적용</button>
        </form>
      </div>

      <div className={styles.panel}>
        {filtered.length === 0 ? (
          <div className={styles.empty}><p className="font-semibold text-ink">{mode === "deny" && !query && !source ? "현재 차단된 IP가 없습니다" : "조건에 맞는 활성 규칙이 없습니다"}</p><p className="mt-1">만료·해제된 규칙은 아래 변경 이력에 남습니다.</p></div>
        ) : filtered.slice((current - 1) * 20, current * 20).map((r) => (
          <article key={r.ip} className={styles.row} data-rule-ip={r.ip}>
            <div className={styles.rowTop}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`${styles.pill} ${r.mode === "deny" ? styles.high : ""}`}>{r.mode === "deny" ? "차단 중" : "허용 중"}</span>
                <span className="text-xs text-ink-muted">{r.source === "auto" ? "자동 탐지" : "운영자"}</span>
                <span className={`${styles.mono} text-sm font-semibold text-ink`}>{r.ip}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={eventsHref(r.ip)} prefetch={false} className="btn btn-ghost btn-sm">기록</Link>
                <SecurityForm>
                  <input type="hidden" name="operation" value="unblock" />
                  <input type="hidden" name="ip" value={r.ip} />
                  <button className="btn btn-secondary btn-sm" aria-label={`${r.ip} ${r.mode === "deny" ? "차단 해제" : "허용 해제"}`}>{r.mode === "deny" ? "차단 해제" : "허용 해제"}</button>
                </SecurityForm>
              </div>
            </div>
            <p className="break-words text-xs text-ink-secondary">{r.reason}</p>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-[11px] sm:grid-cols-4">
              <div><dt className="text-ink-muted">만료까지</dt><dd className="mt-0.5 font-semibold text-ink">{remaining(r.expires_at, now)}</dd></div>
              <div><dt className="text-ink-muted">설정 시각</dt><dd className="mt-0.5 text-ink-secondary">{formatDateTime(r.created_at)}</dd></div>
              <div><dt className="text-ink-muted">거절한 요청 · 24시간</dt><dd className="mt-0.5 font-semibold tabular-nums text-ink">{(activity[r.ip]?.count ?? 0).toLocaleString()}회</dd></div>
              <div><dt className="text-ink-muted">마지막 거절</dt><dd className="mt-0.5 text-ink-secondary">{activity[r.ip] ? formatDateTime(activity[r.ip].lastAt) : "기록 없음"}</dd></div>
            </dl>
          </article>
        ))}
      </div>
      <Pager page={current} pages={pages} total={filtered.length} unit="개" href={(p) => params({ page: String(p) })} />

      <details className="mt-8 rounded-2xl border border-[var(--border-hairline)] bg-card p-5" open={!!query && filtered.length === 0}>
        <summary className="cursor-pointer font-semibold text-ink">IP 직접 차단·허용</summary>
        <p className="mt-3 text-xs leading-relaxed text-ink-secondary">대부분은 시스템이 자동으로 막고 풉니다. 공인 IP 하나에만 적용하며, 같은 IP를 쓰는 다른 이용자도 영향을 받습니다. 본인 IP는 차단할 수 없고, 기존 규칙은 새 설정으로 바뀝니다.</p>
        <SecurityForm className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-ink-secondary">IP 주소<input name="ip" defaultValue={query} required maxLength={45} placeholder="IPv4 또는 IPv6" className={`mt-1 ${input}`} /></label>
          <label className="text-xs text-ink-secondary">기간<select name="minutes" defaultValue="1440" className={`mt-1 ${input}`}>{RULE_MINUTES.map((m) => <option key={m} value={m}>{formatMinutes(m)}</option>)}</select></label>
          <label className="text-xs text-ink-secondary sm:col-span-2">사유<input name="reason" required maxLength={200} placeholder="예: 환경 파일을 반복 탐색함" className={`mt-1 ${input}`} /></label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button name="operation" value="block" disabled={!ownIp} className="btn btn-primary btn-sm">차단</button>
            <button name="operation" value="allow" className="btn btn-secondary btn-sm">허용 목록에 등록</button>
          </div>
          {!ownIp && <p className="text-xs text-ink-muted sm:col-span-2">본인 IP를 확인할 수 없어(TRUST_PROXY 미설정) 차단은 저장할 수 없습니다.</p>}
        </SecurityForm>
      </details>

      <section className="mt-10" aria-labelledby="ip-history">
        <h2 id="ip-history" className="section-title">차단·허용 변경 이력</h2>
        <p className="mb-4 mt-2 text-xs leading-relaxed text-ink-muted">설정·해제·만료를 90일·5,000건까지 보관합니다. 자동 차단 횟수(재범 단계)도 이 이력으로 계산합니다.</p>
        <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="view" value="rules" />
          <label className="flex flex-col gap-1 text-xs text-ink-secondary">이력 IP<input className={input} name="hip" defaultValue={historyIp} maxLength={45} placeholder="정확한 IP 주소" /></label>
          <button className="btn btn-secondary btn-sm">이력 조회</button>
          {historyIp && <Link href={`${base}?view=rules`} prefetch={false} className="btn btn-ghost btn-sm">전체 IP</Link>}
        </form>
        <div className={styles.panel}>
          {history.entries.length === 0 ? <p className={styles.empty}>표시할 변경 이력이 없습니다.</p> : history.entries.map((h) => (
            <div key={h.id} className={styles.feedItem}>
              <time dateTime={h.at}>{formatDateTime(h.at)}</time>
              <p>
                <strong>{ACTION_LABEL[h.action]}</strong>
                <span className={`${styles.mono} ml-2 text-ink`}>{h.ip}</span>
                <span className="ml-2 text-ink-muted">{h.mode === "deny" ? "차단" : "허용"} · {h.source === "auto" ? "자동" : "운영자"}{h.expires_at ? ` · 만료 ${formatDateTime(h.expires_at)}` : ""}</span>
                <span className="block">{h.reason}</span>
              </p>
            </div>
          ))}
        </div>
        <Pager page={history.page} pages={history.pages} total={history.total} unit="건" href={(p) => `${base}?${new URLSearchParams({ view: "rules", ...(historyIp ? { hip: historyIp } : {}), hpage: String(p) })}`} />
      </section>
    </section>
  );
}
