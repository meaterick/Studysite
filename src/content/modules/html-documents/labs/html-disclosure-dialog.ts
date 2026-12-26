import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "하나씩 펼쳐지는 질문과 도움말",
    prompt: md`
자주 묻는 질문 페이지를 완성합니다. 지금은 질문과 도움말이 모두 \`<div>\`여서 눌러도 아무 일이 일어나지 않습니다. JavaScript 없이 HTML 요소와 속성만 사용합니다.

**규칙**

1. 질문 세 개를 각각 눌러서 펼치고 접을 수 있게 만듭니다. 질문은 항상 보이고, 답은 펼쳤을 때만 보입니다.
2. 답은 지금처럼 \`<p>\`에 둡니다.
3. 처음에는 **첫 번째 질문만** 펼쳐져 있습니다.
4. 질문 하나를 펼치면 나머지 질문은 접힙니다.
5. \`#point-help\`는 처음에 보이지 않습니다. "적립금이란?" 버튼을 누르면 다른 내용 위에 표시되고, 버튼을 다시 누르거나 바깥을 누르면 닫힙니다.

**동작의 예**

| 누른 것 | 펼쳐진 질문 | 도움말 |
| --- | --- | --- |
| 처음 상태 | 첫 번째 | 보이지 않습니다 |
| 두 번째 질문 | 두 번째 | 보이지 않습니다 |
| "적립금이란?" 버튼 | 두 번째 | 보입니다 |
| "적립금이란?" 버튼을 다시 누름 | 두 번째 | 보이지 않습니다 |
`,
    starter: html`
<h1>자주 묻는 질문</h1>

<!-- TODO: 세 질문을 눌러서 펼치고 접는 요소로 바꿉니다. -->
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

<!-- TODO: 버튼을 누르면 도움말이 다른 내용 위에 표시되게 합니다. -->
<button>적립금이란?</button>
<div id="point-help">
  <p>1점은 1원으로 쓴다. 받은 날부터 1년 동안 쓸 수 있다.</p>
</div>
`,
    tests: js`
const items = () => $$("details");
const opened = () => items().map((el) => el.open);

test("질문: 세 개를 눌러서 펼치고 접을 수 있다", () => {
  equal(items().map((el) => text(el.querySelector("summary"))), ["배송은 얼마나 걸리나요?", "교환은 어떻게 하나요?", "영수증을 받을 수 있나요?"], "details마다 summary에 입력한 질문입니다.");
  ok(items().every((el) => el.querySelector("p") && !el.querySelector("summary p")), "답(p)은 details의 안, summary의 밖에 있어야 합니다.");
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

test("도움말: 버튼을 누르면 열리고 다시 누르면 닫힌다", async () => {
  equal(visible("#point-help"), false, "버튼을 누르기 전에 도움말이 보이는지");
  await click($$("button").find((el) => text(el) === "적립금이란?"));
  equal(visible("#point-help"), true, "버튼을 누른 뒤에 도움말이 보이는지");
  await click($$("button").find((el) => text(el) === "적립금이란?"));
  equal(visible("#point-help"), false, "버튼을 다시 누른 뒤에 도움말이 보이는지");
});

test("도움말: 바깥을 누르면 닫힌다", () => {
  equal($("#point-help").popover, "auto", "popover 속성의 값입니다. manual이면 바깥을 눌러도 닫히지 않습니다.");
});
`,
    hints: [
      "먼저 질문을 바꿉니다. 질문과 답을 함께 감싼 `<div>`를 `<details>`로, 질문인 `<h2>`를 `<summary>`로 바꿉니다. 그다음 도움말의 버튼과 `#point-help`에 속성을 하나씩 추가합니다.",
      "`<details>`에 `name`이 없으면 세 질문이 함께 펼쳐집니다. 세 개에 같은 `name`을 지정하고, 처음에 펼쳐 둘 첫 번째에만 `open`을 지정합니다. 버튼의 `popovertarget`에는 `#` 없이 `id`만 입력합니다.",
      "첫 번째 질문은 다음과 같이 시작합니다. 나머지 두 질문에는 `open`을 지정하지 않습니다.\n\n`<details name=\"faq\" open><summary>배송은 얼마나 걸리나요?</summary>`\n\n버튼은 `<button popovertarget=\"point-help\">`, 도움말은 `<div id=\"point-help\" popover>`로 작성합니다.",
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
사진을 보는 화면의 도구 모음과 삭제 확인 창을 고칩니다. 지금은 모두 \`<div>\`여서 키보드로 누를 수 없고, 스크린 리더가 버튼의 이름을 알 수 없습니다. HTML만 고쳐서 키보드와 스크린 리더로 사용할 수 있게 합니다.

\`#like\`와 \`#remove\`를 누를 때의 동작은 \`page.js\`에 이미 작성되어 있습니다. \`#close\`에는 연결된 동작이 없어 눌러도 변화가 없습니다. \`page.js\`는 \`id\`로 요소를 찾으므로 **\`id\`는 바꾸지 않습니다.**

**규칙**

1. \`#like\`, \`#remove\`, \`#close\`를 버튼 요소로 바꿉니다. 화면에는 지금처럼 기호만 보여야 합니다.
2. 세 버튼에 스크린 리더가 읽을 이름을 지정합니다. 차례로 \`좋아요\`, \`사진 지우기\`, \`닫기\`입니다.
3. \`#confirm\`을 대화 상자 요소로 바꿉니다. 처음에는 닫혀 있고, \`#remove\`를 누르면 \`page.js\`가 엽니다.
4. 대화 상자의 이름은 안에 있는 제목(\`#confirm-title\`)으로 지정합니다.
5. 대화 상자 안의 버튼을 누르면 서버로 보내지 않고 대화 상자만 닫습니다. 버튼의 값은 "취소"가 \`cancel\`, "지우기"가 \`ok\`입니다.

**동작의 예**

| 누른 것 | \`#result\`에 표시되는 문장 |
| --- | --- |
| \`#like\` | \`좋아요를 눌렀다\` |
| \`#remove\`를 누르고 "취소" | \`대화 상자의 값: cancel\` |
| \`#remove\`를 누르고 "지우기" | \`대화 상자의 값: ok\` |
`,
    starter: html`
<div class="toolbar">
  <!-- TODO: 세 요소를 버튼으로 바꾸고 스크린 리더가
       읽을 이름을 지정합니다. -->
  <div id="like">♥</div>
  <div id="remove">🗑</div>
  <div id="close">×</div>
</div>

<!-- TODO: 대화 상자 요소로 바꾸고, 이름과 닫는 방법과
     버튼의 값을 지정합니다. -->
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
// 스크린 리더가 읽을 이름. aria-labelledby → aria-label → 안의 텍스트 순서로 찾는다.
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

test("도구 모음: 스크린 리더가 읽을 이름이 있다", () => {
  equal(tools.map((id) => nameOf($(id))), ["좋아요", "사진 지우기", "닫기"]);
});

test("좋아요: 엔터 키로 누를 수 있다", async () => {
  $("#like").focus();
  equal(document.activeElement, $("#like"), "초점이 있는 요소입니다. div에는 초점을 둘 수 없습니다.");
  await press("#like", "Enter");
  equal(text("#result"), "좋아요를 눌렀다");
});

test("대화 상자: 처음에는 닫혀 있고 제목이 이름이다", () => {
  equal($("#confirm").nodeName.toLowerCase(), "dialog", "#confirm의 태그");
  equal(visible("#confirm"), false, "누르기 전에 대화 상자가 보이는지");
  equal(nameOf($("#confirm")), "사진을 지울까요?", "aria-labelledby로 가져온 이름입니다.");
});

test("대화 상자: 버튼을 누르면 버튼의 값을 저장하고 닫힌다", async () => {
  for (const [words, value] of [["취소", "cancel"], ["지우기", "ok"]]) {
    await click("#remove");
    equal(visible("#confirm"), true, "지우기 버튼을 누른 뒤에 대화 상자가 보이는지");
    await click($$("#confirm button").find((el) => text(el) === words));
    await until(() => text("#result").endsWith(value), 2000); // close 이벤트는 화면을 다시 그릴 때 일어난다.
    equal(visible("#confirm"), false, words + "를 누른 뒤에 대화 상자가 보이는지");
    equal(text("#result"), "대화 상자의 값: " + value, words + "를 눌렀을 때 #result에 표시되는 문장입니다.");
  }
});
`,
    hints: [
      "먼저 `<div>` 세 개를 `<button>`으로 바꿉니다. 그러면 초점을 두고 키보드로 누를 수 있습니다. 이름은 따로 지정해야 합니다. 기호만 있는 버튼은 기호의 이름이 읽히거나 아무것도 읽히지 않기 때문입니다.",
      "대화 상자 안의 `<form>`을 그대로 두면 버튼을 누를 때 폼이 서버로 제출되고 페이지가 다시 열립니다. `<form>`의 `method`를 대화 상자를 닫는 값으로 지정하고, 두 버튼에는 각각 `value`를 지정합니다.",
      "도구 모음의 첫 버튼은 `<button id=\"like\" aria-label=\"좋아요\">♥</button>`입니다. 나머지 두 버튼도 같은 방법으로 작성합니다.\n\n- 대화 상자: `<dialog id=\"confirm\" aria-labelledby=\"confirm-title\">`\n- 폼: `<form method=\"dialog\">`\n- 취소 버튼: `<button value=\"cancel\">취소</button>`\n- 지우기 버튼: `<button value=\"ok\">지우기</button>`",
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
