import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/keyboard-accessibility";

export default defineLesson({
  id: "keyboard-accessibility",
  title: "키보드와 접근성",
  tier: "supplement",
  requires: ["list-rendering-delegation", "html-structure-semantics"],
  goal: "마우스 없이도 쓸 수 있도록 초점의 이동과 키 처리를 정하고, 열림과 선택의 상태를 aria 속성으로 알린다.",
  why: "손목을 다쳐 마우스를 못 쓰는 동안, 화면을 보지 못하는 사람이 낭독기로, 밝은 햇빛 아래에서 — 같은 화면을 쓰는 방법은 여러 가지다. 초점이 사라지는 메뉴는 그 모두를 막는다.",
  body: md`
### 초점: 지금 키를 받는 요소

Tab 키를 누르면 링크, 버튼, 입력 칸으로 차례로 **초점**이 옮겨 간다. Enter와 Space는 초점이 있는 요소에서 동작한다. 순서는 HTML에 적힌 순서다. CSS로 자리를 바꾸어도 초점의 순서는 바뀌지 않으므로, 읽는 순서대로 HTML을 적는다.

| 적는 것 | 뜻 |
| --- | --- |
| \`<button>\`, \`<a href>\`, \`<input>\` | 처음부터 초점을 받고 키로 눌린다 |
| \`tabindex="0"\` | 원래 초점을 받지 않는 요소도 Tab 순서에 넣는다 |
| \`tabindex="-1"\` | Tab으로는 가지 않지만 \`el.focus()\`로 옮길 수 있다 |
| \`tabindex="3"\`처럼 양수 | 순서가 뒤섞인다. 쓰지 않는다 |

\`<div>\`에 \`click\`을 붙여 버튼처럼 쓰면 초점도 받지 못하고 Enter로도 눌리지 않는다. 대부분의 문제는 **알맞은 태그를 쓰는 것**만으로 사라진다.

초점이 있는 곳에는 테두리가 보인다. \`outline: none\`으로 지우면 키보드를 쓰는 사람은 자기가 어디에 있는지 알 수 없다. 모양을 바꾸고 싶으면 지우지 말고 \`:focus-visible\`에 새 모양을 적는다. 이 선택자는 키보드로 옮겼을 때 주로 적용된다.

### 열고 닫는 것

펼쳐지는 메뉴와 질문 목록은 버튼 하나와 숨겨 둔 내용으로 만든다.

\`\`\`html-run
<button id="more" aria-expanded="false" aria-controls="panel">배송 안내</button>
<div id="panel" hidden>
  <p>오후 2시 전에 주문하면 오늘 보냅니다.</p>
</div>

<script>
  const more = document.querySelector("#more");
  const panel = document.querySelector("#panel");
  more.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    more.setAttribute("aria-expanded", !panel.hidden);   // 낭독기: "펼쳐짐", "접힘"
  });
</script>
\`\`\`

- \`hidden\`인 내용은 보이지도 않고 초점도 받지 않는다. \`opacity: 0\`으로만 숨기면 보이지 않는 링크에 초점이 간다.
- \`aria-expanded\`는 상태를 알릴 뿐 화면을 바꾸지 않는다. 화면과 함께 바꾸어야 맞는다.
- 메뉴를 \`Escape\`로 닫을 때는 초점을 **열었던 버튼으로 돌려준다.** 숨겨진 요소에 초점이 있으면 초점이 문서의 처음으로 사라진다.

:::warn 흔한 오해: aria 속성을 많이 적을수록 접근성이 좋아진다
aria 속성은 낭독기에 약속을 하는 것이다. \`role="button"\`이라고 적으면 Enter와 Space로 눌려야 하고, \`role="tab"\`이라고 적으면 화살표로 옮겨져야 한다. 동작을 만들지 않고 이름만 적으면 없는 것보다 나쁘다. 먼저 HTML 태그로 해결하고, 태그에 없는 상태만 aria로 알린다.
:::

### 묶음 안에서는 화살표로

탭 목록이나 도구 막대처럼 비슷한 버튼이 모인 곳에 Tab으로 하나씩 들어가면 지나가기가 오래 걸린다. 묶음에는 Tab으로 **한 번만** 들어가고, 안에서는 화살표로 옮긴다. 지금 고른 것만 \`tabindex="0"\`, 나머지는 \`-1\`로 두면 된다.

| 키 | 탭 목록에서 하는 일 |
| --- | --- |
| Tab | 고른 탭으로 들어오고, 다시 누르면 내용으로 나간다 |
| 오른쪽·왼쪽 화살표 | 다음·이전 탭으로 옮기고 고른다. 끝에서는 반대쪽 끝으로 간다 |
| Home·End | 첫 탭·마지막 탭 |

위젯마다 약속된 키는 W3C의 [WAI-ARIA 작성 안내](https://www.w3.org/WAI/ARIA/apg/patterns/)에 정리되어 있다. 화면을 덮는 대화 상자는 \`<dialog>\`의 \`showModal()\`이 초점을 가두고 Escape로 닫는 일까지 해 준다.

### 바뀐 것 알리기

화면의 한쪽에서 글이 바뀌어도 낭독기 사용자는 모른다. \`role="status"\`를 적은 요소는 글이 바뀔 때 낭독기가 읽어 준다. "저장했습니다"처럼 짧은 안내에 쓴다. 요소는 처음부터 문서에 있어야 하고, 글만 나중에 바꾼다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "탭 네 개에서 화살표로 옮긴 번호를 구합니다. 출력되는 한 줄을 적으십시오.",
      code: js`
const move = (now, step, count) => (now + step + count) % count;

console.log(move(0, 1, 4), move(3, 1, 4), move(0, -1, 4), move(2, -1, 4));
`,
      expected: "1 0 3 1",
      explanation: "더한 뒤 개수로 나눈 나머지를 구하면 끝에서 처음으로 돌아간다. 왼쪽으로 옮기면 음수가 될 수 있어 `count`를 먼저 더한다. 0에서 왼쪽은 마지막인 3이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "마우스를 쓰지 않고 쇼핑몰에서 상품을 골라 결제하려고 한다. 화면을 직접 점검할 때 확인할 것을 네 가지 쓰고, 각각 무엇이 되어야 하는지 쓰라.",
      answer: md`
- Tab만으로 메뉴, 상품, 담기 버튼, 결제까지 갈 수 있어야 한다.
- 지금 초점이 어디에 있는지 눈에 보여야 한다. 테두리가 지워져 있으면 안 된다.
- 버튼과 메뉴가 Enter와 Space로 눌리고, 펼친 메뉴와 대화 상자는 Escape로 닫혀야 한다. 닫으면 초점이 열었던 버튼으로 돌아온다.
- 숨겨진 내용으로 초점이 들어가지 않아야 한다. 초점의 순서는 화면을 읽는 순서와 같아야 한다.
`,
      keyPoints: [
        "Tab으로 모든 기능에 닿는지 확인한다고 썼다.",
        "초점의 위치가 보이는지 확인한다고 썼다.",
        "Enter·Space·Escape의 동작을 확인한다고 썼다.",
        "초점의 순서나 돌아올 자리를 확인한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`<div class=\"btn\" onclick=\"save()\">저장</div>`를 고치는 가장 간단하고 확실한 방법은?",
      choices: [
        '`<button onclick="save()">`로 바꾼다.',
        '`role="button"`만 덧붙인다.',
        '`tabindex="1"`을 붙인다.',
        "`cursor: pointer`를 준다.",
      ],
      answer: 0,
      explanation: "`button`은 초점, Enter와 Space, 낭독기의 '버튼' 안내를 모두 갖추고 있다. `role`만 적으면 버튼이라고 읽히지만 키로 눌리지 않는다. `tabindex`에 양수를 쓰면 순서가 뒤섞인다.",
    },
    {
      key: "c2",
      question: "메뉴를 Escape로 닫은 뒤 Tab을 눌렀더니 페이지의 맨 위로 갔다. 원인은?",
      choices: [
        "`aria-expanded`를 `false`로 바꾸지 않았다.",
        "메뉴에 `tabindex=\"0\"`이 없었다.",
        "초점이 있던 요소를 숨기면서 초점을 옮겨 주지 않았다.",
        "Escape에서 `preventDefault`를 부르지 않았다.",
      ],
      answer: 2,
      explanation: "초점이 있던 요소가 사라지면 초점을 잃는다. 닫을 때 열었던 버튼에 `focus()`를 부른다. `aria-expanded`는 알림일 뿐 초점을 옮기지 않는다.",
    },
    {
      key: "c3",
      question: "탭이 다섯 개인 탭 목록에서 지금 고른 탭만 `tabindex=\"0\"`이고 나머지는 `-1`이다. Tab 키를 누르면?",
      choices: [
        "다섯 탭을 차례로 모두 거친다.",
        "언제나 첫째 탭으로 간다.",
        "탭 목록을 건너뛰고 내용으로 간다.",
        "고른 탭으로 들어오고, 다시 누르면 목록을 나간다.",
      ],
      answer: 3,
      explanation: "0인 것은 고른 탭 하나이므로 Tab이 한 번만 멈춘다. 나머지는 화살표로 옮긴다. 모두 -1이면 목록에 들어올 수 없게 된다.",
    },
    {
      key: "c4",
      question: "디자이너가 초점 테두리가 보기 싫다고 한다. 알맞은 대답은?",
      choices: [
        "`* { outline: none; }`으로 모두 지운다.",
        "`:focus-visible`에 디자인에 맞는 새 테두리를 정한다.",
        "초점을 받지 않게 모든 버튼에 `tabindex=\"-1\"`을 준다.",
        "테두리의 색을 배경과 똑같이 맞춘다.",
      ],
      answer: 1,
      explanation: "초점이 있는 곳은 반드시 보여야 한다. 모양은 바꿀 수 있다. 나머지는 모두 키보드로 쓰는 사람이 자기 위치를 알 수 없게 만든다.",
    },
  ],
  references: [
    { title: "MDN · 접근 가능한 HTML: 좋은 기본기", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Accessibility/HTML", note: "알맞은 태그와 키보드 사용" },
    { title: "W3C · ARIA Authoring Practices Guide (영문)", url: "https://www.w3.org/WAI/ARIA/apg/", note: "위젯마다 약속된 키와 속성(영문)" },
    { title: "MDN · tabindex", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Global_attributes/tabindex", note: "0, -1, 양수의 차이" },
  ],
});
