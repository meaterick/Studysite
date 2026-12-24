import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "수량 단추와 합계",
    prompt: md`
수량을 바꾸면 합계가 함께 바뀌는 화면을 완성합니다. 한 개의 가격은 12,000원입니다.

- \`#plus\`를 누르면 수량이 1 늘고, \`#minus\`를 누르면 1 줄어듭니다. 수량은 **1에서 10 사이**입니다.
- \`#count\`에는 수량을, \`#total\`에는 \`24,000원\`처럼 합계를 씁니다.
- 수량이 1이면 \`#minus\`를, 10이면 \`#plus\`를 누를 수 없게(\`disabled\`) 합니다.
- 처음 열었을 때도 수량 1에 맞는 화면이어야 합니다.

상태는 변수 \`count\` 하나에 두고, 화면을 고치는 코드는 모두 \`render\`에 적습니다.
`,
    starter: js`
const PRICE = 12000;
let count = 1;

const minus = document.querySelector("#minus");
const plus = document.querySelector("#plus");

function render() {
  // TODO: count에 맞게 수량, 합계, 두 버튼의 상태를 고칩니다.
}

// TODO: 두 버튼에 click을 등록합니다. count를 바꾸고 render를 부릅니다.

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

test("1에서는 더 줄지 않는다", async () => {
  equal($("#minus").disabled, true, "처음 화면의 빼기 버튼입니다.");
  await click("#minus");
  equal(text("#count"), "1");
  await click("#plus");
  equal($("#minus").disabled, false, "수량이 2일 때의 빼기 버튼입니다.");
});

test("10에서는 더 늘지 않는다", async () => {
  await clicks("#plus", 15);
  equal(text("#count"), "10");
  equal(text("#total"), "120,000원");
  equal($("#plus").disabled, true, "수량이 10일 때의 더하기 버튼입니다.");
  await click("#minus");
  equal($("#plus").disabled, false, "10에서 하나 뺀 뒤의 더하기 버튼입니다.");
});
`,
    hints: [
      "`render`를 먼저 완성합니다. `count`를 3이나 10으로 바꾸어 실행하면 화면이 맞는지 버튼 없이도 확인할 수 있습니다.",
      "버튼의 상태도 `render`에서 정합니다. `if`로 켜고 끄는 대신 `minus.disabled = 조건`으로 쓰면 다시 켜는 것을 잊지 않습니다. 끈 버튼은 눌러도 click이 일어나지 않습니다.",
      "`minus.disabled = count === 1;`과 `plus.disabled = count === 10;`을 `render`에 넣고, `plus.addEventListener(\"click\", () => { count++; render(); });`로 등록합니다.",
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
    title: "입력하는 동안 걸러지는 목록",
    prompt: md`
이름을 적는 동안 목록이 걸러지는 검색 칸을 만듭니다.

- \`#q\`에 글을 입력할 때마다, 글이 **들어 있는** 항목(\`#names li\`)만 보이게 합니다. 숨길 때는 \`li.hidden = true\`를 씁니다.
- 영문은 대문자와 소문자를 구분하지 않고, 앞뒤의 빈칸은 무시합니다.
- 보이는 항목의 수를 \`#result\`에 \`2명\`처럼 씁니다. 하나도 없으면 \`찾는 사람이 없습니다\`라고 씁니다.
- \`#q\`에서 \`Escape\` 키를 누르면 입력 칸을 비우고 모두 다시 보입니다.
- 처음 열었을 때는 모두 보이고 \`5명\`입니다.
`,
    starter: js`
const input = document.querySelector("#q");
const items = document.querySelectorAll("#names li");
const result = document.querySelector("#result");

function render() {
  const word = input.value;
  // TODO: 항목마다 word가 들어 있는지 확인해 숨기고, 보이는 수를 셉니다.
}

// TODO: input과 keydown을 등록합니다.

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

test("입력한 글이 들어 있는 항목만 보인다", async () => {
  await type("#q", "김");
  equal(shown(), ["김민지", "김서준"], "'김'을 입력한 뒤 보이는 항목입니다.");
  equal(text("#result"), "2명");
});

test("영문은 대소문자를 구분하지 않는다", async () => {
  await type("#q", "KIM");
  equal(shown(), ["Kim Minho"], "'KIM'을 입력한 뒤 보이는 항목입니다.");
  equal(text("#result"), "1명", "'KIM'을 입력한 뒤입니다.");
});

test("앞뒤의 빈칸은 무시한다", async () => {
  await type("#q", " 서연 ");
  equal(shown(), ["박서연"], "' 서연 '을 입력한 뒤 보이는 항목입니다.");
});

test("글을 바꾸면 숨긴 항목이 다시 보인다", async () => {
  await type("#q", "박");
  await type("#q", "");
  equal(shown().length, 5, "'박'을 입력했다가 지운 뒤 보이는 항목의 수입니다.");
});

test("없으면 안내를 보여 준다", async () => {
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

test("다른 키로는 비워지지 않는다", async () => {
  await type("#q", "김");
  await press("#q", "a");
  equal($("#q").value, "김", "a 키를 누른 뒤 입력 칸의 값입니다.");
});
`,
    hints: [
      "`render`를 먼저 완성합니다. `input.value = \"김\"`을 `render()` 앞에 적어 두고 실행하면 입력하지 않고도 결과를 볼 수 있습니다.",
      "숨기는 것만 적으면 다시 보이지 않습니다. `li.hidden = 조건`처럼 매번 참과 거짓을 모두 정합니다. 비교하기 전에 양쪽을 모두 소문자로 바꿉니다.",
      "`const word = input.value.trim().toLowerCase();`를 만들고 항목마다 `li.hidden = !li.textContent.toLowerCase().includes(word);`를 씁니다. 키는 `if (event.key === \"Escape\") { input.value = \"\"; render(); }`로 처리합니다. 값을 스크립트로 바꾸면 input 이벤트가 일어나지 않으므로 `render`를 직접 부릅니다.",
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
