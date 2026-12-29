import type { Block, CalloutTone, CodeLang } from "./types";

// A small, purpose-built markdown parser for this site's content files.
// It supports exactly the subset the content authors use: headings (## and ###),
// paragraphs with bold and inline-code spans, unordered/ordered lists,
// GFM-style tables, fenced code blocks, "formula" fences for math/derivation
// display, tone-labelled callout containers, and a diagram marker line that
// maps to a React diagram component.
// 콘텐츠는 빌드에 포함된 상수 문자열이라 같은 입력은 항상 같은 결과를 낸다.
// 페이지가 동적 렌더링되더라도(로그인 상태 확인 때문에) 매 요청마다 정규식
// 파싱을 반복하지 않도록, 서버 프로세스가 떠 있는 동안 결과를 재사용한다.
// 다른 언어의 글까지 쌓이지 않게 개수를 정해 두고, 넘치면 오래된 것부터 지운다.
const parseCache = new Map<string, Block[]>();
const CACHED_TEXTS = 3000;

export function parseMarkdown(source: string): Block[] {
  const cached = parseCache.get(source);
  if (cached) return cached;
  const blocks = parseMarkdownUncached(source);
  parseCache.set(source, blocks);
  if (parseCache.size > CACHED_TEXTS) parseCache.delete(parseCache.keys().next().value!);
  return blocks;
}

/** 제목의 위치 이름. 제목에 {#이름}을 적지 않았을 때 쓴다. */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\w\s가-힣-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

/**
 * 본문에서 편집·실행할 수 있는 코드 블록의 언어 표시. ```c는 하드웨어나 커널이 있어야 도는 참고 코드라 실행하지 않고,
 * ```html·```css·```js도 읽기만 하는 조각이다. html-run은 HTML 조각 하나를 화면과 함께 보여 준다.
 */
export const RUNNABLE_CELLS: Record<string, CodeLang | undefined> = { python: "python", py: "python", "c-run": "c", "js-run": "javascript", "html-run": "html" };

const isIndented = (line: string) => /^(?: {2,}|\t)/.test(line);

export function parseMarkdownUncached(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];

  let i = 0;
  let paragraphBuf: string[] = [];

  const flushParagraph = () => {
    if (paragraphBuf.length > 0) {
      const text = paragraphBuf.join(" ").trim();
      if (text) blocks.push({ type: "paragraph", text });
      paragraphBuf = [];
    }
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === "") {
      flushParagraph();
      i++;
      continue;
    }


    // Diagram marker
    const diagramMatch = trimmed.match(/^\[\[diagram:([a-z0-9-]+)\]\]$/i);
    if (diagramMatch) {
      flushParagraph();
      blocks.push({ type: "diagram", id: diagramMatch[1] });
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(##|###)\s+(.*)$/);
    if (headingMatch) {
      flushParagraph();
      // `## 제목 {#section-id}` — 명시적 id(단계 식별자)를 붙일 수 있다
      const idMatch = headingMatch[2].match(/^(.*?)\s*\{#([a-z0-9-]+)\}\s*$/i);
      blocks.push({
        type: "heading",
        level: headingMatch[1].length === 2 ? 2 : 3,
        text: (idMatch ? idMatch[1] : headingMatch[2]).trim(),
        ...(idMatch ? { id: idMatch[2] } : {}),
      });
      i++;
      continue;
    }

    // Fenced blocks: ```lang, ```formula
    const fenceMatch = trimmed.match(/^```([\w-]*)$/);
    if (fenceMatch) {
      flushParagraph();
      const lang = fenceMatch[1];
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== "```") {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      const code = codeLines.join("\n");
      if (lang === "formula") {
        blocks.push({ type: "formula", code });
      } else if (lang === "math") {
        blocks.push({ type: "math", tex: code });
      } else if (lang === "image") {
        const fields: Record<string, string> = {};
        for (const l of codeLines) {
          const idx = l.indexOf(":");
          if (idx === -1) continue;
          fields[l.slice(0, idx).trim()] = l.slice(idx + 1).trim();
        }
        if (fields.src && fields.alt && fields.width && fields.height) {
          blocks.push({
            type: "image",
            src: fields.src,
            alt: fields.alt,
            caption: fields.caption,
            credit: fields.credit,
            width: Number(fields.width),
            height: Number(fields.height),
            // 선택: 표시 최대 폭(px). 세로로 긴 그래프처럼 본문 폭 전체로 늘리면 지나치게 커지는 그림에 쓴다.
            ...(fields.maxWidth ? { maxWidth: Number(fields.maxWidth) } : {}),
          });
        }
      } else {
        blocks.push({ type: "code", lang: lang || undefined, code });
      }
      continue;
    }

    // Display math: $$ ... $$ (한 줄 또는 여러 줄). ```math 펜스와 같은 블록이 된다.
    if (trimmed.startsWith("$$")) {
      flushParagraph();
      const texLines: string[] = [];
      let rest = trimmed.slice(2);
      while (!rest.trimEnd().endsWith("$$") && i + 1 < lines.length) {
        texLines.push(rest);
        i++;
        rest = lines[i].trim();
      }
      texLines.push(rest.trimEnd().replace(/\$\$$/, ""));
      i++;
      blocks.push({ type: "math", tex: texLines.join("\n").trim() });
      continue;
    }

    // Callout containers: :::tone Title
    const calloutMatch = trimmed.match(/^:::(info|warn|example|quote|tip|task)\s*(.*)$/);
    if (calloutMatch) {
      flushParagraph();
      const tone = calloutMatch[1] as CalloutTone;
      const title = calloutMatch[2].trim() || undefined;
      const bodyLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ":::") {
        bodyLines.push(lines[i]);
        i++;
      }
      i++; // skip closing :::
      blocks.push({
        type: "callout",
        tone,
        title,
        text: bodyLines.join(" ").trim(),
        // 상자 안에서도 표·목록·코드·수식·여러 문단을 쓸 수 있게 본문을 다시 블록으로 해석한다.
        blocks: parseMarkdownUncached(bodyLines.join("\n")),
      });
      continue;
    }

    // Tables: consecutive lines starting with |
    if (trimmed.startsWith("|")) {
      flushParagraph();
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      // 칸 안의 글자 |는 \|로 쓴다(예: 집합의 합집합 연산자).
      const rows = tableLines.map((l) =>
        l
          .replace(/^\|/, "")
          .replace(/(?<!\\)\|$/, "")
          .split(/(?<!\\)\|/)
          .map((c) => c.trim().replace(/\\\|/g, "|"))
      );
      const headers = rows[0] ?? [];
      // rows[1] is the separator (---|---), skip it
      const body = rows.slice(2);
      blocks.push({ type: "table", headers, rows: body });
      continue;
    }

    // Lists: unordered "- " or ordered "1. ". 두 칸 이상 들여 쓴 항목은 하위 목록으로 따로 묶는다.
    const isUnordered = /^-\s+/.test(trimmed);
    const isOrdered = /^\d+\.\s+/.test(trimmed);
    if (isUnordered || isOrdered) {
      flushParagraph();
      const nested = isIndented(line);
      const start = isOrdered ? parseInt(trimmed, 10) : 1;
      const items: string[] = [];
      while (i < lines.length && isIndented(lines[i]) === nested) {
        const t = lines[i].trim();
        if (isUnordered && /^-\s+/.test(t)) {
          items.push(t.replace(/^-\s+/, ""));
          i++;
        } else if (isOrdered && /^\d+\.\s+/.test(t)) {
          items.push(t.replace(/^\d+\.\s+/, ""));
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: "list", ordered: isOrdered, items, ...(start !== 1 && { start }), ...(nested && { nested }) });
      continue;
    }

    // Default: accumulate paragraph text
    paragraphBuf.push(trimmed);
    i++;
  }

  flushParagraph();
  return blocks;
}

/** 줄 안의 코드. 백틱이 들어 있는 코드는 백틱 두 개로 감싼다. */
export const INLINE_CODE = /``(?!`).+?(?<!`)``(?!`)|`[^`]+`/g;

export type InlineToken =
  | string
  | { bold: string }
  | { italic: string }
  | { code: string }
  | { math: string }
  | { link: string; href: string };

/**
 * Render simple inline markdown (**bold**, *italic*, `code`, $math$, [text](https://…), [text](/site/path)) into tokens.
 * 백틱이 들어 있는 코드(JavaScript의 템플릿 문자열)는 백틱 두 개로 감싼다: `` `${x}원` ``
 * 굵은 글 안의 코드와 수식에는 *가 들어갈 수 있다: **`2 ** 10`은 1024**
 * 사이트 안 주소(/로 시작)는 레슨 참조 [[lesson:id]]를 풀어 쓴 결과다(src/content/course.ts).
 * "//다른-사이트"·"/\다른-사이트"처럼 브라우저가 외부 주소로 읽는 형태는 링크로 만들지 않는다.
 */
export function renderInline(text: string): InlineToken[] {
  const parts: InlineToken[] = [];
  const regex =
    /(\*\*(?:``(?!`).+?(?<!`)``(?!`)|`[^`]+`|\$(?:(?!\*\*)[^$\n])+\$|[^*`$]|`(?![^`]+`)|\$(?!(?:(?!\*\*)[^$\n])+\$))+\*\*|``(?!`).+?(?<!`)``(?!`)|`[^`]+`|\$[^$\n]+\$|\[[^\]\n]+\]\((?:https?:\/\/|\/(?![\/\\]))[^)\s]*\)|\*(?=\S)[^*$\n]+?(?<=\S)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith("**")) parts.push({ bold: token.slice(2, -2) });
    else if (token.startsWith("*")) parts.push({ italic: token.slice(1, -1) });
    else if (token.startsWith("$")) parts.push({ math: token.slice(1, -1) });
    else if (token.startsWith("[")) {
      const close = token.indexOf("](");
      parts.push({ link: token.slice(1, close), href: token.slice(close + 2, -1) });
    } else if (token.startsWith("``")) parts.push({ code: token.slice(2, -2).replace(/^ (.*) $/, "$1") });
    else parts.push({ code: token.slice(1, -1) });
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}
