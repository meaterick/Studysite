import Link from "next/link";
import { formatDateTime } from "@/lib/datetime";
import { THREAT_FAMILIES, type ThreatFamily } from "@/lib/security/catalog";
import type { OverviewState } from "@/lib/security/dashboard";
import { AuditFeed, base, CheckRow, eventsHref, IncidentCard } from "./parts";
import ThreatTimeline from "./ThreatTimeline";
import styles from "./security.module.css";

const ACTOR_STATE = { clear: "기록 중", watch: "감시 중", blocked: "자동 차단", review: "확인 요청" } as const;

export default function OverviewView({ state }: { state: OverviewState }) {
  const { status, attention, defense, mode, posture, failing, incidents, review, rules, summary, engine, health } = state;
  const heroClass = status === "calm" ? styles.heroCalm : status === "attention" ? styles.heroAttention : styles.heroStopped;
  const headline = status === "stopped"
    ? state.enforcing ? "자동 방어 루프가 멈췄습니다" : "IP 차단 적용이 꺼져 있습니다(복구 모드)"
    : status === "attention" ? `확인이 필요한 일 ${attention}건` : "자동 방어 작동 중 — 지금 운영자가 할 일은 없습니다";
  const mark = status === "calm" ? { cls: styles.markGood, sym: "✓", label: "정상" } : status === "attention" ? { cls: styles.markWarn, sym: "!", label: "확인 필요" } : { cls: styles.markBad, sym: "×", label: "중단" };
  return (
    <>
      <section className={`${styles.hero} ${heroClass}`} aria-labelledby="security-status">
        <div className="min-w-0">
          <h2 id="security-status" className={styles.heroTitle}>
            <span className={`${styles.statusMark} ${mark.cls}`} role="img" aria-label={mark.label}>{mark.sym}</span>
            {headline}
          </h2>
          <p className={styles.heroMeta}>
            방어 단계 <strong className="text-ink">{defense.label}</strong>{defense.pinnedUntil ? ` (운영자 고정 · ${formatDateTime(defense.pinnedUntil)}까지)` : " (자동 조정)"} ·
            {" "}정책 <strong className="text-ink">{mode.label}</strong> · 마지막 자동 점검 {health.at ? formatDateTime(health.at) : "없음"}
          </p>
          <p className={styles.heroMeta}>
            {status === "stopped"
              ? state.enforcing ? "30초 주기 자동화가 90초 넘게 돌지 않았습니다. 서버 로그(pm2 logs)를 확인하십시오. 요청 입구의 차단은 계속 동작합니다." : "SECURITY_IP_ENFORCEMENT=0으로 실행 중이라 규칙을 저장만 하고 적용하지 않습니다. 복구가 끝났으면 설정을 지우고 다시 배포하십시오."
              : defense.level !== "normal" ? defense.detail : "탐지·자동 차단·재범 연장·만료 해제·사건 종료·보관 정리를 시스템이 처리합니다."}
          </p>
        </div>
        <Link href={`${base}?view=posture`} prefetch={false} className={styles.grade} aria-label={`보안 점검 ${posture.grade}, ${posture.score}점`}>
          <strong>{posture.grade}</strong>
          <span>보안 점검 {posture.score}점 →</span>
        </Link>
      </section>

      <dl className={styles.kpis}>
        <Link href={`${base}?view=incidents&filter=review`} prefetch={false} className={`${styles.kpi} ${incidents.review ? styles.kpiAlert : ""}`}>
          <dt>확인 필요</dt><dd>{incidents.review}</dd><p>자동으로 끝낼 수 없는 사건</p>
        </Link>
        <Link href={`${base}?view=rules`} prefetch={false} className={styles.kpi}>
          <dt>자동 차단 중</dt><dd>{rules.automatic}</dd><p>전체 차단 {rules.deny} · 허용 {rules.allow}</p>
        </Link>
        <Link href={`${base}?view=events&group=detections`} prefetch={false} className={styles.kpi}>
          <dt>위협 신호 · 24시간</dt><dd>{summary.signals.toLocaleString()}</dd><p>위험 IP {summary.ips.toLocaleString()}개 · 거절 {summary.refused.toLocaleString()}회 · 해외 거절 {summary.geo.toLocaleString()}회</p>
        </Link>
        <Link href={`${base}?view=automation`} prefetch={false} className={styles.kpi}>
          <dt>자동 처리 · 24시간</dt><dd>{state.automated.toLocaleString()}</dd><p>차단 {(state.actions.auto_block ?? 0) + (state.actions.auto_escalate ?? 0)} · 해제 {state.actions.auto_release ?? 0} · 사건 종료 {state.actions.auto_resolve ?? 0}</p>
        </Link>
      </dl>

      <section className={styles.panel} aria-labelledby="todo-heading">
        <div className={styles.panelHead}>
          <h2 id="todo-heading">확인이 필요한 일</h2>
          <span className={styles.subtle}>사건 {incidents.review}건 · 점검 {failing.length}건</span>
        </div>
        {review.length === 0 && failing.length === 0 ? (
          <p className={styles.empty}>없습니다. 탐지·차단·해제·사건 종료는 모두 자동으로 처리되고 있습니다.<br />새로 확인할 일이 생기면 메뉴의 ‘사건’과 ‘보안 점검’에 숫자가 붙습니다.</p>
        ) : (
          <>
            {review.map((incident) => <IncidentCard key={incident.id} incident={incident} open />)}
            {incidents.review > review.length && <Link href={`${base}?view=incidents&filter=review`} prefetch={false} className={`${styles.row} text-xs text-ink-secondary`}>나머지 {incidents.review - review.length}건 더 보기 →</Link>}
            {failing.map((check) => <CheckRow key={check.id} check={check} />)}
          </>
        )}
      </section>

      <section className={`${styles.panel} mt-5`} aria-labelledby="timeline-heading">
        <div className={styles.panelHead}><h2 id="timeline-heading">최근 24시간</h2><span className={styles.subtle}>열린 사건 {incidents.open} · 오늘 새 사건 {incidents.opened24h} · 자동 종료 {incidents.autoClosed}</span></div>
        <div className="p-5"><ThreatTimeline points={state.timeline} /></div>
      </section>

      <div className={`${styles.columns} mt-5`}>
        <section className={styles.panel} aria-labelledby="watch-heading">
          <div className={styles.panelHead}>
            <h2 id="watch-heading">지금 위험 점수가 쌓인 대상</h2>
            <span className={styles.subtle}>감시 기준 {engine.config.watch} · 자동 차단 기준 {engine.config.block} · 추적 {engine.tracked.toLocaleString()}</span>
          </div>
          {engine.top.length === 0 ? <p className={styles.empty}>점수가 쌓인 대상이 없습니다.</p> : engine.top.map((actor) => {
            const ratio = Math.min(100, (actor.score / engine.config.block) * 100);
            const families = (Object.entries(actor.families) as [ThreatFamily, number][]).sort((a, b) => b[1] - a[1]).slice(0, 3)
              .map(([f, v]) => `${THREAT_FAMILIES[f]?.short ?? f} ${v}`).join(" · ");
            return (
              <div key={actor.subject} className={styles.row}>
                <div className={styles.rowTop}>
                  <span className={`${styles.mono} text-xs text-ink`}>{actor.ip ? <Link href={eventsHref(actor.ip)} prefetch={false} className="underline underline-offset-4">{actor.ip}</Link> : `계정 ${actor.userId.slice(0, 8)}`}</span>
                  <span className={`${styles.pill} ${actor.state === "blocked" || actor.state === "review" ? styles.high : ""}`}>{ACTOR_STATE[actor.state]}</span>
                </div>
                <div className={styles.meter} role="img" aria-label={`위험 점수 ${actor.score}, 자동 차단 기준 ${engine.config.block}`}>
                  <div className={`${styles.meterFill} ${ratio >= 100 ? styles.meterHot : ratio >= 40 ? styles.meterWarm : ""}`} style={{ width: `${ratio}%` }} />
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">점수 {actor.score} · {families || "—"} · 신호 {actor.hits.toLocaleString()}회 · 마지막 {formatDateTime(actor.last)}</p>
              </div>
            );
          })}
        </section>
        <section className={styles.panel} aria-labelledby="feed-heading">
          <div className={styles.panelHead}><h2 id="feed-heading">자동 대응 기록</h2><Link href={`${base}?view=automation`} prefetch={false} className={styles.subtle}>전체 보기 →</Link></div>
          <AuditFeed entries={state.feed} empty="아직 자동 대응이 없습니다." />
        </section>
      </div>
    </>
  );
}
