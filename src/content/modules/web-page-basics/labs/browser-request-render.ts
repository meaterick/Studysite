import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "상대 주소로 링크 작성하기",
    prompt: md`
상품 페이지의 메뉴에 있는 링크 다섯 개에 주소를 입력합니다. 이 페이지의 주소는 \`https://shop.example/items/3\`입니다.

시작 코드의 링크는 \`<a id="cart" href="">장바구니</a>\`처럼 작성되어 있습니다. \`href\`의 큰따옴표 안에 입력한 주소가 링크를 눌렀을 때 열립니다. \`id\`는 링크를 구분하는 이름이므로 바꾸지 않습니다. \`<!--\`와 \`-->\` 사이는 할 일을 알려 주는 설명이며 화면에 표시되지 않습니다.

| 링크 | \`id\` | 열려야 하는 주소 |
| --- | --- | --- |
| 장바구니 | \`cart\` | \`https://shop.example/cart\` |
| 다음 상품 | \`next\` | \`https://shop.example/items/4\` |
| 빨간색만 | \`red\` | \`https://shop.example/items/3?color=red\` |
| 후기로 이동 | \`go-review\` | 같은 페이지에서 \`id="review"\`인 제목 |
| 세탁 방법 | \`wash\` | \`https://help.example/wash\` |

**규칙**

1. 앞의 네 링크는 같은 웹 사이트의 주소를 엽니다. \`https://shop.example\`을 쓰지 않고 상대 주소를 입력합니다. 웹 사이트의 주소가 바뀌어도 링크를 고치지 않기 위해서입니다.
2. 세탁 방법은 다른 웹 사이트의 주소이므로 \`https://\`부터 전체 주소를 입력합니다.

예를 들어 이 페이지에서 \`https://shop.example/help\`를 여는 링크는 \`href="/help"\`로 작성합니다.

채점 결과의 \`#cart\`는 \`id\`가 \`cart\`인 링크를 뜻합니다.
`,
    starter: html`
<h1>빨간 머그컵</h1>

<!-- TODO: href의 큰따옴표 안에 주소를 입력합니다. 이 페이지의 주소는
     https://shop.example/items/3 입니다. -->
<nav>
  <a id="cart" href="">장바구니</a>
  <a id="next" href="">다음 상품</a>
  <a id="red" href="">빨간색만</a>
  <a id="go-review" href="">후기로 이동</a>
  <a id="wash" href="">세탁 방법</a>
</nav>

<p>전자레인지에 쓸 수 있습니다.</p>
<h2 id="review">후기</h2>
<p>손잡이가 커서 편합니다.</p>
`,
    page: { css: "nav { display: flex; flex-wrap: wrap; gap: 12px; }" },
    tests: js`
const PAGE = "https://shop.example/items/3";
const href = (id) => $(id).getAttribute("href").trim();
const opened = (id) => new URL(href(id), PAGE).href;

test("장바구니(#cart): 장바구니 페이지를 연다", () => {
  equal(opened("#cart"), "https://shop.example/cart", "장바구니 링크가 여는 주소를 확인하십시오.");
});

test("다음 상품(#next): 4번 상품 페이지를 연다", () => {
  equal(opened("#next"), "https://shop.example/items/4", "다음 상품 링크가 여는 주소를 확인하십시오.");
});

test("빨간색만(#red): 경로는 그대로 두고 쿼리 문자열만 추가한다", () => {
  equal(opened("#red"), "https://shop.example/items/3?color=red", "'빨간색만' 링크가 여는 주소를 확인하십시오.");
});

test("후기로 이동(#go-review): 같은 페이지의 후기 제목으로 이동한다", () => {
  equal(href("#go-review"), "#review", "같은 페이지 안의 위치는 # 뒤에 그 요소의 id를 써서 나타냅니다.");
});

test("세탁 방법(#wash): 다른 웹 사이트를 전체 주소로 연다", () => {
  equal(opened("#wash"), "https://help.example/wash", "세탁 방법 링크가 여는 주소를 확인하십시오.");
});

test("같은 웹 사이트의 링크에는 https://shop.example을 쓰지 않는다", () => {
  for (const id of ["#cart", "#next", "#red", "#go-review"]) {
    ok(href(id) && !href(id).includes("shop.example"), id + " 링크의 href에는 상대 주소를 입력합니다. 지금 값: " + show(href(id)));
  }
});
`,
    hints: [
      "먼저 이 페이지의 주소와 열려야 하는 주소를 비교해 어느 부분부터 다른지 찾습니다. 경로 전체가 다르면 `/`로 시작하는 주소를 입력합니다. 경로에서 마지막 `/` 뒤만 다르면 그 뒤의 값만 입력해도 됩니다.",
      "쿼리 문자열만 바꿀 때는 `?`로, 같은 페이지 안에서 이동할 때는 `#`으로 시작합니다. 다른 웹 사이트의 주소에서 `https://`를 빠뜨리면 이 웹 사이트 안의 경로로 해석되므로 전체를 입력해야 합니다.",
      '장바구니는 `href="/cart"`, 다음 상품은 `href="4"` 또는 `href="/items/4"`, 빨간색만은 `href="?color=red"`입니다. 후기로 이동에는 `#` 뒤에 제목의 `id`를 입력합니다.',
    ],
    solution: html`
<h1>빨간 머그컵</h1>

<nav>
  <a id="cart" href="/cart">장바구니</a>
  <a id="next" href="/items/4">다음 상품</a>
  <a id="red" href="?color=red">빨간색만</a>
  <a id="go-review" href="#review">후기로 이동</a>
  <a id="wash" href="https://help.example/wash">세탁 방법</a>
</nav>

<p>전자레인지에 쓸 수 있습니다.</p>
<h2 id="review">후기</h2>
<p>손잡이가 커서 편합니다.</p>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "첫 화면을 늦추지 않는 head 작성하기",
    prompt: md`
첫 화면이 늦게 나오는 HTML 문서를 고칩니다. 이 문서는 파일 세 개를 연결합니다. 파일마다 연결하는 위치와 실행하는 때를 다음 규칙에 맞춥니다.

1. \`style.css\`는 화면의 모양을 정하는 CSS 파일입니다. 본문을 그리기 전에 모양을 알아야 하므로, \`<body>\`에 있는 \`<link>\`를 \`<head>\`로 옮깁니다.
2. \`app.js\`는 '담기' 버튼을 찾아, 눌렀을 때 실행할 동작을 정하는 스크립트입니다. 버튼이 만들어진 뒤에 실행해야 하므로, HTML을 모두 읽은 뒤에 실행하게 합니다.
3. \`visit.js\`는 방문 수를 기록하는 스크립트입니다. 화면의 요소나 다른 스크립트를 사용하지 않으므로, 파일이 도착하는 즉시 실행하게 합니다.
4. 두 스크립트는 \`<head>\`에 그대로 두고, \`<script\` 뒤에 \`defer\`나 \`async\`만 추가합니다.

예를 들어 \`menu.js\`를 HTML을 모두 읽은 뒤에 실행하려면 \`<script defer src="menu.js"></script>\`로 작성합니다.

\`<meta>\`와 \`<title>\`은 다음 레슨에서 배우므로 그대로 둡니다. 실습 화면은 다른 파일을 불러오지 않으므로 화면의 모양은 바뀌지 않습니다. 결과는 채점 항목으로 확인합니다.
`,
    starter: html`
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <title>빨간 머그컵 - 예제 상점</title>
  <!-- TODO: body에 있는 style.css의 link 요소를 이 자리로 옮깁니다. -->
  <!-- TODO: 스크립트마다 defer와 async 가운데 알맞은
       것을 하나씩 추가합니다. -->
  <script src="app.js"></script>
  <script src="visit.js"></script>
</head>
<body>
  <h1>빨간 머그컵</h1>
  <button id="buy">담기</button>
  <link rel="stylesheet" href="style.css">
</body>
</html>
`,
    tests: js`
test("style.css: head에서 한 번만 연결한다", () => {
  const links = $$('link[href="style.css"]');
  equal(links.length, 1, "style.css를 연결한 곳의 수를 확인하십시오.");
  ok(links[0].closest("head"), "link 요소가 아직 body 안에 있습니다. head로 옮기십시오.");
  equal(links[0].rel, "stylesheet");
});

test("app.js: HTML을 모두 읽은 뒤에 실행한다", () => {
  const script = $('script[src="app.js"]');
  ok(!script.hasAttribute("async"), "async를 추가하면 파일이 도착하는 즉시 실행합니다. 이때 버튼이 아직 만들어지지 않았을 수 있습니다.");
  ok(script.hasAttribute("defer"), "HTML을 모두 읽은 뒤에 app.js를 실행하게 하는 속성이 없습니다.");
});

test("visit.js: 파일이 도착하는 즉시 실행한다", () => {
  ok($('script[src="visit.js"]').hasAttribute("async"), "파일이 도착하는 즉시 visit.js를 실행하게 하는 속성이 없습니다.");
});

test("스크립트는 head에, 버튼은 body에 그대로 있다", () => {
  equal($$("head script[src]").length, 2, "head 안의 스크립트 수를 확인하십시오.");
  ok($("#buy").closest("body"));
});
`,
    hints: [
      "먼저 파일마다 두 가지를 확인합니다. 화면의 요소를 사용하는지, 그리고 다른 파일보다 먼저 실행하거나 적용해야 하는지입니다. 화면의 요소를 사용하는 스크립트는 HTML을 모두 읽은 뒤에 실행해야 합니다.",
      "CSS를 연결하는 `<link>`는 `<body>`에서 지우고 `<head>`에 입력합니다. 두 곳에 모두 남아 있으면 통과하지 못합니다.",
      '버튼을 사용하는 app.js에는 `defer`, 다른 스크립트와 관계없는 visit.js에는 `async`를 추가합니다. 값은 쓰지 않고 `<script defer src="app.js"></script>`처럼 이름만 입력합니다.',
    ],
    solution: html`
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <title>빨간 머그컵 - 예제 상점</title>
  <link rel="stylesheet" href="style.css">
  <script defer src="app.js"></script>
  <script async src="visit.js"></script>
</head>
<body>
  <h1>빨간 머그컵</h1>
  <button id="buy">담기</button>
</body>
</html>
`,
  },
]);
