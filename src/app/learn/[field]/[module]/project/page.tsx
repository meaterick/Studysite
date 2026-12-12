import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getModule, itemId } from "@/content/course";
import { fieldModuleCode, fieldOfModule } from "@/content/catalog";
import { parseMarkdown } from "@/content/markdown";
import { BlocksRenderer, Inline } from "@/components/MarkdownBlocks";
import Workspace from "@/components/assignment/Workspace";
import CodingExercise from "@/components/lab/CodingExercise";
import ReportIssueButton from "@/components/ReportIssueButton";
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

export async function generateMetadata({ params }: PageProps<"/learn/[field]/[module]/project">): Promise<Metadata> {
  const { module: slug } = await params;
  const mod = getModule(slug);
  return mod?.assignment ? { title: `${mod.assignment.title} · ${mod.title}` } : {};
}

export default async function ModuleProjectPage({ params }: PageProps<"/learn/[field]/[module]/project">) {
  const { field: fieldSlug, module: slug } = await params;
  const mod = getModule(slug);
  if (!mod?.assignment) notFound();
  const field = fieldOfModule(mod.slug);
  if (fieldSlug !== field.slug) {
    redirect(projectHref(field.slug, mod.slug));
  }

  const user = await requireUser(projectHref(field.slug, mod.slug));
  const companion = getCompanionSnapshot(user.id);
  const record = getLearningRecord(user.id);
  const spec = mod.assignment;
  const key = spec.key;
  const savedDraft = readDraft(user.id, key);
  const draft = mergeDraft(spec, savedDraft ?? readLegacyAssignmentDraft(user.id, key));
  const courseDocs = courseDocFiles(spec);
  const hasAutoTests = spec.autoTests.length > 0;
  const projectState = record.projects[key];
  const modCode = fieldModuleCode(mod.slug);
  const firstLesson = mod.lessons[0];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="현재 위치" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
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
        <MiniCompanion
          initialXp={companion.xp}
          initialStage={companion.stage}
          initialStageName={companion.stageMeta.name}
          initialSpriteUrl={companion.stageMeta.spriteUrl}
          initialPct={companion.pct}
        />
      </div>

      <header className="mb-10">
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
                  <summary className="cursor-pointer text-sm font-medium text-ink">참고 체크리스트 (선택)</summary>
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
            autoTests={autoTestViews(spec)}
          />
        </section>

        {spec.challenges.length > 0 && (
          <section id="challenges" aria-labelledby="challenges-heading" className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-10">
            <h2 id="challenges-heading" className="mb-4 text-base font-semibold tracking-[-0.02em] text-ink">
              추가 챌린지 ({spec.challenges.length})
            </h2>
            <div className="space-y-5">
              {spec.challenges.map((ex, i) => (
                <CodingExercise key={ex.key} view={exerciseView(itemId(key, ex.key), ex, record, `챌린지 ${i + 1}`)} />
              ))}
            </div>
          </section>
        )}

        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-6 text-xs text-ink-muted">
          <Link href={fieldHref(field.slug)} className="inline-flex items-center gap-1.5 font-medium transition hover:text-ink">
            <Icon name="arrowLeft" size={14} />
            {field.title} 커리큘럼
          </Link>
          <ReportIssueButton
            fieldSlug={field.slug}
            lessonId={`project:${key}`}
            label="내용 오류 제보"
            className="text-xs text-ink-muted transition hover:text-ink"
          />
        </div>
      </div>
    </div>
  );
}
