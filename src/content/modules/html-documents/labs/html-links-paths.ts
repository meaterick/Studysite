import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "잘못된 링크와 이미지의 경로 고치기",
    prompt: md`
도서관 사이트의 안내 페이지에 있는 링크 다섯 개와 이미지 하나의 경로를 고칩니다. 지금은 그 가운데 다섯 개가 실제로 없는 파일을 가리킵니다. 나머지 하나인 "첫 화면"은 이 페이지에서는 맞지만, 더 깊은 폴더에 있는 페이지에 넣으면 다른 파일을 가리킵니다. 여섯 경로가 모두 아래 표의 파일을 가리키도록 \`href\`와 \`src\`의 값만 고칩니다.

지금 고치는 페이지의 주소는 \`https://lib.example/guide/start.html\`입니다. 사이트에는 다음 파일이 있습니다.

\`\`\`text
/index.html
/notice/2026-03.html
/guide/start.html      ← 지금 페이지
/guide/borrow.html
/guide/img/card.png
/files/map.pdf
\`\`\`

**연결할 파일**

| 링크나 이미지 | 연결할 파일 |
| --- | --- |
| 책 빌리기 | \`/guide/borrow.html\` |
| 3월 휴관일 | \`/notice/2026-03.html\` |
| 도서관 소개, 첫 화면 | \`/index.html\` |
| 회원증 이미지 | \`/guide/img/card.png\` |
| 도서관 지도 | \`/files/map.pdf\` |

**규칙**

1. 목록의 링크 세 개와 회원증 이미지는 \`/\`나 \`https://\`로 시작하지 않는 **상대 경로**로 적습니다.
2. \`<nav>\`에 있는 "첫 화면"과 "도서관 지도"는 사이트의 모든 페이지에 똑같이 넣을 메뉴입니다. 어느 페이지에 넣어도 같은 파일을 가리키도록 **\`/\`로 시작하는 경로**로 적습니다.
`,
    starter: html`
<h1>처음 오셨나요?</h1>

<!-- TODO: 링크 세 개와 이미지의 경로를 상대 경로로 고칩니다. -->
<ul>
  <li><a id="borrow" href="/borrow.html">책 빌리기</a></li>
  <li><a id="notice" href="notice/2026-03.html">3월 휴관일</a></li>
  <li><a id="home" href="index.html">도서관 소개</a></li>
</ul>
<img id="card" src="guide/img/card.png" alt="앞면에 이름을 적는 파란색 회원증" width="120" height="76">

<!-- TODO: 어느 페이지에 넣어도 같은 파일을 가리키는 경로로 고칩니다. -->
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
  equal(goes("borrow"), "https://lib.example/guide/borrow.html", "지금 입력한 " + path("borrow") + "이(가) 가리키는 주소입니다.");
  ok(relative("borrow"), "/나 https://로 시작하지 않는 상대 경로로 적습니다.");
});

test("3월 휴관일: 한 단계 위로 올라가 notice 폴더로 간다", () => {
  equal(goes("notice"), "https://lib.example/notice/2026-03.html", "지금 입력한 " + path("notice") + "이(가) 가리키는 주소입니다.");
  ok(relative("notice"), "/나 https://로 시작하지 않는 상대 경로로 적습니다.");
});

test("도서관 소개: 맨 위 폴더의 index.html을 가리킨다", () => {
  equal(goes("home"), "https://lib.example/index.html", "지금 입력한 " + path("home") + "이(가) 가리키는 주소입니다.");
  ok(relative("home"), "/나 https://로 시작하지 않는 상대 경로로 적습니다.");
});

test("회원증 이미지: guide 폴더 안의 img 폴더에 있는 card.png를 가리킨다", () => {
  equal(goes("card"), "https://lib.example/guide/img/card.png", "지금 입력한 " + path("card") + "이(가) 가리키는 주소입니다.");
  ok(relative("card"), "/나 https://로 시작하지 않는 상대 경로로 적습니다.");
});

test("메뉴: 다른 폴더의 페이지에 넣어도 같은 파일을 가리킨다", () => {
  for (const base of [PAGE, "https://lib.example/index.html", "https://lib.example/a/b/c.html"]) {
    equal(goes("top-home", base), "https://lib.example/index.html", base + "에 넣었을 때 '첫 화면'이 가리키는 주소입니다.");
    equal(goes("top-map", base), "https://lib.example/files/map.pdf", base + "에 넣었을 때 '도서관 지도'가 가리키는 주소입니다.");
  }
});
`,
    hints: [
      "먼저 지금 페이지의 기준 폴더를 구합니다. `/guide/start.html`에서 마지막 `/` 뒤를 지우면 `/guide/`입니다. 그다음 연결할 파일이 기준 폴더의 안에 있는지, 위에 있는지 파일마다 확인합니다.",
      "기준 폴더에 이미 `guide`가 있으므로 `guide/img/card.png`로 적으면 `/guide/guide/img/card.png`를 찾습니다. `guide` 폴더 밖에 있는 파일은 `../`로 한 단계 올라간 뒤 나머지 경로를 적습니다.",
      "목록의 링크는 차례로 `borrow.html`, `../notice/2026-03.html`, `../index.html`입니다. 이미지는 `img/card.png`입니다. 메뉴의 링크는 `/index.html`과 `/files/map.pdf`입니다.",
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
    title: "긴 안내문에 목차와 연락 링크 넣기",
    prompt: md`
교환과 반품을 안내하는 긴 문서에 목차, 신청서 링크, 전화 링크를 추가합니다.

**규칙**

1. \`<nav>\` 안에 목록(\`<ul>\`이나 \`<ol>\`)을 만들고, 세 소제목(\`<h2>\`)으로 이동하는 링크를 **문서에 나오는 순서대로** 넣습니다. 링크 텍스트는 소제목과 똑같이 적습니다. 시작 코드의 \`aria-label\`은 스크린 리더가 읽을 \`<nav>\`의 이름이므로 그대로 둡니다.
2. 링크를 누르면 해당하는 \`<h2>\`로 이동해야 합니다. 이동할 \`<h2>\`마다 서로 다른 \`id\`를 정해 붙입니다. \`id\`에는 공백을 넣지 않습니다.
3. 마지막 문단에서 링크로 된 "여기"를 없애고, \`교환 신청서\`라는 텍스트를 \`/forms/exchange.pdf\`로 연결합니다.
4. 전화번호 \`02-345-6789\`를 누르면 전화를 걸 수 있게 링크로 만듭니다. \`href\`에는 한국의 나라 번호 \`+82\`를 붙입니다.

**결과의 예**: 목차의 "신청 방법"을 누르면 소제목 "신청 방법"이 있는 곳으로 화면이 이동합니다.
`,
    starter: html`
<h1>교환과 반품</h1>

<nav aria-label="목차">
  <!-- TODO: 세 소제목으로 이동하는 링크를 목록으로 넣습니다. -->
</nav>

<h2>신청할 수 있는 기간</h2>
<p>받은 날부터 7일 안에 신청한다.</p>

<h2>배송비를 내는 사람</h2>
<p>상품이 파손되었으면 판매자가 낸다.</p>

<h2>신청 방법</h2>
<!-- TODO: 링크 텍스트로 목적지를 알 수 있게 고치고,
     전화 링크를 만듭니다. -->
<p>교환 신청서는 <a href="#">여기</a>에서 받는다. 문의: 02-345-6789</p>
`,
    tests: js`
const headings = () => $$("h2");
const toc = () => $$("nav a");

test("목차: 세 소제목의 링크가 순서대로 있는 목록이다", () => {
  equal($$("nav ul > li > a, nav ol > li > a").map(text), headings().map(text), "nav 안의 목록(ul이나 ol)에 있는 링크의 텍스트입니다. 소제목과 순서까지 같아야 합니다.");
});

test("목차: 링크를 누르면 텍스트가 같은 소제목으로 이동한다", () => {
  equal(toc().length, 3, "목차에 있는 링크의 수");
  toc().forEach((a, i) => {
    const href = a.getAttribute("href") || "";
    ok(href.startsWith("#") && href.length > 1, "'" + text(a) + "' 링크의 href에는 # 뒤에 id를 적습니다. 지금 값: " + show(href));
    const target = document.getElementById(decodeURIComponent(href.slice(1)));
    ok(target, href + "과(와) 같은 id를 가진 요소가 없습니다.");
    equal(target, headings()[i], "'" + text(a) + "' 링크를 눌렀을 때 이동하는 요소입니다.");
  });
});

test("id: 서로 다르고 공백이 없다", () => {
  const ids = $$("[id]").map((el) => el.id);
  equal(new Set(ids).size, ids.length, "서로 다른 id의 수");
  ok(ids.every((id) => id && !/\s/.test(id)), "id에는 공백을 넣지 않습니다. 지금 값: " + show(ids));
});

test("신청서: '여기' 대신 '교환 신청서'가 링크다", () => {
  const link = $$("p a").find((a) => a.getAttribute("href") === "/forms/exchange.pdf");
  ok(link, "href가 /forms/exchange.pdf인 링크가 없습니다.");
  ok(text(link).startsWith("교환 신청서"), "링크 텍스트가 '교환 신청서'로 시작해야 합니다. 지금 값: " + show(text(link)));
  ok(!text("p:last-of-type").includes("여기"), "마지막 문단에 '여기'가 남아 있습니다.");
});

test("전화: 나라 번호를 붙인 tel 링크다", () => {
  const link = $$("p a").find((a) => text(a) === "02-345-6789");
  ok(link, "전화번호 02-345-6789를 <a>와 </a> 사이에 넣으십시오.");
  equal(link.getAttribute("href").replace(/[-.() ]/g, ""), "tel:+8223456789", "지역 번호의 맨 앞 0은 빼고 +82를 붙입니다.");
});
`,
    hints: [
      "먼저 이동할 곳을 정합니다. `<h2>` 세 개에 서로 다른 `id`를 붙입니다. 그다음 `<nav>` 안에 목록을 만들고, 각 링크의 `href`에 `#`과 해당하는 `id`를 적습니다.",
      "`href`에는 `#`을 붙이지만 `id`에는 붙이지 않습니다. 신청서 링크는 `여기`를 지우고 앞에 있는 `교환 신청서`를 `<a>`와 `</a>` 사이에 넣은 뒤 문장을 자연스럽게 고칩니다. 전화번호는 지역 번호의 맨 앞 0을 빼고 `+82`를 붙입니다.",
      "소제목은 `<h2 id=\"period\">신청할 수 있는 기간</h2>`처럼 고칩니다. 목차의 항목은 `<li><a href=\"#period\">신청할 수 있는 기간</a></li>`입니다. 전화 링크는 `<a href=\"tel:+8223456789\">02-345-6789</a>`입니다.",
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
<p><a href="/forms/exchange.pdf">교환 신청서(PDF)</a>를 내려받아 작성한다. 문의: <a href="tel:+8223456789">02-345-6789</a></p>
`,
  },
]);
