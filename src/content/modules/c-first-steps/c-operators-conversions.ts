import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-operators-conversions";

export default defineLesson({
  id: "c-operators-conversions",
  title: "연산과 형 변환",
  tier: "core",
  requires: ["c-variables-types"],
  goal: "정수와 실수가 섞인 식의 결과를 예측하고, 소수점이 잘리거나 범위를 넘는 계산을 형 변환으로 고친다.",
  why: "C는 계산하기 전에 값의 자료형을 규칙대로 바꾸고, 잘린 소수점이나 넘친 값을 알려 주지 않는다. 평균이 언제나 정수로 나오거나 넓이가 음수로 나오는 문제가 여기서 생긴다.",
  body: md`
### 정수끼리 나누면 소수점 아래를 버린다

\`\`\`c-run
#include <stdio.h>

int main(void) {
    printf("%d %d\n", 17 / 5, 17 % 5);
    printf("%d %d\n", -17 / 5, -17 % 5);
    printf("%.2f\n", 17.0 / 5);
    return 0;
}
\`\`\`

\`\`\`output
3 2
-3 -2
3.40
\`\`\`

| 식 | 결과 | 규칙 |
| --- | --- | --- |
| \`17 / 5\` | 3 | 정수끼리 나누면 몫만 남는다. 반올림하지 않고 버린다. |
| \`17 % 5\` | 2 | 나머지를 구한다. 정수에만 쓸 수 있다. |
| \`-17 / 5\` | −3 | 0에 가까운 쪽으로 버린다. |
| \`-17 % 5\` | −2 | 나머지의 부호는 왼쪽 수를 따른다. |
| \`17.0 / 5\` | 3.4 | 한쪽이라도 실수면 실수로 계산한다. |

\`/\`와 \`%\`를 함께 쓰면 수를 단위로 나눌 수 있다. 200분은 \`200 / 60\`시간 \`200 % 60\`분, 곧 3시간 20분이다.

### 계산할 때마다 두 값의 자료형을 맞춘다

연산자 하나는 양쪽의 자료형을 같게 맞춘 뒤 계산한다. \`int\`와 \`double\`이 만나면 \`int\`가 \`double\`로 바뀐다. 이 규칙은 식 전체가 아니라 **연산자마다** 적용되므로, 먼저 계산되는 부분이 정수끼리면 거기서 소수점이 사라진다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    double f = 212;
    printf("%.1f\n", 5 / 9 * (f - 32));
    printf("%.1f\n", 5.0 / 9 * (f - 32));
    return 0;
}
\`\`\`

\`\`\`output
0.0
100.0
\`\`\`

| 순서 | \`5 / 9 * (f - 32)\` | \`5.0 / 9 * (f - 32)\` |
| --- | --- | --- |
| 1 | \`f - 32\` → 180.0 | \`f - 32\` → 180.0 |
| 2 | \`5 / 9\` → 정수끼리 나누어 **0** | \`5.0 / 9\` → 0.5555… |
| 3 | \`0 * 180.0\` → 0.0 | \`0.5555… * 180.0\` → 100.0 |

변수끼리 나눌 때는 상수처럼 \`.0\`을 붙일 수 없으므로 **형 변환(cast)**을 쓴다. 값 앞에 괄호로 자료형을 적으면 그 값을 바꾸어 계산한다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int total = 7, count = 2;
    double a = total / count;
    double b = (double)total / count;
    double c = (double)(total / count);
    printf("%.1f %.1f %.1f\n", a, b, c);
    return 0;
}
\`\`\`

\`\`\`output
3.0 3.5 3.0
\`\`\`

\`a\`는 \`double\` 변수에 넣지만 나눗셈이 정수로 끝난 뒤라 3.0이다. \`c\`도 나눈 다음에 바꾸므로 이미 늦다. **나누기 전에** 한쪽을 바꾼 \`b\`만 3.5다.

실수를 정수로 바꾸면 소수점 아래를 버린다. \`(int)3.99\`는 3이다. 0 이상인 값을 반올림하려면 \`(int)(x + 0.5)\`로 적거나 \`<math.h>\`의 \`round\`를 쓴다.

### 정수의 범위를 넘으면

\`int\`끼리 계산한 결과는 \`int\`다. 결과가 약 21억을 넘으면 담을 수 없고, 이것을 **오버플로(overflow)**라고 한다. C 표준은 부호 있는 정수의 오버플로에서 무슨 일이 생기는지 정하지 않았다. 많은 컴퓨터에서 음수로 바뀌지만 언제나 그렇다고 믿을 수 없다. 이 사이트에서는 그 줄에서 멈추고 알려 준다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int width = 50000, height = 60000;
    long long area = width * height;
    printf("%lld\n", area);
    return 0;
}
\`\`\`

\`\`\`output
5번째 줄: 곱셈 결과가 int의 범위를 벗어났습니다(오버플로): 50000 * 60000
\`\`\`

\`area\`가 \`long long\`이어도 소용없다. 오른쪽의 곱셈은 \`int\`끼리 끝나고, 그 결과를 넣을 때에야 \`long long\`으로 바뀐다. **곱하기 전에** \`(long long)width * height\`로 바꾸면 30억이 나온다.

**부호 없는 정수**(\`unsigned int\`)는 규칙이 정해져 있다. 범위를 넘으면 처음으로 돌아가 이어진다. 재고가 0인 \`unsigned int\` 변수에서 1을 빼면 −1이 아니라 가장 큰 값 4294967295가 된다.

개수처럼 음수가 될 리 없는 값이라도 뺄셈을 한다면 \`int\`를 쓰는 편이 안전하다. 음수가 되면 \`if (stock < 0)\`으로 알아챌 수 있기 때문이다.

### 짧게 적는 대입 연산자

| 적는 법 | 같은 뜻 |
| --- | --- |
| \`n += 5\` | \`n = n + 5\` |
| \`n -= 3\`, \`n *= 2\`, \`n /= 2\`, \`n %= 7\` | 같은 방식 |
| \`n++\` | \`n = n + 1\`. 식에서는 늘리기 **전**의 값이다. |
| \`++n\` | \`n = n + 1\`. 식에서는 늘린 **뒤**의 값이다. |

\`n++\`는 한 줄에 따로 쓴다. \`a = n++ + n;\`처럼 한 식 안에서 같은 변수를 바꾸고 또 읽으면 결과가 정해져 있지 않다.

\`*\`, \`/\`, \`%\`는 \`+\`, \`-\`보다 먼저 계산하고, 순위가 같으면 왼쪽부터 계산한다. \`20 / 2 * 5\`는 50이고 \`20 / (2 * 5)\`는 2다. 헷갈리면 괄호를 쓴다.

:::warn 흔한 오해: double 변수에 넣으면 실수로 계산한다
계산이 먼저이고 대입은 나중이다. \`double rate = 1 / 4;\`는 정수로 나눈 0을 0.0으로 바꾸어 넣는다. 자료형은 **넣을 변수가 아니라 계산하는 두 값**이 정한다.
:::

:::warn 흔한 오해: 음수는 언제나 1보다 작다
\`int\`와 \`unsigned int\`를 비교하면 \`int\`가 \`unsigned int\`로 바뀐다. −1은 4294967295가 되므로 \`-1 < 1u\`는 거짓이다. 부호가 다른 정수를 섞어 비교하지 않는다.
:::
`,
  experiment: {
    title: "값이 다른 자료형으로 바뀔 때",
    diagram: "c-int-conversion",
    instructions: md`
1. 300을 \`unsigned char\`에 넣으면 얼마가 될지 적은 뒤 확인하십시오. 비트가 어디까지 남는지 함께 봅니다.
2. 200을 \`signed char\`와 \`unsigned char\`에 넣은 결과를 비교하고, 비트가 같은데 값이 다른 까닭을 설명하십시오.
3. −1을 \`unsigned int\`에 넣은 결과를 확인하고, \`-1 < 1u\`가 거짓인 까닭과 연결하십시오.
`,
    expected: md`
- 작은 자료형으로 바꾸면 아래쪽 비트만 남는다. 300은 9비트가 필요해 8비트만 남기면 44가 된다.
- 비트가 같아도 맨 앞 비트를 부호로 읽느냐에 따라 200이 되기도 하고 −56이 되기도 한다.
- −1은 모든 비트가 1이므로 \`unsigned int\`로 읽으면 가장 큰 값 4294967295가 된다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int sum = 19, n = 4;
    double a = sum / n;
    double b = (double)sum / n;
    printf("%.2f %.2f %d\n", a, b, sum % n);
    return 0;
}
`,
      expected: "4.00 4.75 3",
      explanation: "`sum / n`은 정수끼리 나누어 4가 되고, 그다음에 4.00으로 바뀐다. `(double)sum / n`은 나누기 전에 바꾸었으므로 4.75다. 19를 4로 나눈 나머지는 3이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "투표율을 `int rate = votes / voters * 100;`으로 계산했더니 거의 언제나 0이 나왔다. 까닭을 계산 순서대로 설명하고, 소수점까지 구하는 식으로 고쳐 쓰라.",
      answer: md`
\`/\`와 \`*\`는 순위가 같아 왼쪽부터 계산한다. \`votes / voters\`는 정수끼리의 나눗셈이고 \`votes\`가 \`voters\`보다 작으므로 0이 된다. 여기에 100을 곱해도 0이다. 전원이 투표했을 때만 100이 나온다.

\`double rate = 100.0 * votes / voters;\`로 고치면 \`100.0 * votes\`가 먼저 실수가 되고, 그 결과를 나누므로 소수점이 남는다. \`(double)votes / voters * 100\`도 맞다.
`,
      keyPoints: [
        "왼쪽부터 계산해 votes / voters가 먼저라고 썼다.",
        "정수 나눗셈이라 0이 된다고 썼다.",
        "나누기 전에 실수로 바꾸는 식으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`7 / 2`와 `-7 / 2`의 결과는?",
      choices: ["3과 −3", "3과 −4", "3.5와 −3.5", "4와 −4"],
      answer: 0,
      explanation: "정수끼리 나누면 소수점 아래를 버리는데, C는 0에 가까운 쪽으로 버리므로 −3.5는 −3이 된다. −4는 파이썬의 `//`처럼 작은 쪽으로 내리는 언어의 결과다.",
    },
    {
      key: "c2",
      question: "`int`인 `total`과 `count`로 평균을 소수점까지 구하는 식은?",
      choices: ["`(double)(total / count)`", "`total / count * 1.0`", "`(double)total / count`", "`total / (int)count`"],
      answer: 2,
      explanation: "나누기 전에 한쪽을 `double`로 바꾸어야 한다. 앞의 두 식은 정수로 나눈 뒤에 실수로 바꾸거나 1.0을 곱하므로 이미 소수점 아래가 사라졌다.",
    },
    {
      key: "c3",
      question: "`int w = 100000, h = 100000;`일 때 100억을 바르게 구하는 코드는?",
      choices: [
        "`long long a = w * h;`",
        "`long long a = (long long)(w * h);`",
        "`int a = (long long)w * h;`",
        "`long long a = (long long)w * h;`",
      ],
      answer: 3,
      explanation: "곱하기 전에 한쪽을 `long long`으로 바꾸고, 담는 변수도 `long long`이어야 한다. 앞의 두 코드는 `int`끼리 곱하다가 넘친다. 셋째 코드는 바르게 곱하지만 `int`에 넣으면서 값이 바뀐다.",
    },
    {
      key: "c4",
      question: "초 단위의 시간 `s`(0 이상)에서 ‘시간을 뺀 나머지의 분’을 구하는 식은? (예: 3725초 → 2)",
      choices: ["`s / 60`", "`s % 60`", "`s % 3600 / 60`", "`s / 3600 % 60`"],
      answer: 2,
      explanation: "`s % 3600`으로 한 시간이 안 되는 초를 남기고 60으로 나누면 분이 된다. 3725 % 3600은 125이고 125 / 60은 2다. `s / 60`은 전체를 분으로 바꾼 62, `s % 60`은 초인 5, `s / 3600 % 60`은 시간인 1이다.",
    },
    {
      key: "c5",
      question: "`unsigned int left = 3;`에서 `left - 5`를 계산하면?",
      choices: [
        "−2가 된다.",
        "0이 된다.",
        "아주 큰 양수가 된다.",
        "컴파일되지 않는다.",
      ],
      answer: 2,
      explanation: "부호 없는 정수는 음수를 나타낼 수 없고, 0보다 작아지면 가장 큰 값 쪽으로 돌아간다. 결과는 4294967294다. 0에서 멈추지 않으며, 규칙이 정해진 계산이라 컴파일러도 막지 않는다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · 일반적인 산술 변환",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/usual-arithmetic-conversions",
      note: "두 값의 자료형을 맞추는 규칙",
    },
    {
      title: "Microsoft Learn · 평가의 우선 순위 및 순서",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/precedence-and-order-of-evaluation",
      note: "연산자 우선순위 표",
    },
    {
      title: "SEI CERT · INT32-C (영문)",
      url: "https://wiki.sei.cmu.edu/confluence/display/c/INT32-C.+Ensure+that+operations+on+signed+integers+do+not+result+in+overflow",
      note: "부호 있는 정수의 오버플로를 막는 방법 (영문)",
    },
  ],
});
