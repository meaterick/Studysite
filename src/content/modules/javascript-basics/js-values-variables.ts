import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-values-variables";

export default defineLesson({
  id: "js-values-variables",
  title: "값과 변수",
  tier: "core",
  requires: [],
  goal: "값의 자료형을 구분해 알맞게 바꾸고, `const`와 `let`, `===`, 템플릿 문자열로 값을 계산해 글로 만든다.",
  why: "입력 칸에서 읽은 값은 숫자를 적었더라도 언제나 문자열이다. \"3\" + 1이 31이 되는 까닭을 알아야 장바구니의 합계가 맞는다.",
  body: md`
### 브라우저 안의 언어

**JavaScript**는 브라우저가 바로 실행하는 프로그래밍 언어다. HTML이 내용을, CSS가 모양을 정한다면 JavaScript는 **움직임**을 정한다. 이 모듈에서는 화면 없이 값을 다루는 문법만 익히고, 화면은 [[lesson:dom-select-update]]부터 다룬다.

\`console.log(값)\`은 값을 출력한다. 브라우저에서는 개발자 도구(F12)의 콘솔 탭에 나오고, 여기서는 코드 아래에 나온다. \`//\` 뒤는 설명이라 실행하지 않는다.

### 변수: const와 let

값에 이름을 붙이려면 \`const\`나 \`let\`으로 **변수**를 만든다.

\`\`\`js-run
const price = 12000;      // 다시 대입하지 않는다
let count = 2;            // 바뀔 수 있다
count = count + 1;

const name = "머그컵";
console.log(price * count);
console.log(\`\${name} \${count}개: \${price * count}원\`);
\`\`\`

\`\`\`output
36000
머그컵 3개: 36000원
\`\`\`

- \`const\`로 만든 변수에 다시 대입하면 \`TypeError\`가 난다. 바뀌지 않는다는 사실을 읽는 사람에게도 알려 주므로 **기본으로 \`const\`를 쓰고**, 다시 대입해야 할 때만 \`let\`을 쓴다.
- 옛 코드에는 \`var\`가 나온다. 쓰이는 범위의 규칙이 달라 실수하기 쉬우므로 새로 쓰지 않는다.
- 따옴표 대신 백틱(Esc 아래의 키)으로 감싼 글이 **템플릿 문자열**이다. \`\${ }\` 안의 식을 계산해 끼워 넣는다.

### 자료형

| 자료형 | 예 | 쓰임 |
| --- | --- | --- |
| \`number\` | \`3\`, \`0.5\`, \`-10\` | 정수와 소수를 구분하지 않는다 |
| \`string\` | \`"글"\`, \`'글'\` | 글. 작은따옴표와 큰따옴표의 차이는 없다 |
| \`boolean\` | \`true\`, \`false\` | 참과 거짓 |
| \`undefined\` | \`undefined\` | 아직 값을 정하지 않았다 |
| \`null\` | \`null\` | 값이 없음을 일부러 적었다 |
| \`object\` | \`{ }\`, \`[ ]\` | 여러 값의 묶음. [[lesson:js-objects-references]]에서 다룬다 |

\`\`\`js-run
console.log(7 / 2, Math.floor(7 / 2), 7 % 2);       // 나누기, 내림, 나머지
console.log(0.1 + 0.2);
console.log(typeof 3, typeof "3", typeof undefined, typeof null);
console.log((1234567).toLocaleString("ko-KR"));     // 세 자리마다 쉼표
\`\`\`

\`\`\`output
3.5 3 1
0.30000000000000004
number string undefined object
1,234,567
\`\`\`

소수는 이진수로 저장하므로 0.1과 0.2의 합이 정확히 0.3이 아니다. 돈은 원처럼 정수로 떨어지는 단위로 계산한다. \`typeof null\`이 \`object\`인 것은 첫 버전의 실수가 그대로 남은 것이다.

### 글과 수가 만날 때

연산자는 자료형이 다르면 한쪽을 바꾸어 계산한다. \`+\`는 **한쪽이라도 문자열이면 이어 붙이고**, \`-\`, \`*\`, \`/\`는 문자열을 수로 바꾼다.

| 식 | 결과 | 까닭 |
| --- | --- | --- |
| \`"3" + 1\` | \`"31"\` | 이어 붙인다 |
| \`"3" * 2\` | \`6\` | 수로 바꾸어 곱한다 |
| \`Number("12")\` | \`12\` | 직접 바꾼다 |
| \`Number("12개")\` | \`NaN\` | 수로 읽을 수 없다 |
| \`Number("")\` | \`0\` | 빈 글은 0이 된다 |
| \`parseInt("12개", 10)\` | \`12\` | 앞에서부터 읽을 수 있는 만큼만 읽는다 |

입력 칸에서 읽은 값은 계산하기 전에 \`Number()\`로 바꾼다. **NaN**은 "수가 아님(not a number)"을 나타내는 값이다. NaN이 들어간 계산은 모두 NaN이 되므로, 화면에 NaN원이 보이면 그 앞의 변환을 확인한다. \`Number.isNaN(값)\`으로 검사한다.

### 비교: \`===\`

\`===\`는 자료형과 값이 모두 같을 때만 참이다. \`==\`는 자료형을 바꾸어 비교하므로 \`0 == ""\`가 참이 된다. 예외 없이 \`===\`와 \`!==\`를 쓴다.

:::warn 흔한 오해: 크기 비교는 언제나 수로 한다
\`"10" < "9"\`는 참이다. 두 값이 모두 문자열이면 사전에서 찾는 순서로 비교하기 때문이다. 첫 글자 "1"이 "9"보다 앞선다. 입력 칸의 값을 비교하기 전에도 \`Number()\`로 바꾼다.
:::

### 비어 있는 값 대신 쓸 값

조건이 필요한 자리에서 \`false\`, \`0\`, \`""\`, \`null\`, \`undefined\`, \`NaN\`은 거짓으로 친다. 나머지는 모두 참이다. 빈 배열 \`[]\`과 글자 \`"0"\`도 참이다.

- \`값 || 대신\`: 값이 **거짓으로 치는 값**이면 대신할 값을 쓴다.
- \`값 ?? 대신\`: 값이 **\`null\`이나 \`undefined\`일 때만** 대신할 값을 쓴다.

\`\`\`js-run
const volume = 0;                 // 사용자가 소리를 껐다
console.log(volume || 50);        // 0도 거짓으로 치므로 50이 된다
console.log(volume ?? 50);        // 값이 있으므로 0을 지킨다

const title = "   ";
console.log(title.trim() || "제목 없음");
\`\`\`

\`\`\`output
50
0
제목 없음
\`\`\`

실습의 코드는 \`function 이름(받는 값) { return 결과; }\` 모양의 **함수** 안에 쓴다. \`return\` 뒤의 값이 결과가 된다. 자세한 것은 [[lesson:js-functions-scope]]에서 배운다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오. 덧셈은 왼쪽부터 차례로 계산합니다.",
      code: js`
const a = "5";
const b = 2;
console.log(a + b, a - b, a + b + 1, b + 1 + a);
`,
      expected: "52 3 521 35",
      explanation: "`a + b`는 문자열이 있으므로 이어 붙여 52다. 빼기는 수로 바꾸어 3이다. `a + b + 1`은 `\"52\"`에 1을 이어 521이고, `b + 1 + a`는 앞의 두 수를 먼저 더해 3이 된 다음 `\"5\"`를 이어 35다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "수량 칸에 아무것도 적지 않으면 `Number(\"\")`가 0이 되어 주문이 0개로 들어간다. 수량을 정하지 않은 경우 1개로 처리하려고 `Number(text) || 1`이라고 썼다. 어떤 입력에서 알맞고 어떤 입력에서 문제가 되는지 두 가지씩 쓰라.",
      answer: md`
빈 글(\`""\` → 0)과 수가 아닌 글(\`"세 개"\` → NaN)은 거짓으로 치는 값이 되므로 1로 바뀐다. 빈 칸을 1개로 처리하려는 뜻에 맞는다.

문제가 되는 입력은 다음과 같다. \`"0"\`을 적어 주문에서 빼려 한 경우에도 1개가 된다. \`"-3"\`이나 \`"1.5"\`는 참으로 치는 값이라 그대로 통과한다. 그래서 비어 있는지 먼저 확인하고, 정수이며 1 이상인지 따로 검사해야 한다.
`,
      keyPoints: [
        "빈 글과 수가 아닌 글이 1로 바뀐다고 설명했다.",
        "일부러 적은 0도 1이 된다는 문제를 찾았다.",
        "음수나 소수처럼 걸러지지 않는 값을 찾았다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "수량 칸의 값 `\"2\"`와 배송비 `3000`이 있다. 합계가 `23000`으로 나왔다. 원인으로 알맞은 것은?",
      choices: [
        "문자열과 수를 + 로 이어 붙였다.",
        "수가 너무 커서 정확히 계산하지 못했다.",
        "`const`로 만든 변수에 다시 대입했다.",
        "소수를 이진수로 저장해 오차가 생겼다.",
      ],
      answer: 0,
      explanation: "`\"2\" + 3000`은 `\"23000\"`이다. 계산하기 전에 `Number()`로 바꾼다. `const`에 다시 대입하면 값이 틀리는 것이 아니라 오류가 난다. 23000은 정확히 나타낼 수 있는 수다.",
    },
    {
      key: "c2",
      question: "`Number(\"3,000\")`의 결과는?",
      choices: ["`3000`", "`3`", "`NaN`", "`\"3,000\"`"],
      answer: 2,
      explanation: "쉼표가 있으면 수로 읽을 수 없어 NaN이다. 3은 `parseInt(\"3,000\", 10)`의 결과다. 쉼표가 든 값은 `replaceAll(\",\", \"\")`로 지우고 바꾼다.",
    },
    {
      key: "c3",
      question: "저장해 둔 글자 크기 `saved`가 없으면(`undefined`) 16을 쓴다. 사용자가 고른 0은 그대로 지켜야 한다. 알맞은 식은?",
      choices: ["`saved || 16`", "`saved ?? 16`", "`saved && 16`", "`saved == 16`"],
      answer: 1,
      explanation: "`??`는 `null`과 `undefined`일 때만 뒤의 값을 쓴다. `||`는 0도 거짓으로 쳐서 16으로 바꾼다. `&&`는 값이 참일 때 뒤의 값을 고르므로 뜻이 반대다.",
    },
    {
      key: "c4",
      question: "다음 가운데 오류가 나는 코드는?",
      choices: [
        '`let a = 1; a = "하나";`',
        "`let b; console.log(b);`",
        "`const c = [1, 2]; c.push(3);`",
        "`const d = 1; d = 2;`",
      ],
      answer: 3,
      explanation: "`const` 변수에는 다시 대입할 수 없다. 배열에 값을 넣는 것은 변수에 다시 대입하는 것이 아니므로 괜찮다. `let` 변수에는 다른 자료형을 넣어도 되고, 값을 정하지 않으면 `undefined`다.",
    },
    {
      key: "c5",
      question: "`if (text === \"\")`로 빈 칸인지 검사했더니 빈칸만 세 번 입력한 경우를 걸러 내지 못했다. 알맞은 수정은?",
      choices: ['`text == ""`', '`text.trim() === ""`', "`Number(text) === 0`", "`text.length === 3`"],
      answer: 1,
      explanation: "`trim`은 앞뒤의 빈칸을 없애므로 빈칸만 있는 글도 빈 글이 된다. `==`로 바꾸어도 문자열끼리는 똑같이 비교한다. `Number(\"   \")`는 0이지만 사용자가 적은 `\"0\"`까지 비었다고 판단한다.",
    },
  ],
  references: [
    { title: "MDN · 필요한 정보를 저장하기 - 변수", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Variables", note: "변수와 자료형의 입문 글" },
    { title: "MDN · Number", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Number", note: "수의 범위, 변환, 검사 함수" },
    { title: "MDN · 널 병합 연산자", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing", note: "??와 ||의 차이" },
  ],
});
