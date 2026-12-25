import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-control-flow";

export default defineLesson({
  id: "js-control-flow",
  title: "조건문과 반복문",
  tier: "core",
  requires: ["js-values-variables"],
  goal: "경곗값이 정확한 조건문을 쓰고, 반복문의 시작·조건·증가를 추적해 원하는 만큼만 되풀이하는 코드를 만든다.",
  why: "배송비 규칙, 등급, 표의 행과 열처럼 화면에 보이는 규칙은 대부분 조건과 반복이다. '이상'과 '초과'를 하나만 바꿔 써도 경계에 있는 사용자에게 다른 금액이 보인다.",
  body: md`
### 조건에 따라 나누기

\`\`\`js-run
function grade(score) {
  if (score >= 90) {
    return "A";
  } else if (score >= 80) {
    return "B";
  }
  return "C";
}

console.log(grade(90), grade(89), grade(79));
\`\`\`

\`\`\`output
A B C
\`\`\`

위에서부터 검사해 **처음 참이 된 곳만** 실행한다. 89는 첫 조건에서 떨어지므로 둘째 조건에 \`score < 90\`을 다시 적지 않아도 된다. 순서를 바꾸어 80을 먼저 검사하면 95점도 B가 된다.

- \`&&\`는 둘 다 참일 때, \`||\`는 하나라도 참일 때 참이다. \`!\`는 뒤집는다.
- 값 두 개 가운데 하나를 고를 때는 **조건 연산자**가 짧다. \`const label = done ? "끝" : "진행 중";\`
- 하나의 값을 여러 경우와 비교할 때는 \`switch\`도 쓴다. 경우마다 \`break\`나 \`return\`이 없으면 다음 경우까지 이어서 실행한다.

:::warn 흔한 실수: 조건에 = 를 하나만 쓴다
\`if (done = true)\`는 비교가 아니라 대입이다. \`done\`이 true로 바뀌고 조건은 언제나 참이 된다. 비교에는 \`===\`를 쓰고, 참인지 검사할 때는 \`if (done)\`이라고만 쓴다.
:::

### 먼저 돌려보내기

함수의 앞에서 처리할 수 없는 경우를 \`return\`으로 돌려보내면 조건이 겹겹이 쌓이지 않는다.

\`\`\`js
function discount(member, total) {
  if (!member) return 0;             // 회원이 아니면 여기서 끝난다
  if (total < 30000) return 0;
  return total * 0.1;                // 여기까지 왔다면 회원이고 3만 원 이상이다
}
\`\`\`

### 정해진 횟수만큼 되풀이하기

\`\`\`js-run
for (let i = 0; i < 3; i++) {
  console.log("i =", i);
}
\`\`\`

\`\`\`output
i = 0
i = 1
i = 2
\`\`\`

괄호 안은 세 부분이다. 실행 순서를 표로 추적한다.

| 순서 | 하는 일 | i | 결과 |
| --- | --- | --- | --- |
| 1 | 시작: \`let i = 0\` | 0 | 한 번만 실행한다 |
| 2 | 조건: \`0 < 3\` | 0 | 참. 본문을 실행하고 \`i++\` |
| 3 | 조건: \`1 < 3\` | 1 | 참. 본문을 실행하고 \`i++\` |
| 4 | 조건: \`2 < 3\` | 2 | 참. 본문을 실행하고 \`i++\` |
| 5 | 조건: \`3 < 3\` | 3 | 거짓. 끝난다 |

\`i++\`는 i에 1을 더한다. \`<\`를 \`<=\`로 바꾸면 네 번 실행한다. 0부터 세므로 **n번 되풀이하려면 \`i < n\`**이다.

### 하나씩 꺼내며 되풀이하기

묶음에서 값을 차례로 꺼낼 때는 \`for...of\`가 짧고 실수가 적다. 문자열도 한 글자씩 꺼낼 수 있다.

\`\`\`js-run
const prices = [12000, 9000, 3000];   // 대괄호는 값을 차례로 담은 배열이다
let total = 0;

for (const price of prices) {
  if (price < 5000) continue;          // 5천 원 미만은 건너뛴다
  total += price;
}
console.log(total);
\`\`\`

\`\`\`output
21000
\`\`\`

- \`total += price\`는 \`total = total + price\`와 같다. 합을 모으는 변수는 반복문 **밖에서** 만든다. 안에서 만들면 돌 때마다 0으로 돌아간다.
- \`continue\`는 이번 차례를 건너뛰고, \`break\`는 반복을 끝낸다.

횟수를 모를 때는 \`while\`을 쓴다. 조건이 참인 동안 되풀이하므로 **본문에서 조건에 쓰인 값을 바꿔야** 끝난다.

\`\`\`js-run
let money = 10000;
let days = 0;
while (money >= 3000) {   // 하루에 3천 원씩 쓴다
  money -= 3000;
  days++;
}
console.log(days, money);
\`\`\`

\`\`\`output
3 1000
\`\`\`

:::info 끝나지 않는 반복
브라우저는 JavaScript가 끝나야 화면을 다시 그리고 클릭에 반응한다. 반복이 끝나지 않으면 탭 전체가 멈춘다. 이 사이트의 연습 화면은 오래 걸리는 반복을 스스로 멈추고 알려 준다.
:::

### 반복 안의 반복

표처럼 행과 열이 있으면 반복문을 겹친다. 바깥이 한 번 돌 때 안쪽은 처음부터 끝까지 돈다. 행이 $r$개, 열이 $c$개면 안쪽 본문은 $r \times c$번 실행된다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
let text = "";
for (let i = 1; i <= 10; i++) {
  if (i % 2 === 0) continue;
  if (i > 7) break;
  text += i;
}
console.log(text);
`,
      expected: "1357",
      explanation: "짝수는 건너뛴다. 1, 3, 5, 7이 차례로 붙고, 9에서 `break`로 반복이 끝난다. `text`가 문자열이므로 `+=`는 이어 붙인다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`if (total > 50000) fee = 0;`이라는 배송비 코드가 있다. 안내문에는 '5만 원 이상 무료 배송'이라고 적혀 있다. 어떤 사용자에게 문제가 생기는지 쓰고, 이런 실수를 찾기 위해 어떤 값들로 확인할지 세 개를 골라 까닭과 함께 쓰라.",
      answer: md`
정확히 50,000원을 주문한 사용자가 안내와 달리 배송비를 낸다. \`>\`를 \`>=\`로 바꿔야 한다.

경계의 바로 아래, 경계, 바로 위인 49,999원, 50,000원, 50,001원으로 확인한다. 49,999원은 배송비가 붙어야 하고 나머지 둘은 무료여야 한다. 10,000원과 100,000원처럼 경계에서 먼 값만 확인하면 두 코드의 결과가 같아 실수를 찾지 못한다.
`,
      keyPoints: [
        "정확히 50,000원인 경우가 문제라고 썼다.",
        ">=로 고친다고 썼다.",
        "경계의 바로 아래, 경계, 바로 위의 값으로 확인한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`for (let i = 0; i <= 5; i++)`의 본문은 몇 번 실행되는가?",
      choices: ["4번", "5번", "7번", "6번"],
      answer: 3,
      explanation: "0, 1, 2, 3, 4, 5로 여섯 번이다. 다섯 번 되풀이하려면 `i < 5`로 쓴다.",
    },
    {
      key: "c2",
      question: "점수에 따라 등급을 나누는 코드가 `if (s >= 60) … else if (s >= 80) … else if (s >= 90) …` 순서다. 95점의 결과는?",
      choices: [
        "60점 이상의 등급",
        "80점 이상의 등급",
        "90점 이상의 등급",
        "세 등급이 모두 실행된다",
      ],
      answer: 0,
      explanation: "처음 참이 된 곳만 실행한다. 95는 60 이상이므로 첫째 등급에서 끝난다. 좁은 조건인 90을 먼저 검사해야 한다.",
    },
    {
      key: "c3",
      question: "합계가 늘 마지막 값과 같게 나온다. `for (const p of prices) { let sum = 0; sum += p; result = sum; }`의 문제는?",
      choices: [
        "`for...of`로는 합을 구할 수 없다.",
        "`const`로 만든 `p`에 다시 대입했다.",
        "`sum`을 반복문 안에서 만들어 돌 때마다 0이 된다.",
        "+= 대신 =를 써야 한다.",
      ],
      answer: 2,
      explanation: "차례마다 `sum`이 새로 만들어지므로 앞의 합이 남지 않는다. 반복문 밖에서 한 번만 만든다. `p`는 차례마다 새로 만들어지는 변수라 `const`여도 된다.",
    },
    {
      key: "c4",
      question: "`let n = 3; while (n > 0) { console.log(n); }`을 실행하면?",
      choices: [
        "3, 2, 1을 출력하고 끝난다.",
        "3만 한 번 출력하고 끝난다.",
        "3을 끝없이 출력한다.",
        "아무것도 출력하지 않는다.",
      ],
      answer: 2,
      explanation: "본문에서 `n`을 바꾸지 않으므로 조건이 언제나 참이다. `n--`가 있어야 3, 2, 1을 출력하고 끝난다.",
    },
    {
      key: "c5",
      question: "`const label = count > 0 ? \"있음\" : \"없음\";`과 같은 일을 하는 코드는?",
      choices: [
        '`const label = count > 0 || "없음";`',
        '`let label = "없음"; if (count > 0) label = "있음";`',
        '`const label = count > 0 && "있음";`',
        '`let label = "있음"; if (count > 0) label = "없음";`',
      ],
      answer: 1,
      explanation: "조건이 참이면 물음표 뒤, 거짓이면 콜론 뒤의 값이다. `&&`는 거짓일 때 \"없음\"이 아니라 `false`가 되고, `||`는 참일 때 `true`가 된다. 마지막은 결과가 반대다.",
    },
  ],
  references: [
    { title: "MDN · 제어 흐름과 에러 처리", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Control_flow_and_error_handling", note: "조건문과 switch의 문법" },
    { title: "MDN · 루프와 반복", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Loops_and_iteration", note: "for, while, for...of의 문법과 예" },
  ],
});
