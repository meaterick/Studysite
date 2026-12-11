"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadCellCode, resetCellCode, saveCellCode } from "@/lib/codeStore";
import { forceStop, preloadPyodide, runPython, type RunStatus } from "@/lib/pyRunner";
import PythonEditor from "./editor/PythonEditor";
import { useUserScope } from "./UserScope";
import Icon from "./Icon";

const STATUS_LABEL: Record<RunStatus, string> = {
  "loading-runtime": "Python 실행 환경을 준비하고 있습니다. 최초 실행 시 준비 시간이 필요합니다.",
  "loading-packages": "필요한 패키지를 불러오고 있습니다…",
  running: "실행 중…",
};

export default function CodeCell({
  cellId: rawCellId,
  starterCode,
  onComplete,
  autoRun = false,
}: {
  cellId: string;
  starterCode: string;
  /** 성공적으로 한 번 실행되었을 때 호출된다 */
  onComplete?: () => void;
  /** 편집기를 연 직후 바로 한 번 실행한다(정적 코드 블록의 ▶ 실행 버튼에서 넘어온 경우) */
  autoRun?: boolean;
}) {
  const uid = useUserScope();
  const cellId = `${uid}::${rawCellId}`;
  const [code, setCode] = useState(starterCode);
  const codeRef = useRef(starterCode);
  const [loaded, setLoaded] = useState(false);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<RunStatus | null>(null);
  const [output, setOutput] = useState<{ stream: "stdout" | "stderr" | "image"; text: string }[]>([]);
  const [errored, setErrored] = useState(false);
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
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          preloadPyodide();
          io.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onChange = useCallback(
    (next: string) => {
      codeRef.current = next;
      dirtyRef.current = true;
      setCode(next);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        dirtyRef.current = false;
        void saveCellCode(cellId, next);
      }, 400);
    },
    [cellId]
  );

  const handleRun = useCallback(async () => {
    setRunning(true);
    setErrored(false);
    setOutput([]);
    setStatus("loading-runtime");
    const result = await runPython(
      codeRef.current,
      {
        onStatus: setStatus,
        onStream: (stream, text) =>
          setOutput((prev) => {
            const last = prev[prev.length - 1];
            if (last && last.stream === stream) {
              return [...prev.slice(0, -1), { stream, text: `${last.text}\n${text}` }];
            }
            return [...prev, { stream, text }];
          }),
      },
      { ns: `cell:${rawCellId.split(":")[0] || rawCellId}`, timeoutMs: 30_000 }
    );
    setStatus(null);
    setRunning(false);
    const images = (result.images ?? []).map((png) => ({ stream: "image" as const, text: png }));
    if (!result.ok) {
      setErrored(true);
      setOutput((prev) => [...prev, ...images, { stream: "stderr", text: result.error ?? "알 수 없는 오류" }]);
    } else {
      if (images.length > 0) setOutput((prev) => [...prev, ...images]);
      if (result.result !== undefined) {
        setOutput((prev) => [...prev, { stream: "stdout", text: result.result! }]);
      }
      onComplete?.();
    }
  }, [rawCellId, onComplete]);

  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRun && loaded && !autoRan.current) {
      autoRan.current = true;
      void handleRun();
    }
  }, [autoRun, loaded, handleRun]);

  const handleStop = useCallback(() => {
    forceStop();
    setRunning(false);
    setStatus(null);
    setOutput((prev) => [...prev, { stream: "stderr", text: "(실행을 중단했습니다)" }]);
  }, []);

  const handleReset = useCallback(async () => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    dirtyRef.current = false;
    await resetCellCode(cellId);
    codeRef.current = starterCode;
    setCode(starterCode);
    setOutput([]);
    setErrored(false);
  }, [cellId, starterCode]);

  const lineCount = Math.max(code.split("\n").length, 3);
  const minHeight = Math.min(Math.max(lineCount * 21 + 20, 96), 420);

  return (
    <div ref={containerRef} className="not-prose overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] py-1.5 pl-4 pr-2">
        <span className="font-mono text-[11px] text-ink-muted">Python · 편집·실행 가능</span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={handleReset} className="btn btn-ghost btn-sm min-h-7 px-3 text-xs">
            초기화
          </button>
          {running ? (
            <button type="button" onClick={handleStop} className="btn btn-danger btn-sm min-h-7 px-3 text-xs">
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
        <PythonEditor value={code} onChange={onChange} onRun={handleRun} readOnly={running} minHeight={minHeight} maxHeight={440} />
      ) : (
        <pre
          aria-busy="true"
          style={{ minHeight }}
          className="m-0 w-full overflow-hidden bg-[var(--code-bg)] px-4 py-2.5 font-mono text-[13px] leading-[1.6] text-ink"
        >
          {code}
        </pre>
      )}
      {(status || output.length > 0) && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3 font-mono text-[12.5px] leading-relaxed">
          {status && <p className="text-ink-muted">{STATUS_LABEL[status]}</p>}
          {output.map((line, i) =>
            line.stream === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element -- 실행 결과로 만든 data: URL 그림이라 next/image로 최적화할 수 없다.
              <img key={i} src={`data:image/png;base64,${line.text}`} alt={`실행 결과 그림 ${i + 1}`} className="my-2 h-auto max-w-full rounded-lg bg-white" />
            ) : (
              <pre key={i} className={`whitespace-pre-wrap break-words ${line.stream === "stderr" ? "text-[var(--status-critical)]" : "text-ink-body"}`}>
                {line.text}
              </pre>
            )
          )}
          {errored && output.length === 0 && <p className="text-[var(--status-critical)]">실행 중에 오류가 발생했습니다.</p>}
        </div>
      )}
    </div>
  );
}
