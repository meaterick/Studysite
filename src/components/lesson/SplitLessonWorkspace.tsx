"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import PythonEditor from "@/components/editor/PythonEditor";
import { forceStop, runPython, type RunStatus } from "@/lib/pyRunner";
import { loadCellCode, resetCellCode, saveCellCode } from "@/lib/codeStore";
import { useUserScope } from "@/components/UserScope";
import { useProgressStatuses } from "@/components/progress/ProgressStore";
import Icon from "@/components/Icon";

const COLLAPSE_KEY = "meaterickedu:workbench-collapsed";
const collapseListeners = new Set<() => void>();

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeCollapsed(next: boolean) {
  try {
    if (next) localStorage.setItem(COLLAPSE_KEY, "1");
    else localStorage.removeItem(COLLAPSE_KEY);
  } catch {
    // 무시
  }
  collapseListeners.forEach((cb) => cb());
}

function subscribeCollapsed(cb: () => void) {
  collapseListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === COLLAPSE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    collapseListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export type WorkbenchTabId = "exercises" | "predicts" | "checks" | "scratchpad";

export interface SplitLessonNavItem {
  id: string;
  title: string;
  href: string;
  tierLabel: string;
  done: number;
  total: number;
  active: boolean;
}

const SCRATCHPAD_DEFAULT = "# 본문의 코드나 수식을 자유롭게 실행해 보세요.\n";

const STATUS_TEXT: Record<RunStatus, string> = {
  "loading-runtime": "Python 실행 환경을 준비하고 있습니다…",
  "loading-packages": "패키지를 불러오고 있습니다…",
  running: "실행 중…",
};

/**
 * 데스크톱 2단 분할(좌측 개념 본문 / 우측 고정 워크벤치) + 모바일 상하 전환 통합 레슨 컨테이너.
 * 모바일 탭 전환 및 접힘 시 DOM을 언마운트하지 않고 hidden 토글해 편집 중인 코드·출력을 그대로 보존한다.
 */
export default function SplitLessonWorkspace({
  lessonId,
  fieldTitle,
  fieldHref,
  fieldColor,
  moduleCode,
  moduleTitle,
  lessonTitle,
  lessons,
  prevHref,
  prevTitle,
  nextHref,
  nextTitle,
  projectHref,
  projectTitle,
  readingPane,
  readingFooterExtra,
  exercisesPane,
  exercisesCount,
  exerciseIds = [],
  predictsPane,
  predictsCount,
  predictIds = [],
  checksPane,
  checksCount,
  checkIds = [],
  defaultTab,
  topRightActions,
}: {
  lessonId: string;
  fieldTitle: string;
  fieldHref: string;
  fieldColor: string;
  moduleCode: string;
  moduleTitle: string;
  lessonTitle: string;
  lessons: SplitLessonNavItem[];
  prevHref?: string;
  prevTitle?: string;
  nextHref?: string;
  nextTitle?: string;
  projectHref?: string;
  projectTitle?: string;
  readingPane: ReactNode;
  readingFooterExtra?: ReactNode;
  exercisesPane?: ReactNode;
  exercisesCount: number;
  exerciseIds?: string[];
  predictsPane?: ReactNode;
  predictsCount: number;
  predictIds?: string[];
  checksPane: ReactNode;
  checksCount: number;
  checkIds?: string[];
  defaultTab: WorkbenchTabId;
  topRightActions?: ReactNode;
}) {
  const [splitPct, setSplitPct] = useState(48);
  const [mobileView, setMobileView] = useState<"reading" | "workbench">("reading");
  const [tab, setTab] = useState<WorkbenchTabId>(defaultTab);
  const [menuOpen, setMenuOpen] = useState(false);
  const workbenchCollapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
  const draggingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const statuses = useProgressStatuses();

  const toggleWorkbench = useCallback(() => {
    writeCollapsed(!readCollapsed());
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "\\") {
        e.preventDefault();
        toggleWorkbench();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleWorkbench]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.min(68, Math.max(32, pct)));
    };
    const onUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  const startDrag = () => {
    draggingRef.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const countDone = (ids: string[]) => (statuses ? ids.filter((id) => statuses[id]?.done).length : 0);
  const exercisesDone = countDone(exerciseIds);
  const predictsDone = countDone(predictIds);
  const checksDone = countDone(checkIds);
  const totalAutoItems = exercisesCount + predictsCount + checksCount;
  const totalAutoDone = exercisesDone + predictsDone + checksDone;
  const progressPct = totalAutoItems > 0 ? Math.round((totalAutoDone / totalAutoItems) * 100) : 0;
  const lessonAllDone = totalAutoItems > 0 && totalAutoDone === totalAutoItems;

  const currentIdx = lessons.findIndex((item) => item.active);
  const orderLabel = currentIdx >= 0 ? `${currentIdx + 1}/${lessons.length}` : moduleCode;

  const tabs: { id: WorkbenchTabId; label: string; done?: number; total?: number }[] = [
    ...(exercisesCount > 0 ? [{ id: "exercises" as const, label: "코딩 실습", done: exercisesDone, total: exercisesCount }] : []),
    ...(predictsCount > 0 ? [{ id: "predicts" as const, label: "출력 예측", done: predictsDone, total: predictsCount }] : []),
    { id: "checks", label: "확인 문제", done: checksDone, total: checksCount },
    { id: "scratchpad", label: "자유 실행" },
  ];

  return (
    <div className="split-lesson-shell flex flex-col">
      {/* 상단 학습 바 — 현재 위치, 실시간 진행률, 실습 접기, 이전/다음만 단정하게 배치 */}
      <div className="sticky top-16 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-page)]/95 backdrop-blur-md">
        <div className="relative mx-auto flex h-11 max-w-[1600px] items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-1.5 text-xs sm:text-[13px]">
            <Link
              href={fieldHref}
              className="inline-flex shrink-0 items-center gap-1.5 font-medium text-ink-muted transition hover:text-ink"
            >
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: fieldColor }} />
              <span className="hidden sm:inline">{fieldTitle}</span>
              <span className="sm:hidden">{moduleCode}</span>
            </Link>
            <span aria-hidden="true" className="text-ink-muted/40">/</span>
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                className="flex max-w-[13rem] items-center gap-1.5 rounded-lg px-2 py-1 text-left font-medium text-ink transition hover:bg-[var(--surface-card-2)] sm:max-w-[24rem]"
              >
                <span className="shrink-0 font-mono text-[11px] text-ink-muted">{orderLabel}</span>
                <span className="truncate">{lessonTitle}</span>
                <Icon name="chevronDown" size={13} className={`shrink-0 text-ink-muted transition ${menuOpen ? "rotate-180" : ""}`} />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute left-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5 shadow-[var(--shadow-raised)]">
                    <div className="flex items-center justify-between gap-2 px-2.5 pb-2 pt-0.5 text-xs">
                      <span className="truncate font-semibold text-ink">{moduleTitle}</span>
                      <span className="shrink-0 font-mono text-[11px] text-ink-muted">{moduleCode}</span>
                    </div>
                    <ol className="max-h-[60vh] space-y-0.5 overflow-y-auto border-t border-[var(--border-hairline)] pt-1.5">
                      {lessons.map((item, idx) => {
                        const done = item.active ? totalAutoDone : item.done;
                        const total = item.active ? totalAutoItems : item.total;
                        const itemComplete = total > 0 && done === total;
                        return (
                          <li key={item.id}>
                            <Link
                              href={item.href}
                              onClick={() => setMenuOpen(false)}
                              aria-current={item.active ? "page" : undefined}
                              className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
                                item.active
                                  ? "bg-[var(--surface-card-2)] font-semibold text-ink"
                                  : "text-ink-secondary hover:bg-[var(--surface-card-2)]/70 hover:text-ink"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span className={`w-4 shrink-0 text-center font-mono text-[11px] ${itemComplete ? "text-[var(--status-good)]" : "text-ink-muted"}`}>
                                  {itemComplete ? <Icon name="check" size={11} strokeWidth={2.3} className="inline" /> : idx + 1}
                                </span>
                                <span className="truncate">{item.title}</span>
                              </span>
                              {total > 0 && (
                                <span className={`shrink-0 font-mono text-[11px] tabular-nums ${itemComplete ? "text-[var(--status-good)]" : "text-ink-muted"}`}>
                                  {done}/{total}
                                </span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
                      {projectHref && (
                        <li className="mt-1 border-t border-[var(--border-hairline)] pt-1">
                          <Link
                            href={projectHref}
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-ink-secondary transition hover:bg-[var(--surface-card-2)] hover:text-ink"
                          >
                            <span className="truncate">프로젝트 · {projectTitle}</span>
                            <Icon name="arrowRight" size={13} />
                          </Link>
                        </li>
                      )}
                    </ol>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {totalAutoItems > 0 && (
              <span
                className={`hidden items-center gap-1 font-mono text-[11px] tabular-nums md:inline-flex ${
                  lessonAllDone ? "font-semibold text-[var(--status-good)]" : "text-ink-muted"
                }`}
                aria-label={`이 레슨 자동 채점 진행 ${totalAutoDone}/${totalAutoItems}`}
              >
                {lessonAllDone ? (
                  <>
                    <Icon name="check" size={12} strokeWidth={2.3} />
                    완료
                  </>
                ) : (
                  `${totalAutoDone}/${totalAutoItems}`
                )}
              </span>
            )}

            {/* 데스크톱 실습 워크벤치 접기/펼치기 단일 버튼 */}
            <button
              type="button"
              onClick={toggleWorkbench}
              aria-expanded={!workbenchCollapsed}
              aria-controls="lesson-workbench-pane"
              title={workbenchCollapsed ? "실습 패널 펼치기 (Ctrl+\\)" : "실습 패널 접기 (Ctrl+\\)"}
              className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition lg:inline-flex ${
                workbenchCollapsed
                  ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)] hover:bg-[var(--inverse-hover)]"
                  : "text-ink-secondary hover:bg-[var(--surface-card-2)] hover:text-ink"
              }`}
            >
              <Icon name={workbenchCollapsed ? "panelRightOpen" : "panelRightClose"} size={14} />
              <span>{workbenchCollapsed ? `실습 펼치기 (${totalAutoDone}/${totalAutoItems})` : "실습 접기"}</span>
            </button>

            {topRightActions}

            <div className="hidden items-center gap-0.5 sm:flex">
              {prevHref && (
                <Link
                  href={prevHref}
                  title={`이전: ${prevTitle}`}
                  aria-label={`이전 레슨: ${prevTitle}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink"
                >
                  <Icon name="arrowLeft" size={14} />
                </Link>
              )}
              {nextHref && (
                <Link
                  href={nextHref}
                  title={`다음: ${nextTitle}`}
                  aria-label={`다음 레슨: ${nextTitle}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink"
                >
                  <Icon name="arrowRight" size={14} />
                </Link>
              )}
            </div>
          </div>

          {/* 상단 바 하단 실시간 2px 진도선 */}
          {totalAutoItems > 0 && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px] bg-transparent">
              <div
                className="h-full transition-[width] duration-300 ease-out"
                style={{
                  width: `${progressPct}%`,
                  background: lessonAllDone ? "var(--status-good)" : fieldColor,
                }}
              />
            </div>
          )}
        </div>

        {/* 모바일 전용 개념 / 실습 밑줄 탭 */}
        <div className="grid grid-cols-2 border-t border-[var(--border-hairline)] bg-[var(--surface-page)] lg:hidden" role="tablist" aria-label="레슨 보기 전환">
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "reading"}
            onClick={() => setMobileView("reading")}
            className={`relative py-2.5 text-xs font-semibold transition ${
              mobileView === "reading" ? "text-ink" : "text-ink-muted"
            }`}
          >
            개념
            {mobileView === "reading" && (
              <span aria-hidden="true" className="absolute inset-x-6 bottom-0 h-[2px] rounded-full bg-[var(--text-primary)]" />
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "workbench"}
            onClick={() => setMobileView("workbench")}
            className={`relative py-2.5 text-xs font-semibold transition ${
              mobileView === "workbench" ? "text-ink" : "text-ink-muted"
            }`}
          >
            실습 · 문제{" "}
            <span className="font-mono text-[11px] font-normal tabular-nums text-ink-muted">
              {totalAutoDone}/{totalAutoItems}
            </span>
            {mobileView === "workbench" && (
              <span aria-hidden="true" className="absolute inset-x-6 bottom-0 h-[2px] rounded-full bg-[var(--text-primary)]" />
            )}
          </button>
        </div>
      </div>

      {/* 데스크톱 2단 분할 / 모바일 전환 본체 */}
      <div
        ref={containerRef}
        className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:h-[calc(100vh-6.75rem-2px)] lg:flex-row lg:overflow-hidden"
      >
        {/* 좌측: 개념 본문 패널 */}
        <section
          aria-label="개념 본문"
          style={workbenchCollapsed ? undefined : { flexBasis: `${splitPct}%` }}
          className={`min-w-0 lg:block lg:h-full lg:overflow-y-auto ${
            workbenchCollapsed ? "lg:flex-1" : "lg:shrink-0 lg:border-r lg:border-[var(--border-hairline)]"
          } ${mobileView === "reading" ? "block" : "hidden"}`}
        >
          <div className={`mx-auto px-5 py-8 sm:px-8 sm:py-10 ${workbenchCollapsed ? "max-w-[46rem]" : "max-w-[42rem]"}`}>
            {readingPane}

            {/* 데스크톱에서 실습 패널이 접혀 있을 때 본문 하단에서 바로 펼치기 */}
            {workbenchCollapsed && (
              <div className="mt-10 hidden items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-4 lg:flex">
                <p className="text-sm font-medium text-ink">개념을 읽었다면 실습으로 확인해 보세요.</p>
                <button type="button" onClick={() => writeCollapsed(false)} className="btn btn-primary btn-sm shrink-0">
                  <Icon name="panelRightOpen" size={14} />
                  실습 펼치기 ({totalAutoDone}/{totalAutoItems})
                </button>
              </div>
            )}

            {/* 모바일에서 바로 실습으로 넘어가기 */}
            <div className="mt-10 lg:hidden">
              <button type="button" onClick={() => setMobileView("workbench")} className="btn btn-primary w-full">
                실습 · 문제 풀기 ({totalAutoDone}/{totalAutoItems})
              </button>
            </div>

            {/* 하단 이전/다음 레슨 이동 */}
            <nav aria-label="레슨 이동" className="mt-12 grid grid-cols-2 gap-6 border-t border-[var(--border-hairline)] pt-7">
              {prevHref ? (
                <Link href={prevHref} className="group min-w-0">
                  <span className="text-[11px] font-medium text-ink-muted">이전</span>
                  <span className="mt-1 block truncate text-sm font-semibold text-ink-secondary transition group-hover:text-ink">{prevTitle}</span>
                </Link>
              ) : (
                <Link href={fieldHref} className="group min-w-0">
                  <span className="text-[11px] font-medium text-ink-muted">목록</span>
                  <span className="mt-1 block truncate text-sm font-semibold text-ink-secondary transition group-hover:text-ink">{fieldTitle}</span>
                </Link>
              )}
              {nextHref ? (
                <Link href={nextHref} className="group min-w-0 text-right">
                  <span className="text-[11px] font-medium text-ink-muted">다음</span>
                  <span className="mt-1 block truncate text-sm font-semibold text-ink-secondary transition group-hover:text-ink">{nextTitle}</span>
                </Link>
              ) : projectHref ? (
                <Link href={projectHref} className="group min-w-0 text-right">
                  <span className="text-[11px] font-medium text-[var(--accent)]">프로젝트</span>
                  <span className="mt-1 block truncate text-sm font-semibold text-ink transition group-hover:underline">{projectTitle} →</span>
                </Link>
              ) : (
                <Link href={fieldHref} className="group min-w-0 text-right">
                  <span className="text-[11px] font-medium text-ink-muted">완료</span>
                  <span className="mt-1 block truncate text-sm font-semibold text-ink-secondary transition group-hover:text-ink">{fieldTitle}로 돌아가기</span>
                </Link>
              )}
            </nav>

            {readingFooterExtra && (
              <div className="mt-8 flex items-center justify-end border-t border-[var(--border-hairline)] pt-4">
                {readingFooterExtra}
              </div>
            )}
          </div>
        </section>

        {/* 데스크톱 드래그 분할 핸들 */}
        {!workbenchCollapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="본문과 실습 영역 너비 조절"
            tabIndex={0}
            onMouseDown={startDrag}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") setSplitPct((p) => Math.max(32, p - 4));
              if (e.key === "ArrowRight") setSplitPct((p) => Math.min(68, p + 4));
            }}
            className="hidden w-1 shrink-0 cursor-col-resize bg-transparent transition hover:bg-[color-mix(in_srgb,var(--accent)_30%,transparent)] focus:bg-[var(--accent)] lg:block"
          />
        )}

        {/* 우측: 고정 인터랙티브 워크벤치 패널(접힘 시 DOM 유지로 코드·출력 보존) */}
        <section
          id="lesson-workbench-pane"
          aria-label="실습 및 자동 채점 워크벤치"
          className={`min-w-0 flex-1 flex-col bg-[var(--surface-page)] lg:h-full lg:overflow-hidden ${
            workbenchCollapsed ? "lg:hidden" : "lg:flex"
          } ${mobileView === "workbench" ? "flex" : "hidden"}`}
        >
          {/* 정갈한 밑줄 탭 바 — 중복 접기 버튼·이중 알약 박스 제거 */}
          <div className="flex h-11 shrink-0 items-center border-b border-[var(--border-hairline)] bg-[var(--surface-page)] px-5 sm:px-7">
            <div className="flex h-full items-center gap-5 overflow-x-auto" role="tablist" aria-label="워크벤치 활동">
              {tabs.map((t) => {
                const active = tab === t.id;
                const tabComplete = typeof t.total === "number" && t.total > 0 && t.done === t.total;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.id)}
                    className={`relative inline-flex h-full shrink-0 items-center gap-1.5 text-[13px] transition ${
                      active ? "font-semibold text-ink" : "font-medium text-ink-muted hover:text-ink"
                    }`}
                  >
                    <span>{t.label}</span>
                    {typeof t.total === "number" && t.total > 0 && (
                      tabComplete ? (
                        <Icon name="check" size={12} strokeWidth={2.4} className="text-[var(--status-good)]" />
                      ) : (
                        <span className="font-mono text-[11px] font-normal tabular-nums text-ink-muted">
                          {t.done ?? 0}/{t.total}
                        </span>
                      )
                    )}
                    {active && (
                      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--text-primary)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 워크벤치 본체(각 탭을 DOM에 유지해 편집 코드와 출력을 보존) */}
          <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7 sm:py-7">
            <div className="mx-auto max-w-2xl">
              {exercisesPane && (
                <div className={tab === "exercises" ? "block" : "hidden"}>
                  {exercisesPane}
                </div>
              )}
              {predictsPane && (
                <div className={tab === "predicts" ? "block" : "hidden"}>
                  {predictsPane}
                </div>
              )}
              <div className={tab === "checks" ? "block" : "hidden"}>
                {checksPane}
              </div>
              <div className={tab === "scratchpad" ? "block" : "hidden"}>
                <LessonScratchpad lessonId={lessonId} />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function LessonScratchpad({ lessonId }: { lessonId: string }) {
  const uid = useUserScope();
  const key = `${uid}::scratchpad:${lessonId}`;
  const [code, setCode] = useState(SCRATCHPAD_DEFAULT);
  const codeRef = useRef(SCRATCHPAD_DEFAULT);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<RunStatus | null>(null);
  const [outputs, setOutputs] = useState<{ stream: "stdout" | "stderr" | "image"; text: string }[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadCellCode(key).then((saved) => {
      if (!cancelled && saved !== undefined) {
        codeRef.current = saved;
        setCode(saved);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const onChange = useCallback(
    (next: string) => {
      codeRef.current = next;
      setCode(next);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => void saveCellCode(key, next), 400);
    },
    [key]
  );

  const run = useCallback(async () => {
    setRunning(true);
    setOutputs([]);
    setStatus("loading-runtime");
    const res = await runPython(
      codeRef.current,
      {
        onStatus: setStatus,
        onStream: (stream, text) =>
          setOutputs((prev) => {
            const last = prev[prev.length - 1];
            if (last && last.stream === stream) return [...prev.slice(0, -1), { stream, text: `${last.text}\n${text}` }];
            return [...prev, { stream, text }];
          }),
      },
      { ns: `scratch:${lessonId}`, timeoutMs: 30_000 }
    );
    setStatus(null);
    setRunning(false);
    const imgs = (res.images ?? []).map((text) => ({ stream: "image" as const, text }));
    if (!res.ok) {
      setOutputs((prev) => [...prev, ...imgs, { stream: "stderr", text: res.error ?? "오류가 발생했습니다." }]);
    } else {
      if (imgs.length > 0) setOutputs((prev) => [...prev, ...imgs]);
      if (res.result !== undefined) setOutputs((prev) => [...prev, { stream: "stdout", text: res.result! }]);
    }
  }, [lessonId]);

  const reset = async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    await resetCellCode(key);
    codeRef.current = SCRATCHPAD_DEFAULT;
    setCode(SCRATCHPAD_DEFAULT);
    setOutputs([]);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-2">
        <span className="font-mono text-[11px] text-ink-muted">Python 3 · Shift+Enter 실행</span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => void reset()} className="btn btn-ghost btn-sm min-h-7 px-2.5 text-xs">
            초기화
          </button>
          {running ? (
            <button
              type="button"
              onClick={() => {
                forceStop();
                setRunning(false);
                setStatus(null);
              }}
              className="btn btn-danger btn-sm min-h-7 px-3 text-xs"
            >
              중단
            </button>
          ) : (
            <button type="button" onClick={() => void run()} className="btn btn-primary btn-sm min-h-7 px-3 text-xs">
              <Icon name="play" size={11} />
              실행
            </button>
          )}
        </div>
      </div>
      <PythonEditor value={code} onChange={onChange} onRun={() => void run()} readOnly={running} minHeight={260} maxHeight={520} ariaLabel="자유 실행 편집기" />
      {(status || outputs.length > 0) && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3 font-mono text-xs leading-relaxed">
          {status && <p className="text-ink-muted">{STATUS_TEXT[status]}</p>}
          {outputs.map((o, i) =>
            o.stream === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={`data:image/png;base64,${o.text}`} alt={`실행 그래프 ${i + 1}`} className="my-2 max-w-full rounded-lg bg-white" />
            ) : (
              <pre key={i} className={`whitespace-pre-wrap break-words ${o.stream === "stderr" ? "text-[var(--status-critical)]" : "text-ink-body"}`}>
                {o.text}
              </pre>
            )
          )}
        </div>
      )}
    </div>
  );
}
