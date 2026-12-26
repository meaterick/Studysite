import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "수량 버튼과 합계",
    prompt: md`
버튼으로 수량을 바꾸면 합계도 함께 바뀌는 주문 화면을 완성합니다. 상품 한 개의 가격은 12,000원입니다.

**화면의 요소**

- \`#minus\`: 수량을 1 줄이는 버튼
- \`#plus\`: 수량을 1 늘리는 버튼
- \`#count\`: 수량을 표시하는 요소
- \`#total\`: 합계를 표시하는 요소

**규칙**

1. \`#plus\`를 누르면 수량이 1 늘고, \`#minus\`를 누르면 1 줄어듭니다. 수량은 **1 이상 10 이하**입니다.
2. \`#count\`에는 수량을, \`#total\`에는 \`24,000원\`처럼 쉼표를 넣은 합계를 표시합니다. \`(24000).toLocaleString("ko-KR")\`은 쉼표를 넣은 문자열 \`"24,000"\`을 반환합니다.
3. 수량이 1이면 \`#minus\`를, 10이면 \`#plus\`를 누를 수 없게 합니다. 버튼의 \`disabled\`에 \`true\`를 대입하면 누를 수 없고, \`false\`를 대입하면 다시 누를 수 있습니다.
4. 페이지를 처음 열었을 때도 수량 1에 맞는 화면을 표시합니다.

수량은 변수 \`count\`에만 저장하고, 화면을 고치는 코드는 모두 함수 \`render\`에 작성합니다.

**예**

| 누른 버튼 | \`#count\` | \`#total\` | 누를 수 없는 버튼 |
| --- | --- | --- | --- |
| 누르기 전 | \`1\` | \`12,000원\` | \`#minus\` |
| \`#plus\`를 두 번 | \`3\` | \`36,000원\` | 없음 |
| \`#plus\`를 아홉 번 | \`10\` | \`120,000원\` | \`#plus\` |
`,
    starter: js`
const PRICE = 12000;
let count = 1;

const minus = document.querySelector("#minus");
const plus = document.querySelector("#plus");

function render() {
  // TODO: count의 값에 맞게 수량, 합계, 두 버튼의 disabled를 바꿉니다.
}

// TODO: 두 버튼에 click 이벤트 리스너를 등록합니다. count를 바꾼
// 뒤 render를 호출합니다.

render();
`,
    page: {
      html: `<div class="row">
  <button id="minus" aria-label="하나 빼기">−</button>
  <output id="count">?</output>
  <button id="plus" aria-label="하나 더하기">+</button>
</div>
<p>합계 <strong id="total">?</strong></p>
`,
      css: `.row { display: flex; gap: 12px; align-items: center; font-size: 20px; }
.row button { width: 44px; height: 44px; font-size: 20px; }
#count { min-width: 2ch; text-align: center; }
`,
    },
    tests: js`
const clicks = async (id, times) => { for (let i = 0; i < times; i++) await click(id); };

test("처음 화면: 수량 1, 합계 12,000원", () => {
  equal(text("#count"), "1");
  equal(text("#total"), "12,000원");
});

test("더하기: 수량과 합계가 함께 바뀐다", async () => {
  await clicks("#plus", 2);
  equal(text("#count"), "3", "+를 두 번 누른 뒤입니다.");
  equal(text("#total"), "36,000원", "+를 두 번 누른 뒤입니다.");
});

test("빼기: 누른 만큼 줄어든다", async () => {
  await clicks("#plus", 4);
  await clicks("#minus", 2);
  equal(text("#count"), "3", "+를 네 번, −를 두 번 누른 뒤입니다.");
});

test("수량이 1이면 더 줄지 않는다", async () => {
  equal($("#minus").disabled, true, "처음 화면의 빼기 버튼입니다.");
  await click("#minus");
  equal(text("#count"), "1");
  await click("#plus");
  equal($("#minus").disabled, false, "수량이 2일 때의 빼기 버튼입니다.");
});

test("수량이 10이면 더 늘지 않는다", async () => {
  await clicks("#plus", 15);
  equal(text("#count"), "10");
  equal(text("#total"), "120,000원");
  equal($("#plus").disabled, true, "수량이 10일 때의 더하기 버튼입니다.");
  await click("#minus");
  equal($("#plus").disabled, false, "수량을 10에서 9로 줄인 뒤의 더하기 버튼입니다.");
});
`,
    hints: [
      "`render`를 먼저 완성합니다. `count`의 값에 따라 바꿀 것은 `#count`의 텍스트, `#total`의 텍스트, `minus.disabled`, `plus.disabled`의 네 가지입니다. 시작 코드의 `let count = 1;`에서 1을 3이나 10으로 바꾸어 실행하면 버튼에 이벤트 리스너를 등록하기 전에도 화면이 맞는지 확인할 수 있습니다. 확인한 뒤에는 1로 되돌립니다.",
      "수량이 1일 때 `minus.disabled = true`만 실행하면 수량이 2가 되어도 버튼을 누를 수 없습니다. `minus.disabled = count === 1;`처럼 비교 결과를 대입하면 1일 때는 `true`, 아닐 때는 `false`가 되어 두 경우가 모두 처리됩니다. `disabled`가 `true`인 버튼은 눌러도 `click` 이벤트가 발생하지 않습니다.",
      "`render`에서는 `#count`의 `textContent`에 `count`를 대입합니다. `#total`에는 `` `${(PRICE * count).toLocaleString(\"ko-KR\")}원` ``을 대입합니다. 이어서 `minus.disabled = count === 1;`과 `plus.disabled = count === 10;`을 작성합니다.\n\n더하기 버튼은 `plus.addEventListener(\"click\", () => { count++; render(); });`로 등록합니다. `count++`는 `count`를 1 늘립니다. 빼기 버튼에는 1 줄이는 `count--`를 사용합니다.",
    ],
    solution: js`
const PRICE = 12000;
let count = 1;

const minus = document.querySelector("#minus");
const plus = document.querySelector("#plus");

function render() {
  document.querySelector("#count").textContent = count;
  document.querySelector("#total").textContent = \`\${(PRICE * count).toLocaleString("ko-KR")}원\`;
  minus.disabled = count === 1;
  plus.disabled = count === 10;
}

minus.addEventListener("click", () => {
  count--;
  render();
});
plus.addEventListener("click", () => {
  count++;
  render();
});

render();
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "검색어가 들어 있는 이름만 표시하기",
    prompt: md`
검색어를 입력하는 동안, 검색어가 들어 있는 이름만 목록에 표시하는 화면을 완성합니다.

**화면의 요소**

- \`#q\`: 검색어를 입력하는 칸
- \`#names li\`: 이름이 하나씩 들어 있는 목록의 항목 다섯 개
- \`#result\`: 보이는 항목의 수를 표시하는 요소

**규칙**

1. \`#q\`의 값이 바뀔 때마다 검색어가 **들어 있는** 항목만 표시합니다. \`li.hidden\`에 \`true\`를 대입하면 항목이 숨겨지고, \`false\`를 대입하면 다시 표시됩니다.
2. 영문은 대문자와 소문자를 구분하지 않고, 검색어 앞뒤의 공백은 무시합니다.
3. 보이는 항목의 수를 \`#result\`에 \`2명\`처럼 표시합니다. 하나도 없으면 \`찾는 사람이 없습니다\`를 표시합니다.
4. \`#q\`에서 Esc 키(\`event.key\`의 값은 \`"Escape"\`)를 누르면 입력 칸을 비우고 모든 항목을 다시 표시합니다.
5. 페이지를 처음 열었을 때는 모든 항목이 보이고 \`#result\`는 \`5명\`입니다.

**예**

| 검색어 | 보이는 항목 | \`#result\` |
| --- | --- | --- |
| \`김\` | 김민지, 김서준 | \`2명\` |
| \`KIM\` | Kim Minho | \`1명\` |
| \`최\` | 없음 | \`찾는 사람이 없습니다\` |
`,
    starter: js`
const input = document.querySelector("#q");
const items = document.querySelectorAll("#names li");
const result = document.querySelector("#result");

function render() {
  const word = input.value;
  // TODO: 항목마다 word가 들어 있는지 확인해 표시하거나 숨기고,
  // 보이는 항목의 수를 표시합니다.
}

// TODO: 입력 칸에 input 이벤트와 keydown 이벤트의 리스너를 등록합니다.

render();
`,
    page: {
      html: `<label>이름 찾기 <input id="q" autocomplete="off"></label>
<p id="result"></p>
<ul id="names">
  <li>김민지</li>
  <li>이준호</li>
  <li>Kim Minho</li>
  <li>박서연</li>
  <li>김서준</li>
</ul>
`,
    },
    tests: js`
const shown = () => $$("#names li").filter(visible).map(text);

test("처음에는 모두 보이고 5명이다", () => {
  equal(shown().length, 5, "보이는 항목의 수입니다.");
  equal(text("#result"), "5명");
});

test("검색어가 들어 있는 항목만 보인다", async () => {
  await type("#q", "김");
  equal(shown(), ["김민지", "김서준"], "'김'을 입력한 뒤 보이는 항목입니다.");
  equal(text("#result"), "2명");
});

test("영문은 대소문자를 구분하지 않는다", async () => {
  await type("#q", "KIM");
  equal(shown(), ["Kim Minho"], "'KIM'을 입력한 뒤 보이는 항목입니다.");
  equal(text("#result"), "1명", "'KIM'을 입력한 뒤입니다.");
});

test("검색어 앞뒤의 공백은 무시한다", async () => {
  await type("#q", " 서연 ");
  equal(shown(), ["박서연"], "' 서연 '을 입력한 뒤 보이는 항목입니다.");
});

test("검색어를 지우면 숨긴 항목이 다시 보인다", async () => {
  await type("#q", "박");
  await type("#q", "");
  equal(shown().length, 5, "'박'을 입력했다가 지운 뒤 보이는 항목의 수입니다.");
});

test("맞는 항목이 없으면 안내 문장을 표시한다", async () => {
  await type("#q", "최");
  equal(shown(), []);
  equal(text("#result"), "찾는 사람이 없습니다");
});

test("Escape 키: 입력 칸을 비우고 모두 보인다", async () => {
  await type("#q", "김");
  await press("#q", "Escape");
  equal($("#q").value, "", "입력 칸의 값입니다.");
  equal(shown().length, 5, "Escape를 누른 뒤 보이는 항목의 수입니다.");
  equal(text("#result"), "5명");
});

test("다른 키를 누르면 입력 칸이 비워지지 않는다", async () => {
  await type("#q", "김");
  await press("#q", "a");
  equal($("#q").value, "김", "a 키를 누른 뒤 입력 칸의 값입니다.");
});
`,
    hints: [
      "`render`를 먼저 완성합니다. 순서는 검색어의 공백과 대소문자 처리, 항목마다 검색어가 들어 있는지 확인, 숨기거나 표시, 보이는 항목의 수 표시입니다. 마지막 줄의 `render();` 바로 앞에 `input.value = \"김\";`을 잠시 추가하면 직접 입력하지 않고도 결과를 확인할 수 있습니다.",
      "숨기는 코드만 작성하면 검색어를 바꾸어도 항목이 다시 보이지 않습니다. `li.hidden = 조건;`처럼 항목마다 `true`와 `false` 가운데 하나를 항상 대입합니다.\n\n`trim()`은 문자열 앞뒤의 공백을 없애고, `toLowerCase()`는 영문을 소문자로 바꿉니다. 검색어와 이름을 모두 소문자로 바꾼 뒤 비교합니다. `\"김민지\".includes(\"김\")`은 `\"김\"`이 들어 있으므로 `true`를 반환합니다. 빈 문자열은 모든 문자열에 들어 있는 것으로 판정하므로, 검색어가 비어 있으면 모든 항목이 표시됩니다.",
      "검색어는 `const word = input.value.trim().toLowerCase();`로 만듭니다. 항목은 `for (const li of items)`로 반복하면서 `li.hidden = !li.textContent.toLowerCase().includes(word);`를 실행합니다. 숨기지 않은 항목의 수는 변수로 셉니다.\n\n`input` 이벤트에는 `render`를 등록합니다. `keydown` 이벤트에서는 `if (event.key === \"Escape\") { input.value = \"\"; render(); }`를 실행합니다. 스크립트에서 값을 바꾸면 `input` 이벤트가 발생하지 않으므로 `render`를 직접 호출해야 합니다.",
    ],
    solution: js`
const input = document.querySelector("#q");
const items = document.querySelectorAll("#names li");
const result = document.querySelector("#result");

function render() {
  const word = input.value.trim().toLowerCase();
  let count = 0;
  for (const li of items) {
    li.hidden = !li.textContent.toLowerCase().includes(word);
    if (!li.hidden) count++;
  }
  result.textContent = count > 0 ? \`\${count}명\` : "찾는 사람이 없습니다";
}

input.addEventListener("input", render);
input.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  input.value = "";
  render();
});

render();
`,
  },
]);
