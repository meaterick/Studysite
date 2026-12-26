import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/list-rendering-delegation";

export default defineLesson({
  id: "list-rendering-delegation",
  title: "목록 그리기와 이벤트 위임",
  tier: "core",
  requires: ["events-listeners"],
  goal: "배열의 내용을 화면의 목록으로 표시하고, 부모 요소 하나에 등록한 이벤트 리스너로 나중에 추가한 항목의 버튼까지 처리한다.",
  why: "할 일 목록에서 처음부터 있던 항목의 삭제 버튼은 동작하는데, 새로 추가한 항목의 삭제 버튼은 눌러도 반응하지 않을 때가 있다. 페이지를 열 때 있던 버튼에만 삭제 기능을 연결했기 때문이다. 이 레슨에서는 나중에 추가한 버튼도 함께 처리하는 방법을 배운다.",
  body: md`
### 배열에서 목록으로

할 일은 배열에 저장하고, 배열의 내용을 화면에 목록으로 표시한다. 할 일을 추가하거나 삭제할 때마다 배열과 화면의 요소를 따로 고치면 둘의 내용이 서로 달라지기 쉽다. 그래서 배열이 바뀔 때마다 배열을 읽어 **목록 전체를 다시 그린다**. 목록을 그린다는 것은 배열의 원소마다 요소를 하나씩 만들어 화면에 표시한다는 뜻이다.

아래 코드는 할 일 두 개를 그린 뒤, 하나를 추가하고 다시 그린다. 마지막에 출력되는 \`li\`의 개수를 확인한다.

\`\`\`html-run
<ul id="todos"></ul>

<script>
  let todos = [
    { id: 1, text: "장보기", done: false },
    { id: 2, text: "운동하기", done: true },
  ];

  function render() {
    // 배열의 원소마다 함수를 실행하고, 함수가 반환한 li를 모아 새 배열을 만든다
    const items = todos.map((todo) => {
      const li = document.createElement("li");
      li.dataset.id = todo.id;                                   // data-id="1"처럼 번호를 저장한다
      li.textContent = \`\${todo.done ? "✓ " : ""}\${todo.text}\`;   // 완료했으면 앞에 ✓를 표시한다
      return li;
    });
    // ul 안의 이전 항목을 모두 제거하고 새 항목을 넣는다
    document.querySelector("#todos").replaceChildren(...items);
  }

  render();
  todos = [...todos, { id: 3, text: "책 읽기", done: false }];   // 기존 원소 뒤에 하나를 추가한 새 배열
  render();
  console.log(document.querySelectorAll("#todos li").length);
</script>
\`\`\`

\`\`\`output
3
\`\`\`

- \`data-id\`처럼 이름이 \`data-\`로 시작하는 속성을 **data 속성(data attribute)**이라 한다. 화면에 표시하지 않는 값을 요소에 저장할 때 쓰며, JavaScript에서는 \`dataset.id\`로 읽고 쓴다.
- \`조건 ? a : b\`는 조건이 참이면 \`a\`, 거짓이면 \`b\`가 되는 표기다.
- \`...\`은 배열의 원소를 하나씩 나열하는 표기다. \`items\`에 \`li\`가 두 개 있으면 \`replaceChildren(...items)\`는 \`replaceChildren(items[0], items[1])\`과 같다.

두 번째 \`render()\`는 이전 항목 두 개를 제거하고 세 개를 그리므로 3이 출력된다. \`replaceChildren\` 대신 \`append\`를 쓰면 이전 항목이 남아 2 + 3 = 5개가 된다.

항목이 매우 많으면 다시 그리는 데 시간이 오래 걸리고, 목록 안에 입력 칸이 있으면 입력하던 내용이 사라진다. 이때 쓰는 방법은 [[lesson:list-keys-diffing]]에서 다룬다.

### 버블링: 부모 요소로 전달되는 이벤트

버튼을 누르면 \`click\` 이벤트는 버튼, 버튼을 감싼 \`li\`, \`li\`를 감싼 \`ul\`에 차례로 전달된다. 이벤트가 발생한 요소에서 시작해 바깥쪽 부모 요소로 차례로 전달되는 것을 **버블링(bubbling)**이라 한다. 그래서 \`ul\`에 등록한 리스너(이벤트가 발생하면 실행되는 함수)는 안쪽의 버튼을 눌러도 실행된다. 아래 그림에서 누른 요소를 바꾸면서 이벤트를 받는 순서를 확인한다.

[[diagram:web-event-bubbling]]

### 이벤트 위임: 부모 하나에 등록하기

리스너는 요소 하나하나에 등록된다. 버튼마다 등록하면 나중에 추가한 버튼이나 다시 그린 버튼에는 리스너가 없어 눌러도 반응하지 않는다. 그러나 \`ul\` 요소는 목록을 다시 그려도 바뀌지 않는다. 여러 자식 요소에 각각 등록하는 대신 부모 요소 하나에 리스너를 등록해 처리하는 방법을 **이벤트 위임(event delegation)**이라 한다.

아래 코드에서 \`list\`는 \`ul\` 요소이고, \`li\`마다 클래스가 \`remove\`인 삭제 버튼이 있다. 주석의 값은 번호가 2인 할 일의 삭제 버튼을 누른 경우다.

\`\`\`js
list.addEventListener("click", (event) => {
  // 누른 요소부터 바깥쪽 부모로 차례로 확인해, 조건에 맞는 첫 요소를 찾는다. 없으면 null이다
  const button = event.target.closest("button.remove");
  if (!button) return;                                 // 삭제 버튼이 아닌 곳을 눌렀으면 끝낸다
  const id = Number(button.closest("li").dataset.id);  // 버튼이 있는 li의 번호 "2"를 수 2로 변환한다
  todos = todos.filter((todo) => todo.id !== id);      // 번호가 2가 아닌 할 일만 모아 새 배열을 만든다
  render();
});
\`\`\`

- \`event.target\`은 **실제로 누른 요소**다. 버튼 안의 아이콘을 누르면 \`event.target\`은 버튼이 아니라 아이콘이다. 그래서 \`closest\`로 아이콘을 감싼 버튼을 찾는다.
- 조건에서 \`null\`은 거짓으로 취급된다. 버튼을 찾지 못해 \`button\`이 \`null\`이면 \`!button\`이 참이므로 \`return\`으로 함수를 끝낸다.
- \`event.currentTarget\`은 리스너를 등록한 요소(여기서는 \`list\`)다.
- \`dataset\`의 값은 항상 문자열이다. \`!==\`(같지 않다)는 자료형(값의 종류)이 달라도 참이므로, 수로 변환하지 않으면 \`2 !== "2"\`가 참이 되어 아무것도 제거되지 않는다.

:::warn 흔한 오해: 부모의 리스너까지 실행되면 \`stopPropagation\`으로 막는다
\`event.stopPropagation()\`을 호출하면 이벤트가 더는 부모 요소로 전달되지 않는다. 그러면 바깥쪽 요소에 등록한 다른 리스너도 실행되지 않는다. 예를 들어 메뉴 바깥을 누를 때 메뉴를 닫는 기능이 동작하지 않는다. 먼저 \`closest\`로 누른 요소를 구분하고, 그래도 해결되지 않을 때만 \`stopPropagation()\`을 쓴다.
:::

### 버블링하지 않는 이벤트

키보드 입력을 받도록 선택된 상태를 **초점(focus)**이라 한다. 요소가 초점을 얻을 때의 \`focus\`와 잃을 때의 \`blur\`는 버블링하지 않는다. 부모 요소에서 처리하려면 같은 상황에서 발생하면서 버블링하는 \`focusin\`과 \`focusout\`을 쓴다. \`input\`, \`change\`, \`submit\`, \`keydown\`은 버블링한다.
`,
  experiment: {
    title: "누른 요소에 따라 이벤트가 전달되는 순서",
    diagram: "web-event-bubbling",
    instructions: md`
1. 누른 요소를 \`button\`으로 두고, 이벤트를 받는 요소의 순서를 확인합니다.
2. 누른 요소를 \`span\`과 \`ul\`로 바꾸면 \`event.target\`과 \`closest("li")\`가 각각 무엇이 될지 먼저 예상합니다. 그다음 실제로 바꾸어 예상과 비교합니다.
3. 누른 요소를 다시 \`button\`으로 바꾸고, \`stopPropagation()\`을 호출하는 요소를 \`li\`로 둡니다. \`ul\`에 등록한 함수가 실행되는지 확인합니다.
`,
    expected: md`
- \`button\`을 누르면 \`button\`, \`li\`, \`ul\`, \`body\`의 순서로 이벤트를 받는다.
- \`event.target\`은 항상 실제로 누른 요소다. \`span\`을 누르면 \`closest("li")\`는 \`span\`을 감싼 \`li\`를 찾는다. \`ul\`의 빈 공간을 누르면 \`ul\`을 감싼 요소 가운데 \`li\`가 없으므로 \`null\`이다. 그래서 \`null\`인지 확인하는 코드가 필요하다.
- \`li\`에서 전달을 멈추면 \`ul\`에 등록한 함수가 실행되지 않는다. 따라서 \`ul\`에 등록한 이벤트 위임도 동작하지 않는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "버튼을 누른 이벤트가 부모 요소로 전달되는 과정을 객체로 재현한 코드입니다. `parent`는 부모 요소이고, `handlers`에는 요소마다 등록한 함수가 있습니다. `for`는 `node`를 버튼에서 시작해 부모로 바꾸면서 반복하고, `node`가 `null`이 되면 끝납니다. `handlers[node.id]()`는 `node.id`와 이름이 같은 함수를 `handlers`에서 찾아 호출합니다. 함수가 `\"stop\"`을 반환하면 `stopPropagation()`을 호출한 것처럼 전달을 멈춥니다. 출력되는 한 줄을 입력하십시오.",
      code: js`
const button = { id: "remove", parent: { id: "li", parent: { id: "ul", parent: null } } };
const handlers = { li: () => "stop", ul: () => "go", remove: () => "go" };

let path = "";
for (let node = button; node; node = node.parent) {
  path += node.id + " ";
  if (handlers[node.id]() === "stop") break;
}
console.log(path.trim());
`,
      expected: "remove li",
      explanation: "`node`는 버튼에서 시작해 반복할 때마다 부모로 바뀐다. 첫 번째 반복에서는 `path`에 `remove`를 추가하고, 버튼의 함수가 `\"go\"`를 반환하므로 계속한다. 두 번째 반복에서는 `li`를 추가하고, `li`의 함수가 `\"stop\"`을 반환하므로 `break`로 반복을 끝낸다. 마지막의 `trim()`이 끝에 남은 공백을 제거해 `remove li`가 출력된다.\n\n`ul`은 `path`에 추가되지 않는다. 실제 화면에서도 `li`에서 전달을 멈추면 `ul`에 등록한 리스너가 실행되지 않는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "댓글 목록에 이벤트 위임을 쓰면서, 좋아요 버튼을 눌렀는지를 `if (event.target.className === \"like\")`로 확인했다. `className`은 요소의 `class` 속성값을 읽는 속성이다. 그런데 버튼 안의 하트 그림을 누르면 반응이 없고, 버튼에 `active` 클래스를 추가한 뒤에도 반응이 없다. 두 경우의 이유를 각각 설명하고, 버튼을 올바르게 찾도록 고친 코드를 쓰라.",
      answer: md`
하트 그림을 누르면 \`event.target\`은 버튼이 아니라 그림이다. 그림의 클래스는 \`like\`가 아니므로 조건이 거짓이 된다.

\`className\`은 \`class\` 속성의 문자열 전체다. \`active\`를 추가하면 버튼의 \`className\`은 \`"like active"\`가 되어 \`"like"\`와 같지 않으므로 조건이 거짓이 된다.

코드는 \`const button = event.target.closest(".like"); if (!button) return;\`으로 고친다. \`closest\`는 누른 요소부터 바깥쪽 부모로 차례로 확인해 \`like\` 클래스가 있는 첫 요소를 찾는다. 그래서 안쪽의 그림을 눌러도 버튼을 찾고, 다른 클래스가 함께 있어도 찾는다.
`,
      keyPoints: [
        "하트 그림을 누르면 `event.target`이 그림이 된다고 설명했다.",
        "`className`은 클래스 문자열 전체이므로 다른 클래스를 추가하면 값이 달라진다고 설명했다.",
        "`closest`로 버튼을 찾고, 없으면 함수를 끝내는 코드를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "할 일 목록 페이지를 열 때 `document.querySelectorAll(\".remove\")`로 찾은 삭제 버튼마다 `click` 리스너를 등록했다. 그 뒤 `append`로 항목 하나를 추가했다. 새 항목의 삭제 버튼을 누르면 어떻게 되는가?",
      choices: [
        "클래스가 같으므로 따로 등록하지 않아도 동작한다.",
        "처음 누를 때 리스너가 등록되고 두 번째부터 동작한다.",
        "등록할 때 없던 버튼이므로 반응하지 않는다.",
        "반응하지 않으며, 기존 버튼에 등록한 리스너도 제거된다.",
      ],
      answer: 2,
      explanation: "리스너는 클래스가 아니라 요소에 등록된다. `querySelectorAll`은 실행할 때 있던 버튼만 찾으므로, 나중에 추가한 버튼에는 리스너가 없다. 버튼을 누르는 동작은 리스너를 등록하지 않으므로 여러 번 눌러도 마찬가지다. `append`는 기존 요소를 바꾸지 않으므로 기존 버튼의 리스너는 그대로 있다.\n\n부모인 목록에 리스너를 한 번 등록하면 나중에 추가한 버튼도 처리할 수 있다.",
    },
    {
      key: "c2",
      question: "목록(`ul`)에 등록한 `click` 리스너가 실행되었다. 이때 `event.target`이 될 수 **없는** 것은?",
      choices: [
        "목록 바깥에 있는 제목",
        "항목 안의 텍스트를 감싼 `span`",
        "항목 안의 삭제 버튼",
        "항목 사이의 빈 공간을 눌렀을 때의 `ul` 자신",
      ],
      answer: 0,
      explanation: "이벤트는 누른 요소에서 시작해 그 요소를 감싼 부모 요소로만 전달된다. 제목은 목록 안에 있지 않으므로 제목을 눌러도 목록의 리스너는 실행되지 않는다. `span`과 삭제 버튼은 목록 안에 있으므로 이벤트가 목록까지 전달된다. 항목 사이의 빈 공간을 누르면 `ul` 자신이 `event.target`이다.",
    },
    {
      key: "c3",
      question: "할 일은 두 개뿐인데, `render()`를 두 번 호출하면 항목이 네 개, 세 번 호출하면 여섯 개가 표시된다. 원인은?",
      choices: [
        "`map`이 배열의 길이를 두 배로 만든다.",
        "클릭 리스너를 부모 요소에 등록해 `render()`가 두 번씩 실행된다.",
        "`dataset`에 같은 `id`를 두 번 저장했다.",
        "이전 항목을 제거하지 않고 새 항목을 뒤에 추가한다.",
      ],
      answer: 3,
      explanation: "`append`는 이전 항목을 그대로 두고 뒤에 새 항목을 추가한다. 그래서 `render()`를 호출할 때마다 항목이 두 개씩 늘어난다. `replaceChildren`을 쓰면 이전 항목이 모두 제거된다.\n\n`map`은 원래 배열과 길이가 같은 새 배열을 만든다. 리스너를 등록한 위치와 `dataset`에 저장한 값은 항목의 수에 영향을 주지 않는다.",
    },
    {
      key: "c4",
      question: "삭제 버튼을 누르면 `todos = todos.filter((t) => t.id !== li.dataset.id);`를 실행하고 목록을 다시 그린다. 그런데 아무 항목도 삭제되지 않는다. `todos`에 있는 `id`는 모두 수다. 이유는?",
      choices: [
        "`filter`는 원본 배열을 바꾸지 않기 때문이다.",
        "`dataset`의 값은 문자열이어서 수와 비교하면 항상 다르기 때문이다.",
        "`li`에 `data-id` 속성이 있으면 요소를 삭제할 수 없기 때문이다.",
        "`!==`는 `filter`에 전달하는 함수 안에서 쓸 수 없기 때문이다.",
      ],
      answer: 1,
      explanation: "`!==`는 자료형이 다르면 참이다. `1 !== \"1\"`도 참이므로 모든 할 일이 조건을 만족해 새 배열에 남는다. `Number(li.dataset.id)`로 변환한 뒤 비교해야 한다.\n\n`filter`가 원본 배열을 바꾸지 않는 것은 맞지만, 여기서는 결과를 `todos`에 다시 대입했으므로 원인이 아니다. `data-id` 속성은 요소의 삭제를 막지 않으며, `!==`는 어느 함수에서나 쓸 수 있다.",
    },
    {
      key: "c5",
      question: "이벤트 위임에서 `const button = event.target.closest(\"button\");` 다음에 `if (!button) return;`이 필요한 이유는?",
      choices: [
        "버튼이 두 개 이상이면 첫 번째만 남기기 위해서",
        "버튼이 아닌 곳을 누르면 `closest`가 `null`을 반환하기 때문에",
        "`return`이 없으면 이벤트가 부모 요소로 전달되지 않기 때문에",
        "`disabled` 속성이 있는 버튼이면 `button`이 `false`가 되기 때문에",
      ],
      answer: 1,
      explanation: "목록의 텍스트나 빈 공간을 눌러도 같은 리스너가 실행된다. 이때 `button`은 `null`이므로, 확인하지 않으면 `button`의 속성을 읽는 다음 줄에서 `TypeError`가 발생한다. `closest`는 요소 하나 또는 `null`을 반환하므로 버튼이 여러 개 남거나 `false`가 되는 경우는 없다. `return`은 함수를 끝낼 뿐이며 이벤트의 전달에는 영향을 주지 않는다.",
    },
  ],
  references: [
    { title: "MDN · 이벤트 버블링", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Event_bubbling", note: "버블링과 이벤트 위임" },
    { title: "MDN · Element: replaceChildren() (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceChildren", note: "자식 요소를 한 번에 모두 바꾸는 방법(영문)" },
  ],
});
