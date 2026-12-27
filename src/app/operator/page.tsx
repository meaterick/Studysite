import Link from "@/components/Link";
import { requireAdmin } from "@/lib/dal";
import { securityHeadline } from "@/lib/security/dashboard";
import { countOpenContentReports } from "@/lib/reportStore";
import { countUsersByRole } from "@/lib/userStore";
import { checkStatMap, moduleActivity } from "@/lib/operatorStats";
import { FIELDS, fieldModuleCode } from "@/content/catalog";
import PageHeader from "@/components/PageHeader";
import NextStep from "@/components/NextStep";

export const metadata = { title: "운영자 대시보드" };

export default async function OperatorHome() {
  await requireAdmin("/operator");
  const security = securityHeadline();
  const openReports = countOpenContentReports();
  const members = countUsersByRole().member;
  const lowChecks = [...checkStatMap().values()].filter((s) => s.low).length;
  const activity = moduleActivity();

  const stats = [
    { label: "미처리 제보", value: openReports, href: "/operator/reports", hot: openReports > 0 },
    { label: "학습자", value: members, href: "/operator/members", hot: false },
    { label: "학습 분야", value: FIELDS.length, href: "/operator/content", hot: false },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 max-sm:py-7 sm:px-6 sm:py-20">
      <PageHeader
        title="운영자 대시보드"
        actions={
          <form action="/logout" method="post">
            <button className="btn btn-ghost btn-sm">로그아웃</button>
          </form>
        }
      />
      <Link href="/operator/security" className={`callout mt-6 block ${security.attention > 0 || security.stopped ? "callout-warn" : "callout-good"}`}>
        {security.stopped
          ? "보안 센터 · 자동 방어가 멈췄습니다 → 확인하기"
          : security.attention > 0
            ? `보안 센터 · 확인이 필요한 일 ${security.attention}건 → 확인하기`
            : `보안 센터 · 자동 방어 작동 중 · 24시간 자동 처리 ${security.automated}건 · 지금 할 일 없음`}
      </Link>
      {openReports > 0 ? (
        <div className="mt-4">
          <NextStep eyebrow="지금 할 일" title={`확인이 필요한 오류 제보 ${openReports}건`} href="/operator/reports" cta="제보 확인하기" />
        </div>
      ) : null}

      <dl className="mt-12 grid grid-cols-3 max-sm:mt-6 border-y border-[var(--border-hairline)]">
        {stats.map((st, i) => (
          <Link
            key={st.label}
            href={st.href}
            className={`group py-6 pr-4 transition max-sm:py-4 ${i > 0 ? "border-l border-[var(--border-hairline)] pl-5" : ""}`}
          >
            <dt className="text-xs text-ink-muted transition group-hover:text-ink">{st.label}</dt>
            <dd className={`mt-2 text-[2rem] font-semibold leading-none tracking-[-0.04em] tabular-nums ${st.hot ? "text-[var(--accent)]" : "text-ink"}`}>{st.value}</dd>
          </Link>
        ))}
      </dl>

      <section aria-labelledby="activity-heading" className="mt-14 max-sm:mt-9">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="activity-heading" className="section-title">
            모듈별 학습 현황
          </h2>
          <Link href="/operator/content" className="text-[13px] font-medium text-ink-muted transition hover:text-ink pointer-coarse:-my-2.5 pointer-coarse:py-2.5">
            {lowChecks > 0 ? `첫 시도 정답률이 낮은 확인 문제 ${lowChecks}개 →` : "콘텐츠 통계 →"}
          </Link>
        </div>
        <p className="mb-4 text-xs text-ink-muted">학습자 {members}명 기준 · 시작: 레슨 1개 이상 완료 · 완료: 모듈 내 핵심 레슨 완료</p>
        <div className="overflow-x-auto rounded-2xl border border-[var(--border-hairline)]">
          <table className="data-table stack-table">
            <thead>
              <tr>
                {["모듈", "레슨", "시작", "완료", ""].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activity.map(({ module, coreTotal, started, finished }) => (
                <tr key={module.slug}>
                  <td className="min-w-[14rem]">
                    <span className="mr-2 font-mono text-xs text-ink-muted">{fieldModuleCode(module.slug)}</span>
                    <span className="text-ink">{module.title}</span>
                  </td>
                  <td data-label="레슨" className="tabular-nums text-ink-secondary">
                    {module.lessons.length}
                  </td>
                  <td data-label="시작" className="tabular-nums text-ink-secondary">
                    {coreTotal ? started : "—"}
                  </td>
                  <td data-label="완료" className="tabular-nums text-ink-secondary">
                    {coreTotal ? finished : "—"}
                  </td>
                  <td className="text-right max-sm:-my-2 max-sm:-mr-2 max-sm:ml-auto">
                    <Link href={`/operator/content/${module.slug}`} className="btn btn-ghost btn-sm">
                      문항 통계
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
