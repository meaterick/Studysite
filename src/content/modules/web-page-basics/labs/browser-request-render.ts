import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "상대 주소로 링크 걸기",
    prompt: md`
상품 페이지에 링크 다섯 개를 겁니다. 지금 페이지의 주소는 \`https://shop.example/items/3\`입니다.

| 링크 | 열려야 하는 주소 |
| --- | --- |
| 장바구니 \`#cart\` | \`https://shop.example/cart\` |
| 다음 상품 \`#next\` | \`https://shop.example/items/4\` |
| 빨간색만 \`#red\` | \`https://shop.example/items/3?color=red\` |
| 후기로 이동 \`#go-review\` | 같은 페이지의 \`id="review"\`인 곳 |
| 세탁 방법 \`#wash\` | \`https://help.example/wash\` |

같은 사이트의 주소에는 \`https://shop.example\`을 적지 않습니다. 사이트의 주소가 바뀌어도 링크를 고치지 않기 위해서입니다.
`,
    starter: html`
<h1>빨간 머그컵</h1>

<!-- TODO: href 다섯 개를 채웁니다. 지금 페이지는 https://shop.example/items/3 입니다. -->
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

test("#cart: 장바구니를 연다", () => {
  equal(opened("#cart"), "https://shop.example/cart", "장바구니 링크가 여는 주소를 확인하십시오.");
});

test("#next: 다음 상품을 연다", () => {
  equal(opened("#next"), "https://shop.example/items/4", "다음 상품 링크가 여는 주소를 확인하십시오.");
});

test("#red: 경로는 그대로 두고 쿼리만 붙인다", () => {
  equal(opened("#red"), "https://shop.example/items/3?color=red", "빨간색만 링크가 여는 주소를 확인하십시오.");
});

test("#go-review: 같은 페이지의 후기 제목으로 간다", () => {
  equal(href("#go-review"), "#review", "페이지 안의 위치는 # 뒤에 요소의 id를 적습니다.");
});

test("#wash: 다른 사이트는 전체 주소로 연다", () => {
  equal(opened("#wash"), "https://help.example/wash", "세탁 방법 링크가 여는 주소를 확인하십시오.");
});

test("같은 사이트의 링크에는 도메인을 적지 않는다", () => {
  for (const id of ["#cart", "#next", "#red", "#go-review"]) {
    ok(href(id) && !href(id).includes("shop.example"), id + "의 href는 상대 주소로 적습니다. 지금 값: " + show(href(id)));
  }
});
`,
    hints: [
      "먼저 지금 주소와 열려야 하는 주소가 어디부터 다른지 찾습니다. 경로 전체가 다르면 `/`로 시작하고, 마지막 칸만 다르면 그 칸만 적습니다.",
      "쿼리만 바꿀 때는 `?`로, 같은 페이지 안에서 움직일 때는 `#`으로 시작합니다. 다른 사이트는 `https://`부터 모두 적어야 합니다.",
      '장바구니는 `href="/cart"`, 다음 상품은 `href="4"` 또는 `href="/items/4"`, 빨간색만은 `href="?color=red"`입니다.',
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
    title: "첫 화면을 늦추지 않는 head",
    prompt: md`
첫 화면이 늦게 나오는 문서를 고칩니다. 파일 세 개를 다음과 같이 연결합니다.

- \`style.css\`: \`<head>\`에서 연결합니다. 본문을 그리기 전에 모양을 알아야 합니다.
- \`app.js\`: 단추를 찾아 동작을 붙입니다. HTML을 다 읽은 뒤에 실행해야 합니다.
- \`visit.js\`: 방문 수를 셉니다. 화면을 쓰지 않으므로 받는 대로 실행해도 됩니다.

스크립트는 두 개 모두 \`<head>\`에 둔 채 속성만 더합니다. 연습 화면은 바깥 파일을 읽지 않으므로 보이는 모양은 바뀌지 않습니다.
`,
    starter: html`
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <title>빨간 머그컵 - 예제 상점</title>
  <!-- TODO: style.css의 연결을 여기로 옮깁니다. -->
  <!-- TODO: 스크립트마다 알맞은 속성을 하나씩 더합니다. -->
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

test("app.js: HTML을 다 읽은 뒤에 실행한다", () => {
  const script = $('script[src="app.js"]');
  ok(!script.hasAttribute("async"), "async는 받는 대로 실행합니다. 단추가 아직 만들어지지 않았을 수 있습니다.");
  ok(script.hasAttribute("defer"), "app.js에 HTML 읽기가 끝난 뒤 실행하는 속성이 없습니다.");
});

test("visit.js: 다른 스크립트를 기다리지 않고 실행한다", () => {
  ok($('script[src="visit.js"]').hasAttribute("async"), "visit.js에 받는 대로 실행하는 속성이 없습니다.");
});

test("스크립트는 head에, 단추는 body에 그대로 있다", () => {
  equal($$("head script[src]").length, 2, "head 안의 스크립트 수를 확인하십시오.");
  ok($("#buy").closest("body"));
});
`,
    hints: [
      "먼저 파일마다 두 가지를 적어 봅니다. 화면의 요소가 필요한지, 다른 파일보다 먼저 실행되어야 하는지입니다.",
      "CSS의 `<link>`는 `<body>`에서 지우고 `<head>`에 옮겨 적습니다. 두 곳에 남기지 않습니다.",
      '화면을 다루는 app.js에는 `defer`, 혼자 도는 visit.js에는 `async`를 씁니다. `<script defer src="app.js"></script>`처럼 이름만 적으면 됩니다.',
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
