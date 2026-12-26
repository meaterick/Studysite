import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "버튼의 네 가지 상태",
    prompt: md`
버튼 두 개의 모양을 상태별로 지정하는 CSS를 작성합니다. HTML은 이미 작성되어 있습니다. 두 버튼의 클래스는 모두 \`button\`이고, "품절" 버튼은 \`disabled\` 속성이 있어 누를 수 없습니다.

**규칙**

1. 마우스를 올리면(\`:hover\`) 배경색이 \`#1e40af\`가 됩니다.
2. 누르는 동안(\`:active\`) 배경색이 \`#172554\`가 됩니다. 마우스를 올린 채로 누를 때도 이 색이 보여야 합니다.
3. 키보드로 초점을 옮기면(\`:focus-visible\`) 버튼 바깥에 \`outline\`이 보입니다. 두께는 \`3px\`, 선의 종류는 \`solid\`, 색은 \`orange\`이고 버튼에서 \`2px\` 떨어져 있습니다.
4. 누를 수 없는 버튼(\`:disabled\`)은 배경색이 \`lightgray\`입니다. 마우스를 올려도 바뀌지 않습니다.
5. 시작 코드의 \`.button:focus { outline: none; }\`은 초점 표시를 없애는 규칙이므로 삭제합니다. \`:focus\`는 마우스와 키보드 가운데 무엇으로 초점을 옮겼는지와 관계없이, 초점이 있으면 맞는 조건입니다.

**결과의 예**

- 평소의 "주문하기": 배경색은 \`#1d4ed8\`이고 \`outline\`은 보이지 않습니다.
- 마우스를 올린 "주문하기": 배경색은 \`#1e40af\`입니다.
- 마우스를 올린 채로 누르는 "주문하기": 배경색은 \`#172554\`입니다.
- 마우스를 올린 "품절": 배경색은 \`lightgray\`입니다.
`,
    starter: css`
.button { padding: 10px 16px; border: 0; background: #1d4ed8; color: white; }

/* TODO: 상태마다 규칙을 작성합니다. 초점 표시를 없애는
   아래 규칙은 삭제합니다. */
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

test("평소: 배경색이 그대로다", () => {
  sameColor(background("#on"), "#1d4ed8", "마우스를 올리거나 누르지 않았을 때의 배경색입니다.");
});

test("마우스를 올림: 배경색이 #1e40af로 바뀐다", async () => {
  await pretend(":hover", "#on");
  sameColor(background("#on"), "#1e40af", "마우스를 올렸을 때의 배경색입니다.");
});

test("마우스를 올린 채로 누름: 배경색이 #172554로 바뀐다", async () => {
  await pretend(":hover", "#on");
  await pretend(":active", "#on");
  sameColor(background("#on"), "#172554", "마우스를 올린 채로 누르는 동안의 배경색입니다. 명시도가 같으면 뒤에 작성한 규칙이 우선 적용됩니다.");
});

test("키보드 초점: 버튼 바깥에 주황색 outline이 보인다", async () => {
  await pretend(":focus-visible", "#on");
  equal([css("#on", "outline-style"), css("#on", "outline-width"), css("#on", "outline-offset")], ["solid", "3px", "2px"], "키보드로 초점을 옮겼을 때의 outline입니다. 차례로 선의 종류, 두께, 버튼과의 거리입니다.");
  sameColor(css("#on", "outline-color"), "orange", "키보드로 초점을 옮겼을 때의 outline 색입니다.");
});

test("평소: outline이 보이지 않는다", () => {
  equal(css("#on", "outline-style"), "none", "초점이 없을 때 outline의 선 종류입니다.");
});

test("누를 수 없는 버튼: 배경색이 회색이고 마우스를 올려도 그대로다", async () => {
  sameColor(background("#off"), "lightgray", "누를 수 없는 버튼의 배경색입니다.");
  await pretend(":hover", "#off");
  sameColor(background("#off"), "lightgray", "누를 수 없는 버튼에 마우스를 올렸을 때의 배경색입니다.");
});
`,
    hints: [
      "먼저 시작 코드의 `.button:focus` 규칙을 삭제합니다. 그다음 `:hover`, `:active`, `:focus-visible`, `:disabled`의 규칙을 하나씩 작성합니다. 마지막으로 두 조건이 동시에 맞는 경우를 확인합니다. 마우스를 올린 채로 누를 때와 \"품절\" 버튼에 마우스를 올렸을 때 어느 규칙이 적용되어야 하는지에 따라 순서를 정합니다.",
      "`.button:hover`, `.button:active`, `.button:disabled`는 명시도가 같으므로 뒤에 작성한 규칙이 우선 적용됩니다. 그래서 `:hover`, `:active`, `:disabled`의 순서로 작성합니다. `:not(:disabled)`를 쓰려면 `:hover`와 `:active` 규칙에 모두 붙입니다. `:hover`에만 붙이면 `:hover` 규칙의 명시도가 높아져 누르는 동안의 배경색이 보이지 않습니다.",
      "마우스를 올린 상태는 `.button:hover { background: #1e40af; }`로 작성합니다. 그 뒤에 누르는 상태를 `.button:active { background: #172554; }`로 작성합니다. 그 뒤에 누를 수 없는 상태를 `.button:disabled { background: lightgray; }`로 작성합니다. 초점은 `.button:focus-visible { outline: 3px solid orange; outline-offset: 2px; }`로 작성합니다.",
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
    title: "선택한 배송 방법과 주문 목록 꾸미기",
    prompt: md`
배송 방법, 진행 단계, 주문 목록의 모양을 CSS로 지정합니다. HTML은 이미 작성되어 있으므로 클래스를 추가하지 않고 선택자만으로 요소를 선택합니다.

**규칙**

1. **배송 방법**: 라디오 버튼을 선택하면 그 버튼이 들어 있는 레이블(\`.option\`)의 테두리 색이 \`royalblue\`가 됩니다. 선택하지 않은 레이블의 테두리 색은 \`lightgray\`입니다.
2. **진행 단계**: 목록(\`.steps\`)의 기본 번호를 없애고, 카운터로 센 번호를 항목 앞에 표시합니다. 목록에서 카운터를 0으로 정하고 \`li\`마다 1을 더합니다. \`::before\`의 \`content\`에는 카운터의 값과 문자열 \`"단계 "\`를 이어서 작성합니다.
3. **주문의 배경색**: 제목(\`h2\`)은 세지 않고 주문(\`.order\`)만 세어 **짝수 번째** 주문의 배경색을 \`whitesmoke\`로 지정합니다.
4. **주문 사이의 선**: 주문과 주문 사이에 두께가 \`1px\`인 선을 표시합니다. 첫 주문의 위와 마지막 주문의 아래에는 선이 없습니다.

**결과의 예**

- "빠른 배송"을 선택하면 "빠른 배송" 레이블의 테두리만 \`royalblue\`입니다.
- 진행 단계는 "1단계 주문", "2단계 포장", "3단계 배송"으로 표시됩니다.
- 배경색이 \`whitesmoke\`인 주문은 "유리컵"과 "찻잔"입니다.
- 선은 "머그컵", "유리컵", "접시"의 아래에 하나씩 보입니다.
`,
    starter: css`
.option { display: block; border: 2px solid lightgray; padding: 8px; margin-bottom: 8px; }
.order { padding: 8px; }

/* TODO: 선택한 라디오 버튼이 들어 있는 .option의 테두리 색을 바꿉니다. */

/* TODO: 기본 번호를 없애고 카운터로 "1단계", "2단계"를 표시합니다. */

/* TODO: 아래 두 규칙은 제목까지 세고, 마지막 주문에도 선을 표시합니다.
   선택자를 고칩니다. */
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

test("배송 방법: 선택한 레이블의 테두리만 파란색이다", async () => {
  await click("#fast input");
  sameColor(border("#fast"), "royalblue", "빠른 배송을 선택했을 때 빠른 배송 레이블의 테두리 색입니다.");
  sameColor(border("#slow"), "lightgray", "선택하지 않은 레이블의 테두리 색입니다.");
  await click("#slow input");
  sameColor(border("#fast"), "lightgray", "보통 배송으로 바꾼 뒤 빠른 배송 레이블의 테두리 색입니다.");
  sameColor(border("#slow"), "royalblue", "보통 배송으로 바꾼 뒤 보통 배송 레이블의 테두리 색입니다.");
});

test("진행 단계: 항목마다 카운터에 1을 더한다", () => {
  const items = $$(".steps li");
  const name = getComputedStyle(items[0]).counterIncrement.split(" ")[0];
  ok(name && name !== "none", ".steps의 li에 counter-increment가 없습니다.");
  equal(items.map((li) => getComputedStyle(li).counterIncrement), items.map(() => name + " 1"), "항목마다 카운터에 더하는 수입니다.");
  ok(getComputedStyle($(".steps")).counterReset.startsWith(name + " 0"), "목록(.steps)에 카운터 " + name + "을(를) 0으로 정하는 counter-reset이 필요합니다.");
});

test("진행 단계: 카운터의 값을 항목 앞에 표시한다", () => {
  const content = getComputedStyle($(".steps li"), "::before").content;
  ok(/^counter\([\w-]+\) "단계\s*"$/.test(content), '::before의 content에는 counter()와 "단계 "를 이어서 작성합니다. 지금 값: ' + content);
  equal(getComputedStyle($(".steps li")).listStyleType, "none", "목록의 기본 번호는 list-style: none으로 없앱니다.");
});

test("주문 목록: 주문만 세어 짝수 번째의 배경색을 바꾼다", () => {
  const filled = $$(".order").filter((el) => rgb(getComputedStyle(el).backgroundColor).join() === rgb("whitesmoke").join() && getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)");
  equal(filled.map(text), ["유리컵", "찻잔"], "배경색이 whitesmoke인 주문입니다. 제목은 세지 않습니다.");
});

test("주문 목록: 주문 사이에만 선이 있다", () => {
  const list = $$(".order");
  const thick = (el, side) => (el ? parseFloat(css(el, "border-" + side + "-width")) : 0);
  const line = (i) => thick(list[i], "bottom") + thick(list[i + 1], "top");
  equal(list.map((_, i) => line(i)), [1, 1, 1, 0], "주문마다 아래에 보이는 선의 두께(px)입니다.");
  equal(thick(list[0], "top"), 0, "첫 주문의 위에 보이는 선의 두께(px)입니다.");
});
`,
    hints: [
      "네 규칙을 하나씩 작성하고 결과를 확인합니다. 배송 방법에는 안쪽 요소의 상태로 바깥 요소를 선택하는 의사 클래스를 씁니다. 진행 단계에서는 카운터의 이름을 먼저 정하고, 0으로 정할 요소와 1을 더할 요소를 나눕니다. 주문 목록에서는 `:nth-child()`가 어떤 요소까지 세는지 확인합니다.",
      "`.order:nth-child(even)`은 `h2`까지 세므로 머그컵과 접시가 선택됩니다. 주문만 세려면 `even` 뒤에 `of .order`를 추가합니다. 마지막 주문을 제외하려면 선을 지정하는 선택자에 `:not(:last-child)`를 붙입니다. `counter-reset`은 `li`가 아니라 `.steps`에 작성합니다. `li`에 작성하면 항목마다 0으로 돌아가 모두 \"1단계\"로 표시됩니다.",
      "배송 방법은 `.option:has(:checked) { border-color: royalblue; }`로 작성합니다.\n\n진행 단계의 목록은 `.steps { counter-reset: step; list-style: none; }`으로 작성합니다. 항목은 `.steps li { counter-increment: step; }`으로 작성합니다. 항목 앞의 번호는 `.steps li::before { content: counter(step) \"단계 \"; }`로 작성합니다.\n\n주문의 배경색은 선택자를 `.order:nth-child(even of .order)`로 바꿉니다. 주문 사이의 선은 선택자를 `.order:not(:last-child)`로 바꿉니다.",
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
