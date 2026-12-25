import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

/** 화면에 적용된 CSS 규칙을 모으는 채점 코드 */
const RULES = js`
const topRules = () => Array.from(document.styleSheets).flatMap((sheet) => Array.from(sheet.cssRules));
`;

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "!important 없이 라이브러리 이기기",
    prompt: md`
라이브러리의 선택자가 길어서 우리 규칙마다 \`!important\`를 붙여 두었습니다. 레이어로 정리해 \`!important\`를 모두 없앱니다.

- 맨 앞에서 레이어의 순서를 \`reset\`, \`lib\`, \`app\`으로 정합니다.
- 여백을 지우는 규칙은 \`reset\`, 라이브러리의 규칙은 \`lib\`, 우리 규칙은 \`app\`에 넣습니다.
- **선택자와 값은 바꾸지 않습니다.** 화면의 모양도 지금과 같아야 합니다.
`,
    starter: css`
/* TODO: 레이어의 순서를 정하고 규칙을 나누어 넣습니다. */

/* 여백 지우기 */
* { margin: 0; }

/* 라이브러리 */
#app .lib-btn.lib-btn-primary { background: teal; color: white; padding: 4px 8px; border-radius: 0; }
#app .lib-title { font-size: 14px; margin: 20px; }

/* 우리 규칙 */
.pay { background: royalblue !important; padding: 12px 20px !important; }
.heading { font-size: 24px !important; }
`,
    page: {
      html: html`
<main id="app">
  <h1 class="lib-title heading">결제</h1>
  <button id="pay" class="lib-btn lib-btn-primary pay">18,000원 결제하기</button>
</main>
`,
    },
    tests: js`
${COLORS}
${RULES}
const layered = (name) => topRules().filter((r) => r instanceof CSSLayerBlockRule && r.name === name).flatMap((r) => Array.from(r.cssRules)).map((r) => r.selectorText);

test("레이어의 순서: reset, lib, app", () => {
  const order = topRules().find((r) => r instanceof CSSLayerStatementRule);
  ok(order, "맨 앞에 @layer 이름, 이름, 이름;으로 순서를 정하는 줄이 없습니다.");
  equal(Array.from(order.nameList), ["reset", "lib", "app"]);
});

test("규칙이 제 레이어에 들어 있다", () => {
  equal(layered("reset"), ["*"], "reset 레이어의 선택자입니다.");
  equal(layered("lib"), ["#app .lib-btn.lib-btn-primary", "#app .lib-title"], "lib 레이어의 선택자입니다.");
  equal(layered("app"), [".pay", ".heading"], "app 레이어의 선택자입니다.");
});

test("!important가 남아 있지 않다", () => {
  equal((source.match(/!\s*important/g) || []).length, 0, "CSS에 적힌 !important의 수");
});

test("버튼: 우리 색과 여백, 라이브러리의 모서리", () => {
  sameColor(css("#pay", "background-color"), "royalblue", "버튼의 바탕입니다.");
  equal([css("#pay", "padding-top"), css("#pay", "padding-left")], ["12px", "20px"], "버튼의 위쪽과 왼쪽 여백입니다.");
  sameColor(css("#pay", "color"), "white", "우리 규칙에 없는 글자색은 라이브러리의 값을 씁니다.");
});

test("제목: 우리 글자 크기, 라이브러리의 바깥 여백", () => {
  equal([css(".heading", "font-size"), css(".heading", "margin-top")], ["24px", "20px"], "차례로 글자 크기와 바깥 여백입니다.");
});

test("라이브러리의 선택자가 더 길어져도 우리 규칙이 이긴다", () => {
  const more = document.createElement("style");
  more.textContent = "@layer lib { #app #pay#pay.lib-btn { background: tomato; } }";
  document.head.append(more);
  sameColor(css("#pay", "background-color"), "royalblue", "lib 레이어에 더 긴 선택자를 더한 뒤의 바탕입니다.");
});
`,
    hints: [
      "맨 앞에 순서를 정하는 한 줄을 적고, 세 묶음을 각각 `@layer 이름 { … }`으로 감쌉니다.",
      "하나라도 레이어 밖에 남으면 그 규칙이 모든 레이어를 이깁니다. `* { margin: 0; }`이 밖에 남으면 제목의 바깥 여백이 사라집니다.",
      "`@layer reset, lib, app;`을 적고 `@layer reset { * { margin: 0; } }`, `@layer lib { … }`, `@layer app { .pay { … } .heading { … } }`로 감싼 뒤 `!important`를 지웁니다.",
    ],
    solution: css`
@layer reset, lib, app;

@layer reset {
  * { margin: 0; }
}

@layer lib {
  #app .lib-btn.lib-btn-primary { background: teal; color: white; padding: 4px 8px; border-radius: 0; }
  #app .lib-title { font-size: 14px; margin: 20px; }
}

@layer app {
  .pay { background: royalblue; padding: 12px 20px; }
  .heading { font-size: 24px; }
}
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "카드의 규칙을 한곳에 모으기",
    prompt: md`
\`.card\`로 시작하는 규칙이 여섯 개로 흩어져 있습니다. **\`.card { … }\` 하나 안에 중첩해** 모읍니다. 화면의 모양은 지금과 같아야 합니다.

- 바깥에는 \`.card\` 규칙 하나만 남깁니다. 미디어 쿼리도 안으로 옮깁니다.
- 중첩은 한 단계까지만 합니다. 안쪽 규칙 안에 또 규칙을 넣지 않습니다. 미디어 쿼리는 세지 않습니다.
`,
    starter: css`
/* TODO: 아래 규칙을 .card 하나로 모읍니다. */
.card { padding: 12px; border: 1px solid lightgray; }
.card .title { font-weight: 700; color: navy; }
.card .price { color: crimson; }
.card:hover { border-color: royalblue; }
.card.sold { opacity: 0.5; }

@media (min-width: 600px) {
  .card { padding: 24px; }
}
`,
    page: {
      html: html`
<div class="card" id="cup"><p class="title">머그컵</p><p class="price">18,000원</p></div>
<div class="card sold" id="glass"><p class="title">유리컵</p><p class="price">7,100원</p></div>
<p class="title" id="outside">카드 밖의 제목</p>
`,
    },
    tests: js`
${COLORS}
${RULES}

test("바깥에는 .card 규칙 하나만 있다", () => {
  const outside = topRules().filter((r) => (r.selectorText || r.cssText).includes(".card"));
  equal(outside.length, 1, "가장 바깥에 있는 .card 규칙의 수입니다. 미디어 쿼리도 안으로 옮깁니다.");
  equal(outside[0].selectorText, ".card");
  ok(outside[0].cssRules.length >= 5, "안에 중첩한 규칙이 " + outside[0].cssRules.length + "개입니다. 다섯 개를 옮겨야 합니다.");
});

test("중첩은 한 단계까지만 한다", () => {
  const card = topRules().find((r) => r.selectorText === ".card");
  ok(card, "바깥에 .card 규칙이 없습니다.");
  ok(Array.from(card.cssRules).every((r) => !r.selectorText || r.cssRules.length === 0), "안쪽 규칙 안에 또 규칙이 있습니다.");
});

test("카드 안의 글: 제목과 가격의 색", () => {
  sameColor(css("#cup .title", "color"), "navy", "카드 안 제목의 색입니다.");
  equal(css("#cup .title", "font-weight"), "700");
  sameColor(css("#cup .price", "color"), "crimson", "카드 안 가격의 색입니다.");
  equal(css("#outside", "font-weight"), "400", "카드 밖의 제목은 굵지 않아야 합니다.");
});

test("다 팔린 카드만 흐리다", () => {
  equal([css("#cup", "opacity"), css("#glass", "opacity")], ["1", "0.5"], "차례로 보통 카드와 다 팔린 카드의 opacity입니다.");
});

test("마우스를 올린 카드의 테두리만 바뀐다", async () => {
  await pretend(":hover", "#cup");
  sameColor(css("#cup", "border-top-color"), "royalblue", "마우스를 올린 카드의 테두리입니다.");
  sameColor(css("#glass", "border-top-color"), "lightgray", "다른 카드의 테두리입니다.");
});

test("폭 600px부터 여백이 넓어진다", async () => {
  await resize(599);
  equal(css("#cup", "padding-top"), "12px", "폭 599px 화면에서 카드의 여백");
  await resize(600);
  equal(css("#cup", "padding-top"), "24px", "폭 600px 화면에서 카드의 여백");
});
`,
    hints: [
      "`.card {` 하나를 열어 두고 나머지 규칙을 차례로 옮깁니다. 옮길 때 앞에 붙은 `.card`를 지우거나 `&`로 바꿉니다.",
      "원래 선택자에서 `.card`와 뒤 글자 사이에 빈칸이 있었는지 봅니다. 빈칸이 없던 `:hover`와 `.sold`는 `&`를 붙여야 합니다.",
      "`.title { … }`, `.price { … }`, `&:hover { … }`, `&.sold { … }`, `@media (min-width: 600px) { padding: 24px; }`를 `.card` 안에 적습니다.",
    ],
    solution: css`
.card {
  padding: 12px;
  border: 1px solid lightgray;

  .title { font-weight: 700; color: navy; }
  .price { color: crimson; }
  &:hover { border-color: royalblue; }
  &.sold { opacity: 0.5; }

  @media (min-width: 600px) {
    padding: 24px;
  }
}
`,
  },
]);
