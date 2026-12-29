"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  type AssignmentSpec,
  appendOutput,
  checkTasks,
  diffDraft,
  newCellId,
  NOTEBOOK_LIMITS,
  type AssignmentDraft,
  type NotebookCell,
  type NotebookOutput,
} from "@/lib/notebook";
import { saveAssignmentDraft, saveAssignmentDraftPatch, type ActionResult } from "@/lib/assignmentActions";
import { recordProjectAutoTests } from "@/lib/studyActions";
import { loadRuntimeMessages, trHere, trRun } from "@/i18n/client";
import { forceStop, onRuntimeReset, preloadPyodide, resetNamespace, runPython, writeRuntimeFiles, type RunStatus } from "@/lib/pyRunner";
import { runCAutoTests, runPageAutoTests, runPythonAutoTests, type AutoTestOutcome } from "@/lib/autoTests";
import { forceStopC } from "@/lib/cRunner";
import { composeProject, isWebLang } from "@/lib/jsJob";
import AnswerCell from "./AnswerCell";
import { ProjectPreview, useProjectPage, type ProjectFile } from "./ProjectPage";
import { ProjectProgram, useProjectProgram } from "./ProjectProgram";
import AutoTestPanel, { type AutoTestView } from "@/components/lab/AutoTestPanel";
import TierBadge from "@/components/TierBadge";
import StepMarker from "@/components/StepMarker";
import Icon from "@/components/Icon";
import Modal from "@/components/Modal";
import { useKeyboardInset } from "@/components/useKeyboardInset";
import { TIER_INFO, type Tier } from "@/content/tiers";
import type { CodeLang } from "@/content/types";
import { formatTime } from "@/lib/datetime";

// 코드 편집기는 무겁기 때문에 작업 공간이 열릴 때 별도 청크로 불러온다.
const NotebookCodeCell = dynamic(() => import("./NotebookCodeCell"), {
  ssr: false,
  loading: () => (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)] py-8 text-center text-xs text-ink-muted">
      코드 편집기를 불러오고 있습니다…
    </div>
  ),
});

export interface WorkspaceCellView {
  id: string;
  kind: "code" | "text";
  lang?: CodeLang;
  label?: string;
  prompt?: ReactNode;
  placeholder?: string;
  minChars?: number;
  template?: string;
  starter?: string;
}

export interface WorkspaceTaskView {
  id: string;
  title: string;
  optional: boolean;
  tier: Tier;
  /** 서버에서 렌더링한 과제 설명 */
  intro: ReactNode;
  cells: WorkspaceCellView[];
}

type SaveState = "saved" | "dirty" | "saving" | "error";

const STATUS_TEXT: Record<RunStatus, string> = {
  "loading-runtime": "Python 실행 환경을 준비하고 있습니다. 최초 실행 시 준비 시간이 필요합니다.",
  "loading-packages": "필요한 패키지를 불러오고 있습니다…",
  running: "실행 중…",
};

function clampOutputs(outputs: NotebookOutput[]): NotebookOutput[] {
  let budget: number = NOTEBOOK_LIMITS.outputTextChars;
  let images = 0;
  const out: NotebookOutput[] = [];
  for (const o of outputs) {
    if (o.type === "image") {
      if (images < NOTEBOOK_LIMITS.imagesPerCell && o.data.length <= NOTEBOOK_LIMITS.imageChars) {
        images++;
        out.push(o);
      }
      continue;
    }
    if (budget <= 0) continue;
    if (o.text.length > budget) {
      out.push({ ...o, text: `${o.text.slice(0, budget)}\n…(출력이 길어 앞부분만 보관합니다)` });
      budget = 0;
    } else {
      out.push(o);
      budget -= o.text.length;
    }
  }
  return out.slice(0, NOTEBOOK_LIMITS.outputsPerCell);
}

const isFile = (cell: { lang?: CodeLang }) => cell.lang === "c" || isWebLang(cell.lang);

/** 웹과 C 프로젝트의 칸들. 웹은 화면에 나오는 순서대로 이어 한 화면이 되고, C는 함께 컴파일해 한 프로그램이 된다. */
function projectFiles(tasks: WorkspaceTaskView[], draft: AssignmentDraft): ProjectFile[] {
  return tasks.flatMap((task) =>
    task.cells
      .filter(isFile)
      .map((cell) => ({ id: cell.id, lang: cell.lang, name: cell.label, code: draft.tasks[task.id]?.cells.find((c) => c.id === cell.id)?.source ?? "" }))
  );
}

export default function Workspace({
  assignmentKey,
  spec,
  tasks,
  initialDraft,
  savedAt,
  courseDocs,
  selfCheck,
  autoTests,
  stdin,
}: {
  assignmentKey: string;
  /** 과제 단계 목록을 받는다. */
  spec: AssignmentSpec;
  tasks: WorkspaceTaskView[];
  initialDraft: AssignmentDraft;
  savedAt?: string;
  courseDocs?: { path: string; content: string }[];
  selfCheck: ReactNode;
  /** 작업 공간 이름공간에서 실행하는 자동 테스트(src/content/labs) */
  autoTests?: AutoTestView[];
  /** C 프로그램의 입력 칸에 처음 적어 두는 글 */
  stdin?: string;
}) {
  const ns = `assignment:${assignmentKey}`;
  const [draft, setDraft] = useState<AssignmentDraft>(initialDraft);
  const draftRef = useRef(draft);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastSaved, setLastSaved] = useState<string | undefined>(savedAt);
  const [saveError, setSaveError] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef<Promise<boolean> | null>(null);
  const dirtySince = useRef(0);
  // 이 화면이 보낸 뒤 서버가 저장을 확인한 초안. 다음 저장부터는 이것과 비교해 바뀐 셀만 보낸다.
  // (처음 저장은 전체를 보낸다. 화면의 초안은 명세에 맞춰 고친 것이라 서버 파일과 다를 수 있기 때문이다.)
  const confirmed = useRef<{ draft: AssignmentDraft; savedAt: string } | null>(null);

  const [runningCell, setRunningCell] = useState<string | null>(null);
  const [runStatus, setRunStatus] = useState<string | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [execCounts, setExecCounts] = useState<Record<string, number>>({});
  const execSeq = useRef(0);
  const filesReady = useRef<Promise<void> | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** 좁은 화면에서 아래쪽 줄의 목차 단추로 여는 판 */
  const [tocOpen, setTocOpen] = useState(false);
  useKeyboardInset();

  const specCells = useMemo(() => {
    const map = new Map<string, WorkspaceCellView>();
    for (const t of tasks) for (const c of t.cells) map.set(c.id, c);
    return map;
  }, [tasks]);
  const checks = useMemo(() => checkTasks(spec, draft), [spec, draft]);
  /** 웹과 C 프로젝트는 모든 칸이 한 화면이나 한 프로그램이 되므로 셀마다 실행하지 않는다. */
  const whole = useMemo(() => tasks.flatMap((t) => t.cells).find(isFile)?.lang, [tasks]);
  const inC = whole === "c";

  // ── 저장 ──────────────────────────────────────────────────────────────
  const saveNow = useCallback(async (): Promise<boolean> => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (saving.current) await saving.current;
    const startedFor = dirtySince.current;
    const task = (async () => {
      setSaveState("saving");
      try {
        const snapshot = draftRef.current;
        const base = confirmed.current;
        const tasks = base ? diffDraft(base.draft, snapshot) : null;
        let result: ActionResult;
        if (base && tasks && Object.keys(tasks).length === 0) {
          result = { ok: true, savedAt: base.savedAt };
        } else if (base && tasks) {
          result = await saveAssignmentDraftPatch(assignmentKey, { base: base.savedAt, tasks });
          // 다른 탭에서 저장하는 등 서버 초안이 기준과 다르면 전체를 보낸다.
          if (!result.ok && result.stale) result = await saveAssignmentDraft(assignmentKey, snapshot);
        } else {
          result = await saveAssignmentDraft(assignmentKey, snapshot);
        }
        if (result.ok && result.savedAt) confirmed.current = { draft: snapshot, savedAt: result.savedAt };
        if (!result.ok) {
          setSaveState("error");
          setSaveError(result.error);
          return false;
        }
        setLastSaved(result.savedAt);
        setSaveError(null);
        // 저장하는 동안 또 바뀌었다면 dirty 상태를 유지한다.
        setSaveState(dirtySince.current === startedFor ? "saved" : "dirty");
        return true;
      } catch {
        setSaveState("error");
        setSaveError("저장하지 못했습니다. 네트워크 연결을 확인한 뒤 다시 시도해 주십시오.");
        return false;
      }
    })();
    saving.current = task;
    const ok = await task;
    saving.current = null;
    return ok;
  }, [assignmentKey]);

  const scheduleSave = useCallback(() => {
    dirtySince.current = Date.now();
    setSaveState("dirty");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void saveNow(), 1500);
  }, [saveNow]);

  const commit = useCallback(
    (updater: (prev: AssignmentDraft) => AssignmentDraft) => {
      setDraft((prev) => {
        const next = updater(prev);
        draftRef.current = next;
        return next;
      });
      scheduleSave();
    },
    [scheduleSave]
  );

  // 저장하지 않은 변경이 있으면 페이지를 떠나기 전에 경고한다.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveTimer.current || saving.current) {
        e.preventDefault();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveNow();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("keydown", onKey);
    };
  }, [saveNow]);

  // ── 셀 편집 ───────────────────────────────────────────────────────────
  const updateCell = useCallback(
    (taskId: string, cellId: string, patch: Partial<NotebookCell>) => {
      commit((prev) => {
        const cells = prev.tasks[taskId]?.cells ?? [];
        return {
          ...prev,
          tasks: {
            ...prev.tasks,
            [taskId]: { cells: cells.map((c) => (c.id === cellId ? { ...c, ...patch } : c)) },
          },
        };
      });
    },
    [commit]
  );

  const addCell = (taskId: string, kind: "code" | "text") => {
    commit((prev) => {
      const cells = prev.tasks[taskId]?.cells ?? [];
      if (cells.length >= NOTEBOOK_LIMITS.cellsPerTask) return prev;
      const cell: NotebookCell = { id: newCellId(), kind, source: "", custom: true };
      return { ...prev, tasks: { ...prev.tasks, [taskId]: { cells: [...cells, cell] } } };
    });
  };

  const deleteCell = (taskId: string, cellId: string) => {
    if (!confirm(trHere("이 셀을 삭제하시겠습니까? 되돌릴 수 없습니다."))) return;
    commit((prev) => {
      const cells = prev.tasks[taskId]?.cells ?? [];
      return { ...prev, tasks: { ...prev.tasks, [taskId]: { cells: cells.filter((c) => c.id !== cellId) } } };
    });
  };

  // ── 웹 프로젝트의 화면과 C 프로젝트의 프로그램 ─────────────────────────
  const readFiles = useCallback(() => projectFiles(tasks, draftRef.current), [tasks]);
  const markFiles = useCallback(
    (files: ProjectFile[], failed: ProjectFile | null) => {
      const executedAt = new Date().toISOString();
      commit((prev) => {
        const next = { ...prev, tasks: { ...prev.tasks } };
        for (const [taskId, { cells }] of Object.entries(prev.tasks)) {
          next.tasks[taskId] = {
            // 화면을 여는 동안 더 고친 칸은 아직 반영되지 않은 것이다.
            cells: cells.map((c) => (files.some((f) => f.id === c.id && f.code === c.source) ? { ...c, executedAt, runOk: c.id !== failed?.id, stale: false } : c)),
          };
        }
        return next;
      });
    },
    [commit]
  );
  const page = useProjectPage(projectFiles(tasks, initialDraft), readFiles, markFiles);
  const program = useProjectProgram(projectFiles(tasks, draft), readFiles, markFiles, stdin);
  const runProject = () => void (inC ? program.run() : page.open(true));

  // ── 실행 ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (whole) return;
    preloadPyodide();
    return onRuntimeReset(() => {
      filesReady.current = null;
      setExecCounts({});
      setNotice("실행을 중단해 Python 실행 환경을 새로 시작했습니다. 필요한 셀을 위에서부터 다시 실행해 주십시오.");
    });
  }, [whole]);

  const ensureFiles = useCallback(async () => {
    if (!courseDocs || courseDocs.length === 0) return;
    if (!filesReady.current) {
      filesReady.current = writeRuntimeFiles(courseDocs).then((res) => {
        if (!res.ok) {
          filesReady.current = null;
          throw new Error(res.error ?? "실습 데이터 파일을 준비하지 못했습니다.");
        }
      });
    }
    await filesReady.current;
  }, [courseDocs]);

  const runCell = useCallback(
    async (taskId: string, cellId: string): Promise<boolean> => {
      const cell = draftRef.current.tasks[taskId]?.cells.find((c) => c.id === cellId);
      if (!cell) return false;
      setRunningCell(cellId);
      setNotice(null);
      setRunStatus(STATUS_TEXT["loading-runtime"]);
      try {
        await loadRuntimeMessages();
        await ensureFiles();
      } catch (err) {
        setRunningCell(null);
        setRunStatus(null);
        setNotice(err instanceof Error ? trRun(trHere, err.message) : "실습 데이터 파일을 준비하지 못했습니다.");
        return false;
      }
      let outputs: NotebookOutput[] = [];
      let streamChars = 0;
      const pushStream = (name: "stdout" | "stderr", text: string) => {
        if (streamChars >= 20_000) return;
        streamChars += text.length;
        outputs = appendOutput(outputs, { type: "stream", name, text });
        const shown = clampOutputs(outputs);
        setDraft((prev) => {
          const next = {
            ...prev,
            tasks: {
              ...prev.tasks,
              [taskId]: {
                cells: prev.tasks[taskId].cells.map((c) => (c.id === cellId ? { ...c, outputs: shown } : c)),
              },
            },
          };
          draftRef.current = next;
          return next;
        });
      };
      const result = await runPython(
        cell.source,
        {
          onStatus: (s) => setRunStatus(STATUS_TEXT[s]),
          onStream: pushStream,
        },
        { ns }
      );
      if (result.ok && result.result !== undefined) outputs.push({ type: "result", text: result.result });
      if (!result.ok) outputs.push({ type: "error", text: trRun(trHere, result.error ?? "알 수 없는 오류가 발생했습니다.") });
      for (const img of result.images ?? []) outputs.push({ type: "image", data: img });
      execSeq.current += 1;
      setExecCounts((prev) => ({ ...prev, [cellId]: execSeq.current }));
      updateCell(taskId, cellId, {
        outputs: clampOutputs(outputs),
        executedAt: new Date().toISOString(),
        runOk: result.ok,
        stale: false,
      });
      setRunStatus(null);
      setRunningCell(null);
      return result.ok;
    },
    [ensureFiles, ns, updateCell]
  );

  const runAll = async (): Promise<boolean> => {
    setRunningAll(true);
    try {
      for (const task of spec.tasks) {
        for (const cell of draftRef.current.tasks[task.id]?.cells ?? []) {
          if (cell.kind !== "code") continue;
          const ok = await runCell(task.id, cell.id);
          if (!ok) {
            setNotice(`"${task.title}"의 코드 셀에서 오류가 발생해 전체 실행을 중단했습니다.`);
            return false;
          }
        }
      }
      setNotice("모든 코드 셀을 순서대로 실행했습니다.");
      return true;
    } finally {
      setRunningAll(false);
    }
  };

  const runAllThenTest = async (onStatus: (text: string) => void): Promise<AutoTestOutcome> => {
    onStatus("실행 환경을 초기화하고 코드 셀을 순서대로 실행하고 있습니다…");
    await resetNamespace(ns);
    if (!(await runAll())) return { results: null, error: "코드 셀 실행 중 오류가 발생해 자동 테스트를 실행하지 않았습니다. 해당 셀을 수정한 뒤 다시 실행하십시오." };
    return runPythonAutoTests(autoTests ?? [], ns, onStatus);
  };

  const restartRuntime = async () => {
    if (!confirm(trHere("실행 환경을 초기화하면 지금까지 만든 변수가 모두 사라집니다. 셀의 코드와 출력은 그대로 남습니다. 계속하시겠습니까?"))) return;
    await resetNamespace(ns);
    filesReady.current = null;
    setExecCounts({});
    setNotice("실행 환경을 초기화했습니다. 첫 셀부터 다시 실행해 주십시오.");
  };

  const busy = runningCell !== null || runningAll || program.running;

  const saveLabel =
    saveState === "saving"
      ? "저장 중…"
      : saveState === "dirty"
        ? "변경 사항 있음"
        : saveState === "error"
          ? "저장 실패"
          : lastSaved
            ? `자동 저장됨 · ${formatTime(lastSaved)}`
            : "아직 저장한 내용 없음";

  /** 과제 단계, 자동 테스트, 자기 점검으로 가는 링크. 휴대폰의 판(roomy)에서는 누르기 쉽게 크게 한다. */
  const contents = (roomy: boolean) => {
    const row = `flex rounded-lg px-2 transition hover:bg-[var(--surface-card-2)] ${roomy ? "min-h-12 py-2.5 text-[15px]" : "py-1.5 text-[13px]"}`;
    const pick = () => setTocOpen(false);
    const tested = !!autoTests && autoTests.length > 0;
    return (
      <ol className="space-y-0.5">
        {tasks.map((t, i) => (
          <li key={t.id}>
            <a href={`#task-${t.id}`} onClick={pick} className={`${row} items-start gap-2.5 text-ink-secondary hover:text-ink`}>
              <StepMarker size={roomy ? 22 : 18} state={checks.find((c) => c.taskId === t.id)?.complete ? "done" : "todo"} label={i + 1} />
              <span className="min-w-0 leading-snug">
                {t.title}
                {t.optional && <span className="ml-1 text-2xs text-ink-muted">· {TIER_INFO[t.tier].label}</span>}
              </span>
            </a>
          </li>
        ))}
        {tested && (
          <li className="mt-2 border-t border-[var(--border-hairline)] pt-2">
            <a href="#autotests" onClick={pick} className={`${row} items-center text-ink-secondary hover:text-ink`}>
              자동 테스트
            </a>
          </li>
        )}
        <li className={tested ? "" : "mt-2 border-t border-[var(--border-hairline)] pt-2"}>
          <a href="#self-check" onClick={pick} className={`${row} group items-center justify-between font-medium text-ink`}>
            자기 점검
            <Icon name="arrowRight" size={13} className="text-ink-muted transition group-hover:translate-x-0.5" />
          </a>
        </li>
      </ol>
    );
  };
  const done = checks.filter((c) => c.complete).length;

  return (
    <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
      <aside className="hidden lg:block print:hidden" aria-label="과제 목록">
        <div className="lg:sticky lg:top-24">
          <nav className="lg:border-l lg:border-[var(--border-hairline)] lg:pl-4">
            <p className="mb-2.5 px-2 text-xs font-semibold text-ink-muted">목차</p>
            {contents(false)}
          </nav>
        </div>
      </aside>
      <Modal open={tocOpen} onClose={() => setTocOpen(false)} labelledBy="project-contents">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] py-2 pl-5 pr-2">
          <p id="project-contents" className="text-[15px] font-semibold text-ink">
            목차
          </p>
          <button type="button" onClick={() => setTocOpen(false)} aria-label="닫기" className="icon-btn">
            <Icon name="close" size={18} />
          </button>
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2">{contents(true)}</nav>
        <div className="flex gap-2 border-t border-[var(--border-hairline)] px-3 py-3">
          <button type="button" onClick={() => void saveNow()} disabled={saveState === "saving"} className="btn btn-secondary flex-1">
            {saveState === "saving" ? "저장 중…" : "지금 저장"}
          </button>
          {!whole && (
            <button
              type="button"
              onClick={() => {
                setTocOpen(false);
                void restartRuntime();
              }}
              disabled={busy}
              className="btn btn-secondary flex-1"
            >
              실행 환경 초기화
            </button>
          )}
        </div>
      </Modal>

      <div className="min-w-0 space-y-10">
        {/* 좁은 화면에서는 화면 아래에 붙는 줄, 넓은 화면에서는 작업 공간 위에 붙는 도구 줄이다. */}
        <div className="dock print:hidden max-lg:mb-0 lg:sticky lg:top-16 lg:z-20 lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-2 lg:border-b lg:border-[var(--border-hairline)] lg:bg-[var(--surface-page)]/95 lg:py-2.5 lg:backdrop-blur-md">
          <button type="button" onClick={() => setTocOpen(true)} aria-haspopup="dialog" className="btn btn-ghost gap-1.5 px-3 lg:hidden">
            <Icon name="list" size={18} />
            목차
            <span className="font-mono text-xs font-normal tabular-nums text-ink-muted">
              {done}/{checks.length}
            </span>
          </button>
          <p
            className={`min-w-0 flex-1 truncate text-xs max-lg:text-right lg:flex-initial ${saveState === "error" ? "text-[var(--status-critical)]" : "text-ink-muted"}`}
            aria-live="polite"
          >
            {saveLabel}
          </p>
          <div className="flex shrink-0 items-center gap-1 lg:flex-wrap">
            <button type="button" onClick={() => void saveNow()} disabled={saveState === "saving"} className="btn btn-ghost btn-sm text-xs max-lg:hidden">
              저장
            </button>
            {!whole && (
              <button type="button" onClick={() => void restartRuntime()} disabled={busy} className="btn btn-ghost btn-sm text-xs max-lg:hidden">
                초기화
              </button>
            )}
            {busy ? (
              <button type="button" onClick={inC ? forceStopC : forceStop} className="btn btn-danger btn-sm max-lg:ml-1.5 lg:text-xs">
                중단
              </button>
            ) : (
              <button type="button" onClick={() => (whole ? runProject() : void runAll())} className="btn btn-primary btn-sm max-lg:ml-1.5 lg:text-xs">
                <Icon name="play" size={11} />
                {whole ? "실행" : "전체 실행"}
              </button>
            )}
          </div>
        </div>

        {saveError && (
          <p className="callout callout-danger text-[var(--status-critical)]">
            {saveError}
          </p>
        )}
        {/* 좁은 화면에서는 단추가 있는 아래쪽 줄 바로 위에 띄워, 어디를 보고 있든 결과를 알 수 있게 한다. */}
        {notice && (
          <div
            role="status"
            className="callout flex items-start gap-2 max-lg:mb-0 max-lg:fixed max-lg:inset-x-3 max-lg:bottom-[calc(var(--tabbar-height)+0.75rem+env(safe-area-inset-bottom))] max-lg:z-30 max-lg:mx-auto max-lg:max-w-xl max-lg:pr-1.5 max-lg:text-ink max-lg:shadow-[var(--shadow-raised)]"
          >
            <p className="min-w-0 flex-1">{notice}</p>
            <button type="button" onClick={() => setNotice(null)} aria-label="알림 닫기" className="icon-btn -my-2.5 shrink-0 lg:hidden">
              <Icon name="close" size={16} />
            </button>
          </div>
        )}

        {tasks.map((task, i) => {
          const cells = draft.tasks[task.id]?.cells ?? [];
          const c = checks.find((x) => x.taskId === task.id);
          return (
            <section key={task.id} id={`task-${task.id}`} aria-labelledby={`task-title-${task.id}`} className="scroll-mt-16 lg:scroll-mt-32">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                <h3 id={`task-title-${task.id}`} className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-base font-bold tracking-[-0.025em] text-ink">
                  <span className="font-mono text-xs font-normal text-ink-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span>{task.title}</span>
                  {task.tier !== "core" && (
                    <span className="text-xs font-normal tracking-normal">
                      <TierBadge tier={task.tier} />
                    </span>
                  )}
                </h3>
                {c && (
                  <p className="text-xs">
                    {c.complete ? (
                      <span className="flex items-center gap-1 font-medium text-[var(--status-good)]">
                        <Icon name="check" size={13} strokeWidth={2.2} />
                        작성 완료
                      </span>
                    ) : (
                      <span className="text-ink-muted">
                        {[
                          c.missingAnswers.length > 0 && `답안 ${c.missingAnswers.length}개`,
                          c.unrunCode > 0 && `미실행 ${c.unrunCode}개`,
                          c.failedCode > 0 && `오류 ${c.failedCode}개`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </p>
                )}
              </div>
              <div className="mb-4">{task.intro}</div>
              <div className="space-y-4">
                {cells.map((cell) => {
                  const view = specCells.get(cell.id);
                  if (cell.kind === "code") {
                    const live = isWebLang(view?.lang) && view?.lang !== "javascript";
                    return (
                      <NotebookCodeCell
                        key={cell.id}
                        cell={cell}
                        lang={view?.lang}
                        label={view?.label}
                        execCount={execCounts[cell.id]}
                        running={runningCell === cell.id}
                        status={runningCell === cell.id ? runStatus : null}
                        disabled={busy && runningCell !== cell.id}
                        onChange={(source) => {
                          updateCell(task.id, cell.id, { source, stale: !!cell.executedAt });
                          if (live) page.openSoon();
                        }}
                        onRun={() => (whole ? runProject() : void runCell(task.id, cell.id))}
                        onReset={
                          view?.starter !== undefined
                            ? () => {
                                if (confirm(trHere("이 셀을 시작 코드로 되돌리시겠습니까? 수정한 코드와 출력은 사라집니다.")))
                                  updateCell(task.id, cell.id, { source: view.starter ?? "", outputs: [], executedAt: undefined, runOk: undefined, stale: false });
                                if (live) page.openSoon();
                              }
                            : undefined
                        }
                        onDelete={cell.custom ? () => deleteCell(task.id, cell.id) : undefined}
                      />
                    );
                  }
                  return (
                    <AnswerCell
                      key={cell.id}
                      cell={cell}
                      prompt={view?.prompt}
                      placeholder={view?.placeholder}
                      minChars={view?.minChars}
                      template={view?.template}
                      optional={task.optional}
                      onChange={(source) => updateCell(task.id, cell.id, { source })}
                      onDelete={cell.custom ? () => deleteCell(task.id, cell.id) : undefined}
                    />
                  );
                })}
                {task.cells.some(isFile) && (inC ? <ProjectProgram program={program} /> : <ProjectPreview page={page.page} />)}
              </div>
              <div className="-ml-3 mt-3 flex flex-wrap gap-1">
                {!whole && (
                  <button type="button" onClick={() => addCell(task.id, "code")} className="btn btn-ghost btn-sm text-xs">
                    + 코드 셀
                  </button>
                )}
                <button type="button" onClick={() => addCell(task.id, "text")} className="btn btn-ghost btn-sm text-xs">
                  + 메모
                </button>
              </div>
            </section>
          );
        })}

        {autoTests && autoTests.length > 0 && (
          <div id="autotests" className="scroll-mt-16 lg:scroll-mt-32">
            <AutoTestPanel
              tests={autoTests}
              runs={
                whole
                  ? [
                      {
                        label: "테스트 실행",
                        run: (onStatus) => (inC ? runCAutoTests(autoTests, readFiles(), onStatus) : runPageAutoTests(autoTests, composeProject(readFiles()), onStatus)),
                      },
                    ]
                  : [
                      { label: "전체 실행 후 테스트", run: runAllThenTest },
                      { label: "테스트만 실행", run: (onStatus) => runPythonAutoTests(autoTests, ns, onStatus) },
                    ]
              }
              note={
                inC
                  ? "모든 파일을 함께 컴파일하고, 테스트마다 프로그램을 새로 시작해 확인합니다. 설명하는 글은 자기 점검 기준과 비교하십시오."
                  : whole
                    ? "테스트마다 화면을 새로 열어 직접 누르고 입력해 봅니다. 설명하는 글은 자기 점검 기준과 비교하십시오."
                    : "실행한 코드의 변수와 함수를 검사합니다. 해석과 설명은 과제의 자기 점검 기준과 비교하십시오."
              }
              disabled={busy}
              onResult={(passedCount, totalCount) => {
                void recordProjectAutoTests(assignmentKey, passedCount, totalCount).then((res) => {
                  if (res?.ok && (res.firstPass || (res as { reward?: unknown }).reward) && typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("meatericked:companion-event", { detail: { kind: "project_pass", reward: (res as { reward?: unknown }).reward } }));
                  }
                });
              }}
            />
          </div>
        )}

        <section id="self-check" aria-labelledby="self-check-heading" className="task-card scroll-mt-16 sm:p-8 lg:scroll-mt-32">
          <h3 id="self-check-heading" className="text-xl font-bold tracking-[-0.03em] text-ink">
            자기 점검
          </h3>
          <p className="mt-1 text-sm text-ink-muted">미작성 답안과 실행 오류를 확인한 뒤 아래 기준과 자신의 결과를 비교하십시오.</p>
          <ul className="mt-5 space-y-2 text-sm">
            {checks.map((c) => (
              <li key={c.taskId} className={`flex flex-wrap items-center gap-x-2 ${c.complete ? "text-ink" : c.optional ? "text-ink-muted" : "text-ink-secondary"}`}>
                <StepMarker size={18} state={c.complete ? "done" : "todo"} label="" />
                {c.title}
                {c.optional && <span className="text-xs text-ink-muted">선택</span>}
                {!c.complete && (
                  <span className="text-xs text-ink-muted">
                    {" "}
                    {[
                      c.missingAnswers.length > 0 && `답안 ${c.missingAnswers.length}개 미작성`,
                      c.unrunCode > 0 && `실행하지 않은 코드 ${c.unrunCode}개`,
                      c.failedCode > 0 && `오류가 난 코드 ${c.failedCode}개`,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                )}
              </li>
            ))}
          </ul>

          {selfCheck}
        </section>
      </div>
    </div>
  );
}
