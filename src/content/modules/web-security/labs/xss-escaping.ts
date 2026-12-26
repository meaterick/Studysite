import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "자동으로 이스케이프하는 템플릿",
    prompt: md`
서버가 HTML을 문자열로 만들 때 사용하는 두 함수 \`escapeHtml\`과 \`html\`을 완성합니다. \`html\`은 값을 넣을 때마다 이스케이프를 자동으로 적용하므로, 이스케이프를 빠뜨리는 실수를 막을 수 있습니다.

### \`escapeHtml(value)\`

- **전달받는 값**: 문자열이나 수 같은 값 하나입니다.
- **반환하는 값**: 값을 문자열로 바꾼 뒤 다음 다섯 문자를 이스케이프한 문자열입니다.

| 문자 | \`&\` | \`<\` | \`>\` | \`"\` | \`'\` |
| --- | --- | --- | --- | --- | --- |
| 바꾼 표기 | \`&amp;\` | \`&lt;\` | \`&gt;\` | \`&quot;\` | \`&#39;\` |

### \`html\`

\`html\`은 템플릿 문자열 바로 앞에 이름을 붙여 호출하는 함수입니다. 이 문법을 **태그드 템플릿(tagged template)**이라 합니다. \`\` html\`<p>\${name}</p>\` \`\`를 실행하면 JavaScript가 다음 두 값을 전달하며 함수를 호출합니다.

- \`strings\`: \`\${}\` 바깥에 작성한 문자열의 배열입니다. 이 예에서는 \`["<p>", "</p>"]\`입니다.
- \`values\`: \`\${}\` 안에 든 값의 배열입니다. 이 예에서는 \`[name]\`입니다.

**반환하는 값**은 \`strings\`의 문자열과 처리한 값을 번갈아 이어 붙여 만든 \`Html\` 객체입니다. 시작 코드의 \`class Html\`은 이 객체를 만드는 방법을 정한 부분입니다. \`new Html(문자열)\`은 문자열을 \`text\` 속성에 저장한 객체를 만들고, \`String(객체)\`는 그 문자열을 반환합니다.

\`\${}\` 안에 든 값은 다음 규칙으로 처리합니다.

1. \`Html\` 객체이면 이미 이스케이프한 HTML이므로 \`text\`를 **그대로** 넣습니다. 그래서 \`html\`로 만든 결과를 다른 \`html\` 안에 넣을 수 있습니다.
2. 배열이면 원소마다 같은 규칙을 적용하고 결과를 이어 붙입니다.
3. \`null\`, \`undefined\`, \`false\`는 빈 문자열로 바꿉니다. \`0\`은 \`"0"\`으로 넣습니다.
4. 나머지 값은 \`escapeHtml\`로 바꿉니다.

예를 들어 \`name\`이 \`"<b>민지</b>"\`이면 \`\` String(html\`<p>\${name}</p>\`) \`\`의 결과는 \`<p>&lt;b&gt;민지&lt;/b&gt;</p>\`입니다.
`,
    starter: js`
class Html {
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

function escapeHtml(value) {
  // TODO: 다섯 문자를 이스케이프한 표기로 바꿉니다.
  return String(value);
}

// strings는 \${} 바깥에 작성한 문자열의 배열, values는 \${}
// 안에 든 값의 배열입니다.
// html\`<p>\${a}와 \${b}</p>\`이면 strings는 ["<p>", "와 ", "</p>"],
// values는 [a, b]입니다.
function html(strings, ...values) {
  // TODO: 문자열과 값을 번갈아 이어 붙입니다. 값은 규칙에 따라 처리합니다.
  return new Html(strings.join(""));
}

const comments = [{ name: "민지", text: "좋아요" }, { name: "<b>해커</b>", text: '<img src=x onerror="alert(1)">' }];
console.log(String(html\`<ul>\${comments.map((c) => html\`<li>\${c.name}: \${c.text}</li>\`)}</ul>\`));
`,
    tests: js`
test("escapeHtml: 다섯 문자를 이스케이프한다", () => {
  equal(escapeHtml('<a href="x">\'A&B\'</a>'), "&lt;a href=&quot;x&quot;&gt;&#39;A&amp;B&#39;&lt;/a&gt;");
  equal(escapeHtml("&lt;"), "&amp;lt;", "사용자가 &lt;를 직접 입력한 경우입니다. 화면에 &lt;가 그대로 보이려면 &도 바꾸어야 합니다.");
  equal(escapeHtml(3), "3", "수를 전달한 경우입니다.");
});

test("html: 값을 이스케이프한다", () => {
  const name = "<b>민지</b>";
  equal(String(html\`<p title="\${'"'}">\${name}</p>\`), '<p title="&quot;">&lt;b&gt;민지&lt;/b&gt;</p>');
});

test("html: Html 객체를 넣으면 다시 이스케이프하지 않는다", () => {
  const inner = html\`<b>\${"A&B"}</b>\`;
  equal(String(html\`<p>\${inner}</p>\`), "<p><b>A&amp;B</b></p>");
});

test("html: 배열의 원소를 처리해 이어 붙인다", () => {
  equal(String(html\`<ul>\${["<", 2].map((x) => html\`<li>\${x}</li>\`)}</ul>\`), "<ul><li>&lt;</li><li>2</li></ul>");
  equal(String(html\`\${["<i>", "나"]}\`), "&lt;i&gt;나", "배열 안의 문자열도 이스케이프해야 합니다.");
});

test("html: null, undefined, false는 빈 문자열로 바꾸고 0은 넣는다", () => {
  equal(String(html\`[\${null}\${undefined}\${false}\${0}]\`), "[0]");
});

test("html: text 속성이 있어도 Html 객체가 아니면 이스케이프한다", () => {
  equal(String(html\`<p>\${{ text: "<b>", toString() { return "<b>"; } }}</p>\`), "<p>&lt;b&gt;</p>", "Html이 아닌 객체를 넣은 경우입니다.");
});
`,
    hints: [
      "세 단계로 나누어 작성합니다. 먼저 `escapeHtml`을 완성합니다. `문자열.replaceAll(\"<\", \"&lt;\")`은 문자열에 있는 `<`를 모두 바꿉니다. 다음으로 값 하나를 규칙에 따라 문자열로 바꾸는 함수(예: `part`)를 따로 만듭니다. 마지막으로 `html`에서 `strings`와 처리한 값을 번갈아 이어 붙입니다.",
      "틀리기 쉬운 곳은 세 가지입니다. 첫째, 다섯 문자를 하나씩 차례로 바꾼다면 `&`를 가장 먼저 바꿉니다. 나중에 바꾸면 `&lt;`의 `&`까지 바뀝니다. 둘째, 값이 배열이면 원소마다 같은 함수를 다시 호출합니다. 셋째, `Html` 객체인지는 `value instanceof Html`로 확인합니다. `new Html(…)`로 만든 객체이면 `true`입니다. `text` 속성이 있는지로 확인하면 다른 객체도 안전하다고 잘못 판정합니다.",
      "`escapeHtml`은 `` String(value).replace(/[&<>\"']/g, (c) => TABLE[c]) ``를 반환합니다. `/[&<>\"']/g`는 다섯 문자를 모두 찾는 식이고, 찾은 문자가 `c`로 전달됩니다. `TABLE`은 `{ \"&\": \"&amp;\", \"<\": \"&lt;\" }`처럼 문자마다 바꿀 표기를 저장한 객체로, 다섯 문자를 모두 작성합니다.\n\n이어 붙이는 코드는 `strings.reduce((out, s, i) => out + part(values[i - 1]) + s)`입니다. 초깃값을 전달하지 않으면 `out`은 `strings[0]`, `i`는 1에서 시작합니다. `strings`의 원소는 항상 `values`보다 하나 많습니다. 결과를 `new Html(…)`에 전달해 반환합니다.",
    ],
    solution: js`
class Html {
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

const TABLE = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => TABLE[c]);
}

function part(value) {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(part).join("");
  if (value === null || value === undefined || value === false) return "";
  return escapeHtml(value);
}

function html(strings, ...values) {
  return new Html(strings.reduce((out, s, i) => out + part(values[i - 1]) + s));
}

const comments = [{ name: "민지", text: "좋아요" }, { name: "<b>해커</b>", text: '<img src=x onerror="alert(1)">' }];
console.log(String(html\`<ul>\${comments.map((c) => html\`<li>\${c.name}: \${c.text}</li>\`)}</ul>\`));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "댓글 화면의 XSS 막기",
    prompt: md`
댓글 하나를 화면에 추가하는 함수 \`showComment({ name, site, text })\`를 안전하게 고칩니다. 시작 코드는 값을 HTML 문자열에 이어 붙이므로 댓글에 든 코드가 실행됩니다. 시작 코드를 실행하면 배경색이 바뀌는 것으로 확인할 수 있습니다.

**전달받는 값**은 댓글의 정보를 저장한 객체입니다.

- \`name\`: 작성자의 이름
- \`site\`: 작성자가 입력한 홈페이지 주소. 빈 문자열이거나 값이 없을 수 있습니다.
- \`text\`: 댓글의 본문

**결과**: 반환하는 값은 없습니다. 호출할 때마다 \`#comments\`의 끝에 \`<li>\` 요소 하나를 추가합니다.

**규칙**

1. \`<li>\` 안의 \`<strong>\`에 이름을, \`<p>\`에 본문을 **입력한 그대로** 표시합니다. 태그를 입력했으면 태그도 문자로 보입니다.
2. \`site\`가 \`http:\`나 \`https:\` 주소이면 \`<strong>\` 안에 링크(\`<a>\`)를 만들고 링크에 이름을 표시합니다. \`href\`에는 주소를, \`rel\`에는 \`nofollow noopener\`를 지정합니다.
3. \`site\`가 없거나, \`javascript:\` 같은 다른 주소이거나, 주소로 읽을 수 없으면 링크 없이 이름만 표시합니다.

\`rel\`은 링크의 성격을 나타내는 속성입니다. \`nofollow\`는 사이트가 추천하는 링크가 아니라고 검색 엔진에 알리고, \`noopener\`는 새 창에 열린 페이지가 원래 창을 조작하지 못하게 합니다.

예를 들어 이름이 \`민지\`, 주소가 \`https://minji.example/blog\`, 본문이 \`안녕\`이면 추가되는 요소는 다음과 같습니다.

\`\`\`html
<li>
  <strong><a href="https://minji.example/blog"
             rel="nofollow noopener">민지</a></strong>
  <p>안녕</p>
</li>
\`\`\`
`,
    starter: js`
const comments = [
  { name: "민지", site: "https://minji.example/blog", text: "글 잘 읽었습니다. a < b 부분이 궁금해요." },
  { name: "손님", site: "javascript:document.body.append('실행됨')", text: '<img src=x onerror="document.body.style.background=\'mistyrose\'">재미있네요' },
  { name: "<b>준호</b>", site: "", text: "첫 줄" },
];

function showComment({ name, site, text }) {
  // TODO: HTML 문자열을 이어 붙이지 않고 요소를 만들어 추가합니다.
  // 주소(site)도 확인합니다.
  document.querySelector("#comments").insertAdjacentHTML(
    "beforeend",
    \`<li><strong><a href="\${site}">\${name}</a></strong><p>\${text}</p></li>\`,
  );
}

comments.forEach(showComment);
`,
    page: {
      html: `<h2>댓글</h2>
<ul id="comments"></ul>
`,
      css: `#comments { padding: 0; list-style: none; }
#comments li { padding: 8px 0; border-bottom: 1px solid gainsboro; }
#comments p { margin: 4px 0; white-space: pre-line; }
`,
    },
    tests: js`
const last = () => $$("#comments > li").at(-1);
const add = (changes) => { showComment({ name: "시험", site: "", text: "글", ...changes }); return last(); };

test("입력한 문자열을 그대로 표시한다", () => {
  equal($$("#comments > li p").map((p) => p.textContent), ["글 잘 읽었습니다. a < b 부분이 궁금해요.", '<img src=x onerror="document.body.style.background=\'mistyrose\'">재미있네요', "첫 줄"], "본문에 표시된 문자열입니다.");
  equal($$("#comments > li strong").map((el) => el.textContent), ["민지", "손님", "<b>준호</b>"], "이름에 표시된 문자열입니다.");
});

test("이름과 본문에 든 코드가 실행되지 않는다", async () => {
  add({ name: '<img src=x onerror="window.byName=1">', text: '<svg onload="window.byText=1"></svg><img src=x onerror="window.byText=1">' });
  await wait(150);
  equal([window.byName, window.byText], [undefined, undefined], "이름과 본문에 든 코드가 실행되면 저장되는 값입니다. undefined가 아니면 코드가 실행된 것입니다.");
  equal(document.querySelectorAll("#comments img, #comments svg").length, 0, "댓글에 든 태그로 만들어진 img, svg 요소의 개수입니다.");
});

test("http나 https 주소이면 이름을 링크로 만든다", () => {
  const link = $("#comments > li a");
  equal([link.textContent, link.getAttribute("href"), link.getAttribute("rel")], ["민지", "https://minji.example/blog", "nofollow noopener"], "링크의 [텍스트, href, rel]입니다.");
  equal(add({ site: "http://a.example/" }).querySelector("a")?.textContent, "시험", "http 주소인 경우입니다.");
});

test("위험한 주소는 링크로 만들지 않는다", () => {
  for (const site of ["javascript:alert(1)", " JavaScript:alert(1)", "java\nscript:alert(1)", "data:text/html,<b>x</b>", "vbscript:x"]) {
    const li = add({ site });
    equal(li.querySelector("a"), null, "주소가 " + JSON.stringify(site) + "일 때 찾은 링크 요소입니다. 링크가 없어야 합니다.");
    equal(li.querySelector("strong").textContent, "시험", "링크를 만들지 않아도 이름은 표시해야 합니다.");
  }
});

test("주소가 없거나 읽을 수 없으면 링크를 만들지 않는다", () => {
  for (const site of ["", undefined, null, "주소가 아닌 문장", "https://"]) equal(add({ site }).querySelector("a"), null, "주소가 " + JSON.stringify(site) + "일 때 찾은 링크 요소입니다. 링크가 없어야 합니다.");
});

test("주소에 든 따옴표로 새 속성을 만들지 못한다", () => {
  const li = add({ site: 'https://a.example/" onmouseover="window.out=1' });
  const link = li.querySelector("a");
  ok(!link || link.getAttribute("onmouseover") === null, "주소에 든 onmouseover가 링크의 속성으로 만들어졌습니다.");
});
`,
    hints: [
      "두 단계로 나누어 고칩니다. 먼저 `document.createElement`로 `li`, `strong`, `p`를 만들고, 이름과 본문을 `textContent`로 넣어 코드가 실행되지 않게 합니다. 그다음 주소를 확인해 링크를 만들지 정합니다.",
      "`javascript:`로 시작하는 주소만 찾아 막으면, 대소문자나 줄바꿈을 섞은 주소를 놓칩니다. 반대로 `http:`와 `https:`인 주소만 허용합니다. `new URL(site)`는 브라우저와 같은 규칙으로 주소를 읽고, `protocol` 속성에 `\"https:\"` 같은 값을 저장합니다. 주소로 읽을 수 없으면 오류가 발생하므로 `try…catch`로 처리합니다.",
      "주소를 확인하는 함수 `isWebUrl(site)`를 따로 만듭니다. `try` 안에서는 `return [\"http:\", \"https:\"].includes(new URL(site).protocol);`을 실행하고, `catch` 안에서는 `return false;`를 실행합니다.\n\n결과가 `true`이면 `a` 요소를 만들어 `href`, `rel`, `textContent`를 지정하고 `strong`에 추가합니다. `false`이면 `strong.textContent`에 이름을 대입합니다. 마지막으로 `li.append(strong, p)`를 실행하고 `li`를 `#comments`에 추가합니다.",
    ],
    solution: js`
const comments = [
  { name: "민지", site: "https://minji.example/blog", text: "글 잘 읽었습니다. a < b 부분이 궁금해요." },
  { name: "손님", site: "javascript:document.body.append('실행됨')", text: '<img src=x onerror="document.body.style.background=\'mistyrose\'">재미있네요' },
  { name: "<b>준호</b>", site: "", text: "첫 줄" },
];

function isWebUrl(site) {
  try {
    return ["http:", "https:"].includes(new URL(site).protocol);
  } catch {
    return false;
  }
}

function showComment({ name, site, text }) {
  const li = document.createElement("li");
  const strong = document.createElement("strong");
  const p = document.createElement("p");
  p.textContent = text;
  if (isWebUrl(site)) {
    const link = document.createElement("a");
    link.href = site;
    link.rel = "nofollow noopener";
    link.textContent = name;
    strong.append(link);
  } else {
    strong.textContent = name;
  }
  li.append(strong, p);
  document.querySelector("#comments").append(li);
}

comments.forEach(showComment);
`,
  },
]);
