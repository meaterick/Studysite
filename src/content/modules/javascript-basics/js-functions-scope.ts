import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-functions-scope";

export default defineLesson({
  id: "js-functions-scope",
  title: "함수와 스코프",
  tier: "core",
  requires: ["js-control-flow"],
  goal: "값을 전달받아 결과를 반환하는 함수를 작성하고, 변수를 사용할 수 있는 범위를 판정하며, 함수를 다른 함수에 전달해 나중에 실행하게 한다.",
  why: "웹 페이지에서 저장 버튼을 누르면 저장하는 코드가 실행된다. 이렇게 이름을 붙여 묶어 둔 코드를 함수라 한다. 버튼에는 \"누르면 이 함수를 실행한다\"고 미리 지정해 둔다. 그런데 나중에 실행하도록 지정하는 코드와 지금 바로 실행하는 코드는 괄호 `()`가 있는지만 다르다. 둘을 구분하지 못하면 버튼을 누르지 않았는데 저장되거나, 버튼을 눌러도 아무 일도 일어나지 않는다.",
  body: md`
### 함수를 정의하고 호출하기

가격에 세금을 더하는 계산이 프로그램의 열 곳에 있다고 하자. 같은 식을 열 번 작성하면 계산 방법이 바뀔 때 열 곳을 모두 고쳐야 한다. 함수를 쓰면 식을 한 번만 작성하고 필요한 곳마다 실행할 수 있다.

**함수(function)**는 특정한 작업을 하는 문장들을 묶어 이름을 붙인 것이다. 아래 코드는 세금을 더하는 함수 \`withTax\`를 만들고 두 번 실행한다. \`price\`는 가격, \`rate\`는 세율이며 세율 0.1은 10%를 뜻한다. 함수가 계산한 결과가 어디에 쓰이는지 확인한다.

\`\`\`js-run
function withTax(price, rate) {
  return price + price * rate;
}

console.log(withTax(1000, 0.1));
console.log(withTax(2000, 0.1) + 500);
\`\`\`

\`\`\`output
1100
2700
\`\`\`

처음 세 줄은 함수를 만드는 코드다. 이를 함수를 **정의**한다고 한다. 정의할 때는 중괄호 \`{ }\` 안의 문장이 실행되지 않는다. 코드에 나온 부분의 이름은 다음과 같다.

- **호출(call)**: 함수의 이름과 괄호를 작성해 그 함수를 실행하는 것이다. \`withTax(1000, 0.1)\`이 호출이다.
- **인자(argument)**: 호출할 때 괄호 안에 작성해 전달하는 값이다. 여기서는 \`1000\`과 \`0.1\`이다.
- **매개변수(parameter)**: 함수가 전달받은 값을 저장하는 변수다. 정의할 때 괄호 안에 작성한다. 여기서는 \`price\`와 \`rate\`다.
- **반환값(return value)**: 함수가 실행을 마치고 호출한 곳에 전달하는 결과다. \`return\` 뒤에 작성한다.

\`withTax(1000, 0.1)\`은 다음 순서로 실행된다.

1. 인자를 순서대로 매개변수에 저장한다. \`price\`는 1000, \`rate\`는 0.1이 된다.
2. \`price + price * rate\`를 계산한다. 곱셈을 먼저 하므로 1000 + 100, 곧 1100이다.
3. \`return\`이 1100을 반환한다. \`withTax(1000, 0.1)\`이 있던 자리에 1100이 들어가 \`console.log(1100)\`과 같아진다.

마지막 줄에서는 반환값 2200에 500을 더해 2700을 출력했다. 이처럼 반환값은 다른 계산에 이어서 쓸 수 있다.

함수는 \`return\`을 실행하면 바로 끝난다. 같은 함수 안에서 그 뒤에 있는 문장은 실행되지 않는다.

### 매개변수의 기본값

세율이 대부분 0.1이라면 호출할 때마다 \`0.1\`을 전달하는 일은 번거롭다. 매개변수 뒤에 \`= 값\`을 작성하면, 인자를 전달하지 않았을 때 그 값을 대신 저장한다. 이 값을 매개변수의 **기본값**이라 한다.

\`\`\`js-run
function withTax(price, rate = 0.1) {
  return price + price * rate;
}

console.log(withTax(1000));      // rate에 전달한 값이 없으므로 0.1을 사용한다
console.log(withTax(1000, 0));   // 0을 전달했으므로 0을 사용한다
\`\`\`

\`\`\`output
1100
1000
\`\`\`

기본값은 **인자를 전달하지 않았거나 \`undefined\`를 전달했을 때만** 사용한다. \`0\`, 빈 문자열 \`""\`, \`null\`은 전달한 값으로 취급하므로 기본값으로 바뀌지 않는다.

### 출력과 반환의 차이

아래 함수 \`hello\`에는 \`return\`이 없다. 호출한 결과를 변수에 저장하면 어떤 값이 되는지 확인한다.

\`\`\`js-run
function hello(name) {
  console.log("안녕하세요,", name);
}

const result = hello("민지");
console.log(result);
\`\`\`

\`\`\`output
안녕하세요, 민지
undefined
\`\`\`

첫째 줄은 \`hello\`가 실행되면서 출력한 것이다. 둘째 줄은 \`result\`에 저장된 반환값이다. \`return\`이 없는 함수는 \`undefined\`를 반환한다.

\`console.log\`는 값을 콘솔에 표시하기만 하고, 호출한 곳에는 전달하지 않는다. 결과를 다른 계산에 쓰려면 \`return\`으로 반환해야 한다.

### 화살표 함수

**화살표 함수(arrow function)**는 \`(매개변수) => 결과\` 모양으로 짧게 작성하는 함수다. 등호와 부등호를 붙인 \`=>\`가 화살표다. 아래 세 함수는 이름만 다르고 모두 전달받은 수의 두 배를 반환한다.

\`\`\`js
function double1(x) { return x * 2; }

const double2 = (x) => { return x * 2; };   // 중괄호를 쓰면 return도 작성한다

const double3 = (x) => x * 2;               // 중괄호가 없으면 => 뒤의 계산 결과를 반환한다
\`\`\`

화살표 함수는 보통 \`const\`로 선언한 변수에 저장하고, 그 변수의 이름으로 호출한다. \`double3(5)\`는 10이다. 매개변수가 없으면 \`() => 결과\`처럼 빈 괄호를 작성한다.

:::warn 흔한 실수: 중괄호를 쓰고 return을 빠뜨린다
\`(x) => { x * 2; }\`는 오류 없이 실행되지만 언제나 \`undefined\`를 반환한다. 중괄호 안에는 문장을 여러 개 작성할 수 있는 대신, 반환할 값을 \`return\`으로 직접 지정해야 한다.
:::

### 함수를 다른 함수에 전달하기

수나 문자열처럼 함수도 변수에 저장하고 인자로 전달할 수 있는 값이다. 그래서 "무엇을 할지"를 정한 함수를 전달하고, 언제 실행할지는 전달받은 함수가 정하게 할 수 있다.

**콜백 함수(callback function)**는 다른 함수에 인자로 전달해, 그 함수가 필요할 때 호출하게 하는 함수다. 아래의 \`repeat\`은 전달받은 함수 \`action\`을 \`times\`번 호출한다. \`action(i)\`에서 실제로 실행되는 함수가 무엇인지 확인한다.

\`\`\`js-run
function repeat(times, action) {
  for (let i = 1; i <= times; i++) {
    action(i);
  }
}

const printTurn = (n) => console.log(n, "번째");

repeat(2, printTurn);                     // 변수에 저장한 함수를 전달한다
repeat(2, (n) => console.log(n * 100));   // 그 자리에서 만든 함수를 전달한다
\`\`\`

\`\`\`output
1 번째
2 번째
100
200
\`\`\`

\`repeat(2, printTurn)\`을 호출하면 매개변수 \`action\`에 \`printTurn\` 함수가 저장된다. 따라서 \`action(1)\`은 \`printTurn(1)\`과 같다. 두 번째 호출에서는 이름을 붙이지 않은 화살표 함수가 \`action\`에 저장되므로 \`1 * 100\`과 \`2 * 100\`을 계산한 100과 200이 출력된다.

### 함수를 전달할 때는 괄호를 붙이지 않는다

함수의 이름만 작성하는 것과 괄호를 붙이는 것은 뜻이 다르다.

| 코드 | 뜻 | 사용하는 경우 |
| --- | --- | --- |
| \`save\` | 함수 자체 | 나중에 호출하도록 전달할 때 |
| \`save()\` | 지금 호출해 얻은 **반환값** | 결과가 바로 필요할 때 |

브라우저에는 함수를 전달받아 나중에 호출하는 기능이 있다. 아래에서 \`save\`는 내용을 저장하는 함수라고 하자.

- \`setTimeout(save, 5000)\`: 5000밀리초가 지난 뒤 \`save\`를 한 번 호출한다. 1초는 1000밀리초이므로 5초 뒤다.
- \`button.addEventListener("click", save)\`: \`button\`은 화면의 버튼을 저장한 변수다. 사용자가 이 버튼을 누를 때(\`"click"\`)마다 \`save\`를 호출하도록 등록한다.

\`button.addEventListener("click", save())\`라고 작성하면 다르게 동작한다. JavaScript는 함수를 호출하기 전에 괄호 안의 인자부터 계산한다. 그래서 이 줄이 실행되는 순간, 곧 화면을 열 때 \`save()\`가 바로 실행된다. \`save\`에 \`return\`이 없으면 반환값은 \`undefined\`이고, 함수 대신 \`undefined\`가 전달된다. 버튼을 눌러도 호출할 함수가 없으므로 아무 일도 일어나지 않는다.

\`save\`에 인자를 전달해야 하면 \`() => save(5)\`처럼 화살표 함수를 새로 만들어 전달한다. 이 화살표 함수가 호출될 때 비로소 \`save(5)\`가 실행된다.

### 변수를 사용할 수 있는 범위: 스코프

프로그램이 길어지면 서로 다른 함수에서 같은 변수 이름을 쓰는 일이 생긴다. 이때 한쪽의 값이 다른 쪽을 바꾸지 않도록 변수마다 사용할 수 있는 범위가 정해져 있다. **스코프(scope)**는 그 변수를 사용할 수 있는 코드의 범위다.

\`const\`와 \`let\`으로 선언한 변수는 그 선언을 둘러싼 **가장 가까운 중괄호 안에서만** 사용할 수 있다. 아래 코드에서 변수를 선언한 위치와 사용한 위치를 비교한다.

\`\`\`js-run
const shipping = 3000;

function checkout(total) {
  if (total >= 50000) {
    const message = "무료 배송";
    console.log(message, total);
  } else {
    console.log("배송비", shipping);   // 함수 바깥에서 선언한 변수를 사용한다
  }
}

checkout(60000);
checkout(10000);
\`\`\`

\`\`\`output
무료 배송 60000
배송비 3000
\`\`\`

| 변수 | 선언한 위치 | 사용할 수 있는 범위 |
| --- | --- | --- |
| \`shipping\` | 모든 중괄호의 바깥 | 코드 전체. 함수와 \`if\` 안에서도 쓸 수 있다 |
| \`total\` | \`checkout\`의 매개변수 | \`checkout\` 함수의 안 |
| \`message\` | \`if\`의 중괄호 안 | 그 중괄호의 안 |

안쪽에서는 바깥쪽 변수를 사용할 수 있지만, 바깥쪽에서는 안쪽 변수를 사용할 수 없다. 다음과 같이 \`message\`를 중괄호 밖에서 사용하면 오류가 나고 실행이 멈춘다.

\`\`\`js
if (true) {
  const message = "무료 배송";
}
console.log(message);   // ReferenceError: message is not defined
\`\`\`

\`ReferenceError\`는 사용할 수 없는 이름을 썼을 때 나는 오류다. 오류 문장은 "\`message\`가 선언되지 않았다"는 뜻이다.

### 이름이 같은 변수가 여러 개일 때

JavaScript는 변수 이름을 만나면 그 코드가 있는 가장 안쪽 범위에서 선언을 찾는다. 없으면 바로 바깥쪽 범위에서 찾고, 이를 가장 바깥쪽까지 반복한다. 끝까지 없으면 \`ReferenceError\`가 난다. 아래 코드에는 \`unit\`이라는 변수가 두 개 있다.

\`\`\`js-run
const unit = "원";

function label(price) {
  return price + unit;
}

function printPrice() {
  const unit = "달러";   // 바깥쪽의 unit과 이름만 같은 다른 변수다
  console.log(unit, label(100));
}

printPrice();
console.log(unit);
\`\`\`

\`\`\`output
달러 100원
원
\`\`\`

- \`printPrice\` 안에서 \`unit\`을 쓰면 안쪽에서 선언한 \`"달러"\`를 사용한다. 바깥쪽의 \`unit\`은 바뀌지 않으므로 마지막 줄은 \`원\`을 출력한다.
- \`label\` 안에는 \`unit\`이 없으므로 \`label\`의 바깥쪽에서 찾아 \`"원"\`을 사용한다. \`printPrice\` 안에서 호출했지만 \`"달러"\`를 쓰지 않는다. 찾는 범위는 함수를 **호출한 위치가 아니라 정의한 위치**로 정해지기 때문이다.

함수 안에서 바깥쪽 변수에 새 값을 대입할 수도 있다. 그러면 함수를 언제 몇 번 호출했는지에 따라 결과가 달라져 잘못된 곳을 찾기 어렵다. 필요한 값은 매개변수로 전달받고, 결과는 \`return\`으로 반환하는 편이 좋다.

### 정의한 줄보다 위에서 호출할 때

\`function 이름()\`으로 정의한 함수는 정의한 줄보다 위에서도 호출할 수 있다. JavaScript가 코드를 첫 줄부터 실행하기 전에 이런 함수를 먼저 준비하기 때문이다.

\`const\`나 \`let\`으로 선언한 변수에 저장한 함수는 그 선언이 실행된 뒤에만 호출할 수 있다. 예를 들어 \`const f = () => 1;\`보다 위에서 \`f()\`를 호출하면 \`ReferenceError: Cannot access 'f' before initialization\`이 난다. 값을 저장하기 전에는 \`f\`를 사용할 수 없다는 뜻이다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "다음 코드를 실행하면 한 줄이 출력됩니다. 그 줄을 입력하십시오. `console.log`에 값을 여러 개 전달하면 값 사이에 공백을 두고 한 줄에 출력합니다.",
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
      explanation: "함수 안에서 `let`으로 선언한 `count`는 바깥쪽의 `count`와 이름만 같은 다른 변수다. `add`를 호출할 때마다 안쪽 `count`는 10에서 새로 시작한다. `count += step`은 `count`에 `step`을 더해 다시 저장하라는 뜻이다. `add()`는 기본값 2를 더해 12를, `add(5)`는 5를 더해 15를 반환한다. 바깥쪽의 `count`에는 아무것도 대입하지 않았으므로 1이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "저장 버튼을 누르면 작성 중인 내용 `draft`를 저장하려고 한다. 그런데 코드가 `button.addEventListener(\"click\", save(draft))`로 되어 있다. `save`는 `return`이 없는 함수다. 화면을 열 때와 버튼을 누를 때 각각 어떤 일이 일어나는지 쓰고, 버튼을 누를 때 `save`에 `draft`를 전달하도록 고친 코드를 쓰라.",
      answer: md`
화면을 열면 이 줄이 실행되면서 인자부터 계산한다. \`save(draft)\`에는 괄호가 있으므로 바로 호출된다. 그래서 버튼을 누르지 않았는데 저장된다.

\`addEventListener\`에는 함수가 아니라 \`save(draft)\`의 반환값이 전달된다. \`save\`에는 \`return\`이 없으므로 그 값은 \`undefined\`다. 버튼을 눌러도 호출할 함수가 없어 아무 일도 일어나지 않는다.

버튼을 누를 때 호출할 함수를 새로 만들어 전달한다. \`button.addEventListener("click", () => save(draft))\`로 고친다. \`save(draft)\`는 화살표 함수가 호출될 때, 곧 버튼을 누를 때 실행된다.
`,
      keyPoints: [
        "화면을 열 때 `save(draft)`가 바로 실행된다고 설명했다.",
        "버튼을 눌러도 실행되지 않는 이유를 전달된 값(함수가 아닌 반환값)으로 설명했다.",
        "`save(draft)`를 화살표 함수 안에 작성해 전달하는 코드로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const add = (a, b) => { a + b; };`로 함수를 만들고 `add(1, 2)`를 호출했다. 반환값은?",
      choices: ["`3`", "`undefined`", "없다. 문법이 틀려 `SyntaxError`가 난다.", "`\"12\"`"],
      answer: 1,
      explanation: "중괄호를 쓴 화살표 함수는 `return`으로 지정한 값만 반환한다. 이 함수에는 `return`이 없으므로 `undefined`를 반환한다. 3을 반환하려면 `(a, b) => a + b`나 `(a, b) => { return a + b; }`로 작성한다. `return`이 없어도 문법에는 맞으므로 오류가 나지 않는다. `\"12\"`는 문자열 `\"1\"`과 `\"2\"`를 이을 때 나오는 결과이며, 여기서 전달한 값은 수다.",
    },
    {
      key: "c2",
      question: "`function greet(name = \"손님\") { return name; }`으로 함수를 정의했다. 반환값이 `\"손님\"`인 호출은?",
      choices: ['`greet("")`', "`greet(null)`", "`greet(undefined)`", "`greet(0)`"],
      answer: 2,
      explanation: "기본값은 인자를 전달하지 않았거나 `undefined`를 전달했을 때만 사용한다. 빈 문자열 `\"\"`, `null`, `0`은 모두 전달한 값으로 취급하므로 `name`에 그대로 저장되고 그대로 반환된다.",
    },
    {
      key: "c3",
      question: "`ok`가 `true`일 때 `if (ok) { const text = \"저장됨\"; } console.log(text);`를 실행한 결과는?",
      choices: [
        "\"저장됨\"이 출력된다.",
        "`undefined`가 출력된다.",
        "빈 줄이 출력된다.",
        "`text`를 찾을 수 없어 `ReferenceError`가 난다.",
      ],
      answer: 3,
      explanation: "`const`로 선언한 변수는 그 선언을 둘러싼 중괄호 안에서만 사용할 수 있다. `console.log(text)`는 중괄호 밖에 있으므로 `text`를 찾지 못해 오류가 난다. `undefined`는 변수를 선언했지만 값을 저장하지 않았을 때 나오는 값이고, 빈 줄은 빈 문자열을 출력했을 때 나온다. 중괄호 밖에서도 쓰려면 `if`보다 위에 `let text = \"\";`를 두고 `if` 안에서는 `text = \"저장됨\";`으로 대입만 한다.",
    },
    {
      key: "c4",
      question: "5초 뒤에 `refresh` 함수를 한 번 호출하려고 한다. 알맞은 코드는?",
      choices: [
        "`setTimeout(refresh, 5000)`",
        "`setTimeout(refresh(), 5000)`",
        "`setTimeout(return refresh, 5000)`",
        '`setTimeout("refresh", 5000)`',
      ],
      answer: 0,
      explanation: "`setTimeout`에는 나중에 호출할 함수 자체와 기다릴 시간을 전달한다. `refresh()`처럼 괄호를 붙이면 지금 바로 호출하고 그 반환값을 전달한다. `return`은 함수의 중괄호 안에 문장으로만 쓸 수 있으므로 인자 자리에 쓰면 문법 오류가 난다. `\"refresh\"`는 함수가 아니라 문자열이므로 `refresh`를 호출하지 않는다.",
    },
    {
      key: "c5",
      question: "함수 안에서 `total`이라는 변수를 사용했다. 그 함수 안에 `total`의 선언이 없으면 JavaScript는 어떻게 하는가?",
      choices: [
        "언제나 `undefined`로 취급해 계산한다.",
        "함수를 호출한 위치의 안쪽 범위에서 찾는다.",
        "함수를 정의한 위치의 바깥쪽 범위에서 차례로 찾는다.",
        "새 변수를 선언해 0을 저장한다.",
      ],
      answer: 2,
      explanation: "변수는 함수를 **정의한 위치**를 기준으로 안쪽에서 바깥쪽으로 차례로 찾는다. 함수를 어디에서 호출했는지는 관계가 없다. 가장 바깥쪽까지 찾아도 없으면 `undefined`나 0으로 바꾸지 않고 `ReferenceError`가 난다.",
    },
  ],
  references: [
    { title: "MDN · 함수", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Functions", note: "함수를 정의하고 호출하는 방법, 매개변수, 스코프" },
    { title: "MDN · 화살표 함수 표현", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Functions/Arrow_functions", note: "중괄호와 반환값의 규칙" },
  ],
});
