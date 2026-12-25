import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/list-rendering-delegation";

export default defineLesson({
  id: "list-rendering-delegation",
  title: "목록 그리기와 이벤트 위임",
  tier: "core",
  requires: ["events-listeners"],
  goal: "배열을 화면의 목록으로 그리고, 부모 하나에 등록한 이벤트로 나중에 생긴 항목의 버튼까지 처리한다.",
  why: "처음에 있던 할 일의 삭제 버튼은 되는데 새로 넣은 것의 버튼은 눌러도 반응이 없다. 목록을 다루는 화면에서 가장 자주 만나는 문제다.",
  body: md`
### 배열에서 목록으로

화면의 목록은 배열을 그린 결과다. 배열이 바뀔 때마다 목록을 **통째로 다시 그리면** 추가·삭제·정렬을 모두 같은 함수로 처리할 수 있다.

\`\`\`html-run
<ul id="todos"></ul>

<script>
  let todos = [
    { id: 1, text: "장보기", done: false },
    { id: 2, text: "운동하기", done: true },
  ];

  function render() {
    const items = todos.map((todo) => {
      const li = document.createElement("li");
      li.dataset.id = todo.id;                    // 어떤 할 일인지 적어 둔다
      li.textContent = \`\${todo.done ? "✓ " : ""}\${todo.text}\`;
      return li;
    });
    document.querySelector("#todos").replaceChildren(...items);   // 있던 것을 모두 바꾼다
  }

  render();
  todos = [...todos, { id: 3, text: "책 읽기", done: false }];
  render();
  console.log(document.querySelectorAll("#todos li").length);
</script>
\`\`\`

\`\`\`output
3
\`\`\`

\`replaceChildren\` 대신 \`append\`만 쓰면 그릴 때마다 항목이 두 배로 늘어난다. 항목이 수백 개를 넘거나 입력 중인 칸이 목록 안에 있으면 통째로 바꾸는 방법이 맞지 않는다. 그때 쓰는 방법은 [[lesson:list-keys-diffing]]에서 다룬다.

### 이벤트는 부모로 올라간다

버튼을 누르면 버튼에서 시작해 부모, 그 부모로 **차례로 올라가며** 같은 이벤트가 일어난다. 이것을 **버블링**이라 한다. 그래서 자식을 누른 일을 부모에서도 알 수 있다.

[[diagram:web-event-bubbling]]

### 부모 하나에 등록하기

항목마다 등록하면 다시 그릴 때마다 새 요소에 또 등록해야 한다. 빠뜨리면 새로 생긴 버튼이 반응하지 않는다. 대신 **바뀌지 않는 부모**에 한 번만 등록하고, 누른 것이 무엇인지 함수 안에서 가려낸다. 이것을 **이벤트 위임**이라 한다.

\`\`\`js
list.addEventListener("click", (event) => {
  const button = event.target.closest("button.remove");
  if (!button) return;                                 // 삭제 버튼이 아닌 곳을 눌렀다
  const id = Number(button.closest("li").dataset.id);  // 글로 적힌 id를 수로 바꾼다
  todos = todos.filter((todo) => todo.id !== id);
  render();
});
\`\`\`

- \`event.target\`은 **실제로 누른 요소**다. 버튼 안에 아이콘이 있으면 아이콘일 수 있으므로, 비교하지 말고 \`closest\`로 버튼을 찾는다.
- \`event.currentTarget\`은 함수를 등록한 요소(여기서는 \`list\`)다.
- \`dataset\`의 값은 글이다. \`"1" === 1\`은 거짓이므로 수로 바꾸어 비교한다.

:::warn 흔한 오해: 이벤트가 겹치면 \`stopPropagation\`으로 막는다
\`event.stopPropagation()\`을 부르면 부모 쪽의 함수가 모두 이 이벤트를 모르게 된다. 바깥을 누르면 닫히는 메뉴나 사용 기록까지 함께 멈춘다. 먼저 \`closest\`로 무엇을 눌렀는지 가려내고, 그래도 안 될 때만 쓴다.
:::

### 버블링하지 않는 이벤트

\`focus\`와 \`blur\`는 올라가지 않는다. 부모에서 알고 싶으면 같은 일을 알리면서 올라가는 \`focusin\`과 \`focusout\`을 쓴다. \`input\`, \`change\`, \`submit\`, \`keydown\`은 올라간다.
`,
  experiment: {
    title: "누른 곳에 따라 이벤트가 지나는 길",
    diagram: "web-event-bubbling",
    instructions: md`
1. 누른 요소를 \`button\`으로 두고, 이벤트를 받는 순서를 확인합니다.
2. 누른 요소를 \`span\`과 \`ul\`로 바꾸기 전에 \`event.target\`과 \`closest("li")\`의 결과를 예상하십시오.
3. \`stopPropagation()\`을 부르는 요소를 \`li\`로 두면, \`ul\`에 등록한 함수는 어떻게 되는지 확인합니다.
`,
    expected: md`
- \`button\`을 누르면 button, li, ul, body의 순서로 받는다.
- \`event.target\`은 언제나 누른 요소다. \`span\`을 눌러도 \`closest("li")\`는 li를 찾지만, \`ul\`의 빈 곳을 누르면 위쪽에 li가 없어 \`null\`이다. 그래서 \`null\`인지 확인하는 줄이 필요하다.
- \`li\`에서 멈추면 \`ul\`에 등록한 함수가 불리지 않는다. 이벤트 위임이 동작하지 않게 된다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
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
      explanation: "버튼에서 시작해 부모로 올라간다. `li`의 함수가 전달을 멈추므로 `ul`까지 가지 않는다. `ul`에 등록한 위임 함수는 이 클릭을 알 수 없다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "댓글 목록에 이벤트 위임을 쓰면서 `if (event.target.className === \"like\")`로 좋아요 버튼을 가려냈다. 버튼 안의 하트 그림을 누르면 반응이 없고, 버튼에 `active` 클래스가 붙은 뒤에도 반응이 없다. 두 경우의 까닭을 설명하고 한 줄로 고친 코드를 쓰라.",
      answer: md`
하트 그림을 누르면 \`event.target\`은 버튼이 아니라 그림이다. 그림의 클래스는 like가 아니므로 조건이 거짓이다. \`active\`가 붙으면 \`className\`이 \`"like active"\`가 되어 \`"like"\`와 같지 않다.

\`const button = event.target.closest(".like"); if (!button) return;\`으로 고친다. 누른 곳에서 부모로 올라가며 like 클래스를 가진 요소를 찾으므로, 안쪽 그림을 눌러도 찾고 다른 클래스가 함께 있어도 찾는다.
`,
      keyPoints: [
        "그림을 누르면 `target`이 그림이라고 설명했다.",
        "`className`이 전체 글이라 다른 클래스가 있으면 달라진다고 설명했다.",
        "`closest`로 찾고 없으면 끝내는 코드를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "페이지를 열 때 `document.querySelectorAll(\".remove\")`의 버튼마다 `click`을 등록했다. 나중에 추가한 항목의 삭제 버튼은?",
      choices: [
        "같은 클래스이므로 저절로 동작한다.",
        "한 번 누르면 등록되고 두 번째부터 동작한다.",
        "등록할 때 없던 버튼이라 반응하지 않는다.",
        "앞서 있던 버튼의 등록까지 풀린다.",
      ],
      answer: 2,
      explanation: "이벤트는 클래스가 아니라 요소에 등록된다. 등록할 때 있던 버튼에만 붙는다. 부모인 목록에 한 번 등록하면 나중에 생긴 버튼도 처리한다.",
    },
    {
      key: "c2",
      question: "목록에 등록한 함수에서 `event.target`이 될 수 **없는** 것은?",
      choices: [
        "목록의 바깥에 있는 제목",
        "항목 안의 글을 감싼 `span`",
        "항목 안의 삭제 버튼",
        "항목 사이의 빈 곳을 눌렀을 때의 목록 자신",
      ],
      answer: 0,
      explanation: "이벤트는 누른 요소에서 부모 쪽으로만 올라간다. 제목은 목록의 자식이 아니므로 제목을 눌러도 목록의 함수는 불리지 않는다.",
    },
    {
      key: "c3",
      question: "`render()`를 부를 때마다 목록의 항목이 두 배로 늘어난다. 원인은?",
      choices: [
        "`map`이 배열의 길이를 두 배로 만든다.",
        "이벤트를 부모에 등록해서 두 번 불린다.",
        "`dataset`에 같은 `id`를 두 번 적었다.",
        "있던 항목을 지우지 않고 새 항목을 덧붙인다.",
      ],
      answer: 3,
      explanation: "`append`는 있던 것을 두고 뒤에 더한다. `replaceChildren`으로 바꾸거나, 그리기 전에 비운다. `map`은 길이가 같은 새 배열을 만든다.",
    },
    {
      key: "c4",
      question: "`todos.filter((t) => t.id !== li.dataset.id)`로 지웠는데 아무것도 지워지지 않는다. `id`는 수다. 까닭은?",
      choices: [
        "`filter`는 원본 배열을 바꾸지 않기 때문이다.",
        "`dataset`의 값이 글이라 수와 언제나 다르기 때문이다.",
        "`li`에 `data-id`를 두면 요소를 지울 수 없기 때문이다.",
        "`!==`는 배열 안에서 쓸 수 없기 때문이다.",
      ],
      answer: 1,
      explanation: "`1 !== \"1\"`은 언제나 참이라 모두 남는다. `Number(li.dataset.id)`로 바꾼다. `filter`가 원본을 두는 것은 맞지만, 결과를 다시 대입했다면 문제가 되지 않는다.",
    },
    {
      key: "c5",
      question: "이벤트 위임에서 `const button = event.target.closest(\"button\");` 다음에 `if (!button) return;`이 필요한 까닭은?",
      choices: [
        "버튼이 두 개 이상이면 첫 번째만 남기기 위해서",
        "버튼이 아닌 곳을 누르면 `closest`가 `null`을 돌려주기 때문에",
        "`return`이 없으면 이벤트가 부모로 올라가지 않기 때문에",
        "`button`이 `disabled`이면 `false`가 되기 때문에",
      ],
      answer: 1,
      explanation: "목록의 글이나 빈 곳을 눌러도 같은 함수가 불린다. 그때 `button`은 `null`이라 다음 줄에서 `TypeError`가 난다. `return`은 함수를 끝낼 뿐 이벤트의 전달과는 관계가 없다.",
    },
  ],
  references: [
    { title: "MDN · 이벤트 버블링", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Event_bubbling", note: "버블링과 이벤트 위임" },
    { title: "MDN · Element: replaceChildren() (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceChildren", note: "자식을 한꺼번에 바꾸기(영문)" },
  ],
});
