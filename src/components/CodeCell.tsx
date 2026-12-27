"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CodeLang } from "@/content/types";
import { CODE_RUNTIMES, useCodeRun } from "@/lib/codeRuntime";
import { useNearScreen } from "@/lib/useNearScreen";
import { useRevealWhenDone } from "@/lib/useRevealWhenDone";
import { useSavedCode } from "@/lib/useSavedCode";
import CellOutputs from "./assignment/CellOutputs";
import CodeEditor from "./editor/CodeEditor";
import ProgramInput, { useProgramInput } from "./ProgramInput";
import { useUserScope } from "./UserScope";
import Icon from "./Icon";

export default function CodeCell({
  cellId: rawCellId,
  starterCode,
  stdin,
  lang = "python",
  ns,
  autoRun = false,
  minHeight: minEditorHeight = 96,
  maxHeight = 440,
}: {
  cellId: string;
  starterCode: string;
  /** 입력을 읽는 프로그램의 입력 칸에 미리 적어 둘 글 */
  stdin?: string;
  lang?: CodeLang;
  /** 같은 ns의 Python 셀끼리 변수를 공유한다. 생략하면 본문의 셀이 함께 쓰는 이름공간 */
  ns?: string;
  /** 편집기를 연 직후 바로 한 번 실행한다(정적 코드 블록의 ▶ 실행 버튼에서 넘어온 경우) */
  autoRun?: boolean;
  minHeight?: number;
  maxHeight?: number;
}) {
  const uid = useUserScope();
  const runtime = CODE_RUNTIMES[lang];
  const { status, outputs, setOutputs, run } = useCodeRun(runtime.run);
  const { code, codeRef, loaded, edit, reset } = useSavedCode(`${uid}::${rawCellId}`, starterCode);
  const program = useProgramInput(lang, code, stdin);
  const programInput = program.options;
  const [running, setRunning] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const outputRef = useRevealWhenDone<HTMLDivElement>(running, containerRef);
  const near = useNearScreen(containerRef, "200px");

  useEffect(() => {
    if (near) runtime.prepareNear?.();
  }, [near, runtime]);

  const onChange = useCallback(
    (next: string) => {
      if (next === codeRef.current) return;
      edit(next);
      runtime.prepareOnEdit?.();
    },
    [codeRef, edit, runtime]
  );

  const handleRun = useCallback(async () => {
    if (running) return;
    setRunning(true);
    await run(codeRef.current, { ns: ns ?? `cell:${rawCellId.split(":")[0]}`, ...programInput });
    setRunning(false);
  }, [codeRef, ns, programInput, rawCellId, run, running]);

  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRun && loaded && !autoRan.current) {
      autoRan.current = true;
      void handleRun();
    }
  }, [autoRun, loaded, handleRun]);

  const handleReset = async () => {
    await reset();
    setOutputs([]);
  };

  const lineCount = Math.max(code.split("\n").length, 3);
  const minHeight = Math.min(Math.max(lineCount * 21 + 20, minEditorHeight), 420);

  return (
    <div ref={containerRef} className="not-prose bleed overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] py-1.5 pl-4 pr-2 max-sm:py-1">
        <span className="font-mono text-2xs text-ink-muted">
          {runtime.label}
          <span className="max-sm:hidden"> · 편집·실행 가능</span>
        </span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={handleReset} className="btn btn-ghost btn-code">
            초기화
          </button>
          {running ? (
            <button type="button" onClick={runtime.stop} className="btn btn-danger btn-code">
              중단
            </button>
          ) : (
            <button type="button" onClick={handleRun} disabled={!loaded} title="Shift+Enter" className="btn btn-primary btn-code">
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
          className="m-0 w-full overflow-hidden bg-[var(--code-bg)] px-4 py-2.5 font-mono text-[13px] leading-[1.6] text-ink max-md:whitespace-pre-wrap pointer-coarse:text-base pointer-coarse:leading-[1.6]"
        >
          {code}
        </pre>
      )}
      {loaded && <ProgramInput program={program} onRun={() => void handleRun()} />}
      <div ref={outputRef}>
        <CellOutputs outputs={outputs} status={status} />
      </div>
    </div>
  );
}
