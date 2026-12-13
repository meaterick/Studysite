"use client";

import { useState, useTransition, type KeyboardEvent, type ReactNode } from "react";
import { answerCheck } from "@/lib/studyActions";
import { checkKey } from "@/lib/progressIds";
import { useProgressItem } from "@/components/progress/ProgressStore";
import Icon from "@/components/Icon";

export interface CheckStateView {
  correct: boolean;
  wrong: number[];
  attempts: number;
}

/**
 * 문항별 고정 시드(lessonId:itemKey)로 선택지 표시 순서를 결정적으로 섞는다.
 * 서버 채점과 기존 DB 기록은 원본 인덱스(origIdx)를 그대로 유지하므로 학습 기록이 깨지지 않으며,
 * SSR·클라이언트 하이드레이션 결과도 항상 일치한다.
 */
function deterministicChoiceOrder(seed: string, length: number): number[] {
  const order = Array.from({ length }, (_, i) => i);
  if (length <= 1) return order;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  for (let i = length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1);
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  return order;
}

/**
 * 객관식 확인 문제.
 * - 최초 정답 시 서버에서 1회 자동 채점 통과 기록(도트 캐릭터 성장 연동).
 * - 이미 맞힌 문제도 "다시 풀기"로 정답·해설을 가리고 연습할 수 있다(중복 보상 없음).
 */
export default function CheckQuestion({
  lessonId,
  itemKey,
  credit = false,
  onCredited,
  onPassed,
  index,
  question,
  choices,
  state: serverState,
  explanation: serverExplanation,
  correctIndex: serverCorrectIndex,
}: {
  lessonId: string;
  itemKey: string;
  credit?: boolean;
  onCredited?: () => void;
  onPassed?: (detail: { firstPass?: boolean; reward?: unknown }) => void;
  index: number;
  question: ReactNode;
  choices: ReactNode[];
  state: CheckStateView | null;
  explanation?: ReactNode;
  correctIndex?: number;
}) {
  const [entry, update] = useProgressItem(checkKey(lessonId, itemKey), {
    done: !!serverState?.correct,
    weak: false,
    view: { state: serverState, explanation: serverExplanation, correctIndex: serverCorrectIndex },
  });
  const { state, explanation, correctIndex } = entry.view;
  const [selected, setSelected] = useState<number | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [retryStatus, setRetryStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const displayOrder = deterministicChoiceOrder(`${lessonId}:${itemKey}`, choices.length);
  const solved = !!state?.correct && !retrying;
  const wrong = retrying ? new Set<number>() : new Set(state?.wrong ?? []);
  const lastWrong = !solved && !retrying && selected !== null && wrong.has(selected);

  const submit = () => {
    if (selected === null) return;
    setError(null);
    startTransition(async () => {
      try {
        const r = await answerCheck(lessonId, itemKey, selected, credit, retrying);
        if (retrying) {
          if (r.retryCorrect) {
            setRetryStatus("correct");
            setRetrying(false);
          } else {
            setRetryStatus("wrong");
          }
          return;
        }
        update({ done: r.state.correct, weak: false, view: { state: r.state, explanation: r.explanation, correctIndex: r.correctIndex } });
        if (r.credited) onCredited?.();
        if (r.state.correct) {
          onPassed?.({ firstPass: r.firstPass, reward: (r as { reward?: unknown }).reward });
          if (typeof window !== "undefined" && (r.firstPass || (r as { reward?: unknown }).reward)) {
            window.dispatchEvent(new CustomEvent("meatericked:companion-event", { detail: { kind: "check_pass", reward: (r as { reward?: unknown }).reward } }));
          }
        }
      } catch {
        setError("채점 요청에 실패했습니다. 페이지를 새로 고친 뒤 다시 시도해 주십시오.");
      }
    });
  };

  const startRetry = () => {
    setRetrying(true);
    setRetryStatus("idle");
    setSelected(null);
    setError(null);
  };

  const handleRadioKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentDisplayPos: number) => {
    if (solved || pending) return;
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    for (let offset = 1; offset <= displayOrder.length; offset++) {
      const nextDisplayPos = (currentDisplayPos + step * offset + displayOrder.length) % displayOrder.length;
      const nextOrigIdx = displayOrder[nextDisplayPos];
      if (!wrong.has(nextOrigIdx)) {
        setSelected(nextOrigIdx);
        const container = e.currentTarget.parentElement;
        const buttons = container?.querySelectorAll<HTMLButtonElement>('button[role="radio"]');
        buttons?.[nextDisplayPos]?.focus();
        break;
      }
    }
  };

  return (
    <fieldset
      className={`min-w-0 rounded-2xl border bg-[var(--surface-card)] p-5 transition-colors sm:p-6 ${
        solved
          ? "border-[color-mix(in_srgb,var(--status-good)_34%,transparent)]"
          : "border-[var(--border-hairline)]"
      }`}
    >
      <legend className="sr-only">확인 문제 {index + 1}</legend>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="text-[15px] font-medium leading-relaxed text-ink">{question}</div>
        {state?.correct && !retrying && (
          <button
            type="button"
            onClick={startRetry}
            className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink"
          >
            다시 풀기
          </button>
        )}
        {retrying && (
          <button
            type="button"
            onClick={() => {
              setRetrying(false);
              setRetryStatus("idle");
            }}
            className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink"
          >
            정답 보기
          </button>
        )}
      </div>

      <div className="space-y-2" role="radiogroup" aria-label={`확인 문제 ${index + 1} 선택지`}>
        {displayOrder.map((origIdx, displayPos) => {
          const choice = choices[origIdx];
          const isCorrect = solved && correctIndex === origIdx;
          const isWrong = wrong.has(origIdx);
          const isSelected = selected === origIdx && !solved;
          const disabled = solved || isWrong || pending;
          return (
            <button
              key={origIdx}
              type="button"
              role="radio"
              aria-checked={isSelected || isCorrect}
              disabled={disabled}
              onClick={() => {
                setSelected(origIdx);
                if (retrying) setRetryStatus("idle");
              }}
              onKeyDown={(e) => handleRadioKeyDown(e, displayPos)}
              className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm leading-relaxed transition ${
                isCorrect
                  ? "border-[color-mix(in_srgb,var(--status-good)_55%,transparent)] bg-[color-mix(in_srgb,var(--status-good)_7%,transparent)] text-ink"
                  : isWrong
                    ? "border-[color-mix(in_srgb,var(--status-critical)_25%,transparent)] text-ink-muted line-through decoration-[color-mix(in_srgb,var(--status-critical)_50%,transparent)]"
                    : isSelected
                      ? "border-[var(--text-primary)] bg-[var(--surface-card-2)] text-ink"
                      : "border-[var(--border-hairline)] text-ink-body hover:border-[var(--border-strong)] hover:bg-[color-mix(in_srgb,var(--surface-card-2)_45%,transparent)]"
              } disabled:cursor-default`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 grid h-[20px] w-[20px] shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold ${
                  isCorrect
                    ? "bg-[var(--status-good)] text-[var(--on-accent)]"
                    : isWrong
                      ? "text-[var(--status-critical)]"
                      : isSelected
                        ? "bg-[var(--inverse-bg)] text-[var(--inverse-fg)]"
                        : "bg-[var(--surface-card-2)] text-ink-muted"
                }`}
              >
                {isCorrect ? <Icon name="check" size={11} strokeWidth={2.4} /> : isWrong ? <Icon name="close" size={11} strokeWidth={2} /> : String.fromCharCode(65 + displayPos)}
              </span>
              <span className="min-w-0">{choice}</span>
            </button>
          );
        })}
      </div>

      {!solved && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" onClick={submit} disabled={selected === null || pending || lastWrong} className="btn btn-primary btn-sm">
            {pending ? "확인 중…" : retrying ? "다시 확인" : "정답 확인"}
          </button>
          {retrying && retryStatus === "wrong" && (
            <p className="text-xs font-medium text-[var(--status-critical)]" aria-live="polite">
              오답입니다. 다른 선택지를 골라 보세요.
            </p>
          )}
          {!retrying && wrong.size > 0 && (
            <p className="text-xs text-[var(--status-critical)]" aria-live="polite">
              오답입니다.{wrong.size < 2 && " 한 번 더 틀리면 해설이 열립니다."}
            </p>
          )}
          {error && <p className="text-xs text-[var(--status-critical)]">{error}</p>}
        </div>
      )}

      {solved && (
        <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-[var(--status-good)]" aria-live="polite">
          <Icon name="check" size={14} strokeWidth={2.2} />
          {retryStatus === "correct" ? "다시 풀기 정답" : `정답${state && state.attempts > 1 ? ` · ${state.attempts}번째 시도` : ""}`}
        </p>
      )}
      {!retrying && explanation && (
        <div className="mt-3 rounded-xl bg-[var(--surface-card-2)] px-4 py-3 text-[13.5px] leading-relaxed text-ink-secondary">
          <p className="mb-1 text-[11px] font-semibold text-ink-muted">해설</p>
          {explanation}
        </div>
      )}
    </fieldset>
  );
}
