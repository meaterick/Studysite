"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import type { CodeLang } from "@/content/types";
import { cProgramNeeds } from "@/lib/cHarness";

const MAX_ROWS = 8;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex items-start gap-3 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2.5">
      <span className="w-14 shrink-0 text-[11px] leading-[1.45rem] text-ink-muted">{label}</span>
      {children}
    </label>
  );
}

const FIELD = "min-w-0 flex-1 bg-transparent font-mono text-[13px] leading-[1.45rem] text-ink outline-none placeholder:text-ink-muted";

/** 편집하기 전의 코드 블록 아래에 보이는 입력 */
export function StaticProgramInput({ text }: { text: string }) {
  return (
    <Row label="입력">
      <pre className={`${FIELD} whitespace-pre-wrap break-words`}>{text}</pre>
    </Row>
  );
}

/** 프로그램이 키보드에서 읽을 글과 명령줄 인자. 코드가 그것을 쓸 때만 칸이 나오고 실행에 넘어간다. */
export function useProgramInput(lang: CodeLang, code: string, initialInput = "", initialArgs = "") {
  const [input, setInput] = useState(initialInput);
  const [args, setArgs] = useState(initialArgs);
  const needs = lang === "c" ? cProgramNeeds(code) : { input: false, args: false };
  return { needs, input, setInput, args, setArgs, options: { input: needs.input ? input : "", args: needs.args ? args : "" } };
}

/** 실행하기 전에 미리 적는 칸. 실행하면 터미널에서 친 것처럼 프로그램이 한 줄씩 읽어 간다. */
export default function ProgramInput({ program, onRun }: { program: ReturnType<typeof useProgramInput>; onRun: () => void }) {
  const { needs, input, setInput, args, setArgs } = program;
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || !(event.shiftKey || event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    onRun();
  };
  return (
    <>
      {needs.args && (
        <Row label="명령줄 인자">
          <input value={args} onChange={(e) => setArgs(e.target.value)} onKeyDown={onKeyDown} spellCheck={false} autoCapitalize="off" placeholder="공백으로 구분해 입력합니다" className={FIELD} />
        </Row>
      )}
      {needs.input && (
        <Row label="입력">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={Math.min(Math.max(input.split("\n").length, 1), MAX_ROWS)}
            spellCheck={false}
            autoCapitalize="off"
            placeholder="프로그램이 읽을 값"
            className={`${FIELD} resize-none`}
          />
        </Row>
      )}
    </>
  );
}
