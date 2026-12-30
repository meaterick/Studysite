"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "@/components/Link";
import CodeCell from "@/components/CodeCell";
import PageCell from "@/components/PageCell";
import type { CodeLang } from "@/content/types";
import { CODE_RUNTIMES } from "@/lib/codeRuntime";
import { useProgressStatuses } from "@/components/progress/ProgressStore";
import Icon from "@/components/Icon";
import Modal from "@/components/Modal";
import { useDismiss } from "@/components/useDismiss";
import { openSearch } from "@/lib/searchDialog";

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

/** 자유 실행 칸의 첫 코드. CSS는 HTML 칸의 <style>에 적으므로 따로 두지 않는다. */
export type ScratchLang = Exclude<CodeLang, "css">;
const SCRATCHPAD: Record<ScratchLang, { key: string; code: string }> = {
  python: { key: "scratchpad", code: "# 본문의 코드나 수식을 자유롭게 실행해 보세요.\n" },
  javascript: { key: "scratchpad-js", code: `// 본문의 코드를 자유롭게 실행해 보세요.
console.log(1 + 2);
` },
  html: { key: "scratchpad-html", code: `<!-- 본문의 코드를 자유롭게 고쳐 보세요. -->
<style>
  h1 { color: teal; }
</style>

<h1>안녕하세요</h1>
` },
  c: {
    key: "scratchpad-c",
    code: `// 본문의 코드를 자유롭게 실행해 보세요.
#include <stdint.h>
#include <stdio.h>

int main(void) {
    printf("%d\\n", 1 + 2);
    return 0;
}
`,
  },
};

/** 본문과 실습을 한 번에 하나씩 보이는 폭(lg 미만) */
const isNarrow = () => window.matchMedia("(width < 64rem)").matches;

/**
 * 레슨 화면. 넓은 화면은 2단(왼쪽 개념 본문, 오른쪽 고정 워크벤치)이고 본문은 페이지와 함께, 워크벤치는 안에서 따로 넘어간다.
 * 좁은 화면은 화면 아래의 전환 줄로 본문과 실습을 오가고, 둘 다 페이지와 함께 넘어간다. 사이트 머리글과 아래 메뉴는 숨기고(globals.css)
 * 레슨 제목을 누르면 열리는 판에서 다른 레슨, 커리큘럼, 검색으로 간다.
 * 전환하거나 접을 때 DOM을 언마운트하지 않고 hidden으로 가려 편집 중인 코드와 출력을 그대로 보존한다.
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
  scratchLangs,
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
  /** 자유 실행에서 고를 수 있는 언어(첫 항목이 기본값) */
  scratchLangs: ScratchLang[];
  topRightActions?: ReactNode;
}) {
  const [splitPct, setSplitPct] = useState(48);
  const [mobileView, setMobileView] = useState<"reading" | "workbench">("reading");
  const [tab, setTab] = useState<WorkbenchTabId>(defaultTab);
  // 레슨 목록: 넓은 화면은 제목 아래로 펼치고(drop), 좁은 화면은 아래에서 올라오는 판(sheet)으로 연다.
  const [menu, setMenu] = useState<"drop" | "sheet" | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const menuRef = useRef<HTMLDivElement>(null);
  useDismiss(menuRef, menu === "drop", closeMenu);
  const workbenchCollapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
  const draggingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const benchRef = useRef<HTMLDivElement>(null);
  const tops = useRef<Partial<Record<WorkbenchTabId | "reading", number>>>({});
  const restore = useRef<number | null>(null);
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

  // 본문과 탭마다 읽던 위치가 다르다. 떠날 때 적어 두었다가 돌아오면 그 자리에서 이어 본다(넓은 화면은 워크벤치 안쪽, 좁은 화면은 페이지의 위치).
  const leave = () => {
    const narrow = isNarrow();
    tops.current[narrow && mobileView === "reading" ? "reading" : tab] = narrow ? window.scrollY : (benchRef.current?.scrollTop ?? 0);
  };
  const openTab = (next: WorkbenchTabId) => {
    if (next === tab) return;
    leave();
    restore.current = tops.current[next] ?? 0;
    setTab(next);
  };
  const openView = (next: "reading" | "workbench") => {
    if (next === mobileView) {
      window.scrollTo({ top: 0 });
      return;
    }
    leave();
    restore.current = tops.current[next === "reading" ? "reading" : tab] ?? 0;
    setMobileView(next);
  };
  useLayoutEffect(() => {
    const top = restore.current;
    if (top === null) return;
    restore.current = null;
    if (isNarrow()) window.scrollTo({ top, behavior: "instant" });
    else if (benchRef.current) benchRef.current.scrollTop = top;
  }, [tab, mobileView]);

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

  const lessonLinks = (roomy: boolean) => {
    const row = roomy ? "min-h-12 gap-3 px-3 py-2.5 text-[15px]" : "gap-2 px-2.5 py-2 text-xs";
    return (
      <>
        {lessons.map((item, idx) => {
          const done = item.active ? totalAutoDone : item.done;
          const total = item.active ? totalAutoItems : item.total;
          const itemComplete = total > 0 && done === total;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                onClick={closeMenu}
                aria-current={item.active ? "page" : undefined}
                className={`flex items-center justify-between rounded-xl transition ${row} ${
                  item.active
                    ? "bg-[var(--surface-card-2)] font-semibold text-ink"
                    : "text-ink-secondary hover:bg-[var(--surface-card-2)]/70 hover:text-ink"
                }`}
              >
                <span className={`flex min-w-0 items-center ${roomy ? "gap-3" : "gap-2"}`}>
                  <span className={`w-4 shrink-0 text-center font-mono ${roomy ? "text-xs" : "text-2xs"} ${itemComplete ? "text-[var(--status-good)]" : "text-ink-muted"}`}>
                    {itemComplete ? <Icon name="check" size={roomy ? 14 : 11} strokeWidth={2.3} className="inline" /> : idx + 1}
                  </span>
                  <span className={roomy ? "" : "truncate"}>{item.title}</span>
                </span>
                {total > 0 && (
                  <span className={`shrink-0 font-mono tabular-nums ${roomy ? "text-xs" : "text-2xs"} ${itemComplete ? "text-[var(--status-good)]" : "text-ink-muted"}`}>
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
              onClick={closeMenu}
              className={`flex items-center justify-between rounded-xl font-medium text-ink-secondary transition hover:bg-[var(--surface-card-2)] hover:text-ink ${row}`}
            >
              <span className={roomy ? "" : "truncate"}>프로젝트 · {projectTitle}</span>
              <Icon name="arrowRight" size={13} className="shrink-0" />
            </Link>
          </li>
        )}
      </>
    );
  };

  return (
    <div className="split-lesson-shell flex flex-col">
      {/* 위쪽 줄: 현재 위치, 진행률, 실습 접기, 이전/다음 */}
      <div className="lesson-bar sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-page)]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:top-16">
        <div className="relative mx-auto flex h-12 max-w-[1600px] items-center justify-between gap-1 px-1.5 sm:px-4 lg:h-11 lg:gap-2 lg:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-0.5 lg:flex-initial lg:gap-1.5 lg:text-[13px]">
            <Link href={fieldHref} aria-label={`${fieldTitle} 커리큘럼으로`} className="icon-btn shrink-0 lg:hidden">
              <Icon name="arrowLeft" size={20} />
            </Link>
            <Link
              href={fieldHref}
              className="hidden shrink-0 items-center gap-1.5 font-medium text-ink-muted transition hover:text-ink lg:inline-flex"
            >
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: fieldColor }} />
              {fieldTitle}
            </Link>
            <span aria-hidden="true" className="hidden text-ink-muted/40 lg:inline">/</span>
            <div ref={menuRef} className="relative min-w-0">
              <button
                type="button"
                onClick={() => setMenu((m) => (m ? null : isNarrow() ? "sheet" : "drop"))}
                aria-expanded={menu !== null}
                className="flex min-h-11 max-w-full items-center gap-2 rounded-lg px-1 text-left text-[15px] font-semibold text-ink transition hover:bg-[var(--surface-card-2)] lg:min-h-0 lg:max-w-[24rem] lg:gap-1.5 lg:px-2 lg:py-1 lg:text-[13px] lg:font-medium"
              >
                <span className="shrink-0 font-mono text-2xs font-normal text-ink-muted lg:font-medium">{orderLabel}</span>
                <span className="truncate">{lessonTitle}</span>
                <Icon name="chevronDown" size={13} className={`shrink-0 text-ink-muted transition ${menu ? "rotate-180" : ""}`} />
              </button>
              {menu === "drop" && (
                <div className="absolute left-0 top-full z-50 mt-2 w-[22rem] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5 shadow-[var(--shadow-raised)]">
                  <div className="flex items-center justify-between gap-2 px-2.5 pb-2 pt-0.5 text-xs">
                    <span className="truncate font-semibold text-ink">{moduleTitle}</span>
                    <span className="shrink-0 font-mono text-2xs text-ink-muted">{moduleCode}</span>
                  </div>
                  <ol className="max-h-[60vh] space-y-0.5 overflow-y-auto border-t border-[var(--border-hairline)] pt-1.5">{lessonLinks(false)}</ol>
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {totalAutoItems > 0 && (
              <span
                className={`hidden items-center gap-1 font-mono text-2xs tabular-nums md:inline-flex ${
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

            <div className="hidden items-center gap-0.5 lg:flex">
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
      </div>

      <Modal open={menu === "sheet"} onClose={closeMenu} label="레슨 목록">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-hairline)] py-2 pl-5 pr-2">
          <p className="min-w-0 truncate text-[15px] font-semibold text-ink">{moduleTitle}</p>
          <button type="button" onClick={closeMenu} aria-label="닫기" className="icon-btn shrink-0">
            <Icon name="close" size={18} />
          </button>
        </div>
        <ol className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain p-2">{lessonLinks(true)}</ol>
        {/* 레슨에서는 사이트 메뉴를 숨기므로 다른 화면으로 가는 길을 여기에 둔다. */}
        <div className="grid shrink-0 grid-cols-3 gap-2 border-t border-[var(--border-hairline)] p-3">
          <Link href={fieldHref} onClick={closeMenu} className="btn btn-secondary px-2">
            커리큘럼
          </Link>
          <button
            type="button"
            onClick={() => {
              closeMenu();
              openSearch();
            }}
            className="btn btn-secondary px-2"
          >
            검색
          </button>
          <Link href="/" onClick={closeMenu} className="btn btn-secondary px-2">
            홈
          </Link>
        </div>
      </Modal>

      {/* 넓은 화면은 2단, 좁은 화면은 한 번에 하나 */}
      <div
        ref={containerRef}
        className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:flex-row"
      >
        {/* 좌측: 개념 본문 패널 */}
        <section
          aria-label="개념 본문"
          style={workbenchCollapsed ? undefined : { flexBasis: `${splitPct}%` }}
          className={`min-w-0 lg:block ${
            workbenchCollapsed ? "lg:flex-1" : "lg:shrink-0 lg:border-r lg:border-[var(--border-hairline)]"
          } ${mobileView === "reading" ? "block" : "hidden"}`}
        >
          <div className={`page-x-5 mx-auto px-5 pb-8 pt-6 sm:px-8 sm:py-10 ${workbenchCollapsed ? "max-w-[46rem]" : "max-w-[42rem]"}`}>
            {readingPane}

            {/* 넓은 화면에서 실습 패널이 접혀 있을 때 본문 끝에서 바로 펼치기 */}
            {workbenchCollapsed && (
              <div className="mt-10 hidden items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-4 lg:flex">
                <p className="text-sm font-medium text-ink">개념을 읽었다면 실습으로 확인해 보세요.</p>
                <button type="button" onClick={() => writeCollapsed(false)} className="btn btn-primary btn-sm shrink-0">
                  <Icon name="panelRightOpen" size={14} />
                  실습 펼치기 ({totalAutoDone}/{totalAutoItems})
                </button>
              </div>
            )}

            {/* 좁은 화면에서 다 읽고 바로 실습으로 넘어가기 */}
            <div className="mt-10 flex flex-col gap-2.5 lg:hidden">
              {/* 모두 풀었으면 다음에 할 일은 다음 레슨이다. */}
              {lessonAllDone && nextHref && (
                <Link href={nextHref} className="btn btn-primary btn-lg w-full">
                  다음 레슨으로
                  <Icon name="arrowRight" size={16} />
                </Link>
              )}
              <button type="button" onClick={() => openView("workbench")} className={`btn btn-lg w-full ${lessonAllDone && nextHref ? "btn-secondary" : "btn-primary"}`}>
                {lessonAllDone ? "푼 문제 다시 보기" : `실습 · 문제 풀기 (${totalAutoDone}/${totalAutoItems})`}
              </button>
            </div>

            {/* 하단 이전/다음 레슨 이동 */}
            <nav aria-label="레슨 이동" className="mt-10 grid grid-cols-2 gap-x-6 border-t border-[var(--border-hairline)] pt-4 lg:mt-12 lg:pt-7">
              {prevHref ? (
                <Link href={prevHref} className="group min-w-0 py-2 lg:py-0">
                  <span className="text-2xs font-medium text-ink-muted">이전</span>
                  <span className="mt-1 line-clamp-2 text-sm font-semibold text-ink-secondary transition group-hover:text-ink lg:block lg:truncate">{prevTitle}</span>
                </Link>
              ) : (
                <Link href={fieldHref} className="group min-w-0 py-2 lg:py-0">
                  <span className="text-2xs font-medium text-ink-muted">목록</span>
                  <span className="mt-1 line-clamp-2 text-sm font-semibold text-ink-secondary transition group-hover:text-ink lg:block lg:truncate">{fieldTitle}</span>
                </Link>
              )}
              {nextHref ? (
                <Link href={nextHref} className="group min-w-0 py-2 text-right lg:py-0">
                  <span className="text-2xs font-medium text-ink-muted">다음</span>
                  <span className="mt-1 line-clamp-2 text-sm font-semibold text-ink-secondary transition group-hover:text-ink lg:block lg:truncate">{nextTitle}</span>
                </Link>
              ) : projectHref ? (
                <Link href={projectHref} className="group min-w-0 py-2 text-right lg:py-0">
                  <span className="text-2xs font-medium text-[var(--accent)]">프로젝트</span>
                  <span className="mt-1 line-clamp-2 text-sm font-semibold text-ink transition group-hover:underline lg:block lg:truncate">{projectTitle} →</span>
                </Link>
              ) : (
                <Link href={fieldHref} className="group min-w-0 py-2 text-right lg:py-0">
                  <span className="text-2xs font-medium text-ink-muted">완료</span>
                  <span className="mt-1 line-clamp-2 text-sm font-semibold text-ink-secondary transition group-hover:text-ink lg:block lg:truncate">{fieldTitle}로 돌아가기</span>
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
          className={`min-w-0 flex-1 flex-col bg-[var(--surface-page)] lg:sticky lg:top-[calc(6.75rem+2px)] lg:h-[calc(100dvh-6.75rem-2px)] lg:self-start ${
            workbenchCollapsed ? "lg:hidden" : "lg:flex"
          } ${mobileView === "workbench" ? "flex" : "hidden"}`}
        >
          <div className="bench-tabs sticky top-[calc(3rem+1px+env(safe-area-inset-top))] z-20 flex h-12 shrink-0 items-center border-b border-[var(--border-hairline)] bg-[var(--surface-page)] lg:static lg:h-11 lg:px-7">
            <div className="flex h-full w-full items-center gap-1 overflow-x-auto px-3 [scrollbar-width:none] sm:px-5 lg:w-auto lg:gap-5 lg:px-0 lg:[scrollbar-width:thin]" role="tablist" aria-label="워크벤치 활동">
              {tabs.map((t) => {
                const active = tab === t.id;
                const tabComplete = typeof t.total === "number" && t.total > 0 && t.done === t.total;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => openTab(t.id)}
                    className={`relative inline-flex h-full shrink-0 items-center gap-1.5 px-2 text-sm leading-normal transition lg:px-0 lg:text-[13px] ${
                      active ? "font-semibold text-ink" : "font-medium text-ink-muted hover:text-ink"
                    }`}
                  >
                    <span>{t.label}</span>
                    {typeof t.total === "number" && t.total > 0 && (
                      tabComplete ? (
                        <Icon name="check" size={12} strokeWidth={2.4} className="text-[var(--status-good)]" />
                      ) : (
                        <span className="font-mono text-2xs font-normal tabular-nums text-ink-muted">
                          {t.done ?? 0}/{t.total}
                        </span>
                      )
                    )}
                    {active && (
                      <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[var(--text-primary)] lg:inset-x-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 워크벤치 본체(각 탭을 DOM에 유지해 편집 코드와 출력을 보존) */}
          <div ref={benchRef} className="page-x-4 flex-1 px-4 py-5 sm:px-7 sm:py-7 lg:min-h-0 lg:overflow-y-auto">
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
                <LessonScratchpad lessonId={lessonId} langs={scratchLangs} />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 좁은 화면의 전환 줄: 엄지가 닿는 화면 아래에 둔다. 같은 쪽을 다시 누르면 맨 위로 간다. */}
      <div className="lesson-switch dock print:hidden" role="tablist" aria-label="레슨 보기 전환">
        <button type="button" role="tab" aria-selected={mobileView === "reading"} onClick={() => openView("reading")}>
          <Icon name="book" size={18} />
          개념
        </button>
        <button type="button" role="tab" aria-selected={mobileView === "workbench"} onClick={() => openView("workbench")}>
          <Icon name="pencil" size={18} />
          실습·문제
          {totalAutoItems > 0 && (
            <span className="font-mono text-xs font-normal tabular-nums opacity-80">
              {totalAutoDone}/{totalAutoItems}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

/** 레슨마다 따로 저장되는 자유 실행 칸. 여러 언어를 쓰는 레슨에서는 언어를 고를 수 있다. */
function LessonScratchpad({ lessonId, langs }: { lessonId: string; langs: ScratchLang[] }) {
  const [lang, setLang] = useState(langs[0]);
  return (
    <>
      {langs.length > 1 && (
        <div role="radiogroup" aria-label="자유 실행 언어" className="mb-3 flex gap-1.5">
          {langs.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={l === lang} onClick={() => setLang(l)} className={`btn btn-sm ${l === lang ? "btn-primary" : "btn-secondary"}`}>
              {CODE_RUNTIMES[l].label}
            </button>
          ))}
        </div>
      )}
      {lang === "html" ? (
        <PageCell key={lang} cellId={`${SCRATCHPAD[lang].key}:${lessonId}`} starterCode={SCRATCHPAD[lang].code} editing minHeight={220} />
      ) : (
        <CodeCell
          key={lang}
          cellId={`${SCRATCHPAD[lang].key}:${lessonId}`}
          starterCode={SCRATCHPAD[lang].code}
          lang={lang}
          ns={`scratch:${lessonId}`}
          minHeight={260}
          maxHeight={520}
        />
      )}
    </>
  );
}
