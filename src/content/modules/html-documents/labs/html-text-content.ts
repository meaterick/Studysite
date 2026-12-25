import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "요리법을 목록으로 정리하기",
    prompt: md`
\`<br>\`과 기호로 모양만 흉내 낸 요리법을 뜻에 맞는 태그로 바꿉니다. 글의 내용은 바꾸지 않습니다.

- "기본 정보"는 이름과 값의 짝(\`분량\`, \`시간\`)으로 만듭니다.
- "재료" 세 가지는 순서가 없는 목록입니다. 양념에 딸린 두 가지는 **양념 항목 안의 목록**으로 넣습니다.
- "순서" 세 단계는 순서가 있는 목록입니다.
- 마지막 문장에서 \`반드시\`만 중요한 말로 표시하고, 조사가 띄어지지 않게 붙여 씁니다.
`,
    starter: html`
<h1>두부조림</h1>

<h2>기본 정보</h2>
<!-- TODO: 이름과 값의 목록으로 바꿉니다. -->
분량: 2인분<br>
시간: 20분<br>

<h2>재료</h2>
<!-- TODO: 순서가 없는 목록으로 바꿉니다. -->
- 두부 한 모<br>
- 대파 한 대<br>
- 양념<br>
&nbsp;&nbsp;- 간장 세 숟갈<br>
&nbsp;&nbsp;- 고춧가루 한 숟갈<br>

<h2>순서</h2>
<!-- TODO: 순서가 있는 목록으로 바꿉니다. -->
1. 두부를 굽는다.<br>
2. 양념을 붓는다.<br>
3. 약한 불에 졸인다.<br>

<!-- TODO: 문단으로 만들고 중요한 말을 표시합니다. -->
불은 반드시 끄고 자리를 비운다.
`,
    tests: js`
const own = (li) => { const copy = li.cloneNode(true); for (const inner of copy.querySelectorAll("ul, ol")) inner.remove(); return text(copy); };

test("기본 정보: 이름과 값이 짝을 이룬다", () => {
  equal($$("dl > *, dl > div > *").filter((el) => /^D[TD]$/.test(el.nodeName)).map((el) => el.nodeName + " " + text(el)), ["DT 분량", "DD 2인분", "DT 시간", "DD 20분"], "dt와 dd에 콜론 없이 이름과 값을 나누어 적습니다.");
});

test("재료: 바깥 목록에는 세 항목이 있다", () => {
  const list = $$("ul").find((ul) => !ul.parentElement.closest("li"));
  ok(list, "순서가 없는 목록이 없습니다.");
  equal(Array.from(list.children).map((el) => el.nodeName + " " + own(el)), ["LI 두부 한 모", "LI 대파 한 대", "LI 양념"], "ul의 바로 아래에는 li만 두고, 앞의 - 기호는 지웁니다.");
});

test("재료: 양념에 딸린 목록은 양념 항목 안에 있다", () => {
  const inner = $$("ul ul > li");
  equal(inner.map(text), ["간장 세 숟갈", "고춧가루 한 숟갈"]);
  ok(inner[0].parentElement.closest("li").textContent.trim().startsWith("양념"), "작은 목록이 '양념' 항목(li)의 안에 있어야 합니다.");
});

test("순서: 번호는 목록이 붙인다", () => {
  equal($$("ol > li").map(text), ["두부를 굽는다.", "양념을 붓는다.", "약한 불에 졸인다."], "글 앞에 적은 번호는 지웁니다.");
});

test("마지막 문장: 문단이고 '반드시'만 중요하다고 표시한다", () => {
  const line = $$("p").find((p) => text(p).startsWith("불은"));
  ok(line, "'불은'으로 시작하는 문단이 없습니다.");
  equal(text(line), "불은 반드시 끄고 자리를 비운다.");
  equal(Array.from(line.querySelectorAll("strong")).map(text), ["반드시"]);
});

test("모양만 맞추던 br과 빈칸 기호가 남아 있지 않다", () => {
  equal($$("br").length, 0, "br의 수");
  ok(!document.body.textContent.includes("\u00a0"), "&nbsp;로 들여 쓴 곳이 남아 있습니다.");
});
`,
    hints: [
      "묶음마다 순서가 뜻을 가지는지, 이름과 값의 짝인지부터 정합니다. 태그는 그다음에 고릅니다.",
      "작은 목록은 `<li>양념` 다음에 이어 적고, 작은 목록을 닫은 뒤에 `</li>`를 적습니다. 목록이 기호와 번호를 붙이므로 `-`와 `1.`은 지웁니다.",
      "재료는 `<li>양념<ul><li>간장 세 숟갈</li><li>고춧가루 한 숟갈</li></ul></li>`, 정보는 `<dl><dt>분량</dt><dd>2인분</dd></dl>`, 문장은 `<p>불은 <strong>반드시</strong> 끄고 자리를 비운다.</p>` 모양입니다.",
    ],
    solution: html`
<h1>두부조림</h1>

<h2>기본 정보</h2>
<dl>
  <dt>분량</dt>
  <dd>2인분</dd>
  <dt>시간</dt>
  <dd>20분</dd>
</dl>

<h2>재료</h2>
<ul>
  <li>두부 한 모</li>
  <li>대파 한 대</li>
  <li>양념
    <ul>
      <li>간장 세 숟갈</li>
      <li>고춧가루 한 숟갈</li>
    </ul>
  </li>
</ul>

<h2>순서</h2>
<ol>
  <li>두부를 굽는다.</li>
  <li>양념을 붓는다.</li>
  <li>약한 불에 졸인다.</li>
</ol>

<p>불은 <strong>반드시</strong> 끄고 자리를 비운다.</p>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "코드가 들어 있는 도움말",
    prompt: md`
태그를 설명하는 도움말입니다. 지금은 설명하려던 태그가 진짜 태그로 읽혀 글이 사라집니다. 화면에 다음과 같이 보이게 고칩니다.

- 첫 문단: \`이미지는 <img> 태그로 넣는다.\` 태그 이름은 코드로 표시합니다.
- 둘째 문단: \`a<b && b<c 이면 a<c 이다.\`
- 셋째 문단: \`새로 고침은 F5를 누른다.\` \`F5\`는 누르는 키로 표시합니다.
- 여러 줄 코드: 줄바꿈과 들여쓰기가 그대로 보입니다. \`<pre>\` 안에 \`<code>\`를 넣습니다.

\`\`\`text
<ul>
  <li>항목</li>
</ul>
\`\`\`
`,
    starter: html`
<!-- 일부러 틀린 코드 -->
<!-- TODO: 태그로 읽히는 글자를 문자 참조로 바꿉니다. -->
<p>이미지는 <img> 태그로 넣는다.</p>

<p>a<b && b<c 이면 a<c 이다.</p>

<!-- TODO: 누르는 키를 표시합니다. -->
<p>새로 고침은 F5를 누른다.</p>

<!-- TODO: 줄바꿈과 들여쓰기를 지키는 태그를 씁니다. -->
<ul>
  <li>항목</li>
</ul>
`,
    tests: js`
test("첫 문단: 태그 이름이 글로 보이고 코드로 표시된다", () => {
  equal(text($$("p")[0]), "이미지는 <img> 태그로 넣는다.");
  equal(text($$("p")[0].querySelector("code") || "p"), "<img>", "code로 감싼 부분");
});

test("둘째 문단: 부등호와 &가 그대로 보인다", () => {
  equal(text($$("p")[1]), "a<b && b<c 이면 a<c 이다.");
});

test("셋째 문단: F5를 누르는 키로 표시한다", () => {
  equal(text($$("p")[2]), "새로 고침은 F5를 누른다.", "조사를 띄어 쓰지 않습니다.");
  equal($$("kbd").map(text), ["F5"]);
});

test("여러 줄 코드: 줄바꿈과 들여쓰기가 그대로다", () => {
  const code = $("pre > code");
  equal(code.textContent.trim().split("\n"), ["<ul>", "  <li>항목</li>", "</ul>"], "코드의 줄");
});

test("설명하려던 태그가 진짜 태그로 남아 있지 않다", () => {
  equal($$("img, ul, li, b, c").length, 0, "글로 보여야 할 태그가 실제 요소로 만들어졌습니다.");
});
`,
    hints: [
      "화면에 보여야 할 `<`를 모두 찾아 바꿉니다. 태그로 쓸 `<p>`, `<code>`의 `<`는 그대로 둡니다.",
      "`&`가 두 번 이어진 글도 `&amp;&amp;`로 바꿉니다. `<pre>`는 안의 글을 그대로 보여 주지만 `<`를 태그로 읽는 규칙은 같습니다.",
      "코드는 `<code>&lt;img&gt;</code>`, 키는 `<kbd>F5</kbd>를`, 여러 줄은 `<pre><code>&lt;ul&gt;`로 시작해 `&lt;/ul&gt;</code></pre>`로 끝냅니다.",
    ],
    solution: html`
<p>이미지는 <code>&lt;img&gt;</code> 태그로 넣는다.</p>

<p>a&lt;b &amp;&amp; b&lt;c 이면 a&lt;c 이다.</p>

<p>새로 고침은 <kbd>F5</kbd>를 누른다.</p>

<pre><code>&lt;ul&gt;
  &lt;li&gt;항목&lt;/li&gt;
&lt;/ul&gt;</code></pre>
`,
  },
]);
