import type { Metadata } from "next";
import Link from "@/components/Link";
import Icon from "@/components/Icon";
import PageHeader from "@/components/PageHeader";
import { FIELDS, getField } from "@/content/catalog";
import { getCurrentUser } from "@/lib/dal";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress } from "@/lib/study";
import { fieldHref } from "@/lib/routes";
import { getTr } from "@/i18n/server";

const DESCRIPTION = "Python, 수학 기초, 개발 도구, 데이터 처리, 머신러닝, 딥러닝, 생성형 AI·LLM, 전자기학, 임베디드 시스템, 운영체제, 웹 개발, C 언어, 논리회로, 컴퓨터 구조론을 원하는 순서로 자유롭게 학습합니다.";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTr();
  return { title: tr("학습 분야"), description: tr(DESCRIPTION) };
}

export default async function FieldsCatalogPage() {
  const user = await getCurrentUser();
  const tr = await getTr();
  const record = user ? getLearningRecord(user.id) : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 max-sm:py-7 sm:px-6 sm:py-20">
      <PageHeader
        eyebrow={<span className="max-sm:hidden">meaterickedu · Open Learning Catalog</span>}
        title="학습 분야"
        description="모든 분야는 동등하며 정해진 순서나 잠금이 없습니다. 관심 있는 분야를 선택해 개념 본문과 자동 채점 실습을 한 화면에서 바로 시작해 보십시오."
        actions={
          <Link href="/search" className="btn btn-secondary btn-sm max-sm:hidden">
            키워드 검색
          </Link>
        }
      />

      <ul className="phone-list grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FIELDS.map((field) => {
          const prog = record ? fieldAutoProgress(field, record) : undefined;
          const pct = prog ? Math.round(prog.ratio * 100) : 0;
          const prereqs = field.recommendedPrerequisites.map((slug) => getField(slug)).filter(Boolean);
          const totalHours = Math.max(1, Math.round(field.lessons.reduce((n, l) => n + l.minutes, 0) / 60));
          return (
            <li key={field.slug}>
              <Link
                href={fieldHref(field.slug)}
                className="glass-card glass-card-interactive group relative flex h-full flex-col overflow-hidden p-6 sm:hover:-translate-y-0.5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-80 transition-opacity duration-300 group-hover:opacity-100 max-sm:hidden"
                  style={{
                    background: `radial-gradient(65% 110% at 95% 0%, color-mix(in srgb, ${field.color} 14%, transparent), transparent 72%)`,
                  }}
                />
                <div className="relative flex flex-1 flex-col">
                  <div className="mb-3.5 flex items-center justify-between gap-3 max-sm:hidden">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-2xs font-bold"
                      style={{
                        background: `color-mix(in srgb, ${field.color} 15%, transparent)`,
                        color: "var(--text-primary)",
                      }}
                    >
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: field.color }} />
                      {field.code}
                    </span>
                    <span className="inline-flex items-center gap-1 text-2xs text-ink-muted">
                      약 {totalHours}시간
                      <Icon name="arrowRight" size={14} className="transition group-hover:translate-x-0.5 group-hover:text-ink" />
                    </span>
                  </div>

                  <h2 className="flex items-center gap-2 text-lg font-bold tracking-[-0.025em] text-ink transition-colors group-hover:text-[var(--accent)] max-sm:text-base">
                    <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full sm:hidden" style={{ background: field.color }} />
                    {field.title}
                    <Icon name="chevronRight" size={16} className="ml-auto shrink-0 text-ink-muted sm:hidden" />
                  </h2>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-secondary max-sm:mt-1 max-sm:line-clamp-2 max-sm:text-[13px]">{field.summary}</p>

                  <ul className="mt-4 flex flex-wrap gap-1.5 max-sm:hidden">
                    {field.topics.map((topic) => (
                      <li
                        key={topic}
                        className="rounded-full bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)] px-2.5 py-0.5 text-2xs text-ink-secondary"
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>

                  {prereqs.length > 0 && (
                    <p className="mt-4 text-xs text-ink-muted max-sm:hidden">
                      추천 선수: <span className="text-ink-secondary">{prereqs.map((p) => tr(p!.title)).join(", ")}</span>
                    </p>
                  )}

                  <div className="mt-auto pt-5 max-sm:flex max-sm:items-center max-sm:justify-between max-sm:gap-4 max-sm:pt-2">
                    <span className="text-xs tabular-nums text-ink-muted sm:hidden">
                      레슨 {field.lessons.length}개, 약 {totalHours}시간
                    </span>
                    {prog && (
                      <div className="mb-3 flex items-center gap-2.5 max-sm:mb-0">
                        <span className="meter block flex-1 max-sm:w-20" aria-hidden="true">
                          <span style={{ width: `${pct}%`, background: pct === 100 ? "var(--status-good)" : field.color }} />
                        </span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-ink-secondary">{pct}%</span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5 text-xs tabular-nums text-ink-muted max-sm:hidden">
                      <span>모듈 {field.modules.length} · 레슨 {field.lessons.length}</span>
                      <span>
                        {field.exercisesTotal > 0 ? `실습 ${field.exercisesTotal} · ` : ""}
                        채점 {prog ? `${prog.done}/${prog.total}` : `${field.autoGradableTotal}`}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
