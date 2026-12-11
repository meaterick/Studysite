"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import PythonEditor from "@/components/editor/PythonEditor";
import { forceStop, runPython, type RunStatus } from "@/lib/pyRunner";
import { loadCellCode, resetCellCode, saveCellCode } from "@/lib/codeStore";
import { useUserScope } from "@/components/UserScope";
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

const SCRATCHPAD_DEFAULT = "# 자유롭게 Python 코드를 실행하며 본문의 개념과 수식을 실험해 보십시오.\n";

const STATUS_TEXT: Record<RunStatus, string> = {
  "loading-runtime": "Python 실행 환경을 준비하고 있습니다…",
  "loading-packages": "패키지를 불러오고 있습니다…",
  running: "실행 중…",
};

/**
 * 데스크톱 2단 분할(좌측 개념 본문 / 우측 고정 워크벤치) + 모바일 상하 전환 통합 레슨 컨테이너.
 * 모바일 탭 전환 시 DOM을 언마운트하지 않고 hidden 토글해 편집 중인 코드·출력을 그대로 보존한다.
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
  exercisesPane,
  exercisesCount,
  predictsPane,
  predictsCount,
  checksPane,
  checksCount,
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
  exercisesPane?: ReactNode;
  exercisesCount: number;
  predictsPane?: ReactNode;
  predictsCount: number;
  checksPane: ReactNode;
  checksCount: number;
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

  const tabs: { id: WorkbenchTabId; label: string; count?: number }[] = [
    ...(exercisesCount > 0 ? [{ id: "exercises" as const, label: "코딩 실습", count: exercisesCount }] : []),
    ...(predictsCount > 0 ? [{ id: "predicts" as const, label: "출력 예측", count: predictsCount }] : []),
    { id: "checks", label: "확인 문제", count: checksCount },
    { id: "scratchpad", label: "자유 실행" },
  ];

  const totalAutoItems = exercisesCount + predictsCount + checksCount;

  return (
    <div className="flex flex-col">
      {/* 상단 슬림 학습 바 */}
      <div className="sticky top-16 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-page)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-12 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 text-xs sm:text-[13px]">
            <Link href={fieldHref} className="inline-flex shrink-0 items-center gap-1.5 font-medium text-ink-secondary transition hover:text-ink">
              <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: fieldColor }} />
              <span className="hidden sm:inline">{fieldTitle}</span>
              <span className="sm:hidden">{moduleCode}</span>
            </Link>
            <Icon name="chevronRight" size={12} className="shrink-0 text-ink-muted" />
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                className="flex max-w-[14rem] items-center gap-1.5 rounded-lg px-2 py-1 text-left font-medium text-ink transition hover:bg-[var(--surface-card-2)] sm:max-w-[24rem]"
              >
                <span className="truncate">
                  {moduleCode} · {lessonTitle}
                </span>
                <Icon name="chevronDown" size={14} className={`shrink-0 text-ink-muted transition ${menuOpen ? "rotate-180" : ""}`} />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute left-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 shadow-[var(--shadow-raised)]">
                    <p className="px-2 pb-2 text-xs font-semibold text-ink-muted">
                      {moduleCode} · {moduleTitle}
                    </p>
                    <ol className="max-h-[60vh] space-y-0.5 overflow-y-auto">
                      {lessons.map((item, idx) => (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                            aria-current={item.active ? "page" : undefined}
                            className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
                              item.active
                                ? "bg-[var(--surface-card-2)] font-semibold text-ink"
                                : "text-ink-secondary hover:bg-[var(--surface-card-2)] hover:text-ink"
                            }`}
                          >
                            <span className="min-w-0 truncate">
                              <span className="mr-1.5 font-mono text-[11px] text-ink-muted">{idx + 1}.</span>
                              {item.title}
                            </span>
                            <span className={`shrink-0 tabular-nums text-[11px] ${item.total > 0 && item.done === item.total ? "text-[var(--status-good)]" : "text-ink-muted"}`}>
                              {item.done}/{item.total}
                            </span>
                          </Link>
                        </li>
                      ))}
                      {projectHref && (
                        <li className="mt-1 border-t border-[var(--border-hairline)] pt-1">
                          <Link
                            href={projectHref}
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--accent)] hover:bg-[var(--surface-card-2)]"
                          >
                            <span className="truncate">미니 프로젝트 · {projectTitle}</span>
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
            {/* 데스크톱 실습 워크벤치 접기/펼치기 버튼 */}
            <button
              type="button"
              onClick={toggleWorkbench}
              aria-expanded={!workbenchCollapsed}
              aria-controls="lesson-workbench-pane"
              title={workbenchCollapsed ? "실습 패널 펼치기 (Ctrl+\\)" : "실습 패널 접기 (Ctrl+\\)"}
              className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition lg:inline-flex ${
                workbenchCollapsed
                  ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-ink hover:bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-ink-secondary hover:border-[var(--border-strong)] hover:text-ink"
              }`}
            >
              <Icon name={workbenchCollapsed ? "panelRightOpen" : "panelRightClose"} size={14} />
              <span>{workbenchCollapsed ? `실습 펼치기 (${totalAutoItems})` : "실습 접기"}</span>
            </button>
            {topRightActions}
            <div className="hidden items-center gap-1 sm:flex">
              {prevHref && (
                <Link
                  href={prevHref}
                  title={`이전: ${prevTitle}`}
                  aria-label={`이전 레슨: ${prevTitle}`}
                  className="rounded-lg border border-[var(--border-hairline)] p-1.5 text-ink-secondary transition hover:border-[var(--border-strong)] hover:text-ink"
                >
                  <Icon name="arrowLeft" size={14} />
                </Link>
              )}
              {nextHref && (
                <Link
                  href={nextHref}
                  title={`다음: ${nextTitle}`}
                  aria-label={`다음 레슨: ${nextTitle}`}
                  className="rounded-lg border border-[var(--border-hairline)] p-1.5 text-ink-secondary transition hover:border-[var(--border-strong)] hover:text-ink"
                >
                  <Icon name="arrowRight" size={14} />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* 모바일 전용 개념 / 실습·문제 전환 바 */}
        <div className="grid grid-cols-2 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] p-1.5 lg:hidden" role="tablist" aria-label="레슨 보기 전환">
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "reading"}
            onClick={() => setMobileView("reading")}
            className={`rounded-xl py-1.5 text-xs font-semibold transition ${
              mobileView === "reading" ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]" : "text-ink-secondary"
            }`}
          >
            개념 본문
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "workbench"}
            onClick={() => setMobileView("workbench")}
            className={`rounded-xl py-1.5 text-xs font-semibold transition ${
              mobileView === "workbench" ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]" : "text-ink-secondary"
            }`}
          >
            실습 · 문제 ({totalAutoItems})
          </button>
        </div>
      </div>

      {/* 데스크톱 2단 분할 / 모바일 전환 본체 */}
      <div
        ref={containerRef}
        className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:h-[calc(100vh-7rem)] lg:flex-row lg:overflow-hidden"
      >
        {/* 좌측: 개념 본문 패널 */}
        <section
          aria-label="개념 본문"
          style={workbenchCollapsed ? undefined : { flexBasis: `${splitPct}%` }}
          className={`min-w-0 lg:block lg:h-full lg:overflow-y-auto ${
            workbenchCollapsed ? "lg:flex-1" : "lg:shrink-0 lg:border-r lg:border-[var(--border-hairline)]"
          } ${mobileView === "reading" ? "block" : "hidden"}`}
        >
          <div className={`mx-auto px-4 py-8 sm:px-7 sm:py-10 ${workbenchCollapsed ? "max-w-[50rem]" : "max-w-[44rem]"}`}>
            {readingPane}

            {/* 데스크톱에서 실습 패널이 접혀 있을 때 본문 하단에서 바로 펼치기 */}
            {workbenchCollapsed && (
              <div className="mt-10 hidden items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-4 lg:flex">
                <div>
                  <p className="text-sm font-semibold text-ink">개념을 다 읽으셨나요?</p>
                  <p className="mt-0.5 text-xs text-ink-muted">접어 둔 실습·문제 패널을 펼쳐 바로 확인하고 도트 캐릭터 경험치를 쌓아 보세요.</p>
                </div>
                <button type="button" onClick={() => writeCollapsed(false)} className="btn btn-primary btn-sm shrink-0">
                  <Icon name="panelRightOpen" size={14} />
                  실습 · 문제 펼치기 ({totalAutoItems})
                </button>
              </div>
            )}

            {/* 모바일에서 바로 실습으로 넘어가기 버튼 */}
            <div className="mt-10 lg:hidden">
              <button type="button" onClick={() => setMobileView("workbench")} className="btn btn-primary w-full">
                실습 · 문제 풀기 ({totalAutoItems}개)
              </button>
            </div>

            {/* 하단 이전/다음 레슨 이동 */}
            <nav aria-label="레슨 이동" className="mt-12 grid grid-cols-2 gap-6 border-t border-[var(--border-hairline)] pt-7">
              {prevHref ? (
                <Link href={prevHref} className="group min-w-0">
                  <span className="kicker block">이전 레슨</span>
                  <span className="mt-1.5 block truncate text-sm font-semibold text-ink-secondary transition group-hover:text-ink">{prevTitle}</span>
                </Link>
              ) : (
                <Link href={fieldHref} className="group min-w-0">
                  <span className="kicker block">분야 목록</span>
                  <span className="mt-1.5 block truncate text-sm font-semibold text-ink-secondary transition group-hover:text-ink">{fieldTitle}</span>
                </Link>
              )}
              {nextHref ? (
                <Link href={nextHref} className="group min-w-0 text-right">
                  <span className="kicker block">다음 레슨</span>
                  <span className="mt-1.5 block truncate text-sm font-semibold text-ink-secondary transition group-hover:text-ink">{nextTitle}</span>
                </Link>
              ) : projectHref ? (
                <Link href={projectHref} className="group min-w-0 text-right">
                  <span className="kicker block text-[var(--accent)]">모듈 프로젝트</span>
                  <span className="mt-1.5 block truncate text-sm font-semibold text-ink transition group-hover:underline">{projectTitle} →</span>
                </Link>
              ) : (
                <Link href={fieldHref} className="group min-w-0 text-right">
                  <span className="kicker block">모듈 완료</span>
                  <span className="mt-1.5 block truncate text-sm font-semibold text-ink-secondary transition group-hover:text-ink">{fieldTitle}로 돌아가기</span>
                </Link>
              )}
            </nav>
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
            className="hidden w-1.5 shrink-0 cursor-col-resize bg-transparent transition hover:bg-[color-mix(in_srgb,var(--accent)_30%,transparent)] focus:bg-[var(--accent)] lg:block"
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
          {/* 워크벤치 탭 바 */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="워크벤치 활동">
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]"
                        : "border border-[var(--border-hairline)] bg-[var(--surface-page)] text-ink-secondary hover:border-[var(--border-strong)] hover:text-ink"
                    }`}
                  >
                    {t.label}
                    {typeof t.count === "number" && (
                      <span className={`tabular-nums text-[11px] ${active ? "opacity-80" : "text-ink-muted"}`}>{t.count}</span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => writeCollapsed(true)}
              title="실습 패널 접기 (Ctrl+\\)"
              aria-label="실습 패널 접기"
              className="hidden shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink lg:inline-flex"
            >
              <Icon name="panelRightClose" size={14} />
              <span>접기</span>
            </button>
          </div>

          {/* 워크벤치 본체(각 탭을 DOM에 유지해 편집 코드와 출력을 보존) */}
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
            <div className="mx-auto max-w-3xl">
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
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">자유 Python 실행 환경</h2>
        <p className="mt-1 text-xs text-ink-muted">좌측 본문의 공식이나 예제를 바로 변형해 실행해 볼 수 있습니다(Shift+Enter 실행).</p>
      </div>
      <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-2">
          <span className="font-mono text-[11px] text-ink-muted">Python 3 · Pyodide</span>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => void reset()} className="btn btn-ghost btn-sm text-xs">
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
                className="btn btn-danger btn-sm text-xs"
              >
                중단
              </button>
            ) : (
              <button type="button" onClick={() => void run()} className="btn btn-primary btn-sm text-xs">
                <Icon name="play" size={12} />
                실행
              </button>
            )}
          </div>
        </div>
        <PythonEditor value={code} onChange={onChange} onRun={() => void run()} readOnly={running} minHeight={220} maxHeight={480} ariaLabel="자유 실행 편집기" />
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
    </div>
  );
}
