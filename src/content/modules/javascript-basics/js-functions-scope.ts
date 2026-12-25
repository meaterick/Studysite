import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-functions-scope";

export default defineLesson({
  id: "js-functions-scope",
  title: "함수와 스코프",
  tier: "core",
  requires: ["js-control-flow"],
  goal: "함수를 만들어 값을 주고받고, 이름이 보이는 범위를 판정하며, 함수를 다른 함수에 값으로 넘긴다.",
  why: "버튼을 눌렀을 때 할 일은 '함수'로 적어 브라우저에 넘긴다. 넘기는 것과 실행하는 것을 구분하지 못하면 누르지 않았는데 저장되고, 눌러도 아무 일이 없는 화면이 된다.",
  body: md`
### 받는 값과 돌려주는 값

함수는 계산에 이름을 붙인 것이다. 괄호 안의 **매개변수**로 값을 받고 \`return\`으로 결과를 돌려준다.

\`\`\`js-run
function withTax(price, rate = 0.1) {
  return price + price * rate;
}

console.log(withTax(1000));         // rate를 주지 않으면 0.1을 쓴다
console.log(withTax(1000, 0));      // 0은 준 값이므로 그대로 쓴다

function hello(name) {
  console.log("안녕하세요,", name);  // 출력만 하고 돌려주지 않는다
}
const result = hello("민지");
console.log(result);
\`\`\`

\`\`\`output
1100
1000
안녕하세요, 민지
undefined
\`\`\`

- \`return\`을 만나면 함수는 그 자리에서 끝난다. 뒤의 코드는 실행하지 않는다.
- 돌려주는 값이 없는 함수의 결과는 \`undefined\`다. **출력하는 것과 돌려주는 것은 다르다.** 출력한 글은 다른 계산에 쓸 수 없다.
- 기본값은 값을 주지 않았거나 \`undefined\`일 때만 쓴다.

### 화살표 함수

짧은 함수는 \`=>\`로 쓴다. 아래 셋은 같은 일을 한다.

\`\`\`js
function double(x) { return x * 2; }
const double2 = (x) => { return x * 2; };
const double3 = (x) => x * 2;               // 중괄호가 없으면 식의 값을 돌려준다
\`\`\`

:::warn 흔한 실수: 중괄호를 쓰고 return을 빠뜨린다
\`(x) => { x * 2; }\`는 언제나 \`undefined\`를 돌려준다. 중괄호를 쓰면 여러 줄을 적을 수 있는 대신 \`return\`도 직접 적어야 한다.
:::

### 함수도 값이다

함수를 변수에 담고, 다른 함수에 넘길 수 있다. 넘겨받은 쪽이 알맞은 때에 부르는 함수를 **콜백**이라 한다.

\`\`\`js-run
function repeat(times, action) {
  for (let i = 1; i <= times; i++) action(i);
}

const cheer = (i) => console.log(i, "번째");
repeat(2, cheer);                         // 함수를 넘긴다
repeat(2, (i) => console.log(i * 100));   // 이름 없이 바로 적어도 된다
\`\`\`

\`\`\`output
1 번째
2 번째
100
200
\`\`\`

| 쓴 것 | 뜻 | 쓰는 곳 |
| --- | --- | --- |
| \`cheer\` | 함수 자체 | 나중에 부르도록 넘길 때 |
| \`cheer(3)\` | 지금 실행한 **결과** | 결과가 필요할 때 |

\`button.addEventListener("click", save)\`는 누를 때 \`save\`를 부르게 한다. \`save()\`라고 쓰면 화면이 열리자마자 저장하고, 그 결과인 \`undefined\`를 넘긴다. 눌러도 아무 일이 없다.

### 이름이 보이는 범위: 스코프

\`const\`와 \`let\`으로 만든 이름은 그것을 둘러싼 **중괄호 안에서만** 보인다. 안쪽에서는 바깥쪽 이름이 보이지만, 바깥쪽에서는 안쪽 이름이 보이지 않는다.

\`\`\`js-run
const shipping = 3000;

function checkout(total) {
  if (total >= 50000) {
    const message = "무료 배송";
    console.log(message, total);
  } else {
    console.log("배송비", shipping);   // 바깥쪽 이름을 쓸 수 있다
  }
  console.log(typeof message);         // if 안에서 만든 이름은 여기서 보이지 않는다
}

checkout(60000);
checkout(10000);
\`\`\`

\`\`\`output
무료 배송 60000
undefined
배송비 3000
undefined
\`\`\`

이름을 찾을 때는 가장 안쪽에서 시작해 한 겹씩 바깥으로 나간다. 안쪽에 같은 이름이 있으면 그것을 쓰고 바깥쪽 것은 그대로 남는다. 맨 바깥까지 없으면 \`ReferenceError: … is not defined\`가 난다.

바깥쪽 변수를 함수 안에서 바꿀 수도 있다. 그러면 함수를 언제 몇 번 불렀는지에 따라 결과가 달라져 실수를 찾기 어렵다. 필요한 값은 **매개변수로 받고 결과는 돌려준다.**

### 부르는 순서

\`function 이름()\`으로 선언한 함수는 선언보다 위에서도 부를 수 있다. \`const\`나 \`let\`에 담은 함수는 그 줄이 실행된 뒤에만 쓸 수 있다. 먼저 쓰면 \`ReferenceError: Cannot access 'f' before initialization\`이 난다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
let count = 1;

function add(step = 2) {
  let count = 10;
  count += step;
  return count;
}

console.log(add(), add(5), count);
`,
      expected: "12 15 1",
      explanation: "함수 안에서 `let`으로 만든 `count`는 바깥의 `count`와 다른 변수다. 부를 때마다 10에서 새로 시작하므로 12와 15가 나오고, 바깥의 `count`는 1로 남는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "저장 버튼의 코드가 `button.addEventListener(\"click\", save(draft))`로 되어 있다. 화면을 열 때와 버튼을 누를 때 어떤 일이 일어나는지 쓰고, `draft`를 넘기면서 바르게 고친 코드를 쓰라.",
      answer: md`
화면을 여는 순간 이 줄이 실행되면서 \`save(draft)\`를 바로 부른다. 그래서 누르지 않았는데 저장된다. \`addEventListener\`에는 그 결과가 넘어간다. \`save\`가 함수를 돌려주지 않으면 누를 때 실행할 것이 없으므로, 버튼을 눌러도 아무 일이 없다.

누를 때 부를 함수를 새로 만들어 넘긴다. \`button.addEventListener("click", () => save(draft))\`로 고친다.
`,
      keyPoints: [
        "화면을 열 때 바로 실행된다고 설명했다.",
        "버튼을 눌러도 실행되지 않는 까닭을 넘어간 값으로 설명했다.",
        "화살표 함수로 감싸 넘기는 코드로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const add = (a, b) => { a + b; };`를 만들고 `add(1, 2)`를 부른 결과는?",
      choices: ["`3`", "`undefined`", "`SyntaxError`", "`\"12\"`"],
      answer: 1,
      explanation: "중괄호를 쓴 화살표 함수는 `return`이 있어야 값을 돌려준다. `(a, b) => a + b`로 쓰면 3이다. 문법은 맞으므로 오류는 나지 않는다.",
    },
    {
      key: "c2",
      question: "`function greet(name = \"손님\") { return name; }`에서 결과가 `\"손님\"`인 호출은?",
      choices: ['`greet("")`', "`greet(null)`", "`greet(undefined)`", "`greet(0)`"],
      answer: 2,
      explanation: "기본값은 값을 주지 않았거나 `undefined`일 때만 쓴다. `null`, 빈 글, 0은 준 값이므로 그대로 돌려준다.",
    },
    {
      key: "c3",
      question: "`if (ok) { const text = \"저장됨\"; } console.log(text);`를 실행하면?",
      choices: [
        "`ok`가 참이면 \"저장됨\"이 출력된다.",
        "`undefined`가 출력된다.",
        "빈 줄이 출력된다.",
        "`text`가 없다는 `ReferenceError`가 난다.",
      ],
      answer: 3,
      explanation: "`const`로 만든 이름은 중괄호 안에서만 보인다. 밖에서도 쓰려면 `let text = \"\";`를 `if`보다 앞에 두고 안에서는 대입만 한다. `undefined`는 이름은 있는데 값을 정하지 않은 경우다.",
    },
    {
      key: "c4",
      question: "5초 뒤에 `refresh`를 한 번 부르게 하려고 한다. 알맞은 코드는?",
      choices: [
        "`setTimeout(refresh, 5000)`",
        "`setTimeout(refresh(), 5000)`",
        "`setTimeout(return refresh, 5000)`",
        '`setTimeout("refresh", 5000)`',
      ],
      answer: 0,
      explanation: "나중에 부를 함수 자체를 넘긴다. 괄호를 붙이면 지금 실행하고 결과를 넘긴다. `return`은 함수의 인자 자리에 쓸 수 없는 문법이고, 문자열은 함수가 아니다.",
    },
    {
      key: "c5",
      question: "함수 안에서 `total`이라는 이름을 썼다. 함수 안에 `total`이 없으면 어떻게 되는가?",
      choices: [
        "언제나 `undefined`로 계산한다.",
        "함수를 부른 곳의 안쪽 변수에서 찾는다.",
        "함수를 감싼 바깥쪽 범위에서 차례로 찾는다.",
        "새 변수를 만들어 0으로 채운다.",
      ],
      answer: 2,
      explanation: "이름은 함수가 **적힌 자리**를 기준으로 안에서 밖으로 찾는다. 부른 곳은 관계가 없다. 끝까지 없으면 값을 채우지 않고 `ReferenceError`가 난다.",
    },
  ],
  references: [
    { title: "MDN · 함수", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Functions", note: "선언, 표현식, 매개변수, 스코프" },
    { title: "MDN · 화살표 함수 표현", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Functions/Arrow_functions", note: "중괄호와 반환값의 규칙" },
  ],
});
