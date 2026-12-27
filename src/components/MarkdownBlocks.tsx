import type { CSSProperties } from "react";
import Image from "next/image";
import type { Block, CodeLang } from "@/content/types";
import { RUNNABLE_CELLS, parseMarkdown, renderInline } from "@/content/markdown";
import { DIAGRAMS } from "@/components/diagrams";
import CodeBlock from "@/components/CodeBlock";
import Inline from "@/components/Inline";
import LazyCodeCell from "@/components/LazyCodeCell";
import PageCell from "@/components/PageCell";
import { breakable, columnsOf } from "@/lib/codeShape";
import { renderMath } from "@/lib/katex";

export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\w\s가-힣-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

// 본문 상자: 색은 제목 글자와 아주 옅은 바탕에만 쓴다. 인용(quote)은 왼쪽 가는 선만 둔다.
const CALLOUT_STYLE: Record<string, { tone: string; icon: string }> = {
  info: { tone: "var(--accent)", icon: "정보" },
  warn: { tone: "var(--status-serious)", icon: "주의" },
  example: { tone: "var(--tier-supplement)", icon: "예제" },
  quote: { tone: "var(--border-strong)", icon: "" },
  tip: { tone: "var(--status-good)", icon: "참고 사항" },
  task: { tone: "var(--tier-advanced)", icon: "실습 안내" },
};

/** 휴대폰에서 표의 한 열에 두는 글의 폭(px). 이보다 긴 글은 줄을 바꾼다. */
const PHONE_COLUMN = 108;
/** 끊지 않는 낱말의 폭(px). globals.css의 .lesson-table이 이보다 긴 낱말만 끊는다. */
const PHONE_WORD = 170;
/** 이보다 좁은 표는 휴대폰 폭에 맞춰 줄인다. 조금 모자란다고 옆으로 넘기게 하지 않는다. */
const PHONE_TABLE = 430;

/** 수식에서 화면에 보이는 글자만 남긴다. 줄을 긋거나 글꼴을 정하는 명령은 빼고, 기호를 나타내는 명령은 한 글자로 센다. */
const mathText = (math: string) =>
  math
    .replace(/\\(mathrm|mathbb|text|overline|hat|bar|frac)\b/g, "")
    .replace(/\\(log|ln|max|cos|tanh)\b/g, "$1")
    .replace(/\\[a-zA-Z]+/g, "x")
    .replace(/\\.|[{}^_\s]/g, "");

/** 칸의 글이 차지하는 폭(px)과 그 안에서 가장 긴 낱말의 폭(px). 서식 기호와 링크 주소는 세지 않고, 수식은 글자가 넓은 만큼 더 센다. */
function measure(source: string): { all: number; word: number } {
  let all = 0;
  let word = 0;
  const add = (text: string, size: number) => {
    all += columnsOf(text) * size;
    for (const piece of breakable(text).flatMap((part) => part.split(/\s+/))) word = Math.max(word, columnsOf(piece) * size);
  };
  for (const p of renderInline(source)) {
    if (typeof p === "string") add(p, 8.4);
    else if ("math" in p) all += columnsOf(mathText(p.math)) * 11; // 수식은 연산 기호에서 줄이 바뀐다.
    else if ("bold" in p) {
      const inner = measure(p.bold);
      all += inner.all;
      word = Math.max(word, inner.word);
    } else add("italic" in p ? p.italic : "link" in p ? p.link : p.code, 8.4);
  }
  return { all, word };
}

/** 휴대폰에서 글이 한두 자씩 끊기지 않고 읽히는 표의 폭(px). 화면보다 넓으면 옆으로 넘겨 본다. */
function phoneTableWidth(headers: string[], rows: string[][]): number {
  const widths = headers.map((h, c) => {
    const cells = [h, ...rows.map((row) => row[c] ?? "")].map(measure);
    const [all, word] = [Math.max(...cells.map((x) => x.all)), Math.max(...cells.map((x) => x.word))];
    return Math.max(Math.min(all, PHONE_COLUMN), Math.min(word, PHONE_WORD));
  });
  return Math.round(widths.reduce((sum, w) => sum + w + 20, 0));
}

export function BlocksRenderer({
  blocks,
  docKey,
  interactiveCode = false,
}: {
  blocks: Block[];
  /** 코드 셀 저장 키(IndexedDB)를 만드는 데 쓰이는 이 문서의 고유 식별자 */
  docKey?: string;
  /** true면 python, c-run, js-run, html-run 코드 블록을 정적 텍스트가 아니라 실행 가능한 셀로 렌더링 */
  interactiveCode?: boolean;
}) {
  // 언어마다 따로 세어, 한 언어의 셀을 더해도 다른 언어 셀의 저장 키가 밀리지 않게 한다.
  const ordinals: Partial<Record<CodeLang, number>> = {};
  return (
    <div className="prose-week max-w-none space-y-5 text-ink-body">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "heading": {
            const id = b.id ?? slugify(b.text);
            const Tag = b.level === 2 ? "h2" : "h3";
            return (
              <Tag
                key={i}
                id={id}
                className={
                  b.level === 2
                    ? "scroll-mt-24 pt-8 text-[1.375rem] font-bold leading-snug tracking-[-0.03em] text-ink first:pt-0"
                    : "scroll-mt-24 pt-3 text-[1.0625rem] font-semibold leading-snug tracking-[-0.02em] text-ink"
                }
              >
                <Inline text={b.text} />
              </Tag>
            );
          }
          case "paragraph":
            return (
              <p key={i} className="text-base leading-[1.85]">
                <Inline text={b.text} />
              </p>
            );
          case "list":
            return b.ordered ? (
              <ol key={i} start={b.start} className={`list-decimal space-y-2 pl-5 text-base leading-[1.8] marker:text-ink-muted ${b.nested ? "ml-5" : ""}`}>
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Inline text={it} />
                  </li>
                ))}
              </ol>
            ) : (
              <ul key={i} className={`list-disc space-y-2 pl-5 text-base leading-[1.8] marker:text-ink-muted ${b.nested ? "ml-5" : ""}`}>
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Inline text={it} />
                  </li>
                ))}
              </ul>
            );
          case "table": {
            const width = phoneTableWidth(b.headers, b.rows);
            const wide = width > PHONE_TABLE;
            return (
              <div key={i} data-wide={wide || undefined} className="not-prose bleed scroll-x rounded-xl border border-[var(--border-hairline)]">
                <table
                  className={`lesson-table w-full border-collapse text-sm leading-relaxed ${wide ? "max-sm:min-w-[var(--table)]" : ""}`}
                  style={wide ? ({ "--table": `${width}px` } as CSSProperties) : undefined}
                >
                  <thead>
                    <tr className="bg-[var(--surface-card-2)]">
                      {b.headers.map((h, j) => (
                        <th key={j} className="px-4 py-2.5 text-left text-[13px] font-semibold text-ink max-sm:px-2.5 max-sm:first:pl-4 max-sm:last:pr-4">
                          <Inline text={h} cell />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) => (
                          <td key={c} className="border-t border-[var(--border-hairline)] px-4 py-3 align-top max-sm:px-2.5 max-sm:py-2.5 max-sm:first:pl-4 max-sm:last:pr-4">
                            <Inline text={cell} cell />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          case "code": {
            const lang = interactiveCode && b.lang ? RUNNABLE_CELLS[b.lang.toLowerCase()] : undefined;
            // 실행하는 셀 바로 아래의 입력은 그 셀의 입력 칸이 된다.
            const before = blocks[i - 1];
            if (b.lang === "stdin" && interactiveCode && before?.type === "code" && RUNNABLE_CELLS[before.lang ?? ""]) return null;
            if (!lang) return <CodeBlock key={i} lang={b.lang} code={b.code} />;

            const ordinal = ordinals[lang] ?? 0;
            ordinals[lang] = ordinal + 1;
            // Python 셀은 언어를 구분하기 전부터 번호만으로 저장했다.
            const cellId = `${docKey ?? "doc"}:${lang === "python" ? "" : lang}${ordinal}`;
            const after = blocks[i + 1];
            const stdin = after?.type === "code" && after.lang === "stdin" ? after.code : undefined;
            return lang === "html" ? (
              <PageCell key={i} cellId={cellId} starterCode={b.code} />
            ) : (
              <LazyCodeCell key={i} cellId={cellId} starterCode={b.code} stdin={stdin} lang={lang} />
            );
          }
          case "formula":
            return (
              <div
                key={i}
                className="not-prose bleed overflow-x-auto overscroll-x-contain rounded-xl bg-[var(--surface-card-2)] px-5 py-4 text-center max-sm:px-4"
              >
                <pre className="inline-block whitespace-pre text-left font-mono text-[13px] leading-relaxed text-ink">
                  {b.code}
                </pre>
              </div>
            );
          case "math":
            return (
              <div
                key={i}
                className="not-prose bleed scroll-x rounded-xl border border-[var(--border-hairline)] px-4 py-6 text-center max-sm:py-3.5"
                dangerouslySetInnerHTML={{ __html: renderMath(b.tex, true) }}
              />
            );
          case "image":
            return (
              <figure key={i} className="not-prose bleed my-8 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-card">
                {/* 투명 배경 그림(검은 선의 SVG 등)이 어두운 테마에서도 보이도록 흰 바탕 위에 그린다. */}
                <div className="bg-white">
                  <Image
                    src={b.src}
                    alt={b.alt}
                    width={b.width}
                    height={b.height}
                    className="mx-auto w-full bg-white"
                    style={b.maxWidth ? { maxWidth: b.maxWidth } : undefined}
                    sizes={b.maxWidth ? `${b.maxWidth}px` : "(max-width: 768px) 100vw, 768px"}
                  />
                </div>
                {(b.caption || b.credit) && (
                  <figcaption className="border-t border-[var(--border-hairline)] px-4 py-3 text-[13px] text-ink-secondary">
                    {b.caption}
                    {b.credit && <span className="ml-2 text-ink-muted">— {b.credit}</span>}
                  </figcaption>
                )}
              </figure>
            );
          case "callout": {
            const style = CALLOUT_STYLE[b.tone];
            const quote = b.tone === "quote";
            return (
              <div
                key={i}
                className={quote ? "not-prose no-bleed border-l-2 border-[var(--border-strong)] py-1 pl-5 text-[15px] max-sm:pl-4" : "not-prose page-x-4 rounded-xl px-5 py-4 text-[15px] max-sm:px-4 max-sm:py-3.5"}
                style={
                  quote
                    ? undefined
                    : {
                        background: `color-mix(in srgb, ${style.tone} 6%, var(--surface-card))`,
                        border: `1px solid color-mix(in srgb, ${style.tone} 18%, transparent)`,
                      }
                }
              >
                {(b.title || style.icon) && (
                  <p className="mb-1.5 text-xs font-semibold" style={{ color: quote ? "var(--text-muted)" : style.tone }}>
                    {b.title ? <Inline text={b.title} /> : style.icon}
                  </p>
                )}
                {b.blocks.length === 1 && b.blocks[0].type === "paragraph" ? (
                  <p className="leading-[1.8] text-ink-body">
                    <Inline text={b.text} />
                  </p>
                ) : (
                  // 표·목록·여러 문단이 든 상자: 본문 블록을 그대로 그린다(상자 안의 코드는 실행 셀이 아닌 정적 블록).
                  <BlocksRenderer blocks={b.blocks} docKey={docKey ? `${docKey}:box${i}` : undefined} />
                )}
              </div>
            );
          }
          case "diagram": {
            const Diagram = DIAGRAMS[b.id];
            if (!Diagram) return null;
            return <Diagram key={i} />;
          }
          default:
            return null;
        }
      })}
    </div>
  );
}

/** 문항·해설용: 한 줄 글은 Inline으로, 여러 줄 글(코드 블록·목록 포함)은 블록으로 렌더링한다. */
export function RichText({ text }: { text: string }) {
  return text.includes("\n") ? <BlocksRenderer blocks={parseMarkdown(text)} /> : <Inline text={text} />;
}
