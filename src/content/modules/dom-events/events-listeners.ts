import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/events-listeners";

export default defineLesson({
  id: "events-listeners",
  title: "이벤트 처리",
  tier: "core",
  requires: ["dom-select-update"],
  goal: "버튼 누르기, 글자 입력, 키 누르기가 일어날 때 실행할 함수를 등록한다. 이벤트 객체에서 필요한 값을 읽어 변수와 화면을 함께 바꾼다.",
  why: "좋아요 버튼은 한 번 누르면 숫자가 1 늘고, 다시 누르면 1 줄어야 한다. 그런데 사용자가 버튼을 언제 누를지는 코드를 작성할 때 알 수 없다. 이 레슨에서는 버튼을 누르거나 글자를 입력한 순간에 미리 정해 둔 코드가 실행되게 하는 방법을 배운다.",
  body: md`
### 이벤트가 발생하면 함수를 실행한다

스크립트는 위에서 아래로 한 번 실행되고 끝난다. 사용자는 그 뒤에 버튼을 누르거나 글자를 입력한다. 이때 실행할 코드는 함수로 만들어 브라우저에 미리 등록해 둔다.

**이벤트(event)**는 버튼 누르기, 글자 입력처럼 브라우저에서 일어난 일을 알리는 신호다. 특정 이벤트가 발생했을 때 실행하도록 요소에 등록한 함수를 **이벤트 리스너(event listener)**라 한다. 등록할 때는 \`addEventListener(이벤트 종류, 함수)\`를 호출한다.

\`\`\`js
button.addEventListener("click", save);
\`\`\`

이 코드는 변수 \`button\`에 저장된 버튼 요소에 \`click\` 이벤트가 발생하면 함수 \`save\`를 실행하도록 등록한다. \`save\` 뒤에는 괄호를 붙이지 않는다. \`save\`는 함수 자체를 가리키지만, \`save()\`는 함수를 그 자리에서 바로 호출한다는 뜻이다.

다음은 좋아요 버튼이다. 버튼을 여러 번 눌러 숫자가 12와 13 사이에서 바뀌는지 확인한다.

\`\`\`html-run
<button id="like" aria-pressed="false">좋아요 <span>12</span></button>

<script>
  let count = 12;       // 좋아요 수
  let liked = false;    // 좋아요를 눌렀는지 여부

  const button = document.querySelector("#like");
  button.addEventListener("click", () => {
    liked = !liked;
    count += liked ? 1 : -1;
    button.querySelector("span").textContent = count;
    button.setAttribute("aria-pressed", liked);
  });
</script>
\`\`\`

코드에 나온 표기의 뜻은 다음과 같다.

| 코드 | 뜻 |
| --- | --- |
| \`() => { … }\` | 이름 없이 만든 함수(화살표 함수). 여기서는 버튼을 누를 때 중괄호 안의 코드가 실행된다 |
| \`liked = !liked\` | \`!\`는 참과 거짓을 반대로 바꾼다. \`false\`이면 \`true\`를, \`true\`이면 \`false\`를 저장한다 |
| \`liked ? 1 : -1\` | \`liked\`가 \`true\`이면 1, \`false\`이면 -1 |
| \`count += 값\` | \`count\`에 값을 더해 다시 \`count\`에 저장한다 |
| \`setAttribute(이름, 값)\` | 요소의 HTML 속성을 지정한 값으로 바꾼다 |
| \`aria-pressed\` | 버튼이 눌린 상태인지 알리는 HTML 속성. 화면의 내용을 음성으로 읽어 주는 프로그램인 **스크린 리더(screen reader)**가 이 값을 읽는다 |

버튼을 두 번 누르면 값은 다음과 같이 바뀐다.

| 시점 | \`liked\` | \`count\` | 화면 |
| --- | --- | --- | --- |
| 처음 | \`false\` | 12 | 좋아요 12 |
| 한 번 누른 뒤 | \`true\` | 12 + 1 = 13 | 좋아요 13 |
| 두 번 누른 뒤 | \`false\` | 13 - 1 = 12 | 좋아요 12 |

\`addEventListener\`를 호출하는 코드는 페이지를 열 때 한 번만 실행된다. 등록한 함수 안의 코드는 버튼을 누를 때마다 실행된다. \`count\`와 \`liked\`는 함수 바깥에서 선언했으므로(\`let\`으로 만들었으므로) 함수가 끝나도 값이 남아 있고, 다음에 누를 때 그 값을 이어서 쓴다.

이 두 변수처럼 시간이 지나면서 바뀌고 화면에 표시되는 데이터를 **상태(state)**라 한다.

:::warn 흔한 실수: 상태를 함수 안에서 선언한다
\`let liked = false;\`를 등록한 함수 안에 작성하면 버튼을 누를 때마다 \`liked\`가 새로 만들어져 \`false\`에서 시작한다. 그러면 \`!liked\`는 항상 \`true\`이므로 숫자가 늘기만 하고 줄지 않는다. 다음에 누를 때까지 유지할 값은 **함수 바깥에** 선언한다.
:::

### 이벤트 객체에서 값을 읽는다

무엇을 입력했는지, 어떤 키를 눌렀는지는 이벤트가 발생해야 알 수 있다. 브라우저는 이벤트 리스너를 호출할 때 이 정보를 담은 객체를 인자(함수에 전달하는 값)로 전달한다. 이 객체를 **이벤트 객체(event object)**라 한다. \`(event) => { … }\`처럼 매개변수(전달받은 값을 저장하는 변수)를 하나 두면 \`event\`라는 이름으로 이 객체를 사용할 수 있다.

다음 표는 자주 쓰는 이벤트가 언제 발생하는지, 그때 이벤트 객체에서 무엇을 사용하는지 정리한 것이다. \`event.target\`은 이벤트가 발생한 요소다.

| 이벤트 | 발생하는 때 | 주로 사용하는 것 |
| --- | --- | --- |
| \`click\` | 요소를 누를 때. 버튼은 키보드의 Enter나 Space로 눌러도 발생한다 | \`event.target\`: 실제로 누른 요소 |
| \`input\` | 입력 칸의 값이 바뀔 때마다 | \`event.target.value\`: 입력 칸의 현재 값 |
| \`change\` | 값을 바꾼 뒤 Enter를 누르거나 입력 칸을 벗어날 때, 선택 상자나 체크박스의 선택을 바꿀 때 | \`event.target.value\`. 체크박스는 \`event.target.checked\`(체크했으면 \`true\`) |
| \`submit\` | 입력 칸과 버튼을 묶은 \`<form>\` 요소, 곧 폼을 제출할 때 | \`event.preventDefault()\`: 다음 절에서 설명한다 |
| \`keydown\` | 키를 누를 때 | \`event.key\`: 누른 키의 이름(\`"Enter"\`, \`"a"\`). Esc 키는 \`"Escape"\`다 |

다음은 닉네임을 입력하는 동안 남은 글자 수를 표시하는 화면이다. HTML 속성 \`maxlength="10"\`은 10자까지만 입력할 수 있게 한다. 글자를 입력할 때마다 아래의 숫자가 바뀌는지, 2자 이하가 남으면 글자색이 바뀌는지 확인한다.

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

\`민지\`를 입력하면 \`event.target.value\`는 \`"민지"\`이고, 문자열의 길이를 뜻하는 \`.length\`는 2다. 따라서 \`rest\`는 10 - 2 = 8이 되고 화면에 \`8자 남음\`이 표시된다. 백틱(\`\` \` \`\`)으로 감싼 문자열에서 \`\${rest}\`는 변수 \`rest\`의 값으로 바뀐다.

\`left.style.color\`는 글자색이다. \`rest\`가 2 이하이면 진한 빨간색인 \`firebrick\`을 대입한다. 2보다 크면 빈 문자열을 대입해 지정했던 색을 없앤다.

입력하는 동안 화면을 바로 바꿀 때는 \`input\`을, 입력을 마친 뒤 한 번만 처리할 때는 \`change\`를 쓴다. 두 이벤트는 사용자가 값을 바꿀 때 발생한다. \`nick.value = "";\`처럼 스크립트에서 값을 대입할 때는 발생하지 않는다.

### 브라우저의 기본 동작을 취소한다

링크를 누르면 다른 페이지로 이동한다. 폼을 제출하면 브라우저가 입력값을 서버로 보내고 페이지를 새로 불러온다. 이처럼 이벤트에 대해 브라우저가 정해 둔 동작을 **기본 동작(default action)**이라 한다.

입력값을 스크립트로 처리할 때 페이지가 새로 열리면 화면에 표시한 결과와 변수의 값이 사라진다. 이때는 \`event.preventDefault()\`를 호출해 기본 동작을 취소한다. 다음 코드에서 \`form\`은 \`<form>\` 요소를 저장한 변수다.

\`\`\`js
form.addEventListener("submit", (event) => {
  event.preventDefault();      // 페이지를 새로 불러오지 않는다
  // 입력값을 읽어 처리한다
});
\`\`\`

브라우저는 등록한 함수가 끝나면 취소 여부를 확인하고, 취소하지 않았으면 기본 동작을 실행한다. \`preventDefault()\`보다 앞에 있는 코드에서 오류가 발생하면 함수가 그 자리에서 끝나 기본 동작이 실행된다. 그래서 \`preventDefault()\`는 함수의 **첫 줄에** 작성한다. 기본 동작을 취소해도 등록한 함수의 나머지 코드는 그대로 실행된다.

### 등록을 해제한다

등록한 함수는 해제하기 전까지 이벤트가 발생할 때마다 실행된다. 해제할 때는 \`removeEventListener\`에 이벤트 종류와 **등록할 때 전달한 바로 그 함수**를 전달한다.

\`\`\`js
button.addEventListener("click", save);
button.removeEventListener("click", save);          // 같은 함수이므로 해제된다

button.addEventListener("click", () => save());
button.removeEventListener("click", () => save());  // 다른 함수이므로 해제되지 않는다
\`\`\`

화살표 함수를 작성하면 그때마다 새 함수가 만들어진다. 위 코드의 마지막 두 줄에 있는 \`() => save()\`는 내용이 같아도 서로 다른 함수다. 전달받은 함수가 등록된 함수와 다르면 브라우저는 아무것도 해제하지 않고, 오류도 표시하지 않는다.

등록할 때 알아 둘 규칙이 세 가지 더 있다.

- **한 번만 실행할 때**: \`addEventListener("click", save, { once: true })\`로 등록하면 한 번 실행된 뒤 자동으로 해제된다.
- **함수가 여러 개일 때**: 같은 요소에 서로 다른 함수를 여러 개 등록할 수 있다. 이벤트가 발생하면 등록한 순서대로 모두 실행된다.
- **\`onclick\`을 쓸 때**: \`button.onclick = save;\`로도 함수를 지정할 수 있다. 여기에는 함수를 하나만 저장할 수 있으므로, 다른 함수를 대입하면 앞의 함수는 더 실행되지 않는다.

### 상태를 바꾼 뒤 화면을 고친다

버튼마다 화면을 고치는 코드를 따로 작성하면, 표시 방법을 바꿀 때 모든 곳을 고쳐야 한다. 한 곳을 빠뜨리면 화면과 상태가 서로 달라진다. 그래서 이벤트를 다음 순서로 처리한다.

1. 이벤트에서 필요한 값을 읽는다.
2. 변수에 저장된 상태를 바꾼다.
3. 상태에 맞게 화면을 고친다.

3번의 코드는 함수 하나로 만들고, 상태를 바꿀 때마다 호출한다. 이 함수의 이름은 화면에 그린다는 뜻의 \`render\`로 정하는 경우가 많다. 다음 코드에서 두 버튼의 함수는 상태 \`value\`를 바꾼 뒤 \`render\`를 호출한다. 화면을 고치는 코드는 \`render\`에만 있다.

\`\`\`html-run
<button id="up">1 늘리기</button>
<button id="reset">0으로 바꾸기</button>
<p>현재 값: <strong id="value"></strong></p>

<script>
  let value = 0;       // 상태

  function render() {  // 상태에 맞게 화면을 고친다
    document.querySelector("#value").textContent = value;
  }

  document.querySelector("#up").addEventListener("click", () => {
    value += 1;
    render();
  });
  document.querySelector("#reset").addEventListener("click", () => {
    value = 0;
    render();
  });

  render();            // 페이지를 열었을 때의 화면을 표시한다
</script>
\`\`\`

마지막 줄의 \`render()\`가 없으면 버튼을 누르기 전까지 값이 표시되지 않는다.

계산에 쓸 값은 화면에서 읽지 않고 상태를 저장한 변수에서 읽는다. 화면의 텍스트는 사람이 읽기 쉬운 형식이라 수로 바꿀 수 없을 때가 있다. 예를 들어 \`Number("1,200")\`은 쉼표 때문에 수가 아님을 뜻하는 \`NaN\`이 된다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "버튼에 함수를 등록하고 버튼을 누르는 동작을 배열로 재현한 코드입니다. `on(fn)`은 함수 `fn`을 배열 `listeners`에 추가합니다. `click()`은 배열에 저장된 함수를 순서대로 모두 호출합니다. 출력되는 한 줄을 입력하십시오.",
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
      explanation: "`on`을 두 번 호출했으므로 `listeners`에는 함수가 두 개 있고 `listeners.length`는 2다. `click()`을 한 번 호출하면 첫째 함수가 `total`에 1을 더하고 둘째 함수가 10을 더한다. `extra`는 함수 안에서 선언했으므로 실행할 때마다 0에서 시작해 항상 10이 된다. 한 번에 11씩 두 번 늘어 `total`은 22다. `extra`의 값이 다음 호출까지 남는다고 보면 32로 잘못 계산한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "팝업은 페이지 위에 겹쳐 표시하는 작은 창이다. 어떤 페이지는 팝업을 열 때마다 `document.addEventListener(\"keydown\", (event) => { … })`로 함수를 새로 등록하고, 해제하지 않는다. 이 함수는 Esc 키를 누르면 팝업을 닫는다. `document`에 등록했으므로 페이지의 어느 요소에서 키를 눌러도 실행된다. 팝업을 다섯 번 열고 닫은 뒤 Esc를 한 번 누르면 어떤 일이 생기는지 쓰고, 고치는 방법을 두 가지 쓰라.",
      answer: md`
팝업을 닫아도 등록한 함수는 해제되지 않는다. 열 때마다 새 함수를 등록했으므로 함수 다섯 개가 남아 있고, Esc를 한 번 누르면 모두 실행된다. 닫기 처리가 다섯 번 실행되며, 닫을 때 저장이나 기록도 한다면 그 작업도 다섯 번 실행된다.

첫째 방법은 팝업을 닫을 때 \`document.removeEventListener("keydown", onKey)\`로 해제하는 것이다. 등록할 때와 같은 함수를 전달해야 하므로, 함수를 \`onKey\` 같은 변수에 저장해 등록과 해제에 함께 쓴다.

둘째 방법은 페이지를 열 때 함수를 한 번만 등록하는 것이다. 함수 안에서 팝업이 열려 있는지 확인하고, 열려 있을 때만 닫는다.
`,
      keyPoints: [
        "해제되지 않은 함수가 다섯 개 남아 닫기 처리가 여러 번 실행된다고 설명했다.",
        "등록할 때와 같은 함수를 `removeEventListener`에 전달해 해제한다고 썼다.",
        "한 번만 등록하고 팝업이 열려 있는지 확인하는 방법처럼, 다른 해결 방법을 하나 더 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "버튼을 누르면 함수 `save`가 실행되게 하려고 `button.addEventListener(\"click\", save());`라고 작성했다. 그런데 페이지를 열자마자 저장되고, 버튼을 눌러도 아무 일도 일어나지 않는다. 어떻게 고쳐야 하는가?",
      choices: [
        '`button.addEventListener("click", save);`',
        '`button.addEventListener("click", return save);`',
        '`button.addEventListener("click()", save);`',
        '`button.addEventListener("click", "save");`',
      ],
      answer: 0,
      explanation: "`addEventListener`에는 함수 자체인 `save`를 전달해야 버튼을 누를 때 실행된다. `save()`는 함수를 그 자리에서 호출하고 반환값을 전달하므로, 페이지를 열 때 저장되고 버튼에는 실행할 함수가 등록되지 않는다. `return`은 함수 안에서 값을 반환할 때 쓰는 문이라 인자 자리에 쓰면 문법 오류다. 이벤트 종류의 이름은 괄호가 없는 `\"click\"`이다. `\"save\"`는 함수가 아니라 문자열이므로 실행할 수 없다.",
    },
    {
      key: "c2",
      question: "검색어를 입력하는 칸에서 글자를 입력할 때마다 검색 결과를 바로 바꾸어 표시하려고 한다. 어떤 이벤트에 함수를 등록해야 하는가?",
      choices: ["`change`", "`submit`", "`input`", "`click`"],
      answer: 2,
      explanation: "`input`은 입력 칸의 값이 바뀔 때마다 발생한다. 키보드 입력뿐 아니라 붙여넣기나 음성 입력으로 값이 바뀌어도 발생한다. `change`는 Enter를 누르거나 입력 칸을 벗어나 입력을 마쳤을 때 발생하므로 입력하는 동안에는 실행되지 않는다. `submit`은 폼을 제출할 때, `click`은 요소를 누를 때 발생한다.",
    },
    {
      key: "c3",
      question: "`button.addEventListener(\"click\", () => save());`로 함수를 등록했다. 이어서 `button.removeEventListener(\"click\", () => save());`를 호출하면 어떻게 되는가?",
      choices: [
        "등록이 해제되어 버튼을 눌러도 저장되지 않는다.",
        "등록한 함수와 다른 새 함수를 전달했으므로 등록이 그대로 남는다.",
        "`save` 함수가 삭제되어 오류가 발생한다.",
        "`save`가 한 번 실행된 뒤 등록이 해제된다.",
      ],
      answer: 1,
      explanation: "화살표 함수를 작성할 때마다 새 함수가 만들어지므로, 두 `() => save()`는 내용이 같아도 서로 다른 함수다. 등록한 함수와 일치하지 않아 해제되지 않고, 버튼을 누르면 여전히 저장된다. `removeEventListener`는 함수를 삭제하거나 실행하지 않는다. 한 번 실행된 뒤 해제되는 것은 `{ once: true }`로 등록했을 때다. 해제하려면 함수를 변수에 저장해 등록과 해제에 같은 변수를 전달한다.",
    },
    {
      key: "c4",
      question: "폼에 `submit` 이벤트 리스너를 등록했다. 이 함수에서 `event.preventDefault()`를 호출하지 않으면 어떤 일이 일어나는가?",
      choices: [
        "입력값만 지워지고 화면은 그대로 남는다.",
        "등록한 함수가 실행되지 않는다.",
        "이벤트가 끝없이 반복된다.",
        "브라우저가 입력값을 서버로 보내고 페이지를 새로 불러온다.",
      ],
      answer: 3,
      explanation: "폼을 제출할 때의 기본 동작은 입력값을 서버로 보내고 페이지를 새로 불러오는 것이다. 취소하지 않으면 등록한 함수가 실행된 뒤 기본 동작이 이어진다. 페이지가 새로 열리므로 입력값뿐 아니라 화면과 변수도 처음 상태로 돌아간다. 이벤트는 제출할 때마다 한 번만 발생한다. 처리 결과가 잠깐 보였다가 사라지면 `preventDefault()`를 빠뜨렸는지 확인한다.",
    },
    {
      key: "c5",
      question: "좋아요 버튼의 함수가 `const n = Number(span.textContent) + 1; span.textContent = n;`으로 되어 있다. 화면에 표시된 텍스트를 읽어 1을 더하는 코드다. 숫자를 `1,200`처럼 쉼표를 넣어 표시하기로 하자 `NaN`이 표시되었다. 어떻게 고치는 것이 알맞은가?",
      choices: [
        "쉼표를 공백으로 바꾸어 표시한다.",
        "수를 변수에 저장해 계산하고, 화면에는 그 수를 쉼표가 있는 형식으로 표시만 한다.",
        "`span`을 `input`으로 바꾸어 `value`를 읽는다.",
        "`NaN`이면 0으로 바꾸어 이어서 센다.",
      ],
      answer: 1,
      explanation: "상태를 변수에 수로 저장하면 표시 형식이 바뀌어도 계산은 변수의 수로 하므로 결과가 맞는다. `Number()`는 문자열 전체를 수로 읽을 수 있을 때만 변환한다. 따라서 `1,200`뿐 아니라 공백을 넣은 `1 200`도 `NaN`이 된다. `input`의 `value`로 읽어도 문자열에 쉼표가 있으면 결과는 같다. `NaN`을 0으로 바꾸면 지금까지 센 수를 잃는다.",
    },
  ],
  references: [
    { title: "MDN · 이벤트 소개", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Events", note: "이벤트 리스너를 등록하고 이벤트 객체를 사용하는 방법의 입문 설명" },
    { title: "MDN · EventTarget: addEventListener()", url: "https://developer.mozilla.org/ko/docs/Web/API/EventTarget/addEventListener", note: "`once` 같은 설정과 등록 해제의 규칙" },
    { title: "MDN · Event: preventDefault()", url: "https://developer.mozilla.org/ko/docs/Web/API/Event/preventDefault", note: "브라우저의 기본 동작을 취소하는 방법" },
  ],
});
