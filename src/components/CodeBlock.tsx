import type { CSSProperties, ReactNode } from "react";
import { columnsOf, keepsColumns, keepsShape } from "@/lib/codeShape";
import { highlightCode, type TokenKind } from "@/lib/highlight";
import CopyButton from "./CopyButton";
import Raw from "./Raw";

const TOKEN_CLASS: Record<TokenKind, string> = {
  keyword: "text-[var(--syn-keyword)]",
  string: "text-[var(--syn-string)]",
  comment: "italic text-[var(--syn-comment)]",
  number: "text-[var(--syn-number)]",
  call: "text-[var(--syn-call)]",
  decorator: "text-[var(--syn-builtin)]",
  builtin: "text-[var(--syn-builtin)]",
  plain: "",
};

const LANG_LABEL: Record<string, string> = {
  python: "Python",
  py: "Python",
  "python-colab": "Python · 참고 코드 (Colab 등 외부 환경에서 실행)",
  bash: "Bash",
  sh: "Shell",
  shell: "Shell",
  javascript: "JavaScript",
  js: "JavaScript",
  html: "HTML",
  css: "CSS",
  http: "HTTP",
  json: "JSON",
  typescript: "TypeScript",
  ts: "TypeScript",
  c: "C (참고 코드)",
  "c-run": "C",
  cpp: "C++",
  verilog: "Verilog",
  asm: "RISC-V 어셈블리",
  text: "Text",
  // 본문에서 바로 위 코드 셀을 실행했을 때 나오는 출력을 보여 준다(실행되지 않는 블록).
  output: "실행 결과",
  stdin: "입력",
};

/** 코드가 아닌 글. 휴대폰에서도 줄을 맞춘 것은 줄을 바꾸지 않는다. */
const PROSE = new Set([undefined, "text", "output", "stdin"]);
/** 320px 폭의 휴대폰에서 한 줄에 다 들어가는 칸 수 */
const PHONE_COLUMNS = 30;
/** 컴파일러가 바로 윗줄 코드의 어느 위치인지 나타낸 줄(예: "~~   ^~~~") */
const CARET = /^\s*[~^][~^\s]*$/;

export default function CodeBlock({
  lang,
  code,
  action,
  label,
  footer,
  bare = false,
}: {
  lang?: string;
  code: string;
  action?: ReactNode;
  /** 머리글의 언어 표시 대신 쓸 문구 */
  label?: ReactNode;
  /** 코드 아래, 같은 테두리 안에 넣을 것 */
  footer?: ReactNode;
  /** 테두리·머리글 없이 코드만(다른 코드 상자 안에 넣을 때) */
  bare?: boolean;
}) {
  const lines = highlightCode(code, lang);
  const showLineNumbers = lines.length > 3;
  // 문장으로 된 출력은 폭에 맞춰 줄을 바꾼다. 줄을 맞춘 출력은 모양이 무너지므로 코드처럼 옆으로 넘겨 본다.
  // 컴파일러의 메시지에서 코드와 그 아래의 위치 표시도 줄을 바꾸지 않는다.
  const rows = code.split("\n");
  const quoted = rows.map((row, i) => CARET.test(row) || CARET.test(rows[i + 1] ?? ""));
  const wrap = lang === "output" && !rows.some((row, i) => !quoted[i] && keepsColumns(row));
  // 휴대폰에서는 코드도 줄을 바꾼다(globals.css의 .code-wrap). 코드 상자 열에 아홉이 화면보다 넓어, 옆으로 넘기지 않고는 설명을 읽을 수 없다.
  const phoneWrap = !PROSE.has(lang) || !rows.some((row, i) => !quoted[i] && keepsShape(row));
  const body = (
    <pre className={`overflow-x-auto py-4 text-[13px] leading-[1.7] ${phoneWrap ? "code-wrap" : ""}`}>
      <code className="block font-mono text-ink">
        {lines.map((tokens, i) => (
          <div key={i} className="flex px-4">
            {showLineNumbers && (
              <span className="mr-5 shrink-0 select-none text-right text-ink-muted opacity-60 max-sm:mr-3" style={{ minWidth: "1.6em" }}>
                {i + 1}
              </span>
            )}
            <span
              className={quoted[i] ? "whitespace-pre" : wrap ? "min-w-0 whitespace-pre-wrap break-keep break-words" : "code-line whitespace-pre"}
              style={phoneWrap && columnsOf(rows[i]) > PHONE_COLUMNS ? ({ "--hang": `${rows[i].search(/\S|$/) + 2}ch` } as CSSProperties) : undefined}
            >
              {/* 빈 줄을 보이지 않는 문자로 채우면, 글을 골라 복사한 코드에 그 문자가 섞여 실행되지 않는다. */}
              {tokens.length === 0 && <br />}
              {tokens.map((t, j) => (
                // 코드 뒤에 붙은 설명은 휴대폰에서 자리가 모자라면 통째로 다음 줄로 내린다.
                <span key={j} className={`${TOKEN_CLASS[t.kind]}${t.kind === "comment" && tokens.slice(0, j).some((before) => before.text.trim()) ? " code-note" : ""}` || undefined}>
                  <Raw text={t.text} />
                </span>
              ))}
            </span>
          </div>
        ))}
      </code>
    </pre>
  );
  if (bare) return body;

  return (
    <div className="not-prose bleed overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-1.5 max-sm:py-1 max-sm:pr-2">
        <span className="font-mono text-2xs text-ink-muted">{label ?? (lang ? LANG_LABEL[lang.toLowerCase()] ?? lang : "Code")}</span>
        <div className="flex items-center gap-1.5">
          <CopyButton text={code} />
          {action}
        </div>
      </div>
      {body}
      {footer}
    </div>
  );
}
