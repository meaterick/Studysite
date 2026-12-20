import Link from "next/link";
import { formatDateTime } from "@/lib/datetime";
import { recentAudit } from "@/lib/security/audit";
import { automationHealth } from "@/lib/security/automation";
import { DEFENSE_LEVELS, POLICY_MODES, type DefenseLevel, type PolicyMode } from "@/lib/security/catalog";
import { eventWriterStatus, securitySummary } from "@/lib/security/events";
import { GEO_POLICIES, geoStatus, type GeoPolicy } from "@/lib/security/geo";
import { defenseState, formatMinutes, policyConfig, policyMode } from "@/lib/security/policy";
import { AuditFeed, base, Pager } from "./parts";
import SecurityForm from "./SecurityForm";
import styles from "./security.module.css";

const AUTOMATED = [
  ["요청마다", "차단 IP와 국외(한국 대역 밖) IP 거절, 민감 경로 탐색·비허용 메서드·외부 출처 변경 요청 거절, 위조·폐기된 로그인 쿠키 삭제"],
  ["신호마다", "IP·계정별 위험 점수 계산(10분 반감기) → 감시 기준을 넘으면 사건 열기 → 차단 기준을 넘으면 자동 차단"],
  ["재범", "같은 IP가 30일 안에 다시 차단되면 기간을 한 단계씩 늘림"],
  ["10초", "nginx 로그에서 반복 404·429를 점수에 반영"],
  ["15초", "서버 수집기의 SSH 인증 실패를 점수에 반영, 처음 보는 IP의 SSH 로그인은 확인 요청"],
  ["30초", "만료된 차단 해제 · 2시간 조용한 사건 자동 종료 · 공격 규모에 맞춰 방어 단계 조정"],
  ["5분", "보안 점검을 다시 돌려 나빠지거나 좋아진 항목을 기록"],
  ["1시간", "기록 보관 기한 정리(신호 30일, 사건·감사·이력 90일), 만료된 세션 삭제"],
  ["하루", "DB 무결성 점검(quick_check)과 최적화"],
  ["매주", "APNIC에서 한국 IP 대역 목록을 받아 검증한 뒤 교체(실패하면 지금 목록 유지)"],
] as const;

export default function AutomationView({ who, page }: { who: "system" | "people"; page: number }) {
  const mode = policyMode();
  const defense = defenseState();
  const config = policyConfig();
  const health = automationHealth();
  const writer = eventWriterStatus();
  const audit = recentAudit({ who, limit: 30, page });
  const pinned = !!defense.pinnedUntil;
  const geo = geoStatus();
  const summary = securitySummary();
  return (
    <section aria-labelledby="automation-heading">
      <h2 id="automation-heading" className="section-title">자동화 설정</h2>
      <p className="mt-2 text-sm text-ink-secondary">운영자가 고를 것은 자동 방어 정책과 국외 접속 차단 두 가지뿐입니다. 숫자 기준과 차단 기간은 정책과 방어 단계가 정합니다.</p>

      <div className={`${styles.columns} mt-5`}>
        <div className={styles.stack}>
          <section className={styles.panel} aria-labelledby="policy-heading">
            <div className={styles.panelHead}><h3 id="policy-heading">자동 방어 정책</h3><span className={styles.subtle}>현재 {POLICY_MODES[mode].label}</span></div>
            <SecurityForm className="grid gap-3 p-5">
              <input type="hidden" name="operation" value="policy" />
              <div className={styles.choice} role="radiogroup" aria-label="자동 방어 정책">
                {(Object.keys(POLICY_MODES) as PolicyMode[]).map((key) => (
                  <label key={key} className={styles.choiceItem}>
                    <input type="radio" name="mode" value={key} defaultChecked={mode === key} />
                    <span><strong>{POLICY_MODES[key].label}</strong><span>{POLICY_MODES[key].detail}</span></span>
                  </label>
                ))}
              </div>
              <div><button className="btn btn-primary btn-sm">정책 저장</button></div>
            </SecurityForm>
            <p className="border-t border-[var(--border-hairline)] px-5 py-4 text-xs leading-relaxed text-ink-muted">
              지금 기준 · 감시 {config.watch}점 · 자동 차단 {config.block}점 · 재범 단계 {config.ladder.map(formatMinutes).join(" → ")}.
              정책을 바꿔도 이미 적용된 차단은 만료 시각까지 유지됩니다.
            </p>
          </section>

          <section className={styles.panel} aria-labelledby="geo-heading">
            <div className={styles.panelHead}><h3 id="geo-heading">국외 접속 차단</h3><span className={styles.subtle}>{geo.killSwitch ? "비상 스위치로 꺼짐" : `현재 ${GEO_POLICIES[geo.policy].label}`}</span></div>
            <SecurityForm className="grid gap-3 p-5">
              <input type="hidden" name="operation" value="geo" />
              <div className={styles.choice} role="radiogroup" aria-label="국외 접속 차단">
                {(Object.keys(GEO_POLICIES) as GeoPolicy[]).map((key) => (
                  <label key={key} className={styles.choiceItem}>
                    <input type="radio" name="mode" value={key} defaultChecked={geo.saved === key} />
                    <span><strong>{GEO_POLICIES[key].label}</strong><span>{GEO_POLICIES[key].detail}</span></span>
                  </label>
                ))}
              </div>
              <div><button className="btn btn-primary btn-sm">국외 접속 설정 저장</button></div>
            </SecurityForm>
            <p className="border-t border-[var(--border-hairline)] px-5 py-4 text-xs leading-relaxed text-ink-muted">
              최근 24시간 해외 접속 거절 {summary.geo.toLocaleString()}회 · IP {summary.geoIps.toLocaleString()}개.
              한국 대역 IPv4 {geo.ipv4Ranges.toLocaleString()}개(주소 {geo.ipv4Addresses.toLocaleString()}개) · IPv6 {geo.ipv6Prefixes}개 · APNIC 기준일 {geo.sourceDate}({geo.origin === "refreshed" ? "자동 갱신한 목록" : "기본 목록"}).
              자동 갱신 {geo.autoRefresh ? (geo.refresh ? `${geo.refresh.ok ? "성공" : `실패(${geo.refresh.message})`} · ${formatDateTime(geo.refresh.at)}` : "대기(기준일 7일 뒤부터 매주)") : "꺼짐(운영 서버에서만 동작)"}.
              <br />허용 규칙에 넣은 IP와 로그인한 관리자는 해외에서도 들어올 수 있고, 사설·내부 주소는 판단하지 않습니다. 인증서 발급 확인(Let&apos;s Encrypt)은 nginx가 직접 처리해 영향을 받지 않습니다.
              {geo.killSwitch && <><br />SECURITY_GEO_BLOCK=0(비상 스위치)으로 실행 중이라 설정과 관계없이 차단하지 않습니다.</>}
            </p>
          </section>
        </div>

        <div className={styles.stack}>
          <section className={styles.panel} aria-labelledby="defense-heading">
            <div className={styles.panelHead}><h3 id="defense-heading">방어 단계</h3><span className={styles.subtle}>{pinned ? "운영자 고정" : "자동 조정"}</span></div>
            <div className="p-5">
              <p className="text-lg font-semibold text-ink">{DEFENSE_LEVELS[defense.level].label}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{DEFENSE_LEVELS[defense.level].detail}</p>
              <p className="mt-2 text-[11px] text-ink-muted">{defense.since ? `${formatDateTime(defense.since)}부터` : "시작 이후"}{defense.reason ? ` · ${defense.reason}` : ""}{defense.pinnedUntil ? ` · ${formatDateTime(defense.pinnedUntil)}까지 고정` : ""}</p>
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">10분 안에 위험 IP가 5개(또는 15분에 자동 차단 3건) 넘으면 경계, 20개(10건) 넘으면 공격 대응으로 올리고, 20분 동안 조용하면 한 단계씩 내립니다.</p>
              <SecurityForm className="mt-4 flex flex-wrap items-end gap-2">
                <input type="hidden" name="operation" value="defense" />
                <label className="text-xs text-ink-secondary">단계<select name="level" defaultValue={pinned ? defense.level : "elevated"} className="mt-1 block rounded-lg border border-[var(--border-hairline)] bg-card px-3 py-2 text-sm text-ink">{(Object.keys(DEFENSE_LEVELS) as DefenseLevel[]).map((l) => <option key={l} value={l}>{DEFENSE_LEVELS[l].label}</option>)}</select></label>
                <label className="text-xs text-ink-secondary">기간<select name="hours" defaultValue="1" className="mt-1 block rounded-lg border border-[var(--border-hairline)] bg-card px-3 py-2 text-sm text-ink"><option value="1">1시간</option><option value="6">6시간</option><option value="24">24시간</option></select></label>
                <button className="btn btn-secondary btn-sm">고정</button>
              </SecurityForm>
              {pinned && (
                <SecurityForm className="mt-2">
                  <input type="hidden" name="operation" value="defense" />
                  <input type="hidden" name="level" value="auto" />
                  <button className="btn btn-ghost btn-sm">자동 조정으로 되돌리기</button>
                </SecurityForm>
              )}
            </div>
          </section>
          <section className={styles.panel} aria-labelledby="loop-heading">
            <div className={styles.panelHead}><h3 id="loop-heading">자동화 상태</h3><span className={styles.subtle}>{health.state === "ready" ? "정상" : health.state === "stale" ? "멈춤" : "시작 안 됨"}</span></div>
            <p className="px-5 py-4 text-xs leading-relaxed text-ink-secondary">
              마지막 실행 {health.at ? formatDateTime(health.at) : "없음"} · 보안 기록 저장 {writer ? (writer.failed ? "실패" : `정상(${formatDateTime(writer.at)})`) : "대기"}
              <br />비상 스위치: SECURITY_IP_ENFORCEMENT=0으로 다시 배포하면 규칙은 남긴 채 차단 적용만 멈춥니다(잘못된 대량 차단 복구용).
            </p>
          </section>
        </div>
      </div>

      <section className={`${styles.panel} mt-5`} aria-labelledby="automated-heading">
        <div className={styles.panelHead}><h3 id="automated-heading">시스템이 대신 하는 일</h3></div>
        <dl className="grid gap-0">
          {AUTOMATED.map(([when, what]) => (
            <div key={when} className={styles.feedItem}><dt className="w-14 text-xs font-semibold text-ink">{when}</dt><dd className="text-xs leading-relaxed text-ink-secondary">{what}</dd></div>
          ))}
        </dl>
      </section>

      <section className="mt-8" aria-labelledby="audit-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 id="audit-heading" className="section-title">조치 기록</h3>
          <nav aria-label="조치 주체" className="flex gap-2">
            {([["system", "자동 대응"], ["people", "운영자"]] as const).map(([key, label]) => (
              <Link key={key} href={`${base}?view=automation&who=${key}`} prefetch={false} aria-current={who === key ? "page" : undefined} className={`btn btn-sm ${who === key ? "btn-primary" : "btn-secondary"}`}>{label}</Link>
            ))}
          </nav>
        </div>
        <div className={styles.panel}><AuditFeed entries={audit.entries} empty={who === "system" ? "아직 자동 대응 기록이 없습니다." : "운영자 조치 기록이 없습니다."} /></div>
        <Pager page={audit.page} pages={audit.pages} total={audit.total} unit="건" href={(p) => `${base}?view=automation&who=${who}&page=${p}`} />
      </section>
    </section>
  );
}
