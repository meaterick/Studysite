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
      {/* 섹션 헤더 + 필터 + 전체 접기/펼치기 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h2 id="modules-heading" className="section-title">
            모듈 커리큘럼
          </h2>
          <span className="font-mono text-xs tabular-nums text-ink-muted">{modules.length}개 모듈</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] p-0.5 text-xs" role="group" aria-label="레슨 필터">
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
                className={`rounded-full px-3 py-1 font-medium transition ${
                  filter === opt.id
                    ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleAll}
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-[var(--border-strong)] hover:text-ink"
          >
            {allCollapsed ? "모두 펼치기" : "모두 접기"}
          </button>
        </div>
      </div>

      {/* 모듈 빠른 이동 레일 (모듈이 2개 이상일 때) */}
      {modules.length > 1 && (
        <nav
          aria-label="모듈 바로가기"
          className="mb-6 flex gap-2 overflow-x-auto pb-1.5"
        >
          {modules.map((mod) => (
            <button
              key={mod.slug}
              type="button"
              onClick={() => jumpToModule(mod.slug)}
              className="group inline-flex shrink-0 items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-xs transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-card-2)]"
            >
              {mod.allDone ? (
                <Icon name="check" size={13} className="text-[var(--status-good)]" />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ background: mod.done > 0 ? fieldColor : "var(--border-strong)" }}
                />
              )}
              <span className="font-mono text-[11px] font-semibold text-ink-muted">{mod.code}</span>
              <span className="max-w-[11rem] truncate font-medium text-ink-secondary group-hover:text-ink">{mod.title}</span>
              {loggedIn && (
                <span className="font-mono text-[10px] tabular-nums text-ink-muted">{mod.pct}%</span>
              )}
            </button>
          ))}
        </nav>
      )}

      {/* 모듈 카드 목록 */}
      <ol className="space-y-6">
        {modules.map((mod) => {
          const isCollapsed = !!collapsedMap[mod.slug];
          const visibleLessons = mod.lessons.filter(filterLesson);
          return (
            <li
              key={mod.slug}
              id={`module-${mod.slug}`}
              className="scroll-mt-24 overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-[var(--border-strong)]"
            >
              {/* 모듈 상단 헤더 */}
              <div className="p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3.5">
                    {/* 단계 번호 / 완료 배지 */}
                    <div
                      className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl font-mono text-sm font-bold"
                      style={
                        mod.allDone
                          ? { background: "color-mix(in srgb, var(--status-good) 16%, transparent)", color: "var(--status-good)" }
                          : { background: `color-mix(in srgb, ${fieldColor} 15%, transparent)`, color: "var(--text-primary)", border: `1px solid color-mix(in srgb, ${fieldColor} 35%, transparent)` }
                      }
                    >
                      {mod.allDone ? <Icon name="check" size={18} /> : String(mod.index).padStart(2, "0")}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-ink-muted">{mod.code}</span>
                        <span aria-hidden="true" className="text-ink-muted">·</span>
                        <span className="text-xs tabular-nums text-ink-muted">
                          레슨 {mod.lessons.length}개 · 약 {mod.totalMinutes}분
                        </span>
                        {mod.allDone && (
                          <span className="rounded-full bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-good)]">
                            완료
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-lg font-bold tracking-[-0.025em] text-ink sm:text-xl">
                        {mod.resumeHref ? (
                          <Link href={mod.resumeHref} prefetch={loggedIn ? undefined : false} className="hover:underline hover:underline-offset-4">
                            {mod.title}
                          </Link>
                        ) : (
                          mod.title
                        )}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{mod.summary}</p>
                    </div>
                  </div>

                  {/* 우측 진행률 + 시작/접기 액션 */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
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
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-hairline)] text-ink-muted transition hover:border-[var(--border-strong)] hover:text-ink"
                      >
                        <Icon name="chevronDown" size={15} className={`transition-transform ${isCollapsed ? "" : "rotate-180"}`} />
                      </button>
                    </div>

                    {loggedIn ? (
                      <div className="flex items-center gap-2 text-xs tabular-nums">
                        <span className="meter block w-24" aria-hidden="true">
                          <span
                            style={{
                              width: `${mod.pct}%`,
                              background: mod.allDone ? "var(--status-good)" : fieldColor,
                            }}
                          />
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted">
                          {mod.done}/{mod.total} ({mod.pct}%)
                        </span>
                      </div>
                    ) : (
                      <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                        자동 채점 {mod.total}문항
                      </span>
                    )}
                  </div>
                </div>

                {/* 핵심 목표 하이라이트 */}
                {mod.checkpointNode && !isCollapsed && (
                  <div className="mt-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card-2)]/70 px-4 py-3 text-xs leading-relaxed text-ink-secondary">
                    <span className="mr-1.5 font-semibold text-ink">이 모듈을 마치면</span>
                    {mod.checkpointNode}
                  </div>
                )}
              </div>

              {/* 레슨 목록 (구조화된 세로 리스트) */}
              {!isCollapsed && (
                <div className="border-t border-[var(--border-hairline)] bg-[var(--surface-page)]/40 px-3 py-3 sm:px-5 sm:py-4">
                  {visibleLessons.length === 0 ? (
                    <p className="py-4 text-center text-xs text-ink-muted">
                      {filter === "todo" ? "이 모듈의 모든 레슨을 완료했습니다!" : "조건에 해당하는 레슨이 없습니다."}
                    </p>
                  ) : (
                    <ol className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
                      {visibleLessons.map((lesson) => {
                        const isNext = lesson.id === nextLessonId;
                        return (
                          <li key={lesson.id}>
                            <Link
                              href={lesson.href}
                              prefetch={loggedIn ? undefined : false}
                              className={`group flex flex-col gap-2.5 px-4 py-3.5 transition sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${
                                isNext
                                  ? "bg-[color-mix(in_srgb,var(--accent)_7%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent)_11%,transparent)]"
                                  : "hover:bg-[var(--surface-card-2)]/70"
                              }`}
                            >
                              <div className="flex min-w-0 items-start gap-3">
                                {/* 순서/완료 마커 */}
                                <span
                                  className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold"
                                  style={
                                    lesson.allDone
                                      ? { background: "color-mix(in srgb, var(--status-good) 16%, transparent)", color: "var(--status-good)" }
                                      : isNext
                                        ? { background: fieldColor, color: "var(--on-accent)" }
                                        : lesson.done > 0
                                          ? { background: `color-mix(in srgb, ${fieldColor} 18%, transparent)`, color: "var(--text-primary)" }
                                          : { background: "var(--surface-card-2)", color: "var(--text-muted)" }
                                  }
                                >
                                  {lesson.allDone ? <Icon name="check" size={12} /> : lesson.order}
                                </span>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-semibold text-ink group-hover:text-[var(--accent)]">
                                      {lesson.title}
                                    </span>
                                    {isNext && (
                                      <span
                                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                                        style={{
                                          background: `color-mix(in srgb, ${fieldColor} 18%, transparent)`,
                                          color: "var(--text-primary)",
                                        }}
                                      >
                                        다음 학습
                                      </span>
                                    )}
                                    {lesson.tier !== "core" && (
                                      <span className="rounded-md bg-[var(--surface-card-2)] px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                                        {lesson.tierLabel}
                                      </span>
                                    )}
                                  </div>
                                  {lesson.goalNode && (
                                    <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">{lesson.goalNode}</p>
                                  )}
                                </div>
                              </div>

                              {/* 우측 활동 배지 & 진도 */}
                              <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-9 text-[11px] tabular-nums sm:pl-0">
                                {lesson.exercisesCount > 0 && (
                                  <span className="rounded-md bg-[color-mix(in_srgb,var(--accent)_11%,transparent)] px-2 py-0.5 font-medium text-ink-secondary">
                                    실습 {lesson.exercisesCount}
                                  </span>
                                )}
                                {lesson.predictsCount > 0 && (
                                  <span className="rounded-md bg-[var(--surface-card-2)] px-2 py-0.5 text-ink-muted">
                                    예측 {lesson.predictsCount}
                                  </span>
                                )}
                                {lesson.hasExperiment && (
                                  <span className="rounded-md bg-[var(--surface-card-2)] px-2 py-0.5 text-ink-muted">
                                    실험
                                  </span>
                                )}
                                <span className="px-1 text-ink-muted">{lesson.minutes}분</span>
                                {loggedIn ? (
                                  <span
                                    className={`min-w-[3.1rem] rounded-full px-2 py-0.5 text-center font-mono font-semibold ${
                                      lesson.allDone
                                        ? "bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] text-[var(--status-good)]"
                                        : lesson.done > 0
                                          ? "bg-[var(--surface-card-2)] text-ink"
                                          : "bg-[var(--surface-card-2)] text-ink-muted"
                                    }`}
                                  >
                                    {lesson.done}/{lesson.total}
                                  </span>
                                ) : (
                                  <span className="min-w-[3rem] text-right font-mono text-ink-muted">
                                    {lesson.total}문항
                                  </span>
                                )}
                                <Icon name="chevronRight" size={14} className="hidden text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-ink sm:block" />
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  {/* 모듈 미니 프로젝트 카드 */}
                  {mod.project && (
                    <div
                      className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-xs"
                      style={{
                        borderColor: mod.project.passed
                          ? "color-mix(in srgb, var(--status-good) 40%, transparent)"
                          : `color-mix(in srgb, ${fieldColor} 35%, var(--border-hairline))`,
                        background: mod.project.passed
                          ? "color-mix(in srgb, var(--status-good) 6%, var(--surface-card))"
                          : `color-mix(in srgb, ${fieldColor} 6%, var(--surface-card))`,
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-ink">
                            {mod.project.hasAutoTests ? "자동 테스트 미니 프로젝트 · +60 XP" : "선택 참고 프로젝트"}
                          </span>
                          {mod.project.passed && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--status-good)_16%,transparent)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-good)]">
                              <Icon name="check" size={11} />
                              통과 완료
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-ink">{mod.project.title}</p>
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
