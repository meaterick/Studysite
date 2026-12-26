import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-errors-debugging";

export default defineLesson({
  id: "js-errors-debugging",
  title: "오류 처리와 디버깅",
  tier: "core",
  requires: ["js-objects-references"],
  goal: "콘솔에 표시된 오류에서 이름, 메시지, 위치를 읽어 원인이 있는 줄을 찾는다. 결과가 틀리면 중간값을 출력해 확인할 범위를 좁힌다. 대신할 방법이 있는 오류만 try와 catch로 처리해 기본값이나 안내로 바꾼다.",
  why: "프로그램이 실행 중에 멈추면 화면에 아무것도 나오지 않거나, 버튼을 눌러도 반응이 없다. 이때 콘솔에는 무엇이 잘못되었고 몇 번째 줄에서 멈췄는지가 표시된다. 이 내용을 읽을 수 있으면 코드를 처음부터 다시 작성하지 않고, 원인이 있는 줄을 찾아 고칠 수 있다.",
  body: md`
### 콘솔에 표시된 오류 읽기

프로그램이 실행을 계속할 수 없는 문제를 **오류(error)**라 한다. 오류가 발생하면 JavaScript는 그 줄에서 실행을 멈추고 콘솔에 내용을 표시한다.

아래 코드는 배열에 없는 사용자의 이름을 출력하려다 멈춘다. \`find\`는 조건에 맞는 첫 원소를 반환하는 배열 메서드이며, 맞는 원소가 없으면 \`undefined\`를 반환한다.

\`\`\`js
function showName(user) {
  console.log(user.name);
}

const users = [{ id: 1, name: "민지" }];
const found = users.find((u) => u.id === 9);   // 맞는 원소가 없어 undefined
showName(found);
\`\`\`

이 코드를 \`main.js\` 파일에 저장해 실행하면 브라우저의 콘솔에 다음과 같이 표시된다.

\`\`\`text
Uncaught TypeError: Cannot read properties of undefined (reading 'name')
    at showName (main.js:2:20)
    at main.js:7:1
\`\`\`

맨 앞의 \`Uncaught\`는 이 오류를 처리하는 코드가 없다는 뜻이다. 나머지는 세 부분으로 나뉜다.

- **이름(name)**: 오류의 종류다. \`TypeError\`는 값의 자료형에 맞지 않는 작업을 했다는 뜻이다.
- **메시지(message)**: 자세한 내용이다. \`undefined\`에서 \`name\` 속성을 읽을 수 없다고 적혀 있다.
- **위치**: 실행을 멈춘 파일과 줄이다. \`main.js:2:20\`은 \`main.js\` 파일의 2번째 줄, 20번째 문자다.

위치가 여러 줄이면 맨 위가 실행을 멈춘 곳이고, 그 아래는 멈춘 함수를 호출한 곳이다. 위의 예는 7번째 줄에서 호출한 \`showName\`이 2번째 줄에서 멈췄다는 뜻이다. 다른 사람이 만든 코드를 함께 사용하면 그 파일의 줄도 표시된다. 그래서 맨 위부터 차례로 보면서 **자신이 작성한 파일**이 처음 나오는 줄을 먼저 확인한다.

다음 표는 자주 표시되는 오류의 뜻과 원인이다.

| 이름과 메시지 | 뜻 | 흔한 원인 |
| --- | --- | --- |
| \`ReferenceError: total is not defined\` | \`total\`이라는 변수가 없다 | 변수 이름의 오타, 다른 중괄호 안에서 선언한 변수 |
| \`TypeError: Cannot read properties of undefined (reading 'name')\` | \`undefined\`에서 \`name\` 속성을 읽으려 했다 | \`find\`가 원소를 찾지 못함, 객체에 예상한 속성이 없음 |
| \`TypeError: save is not a function\` | 함수가 아닌 값을 호출했다 | 메서드 이름의 오타, 함수가 아닌 값에 \`()\`를 붙임 |
| \`TypeError: Assignment to constant variable.\` | \`const\` 변수에 값을 다시 대입했다 | 값이 바뀌는 변수를 \`const\`로 선언함 |
| \`SyntaxError: Unexpected token '}'\` | 코드의 문법이 틀렸다 | 괄호나 쉼표가 빠짐 |

\`SyntaxError\`는 나머지와 발생하는 시점이 다르다. JavaScript는 실행하기 전에 파일 전체의 문법을 검사하며, 문법이 틀리면 **한 줄도 실행하지 않는다**. 나머지 오류는 실행 중에 발생하므로 그 앞의 줄은 이미 실행된 상태다.

:::warn 흔한 오해: 오류가 발생한 줄이 잘못된 줄이다
위치는 실행을 계속할 수 없게 된 줄이며, 원인은 그보다 먼저 실행된 줄에 있을 수 있다. 위의 예에서 2번째 줄의 \`user.name\`은 틀리지 않았다. 6번째 줄의 \`find\`가 사용자를 찾지 못해 \`user\`에 \`undefined\`가 전달된 것이 원인이다. 메시지에 나온 값이 어느 줄에서 만들어졌는지 실행 순서의 반대 방향으로 확인한다.
:::

### 중간값을 출력해 원인 찾기

**디버깅(debugging)**은 오류나 틀린 결과의 원인을 찾아 수정하는 작업이다. 결과가 틀렸는데 콘솔에 오류가 없으면 원인의 위치를 알 수 없다. 이때는 코드의 가운데에서 변수의 값을 출력한다. 값이 맞으면 원인은 그 아래에, 틀리면 그 위에 있으므로 확인할 범위가 절반으로 줄어든다.

아래 코드는 두 주문의 금액을 더해 \`32000\`을 출력해야 하는데 다른 값이 나온다. 가운데에서 출력한 \`amounts\`와 마지막의 \`total\` 중 어느 것부터 틀렸는지 확인한다.

\`\`\`js-run
const orders = [{ price: "12000", count: 2 }, { price: "8000", count: 1 }];

const amounts = orders.map((o) => o.price * o.count);
console.log("금액:", amounts);                      // 여기까지는 맞다

const total = amounts.reduce((sum, n) => sum + n, "");
console.log("합계:", total, typeof total);          // 여기부터 틀렸다
\`\`\`

\`\`\`output
금액: [24000, 8000]
합계: 240008000 string
\`\`\`

가격은 문자열이지만 \`*\`는 문자열을 수로 바꾸어 계산하므로 금액은 맞다. 합계는 틀렸으므로 원인은 그 사이의 \`reduce\`에 있다. \`typeof\`는 값의 자료형을 알려 주는 연산자다. 결과가 \`string\`이므로 합계는 수가 아니라 문자열이다. \`reduce\`의 초깃값이 빈 문자열 \`""\`이고, \`+\`는 한쪽이 문자열이면 두 값을 이어 붙이기 때문이다.

| 차례 | \`sum\` | \`n\` | \`sum + n\` |
| --- | --- | --- | --- |
| 1 | \`""\` | \`24000\` | \`"24000"\` |
| 2 | \`"24000"\` | \`8000\` | \`"240008000"\` |

초깃값을 \`0\`으로 고치면 합계는 \`32000\`이 된다. 값만 출력하면 이런 원인을 알기 어려우므로 **이름과 자료형**을 함께 출력한다.

출력하는 코드를 추가하지 않고 값을 확인할 수도 있다. 콘솔이 있는 창인 브라우저의 개발자 도구에는 코드를 표시하는 탭도 있다. 크롬(Chrome)에서는 '소스(Sources)' 탭이다. 이 탭에서 코드의 줄 번호를 누르면 **중단점(breakpoint)**이 지정된다. 중단점은 실행을 잠시 멈출 줄을 나타내는 표시다. 실행이 그 줄에 도달하면 멈추고, 그때 변수에 저장된 값을 모두 볼 수 있다.

### 예외 처리하기: try, catch, finally

코드가 맞아도 오류가 발생할 때가 있다. 예를 들어 저장해 둔 문자열의 형식이 잘못되어 읽을 수 없는 경우다. 이때 실행을 멈추지 않고 기본값을 사용하려면 오류를 처리하는 코드를 작성한다.

**예외(exception)**는 실행 중에 발생한 오류를 나타내며, 처리하지 않으면 실행을 중단시키는 신호다. 예외는 다음 세 블록으로 처리한다.

- \`try { … }\`: 예외가 발생할 수 있는 코드를 작성한다. 예외가 발생하면 남은 줄을 건너뛰고 \`catch\`로 이동한다.
- \`catch (error) { … }\`: 예외가 발생했을 때만 실행한다. \`error\`에는 오류의 이름(\`error.name\`)과 메시지(\`error.message\`)가 있는 객체가 저장된다. 사용하지 않으면 \`(error)\`를 생략한다.
- \`finally { … }\`: 예외가 발생했는지와 관계없이 마지막에 실행한다. 필요할 때만 작성한다.

아래 코드는 저장해 둔 설정에서 화면 테마의 이름을 읽는다. 설정은 **JSON(JavaScript Object Notation)**으로 저장되어 있다. JSON은 객체, 배열, 수 같은 값을 문자열로 나타내는 형식이며, 속성 이름도 큰따옴표로 감싼다. 그래서 코드에서는 JSON 문자열의 바깥쪽을 작은따옴표(\`'\`)로 감싼다. \`JSON.parse(text)\`는 JSON 문자열을 원래의 값으로 변환하고, 형식이 틀리면 \`SyntaxError\` 예외를 발생시킨다.

\`\`\`js-run
function readTheme(text) {
  try {
    const settings = JSON.parse(text);     // 형식이 틀리면 예외가 발생한다
    return settings.theme ?? "light";      // theme이 없으면 "light"
  } catch (error) {
    console.log("읽지 못함:", error.name);
    return "light";
  } finally {
    console.log("확인 끝");
  }
}

console.log(readTheme('{ "theme": "dark" }'));
console.log(readTheme("{ theme: dark }"));
\`\`\`

\`\`\`output
확인 끝
dark
읽지 못함: SyntaxError
확인 끝
light
\`\`\`

1. 첫 문자열은 형식이 맞으므로 \`catch\`를 실행하지 않는다. \`return\`으로 함수를 끝내기 전에 \`finally\`를 실행하므로 \`확인 끝\`이 \`dark\`보다 먼저 출력된다.
2. 둘째 문자열은 큰따옴표가 없어 \`JSON.parse\`에서 예외가 발생한다. \`try\`의 \`return\`을 건너뛰고 \`catch\`에서 \`"light"\`를 반환한다. 예외를 처리했으므로 프로그램은 멈추지 않는다.

앞의 표에 있는 \`SyntaxError\`는 코드의 문법이 틀려 실행을 시작하지 못한 경우이므로 \`catch\`로 처리할 수 없다. \`JSON.parse\`의 \`SyntaxError\`는 실행 중에 읽은 문자열의 형식이 틀린 경우이므로 처리할 수 있다.

### 예외 발생시키기: throw

함수가 계산에 쓸 수 없는 값을 전달받을 때도 있다. 나이가 \`-3\`인데 그대로 계산하면 오류 없이 틀린 결과가 나와 원인을 찾기 어렵다. \`throw\`는 그 자리에서 예외를 발생시키는 문장이다. \`new Error("메시지")\`는 이름이 \`Error\`이고 지정한 메시지가 있는 오류 객체를 만든다.

아래의 \`setAge\`는 나이가 0 이상의 정수가 아니면 예외를 발생시킨다. \`Number.isInteger(age)\`는 \`age\`가 정수일 때 \`true\`를 반환한다. 세 번의 호출 가운데 어디까지 실행되는지 확인한다.

\`\`\`js-run
function setAge(age) {
  if (!Number.isInteger(age) || age < 0) {
    throw new Error(\`나이는 0 이상의 정수여야 합니다: \${age}\`);
  }
  console.log("저장:", age);
}

try {
  setAge(20);
  setAge(-3);
  setAge(30);
} catch (error) {
  console.log(error.name, "/", error.message);
}
\`\`\`

\`\`\`output
저장: 20
Error / 나이는 0 이상의 정수여야 합니다: -3
\`\`\`

\`setAge(-3)\`에서 예외가 발생하면 함수의 남은 줄을 실행하지 않고, 함수를 호출한 곳으로 이동한다. 호출한 곳이 \`try\` 안이므로 \`setAge(30)\`을 건너뛰고 \`catch\`를 실행한다. 예외를 처리하는 \`catch\`가 없으면 실행을 중단하고 콘솔에 오류를 표시한다. 문서에서는 \`throw\`를 '던진다', \`catch\`를 '잡는다'고 쓰기도 한다.

### 처리할 오류와 처리하지 않을 오류

- **처리할 오류**: 코드가 맞아도 발생할 수 있고, 대신할 방법이 있는 오류다. 저장된 설정을 읽을 수 없으면 기본값을 사용하고, 인터넷 연결이 끊기면 다시 시도하라고 안내한다.
- **처리하지 않을 오류**: 변수 이름의 오타나 잘못된 계산처럼 코드를 고쳐야 하는 오류다. 콘솔에 표시되어야 원인을 찾아 고칠 수 있다.

\`catch { }\`처럼 블록을 비워 두면 코드의 실수까지 표시되지 않는다. \`catch\`에서는 사용자에게 안내하거나, 콘솔에 기록하거나, \`throw error;\`로 같은 예외를 다시 발생시킨다. \`try\`에는 예외가 발생할 수 있는 줄만 작성한다. 많은 줄을 감싸면 어느 줄에서 발생한 예외인지 구분하기 어렵다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "다음 코드를 실행하면 콘솔에 한 줄이 출력됩니다. 그 한 줄을 입력하십시오.",
      code: js`
let log = "";
function step(n) {
  if (n === 2) throw new Error("둘");
  log += n;
}

try {
  step(1);
  step(2);
  step(3);
} catch (error) {
  log += error.message;
} finally {
  log += "끝";
}
console.log(log);
`,
      expected: "1둘끝",
      explanation: "`step(1)`은 `log`에 `1`을 이어 붙인다. `step(2)`에서는 메시지가 `둘`인 예외가 발생하므로 `log += n`을 실행하지 않고, `step(3)`도 건너뛴다. `catch`에서 `둘`을, `finally`에서 `끝`을 이어 붙여 `log`는 `1둘끝`이 된다. 예외를 처리했으므로 `try` 밖의 `console.log(log)`도 실행한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "게시글을 인터넷으로 전송해 저장하는 함수가 있다. 동료가 오류를 없애겠다며 함수의 코드 전체를 `try { … } catch { }`로 감쌌고, `catch` 블록은 비워 두었다. 이 방법의 문제를 두 가지 쓰고, 인터넷 연결이 끊긴 경우만 처리하도록 바꾸는 방법을 설명하라.",
      answer: md`
첫째, 저장에 실패해도 아무 안내가 없으므로 사용자는 게시글이 저장된 것으로 안다. 둘째, 변수 이름의 오타 같은 코드의 실수로 예외가 발생해도 콘솔에 표시되지 않는다. 그래서 고쳐야 할 문제가 어디에 있는지 찾기 어렵다.

\`try\`에는 게시글을 전송하는 줄만 작성한다. \`catch\`에서는 저장하지 못했다고 안내하고, 사용자가 작성한 내용을 지우지 않은 채 다시 시도할 수 있게 한다. 연결이 끊긴 경우가 아닌 다른 예외는 \`throw error;\`로 다시 발생시켜 콘솔에 표시되게 한다.
`,
      keyPoints: [
        "저장에 실패해도 사용자가 알 수 없다고 썼다.",
        "코드의 실수로 발생한 오류까지 표시되지 않는다고 썼다.",
        "`try`의 범위를 좁히고, `catch`에서 안내하거나 예외를 다시 발생시킨다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "사용자 배열 `users`에서 `const user = users.find((u) => u.id === 9);`로 한 명을 찾았다. 다음 줄의 `console.log(user.name);`에서 `Cannot read properties of undefined (reading 'name')` 오류가 발생했다. 가장 먼저 확인할 것은?",
      choices: [
        "`id`가 9인 사용자가 `users`에 있는지",
        "`name` 속성의 값이 빈 문자열인지",
        "`console.log`의 철자가 맞는지",
        "`user`를 `let`으로 선언했는지",
      ],
      answer: 0,
      explanation: "오류 메시지의 `undefined`는 `name`이 아니라 `user`의 값이다. `find`는 조건에 맞는 원소가 없으면 `undefined`를 반환하므로, `id`가 9인 사용자가 있는지 먼저 확인한다. `name`이 빈 문자열이면 오류 없이 빈 줄이 출력된다. `console.log`의 철자가 틀리면 `is not a function`이나 `is not defined`라는 메시지가 표시된다. `let`과 `const`의 차이는 값을 다시 대입할 수 있는지이므로 이 오류와 관계없다.",
    },
    {
      key: "c2",
      question: "JavaScript 파일의 마지막 줄에서 닫는 괄호 하나를 빠뜨렸다. 이 파일을 실행하면 첫 줄의 `console.log(\"시작\")`은 어떻게 되는가?",
      choices: [
        "출력된다. 오류는 마지막 줄에서 발생하기 때문이다.",
        "출력되지 않는다. 문법이 틀리면 한 줄도 실행하지 않는다.",
        "두 번 출력된다. 브라우저가 다시 실행하기 때문이다.",
        "`undefined`가 출력된다. 값을 읽지 못했기 때문이다.",
      ],
      answer: 1,
      explanation: "JavaScript는 실행하기 전에 파일 전체의 문법을 검사한다. 괄호가 빠지면 `SyntaxError`가 발생하고 실행을 시작하지 않으므로 첫 줄도 출력되지 않는다. 오류가 발생한 줄의 앞까지 실행되는 것은 `TypeError`처럼 실행 중에 발생하는 오류다. 브라우저가 코드를 다시 실행하거나 `undefined`를 대신 출력하는 일도 없다.",
    },
    {
      key: "c3",
      question: "다음 중 `try`와 `catch`로 **처리하는 것이 알맞은** 오류는?",
      choices: [
        "변수 이름의 오타 때문에 발생한 `ReferenceError`",
        "`const` 변수에 값을 다시 대입해 발생한 `TypeError`",
        "사용자가 선택한 파일의 내용을 `JSON.parse`로 변환할 때 발생한 `SyntaxError`",
        "배열의 길이를 잘못 계산해 발생한 `TypeError`",
      ],
      answer: 2,
      explanation: "사용자가 어떤 파일을 선택할지는 코드로 정할 수 없으므로, 코드가 맞아도 형식이 틀린 파일을 읽을 수 있다. 그래서 예외를 처리하고 다른 파일을 선택하라고 안내한다. 나머지 셋은 코드를 고치면 발생하지 않는 오류다. `catch`로 처리하면 콘솔에 표시되지 않아 고쳐야 할 줄을 찾기 어렵다.",
    },
    {
      key: "c4",
      question: "40줄짜리 함수가 오류 없이 틀린 합계를 반환한다. 원인이 있는 줄을 가장 빨리 찾는 방법은?",
      choices: [
        "의심되는 줄을 차례로 고치며 결과를 본다.",
        "함수를 처음부터 다시 작성한다.",
        "마지막 줄의 값만 여러 번 출력한다.",
        "함수 가운데의 값을 출력해 앞부분과 뒷부분 중 어디가 틀렸는지 확인한다.",
      ],
      answer: 3,
      explanation: "가운데의 값이 맞으면 원인은 뒷부분에, 틀리면 앞부분에 있다. 한 번 확인할 때마다 범위가 절반으로 줄어 40줄이 20줄, 10줄, 5줄로 좁혀진다. 의심되는 줄을 차례로 고치면 맞는 줄까지 바꾸게 되고, 무엇이 원인이었는지 알 수 없다. 함수를 다시 작성해도 원인은 알 수 없고, 마지막 값만 출력하면 어디서 틀렸는지 알 수 없다.",
    },
    {
      key: "c5",
      question: "할인율은 0 이상이어야 하는데 `-10`이 전달되었다. `throw new Error(…)`로 예외를 발생시키는 함수와 그대로 계산하는 함수를 비교한 설명으로 맞는 것은?",
      choices: [
        "그대로 계산해도 브라우저가 대신 오류를 표시하므로 결과는 같다.",
        "`throw`는 프로그램 전체를 종료하므로 사용하지 않는 것이 좋다.",
        "예외를 발생시키면 잘못된 값이 전달된 위치가 표시되어 원인을 찾기 쉽다.",
        "`throw`는 `try` 안에서만 쓸 수 있으므로 함수 안에는 작성할 수 없다.",
      ],
      answer: 2,
      explanation: "예외가 발생하면 그 줄과 함수를 호출한 줄이 콘솔에 표시되므로, 잘못된 값이 어디서 전달되었는지 확인할 수 있다. 음수로 계산하는 것은 문법에 맞으므로 브라우저는 오류를 표시하지 않고, 틀린 금액이 화면에 나온다. 발생시킨 예외는 함수를 호출한 곳의 `catch`로 처리할 수 있으므로 프로그램이 반드시 멈추는 것은 아니다. `throw`는 `try` 밖에서도, 함수 안에서도 쓸 수 있다.",
    },
  ],
  references: [
    { title: "MDN · 무엇이 잘못되었을까? JavaScript 문제 해결", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/What_went_wrong", note: "오류를 읽고 고치는 연습" },
    { title: "MDN · JavaScript 오류 참고서 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors", note: "오류 메시지별 원인과 해결 방법(영문)" },
    { title: "Chrome DevTools · JavaScript 디버깅", url: "https://developer.chrome.com/docs/devtools/javascript?hl=ko", note: "중단점으로 실행을 멈추고 변수의 값을 확인하는 방법" },
  ],
});
