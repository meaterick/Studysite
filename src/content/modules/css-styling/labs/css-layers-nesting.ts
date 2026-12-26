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
    title: "!important 없이 라이브러리의 모양 바꾸기",
    prompt: md`
라이브러리 선택자의 명시도가 높아서 우리 규칙마다 \`!important\`를 붙여 둔 CSS입니다. 규칙을 세 레이어로 나누어 \`!important\`를 모두 없앱니다.

**주어진 CSS**

시작 코드에는 여백을 지우는 규칙, 라이브러리의 규칙, 우리 규칙이 주석으로 구분되어 있습니다.

**규칙**

1. 맨 앞에 레이어의 순서를 \`reset\`, \`lib\`, \`app\`으로 정하는 한 줄을 작성합니다.
2. 여백을 지우는 규칙은 \`reset\`에, 라이브러리의 규칙은 \`lib\`에, 우리 규칙은 \`app\`에 넣습니다. 레이어 밖에 남는 규칙이 없어야 합니다.
3. \`!important\`를 모두 지웁니다.
4. **선택자와 값은 바꾸지 않습니다.**

**결과의 예**

화면의 모양은 처음과 같아야 합니다. 버튼의 바탕은 우리 규칙의 \`royalblue\`이고, 우리 규칙에 없는 글자색은 라이브러리의 \`white\`입니다. 제목의 글자 크기는 \`24px\`, 바깥 여백은 라이브러리의 \`20px\`입니다.
`,
    starter: css`
/* TODO: 레이어의 순서를 정하고, 아래 규칙을 세 레이어에 나누어 넣습니다. */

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

test("규칙이 지정한 레이어에 들어 있다", () => {
  equal(layered("reset"), ["*"], "reset 레이어의 선택자입니다.");
  equal(layered("lib"), ["#app .lib-btn.lib-btn-primary", "#app .lib-title"], "lib 레이어의 선택자입니다.");
  equal(layered("app"), [".pay", ".heading"], "app 레이어의 선택자입니다.");
});

test("!important가 남아 있지 않다", () => {
  equal((source.match(/!\s*important/g) || []).length, 0, "CSS에 적힌 !important의 수");
});

test("버튼: 우리 바탕색과 여백, 라이브러리의 글자색", () => {
  sameColor(css("#pay", "background-color"), "royalblue", "버튼의 바탕입니다.");
  equal([css("#pay", "padding-top"), css("#pay", "padding-left")], ["12px", "20px"], "차례로 버튼의 위쪽 안쪽 여백과 왼쪽 안쪽 여백입니다.");
  sameColor(css("#pay", "color"), "white", "버튼의 글자색입니다. 우리 규칙에 없으므로 라이브러리의 값이 적용됩니다.");
});

test("제목: 우리 글자 크기, 라이브러리의 바깥 여백", () => {
  equal([css(".heading", "font-size"), css(".heading", "margin-top")], ["24px", "20px"], "차례로 글자 크기와 바깥 여백입니다.");
});

test("라이브러리 선택자의 명시도가 더 높아져도 우리 규칙이 적용된다", () => {
  const more = document.createElement("style");
  more.textContent = "@layer lib { #app #pay#pay.lib-btn { background: tomato; } }";
  document.head.append(more);
  sameColor(css("#pay", "background-color"), "royalblue", "lib 레이어에 명시도가 더 높은 선택자를 추가한 뒤의 바탕입니다.");
});
`,
    hints: [
      "먼저 맨 앞에 레이어의 순서를 정하는 한 줄을 작성합니다. 뒤에 있는 레이어일수록 우선 적용되므로 우리 규칙의 `app`이 마지막입니다. 다음으로 주석으로 구분된 세 묶음을 각각 `@layer 이름 { … }`의 중괄호 안으로 옮깁니다.",
      "레이어 밖에 남은 규칙은 모든 레이어의 규칙보다 우선 적용됩니다. `* { margin: 0; }`이 밖에 남으면 제목의 바깥 여백 `20px`이 `0`이 됩니다. `!important`를 남겨 두어도 안 됩니다. `!important`가 있는 선언끼리는 레이어의 순서가 반대가 되기 때문입니다.",
      "맨 앞에 `@layer reset, lib, app;`을 작성합니다. 여백을 지우는 규칙은 `@layer reset { * { margin: 0; } }`이 됩니다. 라이브러리의 두 규칙은 `@layer lib { … }`으로 감쌉니다. `.pay`와 `.heading`은 `@layer app { … }`으로 감싸고 `!important`를 지웁니다.",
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
    title: "카드의 규칙을 중첩으로 모으기",
    prompt: md`
카드의 모양을 정하는 규칙 여섯 개가 따로 작성되어 있습니다. 이 규칙들을 **\`.card { … }\` 하나의 안에 중첩해** 모읍니다.

**주어진 CSS**

시작 코드에는 \`.card\`, \`.card .title\`, \`.card .price\`, \`.card:hover\`, \`.card.sold\`의 규칙과 미디어 쿼리 하나가 있습니다.

**규칙**

1. 가장 바깥에는 \`.card\` 규칙 하나만 남깁니다. 미디어 쿼리도 \`.card\`의 안으로 옮깁니다.
2. 중첩은 한 단계까지만 합니다. 안쪽 규칙의 안에 다른 규칙을 넣지 않습니다. 미디어 쿼리는 단계로 세지 않습니다.
3. 값은 바꾸지 않습니다.

**결과의 예**

화면의 모양은 처음과 같아야 합니다. 마우스를 올린 카드만 테두리가 \`royalblue\`로 바뀌고, \`sold\` 클래스가 있는 카드만 \`opacity\`가 \`0.5\`입니다. 카드의 안쪽 여백은 화면의 너비가 \`600px\` 이상이면 \`24px\`, 그보다 좁으면 \`12px\`입니다.
`,
    starter: css`
/* TODO: 아래 규칙 여섯 개를 .card 하나의 안으로 모읍니다. */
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

test("카드 안의 텍스트: 제목과 가격의 색", () => {
  sameColor(css("#cup .title", "color"), "navy", "카드 안 제목의 색입니다.");
  equal(css("#cup .title", "font-weight"), "700");
  sameColor(css("#cup .price", "color"), "crimson", "카드 안 가격의 색입니다.");
  equal(css("#outside", "font-weight"), "400", "카드 밖의 제목은 굵지 않아야 합니다.");
});

test("품절된 카드만 반투명하다", () => {
  equal([css("#cup", "opacity"), css("#glass", "opacity")], ["1", "0.5"], "차례로 보통 카드와 품절된 카드의 opacity입니다.");
});

test("마우스를 올린 카드의 테두리만 바뀐다", async () => {
  await pretend(":hover", "#cup");
  sameColor(css("#cup", "border-top-color"), "royalblue", "마우스를 올린 카드의 테두리입니다.");
  sameColor(css("#glass", "border-top-color"), "lightgray", "다른 카드의 테두리입니다.");
});

test("화면의 너비가 600px 이상이면 여백이 넓어진다", async () => {
  await resize(599);
  equal(css("#cup", "padding-top"), "12px", "화면의 너비가 599px일 때 카드의 안쪽 여백입니다.");
  await resize(600);
  equal(css("#cup", "padding-top"), "24px", "화면의 너비가 600px일 때 카드의 안쪽 여백입니다.");
});
`,
    hints: [
      "첫째 규칙 `.card { … }`의 닫는 중괄호를 맨 아래로 옮기고, 나머지 규칙을 차례로 그 안에 넣습니다. 옮긴 규칙의 선택자에서는 앞에 있는 `.card`를 지우거나 `&`로 바꿉니다.",
      "원래 선택자에서 `.card`의 바로 뒤에 공백이 있었는지 확인합니다. 공백이 있던 `.card .title`과 `.card .price`는 `.card`를 지웁니다. 공백이 없던 `.card:hover`와 `.card.sold`는 `.card`를 `&`로 바꿉니다. `&`를 빠뜨리면 카드가 아니라 카드 안의 요소를 선택합니다.",
      "`.card` 안에 `.title { … }`, `.price { … }`, `&:hover { … }`, `&.sold { … }`를 차례로 작성합니다. 마지막에 `@media (min-width: 600px) { padding: 24px; }`를 작성합니다. 중괄호 안의 선언은 원래 규칙과 같습니다.",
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
