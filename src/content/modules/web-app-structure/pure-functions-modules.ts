import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/pure-functions-modules";

export default defineLesson({
  id: "pure-functions-modules",
  title: "순수 함수와 모듈",
  tier: "core",
  requires: ["state-driven-render", "js-functions-scope"],
  goal: "현재 시각·저장소·화면을 사용하는 코드와 계산하는 코드를 분리해 계산을 순수 함수로 작성하고, 다른 파일에서 쓸 것만 `export`로 공개한다.",
  why: "할 일의 마감이 지났는지 알려 주는 기능을 만들었다. 이 기능이 맞게 동작하는지 확인하려면 컴퓨터의 날짜를 바꾸어 가며 실행해야 한다. 마감을 판정하는 코드가 현재 시각을 직접 읽기 때문이다. 시각을 전달받도록 고치면 원하는 시각을 넣어 바로 확인할 수 있다.",
  body: md`
### 순수 함수

어떤 함수는 같은 값을 전달해도 실행할 때마다 결과가 다르다. 실행한 뒤에 다른 데이터가 바뀌는 함수도 있다. 이런 함수는 맞게 동작하는지 확인하기 어렵다.

함수를 실행하는 것을 **호출(call)**이라 하고, 호출할 때 괄호 안에 전달하는 값을 **인자(argument)**라 한다. **순수 함수(pure function)**는 같은 인자에 항상 같은 값을 반환하고, 함수 밖의 데이터를 변경하지 않는 함수다. 두 조건을 나누면 다음과 같다.

1. 반환값이 인자로만 정해진다. 현재 시각, 무작위 수, \`localStorage\` 같은 저장소의 값을 직접 읽지 않는다.
2. 값을 반환하는 것 외에 아무것도 바꾸지 않는다. 전달받은 배열, 함수 밖의 변수, 화면이 호출하기 전과 같다.

다음 코드는 할 일을 추가하는 두 함수를 비교한다. \`addNow\`는 두 조건을 모두 어기고, \`add\`는 모두 만족한다. 함수를 호출한 뒤 원래 배열의 길이가 바뀌는지 확인한다.

- \`todos.push(값)\`: 배열 \`todos\`의 끝에 값을 추가한다. 원래 배열이 바뀐다.
- \`[...todos, 값]\`: \`todos\`의 원소를 차례로 저장하고 끝에 값을 추가한 새 배열을 만든다. 원래 배열은 그대로다.
- \`Math.random()\`: 0 이상 1 미만의 무작위 수를 반환한다.
- \`Date.now()\`: 현재 시각을 밀리초(1,000분의 1초) 단위의 수로 반환한다. 나중 시각일수록 큰 수다.

\`\`\`js-run
// 순수하지 않다: 호출할 때마다 결과가 다르고, 전달받은 배열을 바꾼다
function addNow(todos, text) {
  todos.push({ id: Math.random(), text, at: Date.now() });
  return todos;
}

// 순수 함수다: 필요한 값을 모두 인자로 받고, 새 배열을 반환한다
function add(todos, { id, text, at }) {
  return [...todos, { id, text, at }];
}

const changed = [{ id: 1, text: "장보기", at: 0 }];
addNow(changed, "운동하기");
console.log(changed.length);

const before = [{ id: 1, text: "장보기", at: 0 }];
const after = add(before, { id: 2, text: "운동하기", at: 100 });
console.log(before.length, after.length);
console.log(add(before, { id: 2, text: "운동하기", at: 100 })[1].at === after[1].at);
\`\`\`

\`\`\`output
2
1 2
true
\`\`\`

첫 줄의 2는 \`addNow\`가 전달받은 배열 \`changed\`에 할 일을 추가했다는 뜻이다. 둘째 줄을 보면 \`add\`를 호출한 뒤에도 \`before\`의 길이는 1 그대로이고, 반환된 \`after\`의 길이만 2다.

셋째 줄은 \`add\`를 같은 인자로 한 번 더 호출해 앞의 결과와 비교한다. \`[1]\`은 배열의 둘째 원소이고, \`at\`은 할 일을 추가한 시각이다. 같은 인자를 전달했으므로 두 결과의 \`at\`이 같아 \`true\`다. \`addNow\`는 \`at\`에 현재 시각을 저장하므로 호출할 때마다 값이 달라질 수 있다.

순수 함수는 다음과 같은 이유로 다루기 쉽다.

- 인자만 준비하면 되므로 맞게 동작하는지 확인하기 쉽다.
- 다른 데이터를 바꾸지 않으므로 어디에서 몇 번을 호출해도 된다.
- 결과가 잘못되었을 때 그 함수와 인자만 확인하면 된다.

### 부수 효과를 계산에서 분리하기

**부수 효과(side effect)**는 반환값을 계산하는 것 외에 함수 밖의 데이터나 화면을 변경하는 동작이다. 화면 바꾸기, \`localStorage\`에 저장하기, 서버에 데이터 보내기가 부수 효과다.

현재 시각이나 저장소의 값을 읽는 동작은 아무것도 바꾸지 않는다. 그러나 인자가 같아도 결과가 달라지게 하므로 부수 효과와 함께 계산에서 분리한다.

화면을 바꾸지 않는 앱은 없으므로 부수 효과를 모두 없앨 수는 없다. 대신 이벤트 리스너(이벤트가 발생하면 실행되는 함수)나 앱을 시작하는 코드에 **모아 두고**, 계산은 순수 함수로 작성한다.

다음 코드에서 이벤트 리스너는 현재 시각과 입력 칸의 값을 읽어 순수 함수 \`add\`에 전달하고, 반환된 배열로 상태를 바꾼다. \`setState\`는 [[lesson:state-driven-render]]에서 만든 함수다. \`isOverdue\`는 할 일의 마감 시각 \`due\`가 지났는지 계산하는 순수 함수다.

- \`crypto.randomUUID()\`: 다른 값과 겹치지 않는 식별용 문자열을 만든다.
- \`A && B\`: A와 B가 모두 참일 때만 참이다. '그리고'로 읽는다.

\`\`\`js
// 이벤트 리스너: 함수 밖의 값을 읽어 전달하고, 계산한 결과로 상태를 바꾼다
button.addEventListener("click", () => {
  const todo = { id: crypto.randomUUID(), text: input.value, at: Date.now() };
  setState({ todos: add(state.todos, todo) });
});

// 순수 함수: 전달받은 인자로 계산만 한다
const isOverdue = (todo, now) => !todo.done && todo.due < now;
\`\`\`

\`isOverdue\`는 \`Date.now()\`를 직접 호출하지 않고 현재 시각을 **인자 \`now\`로 받는다.** 끝내지 않은 할 일의 마감이 100이면, \`now\`에 99를 전달했을 때 \`false\`이고 101을 전달했을 때 \`true\`다. 어제나 내년의 시각도 전달할 수 있으므로, 컴퓨터의 날짜를 바꾸지 않고 결과를 확인할 수 있다.

:::warn 흔한 오해: 순수 함수로 만들면 매번 복사하므로 느리다
\`[...todos, todo]\`는 배열만 새로 만든다. 원소인 할 일 객체는 복사하지 않고 원래 배열과 같은 객체를 사용한다. 그래서 할 일이 천 개여도 복사는 매우 짧은 시간에 끝난다.

새 배열을 만들면 바뀌었는지 확인하기도 쉽다. 배열에 \`===\`를 쓰면 내용이 아니라 같은 배열인지를 비교한다. \`before === after\`가 \`true\`이면 바뀐 것이 없으므로 화면을 다시 그리지 않아도 된다.
:::

### 파일을 나누는 모듈

코드가 길어지면 한 파일에서 필요한 함수를 찾기 어렵고, 변수 이름도 겹치기 쉽다. **모듈(module)**은 기능별로 나누어 저장하고 다른 파일에서 가져와 사용하는 코드 파일이다. JavaScript에서는 파일 하나가 모듈 하나다.

앞에 \`export\`를 붙인 함수와 변수만 다른 파일에서 쓸 수 있다. 붙이지 않은 것은 그 파일 안에서만 쓸 수 있다.

다음 \`todos.js\`는 할 일의 규칙을 모은 모듈이다. \`isValid\`는 입력한 내용이 있고 길이가 50자 이하인지 확인한다. \`text.trim()\`은 문자열의 앞뒤 공백을 제거한 값이다. \`export\`가 있는 줄과 없는 줄을 구분해서 읽는다.

\`\`\`js
// todos.js
const MAX_LENGTH = 50;                       // export가 없으므로 이 파일에서만 쓴다

export function isValid(text) {
  return text.trim().length > 0 && text.length <= MAX_LENGTH;
}
export const countLeft = (todos) => todos.filter((t) => !t.done).length;
\`\`\`

다른 파일에서는 \`import\`로 가져온다. \`from\` 뒤의 \`"./todos.js"\`는 같은 폴더에 있는 \`todos.js\`를 뜻한다. 중괄호 안에는 \`export\`한 이름을 그대로 쓴다. 파일에서 대표로 하나만 내보낼 때는 \`export default function render() { … }\`처럼 \`export default\`를 쓴다. 이렇게 내보낸 것은 중괄호 없이 원하는 이름으로 가져온다.

\`\`\`js
// app.js
import { countLeft, isValid } from "./todos.js";      // export한 이름으로 가져온다
import render from "./view.js";                      // export default로 내보낸 것을 가져온다
\`\`\`

HTML에서는 처음 실행할 파일 하나만 지정한다. \`type="module"\`은 이 파일을 모듈로 실행하라는 뜻이다. \`app.js\`가 가져오는 다른 파일은 브라우저가 이어서 요청한다.

\`\`\`html
<script type="module" src="app.js"></script>
\`\`\`

모듈에는 다음과 같은 특징이 있다.

- 최상위(함수나 중괄호 밖)에서 선언한 변수도 \`export\`하지 않으면 그 파일에서만 쓸 수 있다. 다른 파일에 이름이 같은 변수가 있어도 충돌하지 않는다.
- 여러 파일에서 가져와도 모듈의 코드는 **한 번만** 실행된다. 모듈 안의 변수도 하나뿐이어서 모든 파일이 같은 변수를 사용한다.
- 모듈은 브라우저가 HTML을 모두 읽은 뒤에 실행된다.
- HTML 파일을 더블 클릭해서 열면 모듈을 불러올 수 없다. 이렇게 연 페이지에서는 브라우저가 보안을 위해 모듈 파일을 읽지 못하게 한다. 개발용 서버(내 컴퓨터에서 실행하는 웹 서버)를 통해 열어야 한다.
- 브라우저는 파일마다 따로 요청하므로, 파일이 수백 개이면 요청도 수백 번이다. 그래서 사용자에게 공개할 때는 Vite 같은 도구로 여러 파일을 몇 개로 합친다.

이 사이트의 실습은 파일 하나로 실행하므로 \`import\`를 쓰지 않는다. 대신 둘째 실습에서 함수를 사용해 외부에 공개할 것과 공개하지 않을 것을 나눈다.

### 파일을 나누는 기준

기능 하나를 고칠 때 **함께 바뀌는 코드**를 한 파일에 모은다. '모든 상수', '모든 함수'처럼 종류로 나누면 기능 하나를 고칠 때 여러 파일을 열어야 한다. 할 일 앱은 다음과 같이 나눌 수 있다.

| 파일 | 모아 둘 코드 |
| --- | --- |
| \`todos.js\` | 할 일의 규칙과 계산 |
| \`api.js\` | 서버에 보내는 요청과 응답 처리 |
| \`view.js\` | 화면을 그리는 코드 |

가져오는 방향도 한쪽으로 정한다. \`view.js\`는 \`todos.js\`를 가져와 쓰지만, \`todos.js\`는 \`view.js\`를 가져오지 않는다. 계산하는 파일이 화면을 그리는 파일을 가져오면, 계산만 확인하려고 해도 화면이 필요해진다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "배열을 작은 수부터 정렬하는 두 함수를 비교하는 코드입니다. `join(\" \")`은 원소 사이에 공백을 넣어 이은 문자열을 반환합니다. 출력되는 두 줄을 순서대로 쓰십시오.",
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
      explanation: "`toSorted`는 정렬한 새 배열을 반환하므로 `a`는 3 1 2 그대로다. `sort`는 전달받은 배열 자체를 정렬하므로 `b`는 1 2 3으로 바뀐다. 배열에 `===`를 쓰면 내용이 아니라 같은 배열인지를 비교한다. `sortPure(a)`는 새 배열이라 `false`이고, `sortMutate(b)`는 `b` 자체를 반환하므로 `true`다. 반환값만 보면 두 함수의 결과가 같아 보여서, 원래 배열이 바뀐 것을 늦게 발견하기 쉽다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "함수 `badge(todo)`는 할 일 옆에 표시할 문구를 반환한다. `todo.due < Date.now()`이면 `\"지남\"`이다. 아니면 `localStorage.getItem(\"lang\")`이 `\"en\"`일 때 `\"Due\"`, 그 밖에는 `\"예정\"`이다. 이 함수가 맞게 동작하는지 확인하려면 무엇을 준비해야 하는지 쓰고, 확인하기 쉽게 고친 코드를 쓰라.",
      answer: md`
결과가 현재 시각과 저장소의 값에 따라 달라지므로 두 가지를 준비해야 한다. 먼저 실행할 때마다 현재 시각보다 앞이거나 뒤인 마감을 새로 계산한다. 그리고 \`localStorage\`에 언어를 저장했다가, 확인이 끝나면 원래 값으로 되돌린다. 마감을 특정 날짜로 고정하면, 오늘은 맞던 결과가 그 날짜가 지난 뒤에는 달라진다.

함수 안에서 직접 읽던 두 값을 인자로 받게 고친다.

\`\`\`js
function badge(todo, { now, lang }) {
  if (todo.due < now) return "지남";
  return lang === "en" ? "Due" : "예정";
}
\`\`\`

호출하는 코드에서 \`badge(todo, { now: Date.now(), lang: localStorage.getItem("lang") })\`처럼 값을 읽어 전달한다. 동작을 확인할 때는 원하는 시각과 언어를 인자로 전달하면 된다.
`,
      keyPoints: [
        "결과가 현재 시각과 저장소의 값에 따라 달라진다고 썼다.",
        "두 값을 인자로 받게 고쳤다.",
        "호출하는 코드에서 시각과 저장소의 값을 읽어 전달한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "다음 가운데 순수 함수는?",
      choices: [
        "`todos`를 정렬해 화면에 표시하는 함수",
        "`todos.push`로 할 일을 하나 추가하고 `todos`를 반환하는 함수",
        "`todos`와 `now`를 받아 마감이 지난 것만 새 배열로 반환하는 함수",
        "`localStorage`에서 `todos`를 읽어 반환하는 함수",
      ],
      answer: 2,
      explanation: "마감이 지난 것만 반환하는 함수는 필요한 값을 모두 인자로 받고 새 배열만 반환하므로 순수 함수다. 정렬해 화면에 표시하는 함수는 화면을 바꾼다. `push`를 쓰는 함수는 전달받은 배열을 바꾼다. `localStorage`를 읽는 함수는 인자가 같아도 저장된 값에 따라 결과가 달라진다.",
    },
    {
      key: "c2",
      question: "화면을 바꾸거나 서버에 데이터를 보내는 코드처럼 부수 효과가 있는 코드는 어떻게 다루는 것이 알맞은가?",
      choices: [
        "앱에서 모두 없앤다.",
        "계산하는 함수마다 조금씩 나누어 작성한다.",
        "`try`/`catch`로 감싸 순수 함수로 만든다.",
        "이벤트 리스너나 앱을 시작하는 코드에 모은다.",
      ],
      answer: 3,
      explanation: "부수 효과를 정해진 곳에 모으면 나머지 계산은 순수 함수가 되어, 인자만 전달해 확인할 수 있다. 화면을 바꾸고 데이터를 저장하는 동작은 앱에 꼭 필요하므로 모두 없앨 수는 없다. 계산하는 함수마다 나누어 작성하면 그 함수들은 순수 함수가 아니게 된다. `try`/`catch`는 오류를 처리할 뿐, 함수 밖의 데이터를 바꾸는 동작을 없애지 않는다.",
    },
    {
      key: "c3",
      question: "모듈 `todos.js`에서 `const MAX = 50;`을 `export` 없이 선언했다. 다른 모듈 `app.js`에서 `MAX`를 쓰려고 하면 어떻게 되는가?",
      choices: [
        "가져올 수 없다. `todos.js` 안에서만 쓸 수 있다.",
        "`window.MAX`로 읽을 수 있다.",
        "`import` 없이 이름만 쓰면 된다.",
        "`todos.js`가 한 번 실행된 뒤에는 읽을 수 있다.",
      ],
      answer: 0,
      explanation: "모듈에서 선언한 변수는 그 파일 안에서만 쓸 수 있고, `export`한 것만 다른 파일에서 `import`로 가져올 수 있다. 모듈이 이미 실행되었는지와는 관계가 없다. `window`는 한 페이지의 모든 스크립트가 함께 쓰는 객체다. 모듈이 아닌 일반 스크립트에서 `var`로 선언한 변수는 `window`의 속성이 되지만, 모듈의 변수는 `window`의 속성이 되지 않는다.",
    },
    {
      key: "c4",
      question: "같은 모듈을 파일 세 개에서 `import`했다. 그 모듈의 최상위 코드(함수 밖에 있는 코드)는 몇 번 실행되는가?",
      choices: ["0번", "1번", "3번", "이름을 쓸 때마다"],
      answer: 1,
      explanation: "모듈은 처음 가져올 때 한 번 실행되고, 다른 파일에서 다시 가져오면 이미 실행한 결과를 함께 사용한다. 가져온 파일의 수나 이름을 사용한 횟수만큼 실행되지 않으며, 한 번도 실행되지 않는 것도 아니다. 그래서 세 파일은 모듈 안의 같은 변수를 사용한다. 앱 전체에서 상태를 하나만 두려고 할 때 이 성질을 이용한다.",
    },
    {
      key: "c5",
      question: "계산만 하는 `todos.js`가 화면을 그리는 `view.js`를 `import`한다. 어떤 문제가 생기는가?",
      choices: [
        "`import`는 한 파일에 한 번만 쓸 수 있다.",
        "계산하는 파일은 `export`를 쓸 수 없게 된다.",
        "계산만 확인하거나 다른 곳에서 쓰려고 해도 화면 코드가 필요해진다.",
        "`view.js`가 두 번 실행되어 화면이 두 번 그려진다.",
      ],
      answer: 2,
      explanation: "`todos.js`를 가져오면 `view.js`도 함께 실행되므로, 서버처럼 화면이 없는 곳에서는 계산하는 함수를 쓸 수 없다. 화면을 그리는 파일이 계산하는 파일을 가져오는 한쪽 방향으로 정해야 한다. `import`는 한 파일에서 여러 번 쓸 수 있고, `import`를 쓴 파일도 `export`를 쓸 수 있다. 모듈은 한 번만 실행되므로 화면이 두 번 그려지지도 않는다.",
    },
  ],
  references: [
    { title: "MDN · JavaScript 모듈", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Modules", note: "`export`와 `import`를 쓰는 여러 형식" },
    { title: "React · 컴포넌트를 순수하게 유지하기", url: "https://ko.react.dev/learn/keeping-components-pure", note: "화면을 그리는 함수도 순수 함수여야 하는 이유" },
  ],
});
