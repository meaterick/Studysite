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
    title: "배지와 카드 전체를 덮는 링크",
    prompt: md`
상품 카드의 모서리에 배지를 놓고, 카드의 어디를 눌러도 상품 이름의 링크가 눌리게 하는 CSS를 완성합니다. 지금은 이름의 문자만 누를 수 있어 휴대폰에서 쓰기 불편합니다. HTML은 바꾸지 않습니다.

**HTML의 구조**

카드(\`.card\`) 안에는 배지(\`.badge\`), 사진(\`.photo\`), 이름의 링크(\`h3\` 안의 \`a\`), 찜 버튼(\`.like\`)이 차례로 있습니다.

**규칙**

1. 배지는 카드의 **왼쪽 위에서 \`8px\`씩** 떨어져 사진 위에 놓입니다. 배지 때문에 다른 요소의 위치가 바뀌지 않아야 합니다.
2. 카드의 어디를 눌러도 이름의 링크가 눌립니다. 링크에 의사 요소 \`::after\`를 만들어 카드 전체를 덮습니다. \`::after\`는 링크의 일부이므로 \`::after\`를 누르면 링크가 눌립니다.
3. 찜 버튼은 \`::after\`에 덮이지 않고 따로 눌립니다.
4. 링크는 자신이 들어 있는 카드만 덮습니다. 다른 카드와 카드 밖에는 영향을 주지 않습니다.

**결과의 예**

| 누르는 곳 | 눌리는 요소 |
| --- | --- |
| 머그컵 카드의 사진 | 머그컵 링크 |
| 머그컵 카드의 찜 버튼 | 찜 버튼 |
| 두 카드 사이의 빈 공간 | 링크가 눌리지 않습니다 |
`,
    starter: css`
.card { width: 200px; margin: 0 0 16px; border: 1px solid silver; }
.photo { height: 100px; background: lightsteelblue; }
.badge { padding: 0 8px; background: crimson; color: white; }

/* TODO: 배지를 카드의 왼쪽 위에서 8px씩 떨어진 자리에 놓습니다. */

/* TODO: 링크의 ::after가 카드 전체를 덮게 합니다. */

/* TODO: 찜 버튼을 ::after보다 위에 놓습니다. */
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

test("배지: 카드의 왼쪽 위에서 8px씩 떨어져 있다", () => {
  for (const id of cards) {
    const card = box(id), badge = box(id + " .badge");
    equal([Math.round(badge.left - card.left - 1), Math.round(badge.top - card.top - 1)], [8, 8], id + "의 배지가 카드의 테두리 안쪽에서 떨어진 거리입니다. 차례로 왼쪽과 위쪽입니다.");
  }
});

test("배지: 다른 요소의 위치를 바꾸지 않는다", () => {
  for (const id of cards) near(box(id + " .photo").top - box(id).top, 1, 0.6, id + "에서 사진은 카드의 맨 위에 붙어 있어야 합니다. 카드 위쪽에서의 거리");
});

test("링크: 카드의 어디를 눌러도 눌린다", () => {
  for (const id of cards) {
    const card = box(id), link = $(id + " a");
    const points = [[card.left + 3, card.top + 3], [card.right - 3, card.top + 60], [card.right - 3, card.bottom - 3], [card.left + 100, card.bottom - 3]];
    const missed = points.filter(([x, y]) => at(x, y)?.closest("a") !== link).length;
    equal(missed, 0, id + "에서 사진, 오른쪽 끝, 아래쪽 빈 공간을 누른 결과입니다. 링크가 눌리지 않은 곳의 수");
  }
});

test("찜 버튼: 따로 눌린다", () => {
  for (const id of cards) ok(middle(id + " .like") === $(id + " .like"), id + "의 찜 버튼이 다른 요소에 덮여 있습니다. 맨 위에 있는 요소: " + middle(id + " .like")?.nodeName);
});

test("카드 밖: 링크가 덮지 않는다", () => {
  ok(!middle("#outside")?.closest("a"), "카드 밖의 문장을 눌렀는데 링크가 눌립니다.");
  const gap = at(box("#cup").left + 50, box("#cup").bottom + 8);
  ok(!gap?.closest("a"), "두 카드 사이의 빈 공간을 눌렀는데 링크가 눌립니다.");
});
`,
    hints: [
      "배지와 `::after`는 모두 카드를 기준으로 위치를 정합니다. 먼저 카드를 기준이 되는 조상으로 만듭니다. 다음에 배지, 링크의 `::after`, 찜 버튼의 차례로 규칙을 작성합니다.",
      "링크의 `::after`는 `content`를 지정해야 만들어집니다. 링크 자신에 `position: relative`를 지정하면 링크가 기준이 되어, `::after`가 카드가 아니라 이름의 문자만 덮습니다. 찜 버튼에는 `position`을 지정해야 `z-index`가 적용됩니다.",
      "카드에는 `position: relative`를, 배지에는 `position: absolute; top: 8px; left: 8px`을 추가합니다. 링크에는 `.card a::after { content: \"\"; position: absolute; inset: 0; }` 규칙을 만듭니다. 찜 버튼에는 `.like { position: relative; z-index: 1; }` 규칙을 만듭니다.",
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
상점 페이지의 CSS에 있는 두 가지 문제를 고칩니다. 머리말의 분류 메뉴가 카드에 가려지고, 페이지를 아래로 스크롤하면 머리말이 화면 밖으로 사라집니다. 메뉴의 \`z-index\`는 이미 9999이므로 숫자를 더 키워도 해결되지 않습니다. 원인이 되는 선언을 찾아 고칩니다. HTML은 바꾸지 않습니다.

**HTML의 구조**

- 전체를 감싼 \`.page\` 안에 머리말(\`.bar\`), 화면보다 넓은 장식(\`.wide\`), 카드(\`.card\`)를 담은 \`main\`이 차례로 있습니다.
- 머리말 안의 \`.drop\`은 분류 버튼(\`#open\`)과 메뉴(\`.menu\`)를 감쌉니다. 시작 코드에는 \`.drop\`의 규칙이 없습니다.

**규칙**

1. 페이지를 스크롤해도 머리말이 화면의 맨 위에 고정되고, 카드는 그 아래로 지나갑니다.
2. 메뉴는 분류 버튼 바로 아래에 놓이고, 메뉴의 왼쪽 끝은 버튼의 왼쪽 끝과 같습니다. 메뉴 때문에 다른 요소의 위치가 바뀌지 않아야 합니다.
3. 메뉴는 카드에 가려지지 않습니다.
4. 화면보다 넓은 장식은 지금처럼 잘려서 가로 스크롤을 만들지 않습니다.
5. \`z-index\`는 모두 \`10\` 이하로 지정합니다.

**결과의 예**

| 확인할 상황 | 고치기 전 | 고친 뒤 |
| --- | --- | --- |
| 페이지를 400px 스크롤합니다 | 머리말이 보이지 않습니다 | 머리말이 화면의 맨 위에 있습니다 |
| 메뉴와 카드가 겹칩니다 | 카드가 위에 보입니다 | 메뉴가 위에 보입니다 |
`,
    starter: css`
/* TODO: 머리말이 고정되지 않는 이유를 찾아 고칩니다. */
.page { overflow: hidden; }
.bar { position: sticky; z-index: 1; display: flex; gap: 16px; align-items: center; height: 48px; background: white; }

/* TODO: 메뉴의 위치와 겹치는 순서를 고칩니다. */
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
      "머리말의 고정, 메뉴의 위치, 겹치는 순서를 하나씩 차례로 고칩니다. 메뉴가 가려지는 이유는 메뉴의 숫자가 아니라 머리말과 카드의 `z-index`를 비교하면 알 수 있습니다.",
      "`sticky`에는 고정할 위치인 `top`이 필요합니다. `overflow: hidden`인 조상이 있으면 그 조상이 기준이 되어 머리말이 고정되지 않습니다. 메뉴의 위치는 버튼을 감싼 `.drop`을 기준으로 정해야 합니다.",
      "`.page`는 `overflow: clip`으로 바꿉니다. `.bar`에는 `top: 0`을 추가하고 `z-index`를 3으로 올립니다. `.drop { position: relative; }` 규칙을 만들고, `.menu`에는 `top: 100%; left: 0`을 추가합니다. 메뉴의 `z-index: 9999`는 지웁니다.",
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
