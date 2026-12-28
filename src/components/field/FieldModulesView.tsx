"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "@/components/Link";
import Icon from "@/components/Icon";

export interface FieldLessonView {
  id: string;
  order: number;
  title: string;
  href: string;
  tier: "core" | "supplement" | "advanced";
  tierLabel: string;
  minutes: number;
  done: number;
  total: number;
  allDone: boolean;
}

export interface FieldModuleView {
  slug: string;
  index: number;
  code: string;
  title: string;
  summary: string;
  anchorNode?: ReactNode;
  objectiveNodes?: ReactNode[];
  checkpointNode?: ReactNode;
  totalMinutes: number;
  done: number;
  total: number;
  pct: number;
  allDone: boolean;
  lessons: FieldLessonView[];
  project?: {
    title: string;
    href: string;
    passed: boolean;
  };
}

type LessonFilter = "all" | "core" | "todo";

function buildInitialOpenMap(modules: FieldModuleView[], defaultOpenSlug?: string): Record<string, boolean> {
  // 모듈이 2개 이하이면 한눈에 펼쳐 두고, 3개 이상이면 현재 진행 모듈만 펼쳐 스크롤 부담을 줄인다.
  if (modules.length <= 2) {
    return Object.fromEntries(modules.map((m) => [m.slug, true]));
  }
  const target = defaultOpenSlug && modules.some((m) => m.slug === defaultOpenSlug) ? defaultOpenSlug : modules[0]?.slug;
  return Object.fromEntries(modules.map((m) => [m.slug, m.slug === target]));
}

export default function FieldModulesView({
  fieldColor,
  loggedIn,
  nextLessonId,
  defaultOpenSlug,
  modules,
}: {
  fieldColor: string;
  loggedIn: boolean;
  nextLessonId?: string;
  defaultOpenSlug?: string;
  modules: FieldModuleView[];
}) {
  const [filter, setFilter] = useState<LessonFilter>("all");
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() => buildInitialOpenMap(modules, defaultOpenSlug));

  // 해시(#module-...)로 직접 진입하면 해당 모듈을 자동으로 펼친다.
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.startsWith("#module-")) return;
    const slug = hash.slice("#module-".length);
    if (!modules.some((m) => m.slug === slug)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- URL 해시 진입 시 대상 모듈 1회 펼침
    setOpenMap((prev) => (prev[slug] ? prev : { ...prev, [slug]: true }));
  }, [modules]);

  const hasCore = modules.some((m) => m.lessons.some((l) => l.tier === "core"));
  const hasNonCore = modules.some((m) => m.lessons.some((l) => l.tier !== "core"));
  const filterOptions: { id: LessonFilter; label: string }[] = [
    { id: "all", label: "전체" },
    ...(hasCore && hasNonCore ? [{ id: "core" as const, label: "핵심" }] : []),
    ...(loggedIn ? [{ id: "todo" as const, label: "미완료" }] : []),
  ];

  const allExpanded = modules.length > 0 && modules.every((m) => !!openMap[m.slug]);

  const toggleModule = (slug: string) => {
    setOpenMap((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  const toggleAll = () => {
    const nextState = !allExpanded;
    setOpenMap(Object.fromEntries(modules.map((m) => [m.slug, nextState])));
  };

  const applyFilter = (nextFilter: LessonFilter) => {
    setFilter(nextFilter);
    if (nextFilter !== "all") {
      setOpenMap(Object.fromEntries(modules.map((m) => [m.slug, true])));
    }
  };

  const filterLesson = (lesson: FieldLessonView) => {
    if (filter === "core") return lesson.tier === "core";
    if (filter === "todo") return !lesson.allDone;
    return true;
  };

  return (
    <section aria-labelledby="modules-heading" className="mb-14 max-sm:mb-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 max-sm:mb-3 max-sm:gap-y-2">
        <h2 id="modules-heading" className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
          커리큘럼
        </h2>

        <div className="flex items-center gap-3 max-sm:w-full max-sm:justify-between">
          {filterOptions.length > 1 && (
            <div
              className="inline-flex items-center rounded-full bg-[var(--surface-card-2)] p-0.5"
              role="group"
              aria-label="레슨 필터"
            >
              {filterOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={filter === opt.id}
                  onClick={() => applyFilter(opt.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition pointer-coarse:min-h-10 pointer-coarse:px-4 pointer-coarse:text-[13px] ${
                    filter === opt.id
                      ? "bg-[var(--surface-card)] text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {modules.length > 1 && (
            <button
              type="button"
              onClick={toggleAll}
              className="ml-auto text-xs font-medium text-ink-muted transition hover:text-ink pointer-coarse:min-h-10 pointer-coarse:pl-3 pointer-coarse:text-[13px]"
            >
              {allExpanded ? "모두 접기" : "모두 펼치기"}
            </button>
          )}
        </div>
      </div>

      <ol className="space-y-3">
        {modules.map((mod) => {
          const isOpen = !!openMap[mod.slug];
          const visibleLessons = mod.lessons.filter(filterLesson);
          const visibleMinutes = visibleLessons.reduce((sum, l) => sum + l.minutes, 0);
          const hasNext = mod.lessons.some((l) => l.id === nextLessonId);
          const showProject = !!mod.project && (filter !== "todo" || !mod.project.passed);
          const hasGuide = !!mod.anchorNode || (mod.objectiveNodes && mod.objectiveNodes.length > 0) || !!mod.checkpointNode;

          return (
            <li
              key={mod.slug}
              id={`module-${mod.slug}`}
              className="scroll-mt-24 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] transition-colors"
            >
              {/* 모듈 헤더 전체가 자연스러운 펼치기/접기 버튼 */}
              <button
                type="button"
                onClick={() => toggleModule(mod.slug)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--surface-card-2)_45%,transparent)] max-sm:gap-2.5 max-sm:px-4 sm:items-center sm:px-6 sm:py-5"
              >
                <div className="flex min-w-0 items-start gap-3.5 max-sm:gap-3 sm:items-center">
                  <span
                    className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold sm:mt-0 ${
                      mod.allDone
                        ? "bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] text-[var(--status-good)]"
                        : hasNext
                          ? "text-[var(--on-accent)]"
                          : "bg-[var(--surface-card-2)] text-ink-muted"
                    }`}
                    style={!mod.allDone && hasNext ? { background: fieldColor } : undefined}
                  >
                    {mod.allDone ? <Icon name="check" size={13} strokeWidth={2.2} /> : String(mod.index).padStart(2, "0")}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="shrink-0 whitespace-nowrap font-mono text-2xs font-medium text-ink-muted">{mod.code}</span>
                      <h3 className="text-[15.5px] font-semibold leading-snug tracking-[-0.02em] text-ink">
                        {mod.title}
                      </h3>
                    </div>
                    <p className={`mt-0.5 text-[13px] leading-relaxed text-ink-muted ${isOpen ? "" : "line-clamp-1"}`}>
                      {mod.summary}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 pt-1 sm:pt-0">
                  {loggedIn ? (
                    <div className="hidden items-center gap-2 text-xs tabular-nums sm:flex">
                      <span className="meter block w-14" aria-hidden="true">
                        <span
                          style={{
                            width: `${mod.pct}%`,
                            background: mod.allDone ? "var(--status-good)" : fieldColor,
                          }}
                        />
                      </span>
                      <span className="font-mono text-2xs text-ink-muted">
                        {mod.done}/{mod.total}
                      </span>
                    </div>
                  ) : (
                    <span className="hidden text-xs tabular-nums text-ink-muted sm:inline">
                      레슨 {visibleLessons.length} · 약 {visibleMinutes}분
                    </span>
                  )}
                  <Icon
                    name="chevronDown"
                    size={16}
                    className={`shrink-0 text-ink-muted transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                  />
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-[var(--border-hairline)]">
                  {hasGuide && (
                    <details className="group border-b border-[var(--border-hairline)] bg-[color-mix(in_srgb,var(--surface-card-2)_28%,transparent)] px-5 py-2.5 max-sm:px-4 sm:px-6">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-ink-muted transition hover:text-ink pointer-coarse:-my-2.5 pointer-coarse:min-h-11 pointer-coarse:text-[13px] [&::-webkit-details-marker]:hidden">
                        <span>이 모듈의 목표와 완료 기준 보기</span>
                        <Icon name="chevronDown" size={13} className="shrink-0 transition group-open:rotate-180" />
                      </summary>
                      <div className="mt-3 space-y-3 pb-1 text-[13px] leading-relaxed text-ink-secondary">
                        {mod.anchorNode && (
                          <div>
                            <p className="mb-1 text-2xs font-semibold text-ink-muted">목표 문제</p>
                            <div className="text-[13px] [&_.prose-week]:space-y-2 [&_p]:text-[13px] [&_p]:leading-relaxed">{mod.anchorNode}</div>
                          </div>
                        )}
                        {mod.objectiveNodes && mod.objectiveNodes.length > 0 && (
                          <div>
                            <p className="mb-1 text-2xs font-semibold text-ink-muted">학습 목표</p>
                            <ul className="list-disc space-y-1 pl-4">
                              {mod.objectiveNodes.map((obj, idx) => (
                                <li key={idx}>{obj}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {mod.checkpointNode && (
                          <div className="rounded-xl bg-[var(--surface-card)] px-3.5 py-2.5">
                            <p className="mb-0.5 text-2xs font-semibold text-ink-muted">완료 점검</p>
                            <p>{mod.checkpointNode}</p>
                          </div>
                        )}
                      </div>
                    </details>
                  )}

                  {visibleLessons.length === 0 && !showProject ? (
                    <p className="px-5 py-6 text-center text-xs text-ink-muted sm:px-6">
                      {filter === "todo"
                        ? "이 모듈의 모든 레슨과 프로젝트를 완료했습니다."
                        : filter === "core"
                          ? "이 모듈은 선택(보충·심화) 레슨으로 구성되어 있습니다."
                          : "조건에 해당하는 레슨이 없습니다."}
                    </p>
                  ) : (
                    <ol className="divide-y divide-[var(--border-hairline)]">
                      {visibleLessons.map((lesson) => {
                        const isNext = lesson.id === nextLessonId;
                        return (
                          <li key={lesson.id}>
                            <Link
                              href={lesson.href}
                              className={`group relative flex items-start justify-between gap-3 px-5 py-3.5 transition-colors max-sm:px-4 sm:items-center sm:gap-4 sm:px-6 ${
                                isNext
                                  ? "bg-[color-mix(in_srgb,var(--accent)_4%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent)_7.5%,transparent)]"
                                  : "hover:bg-[color-mix(in_srgb,var(--surface-card-2)_50%,transparent)]"
                              }`}
                            >
                              {isNext && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-y-2.5 left-0 w-[2.5px] rounded-r-full"
                                  style={{ background: fieldColor }}
                                />
                              )}

                              <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-3.5">
                                <span
                                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full font-mono text-2xs font-medium sm:mt-0 ${
                                    lesson.allDone
                                      ? "bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] text-[var(--status-good)]"
                                      : isNext
                                        ? "font-semibold text-[var(--on-accent)]"
                                        : "text-ink-muted"
                                  }`}
                                  style={!lesson.allDone && isNext ? { background: fieldColor } : undefined}
                                >
                                  {lesson.allDone ? <Icon name="check" size={11} strokeWidth={2.4} /> : lesson.order}
                                </span>

                                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span className="text-[14.5px] font-medium leading-snug tracking-[-0.015em] text-ink max-sm:text-[15px] transition-colors group-hover:text-[var(--accent)]">
                                    {lesson.title}
                                  </span>
                                  {isNext && (
                                    <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] px-2 py-0.5 text-[10.5px] max-md:text-2xs font-semibold text-ink">
                                      다음
                                    </span>
                                  )}
                                  {lesson.tier !== "core" && (
                                    <span className="shrink-0 text-2xs text-ink-muted">
                                      {lesson.tierLabel}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="mt-0.5 flex shrink-0 items-center gap-2.5 text-xs tabular-nums text-ink-muted max-sm:gap-1.5 sm:mt-0 sm:gap-3">
                                <span className={loggedIn ? "max-sm:hidden" : ""}>{lesson.minutes}분</span>
                                {loggedIn && lesson.total > 0 && (
                                  <span
                                    className={`min-w-[2.5rem] text-right font-mono text-2xs ${
                                      lesson.allDone ? "font-semibold text-[var(--status-good)]" : ""
                                    }`}
                                  >
                                    {lesson.done}/{lesson.total}
                                  </span>
                                )}
                                <Icon
                                  name="chevronRight"
                                  size={14}
                                  className="opacity-35 transition group-hover:translate-x-0.5 group-hover:text-ink group-hover:opacity-100"
                                />
                              </div>
                            </Link>
                          </li>
                        );
                      })}

                      {/* 미니 프로젝트도 같은 줄 구조로 매끈하게 이어 준다 */}
                      {showProject && mod.project && (
                        <li>
                          <Link
                            href={mod.project.href}
                            className="group flex items-start justify-between gap-3 bg-[color-mix(in_srgb,var(--surface-card-2)_35%,transparent)] px-5 py-3.5 transition-colors max-sm:px-4 hover:bg-[color-mix(in_srgb,var(--surface-card-2)_75%,transparent)] sm:items-center sm:gap-4 sm:px-6"
                          >
                            <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-3.5">
                              <span
                                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full sm:mt-0 ${
                                  mod.project.passed
                                    ? "bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] text-[var(--status-good)]"
                                    : "bg-[color-mix(in_srgb,var(--text-primary)_7%,transparent)] text-ink-secondary"
                                }`}
                              >
                                {mod.project.passed ? (
                                  <Icon name="check" size={11} strokeWidth={2.4} />
                                ) : (
                                  <Icon name="play" size={9} />
                                )}
                              </span>
                              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="text-[14px] font-medium leading-snug text-ink transition-colors group-hover:text-[var(--accent)]">
                                  {mod.project.title}
                                </span>
                                <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] px-2 py-0.5 text-[10.5px] max-md:text-2xs font-medium text-ink-secondary">
                                  프로젝트
                                </span>
                              </div>
                            </div>

                            <div className="mt-0.5 flex shrink-0 items-center gap-2 text-xs text-ink-muted sm:mt-0">
                              {mod.project.passed && (
                                <span className="font-medium text-[var(--status-good)]">통과</span>
                              )}
                              <Icon
                                name="chevronRight"
                                size={14}
                                className="opacity-45 transition group-hover:translate-x-0.5 group-hover:text-ink group-hover:opacity-100"
                              />
                            </div>
                          </Link>
                        </li>
                      )}
                    </ol>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
