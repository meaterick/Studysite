import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-disclosure-dialog";

export default defineLesson({
  id: "html-disclosure-dialog",
  title: "접는 글, 대화 상자, 버튼의 이름",
  tier: "supplement",
  requires: ["html-form-inputs"],
  goal: "펼치고 접는 글과 대화 상자, 떠 있는 상자를 HTML 요소로 만들고, 아이콘만 있는 버튼에 이름을 붙인다.",
  why: "자주 묻는 질문, 삭제 확인, 메뉴를 `<div>`로 만들면 키보드로 열 수 없고 낭독기가 버튼으로 알지 못한다. HTML에 있는 요소를 쓰면 초점과 닫기 키가 처음부터 동작한다.",
  body: md`
### 펼치고 접는 글

\`<details>\`는 접힌 상자, \`<summary>\`는 눌러서 여는 제목이다. 스크립트가 없어도 마우스와 키보드로 열고 닫는다.

\`\`\`html-run
<details name="faq" open>
  <summary>배송은 얼마나 걸리나요?</summary>
  <p>결제한 날부터 2~3일 걸린다.</p>
</details>
<details name="faq">
  <summary>교환은 어떻게 하나요?</summary>
  <p>받은 날부터 7일 안에 신청한다.</p>
</details>
\`\`\`

- \`open\`이 있으면 펼친 채로 시작한다.
- \`name\`이 같으면 **하나를 열 때 나머지가 닫힌다.** 이름을 지우면 여러 개를 함께 펼칠 수 있다.
- 접힌 글도 문서 안에 있다. 다만 사용자가 볼 수 있으려면 눌러야 하므로 꼭 읽어야 하는 내용은 접지 않는다.

### 대화 상자: dialog

삭제 확인처럼 답을 할 때까지 다른 일을 막아야 하면 \`<dialog>\`를 쓴다.

\`\`\`html-run
<button id="open">글 지우기</button>

<dialog id="confirm" aria-labelledby="confirm-title">
  <h2 id="confirm-title">이 글을 지울까요?</h2>
  <p>지운 글은 되돌릴 수 없다.</p>
  <form method="dialog">
    <button value="cancel">취소</button>
    <button value="ok">지우기</button>
  </form>
</dialog>

<script>
  const dialog = document.querySelector("#confirm");
  document.querySelector("#open").addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("close", () => console.log("누른 값:", dialog.returnValue));
</script>
\`\`\`

\`showModal()\`로 열면 브라우저가 다음 일을 대신 한다.

- 초점을 대화 상자 안으로 옮기고, 닫히면 열었던 버튼으로 돌려준다.
- 바깥의 요소는 누를 수도, 초점을 둘 수도 없다.
- Esc 키를 누르면 닫는다.
- 다른 모든 요소보다 위에 그린다. \`z-index\`를 정하지 않아도 된다.

\`<form method="dialog">\`는 서버로 보내지 않고 대화 상자를 닫으며, 누른 버튼의 \`value\`를 \`returnValue\`에 남긴다. 위 버튼을 눌러 값을 확인한다.

### 떠 있는 상자: popover

메뉴나 도움말처럼 바깥을 누르면 닫히는 상자는 \`popover\` 속성으로 만든다. 스크립트가 필요 없다.

\`\`\`html-run
<button popovertarget="menu">정렬</button>
<div id="menu" popover>
  <p>최신순 · 인기순 · 가격순</p>
</div>
\`\`\`

| | \`<details>\` | \`popover\` | \`<dialog>\` + \`showModal()\` |
| --- | --- | --- | --- |
| 알맞은 곳 | 자주 묻는 질문 | 메뉴, 도움말 | 삭제 확인, 로그인 |
| 다른 내용을 | 아래로 민다 | 위에 겹친다 | 위에 겹치고 바깥을 막는다 |
| 바깥을 누르면 | 그대로다 | 닫힌다 | 그대로다 |
| Esc 키 | 그대로다 | 닫힌다 | 닫힌다 |
| 여는 데 스크립트가 | 필요 없다 | 필요 없다 | 필요하다 |

### 버튼의 이름

낭독기는 버튼의 **접근 가능한 이름**을 읽는다. 이름은 다음 순서로 정해진다.

1. \`aria-labelledby\`가 가리키는 요소의 글
2. \`aria-label\`의 값
3. 버튼 안의 글과 그림의 \`alt\`
4. \`title\`의 값

아이콘만 있는 버튼에는 이름이 없다. 다음 두 방법 가운데 하나로 붙인다.

\`\`\`html
<button aria-label="닫기">×</button>

<button>
  <svg aria-hidden="true" width="16" height="16">…</svg>
  <span class="sr-only">장바구니에 담기</span>
</button>
\`\`\`

\`aria-hidden="true"\`는 뜻이 없는 그림을 낭독기가 건너뛰게 한다. \`aria-label\`이 있으면 버튼 안의 글은 읽지 않으므로, 글이 있는 버튼에 다른 이름을 덧붙이면 화면과 다르게 읽힌다.

:::warn 흔한 오해: \`role="button"\`을 붙이면 \`div\`도 버튼이 된다
\`role\`은 낭독기에 알리는 이름표일 뿐이다. 초점을 두거나 엔터 키와 스페이스 키로 누르는 동작은 생기지 않는다. 그 동작을 모두 스크립트로 만들어야 하므로 처음부터 \`<button>\`을 쓴다. 알맞은 요소가 있으면 \`role\`과 \`aria-*\`를 더하지 않는 것이 원칙이다.
:::

키보드로 움직이는 순서와 초점을 다루는 방법은 [[lesson:keyboard-accessibility]]에서 이어진다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`<div class=\"modal\">`과 `z-index: 9999`로 만든 삭제 확인 상자가 있다. 열려 있는 동안 Tab 키를 누르면 뒤쪽 화면의 링크로 초점이 간다. 까닭과 `<dialog>`로 바꾸면 달라지는 점을 쓰라.",
      answer: md`
\`z-index\`는 그리는 순서만 바꾼다. 뒤쪽 화면의 링크와 버튼은 가려졌을 뿐 그대로 있으므로 키보드로 초점을 둘 수 있고, 보이지 않는 링크를 누를 수도 있다.

\`<dialog>\`를 \`showModal()\`로 열면 바깥의 요소가 모두 막혀 초점이 상자 안에서만 움직인다. 처음 초점을 상자 안에 두고, Esc 키로 닫으며, 닫은 뒤에는 열었던 버튼으로 초점을 돌려준다. 다른 요소보다 위에 그리므로 \`z-index\`도 필요 없다.
`,
      keyPoints: [
        "`z-index`는 보이는 순서만 바꾼다고 썼다.",
        "`showModal()`이 바깥을 막고 초점을 안에 둔다고 썼다.",
        "Esc로 닫히거나 초점이 돌아온다는 점을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`<details>` 네 개 가운데 하나만 펼쳐 있게 하려면?",
      choices: [
        "네 개에 같은 `name`을 적는다.",
        "네 개에 같은 `id`를 적는다.",
        "첫 번째에만 `open`을 적는다.",
        "네 개를 `<dialog>`로 감싼다.",
      ],
      answer: 0,
      explanation: "같은 `name`을 가진 `details`는 하나를 열면 나머지가 닫힌다. `open`은 처음에 펼쳐 둘지만 정하므로 다른 것을 열어도 닫히지 않는다. `id`는 한 페이지에서 한 번만 쓴다.",
    },
    {
      key: "c2",
      question: "`<button aria-label=\"닫기\">취소</button>`을 낭독기는 어떻게 읽는가?",
      choices: ["취소, 버튼", "취소 닫기, 버튼", "닫기, 버튼", "이름 없는 버튼"],
      answer: 2,
      explanation: "`aria-label`이 있으면 버튼 안의 글보다 먼저 쓰인다. 화면에는 \"취소\"가 보이는데 다르게 읽히므로, 글이 있는 버튼에는 `aria-label`을 붙이지 않는다.",
    },
    {
      key: "c3",
      question: "정렬 방법을 고르는 작은 메뉴를 만든다. 바깥을 누르면 닫히고, 뒤쪽 화면도 계속 쓸 수 있어야 한다. 알맞은 것은?",
      choices: ["`dialog.showModal()`", "`<details>`에 `z-index`", "`alert()`", "`popover` 속성"],
      answer: 3,
      explanation: "`popover`는 바깥을 누르거나 Esc를 누르면 닫히고 뒤쪽을 막지 않는다. `showModal`은 뒤쪽을 막는다. `details`는 바깥을 눌러도 닫히지 않는다.",
    },
    {
      key: "c4",
      question: "`<div role=\"button\" onclick=\"save()\">저장</div>`의 문제는?",
      choices: [
        "낭독기가 버튼으로 읽지 못한다.",
        "키보드로 초점을 두거나 누를 수 없다.",
        "마우스로 눌러도 실행되지 않는다.",
        "`div`에는 글을 넣을 수 없다.",
      ],
      answer: 1,
      explanation: "`role`은 버튼이라고 알리기만 한다. 초점과 엔터·스페이스 키의 동작은 생기지 않으므로 마우스를 쓰지 않는 사람은 저장할 수 없다. 마우스로는 눌린다.",
    },
  ],
  references: [
    { title: "MDN · <dialog> 요소", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/dialog", note: "showModal과 닫는 방법" },
    { title: "MDN · Popover API", url: "https://developer.mozilla.org/en-US/docs/Web/API/Popover_API", note: "popover 속성의 동작 (영문)" },
    { title: "W3C · Accessible Name and Description Computation", url: "https://www.w3.org/TR/accname-1.2/", note: "이름을 정하는 순서 (영문)" },
  ],
});
