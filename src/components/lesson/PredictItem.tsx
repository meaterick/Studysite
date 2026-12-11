"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import CodeBlock from "@/components/CodeBlock";
import CellOutputs from "@/components/assignment/CellOutputs";
import type { NotebookOutput } from "@/lib/notebook";
import { resetNamespace, runPython } from "@/lib/pyRunner";
import { answerPredict, revealPredict, type PredictResult } from "@/lib/studyActions";
import { predictKey } from "@/lib/progressIds";
import { useProgressItem } from "@/components/progress/ProgressStore";
import { useUserScope } from "@/components/UserScope";

export interface PredictState {
  correct: boolean;
  attempts: number;
  lastAnswer?: string;
  revealed: boolean;
}

/**
 * 코드 출력 예측.
 * - 정답 보기·2회 오답 후에도 영구 잠기지 않고 재도전해 통과할 수 있다.
 * - 이미 맞힌 문항도 "다시 풀기"로 정답·해설을 가리고 연습할 수 있다.
 * - 미제출 입력 초안은 localStorage에 자동 보관한다.
 */
export default function PredictItem({
  lessonId,
  itemKey,
  label,
  question,
  code,
  state: serverState,
  expected: serverExpected,
  explanation: serverExplanation,
  weak = false,
  footer,
}: {
  lessonId: string;
  itemKey: string;
  label: string;
  question: ReactNode;
  code: string;
  state: PredictState | null;
  expected?: string;
  explanation?: ReactNode;
  weak?: boolean;
  footer?: ReactNode;
}) {
  const uid = useUserScope();
  const draftKey = `meatericked:predict-draft:${uid}:${lessonId}/${itemKey}`;
  const [entry, update] = useProgressItem(predictKey(lessonId, itemKey), {
    done: !!serverState?.correct,
    weak,
    view: { state: serverState, expected: serverExpected, explanation: serverExplanation },
  });
  const { state, expected, explanation } = entry.view;
  const [answer, setAnswer] = useState(state?.lastAnswer ?? "");
  const [retrying, setRetrying] = useState(false);
  const [retryFeedback, setRetryFeedback] = useState<"idle" | "correct" | "wrong">("idle");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [outputs, setOutputs] = useState<NotebookOutput[]>([]);
  const solved = !!state?.correct && !retrying;
  const revealed = (!retrying && (solved || !!state?.revealed));

  useEffect(() => {
    if (state?.correct) return;
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved && !state?.lastAnswer) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- 마운트 시 로컬 초안 1회 복원
        setAnswer(saved);
      }
    } catch {
      // 무시
    }
  }, [draftKey, state?.correct, state?.lastAnswer]);

  const onInput = (value: string) => {
    setAnswer(value);
    if (retrying) setRetryFeedback("idle");
    try {
      if (value.trim()) localStorage.setItem(draftKey, value);
      else localStorage.removeItem(draftKey);
    } catch {
      // 무시
    }
  };

  const apply = (r: PredictResult) => {
    update({
      done: r.state.correct,
      weak: r.state.revealed && !r.state.correct,
      view: { state: r.state, expected: r.expected, explanation: r.explanation },
    });
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      try {
        const r = await answerPredict(lessonId, itemKey, answer, retrying);
        if (!r.ok) {
          setError(r.error);
          return;
        }
        if (retrying) {
          if (r.retryCorrect) {
            setRetryFeedback("correct");
            setRetrying(false);
          } else {
            setRetryFeedback("wrong");
          }
          return;
        }
        apply(r);
        if (r.state.correct) {
          try {
            localStorage.removeItem(draftKey);
          } catch {}
          if (typeof window !== "undefined" && (r.firstPass || (r as { reward?: unknown }).reward)) {
            window.dispatchEvent(new CustomEvent("meatericked:companion-event", { detail: { kind: "predict_pass", reward: (r as { reward?: unknown }).reward } }));
          }
        }
      } catch {
        setError("채점 요청에 실패했습니다. 잠시 후 다시 시도해 주십시오.");
      }
    });
  };

  const giveUp = () => {
    setError(null);
    startTransition(async () => {
      try {
        apply(await revealPredict(lessonId, itemKey));
      } catch {
        setError("요청에 실패했습니다. 잠시 후 다시 시도해 주십시오.");
      }
    });
  };

  const startRetry = () => {
    setRetrying(true);
    setRetryFeedback("idle");
    setAnswer("");
    setError(null);
  };

  const runCode = async () => {
    setRunning(true);
    const collected: NotebookOutput[] = [];
    setOutputs([]);
    const ns = `predict:${lessonId}/${itemKey}`;
    await resetNamespace(ns);
    const res = await runPython(
      code,
      {
        onStream: (name, text) => {
          const last = collected[collected.length - 1];
          if (last && last.type === "stream" && last.name === name) last.text += `\n${text}`;
          else collected.push({ type: "stream", name, text });
          setOutputs([...collected]);
        },
      },
      { ns, timeoutMs: 20_000 }
    );
    if (!res.ok) collected.push({ type: "error", text: res.error ?? "오류" });
    setOutputs([...collected]);
    setRunning(false);
  };

  return (
    <div id={`predict-item-${itemKey}`} className={`scroll-mt-24 rounded-2xl border p-5 sm:p-6 ${solved ? "border-[color-mix(in_srgb,var(--status-good)_40%,transparent)]" : "border-[var(--border-hairline)]"}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink-muted">{label}</span>
          <div className="text-[15px] font-medium leading-relaxed text-ink">{question}</div>
        </div>
        {state?.correct && !retrying && (
          <button
            type="button"
            onClick={startRetry}
            className="shrink-0 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium text-ink-secondary transition hover:border-[var(--border-strong)] hover:text-ink"
          >
            다시 풀기
          </button>
        )}
        {retrying && (
          <button
            type="button"
            onClick={() => {
              setRetrying(false);
              setRetryFeedback("idle");
            }}
            className="shrink-0 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs text-ink-muted hover:text-ink"
          >
            정답 보기
          </button>
        )}
      </div>
      <CodeBlock lang="python" code={code} />
      <label htmlFor={`predict-${lessonId}-${itemKey}`} className="mt-4 block text-xs font-medium text-ink-muted">
        예상 출력(실제 출력 형식과 줄바꿈 포함)
      </label>
      <textarea
        id={`predict-${lessonId}-${itemKey}`}
        value={answer}
        onChange={(e) => onInput(e.target.value)}
        readOnly={solved}
        rows={Math.max(2, code.split("\n").filter((l) => l.includes("print")).length)}
        maxLength={4000}
        spellCheck={false}
        placeholder="코드를 실행하지 않고 각 연산의 결과를 확인해 예상 출력을 작성하십시오."
        className="mt-1 w-full rounded-xl border border-[var(--border-strong)] bg-card px-3.5 py-2.5 font-mono text-sm leading-relaxed text-ink placeholder:text-ink-muted"
      />
      {!solved && (
        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" onClick={submit} disabled={!answer.trim() || pending} className="btn btn-primary btn-sm">
            {pending ? "채점 중…" : retrying ? "다시 채점" : revealed ? "다시 제출해 통과하기" : "정답 확인"}
          </button>
          {!revealed && !retrying && (
            <button type="button" onClick={giveUp} disabled={pending} className="text-xs font-medium text-ink-muted underline-offset-4 transition hover:text-ink hover:underline">
              정답 보기
            </button>
          )}
          {retrying && retryFeedback === "wrong" && (
            <p className="text-xs font-medium text-[var(--status-critical)]" aria-live="polite">
              예상과 실제 출력이 다릅니다. 다시 확인해 보십시오.
            </p>
          )}
          {!retrying && state && state.attempts > 0 && !state.correct && (
            <p className="text-xs font-medium text-[var(--status-critical)]" aria-live="polite">
              예상과 실제 출력이 다릅니다. 해설을 확인한 뒤 정확한 출력을 다시 제출해 통과할 수 있습니다.
            </p>
          )}
          {error && <p className="text-xs text-[var(--status-critical)]">{error}</p>}
        </div>
      )}
      {solved && (
        <p className="mt-3.5 text-sm font-medium text-[var(--status-good)]" aria-live="polite">
          {retryFeedback === "correct" ? "다시 풀기 정답입니다!" : `정답입니다${state && state.attempts > 1 ? ` (${state.attempts}번째 시도)` : ""}.`}
        </p>
      )}
      {revealed && (
        <div className="mt-4 space-y-3.5">
          <div>
            <p className="mb-1 text-xs font-medium text-ink-muted">실제 출력</p>
            <pre className="overflow-x-auto rounded-xl bg-[var(--code-bg)] px-4 py-3 font-mono text-[13px] text-ink">{expected}</pre>
          </div>
          {explanation && (
            <div className="rounded-xl bg-[var(--surface-card-2)] px-4 py-3 text-sm leading-relaxed text-ink-secondary">
              <p className="mb-1 text-xs font-medium text-ink-muted">해설</p>
              {explanation}
            </div>
          )}
          <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] py-1.5 pl-4 pr-2">
              <span className="font-mono text-[11px] text-ink-muted">직접 실행해 확인하기</span>
              <button type="button" onClick={() => void runCode()} disabled={running} className="btn btn-primary btn-sm">
                {running ? "실행 중…" : "실행"}
              </button>
            </div>
            <CellOutputs outputs={outputs} status={running && outputs.length === 0 ? "실행 중… (최초 실행 시 환경 준비 시간이 필요합니다)" : null} />
          </div>
        </div>
      )}
      {footer}
    </div>
  );
}
