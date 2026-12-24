import { css, defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "Flexbox로 메뉴 막대 만들기",
    prompt: md`
상점의 메뉴 막대를 한 줄로 만듭니다. 화면 폭은 700px 안팎이라고 가정합니다.

- 상점 이름, 메뉴, 로그인 버튼이 한 줄에 놓이고 **세로로 가운데**가 맞습니다.
- 상점 이름과 메뉴의 간격은 \`24px\`입니다.
- 메뉴 항목(\`.menu\`의 \`li\`)도 한 줄에 놓이고 간격은 \`16px\`입니다. 목록의 점은 보이지 않습니다.
- 로그인 버튼은 막대의 **오른쪽 끝**(안쪽 여백 \`16px\` 안)에 붙습니다.
`,
    starter: css`
.bar {
  padding: 16px;
  background: whitesmoke;
  /* TODO: 자식을 한 줄로 놓고 세로로 맞춥니다. */
}

.menu {
  margin: 0;
  padding: 0;
  /* TODO: 항목을 한 줄로 놓고 점을 없앱니다. */
}

.login {
  height: 48px;
  /* TODO: 오른쪽 끝으로 보냅니다. */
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
// 요소가 막대의 높이만큼 늘어나도 글의 위치로 확인한다.
const middle = (selector) => { const range = document.createRange(); range.selectNodeContents($(selector)); const b = range.getBoundingClientRect(); return (b.top + b.bottom) / 2; };

test("한 줄에 놓이고 세로로 가운데가 맞는다", async () => {
  await resize(700);
  const bar = box(".bar");
  for (const target of [".name", ".menu", ".login"]) near(middle(target), (bar.top + bar.bottom) / 2, 1.5, target + "의 세로 위치를 확인하십시오.");
  ok(box(".menu").left >= box(".name").right, "메뉴가 상점 이름의 오른쪽에 놓여야 합니다.");
});

test("상점 이름과 메뉴의 간격은 24px", async () => {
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

test("로그인 버튼: 폭이 바뀌어도 오른쪽 끝에 있다", async () => {
  for (const width of [700, 900]) {
    await resize(width);
    near(box(".bar").right - box(".login").right, 16, 1, "화면 폭이 " + width + "px일 때 오른쪽에 남은 거리를 확인하십시오.");
  }
  ok(box(".login").width < 150, "버튼이 늘어났습니다. 버튼의 너비는 그대로 두고 위치만 옮깁니다.");
});
`,
    hints: [
      "배치할 부모가 두 개입니다. `.bar`는 세 덩어리를, `.menu`는 항목 세 개를 한 줄로 놓습니다. 둘 다 `display: flex`가 필요합니다.",
      "`align-items`의 기본값은 `stretch`라서 상점 이름의 글자가 위에 붙어 보입니다. 가운데로 맞추는 값을 따로 적어야 합니다.",
      "`.bar { display: flex; align-items: center; gap: 24px; }`, `.menu { display: flex; gap: 16px; list-style: none; }`, `.login { margin-left: auto; }`를 더합니다.",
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
    title: "Grid로 옆 단과 상품 목록 놓기",
    prompt: md`
페이지의 틀과 상품 목록을 Grid로 놓습니다.

- \`.page\`: 왼쪽 열은 \`180px\`, 오른쪽 열은 나머지 전부입니다. 두 열의 간격은 \`20px\`입니다.
- \`.items\`: 한 칸이 \`140px\`보다 좁아지지 않는 만큼 열을 만들고, 남는 너비는 똑같이 나눕니다. 간격은 \`12px\`입니다.
- 화면 폭이 달라져도 미디어 쿼리 없이 상품의 열 수가 바뀌어야 합니다.
`,
    starter: css`
/* TODO: 두 열로 나눕니다. */
.page {

}

/* TODO: 폭에 맞는 수만큼 열을 만듭니다. */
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
  near(box("main").right, 800, 1, "본문의 오른쪽 끝을 확인하십시오.");
});

test("items: 본문이 600px이면 네 열이다", async () => {
  await resize(800);
  equal(columns().length, 4, "(600 + 12) / (140 + 12) = 4.02…이므로 네 열이어야 합니다.");
});

test("items: 칸의 너비가 모두 같고 간격은 12px이다", async () => {
  await resize(800);
  const row = columns();
  for (const cell of row) near(cell.width, 141, 0.6, "한 칸은 (600 - 3 × 12) / 4 = 141px이어야 합니다.");
  near(row[1].left - row[0].right, 12, 0.6);
});

test("items: 폭이 바뀌면 열의 수도 바뀐다", async () => {
  await resize(640);
  equal(columns().length, 2, "본문이 440px이면 (440 + 12) / 152 = 2.97…이므로 두 열이어야 합니다.");
  await resize(1100);
  equal(columns().length, 6, "본문이 900px이면 여섯 상품이 한 줄에 들어갑니다.");
});
`,
    hints: [
      "틀은 열의 너비를 정확히 알고 있고, 목록은 열의 수를 모릅니다. `grid-template-columns`에 적는 방법이 서로 다릅니다.",
      "`repeat(4, 1fr)`은 폭이 바뀌어도 늘 네 열입니다. 숫자 대신 `auto-fill`을 쓰고 칸의 최소 너비를 `minmax()`로 적습니다.",
      "`.page`에는 `grid-template-columns: 180px 1fr;`, `.items`에는 `grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));`을 씁니다. 둘 다 `display: grid`와 `gap`이 필요합니다.",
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
