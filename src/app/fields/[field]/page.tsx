import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FIELDS, fieldModuleCode, getField } from "@/content/catalog";
import { TIER_INFO } from "@/content/tiers";
import Icon from "@/components/Icon";
import { Inline } from "@/components/MarkdownBlocks";
import FieldPinButton from "@/components/companion/FieldPinButton";
import FieldModulesView, { type FieldModuleView } from "@/components/field/FieldModulesView";
import { getCurrentUser } from "@/lib/dal";
import { emptyRecord, getLearningRecord } from "@/lib/learningStore";
import { getUserFields } from "@/lib/companion/engine";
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
  const totalMinutes = field.lessons.reduce((sum, l) => sum + l.minutes, 0);

  const nextLesson =
    field.lessons.find((l) => {
      const p = lessonAutoProgress(l, record);
      return p.total > 0 && p.done < p.total;
    }) ?? field.lessons[0];
  const startedAny = fieldProg.done > 0;

  const prereqRecommendations = field.recommendedPrerequisites
    .map((pSlug) => getField(pSlug))
    .filter((f): f is NonNullable<typeof f> => !!f)
    .filter((f) => !user || fieldAutoProgress(f, record).done === 0);

  const moduleViews: FieldModuleView[] = field.modules.map((mod, idx) => {
    const mCode = fieldModuleCode(mod.slug);
    const mProg = moduleAutoProgress(mod, record);
    const mPct = mProg.total > 0 ? Math.round(mProg.ratio * 100) : 0;
    const modNextLesson =
      mod.lessons.find((l) => {
        const lp = lessonAutoProgress(l, record);
        return lp.total > 0 && lp.done < lp.total;
      }) ?? mod.lessons[0];

    return {
      slug: mod.slug,
      index: idx + 1,
      code: mCode,
      title: mod.title,
      summary: mod.summary,
      checkpointNode: mod.checkpoint ? <Inline text={mod.checkpoint} /> : undefined,
      totalMinutes: mod.lessons.reduce((sum, l) => sum + l.minutes, 0),
      done: mProg.done,
      total: mProg.total,
      pct: mPct,
      resumeHref: modNextLesson ? href(learnHref(field.slug, mod.slug, modNextLesson.id)) : undefined,
      started: mProg.done > 0,
      allDone: !!user && mProg.total > 0 && mProg.done === mProg.total,
      lessons: mod.lessons.map((lesson, lIdx) => {
        const lp = lessonAutoProgress(lesson, record);
        return {
          id: lesson.id,
          order: lIdx + 1,
          title: lesson.title,
          goalNode: lesson.goal ? <Inline text={lesson.goal} /> : undefined,
          href: href(learnHref(field.slug, mod.slug, lesson.id)),
          tier: lesson.tier,
          tierLabel: TIER_INFO[lesson.tier].label,
          minutes: lesson.minutes,
          exercisesCount: lesson.exercises?.length ?? 0,
          predictsCount: lesson.predicts?.length ?? 0,
          checksCount: lesson.checks.length,
          hasExperiment: !!lesson.experiment,
          done: lp.done,
          total: lp.total,
          allDone: !!user && lp.total > 0 && lp.done === lp.total,
        };
      }),
      project: mod.assignment
        ? {
            title: mod.assignment.title,
            href: href(projectHref(field.slug, mod.slug)),
            hasAutoTests: mod.assignment.autoTests.length > 0,
            passed: mProg.projectsDone > 0,
          }
        : undefined,
    };
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <Link
        href="/fields"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition hover:text-ink"
      >
        <Icon name="arrowLeft" size={14} />
        전체 학습 분야
      </Link>

      {/* 분야 히어로 — 은은한 방사형 앰비언트 글로우 + 중첩 박스 없는 스펙 스트립 */}
      <header className="glass-card relative mb-10 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(58% 95% at 92% 0%, color-mix(in srgb, ${field.color} 15%, transparent), transparent 68%)`,
          }}
        />
        <div className="relative p-6 sm:p-9">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold"
                  style={{
                    background: `color-mix(in srgb, ${field.color} 16%, transparent)`,
                    color: "var(--text-primary)",
                  }}
                >
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: field.color }} />
                  {field.code}
                </span>
                <span className="text-xs text-ink-muted">자율 학습 분야 · 약 {Math.max(1, Math.round(totalMinutes / 60))}시간 분량</span>
              </div>

              <h1 className="mt-3.5 text-3xl font-bold tracking-[-0.04em] text-ink sm:text-[2.5rem] sm:leading-[1.15]">
                {field.title}
              </h1>
              <p className="mt-3.5 text-[15px] leading-relaxed text-ink-secondary">{field.description}</p>

              <ul className="mt-5 flex flex-wrap gap-1.5">
                {field.topics.map((topic) => (
                  <li
                    key={topic}
                    className="rounded-full bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)] px-3 py-1 text-xs text-ink-secondary"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:flex-col lg:items-stretch">
              {nextLesson && (
                <Link
                  href={href(learnHref(field.slug, nextLesson.module, nextLesson.id))}
                  prefetch={user ? undefined : false}
                  className="btn btn-primary btn-lg"
                >
                  {startedAny ? "이어서 학습하기" : "첫 레슨 시작하기"}
                  <Icon name="arrowRight" size={15} />
                </Link>
              )}
              {user && <FieldPinButton fieldSlug={field.slug} initialPinned={isPinned} />}
            </div>
          </div>
        </div>

        {/* 일체형 헤어라인 분할 스펙 스트립 (이중 박스 제거) */}
        <dl className="relative grid grid-cols-2 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] bg-[color-mix(in_srgb,var(--text-primary)_2%,transparent)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-6 py-4 sm:px-7">
            <dt className="text-[11px] font-medium text-ink-muted">구성</dt>
            <dd className="mt-1 text-[15px] font-semibold tracking-[-0.015em] tabular-nums text-ink">
              {field.modules.length}모듈 · {field.lessons.length}레슨
            </dd>
          </div>
          <div className="px-6 py-4 sm:px-7">
            <dt className="text-[11px] font-medium text-ink-muted">확인 문제</dt>
            <dd className="mt-1 text-[15px] font-semibold tracking-[-0.015em] tabular-nums text-ink">{field.checksTotal}문항</dd>
          </div>
          <div className="px-6 py-4 sm:px-7">
            <dt className="text-[11px] font-medium text-ink-muted">코딩 실습 · 예측</dt>
            <dd className="mt-1 text-[15px] font-semibold tracking-[-0.015em] tabular-nums text-ink">
              실습 {field.exercisesTotal} · 예측 {field.predictsTotal}
            </dd>
          </div>
          <div className="px-6 py-4 sm:px-7">
            <dt className="text-[11px] font-medium text-ink-muted">{user ? "내 자동 채점 진행" : "전체 자동 채점"}</dt>
            <dd className="mt-1.5">
              {user ? (
                <div className="flex items-center gap-2.5">
                  <span className="meter block flex-1" aria-hidden="true">
                    <span style={{ width: `${pct}%`, background: pct === 100 ? "var(--status-good)" : field.color }} />
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-ink">{pct}%</span>
                </div>
              ) : (
                <span className="text-[15px] font-semibold tracking-[-0.015em] tabular-nums text-ink">{fieldProg.total}문항</span>
              )}
            </dd>
          </div>
        </dl>
      </header>

      {/* 비강제 선수 추천 스트립 */}
      {prereqRecommendations.length > 0 && (
        <aside
          aria-label="추천 선수 분야"
          className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--surface-card)] px-5 py-4 text-sm ring-1 ring-[var(--border-hairline)]"
        >
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-ink">함께 보면 도움이 되는 선수 분야 (선택)</p>
            <p className="mt-0.5 text-xs text-ink-muted">잠금 없이 바로 시작할 수 있으며, 기초가 필요할 때 참고할 수 있습니다.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {prereqRecommendations.map((pre) => (
              <Link key={pre.slug} href={fieldHref(pre.slug)} className="btn btn-secondary btn-sm">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: pre.color }} />
                {pre.title} →
              </Link>
            ))}
          </div>
        </aside>
      )}

      {field.studyGuide && (
        <p className="mb-9 border-l-2 border-[var(--border-strong)] pl-4 text-sm leading-relaxed text-ink-secondary">
          {field.studyGuide}
        </p>
      )}

      <FieldModulesView
        fieldColor={field.color}
        loggedIn={!!user}
        nextLessonId={nextLesson?.id}
        modules={moduleViews}
      />

      <nav aria-labelledby="other-fields" className="border-t border-[var(--border-hairline)] pt-9">
        <h2 id="other-fields" className="section-title mb-4">
          다른 학습 분야
        </h2>
        <ul className="flex flex-wrap gap-2">
          {FIELDS.filter((other) => other.slug !== field.slug).map((other) => (
            <li key={other.slug}>
              <Link href={fieldHref(other.slug)} className="btn btn-secondary btn-sm">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: other.color }} />
                {other.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
