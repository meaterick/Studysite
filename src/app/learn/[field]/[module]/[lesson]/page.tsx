import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getField, fieldModuleCode, fieldOfModule } from "@/content/catalog";
import { getLesson, getModuleLesson, itemId } from "@/content/course";
import { parseMarkdown } from "@/content/markdown";
import { TIER_INFO } from "@/content/tiers";
import { requireUser } from "@/lib/dal";
import { getLearningRecord, readLessonState } from "@/lib/learningStore";
import { lessonAutoProgress } from "@/lib/study";
import { exerciseView } from "@/lib/labView";
import { checkKey, descKey, predictKey } from "@/lib/progressIds";
import { fieldHref, learnHref, projectHref } from "@/lib/routes";
import { BlocksRenderer, Inline, RichText } from "@/components/MarkdownBlocks";
import { ProgressProvider, type ProgressStatus } from "@/components/progress/ProgressStore";
import SplitLessonWorkspace, { type SplitLessonNavItem, type WorkbenchTabId } from "@/components/lesson/SplitLessonWorkspace";
import CheckSequence from "@/components/lesson/CheckSequence";
import PredictItem from "@/components/lesson/PredictItem";
import CodingExercise from "@/components/lab/CodingExercise";
import DescriptiveItem from "@/components/lesson/DescriptiveItem";
import TierBadge from "@/components/TierBadge";
import ReportIssueButton from "@/components/ReportIssueButton";
import MiniCompanion from "@/components/companion/MiniCompanion";
import { getCompanionSnapshot, touchFieldActivity } from "@/lib/companion/engine";
import Icon from "@/components/Icon";

export async function generateMetadata({ params }: PageProps<"/learn/[field]/[module]/[lesson]">): Promise<Metadata> {
  const { module: moduleSlug, lesson: lessonId } = await params;
  const found = getModuleLesson(moduleSlug, lessonId);
  return found ? { title: `${found.lesson.title} · ${found.module.title}` } : {};
}

export default async function UnifiedLessonPage({ params }: PageProps<"/learn/[field]/[module]/[lesson]">) {
  const { field: fieldSlug, module: moduleSlug, lesson: lessonId } = await params;
  const found = getModuleLesson(moduleSlug, lessonId);
  if (!found) {
    const moved = getLesson(lessonId);
    if (moved) {
      const targetField = fieldOfModule(moved.module);
      redirect(learnHref(targetField.slug, moved.module, moved.id));
    }
    notFound();
  }

  const canonicalField = fieldOfModule(found.module.slug);
  if (fieldSlug !== canonicalField.slug || !getField(fieldSlug)) {
    redirect(learnHref(canonicalField.slug, found.module.slug, found.lesson.id));
  }

  const user = await requireUser(learnHref(canonicalField.slug, found.module.slug, found.lesson.id));
  try {
    touchFieldActivity(user.id, canonicalField.slug, found.lesson.id);
  } catch {
    // 읽기 화면 렌더링을 막지 않는다.
  }
  const companion = getCompanionSnapshot(user.id);
  const record = getLearningRecord(user.id);
  const { module: mod, lesson } = found;
  const modCode = fieldModuleCode(mod.slug);
  const state = readLessonState(record, lesson.id);

  // 모듈 내 레슨 순서(이전/다음 및 드롭다운 목록)
  const navItems: SplitLessonNavItem[] = mod.lessons.map((l) => {
    const p = lessonAutoProgress(l, record);
    return {
      id: l.id,
      title: l.title,
      href: learnHref(canonicalField.slug, mod.slug, l.id),
      tierLabel: TIER_INFO[l.tier].label,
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

  const progressItems: Record<string, ProgressStatus> = {};
  for (const c of lesson.checks) progressItems[checkKey(lesson.id, c.key)] = { done: !!state.checks[c.key]?.correct, weak: false };
  for (const p of lesson.predicts ?? []) {
    const s = state.predicts[p.key];
    progressItems[predictKey(lesson.id, p.key)] = { done: !!s?.correct, weak: !!s?.revealed && !s?.correct };
  }
  for (const d of lesson.descriptive ?? []) {
    progressItems[descKey(lesson.id, d.key)] = { done: !!state.answers[d.key]?.review, weak: state.answers[d.key]?.review === "incorrect" };
  }

  const exercisesCount = lesson.exercises?.length ?? 0;
  const predictsCount = lesson.predicts?.length ?? 0;
  const checksCount = lesson.checks.length;
  const defaultTab: WorkbenchTabId = exercisesCount > 0 ? "exercises" : predictsCount > 0 ? "predicts" : "checks";

  const readingPane = (
    <article id="learn">
      <header className="mb-8">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
          <TierBadge tier={lesson.tier} />
          <span className="font-mono">{modCode}</span>
          <span aria-hidden="true">·</span>
          <span>약 {lesson.minutes}분</span>
          {lesson.tier !== "core" && <span className="pill">선택 심화</span>}
        </p>
        <h1 className="mt-3 text-[1.65rem] font-bold leading-[1.25] tracking-[-0.035em] text-ink sm:text-[2rem]">
          {lesson.title}
        </h1>
        {lesson.goal && (
          <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
            <Inline text={lesson.goal} />
          </p>
        )}
      </header>

      {lesson.why && (
        <aside aria-label="개념 활용" className="mb-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-5 py-4">
          <p className="text-xs font-semibold text-ink">이 개념이 쓰이는 곳</p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-body">
            <Inline text={lesson.why} />
          </p>
        </aside>
      )}

      <section aria-label="학습 본문" className="border-t border-[var(--border-hairline)] pt-8">
        <BlocksRenderer blocks={lesson.learn} docKey={`lesson:${lesson.id}`} interactiveCode />
      </section>

      {lesson.experiment && (
        <section id="experiment" aria-labelledby="experiment-heading" className="mt-10 scroll-mt-24 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 sm:p-6">
          <p className="kicker mb-1">인터랙티브 실험</p>
          <h2 id="experiment-heading" className="mb-4 text-lg font-bold tracking-[-0.025em] text-ink">
            {lesson.experiment.title}
          </h2>
          <BlocksRenderer blocks={parseMarkdown(lesson.experiment.instructions)} />
          <div className="my-4">
            <BlocksRenderer blocks={[{ type: "diagram", id: lesson.experiment.diagram }]} />
          </div>
          <details className="rounded-xl border border-[var(--border-hairline)] px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold text-ink">관찰 결과 확인</summary>
            <div className="mt-3">
              <BlocksRenderer blocks={parseMarkdown(lesson.experiment.expected)} />
            </div>
          </details>
        </section>
      )}

      {/* 비자동채점 활동(서술형·모듈 백지 복습)은 보상 없는 선택 참고 자료로 접이식 제공 */}
      {((lesson.descriptive?.length ?? 0) > 0 || (isLastInModule && mod.recall.length > 0)) && (
        <section aria-label="선택 참고 점검" className="mt-10 space-y-3 border-t border-[var(--border-hairline)] pt-8">
          <details className="group rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span>
                스스로 점검해 보기 <span className="ml-1.5 text-xs font-normal text-ink-muted">(선택 참고 · 자동 채점 보상 없음)</span>
              </span>
              <Icon name="chevronDown" size={16} className="shrink-0 text-ink-muted transition group-open:rotate-180" />
            </summary>
            <div className="mt-5 space-y-5">
              {(lesson.descriptive ?? []).map((d, i) => {
                const a = state.answers[d.key];
                return (
                  <DescriptiveItem
                    key={d.key}
                    lessonId={lesson.id}
                    itemKey={d.key}
                    label={`서술형 참고 ${i + 1}`}
                    question={<RichText text={d.question} />}
                    savedText={a?.text}
                    review={a?.review}
                    checkedPoints={a?.checkedPoints}
                    modelAnswer={a ? <BlocksRenderer blocks={parseMarkdown(d.answer)} /> : undefined}
                    keyPoints={a ? d.keyPoints.map((p, j) => <Inline key={j} text={p} />) : undefined}
                  />
                );
              })}
              {isLastInModule && mod.recall.length > 0 && (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card-2)] p-4">
                  <p className="text-xs font-semibold text-ink">모듈 핵심 인출 질문 ({mod.recall.length}문항)</p>
                  <p className="mt-1 text-xs text-ink-muted">자료를 보지 않고 머릿속으로 답해 본 뒤 부족한 개념을 다시 확인해 보십시오.</p>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-body">
                    {mod.recall.map((r, i) => (
                      <li key={i}>
                        <Inline text={r.prompt} />
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </details>
        </section>
      )}

      {lesson.references && lesson.references.length > 0 && (
        <section aria-labelledby="refs-heading" className="mt-10 border-t border-[var(--border-hairline)] pt-8">
          <h2 id="refs-heading" className="mb-3 text-xs font-semibold text-ink-muted">
            참고 자료
          </h2>
          <ul className="rows border-y border-[var(--border-hairline)]">
            {lesson.references.map((ref) => (
              <li key={ref.url}>
                <a href={ref.url} target="_blank" rel="noopener noreferrer" className="group row-hover -mx-3 flex items-start gap-3 rounded-xl px-3 py-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium text-ink group-hover:underline group-hover:underline-offset-4">{ref.title}</span>
                    {ref.note && <span className="mt-0.5 block text-xs text-ink-muted">{ref.note}</span>}
                  </span>
                  <Icon name="arrowUpRight" size={15} className="mt-0.5 shrink-0 text-ink-muted" />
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
      <div id="practice" className="space-y-6">
        <div>
          <h2 id="practice-heading" className="text-lg font-bold tracking-[-0.02em] text-ink">
            코딩 실습 ({exercisesCount})
          </h2>
          <p className="mt-1 text-xs text-ink-muted">TODO를 채우고 브라우저에서 바로 채점합니다(Shift+Enter 실행 · Ctrl+Enter 채점). 최초 통과 시 도트 캐릭터가 성장합니다.</p>
        </div>
        {lesson.exercises!.map((ex, i) => (
          <CodingExercise key={ex.key} view={exerciseView(itemId(lesson.id, ex.key), ex, record, `실습 ${i + 1}`)} />
        ))}
      </div>
    ) : undefined;

  const predictsPane =
    predictsCount > 0 ? (
      <div id="predict" className="space-y-6">
        <div>
          <h2 id="predict-heading" className="text-lg font-bold tracking-[-0.02em] text-ink">
            출력 예측 ({predictsCount})
          </h2>
          <p className="mt-1 text-xs text-ink-muted">실행 결과를 먼저 예측해 입력하십시오. 정답을 확인한 뒤에도 다시 도전하거나 재풀기할 수 있습니다.</p>
        </div>
        {lesson.predicts!.map((p, i) => {
          const s = state.predicts[p.key];
          const revealed = !!s?.correct || !!s?.revealed;
          return (
            <PredictItem
              key={p.key}
              lessonId={lesson.id}
              itemKey={p.key}
              label={`예측 ${i + 1}`}
              question={<Inline text={p.question ?? "출력 결과를 예측해 적으십시오."} />}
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

  const checksPane = (
    <div id="check" className="space-y-5">
      <div>
        <h2 id="check-heading" className="text-lg font-bold tracking-[-0.02em] text-ink">
          확인 문제 ({checksCount})
        </h2>
        <p className="mt-1 text-xs text-ink-muted">정답을 맞힌 문제도 언제든 “다시 풀기”로 복습할 수 있습니다.</p>
      </div>
      <CheckSequence
        lessonId={lesson.id}
        completed={false}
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
      {mod.assignment && (
        <div className="mt-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card-2)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-ink">
                {mod.assignment.autoTests.length > 0 ? "자동 테스트 미니 프로젝트" : "선택 참고 프로젝트"}
              </p>
              <p className="mt-0.5 text-sm font-medium text-ink-secondary">{mod.assignment.title}</p>
            </div>
            <Link href={projectHref(canonicalField.slug, mod.slug)} className="btn btn-secondary btn-sm">
              열기 →
            </Link>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <ProgressProvider key={lesson.id} items={progressItems}>
      <SplitLessonWorkspace
        lessonId={lesson.id}
        fieldTitle={canonicalField.title}
        fieldHref={fieldHref(canonicalField.slug)}
        fieldColor={canonicalField.color}
        moduleCode={modCode}
        moduleTitle={mod.title}
        lessonTitle={lesson.title}
        lessons={navItems}
        prevHref={prevItem ? learnHref(canonicalField.slug, prevItem.mod.slug, prevItem.lesson.id) : undefined}
        prevTitle={prevItem?.lesson.title}
        nextHref={nextItem ? learnHref(canonicalField.slug, nextItem.mod.slug, nextItem.lesson.id) : undefined}
        nextTitle={nextItem?.lesson.title}
        projectHref={mod.assignment ? projectHref(canonicalField.slug, mod.slug) : undefined}
        projectTitle={mod.assignment?.title}
        readingPane={readingPane}
        exercisesPane={exercisesPane}
        exercisesCount={exercisesCount}
        predictsPane={predictsPane}
        predictsCount={predictsCount}
        checksPane={checksPane}
        checksCount={checksCount}
        defaultTab={defaultTab}
        topRightActions={
          <div className="flex items-center gap-1.5">
            <MiniCompanion
              initialXp={companion.xp}
              initialStage={companion.stage}
              initialStageName={companion.stageMeta.name}
              initialSpriteUrl={companion.stageMeta.spriteUrl}
              initialPct={companion.pct}
            />
            <ReportIssueButton fieldSlug={canonicalField.slug} lessonId={lesson.id} />
          </div>
        }
      />
    </ProgressProvider>
  );
}
