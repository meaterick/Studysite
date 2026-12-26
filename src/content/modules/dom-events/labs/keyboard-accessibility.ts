import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "Escape로 닫히는 메뉴",
    prompt: md`
'내 정보' 버튼으로 열고 닫는 메뉴의 동작을 완성합니다. HTML과 CSS는 완성되어 있으므로 JavaScript만 작성합니다.

**화면의 요소**

- \`#open\`: 메뉴를 열고 닫는 버튼입니다. 처음에는 \`aria-expanded="false"\`입니다.
- \`#menu\`: 링크 세 개가 있는 목록입니다. 처음에는 \`hidden\`이 지정되어 보이지 않습니다.
- 버튼과 메뉴는 모두 \`<nav>\` 요소 안에 있습니다. 이 실습에서 메뉴의 바깥은 \`<nav>\`의 바깥을 뜻합니다.

**완성할 함수**: \`setOpen(open)\`은 \`open\`이 \`true\`이면 메뉴를 표시하고 \`false\`이면 숨깁니다. 반환하는 값은 없습니다.

**규칙**

1. 버튼을 누르면 메뉴가 열리고, 다시 누르면 닫힙니다. 숨길 때는 \`hidden\`을 사용합니다.
2. 버튼의 \`aria-expanded\`를 메뉴와 함께 바꿉니다. 열려 있으면 \`"true"\`, 닫혀 있으면 \`"false"\`입니다.
3. 메뉴를 열면 메뉴의 첫 링크로 초점을 옮깁니다.
4. 메뉴가 열려 있을 때 \`Escape\`를 누르면 메뉴를 닫고 초점을 버튼으로 옮깁니다. 닫혀 있을 때는 초점을 옮기지 않습니다.
5. 메뉴의 바깥을 누르면 메뉴를 닫습니다. 이때는 초점을 옮기지 않습니다.

**동작의 예**

- 버튼을 누르면 메뉴가 보이고 초점이 '주문 내역' 링크로 이동합니다.
- 이어서 \`Escape\`를 누르면 메뉴가 숨겨지고 초점이 '내 정보' 버튼으로 이동합니다.
`,
    starter: js`
const button = document.querySelector("#open");
const menu = document.querySelector("#menu");

function setOpen(open) {
  // TODO: open이 true이면 메뉴를 표시하고 false이면 숨깁니다.
  // aria-expanded도 함께 바꿉니다.
}

button.addEventListener("click", () => {
  // TODO: 열려 있으면 닫습니다. 닫혀 있으면 열고 첫 링크로 초점을 옮깁니다.
});

// TODO: document에 keydown(Escape 키)과 click(메뉴의 바깥)
// 이벤트 리스너를 등록합니다.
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
  equal(focused(), "주문 내역", "메뉴를 연 뒤 초점이 있는 요소입니다.");
});

test("Escape로 닫으면 초점이 버튼으로 돌아온다", async () => {
  await click("#open");
  await press("#menu a", "Escape");
  equal(state(), [false, "false"], "Escape를 누른 뒤 [메뉴가 보이는가, aria-expanded]입니다.");
  equal(focused(), "open", "초점이 있는 요소의 id입니다.");
});

test("닫혀 있을 때 Escape를 누르면 초점을 옮기지 않는다", async () => {
  document.activeElement?.blur();
  await press("body", "Escape");
  ok(document.activeElement.id !== "open", "메뉴가 닫혀 있는데 초점이 버튼으로 옮겨졌습니다.");
  equal(state(), [false, "false"], "닫혀 있을 때 Escape를 누른 뒤 [메뉴가 보이는가, aria-expanded]입니다.");
});

test("메뉴의 바깥을 누르면 닫힌다", async () => {
  await click("#open");
  await click("#outside");
  equal(state(), [false, "false"], "본문을 누른 뒤 [메뉴가 보이는가, aria-expanded]입니다.");
});

test("메뉴 안을 누르면 닫히지 않는다", async () => {
  await click("#open");
  await click("#menu li");
  equal(state(), [true, "true"], "메뉴 안에서 링크가 아닌 부분을 누른 뒤 [메뉴가 보이는가, aria-expanded]입니다.");
});
`,
    hints: [
      "먼저 `setOpen`을 완성합니다. `menu.hidden`은 `open`의 반대 값이고, `aria-expanded`는 `open`과 같은 값입니다. 그다음 버튼 누르기, `Escape` 키, 바깥 누르기의 순서로 이벤트 리스너를 작성합니다. 세 리스너는 모두 `setOpen`을 호출합니다.",
      "숨겨진 요소는 초점을 받지 않으므로 메뉴를 먼저 열고 초점을 옮깁니다. 버튼에서 발생한 `click` 이벤트는 `document`까지 전달됩니다. 버튼을 메뉴의 바깥으로 판정하면 메뉴가 열리자마자 닫힙니다. 그래서 누른 요소가 `nav` 안에 있는지 확인합니다. `event.target.closest(\"nav\")`는 누른 요소를 포함하는 `nav`를 찾고, 없으면 `null`을 반환합니다.",
      "`setOpen`에는 `menu.hidden = !open;`과 `button.setAttribute(\"aria-expanded\", open);`을 작성합니다. 버튼의 리스너에서는 `const open = menu.hidden;`으로 열지 닫을지 정하고 `setOpen(open);`을 호출합니다. 이어서 `if (open) menu.querySelector(\"a\").focus();`를 실행합니다. `keydown`의 조건은 `event.key === \"Escape\" && !menu.hidden`입니다. 조건이 참이면 `setOpen(false);`와 `button.focus();`를 실행합니다. `click`에서는 `if (!event.target.closest(\"nav\")) setOpen(false);`를 실행합니다.",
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
    title: "화살표 키로 이동하는 탭 목록",
    prompt: md`
상품 정보를 나누어 보여 주는 탭 세 개('설명', '후기', '배송')를 키보드로도 쓸 수 있게 완성합니다. HTML과 CSS는 완성되어 있으므로 JavaScript만 작성합니다.

**화면의 요소**

- \`.tabs\`: 탭 세 개를 포함하는 탭 목록입니다.
- \`.tab\`: 탭입니다. 시작 코드가 세 개를 찾아 배열 \`tabs\`에 저장합니다.
- \`.panel\`: 탭의 내용입니다. 배열 \`panels\`에 저장되어 있고 순서가 탭과 같습니다. 첫째 탭의 내용은 첫째 \`.panel\`입니다.

**완성할 함수**: \`select(index)\`는 \`index\`번 탭을 선택합니다. 번호는 0부터 시작하고, 선택한 번호는 변수 \`now\`에 저장합니다. 반환하는 값은 없습니다.

**규칙**

1. 선택한 탭은 \`aria-selected="true"\`, \`tabindex="0"\`이고, 나머지 탭은 \`aria-selected="false"\`, \`tabindex="-1"\`입니다.
2. 선택한 탭의 내용만 보이고 나머지 내용은 \`hidden\`으로 숨깁니다.
3. 탭을 누르면 그 탭을 선택합니다.
4. 오른쪽 화살표(\`ArrowRight\`)는 다음 탭을, 왼쪽 화살표(\`ArrowLeft\`)는 이전 탭을 선택하고 초점도 그 탭으로 옮깁니다. 마지막 탭의 다음은 첫 탭이고, 첫 탭의 이전은 마지막 탭입니다.
5. \`Home\`은 첫 탭을, \`End\`는 마지막 탭을 선택하고 초점도 옮깁니다. 다른 키를 누르면 아무것도 바꾸지 않습니다.

**동작의 예**

- '설명' 탭(0번)에서 오른쪽 화살표를 누르면 '후기' 탭(1번)과 그 내용이 선택되고, 초점도 '후기' 탭으로 이동합니다.
- '설명' 탭(0번)에서 왼쪽 화살표를 누르면 '배송' 탭(2번)이 선택됩니다.
`,
    starter: js`
const tabs = [...document.querySelectorAll(".tab")];
const panels = [...document.querySelectorAll(".panel")];
let now = 0;

function select(index) {
  now = index;
  // TODO: 탭마다 aria-selected와 tabindex를,
  // 내용마다 hidden을 지정합니다.
}

// TODO: .tabs에 click과 keydown 이벤트 리스너를 등록합니다.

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

test("처음에는 첫 탭이 선택되어 있다", () => {
  equal(chosen(), ["true", "false", "false"], "탭의 aria-selected입니다.");
  equal(order(), ["0", "-1", "-1"], "탭의 tabindex입니다.");
  equal(shown(), ["p1"], "보이는 내용의 id입니다.");
});

test("탭을 누르면 그 탭을 선택한다", async () => {
  await click("#t3");
  equal(chosen(), ["false", "false", "true"], "셋째 탭을 누른 뒤의 aria-selected입니다.");
  equal(order(), ["-1", "-1", "0"], "셋째 탭을 누른 뒤의 tabindex입니다.");
  equal(shown(), ["p3"], "셋째 탭을 누른 뒤 보이는 내용의 id입니다.");
});

test("오른쪽 화살표: 다음 탭을 선택하고 초점을 옮긴다", async () => {
  $("#t1").focus();
  await press("#t1", "ArrowRight");
  equal(shown(), ["p2"], "첫 탭에서 오른쪽 화살표를 누른 뒤 보이는 내용의 id입니다.");
  equal(document.activeElement.id, "t2", "초점이 있는 요소의 id입니다.");
});

test("왼쪽 화살표: 이전 탭을 선택한다", async () => {
  await click("#t3");
  await press("#t3", "ArrowLeft");
  equal(shown(), ["p2"], "셋째 탭에서 왼쪽 화살표를 누른 뒤 보이는 내용의 id입니다.");
});

test("끝에서는 반대쪽 끝의 탭을 선택한다", async () => {
  await press("#t1", "ArrowLeft");
  equal(shown(), ["p3"], "첫 탭에서 왼쪽 화살표를 누른 뒤 보이는 내용의 id입니다.");
  await press("#t3", "ArrowRight");
  equal(shown(), ["p1"], "마지막 탭에서 오른쪽 화살표를 누른 뒤 보이는 내용의 id입니다.");
});

test("Home은 첫 탭, End는 마지막 탭을 선택한다", async () => {
  await press("#t1", "End");
  equal([shown()[0], document.activeElement.id], ["p3", "t3"], "End를 누른 뒤 [보이는 내용, 초점]입니다.");
  await press("#t3", "Home");
  equal([shown()[0], document.activeElement.id], ["p1", "t1"], "Home을 누른 뒤 [보이는 내용, 초점]입니다.");
});

test("다른 키를 누르면 아무것도 바꾸지 않는다", async () => {
  await press("#t1", "a");
  equal(shown(), ["p1"], "첫 탭에서 a 키를 누른 뒤 보이는 내용의 id입니다.");
});
`,
    hints: [
      "`select`를 먼저 완성합니다. 시작 코드의 마지막 줄을 잠시 `select(2)`로 바꾸어 실행하고, 셋째 탭과 그 내용만 선택되는지 확인합니다. 맞으면 `select(0)`으로 되돌립니다. 그다음 `.tabs`에 `click`, `keydown`의 순서로 이벤트 리스너를 등록합니다.",
      "`tabs.forEach((tab, i) => …)`에서 둘째 매개변수 `i`는 탭의 번호입니다. `i`가 `index`와 같은지에 따라 속성의 값을 정합니다. 왼쪽으로 이동할 때는 번호가 -1이 되지 않도록 개수를 더한 뒤 나머지를 구합니다. 화살표 키를 눌러도 브라우저는 탭의 초점을 옮기지 않으므로 `focus()`를 직접 호출합니다.",
      "탭에는 `tab.setAttribute(\"aria-selected\", i === index);`와 `tab.tabIndex = i === index ? 0 : -1;`을 실행합니다. `조건 ? a : b`는 조건이 참이면 `a`, 거짓이면 `b`입니다. 내용에는 `panel.hidden = i !== index;`를 실행합니다. 누른 탭은 `const tab = event.target.closest(\".tab\");`으로 찾고, 번호는 `tabs.indexOf(tab)`으로 구합니다. 탭이 아닌 부분을 누르면 `tab`은 `null`이므로 선택을 바꾸지 않습니다. 이동할 번호는 오른쪽이 `(now + 1) % tabs.length`, 왼쪽이 `(now - 1 + tabs.length) % tabs.length`입니다. `Home`은 0, `End`는 `tabs.length - 1`입니다. 번호를 `next`에 저장했다면 `select(next);`와 `tabs[next].focus();`를 실행합니다.",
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
  // 누른 키의 이름으로 이동할 번호를 찾습니다. 목록에 없는
  // 키이면 undefined입니다.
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
