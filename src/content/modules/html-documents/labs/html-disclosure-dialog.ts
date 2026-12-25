import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "하나씩 펼치는 질문과 도움말 상자",
    prompt: md`
누를 수 없는 질문 목록과 도움말을 스크립트 없이 동작하게 만듭니다.

- 세 질문을 눌러 펼치고 접게 합니다. 하나를 펼치면 나머지는 접힙니다. 처음에는 **첫 질문만** 펼쳐져 있습니다.
- 답은 \`p\`에 그대로 둡니다.
- "적립금이란?" 버튼을 누르면 \`#point-help\` 상자가 떠 있는 상자로 열립니다. 바깥을 누르거나 다시 누르면 닫힙니다.
`,
    starter: html`
<h1>자주 묻는 질문</h1>

<!-- TODO: 눌러서 펼치는 글로 바꿉니다. -->
<div>
  <h2>배송은 얼마나 걸리나요?</h2>
  <p>결제한 날부터 2~3일 걸린다.</p>
</div>
<div>
  <h2>교환은 어떻게 하나요?</h2>
  <p>받은 날부터 7일 안에 신청한다.</p>
</div>
<div>
  <h2>영수증을 받을 수 있나요?</h2>
  <p>주문 내역에서 내려받는다.</p>
</div>

<!-- TODO: 버튼으로 여는 떠 있는 상자로 바꿉니다. -->
<button>적립금이란?</button>
<div id="point-help">
  <p>1점은 1원으로 쓴다. 받은 날부터 1년 동안 쓸 수 있다.</p>
</div>
`,
    tests: js`
const items = () => $$("details");
const opened = () => items().map((el) => el.open);

test("질문: 세 개를 눌러서 펼치는 글로 만들었다", () => {
  equal(items().map((el) => text(el.querySelector("summary"))), ["배송은 얼마나 걸리나요?", "교환은 어떻게 하나요?", "영수증을 받을 수 있나요?"], "summary에 적힌 질문입니다.");
  ok(items().every((el) => el.querySelector("p") && !el.querySelector("summary p")), "답(p)은 details 안에서 summary 밖에 있어야 합니다.");
});

test("처음에는 첫 질문만 펼쳐져 있다", () => {
  equal(opened(), [true, false, false]);
});

test("하나를 펼치면 나머지가 접힌다", async () => {
  await click(items()[1].querySelector("summary"));
  await until(() => !opened()[0]);
  equal(opened(), [false, true, false], "두 번째 질문을 누른 뒤의 상태입니다.");
  await click(items()[2].querySelector("summary"));
  await until(() => !opened()[1]);
  equal(opened(), [false, false, true], "세 번째 질문을 누른 뒤의 상태입니다.");
});

test("도움말: 버튼을 누르면 떠 있는 상자가 열리고 닫힌다", async () => {
  equal(visible("#point-help"), false, "누르기 전에 상자가 보이는지");
  await click($$("button").find((el) => text(el) === "적립금이란?"));
  equal(visible("#point-help"), true, "버튼을 누른 뒤에 상자가 보이는지");
  await click($$("button").find((el) => text(el) === "적립금이란?"));
  equal(visible("#point-help"), false, "버튼을 다시 누른 뒤에 상자가 보이는지");
});

test("도움말: 바깥을 누르면 닫히는 상자다", () => {
  equal($("#point-help").popover, "auto", "popover 속성의 값입니다. manual이면 바깥을 눌러도 닫히지 않습니다.");
});
`,
    hints: [
      "질문은 `div`를 `details`로, `h2`를 `summary`로 바꾸는 일입니다. 떠 있는 상자는 버튼과 상자에 속성을 하나씩 더합니다.",
      "`name`을 적지 않으면 세 질문이 함께 펼쳐집니다. 세 개에 같은 이름을 적고, 처음 펼칠 것에만 `open`을 적습니다.",
      "`<details name=\"faq\" open><summary>배송은 얼마나 걸리나요?</summary><p>…</p></details>`, `<button popovertarget=\"point-help\">`, `<div id=\"point-help\" popover>`를 씁니다.",
    ],
    solution: html`
<h1>자주 묻는 질문</h1>

<details name="faq" open>
  <summary>배송은 얼마나 걸리나요?</summary>
  <p>결제한 날부터 2~3일 걸린다.</p>
</details>
<details name="faq">
  <summary>교환은 어떻게 하나요?</summary>
  <p>받은 날부터 7일 안에 신청한다.</p>
</details>
<details name="faq">
  <summary>영수증을 받을 수 있나요?</summary>
  <p>주문 내역에서 내려받는다.</p>
</details>

<button popovertarget="point-help">적립금이란?</button>
<div id="point-help" popover>
  <p>1점은 1원으로 쓴다. 받은 날부터 1년 동안 쓸 수 있다.</p>
</div>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "div로 만든 도구 모음 고치기",
    prompt: md`
사진 보기 화면의 도구 모음을 키보드와 낭독기로 쓸 수 있게 고칩니다. 스크립트는 이미 있고 \`id\`로 요소를 찾으므로 \`id\`는 그대로 둡니다.

- \`#like\`, \`#remove\`, \`#close\`를 진짜 버튼으로 바꿉니다.
- 낭독기가 읽을 이름은 차례로 \`좋아요\`, \`사진 지우기\`, \`닫기\`입니다. 화면에는 지금처럼 기호만 보입니다.
- 지우기를 누르면 여는 \`#confirm\`을 대화 상자 요소로 바꿉니다. 이름은 안에 있는 제목(\`#confirm-title\`)에서 가져옵니다.
- 대화 상자 안의 버튼은 서버로 보내지 않고 상자를 닫습니다. "취소"는 \`cancel\`, "지우기"는 \`ok\`를 남깁니다.
`,
    starter: html`
<div class="toolbar">
  <!-- TODO: 버튼으로 바꾸고 이름을 붙입니다. -->
  <div id="like">♥</div>
  <div id="remove">🗑</div>
  <div id="close">×</div>
</div>

<!-- TODO: 대화 상자로 바꿉니다. -->
<div id="confirm">
  <h2 id="confirm-title">사진을 지울까요?</h2>
  <form>
    <button>취소</button>
    <button>지우기</button>
  </form>
</div>
<p id="result"></p>
`,
    page: {
      js: `const dialog = document.querySelector("#confirm");
const result = document.querySelector("#result");
document.querySelector("#like").addEventListener("click", () => { result.textContent = "좋아요를 눌렀다"; });
document.querySelector("#remove").addEventListener("click", () => dialog.showModal());
dialog.addEventListener("close", () => { result.textContent = "대화 상자의 값: " + dialog.returnValue; });`,
    },
    tests: js`
// 낭독기가 읽을 이름. aria-labelledby → aria-label → 안의 글 차례로 찾는다.
const nameOf = (el) => {
  const ids = el.getAttribute("aria-labelledby");
  if (ids) return ids.split(/\s+/).map((id) => text(document.getElementById(id))).join(" ").trim();
  if (el.getAttribute("aria-label")) return el.getAttribute("aria-label").trim();
  const copy = el.cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach((x) => x.remove());
  copy.querySelectorAll("img[alt]").forEach((img) => img.replaceWith(img.alt));
  return copy.textContent.replace(/\s+/g, " ").trim();
};
const tools = ["#like", "#remove", "#close"];

test("도구 모음: 세 개 모두 버튼이다", () => {
  equal(tools.map((id) => $(id).nodeName.toLowerCase()), ["button", "button", "button"], "차례로 좋아요, 지우기, 닫기의 태그입니다.");
});

test("도구 모음: 낭독기가 읽을 이름이 있다", () => {
  equal(tools.map((id) => nameOf($(id))), ["좋아요", "사진 지우기", "닫기"]);
});

test("좋아요: 엔터 키로 누를 수 있다", async () => {
  $("#like").focus();
  equal(document.activeElement, $("#like"), "초점을 둔 요소");
  await press("#like", "Enter");
  equal(text("#result"), "좋아요를 눌렀다");
});

test("대화 상자: 닫힌 채로 시작하고 제목이 이름이다", () => {
  equal($("#confirm").nodeName.toLowerCase(), "dialog", "#confirm의 태그");
  equal(visible("#confirm"), false, "누르기 전에 대화 상자가 보이는지");
  equal(nameOf($("#confirm")), "사진을 지울까요?", "aria-labelledby로 가져온 이름입니다.");
});

test("대화 상자: 누른 버튼의 값을 남기고 닫힌다", async () => {
  for (const [words, value] of [["취소", "cancel"], ["지우기", "ok"]]) {
    await click("#remove");
    equal(visible("#confirm"), true, "지우기 버튼을 누른 뒤에 대화 상자가 보이는지");
    await click($$("#confirm button").find((el) => text(el) === words));
    await until(() => text("#result").endsWith(value), 2000); // close 이벤트는 화면을 다시 그릴 때 온다.
    equal(visible("#confirm"), false, words + "를 누른 뒤에 대화 상자가 보이는지");
    equal(text("#result"), "대화 상자의 값: " + value, words + "를 눌렀을 때 남긴 값입니다.");
  }
});
`,
    hints: [
      "태그를 바꾸면 초점과 키보드는 해결됩니다. 이름은 따로 붙여야 합니다. 기호만 있는 버튼은 기호의 이름이 읽히거나 아무것도 읽히지 않습니다.",
      "대화 상자 안의 폼을 그대로 두면 서버로 제출되어 화면이 새로 열립니다. 폼이 보내는 방법을 대화 상자용으로 바꿉니다.",
      "`<button id=\"like\" aria-label=\"좋아요\">♥</button>`, `<dialog id=\"confirm\" aria-labelledby=\"confirm-title\">`, `<form method=\"dialog\">`, `<button value=\"cancel\">취소</button>`을 씁니다.",
    ],
    solution: html`
<div class="toolbar">
  <button id="like" aria-label="좋아요">♥</button>
  <button id="remove" aria-label="사진 지우기">🗑</button>
  <button id="close" aria-label="닫기">×</button>
</div>

<dialog id="confirm" aria-labelledby="confirm-title">
  <h2 id="confirm-title">사진을 지울까요?</h2>
  <form method="dialog">
    <button value="cancel">취소</button>
    <button value="ok">지우기</button>
  </form>
</dialog>
<p id="result"></p>
`,
  },
]);
