import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-numbers-precision";

export default defineLesson({
  id: "js-numbers-precision",
  title: "수의 정확도와 돈 계산",
  tier: "core",
  requires: ["js-values-variables", "js-arrays"],
  goal: "소수와 큰 정수에서 생기는 오차를 예측하고, 돈은 정수로 계산하며, 글로 들어온 수를 엄격하게 읽는다.",
  why: "19.99달러짜리를 100배 해서 센트로 바꾸면 1,998이 나오고, 서버가 보낸 긴 주문 번호는 화면에서 끝자리가 달라진다. 오류 문장이 없어 늦게 발견되는 문제다.",
  body: md`
### 수는 한 가지 모양으로 저장된다

JavaScript의 수는 정수든 소수든 **64비트 부동소수점** 한 가지로 저장한다. 2진수로 딱 떨어지지 않는 소수는 가장 가까운 값으로 바뀐다. 10진수에서 $1/3$을 0.333…으로 끊어 쓰는 것과 같다.

\`\`\`js-run
console.log(0.1 + 0.2);
console.log(0.1 + 0.2 === 0.3, 0.5 + 0.25 === 0.75);
console.log(19.99 * 100, Math.trunc(19.99 * 100));
\`\`\`

\`\`\`output
0.30000000000000004
false true
1998.9999999999998 1998
\`\`\`

$0.5 = 1/2$과 $0.25 = 1/4$은 2진수로 딱 떨어져 오차가 없다. 0.1은 $1/10$이라 딱 떨어지지 않는다. 오차는 아주 작지만, **비교하거나 버림할 때** 결과가 달라진다.

- 계산한 소수는 \`===\` 대신 차이로 비교한다: \`Math.abs(a - b) < 1e-9\`
- 여러 번 더할수록 오차가 쌓인다. 0.1을 열 번 더하면 0.9999999999999999다.

### 돈은 가장 작은 단위의 정수로

금액은 원, 센트처럼 **가장 작은 단위의 정수**로 저장하고 계산한다. 나누어떨어지지 않으면 남은 돈을 어디에 둘지 직접 정한다.

\`\`\`js-run
const total = 10000, people = 3;
const each = Math.floor(total / people);
const rest = total - each * people;

console.log(each, rest);
console.log(each * people === total, each * people + rest === total);
\`\`\`

\`\`\`output
3333 1
false true
\`\`\`

세 사람이 3,333원씩 내면 1원이 모자란다. 이 1원을 버리지 않고 누군가에게 더하는 것까지가 계산이다.

비율을 곱한 뒤에는 한 번만 반올림한다. 부가세 10%는 \`Math.round(price * 0.1)\`이다.

| 함수 | 2.5 | -2.5 | 하는 일 |
| --- | --- | --- | --- |
| \`Math.round\` | 3 | -2 | 가까운 정수. 가운데면 큰 쪽 |
| \`Math.floor\` | 2 | -3 | 작은 쪽 정수 |
| \`Math.ceil\` | 3 | -2 | 큰 쪽 정수 |
| \`Math.trunc\` | 2 | -2 | 소수점 아래를 버린다 |

\`toFixed(2)\`는 **글**을 돌려준다. 계산이 끝난 뒤 보여 줄 때만 쓴다. \`(1.005).toFixed(2)\`는 1.01이 아니라 1.00이다. 1.005가 그보다 조금 작은 값으로 저장되기 때문이다.

### 큰 정수

정수는 $2^{53} - 1 = 9007199254740991$까지 정확하다. 더 크면 이웃한 정수를 구분하지 못한다.

\`\`\`js-run
console.log(Number.MAX_SAFE_INTEGER);
console.log(9007199254740992 === 9007199254740993);

const order = JSON.parse('{ "id": 9007199254740993 }');
console.log(order.id);                       // 끝자리가 바뀐다
console.log(9007199254740993n + 1n);         // BigInt는 정확하다
\`\`\`

\`\`\`output
9007199254740991
true
9007199254740992
9007199254740994n
\`\`\`

- 번호나 계좌처럼 **계산하지 않는 긴 숫자는 글로** 주고받는다. 서버가 수로 보내면 읽는 순간 바뀌어 되살릴 수 없다.
- 큰 정수를 계산해야 하면 뒤에 \`n\`을 붙인 **BigInt**를 쓴다. 보통의 수와 섞어 계산하면 \`TypeError\`가 나고, 나눗셈은 소수점 아래를 버린다(\`7n / 2n\`은 \`3n\`).

### 글을 수로 읽기

입력 칸의 값은 글이다. 바꾸는 방법마다 결과가 다르다.

| 글 | \`Number(글)\` | \`parseInt(글, 10)\` |
| --- | --- | --- |
| \`"12"\` | 12 | 12 |
| \`"12px"\` | NaN | 12 |
| \`"1,000"\` | NaN | 1 |
| \`""\` | **0** | NaN |
| \`"1e3"\` | 1000 | 1 |

\`Number\`는 빈 글을 0으로 읽고, \`parseInt\`는 앞에서 읽을 수 있는 데까지만 읽는다. 금액처럼 틀리면 안 되는 값은 **모양을 먼저 확인하고** 바꾼다([[lesson:js-regex]]).

\`NaN\`은 자기 자신과도 같지 않다. \`value === NaN\`은 언제나 거짓이므로 \`Number.isNaN(value)\`로 확인한다. 정수인지는 \`Number.isInteger(value)\`로 확인하며, NaN과 글에는 거짓이다.

### 나머지와 0으로 나누기

\`-7 % 3\`은 2가 아니라 -1이다. 나머지의 부호는 앞의 수를 따른다. 달력처럼 0 이상이어야 하면 \`((n % 7) + 7) % 7\`로 쓴다. 0으로 나누면 오류가 나지 않고 \`Infinity\`나 \`NaN\`이 된다. 평균을 구할 때는 개수가 0인 경우를 먼저 확인한다.

:::warn 흔한 오해: 소수점 둘째 자리에서 반올림하면서 계산하면 안전하다
단계마다 반올림하면 오차가 줄지 않고 새로 생긴다. 33.333을 33.33으로 바꿔 세 번 더하면 99.99다. 정수로 계산하고 마지막에 한 번만 나누어 보여 준다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
const price = "3000";

console.log(price + 500, Number(price) + 500, Number(""), -7 % 3, Math.trunc(-2.7));
`,
      expected: "3000500 3500 0 -1 -2",
      explanation: "글에 `+`를 쓰면 이어 붙는다. 빈 글은 0으로 읽힌다. 나머지는 앞의 수의 부호를 따르고, `trunc`는 소수점 아래를 버리므로 -3이 아니라 -2다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "달러 가격 `19.99`를 센트로 바꾸려고 `Math.floor(19.99 * 100)`을 썼더니 1998이 저장된다. 까닭을 설명하고, 글 \"19.99\"를 소수 계산 없이 센트로 바꾸는 방법을 쓰라.",
      answer: md`
19.99는 2진수로 딱 떨어지지 않아 조금 작은 값으로 저장된다. 100을 곱하면 1998.9999999999998이고, 버림하면 1998이 된다.

글을 점에서 나누어 정수로만 계산한다.

\`\`\`js
const [dollars, cents = ""] = "19.99".split(".");
const total = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));   // 1999
\`\`\`

이미 수라면 \`Math.round(19.99 * 100)\`으로 가장 가까운 정수를 구한다.
`,
      keyPoints: [
        "19.99가 정확히 저장되지 않는다고 썼다.",
        "버림해서 1이 사라졌다고 썼다.",
        "글을 나누어 정수로 계산했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`0.5 + 0.25 === 0.75`는 참인데 `0.1 + 0.2 === 0.3`은 거짓인 까닭은?",
      choices: [
        "0.1과 0.2는 2진수로 딱 떨어지지 않아 가까운 값으로 저장된다.",
        "소수점 아래 자릿수가 다르다.",
        "0.1을 먼저 더하는지 0.2를 먼저 더하는지에 따라 답이 달라진다.",
        "0.3은 정수로 바뀌어 비교된다.",
      ],
      answer: 0,
      explanation: "0.5와 0.25는 1/2과 1/4이라 2진수로 정확히 담긴다. 1/10은 끝없이 이어져 끊어야 하고, 그 오차가 합에 나타난다. 자릿수가 아니라 2의 거듭제곱으로 나타낼 수 있는지가 문제다.",
    },
    {
      key: "c2",
      question: "서버가 `{ \"id\": 9007199254740993 }`을 보냈다. 화면에서 `id`를 정확히 쓰려면?",
      choices: [
        "`JSON.parse` 뒤에 `BigInt(id)`로 바꾼다.",
        "`id.toFixed(0)`으로 바꾼다.",
        "`===` 대신 `==`로 비교한다.",
        "서버가 `id`를 글로 보내게 한다.",
      ],
      answer: 3,
      explanation: "읽는 순간 9007199254740992가 되므로 그 뒤에 무엇으로 바꾸어도 되살릴 수 없다. 계산하지 않는 번호는 처음부터 글로 주고받는다.",
    },
    {
      key: "c3",
      question: "`Number(\"\")`와 `parseInt(\"12px\", 10)`의 값은?",
      choices: ["NaN, NaN", "0, 12", "0, NaN", "NaN, 12"],
      answer: 1,
      explanation: "`Number`는 빈 글을 0으로 읽는다. `parseInt`는 앞에서 읽을 수 있는 12까지만 읽는다. 비워 둔 칸을 0원으로 저장하지 않으려면 빈 글인지 먼저 확인한다.",
    },
    {
      key: "c4",
      question: "`const n = Number(\"글\"); if (n === NaN) { … }`에서 안의 코드가 실행되지 않는다. 고친 조건은?",
      choices: ["`n == NaN`", "`typeof n === \"NaN\"`", "`Number.isNaN(n)`", "`n === \"NaN\"`"],
      answer: 2,
      explanation: "NaN은 자기 자신과도 같지 않아 `===`도 `==`도 거짓이다. `typeof`의 결과는 `\"number\"`다. `Number.isNaN`으로 확인한다.",
    },
    {
      key: "c5",
      question: "10,000원을 세 사람이 나누어 낸다. 합이 정확히 10,000원이 되는 방법은?",
      choices: [
        "모두 `10000 / 3`원씩 낸다.",
        "모두 `Math.round(10000 / 3)`원씩 낸다.",
        "모두 `(10000 / 3).toFixed(2)`원씩 낸다.",
        "3,333원씩 내고 남은 1원을 한 사람에게 더한다.",
      ],
      answer: 3,
      explanation: "3,333원씩이면 9,999원이라 1원이 남는다. 남은 돈을 정해진 사람에게 더해야 합이 맞는다. 소수로 나눈 금액은 실제로 낼 수 없고, `toFixed`는 글이라 더하면 이어 붙는다.",
    },
  ],
  references: [
    { title: "MDN · Number", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Number", note: "안전한 정수의 범위와 확인하는 함수" },
    { title: "0.30000000000000004.com", url: "https://0.30000000000000004.com/", note: "여러 언어의 같은 결과와 까닭 (영문)" },
    { title: "MDN · BigInt", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/BigInt", note: "큰 정수의 계산과 제한" },
  ],
});
