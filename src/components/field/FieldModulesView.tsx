"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";

export interface FieldLessonView {
  id: string;
  order: number;
  title: string;
  goalNode?: ReactNode;
  href: string;
  tier: "core" | "supplement" | "advanced";
  tierLabel: string;
  minutes: number;
  exercisesCount: number;
  predictsCount: number;
  checksCount: number;
  hasExperiment: boolean;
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
  checkpointNode?: ReactNode;
  totalMinutes: number;
  done: number;
  total: number;
  pct: number;
  resumeHref?: string;
  started: boolean;
  allDone: boolean;
  lessons: FieldLessonView[];
  project?: {
    title: string;
    href: string;
    hasAutoTests: boolean;
    passed: boolean;
  };
}

type LessonFilter = "all" | "core" | "todo";

export default function FieldModulesView({
  fieldColor,
  loggedIn,
  nextLessonId,
  modules,
}: {
  fieldColor: string;
  loggedIn: boolean;
  nextLessonId?: string;
  modules: FieldModuleView[];
}) {
  const [filter, setFilter] = useState<LessonFilter>("all");
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({});

  const allCollapsed = modules.length > 0 && modules.every((m) => !!collapsedMap[m.slug]);

  const toggleModule = (slug: string) => {
    setCollapsedMap((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  const toggleAll = () => {
    if (allCollapsed) {
      setCollapsedMap({});
    } else {
      const next: Record<string, boolean> = {};
      for (const m of modules) next[m.slug] = true;
      setCollapsedMap(next);
    }
  };

  const jumpToModule = (slug: string) => {
    setCollapsedMap((prev) => ({ ...prev, [slug]: false }));
    const el = document.getElementById(`module-${slug}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const filterLesson = (lesson: FieldLessonView) => {
    if (filter === "core") return lesson.tier === "core";
    if (filter === "todo") return !lesson.allDone;
    return true;
  };

  return (
    <section aria-labelledby="modules-heading" className="mb-16">
      {/* 섹션 헤더 + 세그먼트 필터 + 전체 접기 */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h2 id="modules-heading" className="text-lg font-bold tracking-[-0.025em] text-ink">
            모듈 커리큘럼
          </h2>
          <span className="text-xs font-medium tabular-nums text-ink-muted">{modules.length}개 모듈</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center rounded-full bg-[var(--surface-card)] p-1 ring-1 ring-[var(--border-hairline)]"
            role="group"
            aria-label="레슨 필터"
          >
            {(
              [
                { id: "all", label: "전체" },
                { id: "core", label: "핵심" },
                ...(loggedIn ? [{ id: "todo" as const, label: "미완료" }] : []),
              ] as { id: LessonFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={filter === opt.id}
                onClick={() => setFilter(opt.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  filter === opt.id
                    ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] shadow-[0_1px_3px_rgba(0,0,0,0.22)]"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleAll}
            className="rounded-full bg-[var(--surface-card)] px-3.5 py-1.5 text-xs font-medium text-ink-secondary ring-1 ring-[var(--border-hairline)] transition hover:bg-[var(--surface-card-2)] hover:text-ink hover:ring-[var(--border-strong)]"
          >
            {allCollapsed ? "모두 펼치기" : "모두 접기"}
          </button>
        </div>
      </div>

      {/* 모듈 빠른 이동 레일 — 거친 테두리 박스 대신 정제된 고스트 칩 */}
      {modules.length > 1 && (
        <nav aria-label="모듈 바로가기" className="mb-7 flex gap-2 overflow-x-auto pb-1.5">
          {modules.map((mod) => (
            <button
              key={mod.slug}
              type="button"
              onClick={() => jumpToModule(mod.slug)}
              className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--surface-card)]/90 px-3.5 py-2 text-xs ring-1 ring-[var(--border-hairline)] transition hover:bg-[var(--surface-card-2)] hover:ring-[var(--border-strong)]"
            >
              {mod.allDone ? (
                <Icon name="check" size={12} className="text-[var(--status-good)]" />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full transition-transform group-hover:scale-125"
                  style={{ background: mod.done > 0 ? fieldColor : "var(--text-muted)", opacity: mod.done > 0 ? 1 : 0.45 }}
                />
              )}
              <span className="font-mono text-[11px] font-medium text-ink-muted">{mod.code}</span>
              <span className="max-w-[11rem] truncate font-medium text-ink-secondary transition group-hover:text-ink">
                {mod.title}
              </span>
              {loggedIn && mod.pct > 0 && (
                <span className="font-mono text-[10px] font-semibold tabular-nums text-ink-muted">{mod.pct}%</span>
              )}
            </button>
          ))}
        </nav>
      )}

      {/* 모듈 카드 목록 — 중첩 박스 없이 단일 유리 표면 안에 레슨을 매끈하게 통합 */}
      <ol className="space-y-6">
        {modules.map((mod) => {
          const isCollapsed = !!collapsedMap[mod.slug];
          const visibleLessons = mod.lessons.filter(filterLesson);
          return (
            <li
              key={mod.slug}
              id={`module-${mod.slug}`}
              className="glass-card relative scroll-mt-24 overflow-hidden"
            >
              {/* 좌상단 은은한 분야 컬러 앰비언트 글로우 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-75"
                style={{
                  background: `radial-gradient(45% 110% at 6% 0%, color-mix(in srgb, ${fieldColor} 10%, transparent), transparent 72%)`,
                }}
              />

              {/* 모듈 헤더 */}
              <div className="relative px-6 py-6 sm:px-7 sm:py-7">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    {/* 정제된 단계 번호 엠블럼 */}
                    <div
                      className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl font-mono text-[13px] font-bold"
                      style={
                        mod.allDone
                          ? {
                              background: "color-mix(in srgb, var(--status-good) 14%, transparent)",
                              color: "var(--status-good)",
                              boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--status-good) 28%, transparent)",
                            }
                          : {
                              background: `color-mix(in srgb, ${fieldColor} 12%, transparent)`,
                              color: "var(--text-primary)",
                              boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${fieldColor} 24%, transparent)`,
                            }
                      }
                    >
                      {mod.allDone ? <Icon name="check" size={17} /> : String(mod.index).padStart(2, "0")}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-ink-muted">
                        <span className="font-mono font-semibold tracking-tight">{mod.code}</span>
                        <span aria-hidden="true" className="opacity-40">·</span>
                        <span className="tabular-nums">레슨 {mod.lessons.length}개</span>
                        <span aria-hidden="true" className="opacity-40">·</span>
                        <span className="tabular-nums">약 {mod.totalMinutes}분</span>
                        {mod.allDone && (
                          <span className="rounded-full bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--status-good)]">
                            완료
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-lg font-bold tracking-[-0.03em] text-ink sm:text-[1.25rem]">
                        {mod.resumeHref ? (
                          <Link
                            href={mod.resumeHref}
                            prefetch={loggedIn ? undefined : false}
                            className="transition hover:text-[var(--accent)]"
                          >
                            {mod.title}
                          </Link>
                        ) : (
                          mod.title
                        )}
                      </h3>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-secondary">{mod.summary}</p>
                    </div>
                  </div>

                  {/* 우측 액션 및 진행률 클러스터 */}
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <div className="flex items-center gap-1.5">
                      {mod.resumeHref && (
                        <Link
                          href={mod.resumeHref}
                          prefetch={loggedIn ? undefined : false}
                          className="btn btn-secondary btn-sm"
                        >
                          {mod.allDone ? "다시 보기" : mod.started ? "이어하기" : "시작하기"}
                          <Icon name="arrowRight" size={13} />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleModule(mod.slug)}
                        aria-expanded={!isCollapsed}
                        aria-label={isCollapsed ? `${mod.title} 펼치기` : `${mod.title} 접기`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink"
                      >
                        <Icon name="chevronDown" size={16} className={`transition-transform duration-200 ${isCollapsed ? "" : "rotate-180"}`} />
                      </button>
                    </div>

                    {loggedIn ? (
                      <div className="flex items-center gap-2.5 text-[11px] tabular-nums">
                        <span className="meter block w-24" aria-hidden="true">
                          <span
                            style={{
                              width: `${mod.pct}%`,
                              background: mod.allDone ? "var(--status-good)" : fieldColor,
                            }}
                          />
                        </span>
                        <span className="font-mono text-ink-muted">
                          {mod.done}/{mod.total}
                          {mod.pct > 0 ? ` · ${mod.pct}%` : ""}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11.5px] font-medium tabular-nums text-ink-muted">
                        자동 채점 {mod.total}문항
                      </span>
                    )}
                  </div>
                </div>

                {/* 핵심 목표 — 박스 대신 정갈한 좌측 포인트 라인 */}
                {mod.checkpointNode && !isCollapsed && (
                  <p
                    className="mt-4 border-l-2 pl-3.5 text-xs leading-relaxed text-ink-muted"
                    style={{ borderColor: `color-mix(in srgb, ${fieldColor} 45%, transparent)` }}
                  >
                    <span className="mr-1.5 font-semibold text-ink-secondary">이 모듈을 마치면</span>
                    {mod.checkpointNode}
                  </p>
                )}
              </div>

              {/* 플러시 레슨 리스트 — 내부 테두리 박스 없이 카드에 일체형으로 배치 */}
              {!isCollapsed && (
                <div className="border-t border-[var(--border-hairline)]">
                  {visibleLessons.length === 0 ? (
                    <p className="px-6 py-7 text-center text-xs text-ink-muted">
                      {filter === "todo" ? "이 모듈의 모든 레슨을 완료했습니다!" : "조건에 해당하는 레슨이 없습니다."}
                    </p>
                  ) : (
                    <ol className="divide-y divide-[var(--border-hairline)]">
                      {visibleLessons.map((lesson) => {
                        const isNext = lesson.id === nextLessonId;
                        const activityParts: string[] = [];
                        if (lesson.exercisesCount > 0) activityParts.push(`실습 ${lesson.exercisesCount}`);
                        if (lesson.predictsCount > 0) activityParts.push(`예측 ${lesson.predictsCount}`);
                        if (lesson.hasExperiment) activityParts.push("실험");
                        activityParts.push(`${lesson.minutes}분`);

                        return (
                          <li key={lesson.id}>
                            <Link
                              href={lesson.href}
                              prefetch={loggedIn ? undefined : false}
                              className={`group relative flex flex-col gap-2.5 px-6 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-7 ${
                                isNext
                                  ? "bg-[color-mix(in_srgb,var(--accent)_4.5%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]"
                                  : "hover:bg-[var(--surface-card-2)]/55"
                              }`}
                            >
                              {/* 다음 학습 레슨 좌측 미세 강조 바 */}
                              {isNext && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-y-3 left-0 w-[2.5px] rounded-r-full"
                                  style={{ background: fieldColor }}
                                />
                              )}

                              <div className="flex min-w-0 items-start gap-3.5">
                                <span
                                  className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold transition-transform group-hover:scale-105"
                                  style={
                                    lesson.allDone
                                      ? {
                                          background: "color-mix(in srgb, var(--status-good) 15%, transparent)",
                                          color: "var(--status-good)",
                                        }
                                      : isNext
                                        ? {
                                            background: fieldColor,
                                            color: "var(--on-accent)",
                                          }
                                        : lesson.done > 0
                                          ? {
                                              background: `color-mix(in srgb, ${fieldColor} 16%, transparent)`,
                                              color: "var(--text-primary)",
                                            }
                                          : {
                                              background: "color-mix(in srgb, var(--text-primary) 6%, transparent)",
                                              color: "var(--text-muted)",
                                            }
                                  }
                                >
                                  {lesson.allDone ? <Icon name="check" size={12} /> : lesson.order}
                                </span>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[14.5px] font-semibold tracking-[-0.015em] text-ink transition-colors group-hover:text-[var(--accent)]">
                                      {lesson.title}
                                    </span>
                                    {isNext && (
                                      <span className="rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] px-2 py-0.5 text-[10.5px] font-semibold text-ink">
                                        다음 학습
                                      </span>
                                    )}
                                    {lesson.tier !== "core" && (
                                      <span className="rounded-full bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)] px-2 py-0.5 text-[10.5px] font-medium text-ink-muted">
                                        {lesson.tierLabel}
                                      </span>
                                    )}
                                  </div>
                                  {lesson.goalNode && (
                                    <p className="mt-1 line-clamp-1 text-[12.5px] leading-relaxed text-ink-muted">
                                      {lesson.goalNode}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* 우측 정갈한 타이포그래피 메타 + 단일 진도 알약 */}
                              <div className="flex shrink-0 items-center justify-between gap-3.5 pl-9 text-xs tabular-nums sm:justify-end sm:pl-0">
                                <span className="text-[12px] text-ink-muted">{activityParts.join(" · ")}</span>
                                <div className="flex items-center gap-2">
                                  {loggedIn ? (
                                    <span
                                      className={`min-w-[3.25rem] rounded-full px-2.5 py-0.5 text-center font-mono text-[11px] font-semibold ${
                                        lesson.allDone
                                          ? "bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] text-[var(--status-good)]"
                                          : lesson.done > 0
                                            ? "bg-[var(--surface-card-2)] text-ink"
                                            : "bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)] text-ink-muted"
                                      }`}
                                    >
                                      {lesson.done}/{lesson.total}
                                    </span>
                                  ) : (
                                    <span className="min-w-[3.25rem] text-right text-[11.5px] font-medium tabular-nums text-ink-muted">
                                      {lesson.total}문항
                                    </span>
                                  )}
                                  <Icon
                                    name="chevronRight"
                                    size={14}
                                    className="text-ink-muted opacity-50 transition group-hover:translate-x-0.5 group-hover:text-ink group-hover:opacity-100"
                                  />
                                </div>
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  {/* 모듈 미니 프로젝트 — 일체형 하단 푸터 스트립 */}
                  {mod.project && (
                    <div
                      className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] px-6 py-4 sm:px-7"
                      style={{
                        background: mod.project.passed
                          ? "color-mix(in srgb, var(--status-good) 5%, transparent)"
                          : `color-mix(in srgb, ${fieldColor} 4.5%, transparent)`,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10.5px] font-semibold tracking-wider text-ink-muted uppercase">
                            {mod.project.hasAutoTests ? "MINI PROJECT · +60 XP" : "OPTIONAL PROJECT"}
                          </span>
                          {mod.project.passed && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--status-good)]">
                              <Icon name="check" size={11} />
                              통과 완료
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-ink">{mod.project.title}</p>
                      </div>
                      <Link
                        href={mod.project.href}
                        prefetch={loggedIn ? undefined : false}
                        className="btn btn-secondary btn-sm shrink-0"
                      >
                        {mod.project.passed ? "다시 보기" : "프로젝트 열기"}
                        <Icon name="arrowRight" size={13} />
                      </Link>
                    </div>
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
