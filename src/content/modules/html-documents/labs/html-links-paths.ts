import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "끊어진 링크와 그림 고치기",
    prompt: md`
도서관 사이트의 파일은 다음과 같이 놓여 있습니다. 지금 고치는 페이지는 \`https://lib.example/guide/start.html\`입니다.

\`\`\`text
/index.html
/notice/2026-03.html
/guide/start.html      ← 지금 페이지
/guide/borrow.html
/guide/img/card.png
/files/map.pdf
\`\`\`

여섯 주소가 모두 있는 파일을 가리키도록 \`href\`와 \`src\`만 고칩니다.

- 처음 네 개는 \`/\`나 \`https://\`로 시작하지 않는 **상대 경로**로 씁니다.
- \`맨 위 메뉴\`에 있는 "첫 화면"과 "도서관 지도"는 어느 페이지에 넣어도 같은 파일을 가리키게 **\`/\`로 시작**합니다.
`,
    starter: html`
<h1>처음 오셨나요?</h1>

<!-- TODO: 상대 경로를 고칩니다. -->
<ul>
  <li><a id="borrow" href="/borrow.html">책 빌리기</a></li>
  <li><a id="notice" href="notice/2026-03.html">3월 휴관일</a></li>
  <li><a id="home" href="index.html">도서관 소개</a></li>
</ul>
<img id="card" src="guide/img/card.png" alt="앞면에 이름을 적는 파란색 회원증" width="120" height="76">

<!-- TODO: 어느 페이지에서나 같은 파일을 가리키게 합니다. -->
<nav>
  <a id="top-home" href="../index.html">첫 화면</a>
  <a id="top-map" href="files/map.pdf">도서관 지도(PDF, 0.8MB)</a>
</nav>
`,
    tests: js`
const PAGE = "https://lib.example/guide/start.html";
const path = (id) => { const el = $("#" + id); return el.getAttribute(el.nodeName === "IMG" ? "src" : "href"); };
const goes = (id, base = PAGE) => new URL(path(id), base).href;
const relative = (id) => !/^(\/|[a-z]+:)/i.test(path(id));

test("책 빌리기: 같은 폴더의 borrow.html을 가리킨다", () => {
  equal(goes("borrow"), "https://lib.example/guide/borrow.html", "지금 적은 " + path("borrow") + "이(가) 가리키는 주소입니다.");
  ok(relative("borrow"), "/로 시작하지 않는 상대 경로로 씁니다.");
});

test("3월 휴관일: 한 단계 위로 올라가 notice 폴더로 간다", () => {
  equal(goes("notice"), "https://lib.example/notice/2026-03.html", "지금 적은 " + path("notice") + "이(가) 가리키는 주소입니다.");
  ok(relative("notice"), "/로 시작하지 않는 상대 경로로 씁니다.");
});

test("도서관 소개: 맨 위 폴더의 index.html을 가리킨다", () => {
  equal(goes("home"), "https://lib.example/index.html", "지금 적은 " + path("home") + "이(가) 가리키는 주소입니다.");
  ok(relative("home"), "/로 시작하지 않는 상대 경로로 씁니다.");
});

test("회원증 그림: guide 폴더 안의 img 폴더를 가리킨다", () => {
  equal(goes("card"), "https://lib.example/guide/img/card.png", "지금 적은 " + path("card") + "이(가) 가리키는 주소입니다.");
  ok(relative("card"), "/로 시작하지 않는 상대 경로로 씁니다.");
});

test("맨 위 메뉴: 다른 폴더의 페이지에 넣어도 같은 파일을 가리킨다", () => {
  for (const base of [PAGE, "https://lib.example/index.html", "https://lib.example/a/b/c.html"]) {
    equal(goes("top-home", base), "https://lib.example/index.html", base + "에 넣었을 때 '첫 화면'이 가리키는 주소입니다.");
    equal(goes("top-map", base), "https://lib.example/files/map.pdf", base + "에 넣었을 때 '도서관 지도'가 가리키는 주소입니다.");
  }
});
`,
    hints: [
      "지금 페이지의 기준 폴더는 마지막 `/` 뒤를 지운 `/guide/`입니다. 여기에서 각 파일까지 어떻게 가는지 적습니다.",
      "기준 폴더에 이미 `guide`가 들어 있으므로 `guide/img/…`로 적으면 `/guide/guide/img/…`를 찾습니다. 위 폴더로 갈 때는 `../`를 한 번 씁니다.",
      "차례로 `borrow.html`, `../notice/2026-03.html`, `../index.html`, `img/card.png`이고, 메뉴는 `/index.html`과 `/files/map.pdf`입니다.",
    ],
    solution: html`
<h1>처음 오셨나요?</h1>

<ul>
  <li><a id="borrow" href="borrow.html">책 빌리기</a></li>
  <li><a id="notice" href="../notice/2026-03.html">3월 휴관일</a></li>
  <li><a id="home" href="../index.html">도서관 소개</a></li>
</ul>
<img id="card" src="img/card.png" alt="앞면에 이름을 적는 파란색 회원증" width="120" height="76">

<nav>
  <a id="top-home" href="/index.html">첫 화면</a>
  <a id="top-map" href="/files/map.pdf">도서관 지도(PDF, 0.8MB)</a>
</nav>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "긴 안내문에 목차 달기",
    prompt: md`
긴 안내문에 목차와 연락 링크를 답니다.

- \`nav\` 안의 목록에 세 소제목으로 가는 링크를 **글의 순서대로** 넣습니다. 링크의 글은 소제목과 같게 씁니다.
- 도착할 곳은 소제목(\`h2\`)입니다. \`id\`는 알맞게 정합니다.
- 마지막 문단의 "여기"를 고칩니다. \`교환 신청서\`라는 글이 \`/forms/exchange.pdf\`로 가는 링크가 되게 합니다.
- 전화번호 \`02-345-6789\`를 누르면 전화를 겁니다. 나라 번호를 붙입니다.
`,
    starter: html`
<h1>교환과 반품</h1>

<nav aria-label="목차">
  <!-- TODO: 세 소제목으로 가는 목록을 넣습니다. -->
</nav>

<h2>신청할 수 있는 기간</h2>
<p>받은 날부터 7일 안에 신청한다.</p>

<h2>배송비를 내는 사람</h2>
<p>상품이 파손되었으면 판매자가 낸다.</p>

<h2>신청 방법</h2>
<!-- TODO: 링크의 글이 목적지를 말하게 고치고 전화 링크를 만듭니다. -->
<p>교환 신청서는 <a href="#">여기</a>에서 받는다. 문의: 02-345-6789</p>
`,
    tests: js`
const headings = () => $$("h2");
const toc = () => $$("nav a");

test("목차: 소제목 세 개를 순서대로 담은 목록이다", () => {
  equal($$("nav ul > li > a, nav ol > li > a").map(text), headings().map(text), "nav 안의 목록(ul이나 ol)에 넣은 링크의 글입니다.");
});

test("목차: 링크마다 같은 글의 소제목으로 간다", () => {
  equal(toc().length, 3, "목차에 있는 링크의 수");
  toc().forEach((a, i) => {
    const href = a.getAttribute("href") || "";
    ok(href.startsWith("#") && href.length > 1, "'" + text(a) + "' 링크의 href는 #과 id로 적습니다. 지금 값: " + show(href));
    const target = document.getElementById(decodeURIComponent(href.slice(1)));
    ok(target, href + "과(와) 같은 id를 가진 요소가 없습니다.");
    equal(target, headings()[i], "'" + text(a) + "' 링크가 도착하는 요소입니다.");
  });
});

test("id: 서로 다르고 빈칸이 없다", () => {
  const ids = $$("[id]").map((el) => el.id);
  equal(new Set(ids).size, ids.length, "서로 다른 id의 수");
  ok(ids.every((id) => id && !/\s/.test(id)), "id에는 빈칸을 넣지 않습니다. 지금 값: " + show(ids));
});

test("신청서: '여기' 대신 목적지를 말하는 링크다", () => {
  const link = $$("p a").find((a) => a.getAttribute("href") === "/forms/exchange.pdf");
  ok(link, "href가 /forms/exchange.pdf인 링크가 없습니다.");
  ok(text(link).startsWith("교환 신청서"), "링크의 글이 '교환 신청서'로 시작해야 합니다. 지금 값: " + show(text(link)));
  ok(!text("p:last-of-type").includes("여기"), "'여기'가 남아 있습니다.");
});

test("전화: 나라 번호를 붙인 tel 링크다", () => {
  const link = $$("p a").find((a) => text(a) === "02-345-6789");
  ok(link, "전화번호를 링크로 감싸십시오.");
  equal(link.getAttribute("href").replace(/[-.() ]/g, ""), "tel:+8223456789", "지역 번호의 맨 앞 0은 빼고 +82를 붙입니다.");
});
`,
    hints: [
      "도착할 곳에 먼저 `id`를 붙이고, 목차의 `href`에 `#`과 그 `id`를 적습니다.",
      "링크로 감쌀 글을 바꾸는 문제입니다. `여기`를 지우고 앞에 있는 `교환 신청서`를 `a`로 감싼 뒤 문장을 자연스럽게 고칩니다.",
      "소제목은 `<h2 id=\"period\">신청할 수 있는 기간</h2>`, 목차는 `<li><a href=\"#period\">신청할 수 있는 기간</a></li>`, 전화는 `<a href=\"tel:+8223456789\">02-345-6789</a>`입니다.",
    ],
    solution: html`
<h1>교환과 반품</h1>

<nav aria-label="목차">
  <ul>
    <li><a href="#period">신청할 수 있는 기간</a></li>
    <li><a href="#fee">배송비를 내는 사람</a></li>
    <li><a href="#apply">신청 방법</a></li>
  </ul>
</nav>

<h2 id="period">신청할 수 있는 기간</h2>
<p>받은 날부터 7일 안에 신청한다.</p>

<h2 id="fee">배송비를 내는 사람</h2>
<p>상품이 파손되었으면 판매자가 낸다.</p>

<h2 id="apply">신청 방법</h2>
<p><a href="/forms/exchange.pdf">교환 신청서(PDF)</a>를 내려받아 적는다. 문의: <a href="tel:+8223456789">02-345-6789</a></p>
`,
  },
]);
