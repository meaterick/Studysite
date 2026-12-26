import { css, defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "Flexbox로 메뉴 막대 만들기",
    prompt: md`
상점 페이지의 위쪽에 놓을 메뉴 막대를 Flexbox로 배치하는 CSS를 작성합니다. HTML은 이미 작성되어 있으며 고치지 않습니다. \`.bar\` 안에는 상점 이름(\`.name\`), 메뉴 목록(\`.menu\`), 로그인 버튼(\`.login\`)이 차례로 있습니다. 화면의 너비는 700px 이상이라고 가정합니다.

**규칙**

1. 상점 이름, 메뉴 목록, 로그인 버튼을 한 줄에 놓고 **세로 방향의 가운데**에 맞춥니다.
2. 상점 이름과 메뉴 목록의 간격은 \`24px\`입니다.
3. 메뉴 항목(\`.menu\`의 \`li\`)도 한 줄에 놓고, 항목 사이의 간격은 \`16px\`로 합니다.
4. 메뉴 항목 앞의 점을 없앱니다. 목록에 \`list-style: none\`을 지정하면 점이 표시되지 않습니다.
5. 로그인 버튼은 너비를 바꾸지 않고 막대의 **오른쪽 끝**에 놓습니다. 막대의 안쪽 여백이 \`16px\`이므로, 버튼과 막대의 오른쪽 끝 사이의 거리는 \`16px\`입니다.

**결과의 예**

\`\`\`text
예제 상점    새 상품  할인  고객 센터                    [로그인]
\`\`\`
`,
    starter: css`
.bar {
  padding: 16px;
  background: whitesmoke;
  /* TODO: 자식을 한 줄에 놓고, 세로 방향의 가운데에
     맞추고, 간격을 정합니다. */
}

.menu {
  margin: 0;
  padding: 0;
  /* TODO: 항목을 한 줄에 놓고, 간격을 정하고, 점을 없앱니다. */
}

.login {
  height: 48px;
  /* TODO: 막대의 오른쪽 끝에 놓습니다. */
}
`,
    page: {
      html: `<header class="bar">
  <strong class="name" style="font-size: 28px">예제 상점</strong>
  <ul class="menu">
    <li>새 상품</li>
    <li>할인</li>
    <li>고객 센터</li>
  </ul>
  <button class="login" type="button">로그인</button>
</header>`,
    },
    tests: js`
// 요소가 막대의 높이만큼 늘어나도 텍스트의 위치로 확인한다.
const middle = (selector) => { const range = document.createRange(); range.selectNodeContents($(selector)); const b = range.getBoundingClientRect(); return (b.top + b.bottom) / 2; };

test("상점 이름, 메뉴, 버튼: 한 줄에 놓이고 세로 방향의 가운데에 맞는다", async () => {
  await resize(700);
  const bar = box(".bar");
  for (const target of [".name", ".menu", ".login"]) near(middle(target), (bar.top + bar.bottom) / 2, 1.5, target + "의 세로 위치를 확인하십시오.");
  ok(box(".menu").left >= box(".name").right, "메뉴가 상점 이름의 오른쪽에 놓여야 합니다.");
});

test("상점 이름과 메뉴의 간격은 24px이다", async () => {
  await resize(700);
  near(box(".menu").left - box(".name").right, 24, 1);
});

test("메뉴 항목: 한 줄에 16px 간격으로 놓인다", async () => {
  await resize(700);
  const items = $$(".menu li").map((el) => box(el));
  near(items[1].top, items[0].top, 1, "항목들이 한 줄에 놓여야 합니다.");
  near(items[1].left - items[0].right, 16, 1, "첫째와 둘째 항목의 간격을 확인하십시오.");
  near(items[2].left - items[1].right, 16, 1, "둘째와 셋째 항목의 간격을 확인하십시오.");
});

test("목록의 점이 보이지 않는다", () => {
  ok(css(".menu", "list-style-type") === "none" || css(".menu li", "display") !== "list-item", "목록의 점을 없애십시오.");
});

test("로그인 버튼: 화면의 너비가 바뀌어도 오른쪽 끝에 있다", async () => {
  for (const width of [700, 900]) {
    await resize(width);
    near(box(".bar").right - box(".login").right, 16, 1, "화면의 너비가 " + width + "px일 때 버튼과 막대의 오른쪽 끝 사이의 거리를 확인하십시오.");
  }
  ok(box(".login").width < 150, "버튼의 너비가 늘어났습니다. 너비는 그대로 두고 위치만 바꾸십시오.");
});
`,
    hints: [
      "먼저 배치할 부모 요소를 찾습니다. `.bar`의 자식은 상점 이름, 메뉴 목록, 버튼이고, `.menu`의 자식은 메뉴 항목 세 개입니다. `display: flex`는 지정한 요소의 자식만 나열하므로 두 부모에 각각 지정합니다.",
      "`align-items`를 지정하지 않으면 자식이 막대의 높이만큼 늘어나고, 텍스트는 늘어난 요소의 위쪽에 표시됩니다. 그래서 가운데에 맞추는 값을 지정해야 합니다. 버튼을 오른쪽 끝에 놓을 때 `justify-content: space-between`을 쓰면 상점 이름과 메뉴의 간격도 벌어집니다. 버튼의 왼쪽 여백만 바꾸는 방법을 사용합니다.",
      "`.bar`에는 `display: flex;`, `align-items: center;`, `gap: 24px;`을 추가합니다. `.menu`에는 `display: flex;`, `gap: 16px;`, `list-style: none;`을 추가합니다. `.login`에는 `margin-left: auto;`를 추가합니다.",
    ],
    solution: css`
.bar {
  padding: 16px;
  background: whitesmoke;
  display: flex;
  align-items: center;
  gap: 24px;
}

.menu {
  margin: 0;
  padding: 0;
  display: flex;
  gap: 16px;
  list-style: none;
}

.login {
  height: 48px;
  margin-left: auto;
}
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "Grid로 사이드바와 상품 목록 배치하기",
    prompt: md`
상품 페이지를 Grid로 배치하는 CSS를 작성합니다. HTML은 이미 작성되어 있으며 고치지 않습니다. \`.page\` 안에는 사이드바(\`aside\`)와 상품 목록(\`.items\`)이 있고, \`.items\` 안에는 상품 여섯 개가 있습니다.

**규칙**

1. \`.page\`를 두 열로 나눕니다. 왼쪽 열은 \`180px\`, 오른쪽 열은 나머지 전부이며, 두 열의 간격은 \`20px\`입니다.
2. \`.items\`에는 너비가 \`140px\` 이상인 열을 들어가는 수만큼 만듭니다. 남는 너비는 모든 열에 똑같이 나누고, 간격은 \`12px\`로 합니다.
3. 상품 목록의 열 수를 숫자로 정하지 않습니다. 화면의 너비가 달라지면 열의 수도 바뀌어야 합니다.

**결과의 예**

| 화면의 너비 | 상품 목록의 너비 | 열의 수 |
| --- | --- | --- |
| 640px | 440px | 2 |
| 800px | 600px | 4 |
| 1100px | 900px | 6 |
`,
    starter: css`
/* TODO: 사이드바와 상품 목록을 두 열로 나누고, 간격을 정합니다. */
.page {

}

/* TODO: 너비에 들어가는 수만큼 열을 만들고, 간격을 정합니다. */
.items {

}

.items div {
  background: lightsteelblue;
  padding: 16px;
}
`,
    page: {
      html: `<style>body { margin: 0; }</style>
<div class="page">
  <aside>종류<br>컵<br>접시</aside>
  <main class="items">
    <div>머그컵</div><div>유리컵</div><div>접시</div><div>그릇</div><div>쟁반</div><div>수저</div>
  </main>
</div>`,
    },
    tests: js`
const columns = () => {
  const cells = $$(".items div").map((el) => box(el));
  return cells.filter((b) => Math.abs(b.top - cells[0].top) < 2);
};

test("page: 왼쪽 열은 180px, 간격은 20px", async () => {
  await resize(800);
  near(box("aside").width, 180, 1, "왼쪽 열의 너비를 확인하십시오.");
  near(box("main").left - box("aside").right, 20, 1, "두 열의 간격을 확인하십시오.");
});

test("page: 오른쪽 열이 나머지를 모두 쓴다", async () => {
  await resize(800);
  near(box("main").right, 800, 1, "상품 목록의 오른쪽 끝이 화면의 오른쪽 끝과 같은지 확인하십시오.");
});

test("items: 상품 목록의 너비가 600px이면 네 열이다", async () => {
  await resize(800);
  equal(columns().length, 4, "(600 + 12) / (140 + 12) = 4.02…이므로 네 열이어야 합니다.");
});

test("items: 열의 너비가 모두 같고 간격은 12px이다", async () => {
  await resize(800);
  const row = columns();
  for (const cell of row) near(cell.width, 141, 0.6, "한 열은 (600 - 3 × 12) / 4 = 141px이어야 합니다.");
  near(row[1].left - row[0].right, 12, 0.6);
});

test("items: 화면의 너비가 바뀌면 열의 수도 바뀐다", async () => {
  await resize(640);
  equal(columns().length, 2, "상품 목록의 너비가 440px이면 (440 + 12) / 152 = 2.97…이므로 두 열이어야 합니다.");
  await resize(1100);
  equal(columns().length, 6, "상품 목록의 너비가 900px이면 여섯 열이므로 상품 여섯 개가 한 줄에 놓여야 합니다.");
});
`,
    hints: [
      "먼저 `.page`와 `.items`에 모두 `display: grid`를 지정합니다. 그다음 `grid-template-columns`의 값을 정합니다. `.page`는 열이 두 개로 정해져 있으므로 두 열의 너비를 차례로 지정합니다. `.items`는 열의 수가 정해져 있지 않으므로 열의 최소 너비를 지정하고, 열의 수는 브라우저가 계산하게 합니다.",
      "`repeat(4, 1fr)`은 화면의 너비가 바뀌어도 항상 네 열입니다. 숫자 대신 `auto-fill`을 쓰고, 열의 최소 너비는 `minmax()`의 첫째 값으로 지정합니다.",
      "`.page`에는 `grid-template-columns: 180px 1fr;`과 `gap: 20px;`을 추가합니다. `.items`에는 `grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));`과 `gap: 12px;`을 추가합니다. 두 규칙에 모두 `display: grid;`가 있어야 합니다.",
    ],
    solution: css`
.page {
  display: grid;
  grid-template-columns: 180px 1fr;
  gap: 20px;
}

.items {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
}

.items div {
  background: lightsteelblue;
  padding: 16px;
}
`,
  },
]);
