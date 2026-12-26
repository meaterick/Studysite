import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-disclosure-dialog";

export default defineLesson({
  id: "html-disclosure-dialog",
  title: "접는 글, 대화 상자, 버튼의 이름",
  tier: "supplement",
  requires: ["html-form-inputs"],
  goal: "펼치고 접는 영역, 대화 상자, 메뉴처럼 다른 내용 위에 표시되는 영역을 알맞은 HTML 요소와 속성으로 만든다. 아이콘만 있는 버튼에 스크린 리더가 읽을 이름을 지정한다.",
  why: "자주 묻는 질문, 삭제 확인 창, 정렬 메뉴는 많은 웹 페이지에서 쓰인다. 이를 `<div>`로 만들면 마우스 없이 키보드만 사용하는 사람은 열 수 없고, 스크린 리더는 버튼이라고 알려 주지 않는다. HTML이 제공하는 요소로 만들면 키보드로 열고 닫는 동작이 처음부터 갖추어져 있다.",
  body: md`
### 키보드와 초점

마우스를 사용하지 않는 사람은 Tab 키로 링크, 버튼, 입력 칸을 차례로 이동하고 엔터 키나 스페이스 키로 누른다. **초점(focus)**은 키보드 입력을 받을 요소로 지정된 상태이다. Tab 키를 누를 때마다 초점이 다음 요소로 옮겨지고, 브라우저는 초점이 있는 요소의 둘레에 선을 표시한다.

\`<button>\`에는 초점을 둘 수 있지만 \`<div>\`에는 둘 수 없다. 그래서 \`<div>\`로 만든 메뉴나 확인 창은 키보드로 열거나 닫을 수 없다. 이 레슨에서는 키보드 동작을 이미 갖춘 HTML 요소와 속성을 배운다.

### 펼치고 접는 영역: details

자주 묻는 질문처럼 제목만 먼저 보여 주고, 필요한 내용만 펼쳐 읽게 할 때가 있다. **\`<details>\`**는 내용을 펼치고 접을 수 있는 요소이다. 그 안의 \`<summary>\`는 항상 보이는 제목이며, 누를 때마다 나머지 내용이 펼쳐지거나 접힌다. JavaScript를 작성하지 않아도 마우스와 키보드로 모두 동작한다.

다음은 질문 두 개를 만드는 코드이다. 실행한 화면에서 두 번째 질문을 눌렀을 때 첫 번째 질문이 어떻게 되는지 확인한다.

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

두 번째 질문을 누르면 그 답이 펼쳐지고, 펼쳐져 있던 첫 번째 답은 접힌다. 이 동작은 다음 두 속성으로 정해진다.

- \`open\`: 처음부터 펼쳐진 상태로 표시한다. 이 코드에서는 첫 번째 질문에만 있다.
- \`name\`: 같은 값을 지정한 \`<details>\`는 한 번에 하나만 펼쳐진다. **하나를 펼치면 나머지는 접힌다.** \`name\`을 지정하지 않으면 여러 개를 함께 펼칠 수 있다.

접힌 내용은 눌러야 읽을 수 있다. 모든 사용자가 꼭 읽어야 하는 내용은 접어 두지 않는다.

### 대화 상자: dialog

게시글을 지우기 전에는 삭제해도 되는지 사용자에게 확인을 받아야 한다. 이때 사용자가 선택하기 전까지 페이지의 다른 버튼을 누르지 못하게 해야 한다. **\`<dialog>\`**는 이렇게 확인이나 입력을 요청하는 대화 상자를 만드는 요소이다. 처음에는 닫혀 있어 화면에 보이지 않으며, JavaScript로 연다.

다음 코드에서 "글 지우기"를 누르면 대화 상자가 열린다. "취소"나 "지우기"를 누르면 대화 상자가 닫히고, 누른 버튼의 값이 출력된다.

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

JavaScript 문법은 다른 분야에서 배우므로, 여기서는 각 부분이 하는 일만 확인한다. **이벤트(event)**는 버튼을 누르거나 대화 상자가 닫히는 것처럼 페이지에서 일어난 일을 말한다.

| 코드 | 하는 일 |
| --- | --- |
| \`document.querySelector("#confirm")\` | \`id\`가 \`confirm\`인 요소를 찾는다. \`const dialog =\`는 찾은 요소에 \`dialog\`라는 이름을 붙인다 |
| \`addEventListener("click", …)\` | 버튼을 누르는 이벤트가 일어날 때마다 \`…\`에 있는 코드를 실행한다 |
| \`dialog.showModal()\` | 대화 상자를 연다 |
| \`addEventListener("close", …)\` | 대화 상자가 닫힐 때마다 \`…\`에 있는 코드를 실행한다 |
| \`console.log(…)\` | 괄호 안의 값을 출력한다 |

대화 상자를 닫는 것은 \`<form method="dialog">\`이다. \`method="dialog"\`를 지정한 폼은 입력한 값을 서버로 보내지 않고 대화 상자를 닫는다. 이때 누른 버튼의 \`value\`가 \`dialog.returnValue\`에 저장된다. "취소"를 누르면 \`cancel\`이, "지우기"를 누르면 \`ok\`가 출력되는 이유이다.

\`aria-labelledby="confirm-title"\`은 \`id\`가 \`confirm-title\`인 제목을 이 대화 상자의 이름으로 지정한다. 대화 상자가 열리면 스크린 리더가 이 이름을 읽는다.

열려 있는 동안 바깥의 요소를 사용할 수 없는 대화 상자를 **모달 대화 상자(modal dialog)**라 한다. \`showModal()\`로 열면 브라우저가 다음 일을 처리한다.

- 초점을 대화 상자 안의 요소로 옮긴다. 대화 상자를 닫으면 초점은 열 때 사용한 버튼으로 돌아온다.
- 대화 상자 바깥의 요소는 누를 수 없고, Tab 키로 초점을 옮길 수도 없다.
- Esc 키를 누르면 대화 상자를 닫는다. 이때는 버튼을 누르지 않았으므로 \`returnValue\`가 바뀌지 않는다.
- 대화 상자를 다른 모든 요소보다 위에 표시한다. 겹친 요소 가운데 무엇을 위에 표시할지 정하는 CSS 속성인 \`z-index\`를 지정하지 않아도 된다.

### 메뉴와 도움말: popover

정렬 메뉴나 짧은 도움말은 바깥을 누르면 바로 닫히고, 열려 있는 동안에도 페이지의 다른 부분을 사용할 수 있어야 한다. **팝오버(popover)**는 이렇게 다른 내용 위에 잠시 표시되는 영역이다. 요소에 \`popover\` 속성을 지정하면 만들 수 있고, 처음에는 화면에 보이지 않는다.

여는 버튼에는 \`popovertarget\` 속성을 추가하고, 팝오버의 \`id\`를 값으로 지정한다. 다음 코드에서는 버튼의 \`popovertarget="menu"\`와 팝오버의 \`id="menu"\`가 같다. 그래서 "정렬" 버튼을 누를 때마다 팝오버가 열리거나 닫힌다.

\`\`\`html-run
<button popovertarget="menu">정렬</button>
<div id="menu" popover>
  <p>최신순 · 인기순 · 가격순</p>
</div>
\`\`\`

JavaScript를 작성하지 않아도 바깥을 누르거나 Esc 키를 누르면 닫힌다. \`popover\`에 값을 쓰지 않으면 \`popover="auto"\`와 같다. \`popover="manual"\`로 지정하면 바깥을 눌러도 닫히지 않는다. 팝오버는 기본으로 화면의 가운데에 표시되며, 버튼 옆에 표시하려면 CSS로 위치를 지정한다.

다음 표는 세 방법의 차이를 비교한 것이다. 바깥을 눌렀을 때의 동작과, 열려 있는 동안 페이지의 다른 부분을 사용할 수 있는지를 확인한다.

| 비교할 점 | \`<details>\` | \`popover\` | \`<dialog>\`와 \`showModal()\` |
| --- | --- | --- | --- |
| 알맞은 용도 | 자주 묻는 질문 | 메뉴, 도움말 | 삭제 확인, 로그인 |
| 열렸을 때의 위치 | 제목 아래에 펼쳐지고 다음 내용이 밀려난다 | 다른 내용 위에 표시된다 | 다른 내용 위에 표시된다 |
| 페이지의 다른 부분 | 사용할 수 있다 | 사용할 수 있다 | 사용할 수 없다 |
| 바깥을 누르면 | 닫히지 않는다 | 닫힌다 | 닫히지 않는다 |
| Esc 키를 누르면 | 닫히지 않는다 | 닫힌다 | 닫힌다 |
| 여는 데 필요한 JavaScript | 없다 | 없다 | 있다 |

### 버튼의 접근 가능한 이름

화면을 보는 사용자는 \`×\` 모양의 버튼이 닫기 버튼임을 안다. 화면을 보지 않는 사용자는 스크린 리더가 읽는 이름으로 버튼이 하는 일을 안다. **접근 가능한 이름(accessible name)**은 스크린 리더가 요소를 알릴 때 읽는 이름이다. 버튼의 이름은 다음 순서로 찾으며, 먼저 찾은 것을 사용한다.

1. \`aria-labelledby\`에 지정한 \`id\`를 가진 요소의 텍스트
2. \`aria-label\`의 값
3. 버튼 안의 텍스트와 이미지의 \`alt\`
4. \`title\` 속성의 값

\`aria-\`로 시작하는 속성은 스크린 리더에 요소의 이름이나 상태를 알리며, 화면의 모양은 바꾸지 않는다. 다음 표는 버튼 네 개의 이름을 이 순서에 따라 정한 결과이다. 마지막 버튼의 \`<svg>\`는 아이콘 같은 그림을 HTML 안에 직접 작성하는 요소이다.

| 버튼 | 이름 | 이유 |
| --- | --- | --- |
| \`<button>저장</button>\` | 저장 | 버튼 안의 텍스트를 사용한다 |
| \`<button><img src="cart.png" alt="장바구니"></button>\` | 장바구니 | 이미지의 \`alt\`를 사용한다 |
| \`<button aria-label="닫기">×</button>\` | 닫기 | \`aria-label\`을 버튼 안의 \`×\`보다 먼저 찾는다 |
| \`<button><svg>…</svg></button>\` | 없음 | 네 가지 가운데 아무것도 없다 |

아이콘만 있는 버튼은 이름이 없거나, \`×\`처럼 기호의 이름만 읽혀 무엇을 하는 버튼인지 알 수 없다. 다음 두 방법 가운데 하나로 이름을 지정한다.

\`\`\`html
<button aria-label="닫기">×</button>

<button>
  <svg aria-hidden="true" width="16" height="16">…</svg>
  <span class="sr-only">장바구니에 담기</span>
</button>
\`\`\`

- 첫 번째 버튼은 \`aria-label\`에 이름을 지정한다. 아이콘이 문자 하나일 때 간단하다.
- 두 번째 버튼은 이름이 될 텍스트를 버튼 안에 작성하고 화면에서만 숨긴다. \`sr-only\`는 이렇게 숨기는 CSS 규칙에 흔히 붙이는 클래스 이름이며, 그 규칙은 직접 작성해야 한다. \`display: none\`으로 숨기면 스크린 리더도 읽지 않는다.
- \`aria-hidden="true"\`는 스크린 리더가 그 요소를 읽지 않게 한다. 이름을 따로 지정했으므로 아이콘은 읽을 필요가 없다.

텍스트가 이미 있는 버튼에는 \`aria-label\`을 지정하지 않는다. \`aria-label\`이 먼저 쓰이므로 화면에 보이는 텍스트와 스크린 리더가 읽는 이름이 달라진다.

:::warn 흔한 오해: \`role="button"\`을 지정하면 \`div\`도 버튼이 된다
\`role\`은 요소의 종류를 스크린 리더에 알리는 속성이다. \`role="button"\`을 지정하면 스크린 리더는 버튼이라고 읽지만, 초점을 두거나 엔터 키와 스페이스 키로 누르는 동작은 추가되지 않는다. 이 동작을 모두 JavaScript로 작성해야 하므로 처음부터 \`<button>\`을 사용한다. 알맞은 HTML 요소가 있으면 다른 요소에 \`role\`을 지정해 대신하지 않는 것이 원칙이다.
:::

초점이 이동하는 순서와 초점을 관리하는 방법은 [[lesson:keyboard-accessibility]]에서 자세히 다룬다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`<div class=\"modal\">`에 `z-index: 9999`를 지정해 삭제 확인 창을 만들었다. 그런데 이 창이 열려 있는 동안 Tab 키를 누르면 창에 가려진 뒤쪽 페이지의 링크로 초점이 이동한다. 그 이유와, `<dialog>`를 `showModal()`로 열도록 바꾸면 달라지는 점을 쓰라.",
      answer: md`
\`z-index\`는 겹친 요소 가운데 무엇을 위에 표시할지만 정한다. 뒤쪽 페이지의 링크와 버튼은 가려졌을 뿐 계속 사용할 수 있는 상태이다. 그래서 Tab 키를 누르면 가려진 링크로 초점이 이동하고, 엔터 키를 누르면 보이지 않는 링크가 열린다.

\`<dialog>\`를 \`showModal()\`로 열면 대화 상자 바깥의 요소를 누르거나 초점을 둘 수 없다. 열릴 때 초점이 대화 상자 안으로 이동하고, Tab 키를 눌러도 뒤쪽 페이지의 링크로 이동하지 않는다. Esc 키로 닫을 수 있으며, 닫으면 초점이 열 때 사용한 버튼으로 돌아온다. 항상 다른 요소보다 위에 표시되므로 \`z-index\`도 필요 없다.
`,
      keyPoints: [
        "`z-index`는 겹친 요소가 표시되는 순서만 정하므로 뒤쪽의 링크를 계속 사용할 수 있다고 썼다.",
        "`showModal()`로 열면 바깥의 요소를 사용할 수 없고 초점이 대화 상자 안에 있다고 썼다.",
        "Esc 키로 닫을 수 있다는 점이나, 닫으면 초점이 열 때 사용한 버튼으로 돌아온다는 점을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "자주 묻는 질문 네 개를 각각 `<details>`로 만들었다. 한 번에 하나만 펼쳐지게 하는 방법은?",
      choices: [
        "네 개에 같은 `name`을 지정한다.",
        "네 개에 같은 `id`를 지정한다.",
        "첫 번째에만 `open`을 지정한다.",
        "네 개를 `<dialog>` 안에 넣는다.",
      ],
      answer: 0,
      explanation: "같은 `name`을 지정한 `<details>`는 하나를 펼치면 나머지가 접힌다. `id`는 한 페이지에서 요소 하나에만 쓰는 이름이므로 네 개에 같은 값을 지정하면 안 된다. `open`은 처음에 펼쳐진 상태로 표시할 뿐, 다른 것을 펼쳐도 접히지 않는다. `<dialog>`는 대화 상자를 만드는 요소이며 안에 있는 `<details>`의 동작을 바꾸지 않는다.",
    },
    {
      key: "c2",
      question: "스크린 리더는 버튼의 이름을 읽고 이어서 \"버튼\"이라고 읽는다. `<button aria-label=\"닫기\">취소</button>`은 어떻게 읽는가?",
      choices: ["취소, 버튼", "취소 닫기, 버튼", "닫기, 버튼", "이름 없는 버튼"],
      answer: 2,
      explanation: "접근 가능한 이름을 정할 때 `aria-label`을 버튼 안의 텍스트보다 먼저 찾는다. 그래서 이름은 \"닫기\"이고, 안의 텍스트 \"취소\"는 읽지 않는다. 두 값을 이어서 읽지도 않는다. 화면에는 \"취소\"가 보이는데 다른 이름으로 읽히므로, 텍스트가 있는 버튼에는 `aria-label`을 지정하지 않는다.",
    },
    {
      key: "c3",
      question: "상품의 정렬 방법을 선택하는 작은 메뉴를 만든다. 메뉴의 바깥을 누르면 닫히고, 메뉴가 열려 있는 동안에도 페이지의 다른 부분을 사용할 수 있어야 한다. 알맞은 방법은?",
      choices: ["`dialog.showModal()`", "`<details>`에 `z-index`", "`alert()`", "`popover` 속성"],
      answer: 3,
      explanation: "`popover` 속성을 지정한 요소는 바깥을 누르거나 Esc 키를 누르면 닫히고, 페이지의 다른 부분도 계속 사용할 수 있다. `dialog.showModal()`로 열면 대화 상자 바깥을 사용할 수 없다. `<details>`는 바깥을 눌러도 닫히지 않으며, `z-index`는 겹치는 순서만 정한다. `alert()`는 메시지와 확인 버튼만 있는 창을 표시하는 JavaScript 함수여서 메뉴를 만들 수 없다.",
    },
    {
      key: "c4",
      question: "`<div role=\"button\" onclick=\"save()\">저장</div>`은 누르면 `save` 함수를 호출하도록 만든 코드이다. 이 코드의 문제는?",
      choices: [
        "스크린 리더가 버튼으로 읽지 못한다.",
        "키보드로 초점을 두거나 누를 수 없다.",
        "마우스로 눌러도 실행되지 않는다.",
        "`div`에는 텍스트를 입력할 수 없다.",
      ],
      answer: 1,
      explanation: "`role=\"button\"`은 요소가 버튼이라고 스크린 리더에 알리기만 한다. 초점을 두거나 엔터 키와 스페이스 키로 누르는 동작은 추가되지 않으므로, 키보드만 사용하는 사람은 저장할 수 없다. `role`이 있으므로 스크린 리더는 버튼으로 읽는다. `onclick`에 지정한 코드는 마우스로 누르면 실행되고, `<div>`에는 텍스트를 입력할 수 있다.",
    },
  ],
  references: [
    { title: "MDN · <dialog> 요소", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/dialog", note: "showModal과 닫는 방법" },
    { title: "MDN · Popover API", url: "https://developer.mozilla.org/en-US/docs/Web/API/Popover_API", note: "popover 속성의 동작 (영문)" },
    { title: "W3C · Accessible Name and Description Computation", url: "https://www.w3.org/TR/accname-1.2/", note: "접근 가능한 이름을 정하는 순서 (영문)" },
  ],
});
