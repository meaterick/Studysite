import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "버튼의 네 가지 상태",
    prompt: md`
버튼의 상태를 모양으로 드러냅니다.

- 마우스를 올리면(\`:hover\`) 바탕이 \`#1e40af\`가 됩니다.
- 누르는 동안(\`:active\`) 바탕이 \`#172554\`가 됩니다. 마우스를 올린 채로 누를 때도 이 색이 보여야 합니다.
- 키보드로 초점을 옮기면(\`:focus-visible\`) \`3px\` 두께의 \`orange\` 테두리(\`outline\`)가 버튼에서 \`2px\` 떨어져 보입니다.
- 누를 수 없는 버튼(\`:disabled\`)은 바탕이 \`lightgray\`이고, 마우스를 올려도 그대로입니다.
`,
    starter: css`
.button { padding: 10px 16px; border: 0; background: #1d4ed8; color: white; }

/* TODO: 상태마다 모양을 정합니다. 아래 줄은 지웁니다. */
.button:focus { outline: none; }
`,
    page: {
      html: html`
<button class="button" id="on">주문하기</button>
<button class="button" id="off" disabled>품절</button>
`,
    },
    tests: js`
${COLORS}
const background = (id) => css(id, "background-color");

test("평소: 바탕은 그대로다", () => {
  sameColor(background("#on"), "#1d4ed8", "아무 상태도 아닐 때의 바탕입니다.");
});

test("마우스를 올리면 진해진다", async () => {
  await pretend(":hover", "#on");
  sameColor(background("#on"), "#1e40af", "마우스를 올렸을 때의 바탕입니다.");
});

test("올린 채로 누르면 더 진해진다", async () => {
  await pretend(":hover", "#on");
  await pretend(":active", "#on");
  sameColor(background("#on"), "#172554", "마우스를 올린 채로 누르는 동안의 바탕입니다. 뒤에 적은 규칙이 이깁니다.");
});

test("키보드 초점: 떨어진 주황색 테두리가 보인다", async () => {
  await pretend(":focus-visible", "#on");
  equal([css("#on", "outline-style"), css("#on", "outline-width"), css("#on", "outline-offset")], ["solid", "3px", "2px"], "초점을 옮겼을 때의 outline입니다. 차례로 종류, 두께, 떨어진 거리입니다.");
  sameColor(css("#on", "outline-color"), "orange", "초점 테두리의 색입니다.");
});

test("평소에는 초점 테두리가 보이지 않는다", () => {
  equal(css("#on", "outline-style"), "none", "초점이 없을 때의 outline 종류입니다.");
});

test("누를 수 없는 버튼: 회색이고 마우스를 올려도 그대로다", async () => {
  sameColor(background("#off"), "lightgray", "누를 수 없는 버튼의 바탕입니다.");
  await pretend(":hover", "#off");
  sameColor(background("#off"), "lightgray", "누를 수 없는 버튼에 마우스를 올렸을 때의 바탕입니다.");
});
`,
    hints: [
      "네 상태를 각각 규칙으로 적습니다. 두 상태가 함께 맞을 때 어느 규칙이 이겨야 하는지 생각해 순서를 정합니다.",
      "`:hover`와 `:active`, `:disabled`는 우선순위가 같습니다. 뒤에 적은 것이 이기므로 `:hover`, `:active`, `:disabled`의 순서로 적거나 `:not(:disabled)`를 붙입니다.",
      "`.button:hover { background: #1e40af; }`, `.button:active { background: #172554; }`, `.button:disabled { background: lightgray; }`, `.button:focus-visible { outline: 3px solid orange; outline-offset: 2px; }`의 순서로 적습니다.",
    ],
    solution: css`
.button { padding: 10px 16px; border: 0; background: #1d4ed8; color: white; }

.button:not(:disabled):hover { background: #1e40af; }
.button:not(:disabled):active { background: #172554; }
.button:focus-visible { outline: 3px solid orange; outline-offset: 2px; }
.button:disabled { background: lightgray; color: dimgray; cursor: not-allowed; }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "고른 항목과 줄무늬 목록",
    prompt: md`
HTML은 바꾸지 않고 선택자만으로 꾸밉니다.

- **배송 방법**: 라디오 단추를 고르면 그 이름표(\`.option\`)의 테두리가 \`royalblue\`가 됩니다.
- **진행 단계**: 목록의 번호를 지우고 \`1단계\`, \`2단계\`처럼 \`::before\`에 셈한 글을 넣습니다.
- **주문 목록**: 제목(\`h2\`) 아래의 주문(\`.order\`)만 세어 **짝수 번째** 주문의 바탕을 \`whitesmoke\`로 칠합니다. 주문 사이에는 \`1px\` 선을 긋되 마지막 주문의 아래에는 긋지 않습니다.
`,
    starter: css`
.option { display: block; border: 2px solid lightgray; padding: 8px; margin-bottom: 8px; }
.order { padding: 8px; }

/* TODO: 고른 항목의 테두리를 바꿉니다. */

/* TODO: 단계를 셉니다. */

/* TODO: 짝수 번째 주문의 바탕과 사이의 선을 정합니다. */
.order:nth-child(even) { background: whitesmoke; }
.order { border-bottom: 1px solid lightgray; }
`,
    page: {
      html: html`
<label class="option" id="fast"><input type="radio" name="way" value="fast"> 빠른 배송</label>
<label class="option" id="slow"><input type="radio" name="way" value="slow"> 보통 배송</label>

<ol class="steps">
  <li>주문</li>
  <li>포장</li>
  <li>배송</li>
</ol>

<section>
  <h2>주문 목록</h2>
  <div class="order">머그컵</div>
  <div class="order">유리컵</div>
  <div class="order">접시</div>
  <div class="order">찻잔</div>
</section>
`,
    },
    tests: js`
${COLORS}
const border = (id) => css(id, "border-top-color");

test("배송 방법: 고른 이름표만 파란 테두리다", async () => {
  await click("#fast input");
  sameColor(border("#fast"), "royalblue", "빠른 배송을 골랐을 때 그 이름표의 테두리입니다.");
  sameColor(border("#slow"), "lightgray", "고르지 않은 이름표의 테두리입니다.");
  await click("#slow input");
  sameColor(border("#fast"), "lightgray", "보통 배송으로 바꾼 뒤 빠른 배송의 테두리입니다.");
  sameColor(border("#slow"), "royalblue", "보통 배송으로 바꾼 뒤 그 이름표의 테두리입니다.");
});

test("진행 단계: 항목마다 1을 더해 센다", () => {
  const items = $$(".steps li");
  const name = getComputedStyle(items[0]).counterIncrement.split(" ")[0];
  ok(name && name !== "none", "li에 counter-increment가 없습니다.");
  equal(items.map((li) => getComputedStyle(li).counterIncrement), items.map(() => name + " 1"), "항목마다 더하는 수입니다.");
  ok(getComputedStyle($(".steps")).counterReset.startsWith(name + " 0"), "목록에서 " + name + "을(를) 0으로 두는 counter-reset이 필요합니다.");
});

test("진행 단계: 셈한 수를 글 앞에 보여 준다", () => {
  const content = getComputedStyle($(".steps li"), "::before").content;
  ok(/^counter\([\w-]+\) "단계\s*"$/.test(content), '::before의 content는 셈한 수와 "단계 "를 이어 적습니다. 지금 값: ' + content);
  equal(getComputedStyle($(".steps li")).listStyleType, "none", "목록에 원래 있던 번호는 지웁니다.");
});

test("주문 목록: 주문만 세어 짝수 번째에 바탕을 칠한다", () => {
  const filled = $$(".order").filter((el) => rgb(getComputedStyle(el).backgroundColor).join() === rgb("whitesmoke").join() && getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)");
  equal(filled.map(text), ["유리컵", "찻잔"], "바탕이 칠해진 주문입니다. 제목은 세지 않습니다.");
});

test("주문 목록: 사이에만 선이 있다", () => {
  const list = $$(".order"), styles = list.map((el) => getComputedStyle(el));
  const line = (i) => parseFloat(styles[i].borderBottomWidth) + (styles[i + 1] ? parseFloat(styles[i + 1].borderTopWidth) : 0);
  equal(list.map((_, i) => line(i)), [1, 1, 1, 0], "주문마다 아래에 보이는 선의 두께(px)입니다.");
  equal(parseFloat(styles[0].borderTopWidth), 0, "첫 주문 위의 선 두께");
});
`,
    hints: [
      "세 부분을 따로 풉니다. 첫째는 안쪽의 상태로 바깥을 고르고, 둘째는 세는 이름을 정하고, 셋째는 무엇을 세는지 정합니다.",
      "`:nth-child(even)`은 `h2`까지 셉니다. 주문만 세려면 괄호 안에 `of`를 씁니다. 마지막 주문의 선은 `:not(:last-child)`로 뺍니다.",
      "`.option:has(:checked)`, `.steps { counter-reset: step; list-style: none; }`, `.steps li { counter-increment: step; }`, `.steps li::before { content: counter(step) \"단계 \"; }`, `.order:nth-child(even of .order)`를 씁니다.",
    ],
    solution: css`
.option { display: block; border: 2px solid lightgray; padding: 8px; margin-bottom: 8px; }
.order { padding: 8px; }

.option:has(:checked) { border-color: royalblue; }

.steps { counter-reset: step; list-style: none; }
.steps li { counter-increment: step; }
.steps li::before { content: counter(step) "단계 "; }

.order:nth-child(even of .order) { background: whitesmoke; }
.order:not(:last-child) { border-bottom: 1px solid lightgray; }
`,
  },
]);
