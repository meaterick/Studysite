"use client";

import { Suspense, lazy, useMemo, useRef, useState } from "react";
import CodeBlock from "@/components/CodeBlock";
import PagePreview, { useLivePage } from "@/components/lab/PagePreview";
import { useNearScreen } from "@/lib/useNearScreen";
import { useSavedCode } from "@/lib/useSavedCode";
import { useUserScope } from "./UserScope";

const loadEditor = () => import("./editor/CodeEditor");
const CodeEditor = lazy(loadEditor);

/**
 * HTML 조각과 그 화면을 함께 보여 주는 코드 셀. 화면은 처음부터 보이고, 편집을 누르면 고치는 대로 바뀐다.
 * CSS는 <style>, JavaScript는 <script>로 같은 조각 안에 적는다.
 */
export default function PageCell({
  cellId,
  starterCode,
  editing: startEditing = false,
  minHeight = 96,
}: {
  cellId: string;
  starterCode: string;
  /** 처음부터 편집기를 연다. */
  editing?: boolean;
  minHeight?: number;
}) {
  const uid = useUserScope();
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearScreen(ref);
  const { code, loaded, edit, reset } = useSavedCode(`${uid}::${cellId}`, starterCode);
  const [editing, setEditing] = useState(startEditing);
  const page = useLivePage("html", code, undefined, near && loaded);
  const learner = useMemo(() => ({ html: page?.html }), [page]);
  const lines = code.split("\n").length;
  const still = <CodeBlock lang="html" code={code} bare />;

  return (
    <div ref={ref} className="not-prose overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] py-1.5 pl-4 pr-2">
        <span className="font-mono text-[11px] text-ink-muted">HTML · {code === starterCode ? "고치면 화면이 바로 바뀜" : "내가 수정한 코드"}</span>
        <div className="flex items-center gap-1">
          {code !== starterCode && (
            <button type="button" onClick={() => void reset()} className="btn btn-ghost btn-sm min-h-7 px-3 text-xs">
              초기화
            </button>
          )}
          {!editing && (
            <button type="button" onPointerEnter={() => void loadEditor()} onClick={() => setEditing(true)} className="btn btn-primary btn-sm min-h-7 px-3 text-xs">
              편집
            </button>
          )}
        </div>
      </div>
      {editing && loaded ? (
        <Suspense fallback={still}>
          <CodeEditor lang="html" value={code} onChange={edit} minHeight={Math.min(Math.max(lines * 21 + 20, minHeight), 420)} maxHeight={440} />
        </Suspense>
      ) : (
        still
      )}
      <PagePreview page={page} learner={learner} />
    </div>
  );
}
