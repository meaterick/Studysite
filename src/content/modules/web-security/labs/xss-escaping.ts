import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "저절로 이스케이프하는 템플릿",
    prompt: md`
서버에서 HTML을 글로 만들 때 쓰는 두 함수를 완성합니다.

**\`escapeHtml(value)\`** 는 값을 글로 바꾸고 \`&\`, \`<\`, \`>\`, \`"\`, \`'\`를 각각 \`&amp;\`, \`&lt;\`, \`&gt;\`, \`&quot;\`, \`&#39;\`로 바꿉니다.

**\`html\`** 은 템플릿 문자열 앞에 붙여 쓰는 함수입니다. \`\` html\`<p>\${name}</p>\` \`\`처럼 적으면 \`\${}\`에 든 값을 **저절로 이스케이프**합니다. 결과는 \`Html\` 객체이고 글로 바꾸면(\`String(결과)\`) HTML이 나옵니다.

\`\${}\`에 든 값은 다음과 같이 처리합니다.
- \`Html\` 객체이면 이미 안전하므로 **그대로** 넣습니다. 그래서 \`html\`로 만든 조각을 다른 \`html\` 안에 넣을 수 있습니다.
- 배열이면 안의 것을 같은 규칙으로 처리해 이어 붙입니다.
- \`null\`, \`undefined\`, \`false\`는 빈 글로 바꿉니다. \`0\`은 \`0\`입니다.
- 나머지는 \`escapeHtml\`로 바꿉니다.
`,
    starter: js`
class Html {
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

function escapeHtml(value) {
  // TODO: 다섯 글자를 바꿉니다.
  return String(value);
}

// strings는 \${} 바깥의 글, values는 \${} 안의 값입니다.
// html\`<p>\${a}와 \${b}</p>\`이면 strings는 ["<p>", "와 ", "</p>"], values는 [a, b]입니다.
function html(strings, ...values) {
  // TODO: 글과 값을 번갈아 이어 붙입니다. 값은 규칙대로 처리합니다.
  return new Html(strings.join(""));
}

const comments = [{ name: "민지", text: "좋아요" }, { name: "<b>해커</b>", text: '<img src=x onerror="alert(1)">' }];
console.log(String(html\`<ul>\${comments.map((c) => html\`<li>\${c.name}: \${c.text}</li>\`)}</ul>\`));
`,
    tests: js`
test("escapeHtml: 다섯 글자를 바꾼다", () => {
  equal(escapeHtml('<a href="x">\'A&B\'</a>'), "&lt;a href=&quot;x&quot;&gt;&#39;A&amp;B&#39;&lt;/a&gt;");
  equal(escapeHtml("&lt;"), "&amp;lt;", "이미 &lt;라고 적힌 글입니다. 쓴 사람이 적은 그대로 보여야 합니다.");
  equal(escapeHtml(3), "3", "수를 넣은 경우입니다.");
});

test("html: 값을 이스케이프한다", () => {
  const name = "<b>민지</b>";
  equal(String(html\`<p title="\${'"'}">\${name}</p>\`), '<p title="&quot;">&lt;b&gt;민지&lt;/b&gt;</p>');
});

test("html: 만든 조각을 넣으면 두 번 바꾸지 않는다", () => {
  const inner = html\`<b>\${"A&B"}</b>\`;
  equal(String(html\`<p>\${inner}</p>\`), "<p><b>A&amp;B</b></p>");
});

test("html: 배열을 이어 붙인다", () => {
  equal(String(html\`<ul>\${["<", 2].map((x) => html\`<li>\${x}</li>\`)}</ul>\`), "<ul><li>&lt;</li><li>2</li></ul>");
  equal(String(html\`\${["<i>", "나"]}\`), "&lt;i&gt;나", "배열 안의 글도 이스케이프해야 합니다.");
});

test("html: 빈 값은 넣지 않고 0은 넣는다", () => {
  equal(String(html\`[\${null}\${undefined}\${false}\${0}]\`), "[0]");
});

test("직접 만든 객체는 안전하다고 믿지 않는다", () => {
  equal(String(html\`<p>\${{ text: "<b>", toString() { return "<b>"; } }}</p>\`), "<p>&lt;b&gt;</p>", "Html이 아닌 객체를 넣은 경우입니다.");
});
`,
    hints: [
      "`escapeHtml`부터 합니다. 다섯 글자를 한꺼번에 찾아 표에서 바꾸면 순서를 걱정하지 않아도 됩니다. 하나씩 바꾼다면 `&`를 가장 먼저 바꿔야 합니다.",
      "값 하나를 처리하는 함수를 따로 만들고, 배열이면 자기 자신을 다시 부릅니다. 이미 안전한지는 `value instanceof Html`로 확인합니다. `text`라는 속성이 있는지로 확인하면 속을 수 있습니다.",
      "`` value.replace(/[&<>\"']/g, (c) => TABLE[c]) ``로 바꿉니다. 이어 붙이기는 `strings.reduce((out, s, i) => out + part(values[i - 1]) + s)`입니다. `strings`가 언제나 `values`보다 하나 많습니다.",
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
    title: "댓글 화면의 구멍 막기",
    prompt: md`
시작 코드의 댓글 화면은 동작하지만 구멍이 있습니다. 실행하면 댓글에 적힌 코드가 배경색을 바꿉니다. 다음을 지키도록 고칩니다.

- 댓글마다 \`#comments\`에 \`<li>\` 하나를 넣습니다. 이름은 \`<strong>\`, 본문은 \`<p>\`에 **쓴 그대로** 보입니다. 태그를 적었으면 태그의 글자가 보입니다.
- 주소(\`site\`)가 \`http:\`나 \`https:\`이면 이름을 링크(\`<a>\`)로 감쌉니다. 링크에는 \`rel="nofollow noopener"\`를 적습니다.
- 주소가 없거나, 그 밖의 것이거나(\`javascript:\` 등), 주소로 읽을 수 없으면 링크 없이 이름만 보여 줍니다.
`,
    starter: js`
const comments = [
  { name: "민지", site: "https://minji.example/blog", text: "글 잘 읽었습니다. a < b 부분이 궁금해요." },
  { name: "손님", site: "javascript:document.body.append('실행됨')", text: '<img src=x onerror="document.body.style.background=\'mistyrose\'">재미있네요' },
  { name: "<b>준호</b>", site: "", text: "첫 줄" },
];

function showComment({ name, site, text }) {
  // TODO: HTML을 이어 붙이지 않고 요소를 만들어 넣습니다. 주소도 확인합니다.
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

test("쓴 글을 그대로 보여 준다", () => {
  equal($$("#comments > li p").map((p) => p.textContent), ["글 잘 읽었습니다. a < b 부분이 궁금해요.", '<img src=x onerror="document.body.style.background=\'mistyrose\'">재미있네요', "첫 줄"], "본문의 글입니다.");
  equal($$("#comments > li strong").map((el) => el.textContent), ["민지", "손님", "<b>준호</b>"], "이름의 글입니다.");
});

test("글에 적힌 코드가 실행되지 않는다", async () => {
  add({ name: '<img src=x onerror="window.byName=1">', text: '<svg onload="window.byText=1"></svg><img src=x onerror="window.byText=1">' });
  await wait(150);
  equal([window.byName, window.byText], [undefined, undefined], "이름과 본문에 적힌 코드가 남긴 값입니다. undefined가 아니면 실행된 것입니다.");
  equal(document.querySelectorAll("#comments img, #comments svg").length, 0, "댓글이 만든 그림 요소의 수입니다.");
});

test("https 주소면 이름이 링크다", () => {
  const link = $("#comments > li a");
  equal([link.textContent, link.getAttribute("href"), link.getAttribute("rel")], ["민지", "https://minji.example/blog", "nofollow noopener"], "[글, href, rel]입니다.");
  equal(add({ site: "http://a.example/" }).querySelector("a")?.textContent, "시험", "http 주소인 경우입니다.");
});

test("위험한 주소는 링크로 만들지 않는다", () => {
  for (const site of ["javascript:alert(1)", " JavaScript:alert(1)", "java\nscript:alert(1)", "data:text/html,<b>x</b>", "vbscript:x"]) {
    const li = add({ site });
    equal(li.querySelector("a"), null, "주소가 " + JSON.stringify(site) + "일 때 링크 요소입니다.");
    equal(li.querySelector("strong").textContent, "시험", "링크가 없어도 이름은 보여야 합니다.");
  }
});

test("없거나 읽을 수 없는 주소도 견딘다", () => {
  for (const site of ["", undefined, null, "그냥 글", "https://"]) equal(add({ site }).querySelector("a"), null, "주소가 " + JSON.stringify(site) + "일 때 링크 요소입니다.");
});

test("따옴표로 속성을 빠져나가지 못한다", () => {
  const li = add({ site: 'https://a.example/" onmouseover="window.out=1' });
  const link = li.querySelector("a");
  ok(!link || link.getAttribute("onmouseover") === null, "주소에 적힌 onmouseover가 속성이 되었습니다.");
});
`,
    hints: [
      "두 문제를 나누어 풉니다. 먼저 `createElement`와 `textContent`로 바꾸어 글이 실행되지 않게 하고, 그다음 주소를 확인합니다.",
      "주소가 `javascript:`로 시작하는지 찾아 막으면 대소문자나 줄바꿈을 섞은 주소를 놓칩니다. 반대로 `http:`와 `https:`인 것만 통과시킵니다. 브라우저와 같은 방법으로 읽으려면 `new URL(site)`의 `protocol`을 봅니다.",
      "`function isWebUrl(site) { try { return [\"http:\", \"https:\"].includes(new URL(site).protocol); } catch { return false; } }`로 확인합니다. 통과하면 `a`를 만들어 `href`와 `rel`을 넣고, 아니면 이름의 글만 `strong`에 넣습니다.",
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
