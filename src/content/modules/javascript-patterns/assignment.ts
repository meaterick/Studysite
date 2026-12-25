import { css, defineAssignment, html, js, md } from "../../kit";

/** HTML 글을 요소로 읽어 모양만 비교한다. 줄 사이의 빈칸이나 따옴표의 차이는 보지 않는다. */
const SHAPE = js`
const parse = (markup) => { const t = document.createElement("template"); t.innerHTML = markup; return t.content; };
const LOOSE = ["ul", "ol", "blockquote", "nav", "article"];
const read = (node) => node.nodeType === 3 ? node.data : [node.localName, ...children(node, LOOSE.includes(node.localName))];
const children = (node, loose) => Array.from(node.childNodes).filter((n) => !(loose && n.nodeType === 3 && n.data.trim() === "")).map(read);
const shape = (markup) => children(parse(markup), true);
const inlineShape = (markup) => children(parse("<p>" + markup + "</p>").firstChild, false);
`;

const BLOCKS = js`
const blocks = (source) => Array.from(readBlocks(source));
const p = (text) => ({ type: "paragraph", text });
const h = (level, text) => ({ type: "heading", level, text });
`;

export default defineAssignment({
  key: "js-markdown-converter",
  kind: "module",
  title: "마크다운 변환기",
  summary: md`
이 분야에서 배운 것을 묶어 마크다운으로 쓴 글을 HTML로 바꾸는 변환기를 만듭니다. 이 사이트의 본문도 같은 방법으로 화면에 나옵니다. 모든 파일을 합친 화면이 바로 아래에 나타나고, 왼쪽 칸에 글을 적으면 오른쪽에 바뀐 글이 보입니다.

**핵심** 단계 세 개(글 안의 표시, 덩어리 나누기, HTML과 차례)를 차례로 완료하면 쓸 수 있는 변환기가 됩니다. **보충** 단계에서 글의 통계를 더하고 설계를 설명합니다.

화면에 잇는 \`index.html\`, \`style.css\`, \`app.js\`는 완성되어 있으므로 고치지 않습니다. 작성할 것은 글을 받아 결과를 돌려주는 함수들입니다.
`,
  requirements: [
    "제목, 문단, 목록, 코드, 인용과 그 안의 굵게, 기울임, 코드, 링크가 알맞은 HTML로 바뀐다.",
    "글에 적은 태그는 글자로 보이고, `javascript:` 같은 주소는 링크가 되지 않는다.",
    "제목이 같아도 `id`가 겹치지 않고, 차례는 제목의 깊이대로 겹친다.",
    "모든 함수는 입력만 보고 결과를 돌려주며, 화면을 바꾸는 코드는 `app.js`에만 있다.",
    "모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "inline",
      title: "글 안의 표시",
      tier: "core",
      instructions: md`
\`inline.js\`에서 한 줄의 글을 다룹니다. 글을 바로 HTML로 바꾸지 않고, 먼저 **노드의 배열**로 바꾼 다음 HTML을 만듭니다.

**안전한 글과 주소**
- \`escapeHtml(text)\`: \`&\`, \`<\`, \`>\`, \`"\`, \`'\`를 차례로 \`&amp;\`, \`&lt;\`, \`&gt;\`, \`&quot;\`, \`&#39;\`로 바꿉니다. 이렇게 바꾼 글은 화면에 원래 글자로 보이고 태그가 되지 않습니다.
- \`safeHref(address)\`: \`https:\`, \`http:\`, \`mailto:\` 주소와 \`/guide\`, \`#top\` 같은 이 사이트 안의 주소이면 받은 그대로, 나머지는 \`null\`입니다. \`new URL(address, "https://example.com/").protocol\`로 확인합니다. 주소로 읽을 수 없으면 \`new URL\`이 오류를 던지며, 이때도 \`null\`입니다.

**노드로 바꾸기**: \`parseInline(text)\`는 앞에서부터 표시를 찾아 노드의 배열을 돌려줍니다([[lesson:js-regex]], [[lesson:js-recursion-trees]]).

| 적은 글 | 노드 |
| --- | --- |
| 보통 글 | \`{ type: "text", text: "보통 글" }\` |
| \`\` \`a*b\` \`\` | \`{ type: "code", text: "a*b" }\` |
| \`**굵게**\` | \`{ type: "strong", children: [노드…] }\` |
| \`*기울임*\` | \`{ type: "em", children: [노드…] }\` |
| \`[글](주소)\` | \`{ type: "link", href: "주소", children: [노드…] }\` |

- 굵게, 기울임, 링크의 안쪽 글도 같은 방법으로 바꿉니다. 코드의 안쪽은 바꾸지 않습니다. 기울임 안에 굵게를 넣은 글은 확인하지 않습니다.
- 별표의 바로 안쪽에 빈칸이 있으면 표시가 아닙니다. \`3 * 4 * 5\`는 보통 글입니다. 끝나지 않은 표시도 보통 글입니다.
- 링크의 주소에는 빈칸과 괄호가 없습니다. 이어지는 보통 글은 노드 하나이고, 빈 글은 빈 배열입니다.

**HTML과 글 만들기**
- \`inlineHtml(nodes)\`: \`<strong>\`, \`<em>\`, \`<code>\`, \`<a href="…">\`로 바꾼 HTML입니다. 안전하지 않은 주소의 링크는 안쪽 글만 남깁니다.
- \`inlineText(nodes)\`: 표시를 뺀 글자만 이은 글입니다. HTML이 아니므로 글자를 바꾸지 않습니다.
`,
      cells: [
        {
          kind: "code",
          id: "page-html",
          label: "index.html",
          lang: "html",
          starter: html`
<header class="bar">
  <strong>마크다운 변환기</strong>
  <span id="stats" role="status"></span>
</header>
<main class="panes">
  <div class="pane">
    <label for="source">마크다운</label>
    <textarea id="source" spellcheck="false"># 정렬 정리

배열을 **정렬**하는 방법을 적는다. 자세한 설명은 [MDN](https://developer.mozilla.org/ko/)에 있다.

## 수의 정렬

\`sort()\`는 글의 순서로 비교하므로 *비교 함수*를 넘긴다.

\`\`\`js
[10, 9, 1].sort((a, b) => a - b);
\`\`\`

## 주의할 것

1. 원본이 바뀐다.
2. 비교 함수는 참과 거짓이 아니라 수를 돌려준다.

> 원본을 지키려면 \`toSorted()\`를 쓴다.
</textarea>
  </div>
  <div class="pane">
    <nav id="toc" aria-label="차례"></nav>
    <article id="output"></article>
  </div>
</main>
`,
        },
        {
          kind: "code",
          id: "page-css",
          label: "style.css",
          lang: "css",
          starter: css`
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; color: #0f172a; background: #ffffff; font: 16px/1.6 system-ui, sans-serif; }
.bar { display: flex; flex-wrap: wrap; gap: 4px 16px; justify-content: space-between; padding: 10px 16px; border-bottom: 1px solid #cbd5e1; }
.panes { display: grid; gap: 16px; padding: 16px; }
.pane { min-width: 0; }
.pane label { display: block; margin-bottom: 4px; font-size: 0.875rem; }
#source { width: 100%; height: 22rem; padding: 10px; border: 1px solid #94a3b8; border-radius: 8px; font: 0.875rem/1.6 ui-monospace, monospace; resize: vertical; }
#toc:not(:empty) { margin-bottom: 12px; padding: 8px 12px; background: #f1f5f9; border-radius: 8px; font-size: 0.875rem; }
#toc ul { margin: 0; padding-left: 18px; }
#output { overflow-wrap: anywhere; }
#output h1, #output h2, #output h3 { margin: 16px 0 6px; line-height: 1.3; }
#output h1 { margin-top: 0; font-size: 1.5rem; }
#output h2 { font-size: 1.2rem; }
#output pre { padding: 10px 12px; overflow-x: auto; background: #f1f5f9; border-radius: 8px; }
#output code { font: 0.875em ui-monospace, monospace; }
#output blockquote { margin: 12px 0; padding-left: 12px; border-left: 4px solid #94a3b8; }

@media (min-width: 640px) {
  .panes { grid-template-columns: 1fr 1fr; }
}
`,
        },
        {
          kind: "code",
          id: "inline-code",
          label: "inline.js",
          lang: "javascript",
          starter: js`
function escapeHtml(text) {
  // TODO: 다섯 글자를 바꿉니다.
  return text;
}

function safeHref(address) {
  // TODO: 허용한 종류의 주소만 돌려줍니다.
  return address;
}

function parseInline(text) {
  // TODO: 표시를 찾아 노드로 바꿉니다.
  return [{ type: "text", text }];
}

function inlineHtml(nodes) {
  // TODO: 노드의 종류마다 HTML을 만들어 잇습니다.
  return "";
}

function inlineText(nodes) {
  // TODO: 글자만 잇습니다.
  return "";
}
`,
        },
      ],
    },
    {
      id: "blocks",
      title: "덩어리 나누기",
      tier: "core",
      instructions: md`
\`blocks.js\`의 \`readBlocks(source)\`는 글 전체를 줄로 나눠 읽으면서 **블록을 하나씩** 내보내는 제너레이터입니다([[lesson:js-iterators-generators]]).

| 줄의 모양 | 블록 |
| --- | --- |
| \`#\` 한 개~여섯 개, 빈칸, 글 | \`{ type: "heading", level: 1~6, text }\` |
| \`- 항목\`이 이어진 줄 | \`{ type: "list", ordered: false, items: ["항목", …] }\` |
| \`1. 항목\`처럼 번호로 시작하는 줄이 이어진 것 | \`{ type: "list", ordered: true, items: ["항목", …] }\` |
| 백틱 세 개로 시작하는 줄부터 백틱 세 개만 있는 줄까지 | \`{ type: "code", lang, text }\` |
| \`>\`로 시작하는 줄이 이어진 것 | \`{ type: "quote", blocks: [블록…] }\` |
| 그 밖의 줄이 이어진 것 | \`{ type: "paragraph", text }\` |

- 빈 줄(빈칸만 있는 줄도)은 블록을 끝내고, 스스로는 블록이 되지 않습니다.
- **제목**: \`#붙여 쓴 글\`처럼 빈칸이 없거나 \`#\`이 일곱 개 이상이면 문단입니다.
- **문단**: 줄마다 앞뒤 빈칸을 없애고 빈칸 하나로 잇습니다. 빈 줄이 없어도 다른 종류의 줄이 나오면 끝납니다.
- **목록**: \`- \`와 번호가 바뀌면 새 목록입니다.
- **코드**: 안의 줄은 빈 줄까지 그대로 두고 줄 바꿈으로 잇습니다. \`lang\`은 첫 줄의 백틱 뒤에 붙은 글이고, 없으면 빈 글입니다. 닫는 줄이 없으면 글의 끝까지입니다.
- **인용**: 줄마다 앞의 \`>\`와 그 뒤의 빈칸 하나를 떼고, **같은 함수로** 다시 읽습니다. 인용 안에 제목이나 목록, 다른 인용이 들어갈 수 있습니다.
- Windows에서 만든 글은 줄이 \`\r\n\`으로 끝납니다. 어느 쪽이든 결과가 같아야 합니다.
`,
      cells: [
        {
          kind: "code",
          id: "blocks-code",
          label: "blocks.js",
          lang: "javascript",
          starter: js`
function* readBlocks(source) {
  // TODO: 줄로 나누고, 줄의 모양에 따라 블록을 내보냅니다.
  yield { type: "paragraph", text: source };
}
`,
        },
      ],
    },
    {
      id: "render",
      title: "HTML과 차례 만들기",
      tier: "core",
      instructions: md`
\`render.js\`에서 앞의 두 단계를 이어 글 전체를 HTML로 바꾸고 차례를 만듭니다.

**제목의 이름표**: \`createSlugger()\`는 제목의 글을 받아 \`id\`를 돌려주는 함수를 만듭니다([[lesson:js-closures-this]], [[lesson:js-map-set]]).
- 소문자로 바꾸고, 글자·숫자·빈칸·\`-\`·\`_\`이 아닌 것을 지운 다음, 앞뒤 빈칸을 없애고 남은 빈칸의 묶음을 \`-\` 하나로 바꿉니다. \`C++ & C#\`은 \`c-c\`입니다. 남은 글자가 없으면 \`section\`입니다.
- 이미 준 이름이면 뒤에 \`-2\`, \`-3\`을 붙여 겹치지 않게 합니다.

**글 전체**: \`convert(source)\`는 \`{ html, toc }\`를 돌려줍니다.

| 블록 | HTML |
| --- | --- |
| 제목 | \`<h1 id="…">\`~\`<h6 id="…">\`. \`id\`는 표시를 뺀 글로 만듭니다. |
| 문단, 인용 | \`<p>\`, \`<blockquote>\` 안에 블록들 |
| 목록 | \`<ul>\`이나 \`<ol>\` 안에 \`<li>\` |
| 코드 | \`<pre><code class="language-js">\`. 언어가 없으면 \`class\`를 적지 않습니다. |

- 제목, 문단, 목록의 글에는 글 안의 표시가 적용되고, 코드에는 적용되지 않습니다.
- 글에서 온 값은 언어 이름까지 모두 \`escapeHtml\`을 거쳐 넣습니다.

**차례**([[lesson:js-recursion-trees]])
- \`buildToc(headings)\`: \`{ level, text, id }\`의 배열을 받아 \`{ level, text, id, children }\`이 겹친 배열로 바꿉니다. 제목은 자기보다 얕은(\`level\`이 작은) 제목 가운데 **가장 가까운 앞의 제목**의 자식입니다. 없으면 맨 바깥입니다.
- \`tocHtml(nodes)\`: \`<ul><li><a href="#id">글</a>…</li></ul>\` 모양이고, 자식이 있으면 \`<li>\` 안에 다시 \`<ul>\`을 넣습니다. 빈 배열이면 빈 글입니다.
- \`convert\`의 \`toc\`는 **인용 밖의 제목**으로 만든 차례입니다. \`text\`는 표시를 뺀 글입니다.
`,
      cells: [
        {
          kind: "code",
          id: "render-code",
          label: "render.js",
          lang: "javascript",
          starter: js`
function createSlugger() {
  // TODO: 이미 준 이름을 기억합니다.
  return (text) => text;
}

function buildToc(headings) {
  // TODO: 깊이에 따라 겹칩니다.
  return [];
}

function tocHtml(nodes) {
  // TODO: 자식이 있으면 자기 자신을 부릅니다.
  return "";
}

function convert(source) {
  // TODO: 블록마다 HTML을 만들고 제목을 모읍니다.
  return { html: "", toc: [] };
}
`,
        },
      ],
    },
    {
      id: "stats",
      title: "글의 통계와 설계 설명",
      tier: "supplement",
      instructions: md`
\`stats.js\`의 \`readStats(source)\`는 글의 통계 \`{ letters, words, minutes, top }\`을 돌려줍니다. 표시를 뺀 글로 세고, 코드 블록은 넣지 않습니다. 인용 안의 글은 넣습니다.

- \`letters\`: 빈칸과 줄 바꿈을 뺀 **보이는 글자**의 수입니다([[lesson:js-strings-unicode]]).
- \`words\`: 낱말의 수입니다. \`new Intl.Segmenter("ko", { granularity: "word" })\`가 나눈 조각 가운데 \`isWordLike\`가 참인 것입니다.
- \`minutes\`: 글자 500개를 1분으로 보고 올림한 수입니다. 글자가 없으면 0입니다.
- \`top\`: 두 글자 이상이면서 두 번 이상 나온 낱말을 많이 나온 순서로 세 개까지 \`[낱말, 수]\`로 담습니다. 영문은 소문자로 바꿔 세고, 수가 같으면 먼저 나온 것이 앞입니다.

\`app.js\`는 완성된 코드입니다. 입력이 바뀔 때마다 \`convert\`와 \`readStats\`를 불러 화면에 넣습니다. 화면을 다루는 방법은 [[lesson:dom-select-update]]에서 배웁니다.
`,
      cells: [
        {
          kind: "code",
          id: "stats-code",
          label: "stats.js",
          lang: "javascript",
          starter: js`
function readStats(source) {
  // TODO: 표시를 뺀 글에서 글자와 낱말을 셉니다.
  return null;
}
`,
        },
        {
          kind: "code",
          id: "app-code",
          label: "app.js",
          lang: "javascript",
          starter: js`
const sourceBox = document.querySelector("#source");

function show() {
  const { html, toc } = convert(sourceBox.value);
  document.querySelector("#output").innerHTML = html;
  document.querySelector("#toc").innerHTML = tocHtml(toc);
  const stats = readStats(sourceBox.value);
  document.querySelector("#stats").textContent = stats ? \`글자 \${stats.letters} · 낱말 \${stats.words} · 읽는 데 \${stats.minutes}분\` : "";
}

sourceBox.addEventListener("input", show);
show();
`,
        },
        {
          kind: "text",
          id: "stats-answer",
          prompt: "(1) 글을 바로 HTML로 바꾸지 않고 노드와 블록을 먼저 만들어 좋았던 점 두 가지, (2) 글에 `<img src=x onerror=…>`나 `javascript:` 주소를 적어도 실행되지 않는 까닭을 코드의 어느 줄에서 막았는지 짚어 설명, (3) 글의 길이가 열 배가 되면 `readBlocks`가 하는 일은 몇 배가 되는지와 그렇게 본 까닭을 설명해 주십시오.",
          minChars: 250,
          template: "1. 노드와 블록을 먼저 만들어 좋았던 점:\n\n2. 태그와 주소를 막은 자리:\n\n3. 글이 열 배일 때의 일:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "글 안의 표시", points: 25, guide: "표시를 노드로 바꾸고, 겹친 표시를 재귀로 처리하며, 표시가 아닌 글은 그대로 둔다." },
    { id: "r2", label: "덩어리 나누기", points: 25, guide: "여섯 종류의 블록을 빠짐없이 하나씩 내보내고, 인용을 같은 함수로 다시 읽는다." },
    { id: "r3", label: "HTML과 차례", points: 25, guide: "글에서 온 값을 모두 안전하게 넣고, 겹치지 않는 이름표와 깊이에 맞는 차례를 만든다." },
    { id: "r4", label: "통계", points: 10, guide: "보이는 글자와 낱말을 세고, Map으로 많이 나온 낱말을 구한다." },
    { id: "r5", label: "설계 설명", points: 15, guide: "자료로 먼저 바꾼 이점, 막은 자리, 일의 양을 자기 코드에 기대어 구체적으로 쓴다." },
  ],
  autoTests: [
    {
      id: "t-escape",
      taskId: "inline",
      title: "태그가 되는 글자",
      code: js`
const box = document.createElement("div");
const samples = ["a < b && c > d", "<b>굵게</b>", "\"큰따옴표\"와 '작은따옴표'", "&lt;", "보통 글"];
const shown = samples.map((s) => { box.innerHTML = escapeHtml(s); return [box.textContent, box.children.length]; });
equal(shown, samples.map((s) => [s, 0]), "HTML로 넣었을 때 보이는 글과 생긴 요소의 수입니다.");
for (const quote of ['"', "'"]) {
  box.innerHTML = "<i title=" + quote + escapeHtml("x" + quote + " onclick=" + quote + "y") + quote + "></i>";
  equal(box.firstChild.getAttributeNames(), ["title"], quote + " 따옴표로 감싼 title에 넣었을 때 생긴 속성입니다.");
}
`,
      hint: "`text.replace(/[&<>\"']/g, (c) => ESCAPES[c])`처럼 한 번에 바꿉니다. 하나씩 차례로 바꾸면 먼저 만든 `&lt;`의 `&`를 다시 바꾸게 됩니다.",
    },
    {
      id: "t-href",
      taskId: "inline",
      title: "허용한 주소만",
      code: js`
const good = ["https://a.com/x?q=1", "http://a.com", "mailto:a@b.c", "/guide", "next.html", "#top"];
equal(good.map((a) => safeHref(a)), good, "쓸 수 있는 주소는 받은 그대로 돌려줍니다.");
const bad = ["javascript:alert", "JavaScript:alert", "\u0001javascript:alert", "data:text/html,x", "vbscript:x", "https://"];
equal(bad.map((a) => safeHref(a)), bad.map(() => null), "차례로 " + bad.map((a) => JSON.stringify(a)).join(", ") + "입니다.");
`,
      hint: "막을 것을 고르지 않고 허용할 것을 적습니다. `[\"https:\", \"http:\", \"mailto:\"].includes(protocol)`입니다. `new URL`이 던지는 오류는 `catch`에서 `null`로 바꿉니다.",
    },
    {
      id: "t-parse",
      taskId: "inline",
      title: "표시를 노드로",
      code: js`
const t = (text) => ({ type: "text", text });
equal(parseInline("보통 글"), [t("보통 글")]);
equal(parseInline("**굵게**와 *기울임*!"), [{ type: "strong", children: [t("굵게")] }, t("와 "), { type: "em", children: [t("기울임")] }, t("!")]);
equal(parseInline("앞 \`a*b* **c**\` 뒤"), [t("앞 "), { type: "code", text: "a*b* **c**" }, t(" 뒤")]);
equal(parseInline("[설명 **글**](https://a.com/x_y)"), [{ type: "link", href: "https://a.com/x_y", children: [t("설명 "), { type: "strong", children: [t("글")] }] }]);
equal(parseInline("**굵고 *기울인* 글**"), [{ type: "strong", children: [t("굵고 "), { type: "em", children: [t("기울인")] }, t(" 글")] }]);
equal(parseInline("*하나* *둘*").map((n) => n.type), ["em", "text", "em"], "짧은 쪽으로 끊은 노드의 종류입니다.");
`,
      hint: "네 가지 모양을 `|`로 이은 정규식 하나로 `matchAll`을 돕니다. 코드를 맨 앞, `**`를 `*`보다 앞에 둡니다. 앞의 표시가 끝난 자리부터 이번 표시까지가 보통 글입니다. `exec`와 `g`를 쓰면 정규식이 자리를 기억하므로 안쪽을 다시 부를 때 어긋납니다.",
    },
    {
      id: "t-plain",
      taskId: "inline",
      title: "표시가 아닌 글",
      code: js`
const plain = ["3 * 4 * 5", "a ** b ** c", "**끝나지 않음", "\`끝나지 않음", "[글](주소 둘)", "[글] (a)", "snake_case_name", "2*3"];
equal(plain.map((s) => parseInline(s)), plain.map((text) => [{ type: "text", text }]), "모두 보통 글 노드 하나입니다.");
equal(parseInline(""), []);
`,
      hint: "별표 바로 안쪽의 첫 글자와 마지막 글자가 빈칸도 별표도 아니어야 합니다. `\\*([^\\s*](?:.*?[^\\s*])?)\\*`입니다.",
    },
    {
      id: "t-inline-html",
      taskId: "inline",
      title: "노드를 HTML과 글로",
      code: js`
${SHAPE}
const toHtml = (source) => inlineHtml(parseInline(source));
equal(inlineShape(toHtml("**굵고 *기울인* 글** \`a<b\`")), [["strong", "굵고 ", ["em", "기울인"], " 글"], " ", ["code", "a<b"]], "요소를 [이름, 안의 글과 요소…]로 적은 것입니다.");
const a = parse(toHtml("[**글**](https://a.com/?a=1&b=2)")).querySelector("a");
ok(a, "링크가 <a>로 바뀌지 않았습니다.");
equal([a.getAttribute("href"), a.innerHTML], ["https://a.com/?a=1&b=2", "<strong>글</strong>"], "차례로 링크의 주소와 안쪽 HTML입니다.");
equal(inlineShape(toHtml("[누르기 *지금*](javascript:x)")), ["누르기 ", ["em", "지금"]], "안전하지 않은 주소의 링크입니다.");
equal(inlineText(parseInline("**굵고 *기울인* 글** \`a<b\` [링크](/x)")), "굵고 기울인 글 a<b 링크");
`,
      hint: "노드마다 HTML을 만들어 `join(\"\")`으로 잇습니다. `children`이 있으면 자기 자신을 부르고, `text`는 `escapeHtml`을 거칩니다.",
    },
    {
      id: "t-inline-safe",
      taskId: "inline",
      title: "적은 태그가 실행되지 않는다",
      code: js`
const box = document.body.appendChild(document.createElement("div"));
const tag = '<img src=x onerror="window.bad=1">';
box.innerHTML = inlineHtml(parseInline(tag + " \`" + tag + "\` **" + tag + "** [" + tag + "](/x)"));
await wait(100);
equal([window.bad, box.querySelectorAll("img").length], [undefined, 0], "차례로 실행된 흔적과 생긴 <img>의 수입니다.");
equal(box.textContent.split(tag).length - 1, 4, "글자로 보이는 태그의 수입니다.");
box.innerHTML = inlineHtml(parseInline('[글](/x"onmouseover="window.bad=1)'));
equal(box.querySelector("a")?.getAttributeNames(), ["href"], "따옴표가 든 주소로 만든 링크의 속성입니다.");
`,
      hint: "주소도 글에서 온 값입니다. `href`에 넣을 때 `escapeHtml(href)`로 바꿉니다.",
    },
    {
      id: "t-headings",
      taskId: "blocks",
      title: "제목과 문단",
      code: js`
${BLOCKS}
equal(blocks("# 제목\n\n첫 줄\n  둘째 줄  \n\n \n새 문단"), [h(1, "제목"), p("첫 줄 둘째 줄"), p("새 문단")]);
equal(blocks("글\n### 셋째  \n바로 이어진 글"), [p("글"), h(3, "셋째"), p("바로 이어진 글")]);
equal(blocks("#붙여 쓴 글\n\n####### 일곱 개"), [p("#붙여 쓴 글"), p("####### 일곱 개")]);
equal(blocks("###### 여섯"), [h(6, "여섯")]);
`,
      hint: "제목은 `/^(#{1,6})\\s+(.+)$/`로 찾고 글의 끝 빈칸을 없앱니다. 문단은 빈 줄이나 다른 종류의 줄이 나올 때까지 줄을 모읍니다.",
    },
    {
      id: "t-lists",
      taskId: "blocks",
      title: "목록",
      code: js`
${BLOCKS}
const list = (ordered, ...items) => ({ type: "list", ordered, items });
equal(blocks("- 사과\n- 배\n\n1. 씻기\n2. 깎기\n10. 먹기"), [list(false, "사과", "배"), list(true, "씻기", "깎기", "먹기")]);
equal(blocks("살 것\n- 사과\n1. 씻기\n끝"), [p("살 것"), list(false, "사과"), list(true, "씻기"), p("끝")]);
equal(blocks("-붙여 쓴 글\n\n3.14는 수"), [p("-붙여 쓴 글"), p("3.14는 수")]);
`,
      hint: "`- `로 시작하는 줄과 번호로 시작하는 줄을 따로 모읍니다. 같은 일을 하는 코드를 두 번 쓰지 않도록, 줄을 검사하는 함수를 받아 이어진 줄을 모아 주는 함수를 만듭니다.",
    },
    {
      id: "t-code",
      taskId: "blocks",
      title: "코드",
      code: js`
${BLOCKS}
const fence = "\`\`\`";
const code = (lang, text) => ({ type: "code", lang, text });
equal(blocks(fence + "js\nconst a = 1;\n\n  # 제목이 아님\n- 목록도 아님\n" + fence + "\n뒤"), [code("js", "const a = 1;\n\n  # 제목이 아님\n- 목록도 아님"), p("뒤")]);
equal(blocks("앞\n" + fence + "\n가\n끝나지 않음"), [p("앞"), code("", "가\n끝나지 않음")]);
equal(blocks(fence + "\n" + fence + "\n글"), [code("", ""), p("글")]);
`,
      hint: "여는 줄 다음부터 닫는 줄을 만날 때까지 줄을 그대로 모으고, 닫는 줄은 건너뜁니다. 닫는 줄을 건너뛰지 않으면 새 코드가 시작된 것으로 읽힙니다.",
    },
    {
      id: "t-quote",
      taskId: "blocks",
      title: "인용",
      code: js`
${BLOCKS}
equal(blocks("> ## 알림\n> - 하나\n>\n>빈칸 없이\n뒤"), [{ type: "quote", blocks: [h(2, "알림"), { type: "list", ordered: false, items: ["하나"] }, p("빈칸 없이")] }, p("뒤")]);
equal(blocks("> 밖\n> > 안"), [{ type: "quote", blocks: [p("밖"), { type: "quote", blocks: [p("안")] }] }]);
const fence = "\`\`\`";
equal(blocks("> " + fence + "\n>   들여 쓴 줄\n> " + fence), [{ type: "quote", blocks: [{ type: "code", lang: "", text: "  들여 쓴 줄" }] }], "빈칸은 하나만 뗍니다.");
`,
      hint: "이어진 `>` 줄을 모아 `line.replace(/^> ?/, \"\")`로 한 겹을 떼고, `[...readBlocks(줄을 다시 이은 글)]`로 읽습니다.",
    },
    {
      id: "t-generator",
      taskId: "blocks",
      title: "하나씩 내보내기와 빈 글",
      code: js`
${BLOCKS}
const reading = readBlocks("# 가\n\n나");
equal(reading.next(), { value: h(1, "가"), done: false }, "처음 부른 next()의 결과입니다.");
equal(reading.next(), { value: p("나"), done: false }, "두 번째 next()의 결과입니다.");
equal(reading.next().done, true);
equal([blocks(""), blocks(" \n\t\n")], [[], []], "차례로 빈 글과 빈칸만 있는 글입니다.");
equal(blocks("# 가\r\n\r\n나\r\n다\r\n- 라"), [h(1, "가"), p("나 다"), { type: "list", ordered: false, items: ["라"] }], "줄이 \\r\\n으로 끝나는 글입니다.");
`,
      hint: "`source.split(/\\r?\\n/)`로 나누면 두 가지 줄 바꿈을 모두 읽습니다. 블록을 배열에 모으지 않고 만들 때마다 `yield`합니다.",
    },
    {
      id: "t-slug",
      taskId: "render",
      title: "겹치지 않는 이름표",
      code: js`
const slug = createSlugger();
equal(["시작 하기", "시작 하기", "시작 하기 2", "C++ & C#", "!!!", "Array.map()", "  snake_case  글"].map((t) => slug(t)), ["시작-하기", "시작-하기-2", "시작-하기-2-2", "c-c", "section", "arraymap", "snake_case-글"], "한 함수를 차례로 부른 결과입니다.");
equal([slug("시작 하기"), slug("!!!")], ["시작-하기-3", "section-2"], "이어서 부른 결과입니다.");
equal(createSlugger()("시작 하기"), "시작-하기", "새로 만든 함수는 처음부터 셉니다.");
`,
      hint: "지울 글자는 `/[^\\p{L}\\p{N}\\s_-]/gu`입니다. 준 이름을 모두 Set에 담고, 겹치지 않을 때까지 번호를 올립니다. 붙인 이름(`시작-하기-2`)도 담아야 합니다.",
    },
    {
      id: "t-convert",
      taskId: "render",
      title: "블록을 HTML로",
      code: js`
${SHAPE}
const fence = "\`\`\`";
const { html } = convert("# **큰** 제목\n\n글 \`a\`\n\n- 하나\n- *둘*\n\n1. 첫째\n\n> ### 안\n> 인용\n\n" + fence + "js\nif (a < b) {\n  *c*\n}\n" + fence);
equal(shape(html), [["h1", ["strong", "큰"], " 제목"], ["p", "글 ", ["code", "a"]], ["ul", ["li", "하나"], ["li", ["em", "둘"]]], ["ol", ["li", "첫째"]], ["blockquote", ["h3", "안"], ["p", "인용"]], ["pre", ["code", "if (a < b) {\n  *c*\n}"]]], "요소를 [이름, 안의 글과 요소…]로 적은 것입니다.");
const page = parse(html);
equal([page.querySelector("h1").id, page.querySelector("pre code").className], ["큰-제목", "language-js"], "차례로 제목의 id와 코드의 class입니다.");
equal(parse(convert(fence + "\nx\n" + fence).html).querySelector("code").getAttributeNames(), [], "언어가 없는 코드의 속성입니다.");
equal(convert("").html.trim(), "");
`,
      hint: "블록의 종류를 키로, HTML을 만드는 함수를 값으로 한 객체를 두면 `if`를 이어 쓰지 않아도 됩니다. 인용은 안쪽 블록마다 같은 함수를 부릅니다.",
    },
    {
      id: "t-convert-safe",
      taskId: "render",
      title: "글에서 온 값을 안전하게",
      code: js`
${SHAPE}
const fence = "\`\`\`";
const box = document.body.appendChild(document.createElement("div"));
box.innerHTML = convert('# <b>제목</b>\n\n- <img src=x onerror="window.bad=1">\n\n> <i>인용</i>\n\n' + fence + 'a"onmouseover="window.bad=1\n<u>코드</u>\n' + fence).html;
await wait(100);
equal([window.bad, box.querySelectorAll("b, img, i, u").length], [undefined, 0], "차례로 실행된 흔적과 글에 적은 태그로 생긴 요소의 수입니다.");
equal(box.querySelector("pre code")?.getAttributeNames(), ["class"], "언어 이름에 따옴표가 든 코드의 속성입니다.");
equal([box.querySelector("h1")?.textContent, box.querySelector("pre")?.textContent.trim()], ["<b>제목</b>", "<u>코드</u>"], "차례로 화면에 보이는 제목과 코드입니다.");
`,
      hint: "코드의 글과 언어 이름을 넣기 전에 `escapeHtml`로 바꿉니다. 제목과 목록은 `inlineHtml`이 이미 바꿉니다.",
    },
    {
      id: "t-toc",
      taskId: "render",
      title: "깊이에 맞는 차례",
      code: js`
${SHAPE}
const from = (...levels) => levels.map((level, i) => ({ level, text: "제목" + i, id: "h" + i }));
const names = (nodes) => nodes.map((n) => [n.id, ...names(n.children)]);
equal(buildToc(from(1, 2)), [{ level: 1, text: "제목0", id: "h0", children: [{ level: 2, text: "제목1", id: "h1", children: [] }] }]);
equal(names(buildToc(from(1, 2, 3, 2, 1, 3))), [["h0", ["h1", ["h2"]], ["h3"]], ["h4", ["h5"]]], "깊이가 1, 2, 3, 2, 1, 3인 제목입니다. [자신, 자식…]으로 적은 것입니다.");
equal(names(buildToc(from(3, 2, 3, 1))), [["h0"], ["h1", ["h2"]], ["h3"]], "깊이가 3, 2, 3, 1인 제목입니다.");
equal(buildToc([]), []);
equal(shape(tocHtml(buildToc([{ level: 1, text: "a<b", id: "a" }, { level: 2, text: "다", id: "c" }]))), [["ul", ["li", ["a", "a<b"], ["ul", ["li", ["a", "다"]]]]]], "차례의 HTML입니다.");
equal(tocHtml([]), "", "빈 차례입니다.");
const { toc } = convert("# **가** \`x\`\n\n> ## 인용\n\n## 나\n\n## 나");
equal([toc.map((n) => [n.text, n.id]), toc[0].children.map((n) => n.id)], [[["가 x", "가-x"]], ["나", "나-2"]], "차례로 바깥 제목의 [글, id]와 그 자식의 id입니다.");
`,
      hint: "지금까지의 조상을 배열에 쌓아 둡니다. 새 제목보다 얕지 않은 것을 뒤에서부터 빼면, 맨 뒤에 남은 것이 부모입니다. 맨 앞에 깊이가 0인 뿌리를 두면 부모가 없는 경우를 따로 다루지 않아도 됩니다.",
    },
    {
      id: "t-page",
      taskId: "render",
      title: "입력하면 화면이 바뀐다",
      code: js`
const box = $("#source");
box.value = "# 장보기\n\n## 과일\n\n- **사과**\n\n## 과일";
box.dispatchEvent(new Event("input", { bubbles: true }));
equal($$("#output h1, #output h2").map((el) => el.id), ["장보기", "과일", "과일-2"], "글에 있는 제목의 id입니다.");
equal($$("#output li strong").map(text), ["사과"], "목록 안의 굵은 글입니다.");
equal($$("#toc a").map((a) => a.getAttribute("href")), ["#장보기", "#과일", "#과일-2"], "차례에 있는 링크의 주소입니다.");
`,
      hint: "`app.js`가 `convert`의 `html`과 `toc`를 화면에 넣습니다. `convert`가 두 속성을 모두 돌려주는지 확인합니다.",
    },
    {
      id: "t-stats",
      taskId: "stats",
      title: "글자와 낱말",
      code: js`
const fence = "\`\`\`";
const source = "# 사과\n\n사과와 배, **사과** 그리고 배\n\n" + fence + "js\nconst 사과 = 사과;\n" + fence;
const { letters, words, minutes, top } = readStats(source) ?? {};
equal([letters, words, minutes], [13, 6, 1], "차례로 letters, words, minutes입니다.");
equal(top, [["사과", 2]], "많이 나온 낱말입니다.");
equal(readStats("> 가족 👨‍👩‍👧").letters, 3, "이모지는 보이는 대로 한 글자입니다.");
equal([readStats("").minutes, readStats("가".repeat(500)).minutes, readStats("가".repeat(501)).minutes], [0, 1, 2], "글자가 0개, 500개, 501개일 때의 분입니다.");
equal(readStats("Set map set Map 배열 배열 배열 함수 함수 객체 객체 끝").top, [["배열", 3], ["set", 2], ["map", 2]], "수가 같으면 먼저 나온 것이 앞입니다.");
`,
      hint: "블록을 돌며 글을 모으는 함수를 재귀로 만듭니다. 목록은 항목마다 `inlineText(parseInline(항목))`이고, 인용은 안쪽 블록으로 자기 자신을 부릅니다. 블록 사이는 줄 바꿈으로 이어야 낱말이 붙지 않습니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      lang: "javascript",
      title: "마크다운 표 읽기",
      prompt: md`
마크다운의 표를 읽는 \`readTable(lines)\`를 만듭니다. \`lines\`는 줄의 배열이고 첫 줄은 제목, 둘째 줄은 정렬, 셋째 줄부터 내용입니다.

\`\`\`text
| 이름 | 가격 | 메모 |
| :--- | ---: | --- |
| 연필 | 500 | 검정 |
| 공책 | 1,200 |
\`\`\`

- 결과는 \`{ align, head, rows }\`입니다. 위의 표는 \`align\`이 \`["left", "right", ""]\`, \`head\`가 \`["이름", "가격", "메모"]\`, \`rows\`가 \`[["연필", "500", "검정"], ["공책", "1,200", ""]]\`입니다.
- 정렬은 \`:---\`이 \`left\`, \`---:\`이 \`right\`, \`:---:\`이 \`center\`, \`---\`이 빈 글입니다. 줄표는 한 개 이상입니다.
- 칸의 앞뒤 빈칸은 없앱니다. 줄의 양 끝 \`|\`는 있을 수도 없을 수도 있습니다.
- 바로 앞에 백슬래시가 붙은 \`|\`는 칸을 나누지 않는 글자입니다. 결과에는 백슬래시를 빼고 \`|\`만 남깁니다.
- 내용의 칸이 제목보다 적으면 빈 글로 채우고, 많으면 버립니다.
- 줄이 두 개보다 적거나, 정렬 줄의 모양이 다르거나, 정렬의 칸 수가 제목과 다르면 표가 아니므로 \`null\`입니다.
`,
      starter: js`
function readTable(lines) {
  // TODO: 줄을 칸으로 나누는 함수부터 만듭니다.
  return null;
}

console.log(readTable(["| 이름 | 가격 |", "| --- | ---: |", "| 연필 | 500 |"]));
`,
      tests: js`
test("제목, 정렬, 내용", () => {
  equal(readTable(["| 이름 | 가격 | 메모 |", "| :--- | ---: | --- |", "| 연필 | 500 | 검정 |"]), { align: ["left", "right", ""], head: ["이름", "가격", "메모"], rows: [["연필", "500", "검정"]] });
});

test("가운데 정렬과 줄표 하나", () => {
  equal(readTable(["|a|b|c|d|", "|:-:|:-|-:|-|"]), { align: ["center", "left", "right", ""], head: ["a", "b", "c", "d"], rows: [] });
});

test("양 끝의 세로줄이 없을 때", () => {
  equal(readTable(["a | b", "--- | ---", "1 | 2", " 3 | 4 | "])?.rows, [["1", "2"], ["3", "4"]]);
});

test("칸이 모자라거나 남을 때, 빈 칸", () => {
  equal(readTable(["|a|b|c|", "|-|-|-|", "|1|", "|1|2|3|4|", "| | 2 | |"])?.rows, [["1", "", ""], ["1", "2", "3"], ["", "2", ""]]);
});

test("칸 안의 세로줄", () => {
  const table = readTable(["| 식 | 뜻 |", "| --- | --- |", "| a \\| b | 또는 |", "| x \\|"]);
  equal(table?.rows, [["a | b", "또는"], ["x |", ""]]);
});

test("표가 아닌 줄", () => {
  equal([readTable([]), readTable(["| a |"]), readTable(["| a | b |", "| --- |"]), readTable(["| a |", "| 글 |"]), readTable(["| a |", "| :: |"])], [null, null, null, null, null], "차례로 빈 배열, 한 줄, 칸 수가 다른 정렬, 글자가 든 정렬, 줄표가 없는 정렬입니다.");
});
`,
      hints: [
        "한 줄을 칸의 배열로 바꾸는 함수를 먼저 만들면 제목, 정렬, 내용에 모두 쓸 수 있습니다.",
        "`split(\"|\")`은 글자로 쓴 `|`에서도 자릅니다. 앞에 백슬래시가 없는 `|`에서만 자르려면 `/(?<!\\\\)\\|/`를 씁니다. 끝의 `|`를 뗄 때도 같은 확인이 필요합니다.",
        "`const cells = (line) => line.trim().replace(/^\\|/, \"\").replace(/(?<!\\\\)\\|$/, \"\").split(/(?<!\\\\)\\|/).map((c) => c.trim().replaceAll(\"\\\\|\", \"|\"));`입니다. 내용은 `head.map((_, i) => row[i] ?? \"\")`로 길이를 맞춥니다.",
      ],
      solution: js`
const cells = (line) =>
  line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll("\\|", "|"));

function alignOf(cell) {
  const found = /^(:?)-+(:?)$/.exec(cell);
  if (!found) return null;
  const [, left, right] = found;
  if (left && right) return "center";
  return left ? "left" : right ? "right" : "";
}

function readTable(lines) {
  if (lines.length < 2) return null;
  const head = cells(lines[0]);
  const align = cells(lines[1]).map(alignOf);
  if (align.length !== head.length || align.includes(null)) return null;
  const rows = lines.slice(2).map(cells).map((row) => head.map((_, i) => row[i] ?? ""));
  return { align, head, rows };
}

console.log(readTable(["| 이름 | 가격 |", "| --- | ---: |", "| 연필 | 500 |"]));
`,
    },
    {
      key: "ch2",
      lang: "javascript",
      title: "바뀐 줄 찾기",
      prompt: md`
글을 고치기 전과 뒤의 줄을 비교해, 지운 줄과 넣은 줄을 보여 주는 \`diffLines(before, after)\`를 만듭니다. Git이 바뀐 곳을 보여 주는 방법과 같습니다.

- 두 인자는 줄의 배열입니다. 결과도 줄의 배열이고, 그대로인 줄 앞에는 빈칸, 지운 줄 앞에는 \`-\`, 넣은 줄 앞에는 \`+\`를 한 글자씩 붙입니다.
- \`+\` 줄을 빼면 \`before\`, \`-\` 줄을 빼면 \`after\`가 순서대로 나와야 합니다.
- 지우고 넣은 줄의 수가 **가장 적어야** 합니다. 한곳을 고쳤으면 지운 줄이 넣은 줄보다 먼저 나옵니다.
- 줄이 300개씩이고 모두 달라도 곧바로 끝나야 합니다.

| \`before\` | \`after\` | 결과 |
| --- | --- | --- |
| \`["가", "나", "다"]\` | \`["가", "라", "다"]\` | \`[" 가", "-나", "+라", " 다"]\` |
`,
      starter: js`
function diffLines(before, after) {
  // TODO: 그대로 둘 줄을 가장 많이 고릅니다.
  return [...before.map((line) => "-" + line), ...after.map((line) => "+" + line)];
}

console.log(diffLines(["가", "나", "다"], ["가", "라", "다"]).join("\n"));
`,
      tests: js`
const keep = (result, drop) => result.filter((line) => line[0] !== drop).map((line) => line.slice(1));
const changes = (result) => result.filter((line) => line[0] !== " ").length;

function check(before, after, fewest) {
  const result = diffLines(before, after);
  equal(keep(result, "+"), before, "+ 줄을 뺀 것은 before입니다.");
  equal(keep(result, "-"), after, "- 줄을 뺀 것은 after입니다.");
  equal(changes(result), fewest, "지우고 넣은 줄의 수입니다.");
}

test("한 줄을 고쳤을 때", () => {
  equal(diffLines(["가", "나", "다"], ["가", "라", "다"]), [" 가", "-나", "+라", " 다"]);
});

test("같은 글, 빈 글", () => {
  equal([diffLines(["가", ""], ["가", ""]), diffLines([], []), diffLines([], ["가"]), diffLines(["가"], [])], [[" 가", " "], [], ["+가"], ["-가"]]);
});

test("가운데에 넣고 지웠을 때", () => {
  equal(diffLines(["a", "b", "c", "d"], ["a", "x", "y", "b", "d"]), [" a", "+x", "+y", " b", "-c", " d"]);
});

test("바뀐 줄이 가장 적다", () => {
  check(["a", "b", "c", "a", "b", "b", "a"], ["c", "b", "a", "b", "a", "c"], 5);
  check(["x", "a", "b", "c"], ["a", "b", "c", "x"], 2);
  check(["b", "a", "a", "a"], ["a", "a", "a", "b"], 2);
});

test("줄이 많아도 곧바로 끝난다", () => {
  const lines = (name, n) => Array.from({ length: n }, (_, i) => name + i);
  check(lines("가", 300), lines("나", 300), 600);
  check([...lines("같음", 150), "끝"], ["처음", ...lines("같음", 150)], 2);
});

test("받은 배열은 그대로 둔다", () => {
  const a = ["가", "나"], b = ["나", "다"];
  diffLines(a, b);
  equal([a, b], [["가", "나"], ["나", "다"]]);
});
`,
      hints: [
        "그대로 둘 줄이 많을수록 바뀐 줄은 적습니다. `before`의 `i`번째부터와 `after`의 `j`번째부터에서 함께 둘 수 있는 줄의 최댓값을 `best(i, j)`라고 둡니다.",
        "두 줄이 같으면 `1 + best(i + 1, j + 1)`이고, 다르면 `best(i + 1, j)`와 `best(i, j + 1)` 가운데 큰 것입니다. 그대로 부르면 같은 자리를 끝없이 다시 계산하므로 표에 뒤에서부터 채웁니다.",
        "표를 채운 다음 앞에서부터 따라갑니다. 두 줄이 같으면 그대로 두고 둘 다 넘어갑니다. 다르면 `best[i + 1][j] >= best[i][j + 1]`일 때 지우고, 아니면 넣습니다. 한쪽이 끝나면 나머지를 모두 지우거나 넣습니다.",
      ],
      solution: js`
function diffLines(before, after) {
  const best = Array.from({ length: before.length + 1 }, () => new Array(after.length + 1).fill(0));
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      best[i][j] = before[i] === after[j] ? 1 + best[i + 1][j + 1] : Math.max(best[i + 1][j], best[i][j + 1]);
    }
  }

  const result = [];
  let i = 0, j = 0;
  while (i < before.length || j < after.length) {
    if (i < before.length && j < after.length && before[i] === after[j]) {
      result.push(" " + before[i]);
      i++;
      j++;
    } else if (j === after.length || (i < before.length && best[i + 1][j] >= best[i][j + 1])) {
      result.push("-" + before[i++]);
    } else {
      result.push("+" + after[j++]);
    }
  }
  return result;
}

console.log(diffLines(["가", "나", "다"], ["가", "라", "다"]).join("\n"));
`,
    },
  ],
  gradingNotes: md`
- 자동 테스트가 확인하지 않는 것: 함수의 이름과 나눔, 같은 일을 하는 코드가 겹치는지, 주석.
- 설계 설명 1번의 예: 같은 노드에서 HTML과 글자를 모두 만들 수 있다, 겹친 표시를 재귀로 다룰 수 있다, 단계마다 따로 확인할 수 있다. "코드가 깔끔하다"처럼 까닭이 없는 답은 절반만 줍니다.
- 설계 설명 2번은 \`escapeHtml\`을 부르는 줄(글, 주소, 언어 이름)과 \`safeHref\`에서 허용 목록을 확인하는 줄을 모두 짚어야 합니다. "\`<script>\`를 지웠다"는 답은 틀린 이해입니다.
- 설계 설명 3번은 줄마다 정해진 수의 정규식을 검사하므로 약 열 배라는 답이 기준입니다. 인용을 다시 읽는 만큼 더 든다는 점, 겹친 깊이가 깊으면 그만큼 되풀이한다는 점까지 쓰면 우수 답안입니다. \`shift()\`로 앞에서부터 줄을 뺐다면 더 느릴 수 있다는 점을 알고 있는지 봅니다.
- 기울임 안의 굵게(\`*가 **나** 다*\`), 겹친 목록, 줄 끝의 빈칸 두 개는 요구하지 않습니다. 잘못 바뀌어도 감점하지 않습니다.
`,
});
