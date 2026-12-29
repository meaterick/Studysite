import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "@/components/Link";
import { notFound, redirect } from "next/navigation";
import { getModule, itemId } from "@/content/course";
import { fieldModuleCode, fieldOfModule } from "@/content/catalog";
import { localizeModule, testMessages } from "@/content/localized";
import { parseMarkdown } from "@/content/markdown";
import Inline from "@/components/Inline";
import { BlocksRenderer } from "@/components/MarkdownBlocks";
import Workspace from "@/components/assignment/Workspace";
import CodingExercise from "@/components/lab/CodingExercise";
import ReportIssueButton from "@/components/ReportIssueButton";
import TranslationNote from "@/components/TranslationNote";
import MiniCompanion from "@/components/companion/MiniCompanion";
import { getCompanionSnapshot } from "@/lib/companion/engine";
import Icon from "@/components/Icon";
import { requireUser } from "@/lib/dal";
import { getLearningRecord } from "@/lib/learningStore";
import { readLegacyAssignmentDraft } from "@/lib/submissionStore";
import { readDraft } from "@/lib/assignmentDraftStore";
import { mergeDraft } from "@/lib/notebook";
import { courseDocFiles, workspaceTasks } from "@/lib/assignmentView";
import { autoTestViews, exerciseView } from "@/lib/labView";
import { fieldHref, learnHref, projectHref } from "@/lib/routes";
import { MessagesProvider } from "@/i18n/client";
import { withLang } from "@/i18n/config";
import { getTr } from "@/i18n/server";
import type { Messages } from "@/i18n/translate";

export async function generateMetadata({ params }: PageProps<"/learn/[field]/[module]/project">): Promise<Metadata> {
  const { module: slug } = await params;
  const mod = getModule(slug);
  const local = mod && localizeModule((await getTr()).lang, mod);
  return local?.assignment ? { title: `${local.assignment.title} · ${local.title}` } : {};
}

/** 채점 항목의 이름과 설명은 채점 코드에 한국어로 적혀 있으므로, 이 안에서 보여 줄 때 번역한다. */
function WithTestMessages({ messages, children }: { messages?: Messages; children: ReactNode }) {
  return messages ? <MessagesProvider messages={messages}>{children}</MessagesProvider> : children;
}

export default async function ModuleProjectPage({ params }: PageProps<"/learn/[field]/[module]/project">) {
  const { field: fieldSlug, module: slug } = await params;
  const tr = await getTr();
  const { lang } = tr;
  const original = getModule(slug);
  if (!original?.assignment) notFound();
  const mod = localizeModule(lang, original);
  const field = fieldOfModule(mod.slug);
  if (fieldSlug !== field.slug) {
    redirect(withLang(lang, projectHref(field.slug, mod.slug)));
  }

  const user = await requireUser(projectHref(field.slug, mod.slug));
  const companion = getCompanionSnapshot(user.id);
  const record = getLearningRecord(user.id);
  const spec = mod.assignment!;
  const key = spec.key;
  const savedDraft = readDraft(user.id, key);
  const draft = mergeDraft(spec, savedDraft ?? readLegacyAssignmentDraft(user.id, key));
  const courseDocs = courseDocFiles(spec);
  const hasAutoTests = spec.autoTests.length > 0;
  const projectState = record.projects[key];
  const modCode = fieldModuleCode(mod.slug);
  const firstLesson = mod.lessons[0];

  return (
    <div className="project-shell">
      {/* 좁은 화면에서는 레슨과 같은 위쪽 줄, 넓은 화면에서는 본문 첫 줄의 현재 위치다. */}
      <div className="lesson-bar sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-page)]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:static lg:border-0 lg:bg-transparent lg:pt-0 lg:backdrop-blur-none">
        <div className="mx-auto flex h-12 max-w-5xl items-center justify-between gap-0.5 px-1.5 sm:px-4 lg:h-auto lg:flex-wrap lg:gap-3 lg:px-6 lg:pb-7 lg:pt-12">
          <Link href={fieldHref(field.slug)} aria-label={`${field.title} 커리큘럼으로`} className="icon-btn shrink-0 lg:hidden">
            <Icon name="arrowLeft" size={20} />
          </Link>
          <p aria-hidden="true" className="min-w-0 flex-1 truncate px-1 text-[15px] font-semibold text-ink lg:hidden">
            {spec.title}
          </p>
          <nav aria-label="현재 위치" className="hidden flex-wrap items-center gap-1.5 text-xs text-ink-muted lg:flex">
            <Link href={fieldHref(field.slug)} className="inline-flex items-center gap-1.5 font-medium transition hover:text-ink">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: field.color }} />
              {field.title}
            </Link>
            <span aria-hidden="true" className="opacity-40">/</span>
            {firstLesson ? (
              <Link href={learnHref(field.slug, mod.slug, firstLesson.id)} className="transition hover:text-ink">
                {modCode} {mod.title}
              </Link>
            ) : (
              <span>
                {modCode} {mod.title}
              </span>
            )}
          </nav>
          <MiniCompanion initial={companion.village} energy={companion.town.energy} era={companion.town.era} />
        </div>
      </div>

      <div className="page-x-4 mx-auto max-w-5xl px-4 pb-8 pt-6 sm:px-6 lg:pb-12 lg:pt-0">
        <header className="mb-8 sm:mb-10">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span className="font-mono font-medium">{modCode}</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span>{hasAutoTests ? "자동 테스트 프로젝트" : "선택 프로젝트"}</span>
            {projectState?.passedAt && (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--status-good)]">
                <Icon name="check" size={12} strokeWidth={2.3} />
                통과 완료
              </span>
            )}
          </p>
          <h1 className="mt-2.5 text-2xl font-bold leading-tight tracking-[-0.035em] text-ink sm:text-[2rem]">
            {spec.title}
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-ink-secondary">
            {hasAutoTests
              ? "코드 셀을 완성한 뒤 아래 자동 테스트를 실행해 결과를 확인하세요."
              : "자동 테스트 없이 자유롭게 구현해 보는 선택 실습입니다."}
          </p>
          <TranslationNote />
        </header>

        <div className="space-y-12">
          <section aria-label="프로젝트 설명" className="max-w-3xl">
            <BlocksRenderer blocks={parseMarkdown(spec.summary)} />
            {spec.requirements.length > 0 && (
              <div className="mt-7">
                <h2 className="mb-2.5 text-sm font-semibold text-ink">요구사항</h2>
                <ol className="rows border-y border-[var(--border-hairline)]">
                  {spec.requirements.map((r, i) => (
                    <li key={i} className="flex gap-3.5 py-3 text-sm leading-relaxed text-ink-body">
                      <span aria-hidden="true" className="w-5 shrink-0 pt-0.5 font-mono text-xs text-ink-muted">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0">
                        <Inline text={r} />
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>

          <section aria-labelledby="workspace-heading">
            <h2 id="workspace-heading" className="sr-only">
              실습 작업 공간
            </h2>
            <WithTestMessages messages={testMessages(lang, { module: mod.slug }, spec.autoTests.map((t) => t.code).join("\n"))}>
            <Workspace
              assignmentKey={key}
              spec={{ tasks: spec.tasks }}
              tasks={workspaceTasks(spec)}
              initialDraft={draft}
              savedAt={savedDraft?.updatedAt}
              courseDocs={courseDocs}
              selfCheck={
                spec.rubric.length > 0 ? (
                  <details className="mt-5 rounded-xl border border-[var(--border-hairline)] px-4 py-3">
                    <summary className="cursor-pointer text-sm font-medium text-ink pointer-coarse:-my-3 pointer-coarse:py-3">참고 체크리스트 (선택)</summary>
                    <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
                      {spec.rubric.map((criterion) => (
                        <li key={criterion.id}>
                          <span className="font-medium text-ink">{criterion.label}:</span> <Inline text={criterion.guide} />
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : undefined
              }
              autoTests={autoTestViews(spec, tr)}
              stdin={spec.stdin}
            />
            </WithTestMessages>
          </section>

          {spec.challenges.length > 0 && (
            <section id="challenges" aria-labelledby="challenges-heading" className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-10">
              <h2 id="challenges-heading" className="mb-4 text-base font-semibold tracking-[-0.02em] text-ink">
                추가 챌린지 ({spec.challenges.length})
              </h2>
              <div className="sm:space-y-5">
                {spec.challenges.map((ex, i) => (
                  <WithTestMessages key={ex.key} messages={testMessages(lang, { module: mod.slug }, ex.tests)}>
                    <CodingExercise view={exerciseView(itemId(key, ex.key), ex, record, tr("챌린지 {0}", i + 1))} />
                  </WithTestMessages>
                ))}
              </div>
            </section>
          )}

          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-6 text-xs text-ink-muted">
            <Link href={fieldHref(field.slug)} className="inline-flex items-center gap-1.5 font-medium transition hover:text-ink pointer-coarse:min-h-10">
              <Icon name="arrowLeft" size={14} />
              {field.title} 커리큘럼
            </Link>
            <ReportIssueButton
              fieldSlug={field.slug}
              lessonId={`project:${key}`}
              label={tr("내용 오류 제보")}
              className="text-xs text-ink-muted transition hover:text-ink pointer-coarse:min-h-10"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
