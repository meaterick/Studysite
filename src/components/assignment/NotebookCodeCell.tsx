"use client";

import { memo, useEffect, useRef, useState } from "react";
import CodeBlock from "@/components/CodeBlock";
import CodeEditor from "@/components/editor/CodeEditor";
import type { CodeLang } from "@/content/types";
import { isWebLang } from "@/lib/jsJob";
import type { NotebookCell } from "@/lib/notebook";
import CellOutputs from "./CellOutputs";

/**
 * 과제/프로젝트 노트북의 코드 셀. React.memo로 감싸 다른 셀 입력 시 전체 재렌더를 막는다.
 */
const NotebookCodeCell = memo(function NotebookCodeCell({
  cell,
  lang = "python",
  label,
  execCount,
  running,
  status,
  disabled,
  onChange,
  onRun,
  onReset,
  onDelete,
}: {
  cell: NotebookCell;
  lang?: CodeLang;
  label?: string;
  execCount?: number;
  running: boolean;
  status?: string | null;
  disabled?: boolean;
  onChange: (source: string) => void;
  onRun: () => void;
  /** 명세 셀이면 시작 코드로 되돌리기 */
  onReset?: () => void;
  /** 학습자가 추가한 셀이면 삭제 */
  onDelete?: () => void;
}) {
  const [active, setActive] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (active) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setActive(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [active]);

  const lineCount = Math.max(cell.source.split("\n").length, 3);
  const minHeight = Math.min(Math.max(lineCount * 21 + 20, 96), 400);
  // 웹과 C 프로젝트의 칸은 파일 하나다. 모든 칸을 함께 실행하므로 셀 번호가 없고, C는 실행 단추도 과제마다 하나다(ProjectProgram).
  const file = lang !== "python";
  // HTML과 CSS는 입력하는 대로 화면에 반영되므로 실행 단추도 실행 상태도 없다.
  const live = isWebLang(lang) && lang !== "javascript";
  const state = !cell.executedAt
    ? { text: "실행 전", cls: "text-ink-muted" }
    : cell.stale
      ? { text: "수정됨 · 다시 실행 필요", cls: "text-[var(--status-serious)]" }
      : cell.runOk
        ? { text: "실행 완료", cls: "text-[var(--status-good)]" }
        : { text: "오류", cls: "text-[var(--status-critical)]" };

  return (
    <div ref={ref} className="not-prose overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] py-1.5 pl-4 pr-2">
        <div className="flex min-w-0 items-center gap-2 text-xs">
          {!file && <span className="font-mono text-ink-muted">[{execCount ?? " "}]</span>}
          <span className={`truncate font-medium text-ink-secondary ${file ? "font-mono" : ""}`}>{label ?? (cell.custom ? "추가한 코드 셀" : "코드")}</span>
          {live ? <span className="text-ink-muted">· 고치면 화면이 바로 바뀜</span> : <span className={state.cls}>· {state.text}</span>}
        </div>
        <div className="flex items-center gap-1.5">
          {onReset && (
            <button type="button" onClick={onReset} disabled={running} className="btn btn-ghost btn-sm min-h-7 px-3 text-xs">
              시작 코드로
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={running}
              className="btn btn-ghost btn-sm min-h-7 px-3 text-xs hover:text-[var(--status-critical)]"
            >
              삭제
            </button>
          )}
          {!live && lang !== "c" && (
            <button
              type="button"
              onClick={onRun}
              disabled={running || disabled}
              title="Shift+Enter"
              className="btn btn-primary btn-sm min-h-7 px-3 text-xs"
            >
              {running ? "실행 중…" : "실행"}
            </button>
          )}
        </div>
      </div>
      {active ? (
        <CodeEditor
          lang={lang}
          value={cell.source}
          onChange={onChange}
          onRun={onRun}
          readOnly={running}
          minHeight={minHeight}
          maxHeight={520}
          ariaLabel={label ?? "노트북 코드 셀"}
        />
      ) : (
        <button type="button" onClick={() => setActive(true)} className="block w-full cursor-text text-left">
          <CodeBlock lang={lang} code={cell.source || " "} />
        </button>
      )}
      <CellOutputs outputs={cell.outputs} status={status} />
    </div>
  );
});

export default NotebookCodeCell;
