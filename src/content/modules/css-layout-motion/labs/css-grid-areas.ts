import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "폭에 따라 바뀌는 화면 틀",
    prompt: md`
도서관 안내 페이지의 틀을 만듭니다. HTML의 순서는 바꾸지 않습니다. 칸 사이의 간격은 언제나 \`16px\`입니다.

- **폭 \`700px\` 미만**: 한 줄로 머리말, 메뉴, 본문, 소식, 꼬리말의 순서입니다.
- **폭 \`700px\` 이상**: 머리말과 꼬리말은 폭을 모두 쓰고, 그 사이에 왼쪽부터 메뉴 \`140px\`, 본문, 소식 \`180px\`이 놓입니다. 본문이 남는 너비를 씁니다.
- 본문에 있는 긴 코드 한 줄은 코드 상자 안에서 스크롤되고, 페이지를 넓히지 않습니다.
`,
    starter: css`
/* TODO: 자리에 이름을 붙입니다. */
header { }
nav { }
main { }
aside { }
footer { }

/* TODO: 좁은 화면의 틀을 먼저 만들고, 700px부터 바꿉니다. */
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

test("좁은 화면: 한 줄로 정해진 순서대로 놓인다", async () => {
  await resize(400);
  const sorted = order.toSorted((a, b) => box(a).top - box(b).top);
  equal(sorted, order, "위에서부터 놓인 순서입니다.");
  equal(order.map((t) => Math.round(box(t).width)), order.map(() => root.clientWidth), "다섯 칸의 너비입니다. 모두 화면의 폭과 같아야 합니다.");
});

test("좁은 화면: 칸 사이가 16px이다", async () => {
  await resize(400);
  equal(order.slice(1).map((t, i) => Math.round(box(t).top - box(order[i]).bottom)), [16, 16, 16, 16], "위아래 칸 사이의 간격(px)입니다.");
});

test("넓은 화면: 머리말과 꼬리말이 폭을 모두 쓴다", async () => {
  await resize(900);
  equal(["header", "footer"].map((t) => Math.round(box(t).width)), [root.clientWidth, root.clientWidth], "차례로 머리말과 꼬리말의 너비입니다.");
  ok(box("footer").top >= box("main").bottom && box("header").bottom <= box("main").top, "머리말은 본문의 위, 꼬리말은 본문의 아래에 있어야 합니다.");
});

test("넓은 화면: 메뉴, 본문, 소식이 한 줄에 놓인다", async () => {
  for (const width of [700, 900]) {
    await resize(width);
    const [nav, main, aside] = ["nav", "main", "aside"].map((t) => box(t));
    equal([nav.top === main.top, main.top === aside.top], [true, true], "폭 " + width + "px 화면에서 세 칸의 위쪽이 같은지");
    equal([Math.round(nav.left), Math.round(nav.width), Math.round(main.left), Math.round(aside.width), Math.round(aside.right)], [0, 140, 156, 180, root.clientWidth], "폭 " + width + "px 화면입니다. 차례로 메뉴의 왼쪽과 너비, 본문의 왼쪽, 소식의 너비와 오른쪽 끝입니다.");
  }
});

test("긴 코드: 페이지를 넓히지 않는다", async () => {
  for (const width of [400, 900]) {
    await resize(width);
    ok(root.scrollWidth <= root.clientWidth, "폭 " + width + "px 화면에서 가로로 " + (root.scrollWidth - root.clientWidth) + "px 넘칩니다.");
  }
  await resize(400);
  ok($("pre").scrollWidth > $("pre").clientWidth, "코드는 제 상자 안에서 스크롤되어야 합니다.");
});
`,
    hints: [
      "다섯 요소에 `grid-area`로 이름을 붙이고, `.page`에 두 가지 그림을 적습니다. 좁은 화면의 그림이 기본입니다.",
      "`1fr`은 내용의 최소 너비보다 좁아지지 않습니다. 좁은 화면에서 열을 적지 않아도 마찬가지이므로 두 경우 모두 `minmax(0, 1fr)`이 필요합니다.",
      "`.page { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); grid-template-areas: \"head\" \"nav\" \"main\" \"side\" \"foot\"; }`를 적고, 미디어 쿼리에서 열을 `140px minmax(0, 1fr) 180px`, 그림을 `\"head head head\" \"nav main side\" \"foot foot foot\"`로 바꿉니다.",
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
    title: "줄을 맞춘 상품 목록",
    prompt: md`
- 목록(\`.list\`)의 열은 \`160px\`보다 좁아지지 않는 만큼 만들고 남는 너비를 똑같이 나눕니다. 간격은 \`16px\`입니다. 상품이 적어도 칸이 늘어나지 않습니다.
- 부모가 \`160px\`보다 좁으면 한 칸이 부모의 폭에 맞춰집니다.
- 배너(\`.banner\`)는 열이 몇 개든 한 줄을 모두 차지합니다.
- 같은 줄의 카드끼리 이름, 설명, 가격이 **시작하는 높이가 같습니다.** 이름이 두 줄인 카드가 있어도 그렇습니다.
`,
    starter: css`
/* TODO: 목록의 열을 정합니다. */
.list { }

/* TODO: 한 줄을 모두 차지합니다. */
.banner { background: gold; }

/* TODO: 이름, 설명, 가격의 줄을 카드끼리 맞춥니다. */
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

test("열: 폭에 맞는 수만큼 만든다", async () => {
  await frame(700);
  const row = cards().slice(0, 3).map((c) => box(c));
  equal(new Set(row.map((b) => Math.round(b.top))).size, 1, "폭 700px에서는 네 열이므로 앞의 세 카드가 한 줄에 놓입니다. 줄의 수");
  equal(row.map((b) => Math.round(b.width)), [163, 163, 163], "폭 700px에서 카드의 너비(px)입니다. (700 - 16 × 3) / 4입니다.");
  equal(Math.round(row[1].left - row[0].right), 16, "카드 사이의 간격(px)");
});

test("열: 상품이 하나여도 칸이 늘어나지 않는다", async () => {
  await frame(700);
  $$(".list > *").slice(1).forEach((el) => el.remove());
  equal(Math.round(box(".card").width), 163, "상품이 하나일 때 카드의 너비(px)");
});

test("열: 부모가 160px보다 좁으면 부모에 맞춘다", async () => {
  await frame(120);
  equal(cards().map((c) => Math.round(box(c).width)), cards().map(() => 120), "부모의 폭이 120px일 때 카드의 너비(px)입니다.");
});

test("배너: 열이 몇 개든 한 줄을 모두 차지한다", async () => {
  for (const width of [700, 400, 200]) {
    await frame(width);
    equal([box(".banner").left, Math.round(box(".banner").width)], [0, width], "부모의 폭이 " + width + "px일 때 배너의 왼쪽 위치와 너비입니다.");
    ok(box(".banner").top >= Math.max(...cards().slice(0, 3).map((c) => box(c).bottom)), "배너는 앞의 세 카드 아래에 있어야 합니다.");
  }
});

test("카드: 설명과 가격이 시작하는 높이가 같다", async () => {
  await frame(700);
  const row = cards().slice(0, 3);
  for (const [name, selector] of [["이름", "h3"], ["설명", "p"], ["가격", "b"]]) equal(new Set(tops(selector, row)).size, 1, name + "이(가) 시작하는 높이 " + tops(selector, row).join(", ") + "의 가짓수");
});

test("카드: 이름, 설명, 가격이 겹치지 않는다", async () => {
  await frame(700);
  for (const c of cards()) {
    const [h, p, b] = ["h3", "p", "b"].map((s) => box(c.querySelector(s)));
    ok(h.bottom <= p.top + 0.5 && p.bottom <= b.top + 0.5 && b.bottom <= box(c).bottom + 0.5, text(c.querySelector("h3")) + " 카드의 글이 겹치거나 카드 밖으로 나갔습니다.");
  }
});
`,
    hints: [
      "목록의 열, 배너, 카드 안의 줄을 차례로 정합니다. 카드 안의 줄은 카드가 아니라 목록이 정한 행을 씁니다.",
      "`auto-fit`은 빈 열을 접으므로 상품이 하나일 때 늘어납니다. `subgrid`를 쓰려면 카드가 목록의 행 세 개를 차지해야 합니다.",
      "`grid-template-columns: repeat(auto-fill, minmax(min(160px, 100%), 1fr))`, `.banner { grid-column: 1 / -1; }`, `.card { display: grid; grid-row: span 3; grid-template-rows: subgrid; }`를 씁니다.",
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
