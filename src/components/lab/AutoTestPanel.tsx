"use client";

import { useId, useState, type ReactNode } from "react";
import type { AutoTestOutcome } from "@/lib/autoTests";
import type { AutoTestResult } from "@/lib/labHarness";
import Icon from "@/components/Icon";
import { RunText, loadRuntimeMessages, trHere, trRun } from "@/i18n/client";

export interface AutoTestView {
  id: string;
  title: string;
  taskTitle: string;
  code: string;
  /** 서버에서 렌더링한 도움말 */
  hint?: ReactNode;
}

export interface AutoTestRun {
  label: string;
  run: (onStatus: (text: string) => void) => Promise<AutoTestOutcome>;
}

/** 프로젝트 자동 테스트. 학습자의 브라우저에서 실행하고, 통과한 개수만 서버에 알린다. */
export default function AutoTestPanel({
  tests,
  runs,
  disabled,
  note,
  onResult,
}: {
  tests: AutoTestView[];
  /** 실행 단추. 첫째가 권하는 방법이다. */
  runs: AutoTestRun[];
  disabled?: boolean;
  note: string;
  onResult?: (passed: number, total: number) => void;
}) {
  const [results, setResults] = useState<Record<string, AutoTestResult> | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const headingId = useId();

  const start = async (run: AutoTestRun["run"]) => {
    setRunning(true);
    setError(null);
    try {
      await loadRuntimeMessages();
      const outcome = await run(setStatus);
      setError(outcome.error ? trRun(trHere, outcome.error) : null);
      if (!outcome.results) return;
      const map = Object.fromEntries(outcome.results.map((r) => [r.id, r]));
      setResults(map);
      const passedCount = tests.filter((t) => map[t.id]?.ok).length;
      onResult?.(passedCount, tests.length);
    } finally {
      setStatus(null);
      setRunning(false);
    }
  };

  const passed = results ? tests.filter((t) => results[t.id]?.ok).length : 0;

  return (
    <section aria-labelledby={headingId} className="task-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={headingId} className="text-base font-bold tracking-[-0.02em] text-ink">
          자동 테스트
          {results && (
            <span className={`ml-2 text-sm ${passed === tests.length ? "text-[var(--status-good)]" : "text-ink-muted"}`}>
              {passed}/{tests.length} 통과
            </span>
          )}
        </h3>
        <div className="flex flex-wrap gap-1.5 max-sm:order-last max-sm:mt-2 max-sm:w-full max-sm:*:flex-1">
          {runs.map(({ label, run }, i) => (
            <button key={label} type="button" onClick={() => void start(run)} disabled={running || disabled} className={`btn btn-sm ${i === 0 ? "btn-primary" : "btn-secondary"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-sm text-ink-muted">{note}</p>
      {status && <p className="mt-2 text-xs text-ink-muted">{status}</p>}
      {error && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[var(--status-critical)]">{error}</p>}
      <ul className="mt-3 text-sm sm:space-y-1.5">
        {tests.map((t) => {
          const r = results?.[t.id];
          return (
            <li key={t.id} className="rounded-xl border border-[var(--border-hairline)] px-4 py-3 max-sm:rounded-none max-sm:border-x-0 max-sm:border-t-0 max-sm:px-0">
              <p className={`flex flex-wrap items-center gap-x-2 font-medium ${r ? (r.ok ? "text-[var(--status-good)]" : "text-[var(--status-critical)]") : "text-ink-secondary"}`}>
                {r ? (
                  <Icon name={r.ok ? "check" : "close"} size={15} strokeWidth={2} />
                ) : (
                  <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border border-[var(--border-strong)]" />
                )}
                {t.title}
                <span className="text-xs font-normal text-ink-muted">{t.taskTitle}</span>
                <span className="sr-only">{r ? (r.ok ? " (통과)" : " (미통과)") : " (실행 전)"}</span>
              </p>
              {r && !r.ok && (
                <div className="mt-1 space-y-1 text-xs">
                  {r.message && <p className="whitespace-pre-wrap break-words font-mono text-[var(--status-critical)]"><RunText text={r.message} /></p>}
                  {t.hint && <p className="text-ink-muted">도움말: {t.hint}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
