"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import CheckQuestion, { type CheckStateView } from "./CheckQuestion";
import Icon from "@/components/Icon";
import { useProgressStatuses } from "@/components/progress/ProgressStore";
import { checkKey } from "@/lib/progressIds";

export interface CheckItem {
  /** 레슨 안의 문항 키 */
  itemKey: string;
  question: ReactNode;
  choices: ReactNode[];
  state: CheckStateView | null;
  explanation?: ReactNode;
  correctIndex?: number;
}

/**
 * 확인 문제를 한 번에 하나씩 보여 준다. 처음에는 아직 맞히지 못한 첫 문제를 보여 주고,
 * 맞히면 해설을 읽은 뒤 「다음 문제」로 넘어간다. 위의 번호 막대로 어느 문제든 자유롭게 오갈 수 있다.
 */
export default function CheckSequence({
  lessonId,
  items,
  completed,
  summaryMessage,
  summaryAction,
}: {
  lessonId: string;
  items: CheckItem[];
  /** 이미 「레슨 완료」를 누른 레슨인지(레거시 화면 호환) */
  completed: boolean;
  /** 모든 문제를 맞혔을 때 요약 화면에 표시할 안내 문구 */
  summaryMessage?: string;
  /** 모든 문제를 맞혔을 때 요약 화면에 보여 줄 다음 행동 버튼 */
  summaryAction?: ReactNode;
}) {
  const statuses = useProgressStatuses();
  const isSolved = (it: CheckItem | undefined) => !!it && (statuses?.[checkKey(lessonId, it.itemKey)]?.done ?? !!it.state?.correct);
  const firstUnsolved = items.findIndex((it) => !isSolved(it));
  const allSolved = firstUnsolved === -1;
  // 다 맞힌 레슨에 다시 들어오면 요약부터 보여 준다(items.length = 요약 화면).
  const [index, setIndex] = useState(allSolved ? items.length : firstUnsolved);
  const nextRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLParagraphElement>(null);
  const current = items[index];
  const currentSolved = isSolved(current);
  const solvedCount = items.filter(isSolved).length;

  // 방금 맞혔으면 키보드 사용자가 바로 다음으로 갈 수 있게 버튼으로 초점을 옮긴다.
  const wasSolved = useRef(currentSolved);
  useEffect(() => {
    if (currentSolved && !wasSolved.current) nextRef.current?.focus();
    wasSolved.current = currentSolved;
  }, [currentSolved, index]);

  const go = (i: number) => {
    setIndex(i);
    wasSolved.current = isSolved(items[i]);
    headingRef.current?.focus();
  };

  // 다음으로: 뒤쪽에서 아직 못 푼 문제 → 앞쪽에서 못 푼 문제 → 모두 맞혔으면 요약
  const nextTarget = () => {
    const after = items.findIndex((it, i) => i > index && !isSolved(it));
    if (after !== -1) return after;
    const before = items.findIndex((it) => !isSolved(it));
    return before === -1 ? items.length : before;
  };

  if (items.length === 0) return null;

  return (
    <div>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <p ref={headingRef} tabIndex={-1} className="text-xs font-medium tabular-nums text-ink-muted outline-none" aria-live="polite">
          {index < items.length ? (
            <>
              <span className="font-semibold text-ink">문제 {index + 1}</span>
              <span className="mx-1 opacity-40">/</span>
              <span>{items.length}</span>
            </>
          ) : (
            <span className="font-semibold text-ink">완료</span>
          )}
          <span className="ml-2.5">· {solvedCount}/{items.length} 정답</span>
        </p>
        <ol className="flex flex-wrap items-center gap-1" aria-label="확인 문제 목록">
          {items.map((it, i) => {
            const solved = isSolved(it);
            const active = i === index;
            return (
              <li key={it.itemKey}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={active ? "step" : undefined}
                  aria-label={`문제 ${i + 1}${solved ? " (맞힘)" : ""}`}
                  className={`grid h-6 w-6 place-items-center rounded-full font-mono text-[11px] tabular-nums transition ${
                    active
                      ? "bg-[var(--inverse-bg)] font-semibold text-[var(--inverse-fg)]"
                      : solved
                        ? "bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] text-[var(--status-good)] hover:opacity-80"
                        : "bg-[var(--surface-card-2)] text-ink-muted hover:text-ink"
                  }`}
                >
                  {solved && !active ? <Icon name="check" size={11} strokeWidth={2.3} /> : i + 1}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {index < items.length ? (
        <>
          <CheckQuestion
            key={current.itemKey}
            lessonId={lessonId}
            itemKey={current.itemKey}
            index={index}
            question={current.question}
            choices={current.choices}
            state={current.state}
            explanation={current.explanation}
            correctIndex={current.correctIndex}
          />
          <div className="mt-3.5 flex items-center justify-between gap-3">
            {index > 0 ? (
              <button type="button" onClick={() => go(index - 1)} className="btn btn-ghost btn-sm -ml-2.5 text-xs">
                <Icon name="arrowLeft" size={14} />
                이전 문제
              </button>
            ) : (
              <span />
            )}
            {currentSolved && (
              <button
                ref={nextRef}
                type="button"
                onClick={() => go(nextTarget())}
                className="btn btn-primary btn-sm"
              >
                {items.some((it, i) => i !== index && !isSolved(it)) ? "다음 문제" : "결과 보기"}
                <Icon name="arrowRight" size={14} />
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6" aria-live="polite">
          {allSolved ? (
            <>
              <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[color-mix(in_srgb,var(--status-good)_14%,transparent)] text-[var(--status-good)]">
                  <Icon name="check" size={13} strokeWidth={2.2} />
                </span>
                확인 문제 {items.length}개를 모두 맞혔습니다
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                {summaryMessage ?? (completed ? "완료한 레슨입니다." : "아래의 레슨 완료를 눌러 마무리하십시오.")}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {summaryAction}
                <button type="button" onClick={() => go(0)} className="btn btn-ghost btn-sm text-xs">
                  1번부터 다시 보기
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="font-semibold text-ink">
                {items.length}문제 중 {solvedCount}문제를 맞혔습니다
              </p>
              <button type="button" onClick={() => go(firstUnsolved)} className="btn btn-primary btn-sm mt-4">
                남은 문제 풀기
                <Icon name="arrowRight" size={14} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
