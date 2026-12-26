import { css, defineAssignment, html, js, md } from "../../kit";

/** HTML 글을 요소로 읽어 모양만 비교한다. 줄 사이의 공백이나 따옴표의 차이는 보지 않는다. */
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
**마크다운(Markdown)**은 \`#\`, \`*\`, \`-\` 같은 기호로 제목, 강조, 목록을 나타내는 문서 작성 형식입니다. 웹 브라우저는 마크다운을 해석하지 못합니다. 그래서 마크다운 문서를 웹 페이지로 보여 주려면, 웹 페이지의 내용과 구조를 나타내는 언어인 **HTML(HyperText Markup Language)**로 바꾸어야 합니다. 이 프로젝트에서는 JavaScript 분야에서 배운 내용으로 마크다운을 HTML로 바꾸는 변환기를 만듭니다.

변환은 다음 순서로 진행됩니다. 이 사이트의 본문도 같은 방법으로 화면에 나타납니다.

1. 문서 전체를 제목, 문단, 목록처럼 한 줄 이상으로 이루어진 단위로 나눕니다(\`blocks.js\`).
2. 각 단위의 텍스트에서 굵게, 기울임, 코드, 링크를 찾습니다(\`inline.js\`).
3. 두 결과로 HTML과 차례를 만듭니다(\`render.js\`). 차례는 문서의 제목을 모은 목록입니다.

과제는 가장 작은 단위를 처리하는 \`inline.js\`부터 시작해 \`blocks.js\`, \`render.js\` 순서로 진행합니다. **핵심 과제** 세 개를 완료하면 변환기가 동작합니다. **추가 과제**에서는 문서의 통계를 계산하고, 코드의 설계를 글로 설명합니다.

모든 파일을 합친 화면이 바로 아래에 나타납니다. 왼쪽 입력 칸에 마크다운을 입력하면 오른쪽에 변환한 결과가 보입니다. 결과를 만드는 \`convert\` 함수는 세 번째 과제에서 작성하므로, 그전까지 오른쪽은 비어 있습니다.

화면의 구조를 작성한 \`index.html\`, 모양을 지정한 \`style.css\`, 결과를 화면에 넣는 \`app.js\`는 완성된 파일이므로 고치지 않습니다. 작성할 파일은 \`inline.js\`, \`blocks.js\`, \`render.js\`, \`stats.js\`입니다. 모든 파일은 한 페이지에서 함께 실행되므로, 다른 파일에 만든 함수도 이름으로 바로 호출할 수 있습니다. 함수 밖에 선언하는 변수의 이름은 파일끼리 겹치지 않게 합니다.
`,
  requirements: [
    "제목, 문단, 목록, 코드 블록, 인용을 정해진 HTML로 바꾸고, 문장 안의 굵게, 기울임, 코드, 링크도 바꾼다.",
    "문서에 입력한 `<b>` 같은 HTML 태그는 태그로 해석되지 않고 문자 그대로 보이며, `javascript:`로 시작하는 주소는 링크가 되지 않는다.",
    "제목의 내용이 같아도 제목을 구별하는 이름인 `id`는 겹치지 않고, 차례는 제목의 깊이(`#`의 개수)에 맞는 하위 목록으로 만든다.",
    "작성하는 함수는 전달받은 값만 사용해 결과를 반환하고, 화면을 바꾸는 코드는 `app.js`에만 둔다.",
    "모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "inline",
      title: "문장 안의 표시 바꾸기",
      tier: "core",
      instructions: md`
\`inline.js\`에 함수 다섯 개를 만듭니다. 텍스트 한 줄에서 굵게, 기울임, 코드, 링크를 찾아 HTML로 바꾸는 함수들입니다. 아래의 번호 순서대로 작성하면 앞에서 만든 함수를 뒤의 함수에서 사용할 수 있습니다.

이 프로젝트에서 **표시**는 \`**굵게**\`처럼 마크다운의 기호와 그 기호로 감싼 부분을 뜻합니다. HTML에서는 같은 내용을 \`<strong>굵게</strong>\`로 나타냅니다. \`<strong>\`처럼 꺾쇠괄호로 감싼 이름을 **태그(tag)**라 합니다. 시작 태그 \`<strong>\`부터 끝 태그 \`</strong>\`까지는 **요소(element)**라 합니다. 링크는 \`<a href="주소">\` 태그로 나타냅니다. \`href="주소"\`처럼 시작 태그 안에 지정하는 값은 **속성(attribute)**이며, 객체의 속성(property)과는 다릅니다.

텍스트를 바로 HTML로 바꾸지 않고, 먼저 **노드(node)**의 배열로 바꾼 다음 HTML을 만듭니다. 여기서 노드는 표시 하나 또는 표시가 없는 텍스트 한 부분을 나타내는 객체입니다.

**1. 문자 바꾸기**: \`escapeHtml(text)\`

문자열을 HTML에 넣었을 때 태그나 속성으로 해석되지 않게 바꾸는 함수입니다. 문자열 \`text\`를 전달받아, 다음 다섯 문자를 바꾼 새 문자열을 반환합니다.

| 원래 문자 | 바꿀 문자열 |
| --- | --- |
| \`&\` | \`&amp;\` |
| \`<\` | \`&lt;\` |
| \`>\` | \`&gt;\` |
| \`"\` | \`&quot;\` |
| \`'\` | \`&#39;\` |

예를 들어 \`escapeHtml("<b>")\`은 \`"&lt;b&gt;"\`를 반환합니다. 브라우저는 이 문자열을 태그로 해석하지 않고 화면에 \`<b>\`라는 문자로 보여 줍니다.

**2. 주소 검사하기**: \`safeHref(address)\`

링크에 넣어도 되는 주소인지 검사하는 함수입니다. 주소가 \`javascript:\`로 시작하는 링크를 누르면 그 뒤에 이어진 코드가 실행됩니다. 그래서 허용한 종류의 주소만 링크로 만듭니다. 주소 문자열을 전달받아, 허용하는 주소이면 그대로 반환하고 아니면 \`null\`을 반환합니다.

1. \`new URL(address, "https://example.com/")\`로 주소를 분석합니다. \`URL\`은 주소를 부분별로 나누는 내장 클래스입니다.
2. 결과의 \`protocol\` 속성은 \`"https:"\`처럼 주소의 종류를 나타내는 문자열입니다. 이 값이 \`https:\`, \`http:\`, \`mailto:\`(이메일 주소) 가운데 하나이면 \`address\`를 반환합니다.
3. 그 밖의 종류이면 \`null\`을 반환합니다.
4. 주소로 분석할 수 없으면 \`new URL\`이 오류를 던집니다. 이때도 \`null\`을 반환합니다.

\`/guide\`나 \`#top\`처럼 종류가 없는 주소는 이 사이트 안의 주소입니다. 이런 주소에는 두 번째 인자로 전달한 기준 주소의 \`https:\`가 적용되므로, 따로 검사하지 않아도 허용됩니다. 예를 들어 \`safeHref("/guide")\`는 \`"/guide"\`를, \`safeHref("javascript:alert(1)")\`은 \`null\`을 반환합니다.

**3. 노드로 바꾸기**: \`parseInline(text)\`

문자열 \`text\`에서 표시를 찾아 노드의 배열을 반환하는 함수입니다. 표시는 정규 표현식으로 찾습니다([[lesson:js-regex]]). 다음 표는 입력한 텍스트와 그 텍스트로 만드는 노드입니다. \`[노드…]\`는 안쪽 텍스트를 바꾼 노드의 배열을 뜻합니다.

| 입력한 텍스트 | 노드 |
| --- | --- |
| 표시가 없는 텍스트 | \`{ type: "text", text: "표시가 없는 텍스트" }\` |
| \`\` \`a*b\` \`\` | \`{ type: "code", text: "a*b" }\` |
| \`**굵게**\` | \`{ type: "strong", children: [노드…] }\` |
| \`*기울임*\` | \`{ type: "em", children: [노드…] }\` |
| \`[설명](주소)\` | \`{ type: "link", href: "주소", children: [노드…] }\` |

1. 앞에서부터 표시를 찾습니다. 표시의 앞뒤에 있는 텍스트는 \`text\` 노드로 만들고, 이어진 텍스트는 노드 하나로 만듭니다. 앞뒤에 텍스트가 없으면 \`text\` 노드를 만들지 않습니다.
2. 굵게, 기울임, 링크의 안쪽 텍스트는 \`parseInline\`을 다시 호출해 \`children\`에 저장합니다([[lesson:js-recursion-trees]]).
3. 코드의 안쪽은 다른 표시가 있어도 바꾸지 않고 \`text\`에 그대로 저장합니다.
4. 별표의 바로 안쪽에 공백이 있으면 표시가 아닙니다. \`3 * 4 * 5\`는 \`text\` 노드 하나입니다.
5. 닫는 기호가 없으면 표시가 아닙니다. 밑줄(\`_\`)도 표시로 취급하지 않습니다.
6. 링크는 \`]\` 바로 뒤에 \`(\`가 있어야 하고, 주소에 공백과 괄호가 없어야 합니다.
7. 빈 문자열을 전달받으면 빈 배열을 반환합니다.

\`*가 **나** 다*\`처럼 기울임 안에 굵게를 넣은 텍스트는 자동 테스트에서 확인하지 않습니다. 다음은 호출한 결과의 예입니다.

\`\`\`js
parseInline("**굵게** 쓰기");
// [
//   { type: "strong", children: [{ type: "text", text: "굵게" }] },
//   { type: "text", text: " 쓰기" },
// ]
\`\`\`

**4. HTML 만들기**: \`inlineHtml(nodes)\`

노드의 배열을 전달받아 HTML 문자열을 반환하는 함수입니다. 노드의 \`type\`마다 만드는 HTML은 다음과 같습니다.

| \`type\` | HTML |
| --- | --- |
| \`text\` | \`text\`를 \`escapeHtml\`로 바꾼 문자열 |
| \`code\` | \`<code>…</code>\`. 안쪽에는 \`text\`를 \`escapeHtml\`로 바꾸어 넣습니다. |
| \`strong\` | \`<strong>…</strong>\` |
| \`em\` | \`<em>…</em>\` |
| \`link\` | \`<a href="주소">…</a>\` |

1. \`children\`이 있는 노드는 \`inlineHtml\`을 다시 호출해 태그 사이의 내용을 만듭니다.
2. 링크의 주소는 \`safeHref\`로 검사한 다음 \`escapeHtml\`로 바꾸어 \`href\`에 넣습니다.
3. \`safeHref\`가 \`null\`을 반환한 링크는 \`<a>\` 태그 없이 안쪽 내용만 남깁니다.

예를 들어 \`inlineHtml(parseInline("[*누르기*](javascript:x)"))\`는 \`"<em>누르기</em>"\`을 반환합니다.

**5. 텍스트만 추출하기**: \`inlineText(nodes)\`

노드의 배열을 전달받아, 표시의 기호를 뺀 텍스트를 순서대로 연결한 문자열을 반환하는 함수입니다. 링크는 주소를 빼고 설명만 남깁니다. 결과가 HTML이 아니므로 \`escapeHtml\`로 바꾸지 않습니다. 예를 들어 \`inlineText(parseInline("**중요한** 식 *a<b*"))\`는 \`"중요한 식 a<b"\`를 반환합니다. 이 함수는 세 번째 과제에서 제목의 \`id\`를 만들 때 사용합니다.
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

배열을 **정렬**하는 방법을 정리한다. 자세한 설명은 [MDN](https://developer.mozilla.org/ko/)에 있다.

## 수의 정렬

\`sort()\`는 원소를 문자열로 바꾸어 비교하므로 *비교 함수*를 전달한다.

\`\`\`js
[10, 9, 1].sort((a, b) => a - b);
\`\`\`

## 주의할 것

1. 원본이 바뀐다.
2. 비교 함수는 참과 거짓이 아니라 수를 반환한다.

> 원본을 유지하려면 \`toSorted()\`를 사용한다.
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
  // TODO: 다섯 문자를 정해진 문자열로 바꾼 결과를 반환합니다.
  return text;
}

function safeHref(address) {
  // TODO: 허용한 종류의 주소이면 그대로 반환하고, 아니면 null을 반환합니다.
  return address;
}

function parseInline(text) {
  // TODO: 표시를 찾아 노드의 배열로 바꿉니다. 안쪽 텍스트는
  // parseInline을 다시 호출합니다.
  return [{ type: "text", text }];
}

function inlineHtml(nodes) {
  // TODO: 노드의 type에 맞는 HTML을 만들어 문자열 하나로 연결합니다.
  return "";
}

function inlineText(nodes) {
  // TODO: 표시의 기호를 뺀 텍스트만 문자열 하나로 연결합니다.
  return "";
}
`,
        },
      ],
    },
    {
      id: "blocks",
      title: "블록으로 나누기",
      tier: "core",
      instructions: md`
\`blocks.js\`의 \`readBlocks(source)\`를 완성합니다. 문서를 줄 단위로 읽어 블록으로 나누는 함수입니다. **블록(block)**은 제목, 문단, 목록, 코드, 인용처럼 한 줄 이상으로 이루어진 문서의 단위이며, 여기서는 객체 하나로 나타냅니다.

- 전달받는 값: 마크다운 문서 전체를 저장한 문자열 \`source\`
- 내보내는 값: 블록 객체. \`readBlocks\`는 제너레이터이므로, 블록을 하나 만들 때마다 \`yield\`로 내보냅니다([[lesson:js-iterators-generators]]).

다음 표는 줄의 모양과 그 줄로 만드는 블록입니다. \`lang\`은 코드를 작성한 프로그래밍 언어의 이름입니다.

| 줄의 모양 | 블록 |
| --- | --- |
| \`#\` 1~6개, 공백, 내용으로 된 줄 | \`{ type: "heading", level: 1~6, text }\` |
| \`- 항목\` 모양이 이어진 줄 | \`{ type: "list", ordered: false, items: ["항목", …] }\` |
| \`1. 항목\`처럼 번호로 시작하는 모양이 이어진 줄 | \`{ type: "list", ordered: true, items: ["항목", …] }\` |
| 백틱 세 개로 시작하는 줄부터 백틱 세 개만 있는 줄까지 | \`{ type: "code", lang, text }\` |
| \`>\`로 시작하는 모양이 이어진 줄 | \`{ type: "quote", blocks: [블록…] }\` |
| 그 밖의 이어진 줄 | \`{ type: "paragraph", text }\` |

각 블록은 다음 규칙에 따라 만듭니다.

1. 줄 나누기: 줄의 끝은 \`\n\` 또는 \`\r\n\`입니다. Windows에서 만든 문서에는 \`\r\n\`이 들어 있을 수 있습니다. 어느 쪽이든 결과가 같아야 합니다.
2. 빈 줄: 내용이 없거나 공백만 있는 줄입니다. 코드가 아닌 블록은 빈 줄에서 끝나고, 빈 줄 자체는 블록이 되지 않습니다.
3. 제목: \`#\`의 개수가 \`level\`입니다. \`text\`에는 앞뒤 공백을 없앤 내용을 저장합니다. \`#붙여 쓴 글\`처럼 공백이 없거나 \`#\`이 일곱 개 이상이면 문단입니다.
4. 문단: 각 줄의 앞뒤 공백을 없애고 공백 하나로 연결합니다. 빈 줄이 없어도 제목이나 목록처럼 다른 종류의 줄이 나오면 문단이 끝납니다.
5. 목록: \`-\`나 \`1.\` 뒤에 공백이 있어야 합니다. \`-\` 항목 다음에 번호 항목이 나오거나 그 반대이면 새 목록을 시작합니다.
6. 코드: 여는 줄과 닫는 줄 사이의 줄은 빈 줄과 들여쓰기까지 그대로 두고 \`\n\`으로 연결합니다. \`lang\`은 여는 줄의 백틱 뒤에 붙은 문자열이고, 없으면 빈 문자열입니다. 닫는 줄이 없으면 문서의 끝까지 코드입니다.
7. 인용: 각 줄에서 맨 앞의 \`>\`와 그 뒤의 공백 하나를 없애고, 남은 줄을 \`readBlocks\`로 다시 읽어 \`blocks\`에 저장합니다. 그래서 인용 안에도 제목, 목록, 다른 인용이 들어갈 수 있습니다.

줄 나누기와 빈 줄, 제목과 문단을 먼저 작성하고, 목록, 코드, 인용을 차례로 추가합니다. \`[...readBlocks(source)]\`를 콘솔에 출력하면 내보낸 블록을 모두 확인할 수 있습니다. 예를 들어 다음 문서를 전달합니다.

\`\`\`text
# 장보기

- 사과
- 배

> 내일까지
\`\`\`

결과는 블록 세 개입니다.

\`\`\`js
{ type: "heading", level: 1, text: "장보기" }
{ type: "list", ordered: false, items: ["사과", "배"] }
{ type: "quote", blocks: [{ type: "paragraph", text: "내일까지" }] }
\`\`\`
`,
      cells: [
        {
          kind: "code",
          id: "blocks-code",
          label: "blocks.js",
          lang: "javascript",
          starter: js`
function* readBlocks(source) {
  // TODO: 문서를 줄로 나누고, 줄의 모양에 맞는 블록을
  // 하나씩 yield로 내보냅니다.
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
\`render.js\`에 함수 네 개를 만듭니다. 앞의 두 과제에서 만든 함수를 사용해 문서 전체를 HTML로 바꾸고, 문서의 제목으로 차례를 만듭니다. 마지막 함수 \`convert\`가 앞의 함수를 사용하므로 번호 순서대로 작성합니다.

HTML의 \`id\`는 한 페이지에서 요소 하나를 구별하는 이름을 지정하는 속성입니다. 주소가 \`#과일\`인 링크를 누르면 \`id\`가 \`과일\`인 요소의 위치로 이동합니다. 차례의 링크로 제목을 찾아가려면 제목마다 서로 다른 \`id\`가 있어야 합니다.

**1. 제목의 id 만들기**: \`createSlugger()\`

제목의 텍스트를 \`id\`로 바꾸는 함수를 만들어 반환합니다. 이렇게 텍스트를 주소에 쓸 수 있게 바꾼 문자열을 **슬러그(slug)**라 합니다. 반환하는 함수는 텍스트를 전달받아 \`id\` 문자열을 반환합니다. 이미 사용한 \`id\`는 클로저와 Set으로 기억합니다([[lesson:js-closures-this]], [[lesson:js-map-set]]).

1. 텍스트를 소문자로 바꿉니다.
2. 한글이나 영문 같은 언어의 문자, 숫자, 공백, \`-\`, \`_\`만 남기고, \`!\`나 \`&\` 같은 나머지 기호는 모두 없앱니다.
3. 앞뒤 공백을 없애고, 사이에 이어진 공백은 \`-\` 하나로 바꿉니다.
4. 남은 문자가 없으면 \`section\`을 사용합니다.
5. 이미 사용한 \`id\`이면 뒤에 \`-2\`, \`-3\`을 차례로 붙여 보고, 아직 사용하지 않은 첫 번째 것을 선택합니다.

예를 들어 \`C++ & C#\`은 2번까지 처리하면 두 \`c\` 사이에 공백 두 개만 남고, 3번에서 \`c-c\`가 됩니다. 같은 함수에 \`시작 하기\`를 두 번 전달하면 \`시작-하기\`, \`시작-하기-2\`를 차례로 반환합니다.

**2. 차례의 구조 만들기**: \`buildToc(headings)\`

제목의 배열을 하위 제목이 \`children\`에 들어 있는 배열로 바꿉니다. 전달받는 값은 \`{ level, text, id }\` 객체의 배열이고, 문서에 나온 순서입니다. 반환하는 값은 \`{ level, text, id, children }\` 객체의 배열입니다.

1. 제목의 부모는 자신보다 앞에 있고 \`level\`이 더 작은 제목 가운데 **가장 가까운** 제목입니다.
2. 부모가 있으면 부모의 \`children\`에 추가하고, 부모가 없으면 반환할 배열에 추가합니다.
3. 하위 제목이 없는 제목의 \`children\`은 빈 배열입니다.

다음 표는 제목 네 개의 부모를 찾은 예입니다. 반환하는 배열에는 \`가\`만 있고, \`가\`의 \`children\`에 \`나\`와 \`라\`가 있습니다.

| 문서에 나온 순서 | \`text\` | \`level\` | 부모 |
| --- | --- | --- | --- |
| 1 | \`가\` | 1 | 없음 |
| 2 | \`나\` | 2 | \`가\` |
| 3 | \`다\` | 3 | \`나\` |
| 4 | \`라\` | 2 | \`가\` |

**3. 차례의 HTML 만들기**: \`tocHtml(nodes)\`

\`buildToc\`가 반환한 배열을 전달받아 HTML 문자열을 반환합니다. \`<ul>\`은 목록, \`<li>\`는 목록의 항목을 나타내는 태그입니다.

1. 빈 배열이면 빈 문자열을 반환합니다.
2. 제목마다 \`<li><a href="#id">텍스트</a></li>\`를 만들고, 전체를 \`<ul>\`과 \`</ul>\`로 감쌉니다. \`id\`와 텍스트는 \`escapeHtml\`로 바꾸어 넣습니다.
3. \`children\`에 제목이 있으면 \`tocHtml\`을 다시 호출한 결과를 \`</a>\`와 \`</li>\` 사이에 넣습니다([[lesson:js-recursion-trees]]).

예를 들어 제목이 \`과일\` 하나이면 \`<ul><li><a href="#과일">과일</a></li></ul>\`입니다.

**4. 문서 전체 바꾸기**: \`convert(source)\`

마크다운 문서 문자열을 전달받아 \`{ html, toc }\`를 반환합니다. \`html\`은 문서 전체의 HTML 문자열이고, \`toc\`는 \`buildToc\`로 만든 차례의 배열입니다. 블록마다 만드는 HTML은 다음과 같습니다. \`<pre>\`는 공백과 줄바꿈을 입력한 그대로 표시하는 태그입니다. \`class\`는 요소의 종류를 이름으로 지정하는 HTML의 속성이며, JavaScript의 클래스와는 다릅니다.

| 블록 | HTML |
| --- | --- |
| 제목 | \`<h1 id="…">…</h1>\`. \`h\` 뒤의 숫자는 \`level\`입니다. |
| 문단 | \`<p>…</p>\` |
| 목록 | \`<ul>…</ul>\`, 번호 목록이면 \`<ol>…</ol>\`. 항목마다 \`<li>…</li>\`를 넣습니다. |
| 코드 | \`<pre><code class="language-js">…</code></pre>\`. \`js\` 위치에 \`lang\`을 넣습니다. |
| 인용 | \`<blockquote>…</blockquote>\`. 안쪽 블록도 이 표에 따라 바꾸어 넣습니다. |

1. \`readBlocks(source)\`가 내보내는 블록을 차례로 HTML로 바꾸어 문자열 하나로 연결합니다.
2. 제목, 문단, 목록 항목의 텍스트는 \`inlineHtml(parseInline(text))\`로 바꿉니다.
3. 코드 블록에는 문장 안의 표시를 적용하지 않습니다. \`text\`와 \`lang\`을 \`escapeHtml\`로만 바꾸고, \`lang\`이 빈 문자열이면 \`class\` 속성을 넣지 않습니다.
4. 제목의 \`id\`는 \`inlineText(parseInline(text))\`로 표시의 기호를 뺀 텍스트를 구해, \`createSlugger()\`가 반환한 함수에 전달해 만듭니다. \`createSlugger\`는 문서마다 한 번만 호출합니다.
5. \`toc\`에는 인용 밖에 있는 제목만 넣습니다. 차례의 \`text\`도 표시의 기호를 뺀 텍스트이고, \`id\`는 HTML에 넣은 \`id\`와 같은 값입니다. \`createSlugger()\`가 반환한 함수에 같은 제목을 두 번 전달하면 서로 다른 \`id\`가 나오므로, 제목마다 한 번만 호출합니다.

다음은 제목 하나로 된 문서를 전달한 결과입니다.

\`\`\`js
convert("# **큰** 제목");
// {
//   html: '<h1 id="큰-제목"><strong>큰</strong> 제목</h1>',
//   toc: [
//     { level: 1, text: "큰 제목", id: "큰-제목", children: [] },
//   ],
// }
\`\`\`
`,
      cells: [
        {
          kind: "code",
          id: "render-code",
          label: "render.js",
          lang: "javascript",
          starter: js`
function createSlugger() {
  // TODO: 이미 사용한 id를 기억하면서, 텍스트를 겹치지 않는 id로
  // 바꾸는 함수를 반환합니다.
  return (text) => text;
}

function buildToc(headings) {
  // TODO: 제목마다 부모를 찾아 부모의 children에 추가합니다.
  return [];
}

function tocHtml(nodes) {
  // TODO: 목록의 HTML을 만듭니다. children에 제목이 있으면
  // tocHtml을 다시 호출합니다.
  return "";
}

function convert(source) {
  // TODO: 블록마다 HTML을 만들어 연결하고, 인용 밖의
  // 제목을 모아 차례를 만듭니다.
  return { html: "", toc: [] };
}
`,
        },
      ],
    },
    {
      id: "stats",
      title: "문서의 통계와 설계 설명",
      tier: "supplement",
      instructions: md`
\`stats.js\`의 \`readStats(source)\`를 완성합니다. 문서의 문자 수, 단어 수, 읽는 데 걸리는 시간, 자주 나온 단어를 계산하는 함수입니다. 함수를 완성한 다음에는 지금까지 작성한 코드의 설계를 글로 설명합니다.

- 전달받는 값: 마크다운 문서 문자열 \`source\`
- 반환하는 값: 객체 \`{ letters, words, minutes, top }\`

| 속성 | 값 |
| --- | --- |
| \`letters\` | 공백과 줄바꿈을 뺀 문자의 수 |
| \`words\` | 단어의 수 |
| \`minutes\` | 읽는 데 걸리는 시간(분) |
| \`top\` | 자주 나온 단어와 횟수. \`[["사과", 2]]\`처럼 \`[단어, 횟수]\`의 배열입니다. |

1. 첫 번째 과제에서 만든 \`inlineText\`로 표시의 기호를 뺀 텍스트를 구해 계산합니다. \`**사과**\`는 \`사과\`로 셉니다. 인용 안의 텍스트는 포함하고, 코드 블록은 제외합니다.
2. \`letters\`는 화면에 보이는 문자를 기준으로 셉니다. 쉼표 같은 문장 부호도 세고, 코드 포인트 여러 개로 이루어진 이모지는 하나로 셉니다([[lesson:js-strings-unicode]]).
3. \`words\`는 \`new Intl.Segmenter("ko", { granularity: "word" })\`로 셉니다. \`Intl.Segmenter\`는 텍스트를 언어의 규칙에 따라 나누는 내장 클래스입니다. \`segment(텍스트)\`는 나눈 조각을 차례로 제공하는 반복 가능한 객체를 반환합니다. 조각도 객체이며, \`segment\` 속성은 나눈 문자열입니다. \`isWordLike\` 속성이 \`true\`인 조각만 단어이고, 공백과 문장 부호는 \`false\`입니다.
4. \`minutes\`는 문자 500개를 읽는 데 1분이 걸린다고 보고, \`letters\`를 500으로 나눈 값을 올림합니다. 문자가 없으면 0입니다.
5. \`top\`에는 두 문자 이상이고 두 번 이상 나온 단어를 많이 나온 순서로 세 개까지 저장합니다. 영문은 소문자로 바꾸어 세고, 횟수가 같으면 문서에 먼저 나온 단어가 앞에 옵니다.

예를 들어 \`readStats("사과와 배, **사과** 그리고 사과")\`의 결과는 다음과 같습니다. \`사과와\`는 \`사과\`와 다른 단어로 셉니다.

\`\`\`js
{ letters: 12, words: 5, minutes: 1, top: [["사과", 2]] }
\`\`\`

\`app.js\`는 완성된 코드입니다. 입력이 바뀔 때마다 \`show\` 함수가 \`convert\`와 \`readStats\`를 호출해 결과를 화면에 넣습니다. \`document.querySelector("#output")\`은 \`id\`가 \`output\`인 요소를 찾고, \`innerHTML\`은 그 요소의 내용을 HTML로 지정하는 속성입니다. 화면을 다루는 방법은 [[lesson:dom-select-update]]에서 배웁니다.
`,
      cells: [
        {
          kind: "code",
          id: "stats-code",
          label: "stats.js",
          lang: "javascript",
          starter: js`
function readStats(source) {
  // TODO: 표시의 기호를 뺀 텍스트에서 문자와 단어를
  // 세어 { letters, words, minutes, top }을 반환합니다.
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
  document.querySelector("#stats").textContent = stats ? \`문자 \${stats.letters} · 단어 \${stats.words} · 읽는 데 \${stats.minutes}분\` : "";
}

sourceBox.addEventListener("input", show);
show();
`,
        },
        {
          kind: "text",
          id: "stats-answer",
          prompt: "작성한 코드를 근거로 다음 세 가지를 설명해 주십시오.\n\n(1) 마크다운을 바로 HTML로 바꾸지 않고 노드와 블록을 먼저 만드는 방법의 이점 두 가지를 이유와 함께 설명합니다.\n\n(2) 문서에 `<img src=x onerror=…>`나 `javascript:` 주소를 입력해도 코드가 실행되지 않는 이유를 설명합니다. `<img>`는 이미지를 표시하는 태그이고, `onerror`는 이미지를 불러오지 못했을 때 실행할 코드를 지정하는 속성입니다. 작성한 코드에서 실행을 막는 줄을 모두 찾아 함께 제시합니다.\n\n(3) 문서의 길이가 열 배가 되면 `readBlocks`가 처리하는 일의 양이 약 몇 배가 되는지, 그렇게 판단한 이유와 함께 설명합니다.",
          minChars: 250,
          template: "1. 노드와 블록을 먼저 만드는 방법의 이점 두 가지:\n\n2. 태그와 주소의 실행을 막는 줄과 그 이유:\n\n3. 문서의 길이가 열 배일 때 일의 양과 그 이유:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "문장 안의 표시", points: 25, guide: "표시를 노드로 바꾸고, 표시 안에 있는 다른 표시를 재귀로 처리하며, 표시가 아닌 텍스트는 그대로 둔다." },
    { id: "r2", label: "블록으로 나누기", points: 25, guide: "제목, 문단, 두 종류의 목록, 코드, 인용을 빠짐없이 하나씩 내보내고, 인용의 내용을 같은 함수로 다시 읽는다." },
    { id: "r3", label: "HTML과 차례", points: 25, guide: "문서에 입력한 값을 모두 안전하게 바꾸어 넣고, 겹치지 않는 id와 제목의 깊이에 맞는 차례를 만든다." },
    { id: "r4", label: "통계", points: 10, guide: "화면에 보이는 문자와 단어의 수를 세고, Map으로 자주 나온 단어를 구한다." },
    { id: "r5", label: "설계 설명", points: 15, guide: "노드와 블록을 먼저 만드는 이점, 태그와 주소의 실행을 막는 줄, 일의 양을 자신이 작성한 코드를 근거로 구체적으로 설명한다." },
  ],
  autoTests: [
    {
      id: "t-escape",
      taskId: "inline",
      title: "태그로 해석되는 문자 바꾸기",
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
      hint: "문자를 키로, 바꿀 문자열을 값으로 하는 객체 `ESCAPES`를 먼저 만듭니다. 그다음 `text.replace(/[&<>\"']/g, (c) => ESCAPES[c])`로 다섯 문자를 한 번에 바꿉니다. 화살표 함수는 찾은 문자 `c`를 전달받아 바꿀 문자열을 반환합니다. 문자를 하나씩 따로 바꾸면, 먼저 만든 `&lt;`의 `&`가 나중에 다시 바뀔 수 있습니다.",
    },
    {
      id: "t-href",
      taskId: "inline",
      title: "허용한 종류의 주소만 통과시키기",
      code: js`
const good = ["https://a.com/x?q=1", "http://a.com", "mailto:a@b.c", "/guide", "next.html", "#top"];
equal(good.map((a) => safeHref(a)), good, "허용하는 주소는 전달받은 그대로 반환합니다.");
const bad = ["javascript:alert", "JavaScript:alert", "\u0001javascript:alert", "data:text/html,x", "vbscript:x", "https://"];
equal(bad.map((a) => safeHref(a)), bad.map(() => null), "차례로 " + bad.map((a) => JSON.stringify(a)).join(", ") + "입니다.");
`,
      hint: "막을 종류를 나열하면 빠뜨리는 것이 생기므로 허용할 종류를 나열합니다. `[\"https:\", \"http:\", \"mailto:\"].includes(protocol)`이 `true`일 때만 `address`를 반환합니다. `new URL`은 `try` 안에서 호출하고, 오류가 발생하면 `catch`에서 `null`을 반환합니다.",
    },
    {
      id: "t-parse",
      taskId: "inline",
      title: "표시를 노드로 바꾸기",
      code: js`
const t = (text) => ({ type: "text", text });
equal(parseInline("보통 글"), [t("보통 글")]);
equal(parseInline("**굵게**와 *기울임*!"), [{ type: "strong", children: [t("굵게")] }, t("와 "), { type: "em", children: [t("기울임")] }, t("!")]);
equal(parseInline("앞 \`a*b* **c**\` 뒤"), [t("앞 "), { type: "code", text: "a*b* **c**" }, t(" 뒤")]);
equal(parseInline("[설명 **글**](https://a.com/x_y)"), [{ type: "link", href: "https://a.com/x_y", children: [t("설명 "), { type: "strong", children: [t("글")] }] }]);
equal(parseInline("**굵고 *기울인* 글**"), [{ type: "strong", children: [t("굵고 "), { type: "em", children: [t("기울인")] }, t(" 글")] }]);
equal(parseInline("*하나* *둘*").map((n) => n.type), ["em", "text", "em"], "*하나* *둘*을 바꾼 노드의 종류입니다. 기울임 표시 두 개로 나누어야 합니다.");
`,
      hint: "코드, 링크, 굵게, 기울임의 모양을 `|`로 연결하고 `g` 플래그를 붙인 정규식 하나를 만듭니다. 코드를 맨 앞에 두고, `**`를 `*`보다 앞에 둡니다. 모양마다 안쪽 텍스트를 그룹으로 묶습니다. 예를 들어 링크는 `\\[([^\\]]+)\\]\\(([^\\s()]+)\\)`이며, 앞의 그룹이 설명이고 뒤의 그룹이 주소입니다. 일치하지 않은 모양의 그룹은 `undefined`이므로, 값이 있는 그룹으로 표시의 종류를 구별합니다. `text.matchAll(정규식)`은 일치한 결과를 앞에서부터 차례로 제공하며, 결과의 `index`는 표시가 시작하는 위치입니다. 이 값에 일치한 문자열의 길이를 더하면 표시가 끝난 위치입니다. 앞의 표시가 끝난 위치부터 이번 표시의 `index` 앞까지가 `text` 노드이고, 마지막 표시 뒤에 남은 텍스트도 노드로 만듭니다.\n\n`g` 플래그가 있는 정규식으로 `exec`를 반복하면 정규식이 다음에 찾을 위치를 기억합니다. 안쪽 텍스트로 `parseInline`을 다시 호출하면 그 위치가 바뀌므로 `matchAll`을 사용합니다.",
    },
    {
      id: "t-plain",
      taskId: "inline",
      title: "표시가 아닌 텍스트 구별하기",
      code: js`
const plain = ["3 * 4 * 5", "a ** b ** c", "**끝나지 않음", "\`끝나지 않음", "[글](주소 둘)", "[글] (a)", "snake_case_name", "2*3"];
equal(plain.map((s) => parseInline(s)), plain.map((text) => [{ type: "text", text }]), "모두 text 노드 하나입니다.");
equal(parseInline(""), []);
`,
      hint: "별표 바로 안쪽의 첫 문자와 마지막 문자가 공백도 별표도 아닐 때만 표시입니다. 기울임의 정규식은 `\\*([^\\s*](?:.*?[^\\s*])?)\\*`입니다. `[^\\s*]`는 공백과 별표가 아닌 문자 하나입니다. `(?:…)`는 일치한 내용을 결과에 따로 저장하지 않는 그룹입니다. `(?:.*?[^\\s*])?`는 안쪽이 두 문자 이상일 때 첫 문자 뒤에 이어지는 부분입니다. 굵게는 양 끝의 `\\*`를 `\\*\\*`로 바꿉니다.",
    },
    {
      id: "t-inline-html",
      taskId: "inline",
      title: "노드를 HTML과 텍스트로 바꾸기",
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
      hint: "노드마다 문자열을 하나씩 만들고 `join(\"\")`으로 연결합니다. `children`이 있는 노드는 `inlineHtml(node.children)`처럼 같은 함수를 다시 호출합니다. `text`와 `code` 노드의 `text`는 `escapeHtml`로 바꾸어 넣습니다. `safeHref`의 결과가 `null`인 링크는 안쪽 HTML만 반환합니다.",
    },
    {
      id: "t-inline-safe",
      taskId: "inline",
      title: "입력한 태그가 실행되지 않는다",
      code: js`
const box = document.body.appendChild(document.createElement("div"));
const tag = '<img src=x onerror="window.bad=1">';
box.innerHTML = inlineHtml(parseInline(tag + " \`" + tag + "\` **" + tag + "** [" + tag + "](/x)"));
await wait(100);
equal([window.bad, box.querySelectorAll("img").length], [undefined, 0], "차례로 window.bad의 값(코드가 실행되면 1)과 생긴 <img>의 수입니다.");
equal(box.textContent.split(tag).length - 1, 4, "문자로 보이는 태그의 수입니다.");
box.innerHTML = inlineHtml(parseInline('[글](/x"onmouseover="window.bad=1)'));
equal(box.querySelector("a")?.getAttributeNames(), ["href"], "따옴표가 든 주소로 만든 링크의 속성입니다.");
`,
      hint: "링크의 주소도 문서에 입력한 값입니다. 주소에 큰따옴표가 있으면 `href` 속성이 그 위치에서 끝나고, 뒤의 문자열이 새 속성으로 해석됩니다. `href`에 넣을 때 `escapeHtml(href)`로 바꿉니다.",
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
      hint: "줄의 배열을 `lines`, 읽을 줄의 인덱스를 `i`라 하고 `while (i < lines.length)`로 반복합니다. 반복할 때마다 `lines[i]`의 종류를 확인해 블록 하나를 만들고, 그 블록에 사용한 줄의 수만큼 `i`를 늘립니다. 빈 줄이면 블록을 만들지 않고 `i`만 1 늘립니다. 제목은 `/^(#{1,6})\\s+(.+)$/`로 찾습니다. 첫 번째 그룹의 `length`가 `level`이고, 두 번째 그룹에서 끝의 공백을 없앤 문자열이 `text`입니다. 문단은 빈 줄이나 다른 종류의 줄이 나올 때까지 줄을 배열에 모은 다음, 줄마다 `trim()`을 적용하고 `join(\" \")`으로 연결합니다.",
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
      hint: "`- `로 시작하는 줄과 `/^\\d+\\. /`에 일치하는 줄을 따로 모읍니다. 두 작업은 줄을 검사하는 조건만 다릅니다. 조건을 검사하는 함수를 전달받아, 조건에 맞는 줄이 이어지는 동안 줄을 모으는 함수를 만들면 같은 코드를 두 번 작성하지 않아도 됩니다. `3.14는 수`는 점 뒤에 공백이 없으므로 목록이 아닙니다.",
    },
    {
      id: "t-code",
      taskId: "blocks",
      title: "코드 블록",
      code: js`
${BLOCKS}
const fence = "\`\`\`";
const code = (lang, text) => ({ type: "code", lang, text });
equal(blocks(fence + "js\nconst a = 1;\n\n  # 제목이 아님\n- 목록도 아님\n" + fence + "\n뒤"), [code("js", "const a = 1;\n\n  # 제목이 아님\n- 목록도 아님"), p("뒤")]);
equal(blocks("앞\n" + fence + "\n가\n끝나지 않음"), [p("앞"), code("", "가\n끝나지 않음")]);
equal(blocks(fence + "\n" + fence + "\n글"), [code("", ""), p("글")]);
`,
      hint: "여는 줄의 다음 줄부터 닫는 줄이 나올 때까지 줄의 내용을 고치지 않고 배열에 모읍니다. 닫는 줄도 읽은 것으로 처리하고 그다음 줄로 넘어갑니다. 닫는 줄을 남겨 두면 새 코드 블록의 여는 줄로 처리됩니다. 닫는 줄이 없는 문서에서도 마지막 줄 다음에 반복이 끝나야 합니다.",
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
equal(blocks("> " + fence + "\n>   들여 쓴 줄\n> " + fence), [{ type: "quote", blocks: [{ type: "code", lang: "", text: "  들여 쓴 줄" }] }], "> 뒤의 공백은 하나만 없앱니다.");
`,
      hint: "`>`로 시작하는 이어진 줄을 모으고, 줄마다 `line.replace(/^> ?/, \"\")`를 적용합니다. 이 정규식은 맨 앞의 `>`와, 그 뒤에 공백이 있으면 공백 하나까지 찾습니다. 남은 줄을 `join(\"\\n\")`으로 연결해 `[...readBlocks(연결한 문자열)]`로 읽으면 안쪽 블록의 배열을 얻습니다.",
    },
    {
      id: "t-generator",
      taskId: "blocks",
      title: "하나씩 내보내기와 빈 문서",
      code: js`
${BLOCKS}
const reading = readBlocks("# 가\n\n나");
equal(reading.next(), { value: h(1, "가"), done: false }, "처음 부른 next()의 결과입니다.");
equal(reading.next(), { value: p("나"), done: false }, "두 번째 next()의 결과입니다.");
equal(reading.next().done, true);
equal([blocks(""), blocks(" \n\t\n")], [[], []], "차례로 빈 문자열과 공백 문자만 있는 문자열입니다.");
equal(blocks("# 가\r\n\r\n나\r\n다\r\n- 라"), [h(1, "가"), p("나 다"), { type: "list", ordered: false, items: ["라"] }], "줄이 \\r\\n으로 끝나는 글입니다.");
`,
      hint: "`source.split(/\\r?\\n/)`로 나누면 `\\n`과 `\\r\\n`을 모두 줄의 끝으로 처리합니다. `\\r?`는 `\\r`이 없거나 한 개 있다는 뜻입니다. 블록을 배열에 모두 모은 뒤 내보내지 않고, 하나를 만들 때마다 바로 `yield`합니다. 빈 줄은 건너뛰므로 빈 문서에서는 내보내는 블록이 없습니다.",
    },
    {
      id: "t-slug",
      taskId: "render",
      title: "겹치지 않는 제목의 id",
      code: js`
const slug = createSlugger();
equal(["시작 하기", "시작 하기", "시작 하기 2", "C++ & C#", "!!!", "Array.map()", "  snake_case  글"].map((t) => slug(t)), ["시작-하기", "시작-하기-2", "시작-하기-2-2", "c-c", "section", "arraymap", "snake_case-글"], "한 함수를 차례로 부른 결과입니다.");
equal([slug("시작 하기"), slug("!!!")], ["시작-하기-3", "section-2"], "이어서 부른 결과입니다.");
equal(createSlugger()("시작 하기"), "시작-하기", "새로 만든 함수는 처음부터 셉니다.");
`,
      hint: "없앨 문자는 `/[^\\p{L}\\p{N}\\s_-]/gu`로 찾습니다. `\\p{L}`은 모든 언어의 문자, `\\p{N}`은 숫자를 뜻하며, `u` 플래그가 있어야 사용할 수 있습니다. 반환한 `id`를 모두 Set에 저장하고, Set에 없는 `id`가 나올 때까지 번호를 2부터 1씩 늘립니다. 번호를 붙여 만든 `시작-하기-2`도 Set에 저장해야 합니다.",
    },
    {
      id: "t-convert",
      taskId: "render",
      title: "블록을 HTML로 바꾸기",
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
      hint: "블록의 `type`을 키로, 블록을 전달받아 HTML을 반환하는 함수를 값으로 하는 객체를 만들면 조건문을 반복하지 않아도 됩니다. 인용은 `blocks`의 블록마다 같은 변환 함수를 다시 호출합니다. 코드 블록의 `lang`이 빈 문자열이면 `class` 속성을 넣지 않습니다.",
    },
    {
      id: "t-convert-safe",
      taskId: "render",
      title: "입력한 값을 안전하게 넣기",
      code: js`
${SHAPE}
const fence = "\`\`\`";
const box = document.body.appendChild(document.createElement("div"));
box.innerHTML = convert('# <b>제목</b>\n\n- <img src=x onerror="window.bad=1">\n\n> <i>인용</i>\n\n' + fence + 'a"onmouseover="window.bad=1\n<u>코드</u>\n' + fence).html;
await wait(100);
equal([window.bad, box.querySelectorAll("b, img, i, u").length], [undefined, 0], "차례로 window.bad의 값(코드가 실행되면 1)과 입력한 태그로 생긴 요소의 수입니다.");
equal(box.querySelector("pre code")?.getAttributeNames(), ["class"], "언어 이름에 따옴표가 든 코드의 속성입니다.");
equal([box.querySelector("h1")?.textContent, box.querySelector("pre")?.textContent.trim()], ["<b>제목</b>", "<u>코드</u>"], "차례로 화면에 보이는 제목과 코드입니다.");
`,
      hint: "코드 블록의 `text`와 `lang`은 `escapeHtml`로 바꾼 다음 HTML에 넣습니다. `lang`은 `class` 속성의 값이 되므로, 바꾸지 않으면 큰따옴표 뒤의 문자열이 새 속성으로 해석됩니다. 제목, 문단, 목록의 텍스트는 `inlineHtml`이 이미 바꾸므로 다시 바꾸지 않습니다.",
    },
    {
      id: "t-toc",
      taskId: "render",
      title: "제목의 깊이에 맞는 차례",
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
      hint: "부모가 될 수 있는 제목을 배열에 순서대로 저장합니다. 새 제목을 처리할 때, 배열의 마지막 제목의 `level`이 새 제목보다 크거나 같으면 `pop()`으로 제거하는 일을 반복합니다. 반복이 끝났을 때 마지막에 있는 제목이 부모입니다. 부모의 `children`에 새 제목을 추가하고, 배열의 끝에도 추가합니다.\n\n배열의 첫 원소로 `{ level: 0, children: [] }`을 두면, 부모가 없는 제목도 같은 코드로 처리할 수 있습니다. 이 객체의 `children`이 반환할 배열입니다.",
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
      hint: "`app.js`는 `convert`가 반환한 객체에서 `html`과 `toc`를 읽어 화면에 넣습니다. 두 속성이 모두 있는지, `toc`가 HTML 문자열이 아니라 `buildToc`가 반환한 배열인지 확인합니다.",
    },
    {
      id: "t-stats",
      taskId: "stats",
      title: "문자와 단어 세기",
      code: js`
const fence = "\`\`\`";
const source = "# 사과\n\n사과와 배, **사과** 그리고 배\n\n" + fence + "js\nconst 사과 = 사과;\n" + fence;
const { letters, words, minutes, top } = readStats(source) ?? {};
equal([letters, words, minutes], [13, 6, 1], "차례로 letters, words, minutes입니다.");
equal(top, [["사과", 2]], "자주 나온 단어입니다.");
equal(readStats("> 가족 👨‍👩‍👧").letters, 3, "화면에 보이는 이모지 하나는 문자 하나로 셉니다.");
equal([readStats("").minutes, readStats("가".repeat(500)).minutes, readStats("가".repeat(501)).minutes], [0, 1, 2], "문자가 0개, 500개, 501개일 때의 minutes입니다.");
equal(readStats("Set map set Map 배열 배열 배열 함수 함수 객체 객체 끝").top, [["배열", 3], ["set", 2], ["map", 2]], "횟수가 같으면 먼저 나온 단어가 앞에 옵니다.");
`,
      hint: "블록의 배열을 전달받아 표시의 기호를 뺀 텍스트를 반환하는 함수를 재귀로 만듭니다. 제목과 문단은 `inlineText(parseInline(block.text))`이고, 목록은 항목마다 같은 방법을 사용합니다. 인용은 `block.blocks`를 전달해 같은 함수를 다시 호출합니다. 블록과 항목 사이를 줄바꿈으로 연결해야 앞뒤의 단어가 하나로 붙지 않습니다.\n\n문자는 `granularity`를 `\"grapheme\"`으로 지정한 `Intl.Segmenter`로 나누어 공백이 아닌 조각만 셉니다. 단어의 횟수는 Map에 저장합니다. Map은 추가한 순서를 유지하고 `sort`는 비교 결과가 같은 원소의 순서를 유지하므로, 횟수만 비교해도 먼저 나온 단어가 앞에 옵니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      lang: "javascript",
      title: "마크다운 표 읽기",
      prompt: md`
마크다운의 표를 읽어 객체로 바꾸는 함수 \`readTable(lines)\`를 완성합니다. 마크다운에서는 세로줄(\`|\`)로 셀을 구분해 표를 만듭니다. **셀(cell)**은 표에서 행과 열이 만나는 칸 하나입니다.

**전달받는 값**: 줄을 하나씩 저장한 문자열의 배열 \`lines\`입니다. 첫 줄은 열의 제목, 둘째 줄은 열의 정렬 방법, 셋째 줄부터는 내용입니다. 정렬 방법은 셀의 내용을 왼쪽, 오른쪽, 중앙 중 어디에 맞출지 나타내며, 원소의 순서를 바꾸는 정렬과는 다릅니다. 다음은 네 줄로 된 표의 예입니다.

\`\`\`text
| 이름 | 가격 | 메모 |
| :--- | ---: | --- |
| 연필 | 500 | 검정 |
| 공책 | 1,200 |
\`\`\`

**반환하는 값**: 객체 \`{ align, head, rows }\`입니다. 표가 아니면 \`null\`을 반환합니다. 위의 표를 전달한 결과는 다음과 같습니다.

| 속성 | 뜻 | 위의 표의 결과 |
| --- | --- | --- |
| \`align\` | 열마다 지정한 정렬 방법 | \`["left", "right", ""]\` |
| \`head\` | 제목 줄의 셀 | \`["이름", "가격", "메모"]\` |
| \`rows\` | 내용 줄마다 만든 셀의 배열 | \`[["연필", "500", "검정"], ["공책", "1,200", ""]]\` |

**규칙**

1. 셀의 앞뒤 공백을 없앱니다. 줄의 양 끝에 있는 \`|\`는 생략할 수 있으며, 생략해도 결과가 같아야 합니다.
2. 정렬 줄의 셀은 \`-\`가 한 개 이상 이어진 모양이고, 앞이나 뒤에 \`:\`이 붙을 수 있습니다. \`:---\`은 \`"left"\`, \`---:\`은 \`"right"\`, \`:---:\`은 \`"center"\`, \`---\`은 빈 문자열로 바꿉니다.
3. 바로 앞에 백슬래시가 있는 \`|\`는 셀을 구분하는 기호가 아니라 셀의 내용입니다. 결과에서는 백슬래시를 없애고 \`|\`만 남깁니다.
4. 내용 줄의 셀이 제목 줄보다 적으면 빈 문자열로 채우고, 많으면 남는 셀을 버립니다.
5. 줄이 두 개보다 적거나, 정렬 줄에 2번의 모양이 아닌 셀이 있으면 표가 아닙니다. 정렬 줄과 제목 줄의 셀 개수가 달라도 표가 아닙니다.
`,
      starter: js`
function readTable(lines) {
  // TODO: 줄 하나를 셀의 배열로 나누는 함수부터 만듭니다.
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
        "줄 하나를 셀의 배열로 나누는 함수를 먼저 만듭니다. 제목 줄, 정렬 줄, 내용 줄에 모두 사용할 수 있습니다. 이 함수는 줄의 앞뒤 공백과 양 끝의 `|`를 없앤 다음, 남은 `|`를 기준으로 나눕니다. 이어서 정렬 줄의 셀 하나를 `\"left\"` 같은 값으로 바꾸는 함수를 만들고, 표가 아닌 경우를 검사합니다.",
        "`split(\"|\")`은 셀의 내용으로 쓴 `|`에서도 줄을 나눕니다. 바로 앞에 백슬래시가 없는 `|`만 찾으려면 `/(?<!\\\\)\\|/`를 사용합니다. `(?<!…)`는 바로 앞에 괄호 안의 모양이 없을 때만 일치한다는 뜻이고, `\\\\`는 백슬래시 한 개를 나타냅니다. 줄 끝의 `|`를 없앨 때도 같은 조건이 필요합니다.",
        "셀로 나누는 함수는 네 단계입니다. `line.trim().replace(/^\\|/, \"\")`로 맨 앞의 `|`를, 이어서 `.replace(/(?<!\\\\)\\|$/, \"\")`로 맨 끝의 `|`를 없앱니다. `.split(/(?<!\\\\)\\|/)`로 나눈 다음 `.map((c) => c.trim().replaceAll(\"\\\\|\", \"|\"))`로 셀마다 공백과 백슬래시를 없앱니다.\n\n정렬 줄의 셀은 `/^:?-+:?$/`에 일치하는지 검사하고, `startsWith(\":\")`와 `endsWith(\":\")`로 `:`이 있는 위치를 확인합니다. 내용 줄은 `head.map((_, i) => row[i] ?? \"\")`로 제목 줄과 길이를 맞춥니다. `_`는 사용하지 않는 매개변수에 붙인 이름입니다. `row[i]`가 없으면 `??` 뒤의 빈 문자열을 사용합니다.",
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
문서를 고치기 전과 고친 뒤의 줄을 비교해, 지운 줄과 추가한 줄을 나타내는 함수 \`diffLines(before, after)\`를 완성합니다. 파일의 변경 이력을 관리하는 프로그램인 Git도 바뀐 부분을 이 형식으로 보여 줍니다.

**전달받는 값**: 고치기 전의 줄을 저장한 배열 \`before\`와 고친 뒤의 줄을 저장한 배열 \`after\`입니다. 두 배열의 원소는 모두 문자열입니다.

**반환하는 값**: 줄마다 맨 앞에 다음 기호를 하나씩 붙인 문자열의 배열입니다.

| 줄의 종류 | 앞에 붙이는 기호 |
| --- | --- |
| 그대로인 줄 | 공백 한 개 |
| 지운 줄 | \`-\` |
| 추가한 줄 | \`+\` |

**규칙**

1. 결과에서 \`+\` 줄을 빼면 \`before\`의 줄이, \`-\` 줄을 빼면 \`after\`의 줄이 원래 순서대로 남아야 합니다.
2. 지운 줄과 추가한 줄을 합한 수가 **가장 적어야** 합니다. 시작 코드처럼 모두 지우고 모두 추가하면 1번은 만족하지만 2번은 만족하지 않습니다.
3. 같은 위치에서 줄을 지우고 추가했으면 지운 줄을 먼저 둡니다.
4. 줄이 300개씩이고 모두 달라도 곧바로 끝나야 합니다.
5. 전달받은 배열은 변경하지 않습니다.

다음은 둘째 줄을 \`나\`에서 \`라\`로 고친 예입니다.

| \`before\` | \`after\` | 결과 |
| --- | --- | --- |
| \`["가", "나", "다"]\` | \`["가", "라", "다"]\` | \`[" 가", "-나", "+라", " 다"]\` |
`,
      starter: js`
function diffLines(before, after) {
  // TODO: 그대로 두는 줄이 가장 많아지도록 선택합니다.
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
        "그대로 두는 줄이 많을수록 바뀐 줄은 적습니다. 그래서 순서를 유지하면서 그대로 둘 수 있는 줄의 최댓값을 먼저 계산합니다. `before`의 인덱스 `i`부터 끝까지와 `after`의 인덱스 `j`부터 끝까지를 비교했을 때의 최댓값을 `best(i, j)`라 합니다. 어느 한쪽에 남은 줄이 없으면 이 값은 0입니다.",
        "`before[i]`와 `after[j]`가 같으면 `best(i, j)`는 `1 + best(i + 1, j + 1)`입니다. 다르면 두 줄 가운데 하나를 건너뛰므로 `best(i + 1, j)`와 `best(i, j + 1)` 가운데 큰 값입니다.\n\n이 식을 재귀 함수로만 작성하면 같은 `i`와 `j`의 값을 여러 번 다시 계산해 오래 걸립니다. 배열의 배열 `best[i][j]`에 결과를 저장하면 한 번씩만 계산합니다. 먼저 0으로 채운 배열 `new Array(after.length + 1).fill(0)`을 `before.length + 1`개 따로 만들어 `best`에 저장합니다. 길이에 1을 더하면 `i + 1`과 `j + 1`의 값도 읽을 수 있고, 남은 줄이 없는 위치의 값은 0이 됩니다. 식에 뒤쪽의 값이 필요하므로 마지막 인덱스부터 거꾸로 채웁니다.",
        "`best`를 채운 다음 `i`와 `j`를 0부터 늘리면서 줄을 하나씩 결정합니다. 두 줄이 같으면 그대로 두고 `i`와 `j`를 모두 1 늘립니다. 다르면 `best[i + 1][j] >= best[i][j + 1]`일 때 `before[i]`를 지운 줄로 처리하고, 아니면 `after[j]`를 추가한 줄로 처리합니다. 한쪽 배열이 끝나면 다른 쪽에 남은 줄을 모두 지운 줄이나 추가한 줄로 처리합니다.",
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
- 설계 설명 1번의 예: 같은 노드에서 HTML과 텍스트를 모두 만들 수 있다, 표시 안의 표시를 재귀로 처리할 수 있다, 단계마다 따로 확인할 수 있다. "코드가 깔끔하다"처럼 이유가 없는 답은 절반만 줍니다.
- 설계 설명 2번은 \`escapeHtml\`을 호출하는 줄(텍스트, 주소, 언어 이름)과 \`safeHref\`에서 허용 목록을 확인하는 줄을 모두 짚어야 합니다. "\`<script>\`를 지웠다"는 답은 틀린 이해입니다.
- 설계 설명 3번은 줄마다 정해진 수의 정규식을 검사하므로 약 열 배라는 답이 기준입니다. 인용을 다시 읽는 만큼 더 든다는 점, 인용 안의 인용이 깊으면 그만큼 반복한다는 점까지 쓰면 우수 답안입니다. \`shift()\`로 앞에서부터 줄을 뺐다면 더 느릴 수 있다는 점을 알고 있는지 봅니다.
- 기울임 안의 굵게(\`*가 **나** 다*\`), 목록 안의 목록, 줄 끝의 공백 두 개는 요구하지 않습니다. 잘못 바뀌어도 감점하지 않습니다.
`,
});
