import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { FIELDS, fieldModuleCode, getField } from "@/content/catalog";
import { TIER_INFO } from "@/content/tiers";
import Icon from "@/components/Icon";
import FieldPinButton from "@/components/companion/FieldPinButton";
import FieldModulesView, { type FieldModuleView } from "@/components/field/FieldModulesView";
import { parseMarkdown } from "@/content/markdown";
import Inline from "@/components/Inline";
import { BlocksRenderer } from "@/components/MarkdownBlocks";
import { getCurrentUser } from "@/lib/dal";
import { emptyRecord, getLearningRecord } from "@/lib/learningStore";
import { getUserFields } from "@/lib/companion/engine";
import { fieldAutoProgress, lessonAutoProgress, moduleAutoProgress } from "@/lib/study";
import { gatedHref } from "@/lib/returnPath";
import { fieldHref, learnHref, projectHref } from "@/lib/routes";
import { localizeModule } from "@/content/localized";
import { withLang } from "@/i18n/config";
import { getTr } from "@/i18n/server";

export function generateStaticParams() {
  return FIELDS.map((f) => ({ field: f.slug }));
}

export async function generateMetadata({ params }: PageProps<"/fields/[field]">): Promise<Metadata> {
  const { field: slug } = await params;
  const field = getField(slug);
  const tr = await getTr();
  return field ? { title: tr(field.title), description: tr(field.summary) } : {};
}

export default async function FieldDetailPage({ params }: PageProps<"/fields/[field]">) {
  const { field: slug } = await params;
  const field = getField(slug);
  if (!field) notFound();

  const user = await getCurrentUser();
  const tr = await getTr();
  const record = user ? getLearningRecord(user.id) : emptyRecord();
  const isPinned = user ? getUserFields(user.id).some((f) => f.fieldSlug === field.slug && f.pinned) : false;
  const fieldProg = fieldAutoProgress(field, record);
  const pct = Math.round(fieldProg.ratio * 100);
  const href = (path: string) => gatedHref(!!user, withLang(tr.lang, path));
  const totalMinutes = field.lessons.reduce((sum, l) => sum + l.minutes, 0);
  const totalHours = Math.max(1, Math.round(totalMinutes / 60));

  const isIncomplete = (l: (typeof field.lessons)[number]) => {
    const p = lessonAutoProgress(l, record);
    return p.total > 0 && p.done < p.total;
  };
  const nextLesson =
    field.lessons.find((l) => l.tier === "core" && isIncomplete(l)) ??
    field.lessons.find(isIncomplete) ??
    field.lessons[0];
  const startedAny = fieldProg.done > 0;

  const prereqRecommendations = field.recommendedPrerequisites
    .map((pSlug) => getField(pSlug))
    .filter((f): f is NonNullable<typeof f> => !!f)
    .filter((f) => !user || fieldAutoProgress(f, record).done === 0);

  const moduleViews: FieldModuleView[] = field.modules.map((original, idx) => {
    const mod = localizeModule(tr.lang, original);
    const mCode = fieldModuleCode(mod.slug);
    const mProg = moduleAutoProgress(mod, record);
    const mPct = mProg.total > 0 ? Math.round(mProg.ratio * 100) : 0;

    return {
      slug: mod.slug,
      index: idx + 1,
      code: mCode,
      title: mod.title,
      summary: mod.summary,
      anchorNode: mod.anchor ? <BlocksRenderer blocks={parseMarkdown(mod.anchor)} /> : undefined,
      objectiveNodes: mod.objectives.map((o, i) => <Inline key={i} text={o} />),
      checkpointNode: mod.checkpoint ? <Inline text={mod.checkpoint} /> : undefined,
      totalMinutes: mod.lessons.reduce((sum, l) => sum + l.minutes, 0),
      done: mProg.done,
      total: mProg.total,
      pct: mPct,
      allDone: !!user && mProg.total > 0 && mProg.done === mProg.total,
      lessons: mod.lessons.map((lesson, lIdx) => {
        const lp = lessonAutoProgress(lesson, record);
        return {
          id: lesson.id,
          order: lIdx + 1,
          title: tr(lesson.title),
          href: href(learnHref(field.slug, mod.slug, lesson.id)),
          tier: lesson.tier,
          tierLabel: tr(TIER_INFO[lesson.tier].label),
          minutes: lesson.minutes,
          done: lp.done,
          total: lp.total,
          allDone: !!user && lp.total > 0 && lp.done === lp.total,
        };
      }),
      project: mod.assignment
        ? {
            title: mod.assignment.title,
            href: href(projectHref(field.slug, mod.slug)),
            passed: mProg.projectsDone > 0,
          }
        : undefined,
    };
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 max-sm:py-3 sm:px-6 sm:py-12">
      {/* 상단 최소 탐색 줄 */}
      <div className="mb-7 flex items-center justify-between gap-3 max-sm:mb-3">
        <Link
          href="/fields"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition hover:text-ink pointer-coarse:min-h-10 pointer-coarse:pr-3 pointer-coarse:text-sm"
        >
          <Icon name="arrowLeft" size={14} />
          학습 분야
        </Link>
        {user && <FieldPinButton fieldSlug={field.slug} initialPinned={isPinned} compact />}
      </div>

      {/* 정갈한 분야 머리글 — 불필요한 통계 박스·중복 칩을 덜어내고 핵심 정보와 바로 시작 행동만 남긴다 */}
      <header className="mb-9">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-ink-secondary">
            <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: field.color }} />
            {field.code}
          </span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="tabular-nums">모듈 {field.modules.length}개</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="tabular-nums">레슨 {field.lessons.length}개</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="tabular-nums">약 {totalHours}시간</span>
        </p>

        <h1 className="mt-2.5 text-2xl font-bold tracking-[-0.035em] text-ink sm:text-[2.125rem] sm:leading-[1.18]">
          {field.title}
        </h1>
        <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-ink-secondary">
          {field.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 max-sm:flex-col max-sm:items-stretch">
          {nextLesson && (
            <Link
              href={href(learnHref(field.slug, nextLesson.module, nextLesson.id))}
              className="btn btn-primary max-sm:h-12"
            >
              {startedAny ? "이어서 학습하기" : "첫 레슨 시작하기"}
              <Icon name="arrowRight" size={15} />
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2.5 text-xs tabular-nums">
              <span className="meter block w-28 max-sm:flex-1 sm:w-36" aria-hidden="true">
                <span style={{ width: `${pct}%`, background: pct === 100 ? "var(--status-good)" : field.color }} />
              </span>
              <span className="font-mono font-semibold text-ink">{pct}%</span>
              <span className="text-ink-muted">
                ({fieldProg.done}/{fieldProg.total})
              </span>
            </div>
          ) : (
            <span className="text-xs text-ink-muted max-sm:text-center">로그인 후 레슨과 실습이 열립니다</span>
          )}
        </div>

        {prereqRecommendations.length > 0 && (
          <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span>추천 선수</span>
            {prereqRecommendations.map((pre) => (
              <Link
                key={pre.slug}
                href={fieldHref(pre.slug)}
                className="inline-flex items-center gap-1 font-medium text-ink-secondary underline decoration-[var(--border-strong)] underline-offset-4 transition hover:text-ink hover:decoration-current pointer-coarse:min-h-10 pointer-coarse:px-1"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: pre.color }} />
                {pre.title}
              </Link>
            ))}
          </p>
        )}

        {field.studyGuide && (
          <aside
            aria-label="학습 방법 안내"
            className="mt-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3 text-[13px] leading-relaxed text-ink-secondary"
          >
            <span className="mr-2 font-semibold text-ink">학습 안내</span>
            {field.studyGuide}
          </aside>
        )}
      </header>

      <FieldModulesView
        fieldColor={field.color}
        loggedIn={!!user}
        nextLessonId={nextLesson?.id}
        defaultOpenSlug={nextLesson?.module ?? field.modules[0]?.slug}
        modules={moduleViews}
      />

      <nav aria-labelledby="other-fields" className="border-t border-[var(--border-hairline)] pt-7">
        <p id="other-fields" className="mb-3 text-xs font-medium text-ink-muted">
          다른 학습 분야
        </p>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px] pointer-coarse:gap-y-0 sm:grid-cols-4">
          {FIELDS.filter((other) => other.slug !== field.slug).map((other) => (
            <li key={other.slug} className="min-w-0">
              <Link
                href={fieldHref(other.slug)}
                className="inline-flex max-w-full items-center gap-1.5 text-ink-secondary transition hover:text-ink pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:text-sm"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: other.color }} />
                <span className="truncate">{other.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
