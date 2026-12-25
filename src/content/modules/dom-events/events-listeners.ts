import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/events-listeners";

export default defineLesson({
  id: "events-listeners",
  title: "이벤트 처리",
  tier: "core",
  requires: ["dom-select-update"],
  goal: "클릭·입력·키 이벤트에 함수를 연결하고, 이벤트 객체에서 필요한 값을 읽어 상태와 화면을 함께 바꾼다.",
  why: "좋아요 버튼은 누를 때마다 숫자가 오르고, 다시 누르면 내려가야 한다. 언제 누를지 모르는 일을 기다렸다가 처리하는 방법이 이벤트다.",
  body: md`
### 기다렸다가 부르기

스크립트는 위에서 아래로 한 번 실행되고 끝난다. 그 뒤에 일어나는 클릭과 입력은 **이벤트**로 알려 준다. \`addEventListener(종류, 함수)\`로 등록해 두면, 그 일이 일어날 때마다 브라우저가 함수를 부른다.

\`\`\`html-run
<button id="like" aria-pressed="false">좋아요 <span>12</span></button>

<script>
  let count = 12;
  let liked = false;                       // 화면이 아니라 변수에 상태를 둔다

  const button = document.querySelector("#like");
  button.addEventListener("click", () => {
    liked = !liked;
    count += liked ? 1 : -1;
    button.querySelector("span").textContent = count;
    button.setAttribute("aria-pressed", liked);   // 눌린 상태를 낭독기에도 알린다
  });
</script>
\`\`\`

함수를 등록하는 줄은 한 번만 실행하고, 그 안의 코드는 누를 때마다 실행한다. \`count\`와 \`liked\`는 등록한 함수의 바깥에 있으므로 다음에 누를 때까지 값이 남는다.

:::warn 흔한 실수: 함수 안에서 상태를 만든다
\`let liked = false;\`를 등록한 함수 안에 두면 누를 때마다 다시 \`false\`에서 시작한다. 그러면 언제 눌러도 결과가 같다. 다음까지 기억할 값은 **함수 밖에** 둔다.
:::

### 이벤트 객체

등록한 함수는 무슨 일이 있었는지 담은 객체를 받는다.

| 이벤트 | 일어나는 때 | 주로 읽는 값 |
| --- | --- | --- |
| \`click\` | 누르거나, 버튼에서 Enter·Space를 누를 때 | \`event.target\`: 실제로 누른 요소 |
| \`input\` | 입력 칸의 값이 바뀔 때마다 | \`event.target.value\` |
| \`change\` | 값을 정하고 칸을 떠날 때, 선택 상자를 바꿀 때 | \`event.target.value\`, 체크 상자는 \`.checked\` |
| \`submit\` | 폼을 제출할 때 | \`event.preventDefault()\`를 부른다 |
| \`keydown\` | 키를 누를 때 | \`event.key\`(\`"Enter"\`, \`"Escape"\`, \`"a"\`) |

\`\`\`html-run
<label>닉네임 <input id="nick" maxlength="10"></label>
<p id="left">10자 남음</p>

<script>
  const nick = document.querySelector("#nick");
  const left = document.querySelector("#left");

  nick.addEventListener("input", (event) => {
    const rest = 10 - event.target.value.length;
    left.textContent = \`\${rest}자 남음\`;
    left.style.color = rest <= 2 ? "firebrick" : "";
  });
</script>
\`\`\`

입력하는 동안 바로 보여 줄 때는 \`input\`, 다 쓴 뒤 한 번만 처리할 때는 \`change\`를 쓴다.

### 브라우저가 하던 일 막기

링크를 누르면 이동하고, 폼을 제출하면 페이지를 새로 받는 것은 브라우저가 원래 하는 일이다. 스크립트로 대신 처리하려면 \`event.preventDefault()\`를 부른다. 함수가 끝나기 전에 불러야 하므로 **맨 앞에** 적는다.

\`\`\`js
form.addEventListener("submit", (event) => {
  event.preventDefault();      // 페이지를 새로 받지 않는다
  // 입력값을 읽어 처리한다
});
\`\`\`

### 등록을 되돌리기

- 한 번만 필요하면 \`addEventListener("click", save, { once: true })\`로 등록한다.
- \`removeEventListener("click", save)\`는 **등록할 때 넘긴 바로 그 함수**를 뺀다. \`() => save()\`처럼 새로 만든 함수를 넘기면 다른 함수라서 빠지지 않는다.
- 같은 요소에 여러 함수를 등록할 수 있고, 등록한 순서로 모두 부른다. \`button.onclick = f\`는 하나만 담으므로 앞의 것을 덮어쓴다.

### 상태를 바꾸고, 화면을 맞춘다

화면이 복잡해져도 처리하는 순서는 같다.

1. 이벤트에서 필요한 값을 읽는다.
2. 변수에 담긴 **상태**를 바꾼다.
3. 상태에 맞게 화면을 고친다.

3번을 함수 하나(\`render\`)로 묶으면 이벤트가 여러 개여도 화면을 고치는 코드는 한 곳에만 있다. 실습에서 이 모양으로 쓴다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "버튼을 흉내 낸 코드입니다. 출력되는 한 줄을 적으십시오.",
      code: js`
const listeners = [];
const on = (fn) => listeners.push(fn);
const click = () => { for (const fn of listeners) fn(); };

let total = 0;
on(() => { total += 1; });
on(() => {
  let extra = 0;
  extra += 10;
  total += extra;
});

click();
click();
console.log(listeners.length, total);
`,
      expected: "2 22",
      explanation: "두 번 누르면 등록된 함수 두 개가 두 번씩 실행된다. `extra`는 부를 때마다 0에서 시작하므로 늘 10이다. 한 번에 11씩 늘어 22가 된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "팝업을 열 때마다 `document.addEventListener(\"keydown\", …)`로 Esc 키 처리를 등록한다. 팝업을 다섯 번 열고 닫은 뒤 Esc를 한 번 누르면 어떤 일이 생기는지 쓰고, 고치는 방법을 두 가지 쓰라.",
      answer: md`
등록한 함수가 지워지지 않았으므로 다섯 개가 모두 실행된다. 닫기 처리가 다섯 번 일어나고, 닫을 때 저장이나 기록을 한다면 그것도 다섯 번 된다.

첫째, 닫을 때 \`document.removeEventListener("keydown", onKey)\`로 등록할 때와 같은 함수를 뺀다. 이름을 붙여 두어야 뺄 수 있다. 둘째, 페이지가 열릴 때 한 번만 등록해 두고, 함수 안에서 팝업이 열려 있는지 확인해 열려 있을 때만 닫는다.
`,
      keyPoints: [
        "등록이 쌓여 여러 번 실행된다고 설명했다.",
        "같은 함수를 넘겨 `removeEventListener`로 뺀다고 썼다.",
        "한 번만 등록하고 상태를 확인하는 방법 등 다른 해결을 하나 더 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`button.addEventListener(\"click\", save());`라고 적었더니 화면을 열자마자 저장되고, 눌러도 아무 일이 없다. 알맞은 수정은?",
      choices: [
        '`button.addEventListener("click", save);`',
        '`button.addEventListener("click", return save);`',
        '`button.addEventListener("click()", save);`',
        '`button.addEventListener("click", "save");`',
      ],
      answer: 0,
      explanation: "괄호를 붙이면 지금 실행하고 결과를 넘긴다. 함수 자체를 넘겨야 누를 때 부른다. 종류의 이름에는 괄호를 붙이지 않고, 문자열은 함수로 부르지 않는다.",
    },
    {
      key: "c2",
      question: "검색 칸에 글자를 칠 때마다 결과를 바로 보여 주려고 한다. 알맞은 이벤트는?",
      choices: ["`change`", "`submit`", "`input`", "`click`"],
      answer: 2,
      explanation: "`input`은 값이 바뀔 때마다 일어난다. `change`는 칸을 떠나거나 Enter를 눌러 값을 정한 뒤에 일어난다. 붙여넣기나 음성 입력도 `input`으로 잡힌다.",
    },
    {
      key: "c3",
      question: "`button.addEventListener(\"click\", () => save());`로 등록했다. `button.removeEventListener(\"click\", () => save());`를 부르면?",
      choices: [
        "등록이 풀려 눌러도 저장되지 않는다.",
        "새로 만든 함수라서 등록이 그대로 남는다.",
        "`save` 함수가 지워져 오류가 난다.",
        "`save`가 한 번 실행된 뒤 풀린다.",
      ],
      answer: 1,
      explanation: "화살표 함수를 적을 때마다 새 함수가 만들어진다. 두 함수는 내용이 같아도 서로 다르다. 변수에 담아 등록과 해제에 같은 함수를 넘긴다.",
    },
    {
      key: "c4",
      question: "`submit` 이벤트에서 `event.preventDefault()`를 부르지 않으면 일어나는 일은?",
      choices: [
        "입력값이 저절로 지워지고 화면은 그대로다.",
        "등록한 함수가 실행되지 않는다.",
        "이벤트가 끝없이 되풀이된다.",
        "브라우저가 폼을 보내고 페이지를 새로 받는다.",
      ],
      answer: 3,
      explanation: "등록한 함수는 실행되지만, 끝나자마자 페이지가 새로 열려 화면과 변수가 처음으로 돌아간다. 결과가 잠깐 보였다 사라지면 이 경우를 의심한다.",
    },
    {
      key: "c5",
      question: "좋아요 버튼의 함수가 `const n = Number(span.textContent) + 1; span.textContent = n;`이다. 숫자를 `1,200`처럼 쉼표를 넣어 보여 주기로 하자 `NaN`이 나왔다. 알맞은 해결은?",
      choices: [
        "쉼표를 빈칸으로 바꾸어 보여 준다.",
        "수를 변수에 두고, 화면에는 그 수를 꾸며 보여 주기만 한다.",
        "`span`을 `input`으로 바꾸어 `value`를 읽는다.",
        "NaN이면 0으로 바꾸어 이어서 센다.",
      ],
      answer: 1,
      explanation: "화면의 글은 보여 주기 위한 모양이라 언제든 바뀐다. 상태를 변수에 두면 표시 방법과 관계없이 계산이 맞는다. 0으로 바꾸면 지금까지 센 수를 잃는다.",
    },
  ],
  references: [
    { title: "MDN · 이벤트 소개", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Events", note: "이벤트를 등록하고 이벤트 객체를 쓰는 입문 글" },
    { title: "MDN · EventTarget: addEventListener()", url: "https://developer.mozilla.org/ko/docs/Web/API/EventTarget/addEventListener", note: "once 같은 설정과 해제의 규칙" },
    { title: "MDN · Event: preventDefault()", url: "https://developer.mozilla.org/ko/docs/Web/API/Event/preventDefault", note: "브라우저의 기본 동작 막기" },
  ],
});
