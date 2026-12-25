import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/reducer-undo";

export default defineLesson({
  id: "reducer-undo",
  title: "리듀서와 실행 취소",
  tier: "supplement",
  requires: ["pure-functions-modules", "state-driven-render"],
  goal: "상태의 변화를 동작을 받는 순수 함수 하나로 모으고, 지난 상태를 보관해 실행 취소와 다시 실행을 만든다.",
  why: "할 일을 잘못 지웠을 때 되돌릴 수 있으면 지울 때마다 확인 창을 띄우지 않아도 된다. 상태를 새 값으로 바꾸어 왔다면 되돌리기는 이전 값을 꺼내는 일이다.",
  body: md`
### 동작을 자료로 적는다

이벤트 처리 함수마다 상태를 바꾸는 방법을 적으면 규칙이 화면 곳곳에 흩어진다. 대신 **무슨 일이 일어났는지**를 객체로 적어 보내고, 상태를 바꾸는 규칙은 함수 하나에 모은다. 이 객체를 **액션**, 함수를 **리듀서**라 부른다.

\`\`\`js-run
function reducer(state, action) {
  switch (action.type) {
    case "added":
      return [...state, { id: action.id, text: action.text, done: false }];
    case "toggled":
      return state.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t));
    case "removed":
      return state.filter((t) => t.id !== action.id);
    default:
      throw new Error(\`모르는 동작: \${action.type}\`);
  }
}

const actions = [
  { type: "added", id: 1, text: "장보기" },
  { type: "added", id: 2, text: "운동하기" },
  { type: "toggled", id: 1 },
  { type: "removed", id: 2 },
];
console.log(actions.reduce(reducer, []));      // 배열의 reduce와 모양이 같다
\`\`\`

\`\`\`output
[{ id: 1, text: "장보기", done: true }]
\`\`\`

- 리듀서는 \`(지금 상태, 액션) → 다음 상태\`인 **순수 함수**다. 시각과 무작위 id는 리듀서 안에서 만들지 않고 액션에 담아 넘긴다.
- 동작의 기록만 있으면 어떤 상태든 다시 만들 수 있다. "이렇게 하면 이상해져요"라는 신고를 그대로 재현한다.
- 액션의 이름은 \`setTodos\`보다 \`added\`, \`removed\`처럼 **일어난 일**로 짓는다. 기록을 읽을 때 뜻이 보인다.

상태가 두세 개이고 규칙이 단순하면 \`setState\`로 충분하다. 여러 이벤트가 같은 상태를 서로 다른 방법으로 바꾸기 시작할 때 리듀서로 옮긴다.

### 실행 취소

상태를 고치지 않고 새로 만들어 왔으므로 지난 상태가 그대로 남아 있다. 세 칸으로 나누어 보관한다.

| 동작 | \`past\` | \`present\` | \`future\` |
| --- | --- | --- | --- |
| 처음 | \`[]\` | A | \`[]\` |
| B로 바꿈 | \`[A]\` | B | \`[]\` |
| C로 바꿈 | \`[A, B]\` | C | \`[]\` |
| 실행 취소 | \`[A]\` | B | \`[C]\` |
| 다시 실행 | \`[A, B]\` | C | \`[]\` |
| 실행 취소 뒤 D로 바꿈 | \`[A, B]\` | D | \`[]\` |

마지막 줄이 중요하다. 되돌린 뒤 **새로 바꾸면 다시 실행할 것을 버린다.** 남겨 두면 D 다음에 C가 나오는, 실제로는 없던 순서가 생긴다.

:::warn 흔한 오해: 상태를 계속 보관하면 메모리가 금방 찬다
\`map\`과 \`[...]\`은 바뀐 객체만 새로 만들고 나머지는 앞의 것을 함께 가리킨다. 할 일 천 개에서 하나를 바꾸면 새로 생기는 것은 배열 하나와 객체 하나다. 그래도 끝없이 쌓이지 않게 50~100번 정도로 한도를 둔다.
:::

### 무엇을 되돌리는가

화면에서 되돌릴 만한 것만 기록한다. 필터를 바꾸거나 메뉴를 연 것까지 넣으면 실행 취소를 여러 번 눌러야 원하는 곳에 간다. 글자 입력은 한 글자가 아니라 잠깐 멈춘 때마다 하나로 묶는다. 이미 서버에 보낸 것은 상태만 되돌려서는 되돌아가지 않으므로, 되돌리는 요청을 따로 보낸다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
let past = [], present = 0, future = [];
const change = (value) => { past = [...past, present]; present = value; future = []; };
const undo = () => { future = [present, ...future]; present = past.at(-1); past = past.slice(0, -1); };

change(1);
change(2);
change(3);
undo();
undo();
change(9);
console.log(past.join(" "), "|", present, "|", future.length);
`,
      expected: "0 1 | 9 | 0",
      explanation: "두 번 되돌리면 지금은 1이고 앞날에 2와 3이 있다. 새로 9로 바꾸면 1이 지난 상태로 가고 앞날은 비워진다. 2와 3으로는 더 돌아갈 수 없다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "리듀서 안에서 `id: Date.now()`로 새 할 일의 id를 만들었다. 동작의 기록을 다시 실행해 버그를 재현하려 할 때 생기는 문제를 설명하고 고치는 방법을 쓰라.",
      answer: md`
다시 실행하면 시각이 달라 새 할 일의 id가 처음과 다르다. 기록에 있는 \`{ type: "toggled", id: 1700000000000 }\`이 가리키는 할 일이 없어 완료되지 않고, 버그가 재현되지 않는다. 같은 상태와 같은 액션인데 결과가 달라졌으므로 리듀서가 순수하지 않은 것이다.

id를 이벤트 처리 함수에서 만들어 액션에 담는다. \`dispatch({ type: "added", id: Date.now(), text })\`처럼 보내면 기록에 id가 남아, 다시 실행해도 같은 할 일이 만들어진다.
`,
      keyPoints: [
        "다시 실행하면 `id`가 달라진다고 썼다.",
        "뒤의 동작이 가리키는 할 일을 찾지 못한다고 설명했다.",
        "`id`를 밖에서 만들어 액션에 담는다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "리듀서 안에 두면 안 되는 것은?",
      choices: [
        "배열을 `filter`로 걸러 새 배열을 만드는 코드",
        "서버에 저장을 요청하는 코드",
        "액션의 종류에 따라 나누는 `switch`",
        "바뀐 것이 없을 때 받은 상태를 그대로 돌려주는 코드",
      ],
      answer: 1,
      explanation: "요청은 바깥을 바꾸는 부수 효과다. 기록을 다시 실행할 때마다 서버에 또 저장된다. 요청은 이벤트 처리 쪽에서 하고 결과를 액션으로 보낸다.",
    },
    {
      key: "c2",
      question: "A → B → C로 바꾼 뒤 실행 취소를 한 번 하고 D로 바꾸었다. 이제 다시 실행을 누르면?",
      choices: [
        "C가 된다.",
        "B가 된다.",
        "A가 된다.",
        "아무 일도 없다.",
      ],
      answer: 3,
      explanation: "새로 바꾸는 순간 다시 실행할 것(C)을 버린다. 남겨 두면 D 다음에 C가 되는데, 그런 순서는 실제로 없었다.",
    },
    {
      key: "c3",
      question: "액션의 이름으로 가장 알맞은 것은?",
      choices: [
        "`removed`",
        "`setTodos`",
        "`update`",
        "`buttonClicked`",
      ],
      answer: 0,
      explanation: "무슨 일이 일어났는지 드러나야 기록을 읽을 수 있다. `setTodos`와 `update`는 무엇이 바뀌었는지 모르고, `buttonClicked`는 어느 버튼이 무엇을 했는지 알 수 없다.",
    },
    {
      key: "c4",
      question: "상태를 `push`와 `splice`로 직접 고치는 앱에 실행 취소를 붙이려 한다. 가장 먼저 부딪히는 문제는?",
      choices: [
        "배열에는 `past`라는 이름을 쓸 수 없다.",
        "실행 취소 버튼에 이벤트를 등록할 수 없다.",
        "보관해 둔 지난 상태까지 함께 바뀐다.",
        "`splice`는 돌려주는 값이 없다.",
      ],
      answer: 2,
      explanation: "`past`에 넣은 것과 지금 상태가 같은 배열이라 모두 같은 내용이 된다. 바꿀 때마다 새 배열을 만들어야 지난 상태가 남는다.",
    },
  ],
  references: [
    { title: "React · state 로직을 리듀서로 작성하기", url: "https://ko.react.dev/learn/extracting-state-logic-into-a-reducer", note: "setState에서 리듀서로 옮기는 과정" },
    { title: "Redux · Implementing Undo History (영문)", url: "https://redux.js.org/usage/implementing-undo-history", note: "past, present, future로 되돌리기(영문)" },
  ],
});
