import { css, defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "폭이 정해진 카드",
    prompt: md`
상품 카드의 크기와 간격을 정합니다. 카드(\`.card\`)는 다음 조건을 만족해야 합니다.

- 테두리까지의 너비가 정확히 \`280px\`입니다.
- 안쪽 여백은 사방 \`16px\`, 테두리는 \`1px solid silver\`입니다.
- 카드는 부모의 가운데에 놓입니다.
- 카드 두 장 사이의 간격은 \`24px\`입니다. 첫 카드의 위와 마지막 카드의 아래에는 여백이 없어도 됩니다.

안의 제목(\`.card h2\`)은 위쪽 바깥 여백을 없애고, 아래쪽을 \`8px\`로 합니다.
`,
    starter: css`
/* TODO: 카드의 크기, 여백, 위치를 정합니다. */
.card {

}

/* TODO: 카드 사이의 간격을 정합니다. */


/* TODO: 제목의 위아래 여백을 정합니다. */
.card h2 {

}
`,
    page: {
      html: `<div class="list">
  <section class="card">
    <h2>빨간 머그컵</h2>
    <p>12,000원</p>
  </section>
  <section class="card">
    <h2>파란 접시</h2>
    <p>9,000원</p>
  </section>
</div>`,
    },
    tests: js`
const cards = () => $$(".card").map((el) => box(el));

test("너비: 테두리까지 280px이다", () => {
  equal(cards().map((b) => Math.round(b.width)), [280, 280], "두 카드의 테두리까지의 너비를 확인하십시오.");
});

test("안쪽 여백과 테두리", () => {
  equal(css(".card", "padding"), "16px");
  equal(css(".card", "border-top-width"), "1px");
  equal(css(".card", "border-top-style"), "solid");
});

test("위치: 부모의 가운데에 놓인다", async () => {
  await resize(600);
  const parent = box(".list"), card = cards()[0];
  near(card.left - parent.left, parent.right - card.right, 1, "카드의 왼쪽과 오른쪽에 남은 너비가 같아야 합니다.");
  ok(card.left - parent.left > 50, "카드가 왼쪽에 붙어 있습니다.");
});

test("간격: 두 카드 사이는 24px이다", () => {
  const [first, second] = cards();
  near(second.top - first.bottom, 24, 0.5, "카드 사이의 간격을 확인하십시오.");
});

test("제목: 위쪽 여백은 0, 아래쪽은 8px", () => {
  equal(css(".card h2", "margin-top"), "0px");
  equal(css(".card h2", "margin-bottom"), "8px");
});
`,
    hints: [
      "너비부터 정합니다. 기본값에서는 `width: 280px`에 안쪽 여백과 테두리 34px이 더해져 314px이 됩니다.",
      "`margin: 0 auto`를 쓴 뒤에 `margin-top`이나 `margin-bottom`을 따로 주면 가운데 정렬은 유지됩니다. 순서를 바꾸면 `0`이 덮어씁니다.",
      "`.card { box-sizing: border-box; width: 280px; padding: 16px; border: 1px solid silver; margin: 0 auto; }`에 `.card + .card { margin-top: 24px; }`를 더합니다.",
    ],
    solution: css`
.card {
  box-sizing: border-box;
  width: 280px;
  padding: 16px;
  border: 1px solid silver;
  margin: 0 auto;
}

.card + .card {
  margin-top: 24px;
}

.card h2 {
  margin-top: 0;
  margin-bottom: 8px;
}
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "화면을 넘치는 가입 폼 고치기",
    prompt: md`
휴대폰에서 가입 폼을 열면 화면이 옆으로 움직입니다. 세 가지 원인을 찾아 고칩니다. 이미 있는 여백과 테두리의 값은 바꾸지 않습니다.

1. 입력 칸(\`.field input\`)이 폼보다 넓습니다. 폼의 안쪽 너비에 꼭 맞게 합니다.
2. 초대 주소(\`.invite\`)에 빈칸이 없어 줄이 바뀌지 않습니다. 필요한 곳에서 줄을 바꾸게 합니다.
3. 약관 링크(\`.terms\`)에 준 높이가 적용되지 않습니다. 옆으로 이어지는 성질은 그대로 두고 높이 \`44px\`이 적용되게 합니다.
`,
    starter: css`
.form {
  padding: 16px;
}

/* TODO: 폼을 넘지 않게 합니다. */
.field input {
  width: 100%;
  padding: 12px;
  border: 2px solid slategray;
}

/* TODO: 긴 주소의 줄을 바꿉니다. */
.invite {
  background: whitesmoke;
}

/* TODO: 높이가 적용되게 합니다. */
.terms {
  height: 44px;
}
`,
    page: {
      html: `<form class="form">
  <p class="field"><label for="email">이메일</label><input id="email" type="email"></p>
  <p class="field"><label for="name">이름</label><input id="name" type="text"></p>
  <p class="invite">https://example.com/invite/8f2c1d7a9b3e4f5061728394a5b6c7d8e9f0a1b2c3d4e5f6</p>
  <p><a class="terms" href="#terms">약관 보기</a> <a class="terms" href="#privacy">개인정보 안내</a></p>
</form>`,
    },
    tests: js`
const inner = () => { const f = box(".form"); return { left: f.left + 16, right: f.right - 16 }; };

test("입력 칸: 폼의 안쪽 너비에 꼭 맞는다", async () => {
  await resize(320);
  for (const id of ["#email", "#name"]) {
    near(box(id).left, inner().left, 1, id + "의 왼쪽 끝을 확인하십시오.");
    near(box(id).right, inner().right, 1, id + "의 오른쪽 끝을 확인하십시오.");
  }
});

test("입력 칸: 안쪽 여백과 테두리는 그대로다", () => {
  equal(css("#email", "padding"), "12px");
  equal(css("#email", "border-top-width"), "2px");
});

test("초대 주소: 폼 안에서 줄이 바뀐다", async () => {
  await resize(320);
  const el = $(".invite");
  ok(el.scrollWidth <= el.clientWidth, "글자가 상자보다 " + (el.scrollWidth - el.clientWidth) + "px 넓습니다.");
  ok(css(".invite", "overflow-x") === "visible", "잘라 내거나 스크롤을 만들지 말고 줄을 바꾸게 합니다.");
});

test("약관 링크: 높이 44px이 적용되고 옆으로 이어진다", async () => {
  await resize(480);
  const [a, b] = $$(".terms").map((el) => box(el));
  near(a.height, 44, 0.5, "약관 링크의 높이를 확인하십시오.");
  near(a.top, b.top, 1, "두 링크가 같은 줄에 놓여야 합니다.");
});

test("화면이 옆으로 움직이지 않는다", async () => {
  await resize(320);
  ok(document.documentElement.scrollWidth <= 320, "문서의 너비가 " + document.documentElement.scrollWidth + "px입니다.");
});
`,
    hints: [
      "원인마다 고칠 속성이 다릅니다. 입력 칸은 크기를 재는 기준, 주소는 줄을 바꾸는 규칙, 링크는 상자가 놓이는 방법입니다.",
      "링크를 `block`으로 바꾸면 높이는 적용되지만 한 줄에 하나씩 놓입니다. 옆으로 이어지면서 크기를 정할 수 있는 값을 찾습니다.",
      "차례로 `box-sizing: border-box`, `overflow-wrap: anywhere`, `display: inline-block`을 더합니다.",
    ],
    solution: css`
.form {
  padding: 16px;
}

.field input {
  box-sizing: border-box;
  width: 100%;
  padding: 12px;
  border: 2px solid slategray;
}

.invite {
  background: whitesmoke;
  overflow-wrap: anywhere;
}

.terms {
  display: inline-block;
  height: 44px;
}
`,
  },
]);
