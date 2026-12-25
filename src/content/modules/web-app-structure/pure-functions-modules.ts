import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/pure-functions-modules";

export default defineLesson({
  id: "pure-functions-modules",
  title: "순수 함수와 모듈",
  tier: "core",
  requires: ["state-driven-render", "js-functions-scope"],
  goal: "계산하는 코드를 시각·저장소·화면과 떼어 순수 함수로 만들고, 파일마다 공개할 것만 내보낸다.",
  why: "\"마감이 지났는지\"를 확인하려고 컴퓨터의 날짜를 바꾸어 가며 시험하는 일이 생긴다. 함수가 지금 시각을 스스로 읽기 때문이다.",
  body: md`
### 순수 함수

**순수 함수**는 두 가지를 지킨다.

1. 같은 인자를 넣으면 언제나 같은 값을 돌려준다.
2. 돌려주는 것 말고는 아무것도 바꾸지 않는다. 받은 배열도, 바깥의 변수도, 화면도 그대로다.

\`\`\`js-run
// 순수하지 않다: 부를 때마다 결과가 달라지고, 받은 배열을 바꾼다
function addNow(todos, text) {
  todos.push({ id: Math.random(), text, at: Date.now() });
  return todos;
}

// 순수하다: 필요한 것을 모두 받고, 새 배열을 돌려준다
function add(todos, { id, text, at }) {
  return [...todos, { id, text, at }];
}

const before = [{ id: 1, text: "장보기", at: 0 }];
const after = add(before, { id: 2, text: "운동하기", at: 100 });
console.log(before.length, after.length);
console.log(add(before, { id: 2, text: "운동하기", at: 100 })[1].at === after[1].at);
\`\`\`

\`\`\`output
1 2
true
\`\`\`

순수 함수는 시험하기 쉽고(준비할 것이 인자뿐이다), 어디서 불러도 안전하고, 결과가 이상하면 그 함수만 보면 된다.

### 바깥과 닿는 일은 가장자리로

시각 읽기, 무작위, 저장소, 네트워크, 화면을 바꾸는 일을 **부수 효과**라 한다. 부수 효과가 없는 앱은 없다. 없애는 것이 아니라 **한곳으로 모은다.**

\`\`\`js
// 가장자리: 바깥에서 값을 가져와 넘기고, 결과를 바깥에 쓴다
button.addEventListener("click", () => {
  const todo = { id: crypto.randomUUID(), text: input.value, at: Date.now() };
  setState({ todos: add(state.todos, todo) });
});

// 가운데: 계산만 한다
export const isOverdue = (todo, now) => !todo.done && todo.due < now;
\`\`\`

\`isOverdue\` 안에서 \`Date.now()\`를 부르지 않고 \`now\`를 **받는 것**이 핵심이다. 어제든 내년이든 넣어서 확인할 수 있다.

:::warn 흔한 오해: 순수 함수로 만들면 매번 복사하므로 느리다
\`[...todos, todo]\`는 배열의 칸만 새로 만들고 안의 객체는 그대로 가리킨다. 항목이 천 개여도 순식간이다. 오히려 \`before === after\`만 비교해 바뀌었는지 알 수 있어, 바뀌지 않은 화면을 다시 그리지 않을 수 있다.
:::

### 파일을 나누는 모듈

파일 하나가 모듈 하나다. \`export\`한 것만 바깥에서 쓸 수 있고, 나머지는 파일 안에 숨는다.

\`\`\`js
// todos.js
const MAX_LENGTH = 50;                       // 내보내지 않았다. 이 파일에서만 쓴다

export function isValid(text) {
  return text.trim().length > 0 && text.length <= MAX_LENGTH;
}
export const countLeft = (todos) => todos.filter((t) => !t.done).length;
\`\`\`

\`\`\`js
// app.js
import { countLeft, isValid } from "./todos.js";      // 이름으로 가져온다
import render from "./render.js";                      // export default로 내보낸 것
\`\`\`

\`\`\`html
<script type="module" src="app.js"></script>
\`\`\`

- 모듈의 최상위 변수는 그 파일의 것이다. 다른 파일과 이름이 겹쳐도 괜찮다.
- 여러 곳에서 가져와도 파일은 **한 번만** 실행된다. 그래서 모듈 안의 변수는 앱 전체에서 하나다.
- 모듈은 저절로 늦게(HTML을 다 읽은 뒤에) 실행되고, 파일을 직접 열면 동작하지 않아 개발용 서버가 필요하다.
- 파일이 수백 개면 요청도 수백 번이다. 배포할 때는 Vite 같은 도구로 묶는다.

이 사이트의 실습에서는 파일을 따로 가져올 수 없으므로 \`import\`를 쓰지 않는다. 다음 실습에서는 함수로 공개할 것과 숨길 것을 나눈다.

### 무엇을 기준으로 나누는가

**함께 바뀌는 것끼리** 모은다. "모든 상수", "모든 함수"처럼 종류로 나누면 기능 하나를 고칠 때 여러 파일을 열어야 한다. 할 일의 규칙은 \`todos.js\`에, 서버와의 통신은 \`api.js\`에, 화면은 \`view.js\`에 둔다. 계산하는 모듈이 화면 모듈을 가져오지 않게 한다. 방향이 한쪽이어야 따로 시험할 수 있다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 두 줄을 적으십시오.",
      code: js`
const sortPure = (list) => list.toSorted((a, b) => a - b);
const sortMutate = (list) => list.sort((a, b) => a - b);

const a = [3, 1, 2];
const b = [3, 1, 2];
sortPure(a);
sortMutate(b);

console.log(a.join(" "), b.join(" "));
console.log(sortPure(a) === a, sortMutate(b) === b);
`,
      expected: "3 1 2 1 2 3\nfalse true",
      explanation: "`toSorted`는 새 배열을 돌려주어 `a`가 그대로다. `sort`는 받은 배열 자체를 바꾸고 그것을 돌려준다. 돌려받은 값만 보면 둘이 같아 보여서 실수를 늦게 알게 된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "함수 `function badge(todo) { return todo.due < Date.now() ? \"지남\" : localStorage.getItem(\"lang\") === \"en\" ? \"Due\" : \"예정\"; }`를 시험하려면 무엇을 준비해야 하는지 쓰고, 시험하기 쉽게 고친 코드를 쓰라.",
      answer: md`
지금 시각과 저장소의 값에 따라 결과가 달라진다. 시험하려면 컴퓨터의 시각에 맞춘 날짜를 만들고, \`localStorage\`에 언어를 넣었다가 되돌려야 한다. 내일 실행하면 실패하는 시험이 되기도 한다.

바깥의 값을 인자로 받는다.

\`\`\`js
function badge(todo, { now, lang }) {
  if (todo.due < now) return "지남";
  return lang === "en" ? "Due" : "예정";
}
\`\`\`

부르는 쪽에서 \`badge(todo, { now: Date.now(), lang: localStorage.getItem("lang") })\`로 넘긴다. 시험에서는 원하는 시각과 언어를 그냥 넣으면 된다.
`,
      keyPoints: [
        "시각과 저장소에 기대고 있다고 짚었다.",
        "두 값을 인자로 받게 고쳤다.",
        "부르는 쪽에서 바깥의 값을 읽어 넘긴다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "순수 함수는?",
      choices: [
        "`todos`를 정렬해 화면에 쓰는 함수",
        "`todos.push`로 하나 더해 돌려주는 함수",
        "`todos`와 `now`를 받아 마감이 지난 것만 새 배열로 돌려주는 함수",
        "`localStorage`에서 `todos`를 읽어 돌려주는 함수",
      ],
      answer: 2,
      explanation: "필요한 것을 모두 인자로 받고 새 배열만 돌려준다. 나머지는 화면이나 받은 배열을 바꾸거나, 인자가 아닌 바깥의 값에 따라 결과가 달라진다.",
    },
    {
      key: "c2",
      question: "부수 효과가 있는 코드를 어떻게 다루는 것이 알맞은가?",
      choices: [
        "앱에서 모두 없앤다.",
        "계산하는 함수마다 조금씩 나누어 넣는다.",
        "`try`/`catch`로 감싸 순수하게 만든다.",
        "이벤트 처리나 시작하는 곳처럼 가장자리에 모은다.",
      ],
      answer: 3,
      explanation: "화면과 통신이 없으면 앱이 아니다. 가장자리에 모으면 가운데의 계산을 쉽게 시험할 수 있다. 감싼다고 결과가 인자만으로 정해지지는 않는다.",
    },
    {
      key: "c3",
      question: "`todos.js`에서 `const MAX = 50;`을 `export` 없이 적었다. `app.js`에서 쓰려고 하면?",
      choices: [
        "가져올 수 없다. 파일 안에 숨어 있다.",
        "`window.MAX`로 읽을 수 있다.",
        "`import` 없이 이름만 적으면 된다.",
        "한 번 실행된 뒤에는 읽을 수 있다.",
      ],
      answer: 0,
      explanation: "모듈의 변수는 그 파일의 것이고 `export`한 것만 바깥에서 가져올 수 있다. 모듈이 아닌 보통 스크립트에서 `var`로 적은 변수만 `window`에 붙는다.",
    },
    {
      key: "c4",
      question: "같은 모듈을 파일 세 개에서 `import`했다. 그 모듈의 최상위 코드는 몇 번 실행되는가?",
      choices: ["0번", "1번", "3번", "이름을 쓸 때마다"],
      answer: 1,
      explanation: "처음 가져올 때 한 번 실행하고 그 결과를 함께 쓴다. 그래서 모듈 안의 변수는 세 파일이 같은 것을 본다. 저장소나 상태를 하나만 두고 싶을 때 이 성질을 쓴다.",
    },
    {
      key: "c5",
      question: "계산만 하는 `todos.js`가 화면을 그리는 `view.js`를 `import`한다. 문제는?",
      choices: [
        "`import`는 한 파일에 한 번만 쓸 수 있다.",
        "계산하는 파일은 `export`를 쓸 수 없게 된다.",
        "계산을 시험하거나 다시 쓰려면 화면까지 필요해진다.",
        "`view.js`가 두 번 실행되어 화면이 두 번 그려진다.",
      ],
      answer: 2,
      explanation: "화면이 계산을 가져오는 한쪽 방향이어야 계산을 따로 쓸 수 있다. 거꾸로 이어지면 서버나 시험 환경처럼 화면이 없는 곳에서 쓸 수 없다. 모듈은 한 번만 실행된다.",
    },
  ],
  references: [
    { title: "MDN · JavaScript 모듈", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Modules", note: "export와 import의 모든 형태" },
    { title: "React · 컴포넌트를 순수하게 유지하기", url: "https://ko.react.dev/learn/keeping-components-pure", note: "순수 함수가 화면을 그리는 데 왜 필요한지" },
  ],
});
