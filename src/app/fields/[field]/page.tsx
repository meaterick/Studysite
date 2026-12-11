import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FIELDS, fieldModuleCode, getField } from "@/content/catalog";
import { TIER_INFO } from "@/content/tiers";
import PageHeader from "@/components/PageHeader";
import Icon from "@/components/Icon";
import { Inline } from "@/components/MarkdownBlocks";
import { getCurrentUser } from "@/lib/dal";
import { emptyRecord, getLearningRecord } from "@/lib/learningStore";
import { getUserFields } from "@/lib/companion/engine";
import FieldPinButton from "@/components/companion/FieldPinButton";
import { fieldAutoProgress, lessonAutoProgress, moduleAutoProgress } from "@/lib/study";
import { gatedHref } from "@/lib/returnPath";
import { fieldHref, learnHref, projectHref } from "@/lib/routes";

export function generateStaticParams() {
  return FIELDS.map((f) => ({ field: f.slug }));
}

export async function generateMetadata({ params }: PageProps<"/fields/[field]">): Promise<Metadata> {
  const { field: slug } = await params;
  const field = getField(slug);
  return field ? { title: field.title, description: field.summary } : {};
}

export default async function FieldDetailPage({ params }: PageProps<"/fields/[field]">) {
  const { field: slug } = await params;
  const field = getField(slug);
  if (!field) notFound();

  const user = await getCurrentUser();
  const record = user ? getLearningRecord(user.id) : emptyRecord();
  const isPinned = user ? getUserFields(user.id).some((f) => f.fieldSlug === field.slug && f.pinned) : false;
  const fieldProg = fieldAutoProgress(field, record);
  const pct = Math.round(fieldProg.ratio * 100);
  const href = (path: string) => gatedHref(!!user, path);

  // 모든 분야에 동등하게 '첫 레슨 시작하기 / 이어서 학습하기' CTA 제공
  const nextLesson =
    field.lessons.find((l) => {
      const p = lessonAutoProgress(l, record);
      return p.total > 0 && p.done < p.total;
    }) ?? field.lessons[0];
  const startedAny = fieldProg.done > 0;

  // 비강제 교차 선수 추천: 아직 활동이 없는 추천 선수 분야만 가볍게 안내
  const prereqRecommendations = field.recommendedPrerequisites
    .map((pSlug) => getField(pSlug))
    .filter((f): f is NonNullable<typeof f> => !!f)
    .filter((f) => !user || fieldAutoProgress(f, record).done === 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      <PageHeader
        back={{ href: "/fields", label: "전체 분야" }}
        eyebrow={`학습 분야 · ${field.code}`}
        title={field.title}
        description={field.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {user && <FieldPinButton fieldSlug={field.slug} initialPinned={isPinned} />}
            {nextLesson && (
              <Link href={href(learnHref(field.slug, nextLesson.module, nextLesson.id))} prefetch={user ? undefined : false} className="btn btn-primary">
                {startedAny ? "이어서 학습하기" : "첫 레슨 시작하기"}
              </Link>
            )}
          </div>
        }
      />

      {/* 핵심 요약 지표 */}
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-[var(--border-hairline)] py-4 text-xs tabular-nums text-ink-muted">
        <span>모듈 {field.modules.length}개</span>
        <span>레슨 {field.lessons.length}개</span>
        <span>확인 문제 {field.checksTotal}개</span>
        {field.exercisesTotal > 0 && <span>코딩 실습 {field.exercisesTotal}개</span>}
        {field.predictsTotal > 0 && <span>출력 예측 {field.predictsTotal}개</span>}
        {user && (
          <span className="ml-auto flex items-center gap-2.5 font-medium text-ink">
            <span className="meter block w-20" aria-hidden="true">
              <span style={{ width: `${pct}%`, background: pct === 100 ? "var(--status-good)" : field.color }} />
            </span>
            자동 채점 {fieldProg.done}/{fieldProg.total} ({pct}%)
          </span>
        )}
      </div>

      {/* 가벼운 교차 선수 추천 배너 (비강제) */}
      {prereqRecommendations.length > 0 && (
        <aside aria-label="추천 선수 분야" className="mb-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-5 py-4 text-sm">
          <p className="font-medium text-ink">먼저 살펴보면 도움이 되는 분야 (선택)</p>
          <p className="mt-1 text-xs text-ink-muted">잠금 없이 바로 시작할 수 있으며, 기초 개념이 필요할 때 아래 분야를 함께 참고할 수 있습니다.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {prereqRecommendations.map((pre) => (
              <Link key={pre.slug} href={fieldHref(pre.slug)} className="btn btn-secondary btn-sm">
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: pre.color }} />
                {pre.title} →
              </Link>
            ))}
          </div>
        </aside>
      )}

      {field.studyGuide && <p className="mb-8 max-w-3xl text-sm leading-relaxed text-ink-secondary">{field.studyGuide}</p>}

      {/* 모듈 및 레슨 목록 */}
      <section aria-labelledby="modules-heading" className="mb-16">
        <h2 id="modules-heading" className="section-title mb-5">
          모듈과 레슨
        </h2>
        <ol className="space-y-8">
          {field.modules.map((mod) => {
            const mCode = fieldModuleCode(mod.slug);
            const mProg = moduleAutoProgress(mod, record);
            const hasAutoProject = (mod.assignment?.autoTests.length ?? 0) > 0;
            const firstLesson = mod.lessons[0];
            return (
              <li key={mod.slug} id={`module-${mod.slug}`} className="scroll-mt-24 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <span className="font-mono text-xs font-semibold text-ink-muted">{mCode}</span>
                    <h3 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-ink">
                      {firstLesson ? (
                        <Link href={href(learnHref(field.slug, mod.slug, firstLesson.id))} prefetch={user ? undefined : false} className="hover:underline hover:underline-offset-4">
                          {mod.title}
                        </Link>
                      ) : (
                        mod.title
                      )}
                    </h3>
                  </div>
                  <span className="text-xs tabular-nums text-ink-muted">
                    레슨 {mod.lessons.length}개 · 자동 채점 {user ? `${mProg.done}/${mProg.total}` : `${mProg.total}문항`}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-ink-secondary">{mod.summary}</p>
                {mod.checkpoint && (
                  <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
                    <span className="font-semibold text-ink-secondary">핵심 목표:</span> <Inline text={mod.checkpoint} />
                  </p>
                )}

                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {mod.lessons.map((lesson) => {
                    const lp = lessonAutoProgress(lesson, record);
                    const allDone = user && lp.total > 0 && lp.done === lp.total;
                    return (
                      <li key={lesson.id}>
                        <Link
                          href={href(learnHref(field.slug, mod.slug, lesson.id))}
                          prefetch={user ? undefined : false}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] px-3.5 py-2.5 text-sm transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-card-2)]/70"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            {allDone ? (
                              <Icon name="check" size={14} className="shrink-0 text-[var(--status-good)]" />
                            ) : (
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ background: lp.done > 0 ? field.color : "var(--border-strong)" }}
                              />
                            )}
                            <span className="truncate font-medium text-ink-body group-hover:text-ink">{lesson.title}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2 text-[11px] tabular-nums text-ink-muted">
                            {lesson.tier !== "core" && <span>{TIER_INFO[lesson.tier].label}</span>}
                            <span>{user ? `${lp.done}/${lp.total}` : `${lesson.minutes}분`}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                {mod.assignment && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3.5 text-xs">
                    <span className="text-ink-secondary">
                      <span className="font-semibold text-ink">{hasAutoProject ? "미니 프로젝트 (자동 테스트)" : "선택 참고 프로젝트"}:</span>{" "}
                      {mod.assignment.title}
                    </span>
                    <Link href={href(projectHref(field.slug, mod.slug))} prefetch={user ? undefined : false} className="font-medium text-[var(--accent)] hover:underline">
                      {mProg.projectsDone > 0 ? "통과 완료 · 다시 보기 →" : "열기 →"}
                    </Link>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <nav aria-labelledby="other-fields" className="border-t border-[var(--border-hairline)] pt-8">
        <h2 id="other-fields" className="section-title mb-4">
          다른 학습 분야
        </h2>
        <ul className="flex flex-wrap gap-2">
          {FIELDS.filter((other) => other.slug !== field.slug).map((other) => (
            <li key={other.slug}>
              <Link href={fieldHref(other.slug)} className="btn btn-secondary btn-sm">
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: other.color }} />
                {other.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
