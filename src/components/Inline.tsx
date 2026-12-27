/** @jsxImportSource react */
import { Fragment, type ReactNode } from "react";
import Link from "@/components/Link";
import { renderInline } from "@/content/markdown";
import { breakable } from "@/lib/codeShape";
import { renderMath } from "@/lib/katex";

/** 명령의 옵션(-o, --force). 붙임표와 이름 사이에서 줄이 바뀌면 다른 뜻으로 읽히므로 묶어 둔다. */
const OPTION = /(^|\s)(-{1,2}[A-Za-z][\w-]*=?)/;

/** 긴 이름과 주소에 줄을 바꿀 자리를 넣는다. 보이지 않는 문자가 아니라 태그라서 복사한 글에는 섞이지 않는다. */
const withBreaks = (text: string): ReactNode => {
  const parts = breakable(text);
  return parts.length === 1
    ? text
    : parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {part}
        </Fragment>
      ));
};

/**
 * 한 줄 글(굵게·기울임·링크·수식·코드). 이것만 쓰는 화면이 코드 셀과 실험의 스크립트를 받지 않도록 MarkdownBlocks와 나누어 둔다.
 * cell: 표의 칸처럼 좁은 자리에 쓰는 글. 긴 이름과 주소도 읽기 쉬운 자리에서 줄이 바뀐다.
 */
export default function Inline({ text, cell = false }: { text: string; cell?: boolean }) {
  const parts = renderInline(text);
  return (
    <>
      {parts.map((p, i) => {
        if (typeof p === "string") return <span key={i}>{cell ? withBreaks(p) : p}</span>;
        if ("bold" in p) return <strong key={i} className="font-semibold text-ink"><Inline text={p.bold} cell={cell} /></strong>;
        if ("italic" in p) return <em key={i}>{p.italic}</em>;
        if ("link" in p && p.href.startsWith("/"))
          return (
            <Link
              key={i}
              href={p.href}
              className="font-medium text-[var(--accent)] underline decoration-[color-mix(in_srgb,var(--accent)_35%,transparent)] underline-offset-4 transition hover:decoration-[var(--accent)]"
            >
              {p.link}
            </Link>
          );
        if ("link" in p)
          return (
            <a
              key={i}
              href={p.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--accent)] underline decoration-[color-mix(in_srgb,var(--accent)_35%,transparent)] underline-offset-4 transition hover:decoration-[var(--accent)]"
            >
              {p.link}
            </a>
          );
        if ("math" in p) return <span key={i} dangerouslySetInnerHTML={{ __html: renderMath(p.math, false) }} />;
        return (
          <code
            key={i}
            className="rounded-md bg-[var(--surface-card-2)] px-1.5 py-0.5 font-mono text-[0.86em] text-ink"
          >
            {p.code.split(OPTION).map((part, j) =>
              j % 3 === 2 ? (
                <Fragment key={j}>
                  <span className="whitespace-nowrap">{part}</span>
                  {part.endsWith("=") && <wbr />}
                </Fragment>
              ) : (
                <Fragment key={j}>{cell ? withBreaks(part) : part}</Fragment>
              ),
            )}
          </code>
        );
      })}
    </>
  );
}
