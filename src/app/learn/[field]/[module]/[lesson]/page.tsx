import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound, redirect } from "next/navigation";
import { getField, fieldModuleCode, fieldOfModule } from "@/content/catalog";
import { dependentsOf, directPrerequisitesOf, getLesson, getModuleLesson, itemId } from "@/content/course";
import { localizeLesson, localizeModule, testMessages, untranslatedCount } from "@/content/localized";
import { parseMarkdown } from "@/content/markdown";
import { TIER_INFO } from "@/content/tiers";
import type { Lesson, TrackId } from "@/content/types";
import { requireUser } from "@/lib/dal";
import { getLearningRecord, readLessonState } from "@/lib/learningStore";
import { lessonAutoProgress } from "@/lib/study";
import { showsPage } from "@/lib/jsJob";
import { exerciseView } from "@/lib/labView";
import { checkKey, descKey, exerciseKey, predictKey } from "@/lib/progressIds";
import { fieldHref, learnHref, projectHref } from "@/lib/routes";
import Inline from "@/components/Inline";
import { BlocksRenderer, RichText } from "@/components/MarkdownBlocks";
import { ProgressProvider, type ProgressStatus } from "@/components/progress/ProgressStore";
import SplitLessonWorkspace, { type ScratchLang, type SplitLessonNavItem, type WorkbenchTabId } from "@/components/lesson/SplitLessonWorkspace";
import CheckSequence from "@/components/lesson/CheckSequence";
import PredictItem from "@/components/lesson/PredictItem";
import CodingExercise from "@/components/lab/CodingExercise";
import DescriptiveItem from "@/components/lesson/DescriptiveItem";
import TierBadge from "@/components/TierBadge";
import ReportIssueButton from "@/components/ReportIssueButton";
import MiniCompanion from "@/components/companion/MiniCompanion";
import { getCompanionSnapshot, touchFieldActivity } from "@/lib/companion/engine";
import Icon from "@/components/Icon";
import TranslationNote from "@/components/TranslationNote";
import { MessagesProvider } from "@/i18n/client";
import { withLang } from "@/i18n/config";
import { getTr } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/learn/[field]/[module]/[lesson]">): Promise<Metadata> {
  const { module: moduleSlug, lesson: lessonId } = await params;
  const found = getModuleLesson(moduleSlug, lessonId);
  const tr = await getTr();
  return found ? { title: `${tr(found.lesson.title)} · ${tr(found.module.title)}` } : {};
}

/** 자유 실행 칸에서 고를 수 있는 언어. 웹과 JavaScript, C 분야가 아니면 Python이 언제나 있고, 레슨에서 쓰는 다른 언어를 더한다. */
function scratchLanguages(lesson: Lesson, track: TrackId): ScratchLang[] {
  const cells = lesson.learn.flatMap((b) => (b.type === "code" ? [b.lang] : []));
  const labs = lesson.exercises ?? [];
  const page = cells.includes("html-run") || labs.some((ex) => showsPage(ex.lang ?? "python", ex.page));
  const script = cells.includes("js-run") || lesson.predicts?.some((p) => p.lang === "javascript") || labs.some((ex) => ex.lang === "javascript" && !ex.page);
  const web: ScratchLang[] = [...(script ? ["javascript" as const] : []), ...(page ? ["html" as const] : [])];
  if (track === "html") return ["html"];
  if (track === "javascript" || track === "web") return web.length > 0 ? web : ["javascript"];
  if (track === "c") return ["c"];
  return cells.includes("c-run") || labs.some((ex) => ex.lang === "c") ? ["python", "c"] : ["python"];
}

export default async function UnifiedLessonPage({ params }: PageProps<"/learn/[field]/[module]/[lesson]">) {
  const { field: fieldSlug, module: moduleSlug, lesson: lessonId } = await params;
  const tr = await getTr();
  const { lang } = tr;
  const found = getModuleLesson(moduleSlug, lessonId);
  if (!found) {
    const moved = getLesson(lessonId);
    if (moved) {
      const targetField = fieldOfModule(moved.module);
      redirect(withLang(lang, learnHref(targetField.slug, moved.module, moved.id)));
    }
    notFound();
  }

  const canonicalField = fieldOfModule(found.module.slug);
  if (fieldSlug !== canonicalField.slug || !getField(fieldSlug)) {
    redirect(withLang(lang, learnHref(canonicalField.slug, found.module.slug, found.lesson.id)));
  }

  const user = await requireUser(learnHref(canonicalField.slug, found.module.slug, found.lesson.id));
  try {
    touchFieldActivity(user.id, canonicalField.slug, found.lesson.id);
  } catch {
    // 읽기 화면 렌더링을 막지 않는다.
  }
  const companion = getCompanionSnapshot(user.id);
  const record = getLearningRecord(user.id);
  const mod = localizeModule(lang, found.module);
  const lesson = localizeLesson(lang, found.lesson);
  const modCode = fieldModuleCode(mod.slug);
  const state = readLessonState(record, lesson.id);

  // 모듈 내 레슨 순서(이전/다음 및 드롭다운 목록)
  const navItems: SplitLessonNavItem[] = mod.lessons.map((l) => {
    const p = lessonAutoProgress(l, record);
    return {
      id: l.id,
      title: tr(l.title),
      href: learnHref(canonicalField.slug, mod.slug, l.id),
      tierLabel: tr(TIER_INFO[l.tier].label),
      done: p.done,
      total: p.total,
      active: l.id === lesson.id,
    };
  });

  // 분야 전체 레슨 시퀀스에서 이전·다음 계산
  const fieldSeq = canonicalField.modules.flatMap((m) => m.lessons.map((l) => ({ mod: m, lesson: l })));
  const curIdx = fieldSeq.findIndex((x) => x.lesson.id === lesson.id);
  const prevItem = curIdx > 0 ? fieldSeq[curIdx - 1] : undefined;
  const nextItem = curIdx >= 0 && curIdx < fieldSeq.length - 1 ? fieldSeq[curIdx + 1] : undefined;
  const isLastInModule = mod.lessons[mod.lessons.length - 1]?.id === lesson.id;
  const coreLessons = mod.lessons.filter((l) => l.tier === "core");
  const isLastCoreInModule = coreLessons[coreLessons.length - 1]?.id === lesson.id;
  const showModuleRecall = (isLastCoreInModule || isLastInModule) && mod.recall.length > 0;

  const prereqs = directPrerequisitesOf(lesson).map((p) => {
    const pField = fieldOfModule(p.module);
    const prog = lessonAutoProgress(p, record);
    return {
      id: p.id,
      code: fieldModuleCode(p.module),
      title: p.title,
      href: learnHref(pField.slug, p.module, p.id),
      done: prog.total > 0 && prog.done === prog.total,
    };
  });
  const dependents = dependentsOf(lesson).slice(0, 6).map((d) => {
    const dField = fieldOfModule(d.module);
    return {
      id: d.id,
      code: fieldModuleCode(d.module),
      title: d.title,
      href: learnHref(dField.slug, d.module, d.id),
    };
  });

  const nextLessonUrl = nextItem ? learnHref(canonicalField.slug, nextItem.mod.slug, nextItem.lesson.id) : undefined;
  const modProjectUrl = mod.assignment ? projectHref(canonicalField.slug, mod.slug) : undefined;

  const progressItems: Record<string, ProgressStatus> = {};
  const checkIds: string[] = [];
  const predictIds: string[] = [];
  const exerciseIds: string[] = [];

  for (const c of lesson.checks) {
    const id = checkKey(lesson.id, c.key);
    checkIds.push(id);
    progressItems[id] = { done: !!state.checks[c.key]?.correct, weak: false };
  }
  for (const p of lesson.predicts ?? []) {
    const id = predictKey(lesson.id, p.key);
    predictIds.push(id);
    const s = state.predicts[p.key];
    progressItems[id] = { done: !!s?.correct, weak: !!s?.revealed && !s?.correct };
  }
  for (const ex of lesson.exercises ?? []) {
    const labId = itemId(lesson.id, ex.key);
    const id = exerciseKey(labId);
    exerciseIds.push(id);
    progressItems[id] = { done: !!record.exercises[labId]?.passedAt, weak: false };
  }
  for (const d of lesson.descriptive ?? []) {
    progressItems[descKey(lesson.id, d.key)] = { done: !!state.answers[d.key]?.review, weak: state.answers[d.key]?.review === "incorrect" };
  }

  const exercisesCount = lesson.exercises?.length ?? 0;
  const predictsCount = lesson.predicts?.length ?? 0;
  const checksCount = lesson.checks.length;
  const scratchLangs = scratchLanguages(lesson, mod.track);
  const defaultTab: WorkbenchTabId = exercisesCount > 0 ? "exercises" : predictsCount > 0 ? "predicts" : "checks";

  const readingPane = (
    <article id="learn">
      <header className="mb-7">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
          <TierBadge tier={lesson.tier} />
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="font-mono">{modCode}</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>약 {lesson.minutes}분</span>
        </p>
        <h1 className="mt-2.5 text-[1.625rem] font-bold leading-[1.24] tracking-[-0.035em] text-ink sm:text-[1.95rem]">
          {lesson.title}
        </h1>
        {lesson.goal && (
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink-secondary">
            <Inline text={lesson.goal} />
          </p>
        )}
        {lang !== "ko" && <TranslationNote missing={untranslatedCount(lang, found.lesson) > 0} />}
      </header>

      {prereqs.length > 0 && (
        <aside aria-label="선수 레슨 안내" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 font-medium text-ink-muted">먼저 보면 좋은 레슨</span>
          {prereqs.map((p) => (
            <Link
              key={p.id}
              href={p.href}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition pointer-coarse:min-h-10 pointer-coarse:px-3.5 pointer-coarse:text-[13px] ${
                p.done
                  ? "border-[color-mix(in_srgb,var(--status-good)_30%,transparent)] bg-[color-mix(in_srgb,var(--status-good)_6%,transparent)] text-ink-secondary hover:text-ink"
                  : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-ink-secondary hover:border-[var(--border-strong)] hover:text-ink"
              }`}
            >
              {p.done && <Icon name="check" size={11} strokeWidth={2.3} className="text-[var(--status-good)]" />}
              <span className="shrink-0 whitespace-nowrap font-mono text-[10.5px] text-ink-muted max-md:text-2xs">{p.code}</span>
              <span>{p.title}</span>
            </Link>
          ))}
        </aside>
      )}

      {lesson.why && (
        <aside aria-label="개념 활용" className="mb-7 border-l-2 border-[var(--border-strong)] pl-4">
          <p className="text-2xs font-semibold text-ink-muted">이 개념이 쓰이는 곳</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-secondary">
            <Inline text={lesson.why} />
          </p>
        </aside>
      )}

      <section aria-label="학습 본문" className="border-t border-[var(--border-hairline)] pt-7">
        <BlocksRenderer blocks={lesson.learn} docKey={`lesson:${lesson.id}`} interactiveCode />
      </section>

      {lesson.experiment && (
        <section id="experiment" aria-labelledby="experiment-heading" className="mt-10 scroll-mt-24 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 max-sm:rounded-none max-sm:border-x-0 max-sm:border-b-0 max-sm:bg-transparent max-sm:px-0 max-sm:pb-0 max-sm:pt-7 sm:p-6">
          <p className="text-2xs font-semibold text-ink-muted">인터랙티브 실험</p>
          <h2 id="experiment-heading" className="mt-1 mb-4 text-lg font-bold tracking-[-0.025em] text-ink">
            {lesson.experiment.title}
          </h2>
          <BlocksRenderer blocks={parseMarkdown(lesson.experiment.instructions)} />
          <div className="my-4">
            <BlocksRenderer blocks={[{ type: "diagram", id: lesson.experiment.diagram }]} />
          </div>
          <details className="rounded-xl border border-[var(--border-hairline)] px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold text-ink pointer-coarse:-my-3 pointer-coarse:py-3">관찰 결과 확인</summary>
            <div className="mt-3">
              <BlocksRenderer blocks={parseMarkdown(lesson.experiment.expected)} />
            </div>
          </details>
        </section>
      )}

      {/* 비자동채점 활동(서술형·모듈 백지 복습)은 접이식으로 차분하게 제공 */}
      {((lesson.descriptive?.length ?? 0) > 0 || showModuleRecall) && (
        <section aria-label="선택 참고 점검" className="mt-10 border-t border-[var(--border-hairline)] pt-7">
          <details className="group rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-3.5 max-sm:px-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-ink pointer-coarse:-my-3.5 pointer-coarse:min-h-12 [&::-webkit-details-marker]:hidden">
              <span>
                스스로 점검해 보기 <span className="ml-1.5 text-xs font-normal text-ink-muted">선택</span>
              </span>
              <Icon name="chevronDown" size={15} className="shrink-0 text-ink-muted transition group-open:rotate-180" />
            </summary>
            <div className="mt-5 space-y-5">
              {(lesson.descriptive ?? []).map((d, i) => {
                const a = state.answers[d.key];
                return (
                  <DescriptiveItem
                    key={d.key}
                    lessonId={lesson.id}
                    itemKey={d.key}
                    label={tr("서술형 {0}", i + 1)}
                    question={<RichText text={d.question} />}
                    savedText={a?.text}
                    review={a?.review}
                    checkedPoints={a?.checkedPoints}
                    modelAnswer={a ? <BlocksRenderer blocks={parseMarkdown(d.answer)} /> : undefined}
                    keyPoints={a ? d.keyPoints.map((p, j) => <Inline key={j} text={p} />) : undefined}
                  />
                );
              })}
              {showModuleRecall && (
                <div className="rounded-xl bg-[var(--surface-card-2)] p-4">
                  <p className="text-xs font-semibold text-ink">모듈 핵심 백지 복습 ({mod.recall.length})</p>
                  <p className="mt-1 text-xs text-ink-muted">자료를 가리고 스스로 답을 정리해 본 뒤 힌트로 확인해 보십시오.</p>
                  <ol className="mt-3 list-decimal space-y-2.5 pl-5 text-sm text-ink-body">
                    {mod.recall.map((r, i) => (
                      <li key={r.key ?? i}>
                        <Inline text={r.prompt} />
                        {r.hint && (
                          <details className="mt-1">
                            <summary className="cursor-pointer text-xs font-medium text-ink-muted hover:text-ink pointer-coarse:py-2">힌트 보기</summary>
                            <p className="mt-1 text-xs text-ink-secondary">
                              <Inline text={r.hint} />
                            </p>
                          </details>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </details>
        </section>
      )}

      {dependents.length > 0 && (
        <section aria-labelledby="dependents-heading" className="mt-10 border-t border-[var(--border-hairline)] pt-7">
          <h2 id="dependents-heading" className="mb-2.5 text-xs font-medium text-ink-muted">
            이 개념을 다시 만나는 곳
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {dependents.map((d) => (
              <Link
                key={d.id}
                href={d.href}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1 text-xs text-ink-secondary transition pointer-coarse:min-h-10 pointer-coarse:px-3.5 pointer-coarse:text-[13px] hover:border-[var(--border-strong)] hover:text-ink"
              >
                <span className="shrink-0 whitespace-nowrap font-mono text-[10.5px] text-ink-muted max-md:text-2xs">{d.code}</span>
                <span>{d.title}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {lesson.references && lesson.references.length > 0 && (
        <section aria-labelledby="refs-heading" className="mt-10 border-t border-[var(--border-hairline)] pt-7">
          <h2 id="refs-heading" className="mb-2.5 text-xs font-medium text-ink-muted">
            참고 자료
          </h2>
          <ul className="rows border-y border-[var(--border-hairline)]">
            {lesson.references.map((ref) => (
              <li key={ref.url}>
                <a href={ref.url} target="_blank" rel="noopener noreferrer" className="group row-hover -mx-3 flex items-start gap-3 rounded-xl px-3 py-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium text-ink group-hover:underline group-hover:underline-offset-4">{ref.title}</span>
                    {ref.note && <span className="mt-0.5 block text-xs text-ink-muted"><Inline text={ref.note} /></span>}
                  </span>
                  <Icon name="arrowUpRight" size={14} className="mt-0.5 shrink-0 text-ink-muted" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );

  const exercisesPane =
    exercisesCount > 0 ? (
      <div id="practice" className="space-y-5">
        <h2 id="practice-heading" className="sr-only">
          코딩 실습 ({exercisesCount})
        </h2>
        {lesson.exercises!.map((ex, i) => {
          const exercise = <CodingExercise key={ex.key} view={exerciseView(itemId(lesson.id, ex.key), ex, record, tr("실습 {0}", i + 1))} />;
          const messages = testMessages(lang, { lesson: lesson.id }, ex.tests);
          return messages ? <MessagesProvider key={ex.key} messages={messages}>{exercise}</MessagesProvider> : exercise;
        })}
      </div>
    ) : undefined;

  const predictsPane =
    predictsCount > 0 ? (
      <div id="predict" className="space-y-5">
        <h2 id="predict-heading" className="sr-only">
          출력 예측 ({predictsCount})
        </h2>
        {lesson.predicts!.map((p, i) => {
          const s = state.predicts[p.key];
          const revealed = !!s?.correct || !!s?.revealed;
          return (
            <PredictItem
              key={p.key}
              lessonId={lesson.id}
              itemKey={p.key}
              lang={p.lang}
              label={tr("예측 {0}", i + 1)}
              question={<Inline text={p.question ?? tr("출력 결과를 예측해 보세요.")} />}
              code={p.code}
              state={s ? { correct: !!s.correct, attempts: s.attempts, lastAnswer: s.lastAnswer, revealed: !!s.revealed } : null}
              expected={revealed ? p.expected : undefined}
              explanation={revealed ? <RichText text={p.explanation} /> : undefined}
              weak={!!s?.revealed && !s?.correct}
            />
          );
        })}
      </div>
    ) : undefined;

  const checkSummaryAction = nextLessonUrl ? (
    <Link href={nextLessonUrl} className="btn btn-primary btn-sm">
      다음 레슨
      <Icon name="arrowRight" size={14} />
    </Link>
  ) : modProjectUrl ? (
    <Link href={modProjectUrl} className="btn btn-primary btn-sm">
      모듈 프로젝트
      <Icon name="arrowRight" size={14} />
    </Link>
  ) : (
    <Link href={fieldHref(canonicalField.slug)} className="btn btn-primary btn-sm">
      커리큘럼으로
    </Link>
  );

  const checksPane = (
    <div id="check" className="space-y-5">
      <h2 id="check-heading" className="sr-only">
        확인 문제 ({checksCount})
      </h2>
      <CheckSequence
        lessonId={lesson.id}
        summaryMessage={tr(
          nextLessonUrl
            ? "다음 레슨으로 넘어가거나 위 번호를 눌러 다시 복습할 수 있습니다."
            : modProjectUrl
              ? "모듈 프로젝트로 이어서 실습하거나 다시 복습할 수 있습니다."
              : "위 번호를 눌러 언제든 다시 복습할 수 있습니다."
        )}
        summaryAction={checkSummaryAction}
        items={lesson.checks.map((check) => {
          const s = state.checks[check.key] ?? null;
          const reveal = !!s && (s.correct || s.wrong.length >= 2);
          return {
            itemKey: check.key,
            question: <RichText text={check.question} />,
            choices: check.choices.map((c, j) => <Inline key={j} text={c} />),
            state: s,
            explanation: reveal ? <RichText text={check.explanation} /> : undefined,
            correctIndex: s?.correct ? check.answer : undefined,
          };
        })}
      />
      {mod.assignment && isLastInModule && (
        <Link
          href={projectHref(canonicalField.slug, mod.slug)}
          className="group flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-3.5 transition hover:border-[var(--border-strong)]"
        >
          <div className="min-w-0">
            <p className="text-2xs font-medium text-ink-muted">모듈 프로젝트</p>
            <p className="mt-0.5 truncate text-sm font-semibold text-ink group-hover:text-[var(--accent)]">{mod.assignment.title}</p>
          </div>
          <Icon name="arrowRight" size={15} className="shrink-0 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-ink" />
        </Link>
      )}
    </div>
  );

  return (
    <ProgressProvider key={lesson.id} items={progressItems}>
      <SplitLessonWorkspace
        lessonId={lesson.id}
        fieldTitle={tr(canonicalField.title)}
        fieldHref={fieldHref(canonicalField.slug)}
        fieldColor={canonicalField.color}
        moduleCode={modCode}
        moduleTitle={mod.title}
        lessonTitle={lesson.title}
        lessons={navItems}
        prevHref={prevItem ? learnHref(canonicalField.slug, prevItem.mod.slug, prevItem.lesson.id) : undefined}
        prevTitle={prevItem && tr(prevItem.lesson.title)}
        nextHref={nextLessonUrl}
        nextTitle={nextItem && tr(nextItem.lesson.title)}
        projectHref={modProjectUrl}
        projectTitle={mod.assignment?.title}
        readingPane={readingPane}
        readingFooterExtra={
          <ReportIssueButton
            fieldSlug={canonicalField.slug}
            lessonId={lesson.id}
            label={tr("내용 오류 제보")}
            className="text-xs text-ink-muted transition hover:text-ink pointer-coarse:min-h-10 pointer-coarse:px-2"
          />
        }
        exercisesPane={exercisesPane}
        exercisesCount={exercisesCount}
        exerciseIds={exerciseIds}
        predictsPane={predictsPane}
        predictsCount={predictsCount}
        predictIds={predictIds}
        checksPane={checksPane}
        checksCount={checksCount}
        checkIds={checkIds}
        defaultTab={defaultTab}
        scratchLangs={scratchLangs}
        topRightActions={
          <MiniCompanion initial={companion.village} energy={companion.town.energy} era={companion.town.era} />
        }
      />
    </ProgressProvider>
  );
}
