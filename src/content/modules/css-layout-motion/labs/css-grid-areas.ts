import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "화면 너비에 따라 바뀌는 페이지 배치",
    prompt: md`
도서관 안내 페이지의 배치를 CSS로 작성합니다. HTML은 이미 작성되어 있으며 바꿀 수 없습니다.

**주어진 HTML**

\`.page\` 요소 안에 \`header\`(머리말), \`main\`(본문), \`nav\`(메뉴), \`aside\`(소식), \`footer\`(꼬리말)가 이 순서로 들어 있습니다. 본문 안의 \`pre\` 요소에는 줄바꿈이 없는 긴 주소가 한 줄 있고, \`overflow: auto\`가 이미 지정되어 있습니다.

**규칙**

1. 요소 사이의 간격은 화면의 너비와 관계없이 \`16px\`입니다.
2. 화면의 너비가 \`700px\` 미만이면 한 열에 머리말, 메뉴, 본문, 소식, 꼬리말의 순서로 놓습니다.
3. 화면의 너비가 \`700px\` 이상이면 세 열로 바꿉니다. 열의 너비는 왼쪽부터 \`140px\`, 남는 너비 전체, \`180px\`입니다.
4. 긴 주소는 \`pre\` 요소 안에서 가로로 스크롤됩니다. 페이지 전체에는 가로 스크롤이 생기지 않아야 합니다.

**\`700px\` 이상일 때의 배치**

| 행 | 첫째 열 | 둘째 열 | 셋째 열 |
| --- | --- | --- | --- |
| 1행 | 머리말 | 머리말 | 머리말 |
| 2행 | 메뉴 | 본문 | 소식 |
| 3행 | 꼬리말 | 꼬리말 | 꼬리말 |

예를 들어 화면의 너비가 \`900px\`이면 본문의 너비는 900에서 두 열과 간격 두 개를 뺀 \`900 - 140 - 180 - 32 = 548px\`입니다.
`,
    starter: css`
/* TODO: 다섯 요소에 grid-area로 영역의 이름을 지정합니다. */
header { }
nav { }
main { }
aside { }
footer { }

/* TODO: 좁은 화면의 배치를 먼저 작성하고, 700px 이상의 배치는
   미디어 쿼리 안에 작성합니다. */
.page { }
`,
    page: {
      html: html`
<style>
  * { box-sizing: border-box; margin: 0; }
  body { font: 16px/24px sans-serif; }
  .page > * { background: whitesmoke; }
  pre { overflow: auto; }
</style>
<div class="page">
  <header>예제 도서관</header>
  <main>
    <h1>검색 주소 쓰기</h1>
    <pre>https://lib.example/search?title=웹&year=2026&sort=new&page=1&size=20&fields=title,author,year,publisher</pre>
  </main>
  <nav>메뉴</nav>
  <aside>새 소식</aside>
  <footer>문의</footer>
</div>
`,
    },
    tests: js`
const root = document.documentElement;
const order = ["header", "nav", "main", "aside", "footer"];

test("좁은 화면: 한 열에 정해진 순서대로 놓인다", async () => {
  await resize(400);
  const sorted = order.toSorted((a, b) => box(a).top - box(b).top);
  equal(sorted, order, "화면의 위에서 아래로 놓인 순서입니다.");
  equal(order.map((t) => Math.round(box(t).width)), order.map(() => root.clientWidth), "다섯 요소의 너비(px)입니다. 모두 화면의 너비와 같아야 합니다.");
});

test("좁은 화면: 요소 사이의 간격이 16px이다", async () => {
  await resize(400);
  equal(order.slice(1).map((t, i) => Math.round(box(t).top - box(order[i]).bottom)), [16, 16, 16, 16], "위아래로 이웃한 요소 사이의 간격(px)을 위에서부터 차례로 나타낸 값입니다.");
});

test("넓은 화면: 머리말과 꼬리말이 화면의 너비를 모두 차지한다", async () => {
  await resize(900);
  equal(["header", "footer"].map((t) => Math.round(box(t).width)), [root.clientWidth, root.clientWidth], "차례로 머리말과 꼬리말의 너비(px)입니다. 화면의 너비와 같아야 합니다.");
  ok(box("footer").top >= box("main").bottom && box("header").bottom <= box("main").top, "머리말은 본문의 위, 꼬리말은 본문의 아래에 있어야 합니다.");
});

test("넓은 화면: 메뉴, 본문, 소식이 같은 행에 놓인다", async () => {
  for (const width of [700, 900]) {
    await resize(width);
    const [nav, main, aside] = ["nav", "main", "aside"].map((t) => box(t));
    equal([nav.top === main.top, main.top === aside.top], [true, true], "화면의 너비가 " + width + "px일 때 차례로 메뉴와 본문, 본문과 소식의 위쪽 위치가 같은지 비교한 값입니다.");
    equal([Math.round(nav.left), Math.round(nav.width), Math.round(main.left), Math.round(aside.width), Math.round(aside.right)], [0, 140, 156, 180, root.clientWidth], "화면의 너비가 " + width + "px일 때 차례로 메뉴의 왼쪽 위치와 너비, 본문의 왼쪽 위치, 소식의 너비와 오른쪽 끝의 위치(px)입니다.");
  }
});

test("긴 주소: 페이지에 가로 스크롤을 만들지 않는다", async () => {
  for (const width of [400, 900]) {
    await resize(width);
    ok(root.scrollWidth <= root.clientWidth, "화면의 너비가 " + width + "px일 때 페이지가 가로로 " + (root.scrollWidth - root.clientWidth) + "px 넘칩니다.");
  }
  await resize(400);
  ok($("pre").scrollWidth > $("pre").clientWidth, "긴 주소는 pre 요소 안에서 가로로 스크롤되어야 합니다.");
});
`,
    hints: [
      "먼저 다섯 요소에 `grid-area`로 영역의 이름을 하나씩 지정합니다. 그다음 `.page`에 `grid-template-areas`를 두 번 작성합니다. 좁은 화면의 배치는 기본 규칙에, 넓은 화면의 배치는 `@media (min-width: 700px)` 안에 작성합니다.",
      "`1fr`로 정한 열은 내용의 최소 너비보다 좁아지지 않으므로 긴 주소가 페이지를 넓힙니다. 좁은 화면의 배치에서 열을 지정하지 않아도 긴 주소 때문에 페이지가 넓어집니다. 두 배치 모두 본문이 놓이는 열을 `minmax(0, 1fr)`로 지정하십시오.",
      "다섯 요소의 이름을 차례로 `head`, `nav`, `main`, `side`, `foot`으로 정한 경우의 코드입니다.\n\n- 기본 규칙에는 `display: grid`, `gap: 16px`, `grid-template-columns: minmax(0, 1fr)`을 지정합니다.\n- 기본 영역은 `grid-template-areas: \"head\" \"nav\" \"main\" \"side\" \"foot\"`입니다.\n- 미디어 쿼리 안에서는 열을 `140px minmax(0, 1fr) 180px`로 바꿉니다.\n- 미디어 쿼리 안의 영역은 `\"head head head\" \"nav main side\" \"foot foot foot\"`입니다.",
    ],
    solution: css`
header { grid-area: head; }
nav { grid-area: nav; }
main { grid-area: main; }
aside { grid-area: side; }
footer { grid-area: foot; }

.page {
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas: "head" "nav" "main" "side" "foot";
}

@media (min-width: 700px) {
  .page {
    grid-template-columns: 140px minmax(0, 1fr) 180px;
    grid-template-areas:
      "head head head"
      "nav  main side"
      "foot foot foot";
  }
}
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "행의 높이를 맞춘 상품 목록",
    prompt: md`
상품 카드 다섯 개와 배너 하나가 들어 있는 상품 목록의 배치를 CSS로 작성합니다. HTML은 이미 작성되어 있으며 바꿀 수 없습니다.

**주어진 HTML**

- \`.list\`: 목록 전체입니다. 카드와 배너가 이 요소의 자식입니다.
- \`.card\`: 상품 카드입니다. 이름(\`h3\`), 설명(\`p\`), 가격(\`b\`)이 차례로 들어 있습니다.
- \`.banner\`: 셋째 카드와 넷째 카드 사이에 있는 배너입니다.

**규칙**

1. 목록의 열은 너비가 \`160px\` 이상이 되도록 가능한 한 많이 만들고, 남는 너비를 모든 열이 똑같이 나눕니다. 간격은 \`16px\`입니다.
2. 상품이 열의 수보다 적어도 카드가 넓어지지 않습니다.
3. 목록의 너비가 \`160px\`보다 좁으면 열은 하나이고, 그 너비는 목록의 너비와 같습니다.
4. 배너는 열의 수와 관계없이 한 행을 모두 차지합니다.
5. 같은 행에 있는 카드끼리 이름, 설명, 가격이 **시작하는 높이가 같습니다.** 이름이 두 줄인 카드가 있어도 같아야 합니다.

**목록의 너비에 따른 결과**

| 목록의 너비 | 열의 수 | 열 하나의 너비 |
| --- | --- | --- |
| \`700px\` | 4 | \`(700 - 48) / 4 = 163px\` |
| \`400px\` | 2 | \`(400 - 16) / 2 = 192px\` |
| \`120px\` | 1 | \`120px\` |
`,
    starter: css`
/* TODO: 목록을 그리드로 만들고 열과 간격을 지정합니다. */
.list { }

/* TODO: 배너가 한 행의 모든 열을 차지하게 합니다. */
.banner { background: gold; }

/* TODO: 카드가 목록의 행 세 개를 차지하고, 그 행을 카드
   안에서 그대로 쓰게 합니다. */
.card { background: whitesmoke; }
`,
    page: {
      html: html`
<style>* { box-sizing: border-box; margin: 0; } body { font: 16px/24px sans-serif; } h3 { font-size: 16px; }</style>
<div id="frame">
  <div class="list">
    <article class="card"><h3>머그컵</h3><p>손잡이가 있다.</p><b>12,000원</b></article>
    <article class="card"><h3>손으로 빚어 하나씩 모양이 다른 찻잔</h3><p>200ml</p><b>31,000원</b></article>
    <article class="card"><h3>접시</h3><p>지름 20cm이고 전자레인지와 식기 세척기에 넣을 수 있다.</p><b>8,000원</b></article>
    <div class="banner">이번 주 무료 배송</div>
    <article class="card"><h3>유리컵</h3><p>300ml</p><b>7,000원</b></article>
    <article class="card"><h3>수저</h3><p>한 벌</p><b>9,000원</b></article>
  </div>
</div>
`,
    },
    tests: js`
const cards = () => $$(".card");
const tops = (selector, list) => list.map((c) => Math.round(box(c.querySelector(selector)).top));
const frame = async (width) => { await resize(900); $("#frame").style.width = width + "px"; };

test("열: 목록의 너비에 들어가는 수만큼 만든다", async () => {
  await frame(700);
  const row = cards().slice(0, 3).map((c) => box(c));
  equal(new Set(row.map((b) => Math.round(b.top))).size, 1, "목록의 너비가 700px이면 네 열이므로 앞의 세 카드가 같은 행에 놓입니다. 세 카드가 놓인 행의 수입니다.");
  equal(row.map((b) => Math.round(b.width)), [163, 163, 163], "목록의 너비가 700px일 때 앞의 세 카드의 너비(px)입니다. (700 - 16 × 3) / 4 = 163입니다.");
  equal(Math.round(row[1].left - row[0].right), 16, "첫째 카드와 둘째 카드 사이의 간격(px)입니다.");
});

test("열: 상품이 하나여도 카드가 넓어지지 않는다", async () => {
  await frame(700);
  $$(".list > *").slice(1).forEach((el) => el.remove());
  equal(Math.round(box(".card").width), 163, "목록의 너비가 700px이고 상품이 하나일 때 카드의 너비(px)입니다.");
});

test("열: 목록이 160px보다 좁으면 열의 너비를 목록에 맞춘다", async () => {
  await frame(120);
  equal(cards().map((c) => Math.round(box(c).width)), cards().map(() => 120), "목록의 너비가 120px일 때 다섯 카드의 너비(px)입니다.");
});

test("배너: 열의 수와 관계없이 한 행을 모두 차지한다", async () => {
  for (const width of [700, 400, 200]) {
    await frame(width);
    equal([box(".banner").left, Math.round(box(".banner").width)], [0, width], "목록의 너비가 " + width + "px일 때 차례로 배너의 왼쪽 위치와 너비(px)입니다.");
    ok(box(".banner").top >= Math.max(...cards().slice(0, 3).map((c) => box(c).bottom)), "배너는 앞의 세 카드 아래에 있어야 합니다.");
  }
});

test("카드: 이름, 설명, 가격이 시작하는 높이가 같다", async () => {
  await frame(700);
  const row = cards().slice(0, 3);
  for (const [name, selector] of [["이름", "h3"], ["설명", "p"], ["가격", "b"]]) equal(new Set(tops(selector, row)).size, 1, "앞의 세 카드에서 " + name + "의 위쪽 위치(px)는 차례로 " + tops(selector, row).join(", ") + "입니다. 서로 다른 값의 개수입니다.");
});

test("카드: 이름, 설명, 가격이 겹치지 않는다", async () => {
  await frame(700);
  for (const c of cards()) {
    const [h, p, b] = ["h3", "p", "b"].map((s) => box(c.querySelector(s)));
    ok(h.bottom <= p.top + 0.5 && p.bottom <= b.top + 0.5 && b.bottom <= box(c).bottom + 0.5, text(c.querySelector("h3")) + " 카드의 이름, 설명, 가격이 서로 겹치거나 카드 밖으로 넘쳤습니다.");
  }
});
`,
    hints: [
      "목록의 열, 배너가 차지할 열, 카드 안의 행을 차례로 정합니다. 카드 안의 행은 카드마다 따로 만들지 않고, 바깥의 목록이 만든 행을 그대로 씁니다.",
      "`auto-fit`은 항목이 없는 열의 너비를 0으로 만들기 때문에 상품이 하나일 때 카드가 넓어집니다. 최소 너비를 `160px`로만 지정하면 그보다 좁은 목록에서 열이 넘칩니다. `subgrid`를 쓸 때는 카드가 목록의 행 세 개를 차지하도록 지정해야 합니다.",
      "- `.list`에는 `display: grid`와 `gap: 16px`을 지정합니다.\n- `.list`의 열은 `repeat(auto-fill, minmax(min(160px, 100%), 1fr))`입니다.\n- `.banner`에는 `grid-column: 1 / -1`을 지정합니다.\n- `.card`에는 `display: grid`, `grid-row: span 3`, `grid-template-rows: subgrid`를 지정합니다.",
    ],
    solution: css`
.list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(160px, 100%), 1fr));
  gap: 16px;
}

.banner { grid-column: 1 / -1; background: gold; }

.card { display: grid; grid-row: span 3; grid-template-rows: subgrid; gap: 4px; background: whitesmoke; }
`,
  },
]);
