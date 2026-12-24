import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "Escape로 닫히는 메뉴",
    prompt: md`
버튼으로 열고 닫는 메뉴를 완성합니다. HTML은 이미 알맞게 적혀 있습니다.

- 버튼을 누르면 메뉴(\`#menu\`)가 열리고, 다시 누르면 닫힙니다. 숨길 때는 \`hidden\`을 씁니다.
- 버튼의 \`aria-expanded\`가 화면과 함께 바뀝니다.
- 메뉴를 열면 **첫 링크로 초점**이 갑니다.
- 메뉴가 열려 있을 때 \`Escape\`를 누르면 닫히고 **초점이 버튼으로 돌아옵니다.**
- 메뉴의 바깥을 누르면 닫힙니다. 이때는 초점을 옮기지 않습니다.
`,
    starter: js`
const button = document.querySelector("#open");
const menu = document.querySelector("#menu");

function setOpen(open) {
  // TODO: 메뉴와 aria-expanded를 함께 바꿉니다.
}

button.addEventListener("click", () => {
  // TODO: 열려 있으면 닫고, 닫혀 있으면 열어 첫 링크로 초점을 옮깁니다.
});

// TODO: document에 keydown과 click을 등록합니다.
`,
    page: {
      html: `<nav>
  <button id="open" aria-expanded="false" aria-controls="menu">내 정보</button>
  <ul id="menu" hidden>
    <li><a href="#orders">주문 내역</a></li>
    <li><a href="#coupons">쿠폰</a></li>
    <li><a href="#logout">나가기</a></li>
  </ul>
</nav>
<p id="outside">본문입니다.</p>
`,
      css: `#menu { width: 160px; margin: 4px 0; padding: 8px; border: 1px solid silver; border-radius: 8px; list-style: none; }
#menu a { display: block; padding: 6px; }
:focus-visible { outline: 3px solid royalblue; }
`,
    },
    tests: js`
const state = () => [visible("#menu"), $("#open").getAttribute("aria-expanded")];
const focused = () => document.activeElement.id || document.activeElement.textContent;

test("버튼으로 열고 닫는다", async () => {
  await click("#open");
  equal(state(), [true, "true"], "한 번 누른 뒤 [메뉴가 보이는가, aria-expanded]입니다.");
  await click("#open");
  equal(state(), [false, "false"], "두 번 누른 뒤 [메뉴가 보이는가, aria-expanded]입니다.");
});

test("열면 첫 링크로 초점이 간다", async () => {
  await click("#open");
  equal(focused(), "주문 내역", "초점이 있는 요소입니다.");
});

test("Escape로 닫으면 초점이 버튼으로 돌아온다", async () => {
  await click("#open");
  await press("#menu a", "Escape");
  equal(state(), [false, "false"], "Escape를 누른 뒤 [메뉴가 보이는가, aria-expanded]입니다.");
  equal(focused(), "open", "초점이 있는 요소의 id입니다.");
});

test("닫혀 있을 때의 Escape는 초점을 건드리지 않는다", async () => {
  document.activeElement?.blur();
  await press("body", "Escape");
  ok(document.activeElement.id !== "open", "메뉴가 닫혀 있는데 초점이 버튼으로 옮겨졌습니다.");
  equal(state(), [false, "false"]);
});

test("바깥을 누르면 닫힌다", async () => {
  await click("#open");
  await click("#outside");
  equal(state(), [false, "false"], "본문을 누른 뒤 [메뉴가 보이는가, aria-expanded]입니다.");
});

test("메뉴 안을 누르면 닫히지 않는다", async () => {
  await click("#open");
  await click("#menu li");
  equal(state(), [true, "true"], "메뉴 안의 빈 곳을 누른 뒤입니다.");
});
`,
    hints: [
      "`setOpen(true)`와 `setOpen(false)`로 화면과 속성을 함께 바꾸는 것부터 완성합니다. 나머지는 모두 이 함수를 부르는 시점의 문제입니다.",
      "버튼의 클릭도 `document`까지 올라갑니다. 바깥인지 확인할 때 버튼을 빼지 않으면 열자마자 닫힙니다. `nav` 전체를 안쪽으로 치면 간단합니다. 숨긴 요소에는 초점이 가지 않으므로 먼저 열고 나서 옮깁니다.",
      "`menu.hidden = !open; button.setAttribute(\"aria-expanded\", open);`으로 바꿉니다. 바깥은 `if (!event.target.closest(\"nav\")) setOpen(false);`로, 키는 `if (event.key === \"Escape\" && !menu.hidden) { setOpen(false); button.focus(); }`로 처리합니다.",
    ],
    solution: js`
const button = document.querySelector("#open");
const menu = document.querySelector("#menu");

function setOpen(open) {
  menu.hidden = !open;
  button.setAttribute("aria-expanded", open);
}

button.addEventListener("click", () => {
  const open = menu.hidden;
  setOpen(open);
  if (open) menu.querySelector("a").focus();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !menu.hidden) {
    setOpen(false);
    button.focus();
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("nav")) setOpen(false);
});
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "화살표로 옮기는 탭",
    prompt: md`
탭 세 개를 키보드로도 쓸 수 있게 합니다. 고른 탭의 번호는 변수 \`now\`에 둡니다.

- 고른 탭은 \`aria-selected="true"\`, \`tabindex="0"\`이고 나머지는 \`"false"\`, \`"-1"\`입니다.
- 고른 탭의 내용만 보입니다. 탭과 내용은 **순서가 같습니다**(첫째 \`.tab\`의 내용은 첫째 \`.panel\`).
- 탭을 누르면 그 탭을 고릅니다.
- 탭에서 오른쪽 화살표(\`ArrowRight\`)는 다음 탭, 왼쪽 화살표(\`ArrowLeft\`)는 이전 탭을 고르고 초점도 옮깁니다. 끝에서는 반대쪽 끝으로 갑니다.
- \`Home\`은 첫 탭, \`End\`는 마지막 탭입니다. 다른 키는 그대로 둡니다.
`,
    starter: js`
const tabs = [...document.querySelectorAll(".tab")];
const panels = [...document.querySelectorAll(".panel")];
let now = 0;

function select(index) {
  now = index;
  // TODO: 탭마다 aria-selected와 tabindex를, 내용마다 hidden을 정합니다.
}

// TODO: .tabs에 click과 keydown을 등록합니다.

select(0);
`,
    page: {
      html: `<div class="tabs" role="tablist" aria-label="상품 정보">
  <button class="tab" role="tab" id="t1" aria-controls="p1">설명</button>
  <button class="tab" role="tab" id="t2" aria-controls="p2">후기</button>
  <button class="tab" role="tab" id="t3" aria-controls="p3">배송</button>
</div>
<div class="panel" role="tabpanel" id="p1" aria-labelledby="t1">손잡이가 넓은 머그컵입니다.</div>
<div class="panel" role="tabpanel" id="p2" aria-labelledby="t2">후기 128개가 있습니다.</div>
<div class="panel" role="tabpanel" id="p3" aria-labelledby="t3">내일 도착합니다.</div>
`,
      css: `.tab { padding: 8px 16px; border: 0; border-bottom: 3px solid transparent; background: none; font: inherit; }
.tab[aria-selected="true"] { border-color: royalblue; font-weight: 700; }
.panel { padding: 12px 4px; }
:focus-visible { outline: 3px solid royalblue; }
`,
    },
    tests: js`
const chosen = () => $$(".tab").map((t) => t.getAttribute("aria-selected"));
const order = () => $$(".tab").map((t) => t.getAttribute("tabindex"));
const shown = () => $$(".panel").filter(visible).map((p) => p.id);

test("처음에는 첫 탭이 골라져 있다", () => {
  equal(chosen(), ["true", "false", "false"], "탭의 aria-selected입니다.");
  equal(order(), ["0", "-1", "-1"], "탭의 tabindex입니다.");
  equal(shown(), ["p1"], "보이는 내용의 id입니다.");
});

test("누르면 그 탭을 고른다", async () => {
  await click("#t3");
  equal(chosen(), ["false", "false", "true"], "셋째 탭을 누른 뒤의 aria-selected입니다.");
  equal(order(), ["-1", "-1", "0"], "셋째 탭을 누른 뒤의 tabindex입니다.");
  equal(shown(), ["p3"]);
});

test("오른쪽 화살표: 다음 탭으로 초점까지 옮긴다", async () => {
  $("#t1").focus();
  await press("#t1", "ArrowRight");
  equal(shown(), ["p2"], "오른쪽 화살표를 한 번 누른 뒤 보이는 내용입니다.");
  equal(document.activeElement.id, "t2", "초점이 있는 요소의 id입니다.");
});

test("왼쪽 화살표: 이전 탭", async () => {
  await click("#t3");
  await press("#t3", "ArrowLeft");
  equal(shown(), ["p2"], "셋째 탭에서 왼쪽 화살표를 누른 뒤입니다.");
});

test("끝에서는 반대쪽 끝으로 간다", async () => {
  await press("#t1", "ArrowLeft");
  equal(shown(), ["p3"], "첫 탭에서 왼쪽 화살표를 누른 뒤입니다.");
  await press("#t3", "ArrowRight");
  equal(shown(), ["p1"], "마지막 탭에서 오른쪽 화살표를 누른 뒤입니다.");
});

test("Home과 End", async () => {
  await press("#t1", "End");
  equal([shown()[0], document.activeElement.id], ["p3", "t3"], "End를 누른 뒤 [보이는 내용, 초점]입니다.");
  await press("#t3", "Home");
  equal([shown()[0], document.activeElement.id], ["p1", "t1"], "Home을 누른 뒤 [보이는 내용, 초점]입니다.");
});

test("다른 키는 그대로 둔다", async () => {
  await press("#t1", "a");
  equal(shown(), ["p1"]);
});
`,
    hints: [
      "`select`를 먼저 완성하고 `select(2)`로 바꾸어 화면이 맞는지 봅니다. 그다음 누르기, 화살표의 차례로 붙입니다.",
      "번호는 `forEach((tab, i) => …)`의 둘째 값으로 얻습니다. 왼쪽으로 옮길 때 -1이 되지 않도록 개수를 더한 뒤 나머지를 구합니다. 초점은 키로 옮길 때만 따로 줍니다. 누르면 브라우저가 스스로 옮깁니다.",
      "키는 `const next = { ArrowRight: (now + 1) % tabs.length, ArrowLeft: (now - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];`로 정합니다. `if (next === undefined) return;` 다음에 `select(next); tabs[next].focus();`를 부릅니다.",
    ],
    solution: js`
const tabs = [...document.querySelectorAll(".tab")];
const panels = [...document.querySelectorAll(".panel")];
let now = 0;

function select(index) {
  now = index;
  tabs.forEach((tab, i) => {
    tab.setAttribute("aria-selected", i === index);
    tab.tabIndex = i === index ? 0 : -1;
  });
  panels.forEach((panel, i) => {
    panel.hidden = i !== index;
  });
}

const list = document.querySelector(".tabs");

list.addEventListener("click", (event) => {
  const tab = event.target.closest(".tab");
  if (tab) select(tabs.indexOf(tab));
});

list.addEventListener("keydown", (event) => {
  const next = {
    ArrowRight: (now + 1) % tabs.length,
    ArrowLeft: (now - 1 + tabs.length) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  select(next);
  tabs[next].focus();
});

select(0);
`,
  },
]);
