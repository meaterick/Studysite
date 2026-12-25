import { css, defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "너비가 정해진 카드",
    prompt: md`
상품 카드 두 장이 위아래로 놓인 목록이 있습니다. HTML은 그대로 두고, 카드의 크기와 간격을 정하는 CSS를 완성합니다.

카드(\`.card\`)는 다음 조건을 만족해야 합니다.

1. 왼쪽 테두리 끝에서 오른쪽 테두리 끝까지의 너비가 정확히 \`280px\`입니다.
2. 안쪽 여백은 네 방향 모두 \`16px\`이고, 테두리는 \`1px solid silver\`(두께 1px인 은색 실선)입니다.
3. 부모 요소(\`.list\`)의 가로 가운데에 놓입니다.
4. 두 카드 사이의 간격은 \`24px\`입니다. 첫 카드의 위쪽과 마지막 카드의 아래쪽에는 여백이 없어도 됩니다.

카드 안의 제목(\`.card h2\`)은 다음 조건을 만족해야 합니다.

5. 위쪽 바깥 여백은 \`0\`, 아래쪽 바깥 여백은 \`8px\`입니다.

예를 들어 부모의 너비가 600px이면 카드의 왼쪽과 오른쪽에 각각 $(600 - 280) \div 2 = 160$px이 남아야 합니다.
`,
    starter: css`
/* TODO: 카드의 너비, 안쪽 여백, 테두리, 가로 위치를 정합니다. */
.card {

}

/* TODO: 두 카드 사이의 간격을 정합니다. 선택자부터 작성합니다. */


/* TODO: 제목의 위쪽과 아래쪽 바깥 여백을 정합니다. */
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

test("안쪽 여백은 16px, 테두리는 1px 실선이다", () => {
  equal(css(".card", "padding"), "16px");
  equal(css(".card", "border-top-width"), "1px");
  equal(css(".card", "border-top-style"), "solid");
});

test("위치: 부모의 가운데에 놓인다", async () => {
  await resize(600);
  const parent = box(".list"), card = cards()[0];
  near(card.left - parent.left, parent.right - card.right, 1, "카드의 왼쪽과 오른쪽에 남은 너비가 같아야 합니다.");
  ok(card.left - parent.left > 50, "카드가 부모의 왼쪽 끝에 놓여 있습니다. 좌우 바깥 여백을 확인하십시오.");
});

test("간격: 두 카드 사이는 24px이다", () => {
  const [first, second] = cards();
  near(second.top - first.bottom, 24, 0.5, "위 카드의 아래쪽 끝과 아래 카드의 위쪽 끝 사이의 간격을 확인하십시오.");
});

test("제목: 위쪽 바깥 여백은 0, 아래쪽은 8px이다", () => {
  equal(css(".card h2", "margin-top"), "0px");
  equal(css(".card h2", "margin-bottom"), "8px");
});
`,
    hints: [
      "카드의 너비부터 정합니다. `width: 280px`만 지정하면 안쪽 여백과 테두리 $2 \\times (16 + 1) = 34$px이 더해져 314px이 됩니다. `width`가 테두리까지의 너비를 정하도록 `box-sizing`을 바꿉니다. 그다음 안쪽 여백, 테두리, 가로 위치, 카드 사이의 간격, 제목의 순서로 작성합니다.",
      "가로 가운데에 놓으려면 `margin: 0 auto`를 사용합니다. 이 선언은 위아래 바깥 여백을 0으로 정합니다. 같은 규칙 안에서 `margin-top`이나 `margin-bottom`을 먼저 쓰고 `margin: 0 auto`를 나중에 쓰면, 앞에서 정한 값이 0으로 바뀝니다. 카드 사이의 간격은 `.card + .card`로 둘째 카드를 선택해 따로 정할 수 있습니다.",
      "`.card`에는 `box-sizing: border-box;`, `width: 280px;`, `padding: 16px;`을 지정합니다. 이어서 `border: 1px solid silver;`와 `margin: 0 auto;`를 추가합니다. 간격은 `.card + .card { margin-top: 24px; }`로 정합니다. 제목은 `.card h2 { margin-top: 0; margin-bottom: 8px; }`로 정합니다.",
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
가입 폼의 CSS를 고칩니다. 폼(form)은 사용자가 이메일이나 이름을 입력해 서버로 보내는 영역입니다. 휴대전화에서 이 폼을 열면 내용이 화면보다 넓어서 가로 스크롤이 생깁니다. 링크에 지정한 높이도 적용되지 않습니다.

다음 세 가지 문제를 고칩니다. 이미 작성된 \`padding\`, \`border\`, \`height\`의 값은 바꾸지 않습니다.

1. 입력 칸(\`.field input\`)이 폼보다 넓습니다. 입력 칸의 양쪽 끝을 폼의 내용 영역(안쪽 여백을 제외한 영역)에 맞춥니다.
2. 초대 주소(\`.invite\`)에 공백이 없어 줄이 바뀌지 않고 폼 밖으로 넘칩니다. 한 줄에 들어가지 않으면 문자 사이에서 줄을 바꾸게 합니다. \`overflow\`로 잘라 내거나 스크롤을 만들지 않습니다.
3. 약관 링크(\`.terms\`)에 지정한 높이가 적용되지 않습니다. 두 링크를 한 줄에 나란히 둔 채 높이 \`44px\`이 적용되게 합니다.

예를 들어 폼의 너비가 320px이면 입력 칸의 테두리까지의 너비는 $320 - 2 \times 16 = 288$px이어야 합니다.
`,
    starter: css`
.form {
  padding: 16px;
}

/* TODO: 입력 칸의 양쪽 끝을 폼의 내용 영역에 맞춥니다. */
.field input {
  width: 100%;
  padding: 12px;
  border: 2px solid slategray;
}

/* TODO: 공백이 없는 긴 주소도 줄이 바뀌게 합니다. */
.invite {
  background: whitesmoke;
}

/* TODO: 두 링크를 한 줄에 둔 채 높이가 적용되게 합니다. */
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

test("입력 칸: 양쪽 끝이 폼의 내용 영역에 맞는다", async () => {
  await resize(320);
  for (const id of ["#email", "#name"]) {
    near(box(id).left, inner().left, 1, id + "의 왼쪽 끝을 확인하십시오.");
    near(box(id).right, inner().right, 1, id + "의 오른쪽 끝을 확인하십시오.");
  }
});

test("입력 칸: 안쪽 여백과 테두리의 값은 바뀌지 않았다", () => {
  equal(css("#email", "padding"), "12px");
  equal(css("#email", "border-top-width"), "2px");
});

test("초대 주소: 폼 안에서 줄이 바뀐다", async () => {
  await resize(320);
  const el = $(".invite");
  ok(el.scrollWidth <= el.clientWidth, "주소의 텍스트가 요소의 너비보다 " + (el.scrollWidth - el.clientWidth) + "px 넓습니다.");
  ok(css(".invite", "overflow-x") === "visible", "overflow로 잘라 내거나 스크롤을 만들지 말고, 줄이 바뀌게 하십시오.");
});

test("약관 링크: 높이 44px이 적용되고 한 줄에 나란히 놓인다", async () => {
  await resize(480);
  const [a, b] = $$(".terms").map((el) => box(el));
  near(a.height, 44, 0.5, "약관 링크의 높이를 확인하십시오.");
  near(a.top, b.top, 1, "두 링크가 같은 줄에 놓여야 합니다.");
});

test("화면의 너비가 320px일 때 가로 스크롤이 생기지 않는다", async () => {
  await resize(320);
  ok(document.documentElement.scrollWidth <= 320, "문서의 너비가 " + document.documentElement.scrollWidth + "px입니다.");
});
`,
    hints: [
      "세 문제는 원인이 다르므로 하나씩 고칩니다. 먼저 입력 칸의 `width: 100%`가 어디까지의 너비인지 확인하고, 그 기준을 정하는 속성을 추가합니다. 다음으로 주소에는 줄을 바꾸는 방법을 정하는 속성을 추가합니다. 마지막으로 링크에는 요소가 놓이는 방법을 정하는 속성을 추가합니다.",
      "링크를 `display: block`으로 바꾸면 높이는 적용되지만 두 링크가 서로 다른 줄에 놓입니다. 문장 안에 이어서 놓이면서 크기도 정할 수 있는 값을 사용합니다. 입력 칸은 `padding`을 줄이지 말고 `width`의 기준을 바꿔야 합니다.",
      "`.field input`에 `box-sizing: border-box;`를 추가합니다. `.invite`에는 `overflow-wrap: anywhere;`를, `.terms`에는 `display: inline-block;`을 추가합니다.",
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
