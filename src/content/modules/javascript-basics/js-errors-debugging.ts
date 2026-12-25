import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-errors-debugging";

export default defineLesson({
  id: "js-errors-debugging",
  title: "오류 처리와 디버깅",
  tier: "core",
  requires: ["js-objects-references"],
  goal: "오류 문장에서 이름·까닭·위치를 읽어 원인을 좁히고, 처리할 수 있는 오류만 try/catch로 잡아 알맞은 값이나 안내로 바꾼다.",
  why: "화면이 하얗게 멈췄을 때 콘솔에는 거의 언제나 한 줄의 답이 있다. 그 줄을 읽는 사람은 1분 만에 고치고, 읽지 않는 사람은 코드를 처음부터 다시 쓴다.",
  body: md`
### 오류 문장 읽기

오류는 **이름: 까닭**과 위치로 되어 있다. 위치는 여러 줄인데, 맨 위가 멈춘 곳이고 아래로 갈수록 그것을 부른 곳이다. 맨 위에서 시작해 **내가 쓴 파일**이 처음 나오는 줄을 본다.

| 이름 | 뜻 | 흔한 까닭 |
| --- | --- | --- |
| \`ReferenceError: total is not defined\` | 그런 이름이 없다 | 오타, 다른 중괄호 안의 변수 |
| \`TypeError: Cannot read properties of undefined (reading 'name')\` | \`undefined\`에서 \`name\`을 꺼내려 했다 | \`find\`가 못 찾음, 서버 응답의 모양이 다름 |
| \`TypeError: save is not a function\` | 함수가 아닌 것을 불렀다 | 속성 이름의 오타, 괄호를 두 번 씀 |
| \`TypeError: Assignment to constant variable.\` | \`const\`에 다시 대입했다 | \`let\`이 필요한 자리 |
| \`SyntaxError: Unexpected token '}'\` | 문법이 틀려 **한 줄도 실행하지 못했다** | 괄호나 쉼표가 빠짐 |

:::warn 흔한 오해: 오류가 난 줄이 잘못된 줄이다
오류가 난 줄은 문제가 **드러난** 곳이다. \`user.name\`에서 멈췄다면 그 줄은 맞을 수 있다. \`user\`가 언제 \`undefined\`가 되었는지 앞으로 거슬러 올라가야 원인이 나온다.
:::

### 반씩 좁히기

값이 틀렸는데 오류는 나지 않을 때는 중간의 값을 출력해 **맞는 곳과 틀린 곳의 경계**를 찾는다. 가운데에서 한 번 확인하면 살펴볼 범위가 절반으로 준다.

\`\`\`js-run
const orders = [{ price: "12000", count: 2 }, { price: "8000", count: 1 }];

const amounts = orders.map((o) => o.price * o.count);
console.log("금액:", amounts);                      // 여기까지 맞다

const total = amounts.reduce((sum, n) => sum + n, "");
console.log("합계:", total, typeof total);          // 여기서 틀렸다. 시작값이 글이다
\`\`\`

\`\`\`output
금액: [24000, 8000]
합계: 240008000 string
\`\`\`

값만 찍으면 무엇인지 알 수 없으니 **이름과 자료형**을 함께 출력한다. 브라우저의 개발자 도구에서는 줄 번호를 눌러 **중단점**을 걸면 그 줄에서 멈춰 모든 변수를 볼 수 있다.

### 잡아서 처리하기

\`try\` 안에서 오류가 나면 남은 줄을 건너뛰고 \`catch\`로 간다. \`finally\`는 오류가 났든 나지 않았든 실행한다.

\`\`\`js-run
function readTheme(text) {
  try {
    const settings = JSON.parse(text);     // 글을 객체로 바꾼다. 모양이 틀리면 SyntaxError
    return settings.theme ?? "light";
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

### 직접 알리기: throw

계속할 수 없는 값이 들어오면 \`throw new Error("까닭")\`으로 그 자리에서 멈춘다. 틀린 값으로 끝까지 계산하는 것보다 원인을 찾기 쉽다.

\`\`\`js
function setAge(age) {
  if (!Number.isInteger(age) || age < 0) throw new Error(\`나이는 0 이상의 정수여야 합니다: \${age}\`);
  // …
}
\`\`\`

### 무엇을 잡고 무엇을 두는가

- **잡는다:** 일어날 수 있음을 알고, 대신할 방법이 있는 오류. 저장된 설정이 깨졌으면 기본값을 쓰고, 통신이 끊기면 다시 시도하라고 안내한다.
- **두어 드러나게 한다:** 오타나 잘못된 계산처럼 코드를 고쳐야 하는 오류.

\`catch (error) { }\`처럼 비워 두면 실수까지 조용히 사라진다. 잡았다면 안내하거나, 기록하거나, 다시 던진다. \`try\`의 범위도 오류가 날 수 있는 줄만으로 좁힌다. 넓게 감싸면 무엇이 틀렸는지 알 수 없다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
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
      explanation: "`step(2)`에서 오류가 나면 `step(3)`은 건너뛰고 `catch`로 간다. `finally`는 언제나 실행한다. `try` 밖의 코드는 오류를 잡았으므로 이어서 실행한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "동료가 오류를 없애겠다며 저장 함수 전체를 `try { … } catch { }`로 감쌌다. 이렇게 하면 생기는 문제를 두 가지 쓰고, 통신이 끊긴 경우만 처리하도록 바꾸는 방법을 설명하라.",
      answer: md`
첫째, 저장에 실패해도 사용자에게 아무 안내가 없어 저장된 줄 안다. 둘째, 변수 이름의 오타 같은 코드의 실수까지 조용히 사라져 콘솔에 아무것도 남지 않는다. 고쳐야 할 문제를 찾기 어려워진다.

\`try\`에는 실제로 통신하는 줄만 넣고, \`catch\`에서 사용자에게 저장하지 못했음을 알리고 다시 시도할 수 있게 한다. 입력한 내용은 지우지 않는다. 처리할 수 없는 다른 오류는 \`throw error\`로 다시 던져 드러나게 한다.
`,
      keyPoints: [
        "사용자가 실패를 모르게 된다고 썼다.",
        "코드의 실수까지 숨겨진다고 썼다.",
        "`try`의 범위를 좁히고 안내하거나 다시 던진다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const user = users.find((u) => u.id === 9); console.log(user.name);`에서 `Cannot read properties of undefined (reading 'name')` 오류가 났다. 가장 먼저 확인할 것은?",
      choices: [
        "`id`가 9인 사용자가 `users`에 있는지",
        "`name` 속성의 글자가 비어 있는지",
        "`console.log`의 철자가 맞는지",
        "`user`를 `let`으로 만들었는지",
      ],
      answer: 0,
      explanation: "`find`는 찾지 못하면 `undefined`를 돌려준다. 이름이 빈 글이면 오류 없이 빈 줄이 나온다. 오류 문장의 `undefined`는 `name`이 아니라 `user`를 가리킨다.",
    },
    {
      key: "c2",
      question: "파일 끝의 괄호 하나를 빠뜨렸다. 파일의 첫 줄에 있는 `console.log(\"시작\")`은?",
      choices: [
        "출력된다. 오류는 끝에서 나기 때문이다.",
        "출력되지 않는다. 문법이 틀리면 한 줄도 실행하지 않는다.",
        "두 번 출력된다. 브라우저가 다시 실행하기 때문이다.",
        "`undefined`가 출력된다. 값을 읽지 못했기 때문이다.",
      ],
      answer: 1,
      explanation: "브라우저는 파일 전체의 문법을 먼저 확인한다. `SyntaxError`가 있으면 실행을 시작하지 않는다. 실행 중에 나는 `TypeError`와 다른 점이다.",
    },
    {
      key: "c3",
      question: "`try`로 감싸 **잡는 것이 알맞은** 오류는?",
      choices: [
        "변수 이름을 잘못 적어 나는 `ReferenceError`",
        "`const`에 다시 대입해 나는 `TypeError`",
        "사용자가 올린 파일의 내용을 `JSON.parse`로 읽을 때 나는 `SyntaxError`",
        "배열의 길이를 잘못 계산해 나는 `TypeError`",
      ],
      answer: 2,
      explanation: "파일의 내용은 코드로 막을 수 없으므로 잡아서 안내해야 한다. 나머지는 코드를 고쳐야 하는 실수다. 잡으면 고칠 기회를 잃는다.",
    },
    {
      key: "c4",
      question: "합계가 틀리게 나오는 40줄짜리 함수의 원인을 찾는다. 가장 빠른 방법은?",
      choices: [
        "의심되는 줄을 차례로 고치며 결과를 본다.",
        "함수를 처음부터 다시 쓴다.",
        "마지막 줄의 값만 여러 번 출력한다.",
        "가운데의 값을 출력해 앞쪽과 뒤쪽 중 어디가 틀렸는지 가른다.",
      ],
      answer: 3,
      explanation: "가운데에서 확인하면 살펴볼 범위가 절반으로 준다. 네다섯 번이면 한 줄까지 좁혀진다. 여러 곳을 한꺼번에 고치면 무엇이 원인이었는지 알 수 없다.",
    },
    {
      key: "c5",
      question: "할인율로 `-10`이 들어왔을 때 `throw new Error(…)`로 멈추는 함수와, 그대로 계산하는 함수를 비교한 것으로 맞는 것은?",
      choices: [
        "그대로 계산하면 브라우저가 대신 오류를 내므로 결과는 같다.",
        "`throw`는 프로그램 전체를 끝내므로 쓰지 않는 편이 낫다.",
        "멈추는 쪽이 틀린 값이 처음 들어온 자리를 알려 주어 원인을 찾기 쉽다.",
        "`throw`는 `try` 안에서만 쓸 수 있어 함수 안에는 적을 수 없다.",
      ],
      answer: 2,
      explanation: "음수로 계산해도 오류는 나지 않고 틀린 금액이 화면까지 간다. 그 자리에서 던지면 어떤 값이 어디로 들어왔는지 바로 보인다. 던진 오류는 부른 쪽에서 잡을 수 있으므로 프로그램이 반드시 끝나는 것은 아니다.",
    },
  ],
  references: [
    { title: "MDN · 무엇이 잘못되었을까? JavaScript 문제 해결", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/What_went_wrong", note: "오류를 읽고 고치는 연습" },
    { title: "MDN · JavaScript 오류 참고서 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors", note: "오류 문장마다 까닭과 고치는 법(영문)" },
    { title: "Chrome DevTools · JavaScript 디버깅", url: "https://developer.chrome.com/docs/devtools/javascript?hl=ko", note: "중단점으로 멈추고 값을 보는 방법" },
  ],
});
