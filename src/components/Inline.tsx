import Link from "@/components/Link";
import { renderInline } from "@/content/markdown";
import { renderMath } from "@/lib/katex";

/** 한 줄 글(굵게·기울임·링크·수식·코드). 이것만 쓰는 화면이 코드 셀과 실험의 스크립트를 받지 않도록 MarkdownBlocks와 나누어 둔다. */
export default function Inline({ text }: { text: string }) {
  const parts = renderInline(text);
  return (
    <>
      {parts.map((p, i) => {
        if (typeof p === "string") return <span key={i}>{p}</span>;
        if ("bold" in p) return <strong key={i} className="font-semibold text-ink"><Inline text={p.bold} /></strong>;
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
            {p.code}
          </code>
        );
      })}
    </>
  );
}
