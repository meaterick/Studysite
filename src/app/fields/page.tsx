import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import PageHeader from "@/components/PageHeader";
import { FIELDS, getField } from "@/content/catalog";
import { getCurrentUser } from "@/lib/dal";
import { getLearningRecord } from "@/lib/learningStore";
import { fieldAutoProgress } from "@/lib/study";
import { fieldHref } from "@/lib/routes";

export const metadata: Metadata = {
  title: "학습 분야",
  description: "Python, 수학 기초, 개발 도구, 데이터 처리, 머신러닝, 딥러닝, 생성형 AI·LLM, 전자기학, 임베디드 시스템을 원하는 순서로 자유롭게 학습합니다.",
};

export default async function FieldsCatalogPage() {
  const user = await getCurrentUser();
  const record = user ? getLearningRecord(user.id) : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <PageHeader
        eyebrow="meatericked · Open Learning Catalog"
        title="학습 분야"
        description="모든 분야는 동등하며 정해진 순서나 잠금이 없습니다. 관심 있는 분야를 선택해 개념 본문과 자동 채점 실습을 한 화면에서 바로 시작해 보십시오."
        actions={
          <Link href="/search" className="btn btn-secondary btn-sm">
            키워드 검색
          </Link>
        }
      />

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FIELDS.map((field) => {
          const prog = record ? fieldAutoProgress(field, record) : undefined;
          const pct = prog ? Math.round(prog.ratio * 100) : 0;
          const prereqs = field.recommendedPrerequisites.map((slug) => getField(slug)).filter(Boolean);
          return (
            <li key={field.slug}>
              <Link
                href={fieldHref(field.slug)}
                className="group flex h-full flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-card-2)]/60"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-ink-muted">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: field.color }} />
                    {field.code}
                  </span>
                  <Icon name="arrowRight" size={16} className="text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-ink" />
                </div>

                <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink">{field.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{field.summary}</p>

                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {field.topics.map((topic) => (
                    <li key={topic} className="rounded-md bg-[var(--surface-card-2)] px-2 py-0.5 text-[11px] text-ink-muted">
                      {topic}
                    </li>
                  ))}
                </ul>

                {prereqs.length > 0 && (
                  <p className="mt-4 text-xs text-ink-muted">
                    추천 선수: <span className="text-ink-secondary">{prereqs.map((p) => p!.title).join(", ")}</span>
                  </p>
                )}

                <div className="mt-auto pt-5">
                  {prog && (
                    <div className="mb-2.5 flex items-center gap-2.5">
                      <span className="meter block flex-1" aria-hidden="true">
                        <span style={{ width: `${pct}%`, background: pct === 100 ? "var(--status-good)" : field.color }} />
                      </span>
                      <span className="text-xs font-medium tabular-nums text-ink-secondary">{pct}%</span>
                    </div>
                  )}
                  <p className="border-t border-[var(--border-hairline)] pt-3 text-xs tabular-nums text-ink-muted">
                    모듈 {field.modules.length}개 · 레슨 {field.lessons.length}개 · 자동 채점{" "}
                    {prog ? `${prog.done}/${prog.total}` : `${field.autoGradableTotal}문항`}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
