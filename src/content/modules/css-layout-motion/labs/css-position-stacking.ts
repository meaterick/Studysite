import { css, defineExercises, html, js, md } from "../../../kit";

/** 겹친 자리의 맨 위 요소를 찾는 채점 코드 */
const TOP = js`
const at = (x, y) => document.elementFromPoint(x, y);
const middle = (target) => { const b = box(target); return at((b.left + b.right) / 2, (b.top + b.bottom) / 2); };
`;

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "딱지와 카드 전체를 덮는 링크",
    prompt: md`
상품 카드에서 이름만 누를 수 있어 휴대폰에서 쓰기 불편합니다. HTML은 바꾸지 않습니다.

- 딱지(\`.badge\`)는 카드의 **왼쪽 위에서 \`8px\`씩** 떨어져 사진 위에 놓입니다. 다른 요소의 자리를 밀지 않습니다.
- 카드의 어디를 눌러도 이름의 링크가 눌립니다. 링크에 \`::after\`를 만들어 카드를 덮습니다.
- 찜 버튼(\`.like\`)은 링크에 덮이지 않고 따로 눌립니다.
- 링크는 제 카드만 덮습니다. 다른 카드와 카드 밖에는 영향을 주지 않습니다.
`,
    starter: css`
.card { width: 200px; margin: 0 0 16px; border: 1px solid silver; }
.photo { height: 100px; background: lightsteelblue; }
.badge { padding: 0 8px; background: crimson; color: white; }

/* TODO: 딱지의 자리를 정합니다. */

/* TODO: 링크가 카드 전체를 덮게 합니다. */

/* TODO: 찜 버튼은 덮이지 않게 합니다. */
`,
    page: {
      html: html`
<style>body { margin: 20px; font: 16px/24px sans-serif; } h3 { margin: 0; font-size: 16px; }</style>
<article class="card" id="cup">
  <span class="badge">할인</span>
  <div class="photo"></div>
  <h3><a href="#cup-detail">머그컵</a></h3>
  <button class="like">찜</button>
</article>
<article class="card" id="plate">
  <span class="badge">새 상품</span>
  <div class="photo"></div>
  <h3><a href="#plate-detail">접시</a></h3>
  <button class="like">찜</button>
</article>
<p id="outside">카드 밖의 글</p>
`,
    },
    tests: js`
${TOP}
const cards = ["#cup", "#plate"];

test("딱지: 카드의 왼쪽 위에서 8px씩 떨어져 있다", () => {
  for (const id of cards) {
    const card = box(id), badge = box(id + " .badge");
    equal([Math.round(badge.left - card.left - 1), Math.round(badge.top - card.top - 1)], [8, 8], id + "의 딱지가 카드의 테두리 안쪽에서 떨어진 거리입니다. 차례로 왼쪽과 위쪽입니다.");
  }
});

test("딱지: 다른 요소의 자리를 밀지 않는다", () => {
  for (const id of cards) near(box(id + " .photo").top - box(id).top, 1, 0.6, id + "에서 사진은 카드의 맨 위에 붙어 있어야 합니다. 카드 위쪽에서의 거리");
});

test("링크: 카드의 어디를 눌러도 눌린다", () => {
  for (const id of cards) {
    const card = box(id), link = $(id + " a");
    const points = [[card.left + 3, card.top + 3], [card.right - 3, card.top + 60], [card.right - 3, card.bottom - 3], [card.left + 100, card.bottom - 3]];
    const missed = points.filter(([x, y]) => at(x, y)?.closest("a") !== link).length;
    equal(missed, 0, id + "에서 사진, 오른쪽 끝, 아래쪽 빈 곳을 눌러 봅니다. 링크가 눌리지 않는 곳의 수");
  }
});

test("찜 버튼: 따로 눌린다", () => {
  for (const id of cards) ok(middle(id + " .like") === $(id + " .like"), id + "의 찜 버튼이 다른 요소에 덮여 있습니다. 맨 위에 있는 요소: " + middle(id + " .like")?.nodeName);
});

test("카드 밖: 링크가 덮지 않는다", () => {
  ok(!middle("#outside")?.closest("a"), "카드 밖의 글을 눌렀는데 링크가 눌립니다.");
  const gap = at(box("#cup").left + 50, box("#cup").bottom + 8);
  ok(!gap?.closest("a"), "두 카드 사이의 빈 곳을 눌렀는데 링크가 눌립니다.");
});
`,
    hints: [
      "세 부분 모두 카드를 기준으로 자리를 정합니다. 먼저 카드를 기준으로 만듭니다.",
      "링크의 `::after`는 `content`가 있어야 만들어집니다. 링크 자신에 `position: relative`를 주면 카드가 아니라 링크의 글자만 덮습니다. 버튼은 `position`이 있어야 `z-index`가 듣습니다.",
      "`.card { position: relative; }`, `.badge { position: absolute; top: 8px; left: 8px; }`, `.card a::after { content: \"\"; position: absolute; inset: 0; }`, `.like { position: relative; z-index: 1; }`를 적습니다.",
    ],
    solution: css`
.card { position: relative; width: 200px; margin: 0 0 16px; border: 1px solid silver; }
.photo { height: 100px; background: lightsteelblue; }

.badge { position: absolute; top: 8px; left: 8px; padding: 0 8px; background: crimson; color: white; }

.card a::after { content: ""; position: absolute; inset: 0; }

.like { position: relative; z-index: 1; }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "가려지는 메뉴와 사라지는 머리말",
    prompt: md`
머리말의 분류 메뉴가 카드에 가려지고, 페이지를 내리면 머리말이 사라집니다. 숫자를 키우지 말고 까닭을 찾아 고칩니다.

- 페이지를 내려도 머리말(\`.bar\`)이 화면의 맨 위에 붙어 있고, 카드는 그 아래로 지나갑니다.
- 메뉴(\`.menu\`)는 분류 버튼 바로 아래에 놓이고 왼쪽 끝을 버튼에 맞춥니다. 뒤의 내용을 밀지 않습니다.
- 메뉴는 카드에 가려지지 않습니다.
- 화면보다 넓은 장식(\`.wide\`)은 지금처럼 잘려서 가로 스크롤을 만들지 않습니다.
- \`z-index\`는 모두 \`10\` 이하로 적습니다.
`,
    starter: css`
/* TODO: 머리말이 사라지는 까닭을 찾아 고칩니다. */
.page { overflow: hidden; }
.bar { position: sticky; z-index: 1; display: flex; gap: 16px; align-items: center; height: 48px; background: white; }

/* TODO: 메뉴의 자리와 순서를 고칩니다. */
.menu { position: absolute; z-index: 9999; margin: 0; padding: 8px; width: 120px; background: lightyellow; list-style: none; }

.card { position: relative; z-index: 2; height: 160px; margin-bottom: 16px; background: lightsteelblue; }
.wide { width: 2000px; height: 8px; background: gold; }
`,
    page: {
      html: html`
<style>body { margin: 0; font: 16px/24px sans-serif; }</style>
<div class="page">
  <header class="bar">
    <strong>예제 상점</strong>
    <div class="drop">
      <button id="open">분류</button>
      <ul class="menu"><li>컵</li><li>접시</li><li>수저</li></ul>
    </div>
  </header>
  <div class="wide"></div>
  <main>
    <div class="card" id="c1">머그컵</div>
    <div class="card">유리컵</div>
    <div class="card">접시</div>
    <div class="card">찻잔</div>
    <div class="card">수저</div>
    <div class="card">쟁반</div>
  </main>
</div>
`,
    },
    tests: js`
${TOP}

test("머리말: 페이지를 내려도 화면의 맨 위에 있다", async () => {
  scrollTo(0, 400);
  await wait(30);
  equal(Math.round(scrollY), 400, "페이지를 내릴 수 있어야 합니다. 내린 거리");
  near(box(".bar").top, 0, 1, "400px을 내린 뒤 머리말의 위쪽 위치입니다. 위쪽 위치");
});

test("머리말: 카드가 그 아래로 지나간다", async () => {
  for (const y of [60, 200, 330]) {
    scrollTo(0, y);
    await wait(20);
    ok(at(innerWidth - 100, 24)?.closest(".bar"), y + "px을 내렸을 때 머리말 자리의 맨 위에 " + (at(innerWidth - 100, 24)?.className || "다른 요소") + "이(가) 있습니다.");
  }
});

test("메뉴: 분류 버튼 바로 아래에 왼쪽을 맞춘다", () => {
  near(box(".menu").left, box("#open").left, 1, "메뉴의 왼쪽 위치입니다. 버튼의 왼쪽과 같아야 합니다. 왼쪽 위치");
  const gap = box(".menu").top - box("#open").bottom;
  ok(gap >= -1 && gap <= 12, "메뉴의 위쪽과 버튼의 아래쪽 사이가 " + Math.round(gap) + "px입니다. 0~12px이어야 합니다.");
});

test("메뉴: 뒤의 내용을 밀지 않는다", () => {
  equal([box(".bar").height, box(".wide").top], [48, 48], "차례로 머리말의 높이와 장식의 위쪽 위치입니다.");
});

test("메뉴: 카드에 가려지지 않는다", async () => {
  for (const y of [0, 120]) {
    scrollTo(0, y);
    await wait(20);
    for (const li of $$(".menu li")) ok(middle(li)?.closest(".menu"), y + "px을 내렸을 때 '" + text(li) + "'이(가) 가려졌습니다. 맨 위에 있는 요소: " + (middle(li)?.className || middle(li)?.nodeName));
  }
});

test("장식: 가로 스크롤을 만들지 않는다", () => {
  const root = document.documentElement;
  ok(root.scrollWidth <= root.clientWidth, "가로로 " + (root.scrollWidth - root.clientWidth) + "px 넘칩니다.");
});

test("z-index가 모두 10 이하다", () => {
  const big = $$("body *").filter((el) => Number(getComputedStyle(el).zIndex) > 10).map((el) => el.className || el.nodeName);
  equal(big, [], "z-index가 10보다 큰 요소입니다.");
});
`,
    hints: [
      "머리말, 메뉴의 자리, 순서를 따로 고칩니다. 메뉴가 왜 가려지는지는 메뉴가 아니라 머리말과 카드의 순서를 비교해 찾습니다.",
      "`sticky`에는 `top`이 필요하고, `overflow: hidden`인 조상이 기준이 되면 머물지 않습니다. 메뉴의 기준은 버튼을 감싼 `.drop`이어야 합니다.",
      "`.page { overflow: clip; }`, `.bar { position: sticky; top: 0; z-index: 3; }`, `.drop { position: relative; }`, `.menu { position: absolute; top: 100%; left: 0; }`로 고칩니다. 메뉴의 `z-index`는 지워도 됩니다.",
    ],
    solution: css`
.page { overflow: clip; }
.bar { position: sticky; top: 0; z-index: 3; display: flex; gap: 16px; align-items: center; height: 48px; background: white; }

.drop { position: relative; }
.menu { position: absolute; top: 100%; left: 0; margin: 0; padding: 8px; width: 120px; background: lightyellow; list-style: none; }

.card { position: relative; z-index: 2; height: 160px; margin-bottom: 16px; background: lightsteelblue; }
.wide { width: 2000px; height: 8px; background: gold; }
`,
  },
]);
