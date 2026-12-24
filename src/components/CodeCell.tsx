"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CodeLang } from "@/content/types";
import { CODE_RUNTIMES, useCodeRun } from "@/lib/codeRuntime";
import { loadCellCode, resetCellCode, saveCellCode } from "@/lib/codeStore";
import CellOutputs from "./assignment/CellOutputs";
import CodeEditor from "./editor/CodeEditor";
import { useUserScope } from "./UserScope";
import Icon from "./Icon";

export default function CodeCell({
  cellId: rawCellId,
  starterCode,
  lang = "python",
  ns,
  autoRun = false,
  minHeight: minEditorHeight = 96,
  maxHeight = 440,
}: {
  cellId: string;
  starterCode: string;
  lang?: CodeLang;
  /** 같은 ns의 Python 셀끼리 변수를 공유한다. 생략하면 본문의 셀이 함께 쓰는 이름공간 */
  ns?: string;
  /** 편집기를 연 직후 바로 한 번 실행한다(정적 코드 블록의 ▶ 실행 버튼에서 넘어온 경우) */
  autoRun?: boolean;
  minHeight?: number;
  maxHeight?: number;
}) {
  const uid = useUserScope();
  const cellId = `${uid}::${rawCellId}`;
  const runtime = CODE_RUNTIMES[lang];
  const { status, outputs, setOutputs, run } = useCodeRun(runtime);
  const [code, setCode] = useState(starterCode);
  const codeRef = useRef(starterCode);
  const [loaded, setLoaded] = useState(false);
  const [running, setRunning] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadCellCode(cellId).then((saved) => {
      if (cancelled) return;
      const initial = saved ?? starterCode;
      codeRef.current = initial;
      setCode(initial);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [cellId, starterCode]);

  // 언마운트 시 대기 중인 디바운스 저장이 유실되지 않게 즉시 플러시한다.
  useEffect(() => {
    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
      if (dirtyRef.current) {
        dirtyRef.current = false;
        void saveCellCode(cellId, codeRef.current);
      }
    };
  }, [cellId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !runtime.prepareNear) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          runtime.prepareNear?.();
          io.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [runtime]);

  const onChange = useCallback(
    (next: string) => {
      if (next === codeRef.current) return;
      codeRef.current = next;
      dirtyRef.current = true;
      setCode(next);
      runtime.prepareOnEdit?.();
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        dirtyRef.current = false;
        void saveCellCode(cellId, next);
      }, 400);
    },
    [cellId, runtime]
  );

  const handleRun = useCallback(async () => {
    if (running) return;
    setRunning(true);
    await run(codeRef.current, { ns: ns ?? `cell:${rawCellId.split(":")[0]}` });
    setRunning(false);
  }, [ns, rawCellId, run, running]);

  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRun && loaded && !autoRan.current) {
      autoRan.current = true;
      void handleRun();
    }
  }, [autoRun, loaded, handleRun]);

  const handleReset = useCallback(async () => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    dirtyRef.current = false;
    await resetCellCode(cellId);
    codeRef.current = starterCode;
    setCode(starterCode);
    setOutputs([]);
  }, [cellId, starterCode, setOutputs]);

  const lineCount = Math.max(code.split("\n").length, 3);
  const minHeight = Math.min(Math.max(lineCount * 21 + 20, minEditorHeight), 420);

  return (
    <div ref={containerRef} className="not-prose overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] py-1.5 pl-4 pr-2">
        <span className="font-mono text-[11px] text-ink-muted">{runtime.label} · 편집·실행 가능</span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={handleReset} className="btn btn-ghost btn-sm min-h-7 px-3 text-xs">
            초기화
          </button>
          {running ? (
            <button type="button" onClick={runtime.stop} className="btn btn-danger btn-sm min-h-7 px-3 text-xs">
              중단
            </button>
          ) : (
            <button type="button" onClick={handleRun} disabled={!loaded} title="Shift+Enter" className="btn btn-primary btn-sm min-h-7 px-3 text-xs">
              <Icon name="play" size={12} />
              실행
            </button>
          )}
        </div>
      </div>
      {loaded ? (
        <CodeEditor lang={lang} value={code} onChange={onChange} onRun={handleRun} readOnly={running} minHeight={minHeight} maxHeight={maxHeight} />
      ) : (
        <pre
          aria-busy="true"
          style={{ minHeight }}
          className="m-0 w-full overflow-hidden bg-[var(--code-bg)] px-4 py-2.5 font-mono text-[13px] leading-[1.6] text-ink"
        >
          {code}
        </pre>
      )}
      <CellOutputs outputs={outputs} status={status} />
    </div>
  );
}
