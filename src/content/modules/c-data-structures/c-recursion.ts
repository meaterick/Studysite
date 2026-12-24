import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-recursion";

export default defineLesson({
  id: "c-recursion",
  title: "재귀",
  tier: "core",
  requires: ["c-stack-queue", "c-pointer-array"],
  goal: "문제를 같은 모양의 더 작은 문제로 나누어 재귀 함수로 풀고, 끝나는 조건과 호출 횟수를 확인한다.",
  why: "폴더 안의 폴더, 답글에 달린 답글, 수식 안의 괄호는 모두 자기와 같은 모양을 안에 담고 있다. 이런 자료를 반복문으로 다루려면 스택을 직접 만들어야 한다. 재귀 함수는 함수 호출이 그 일을 대신한다.",
  body: md`
### 자기 자신을 부르는 함수

**재귀** 함수는 자기와 같은 일을 더 작은 입력으로 자기 자신에게 맡긴다. 3의 계승은 \`3 × 2의 계승\`이고, 1의 계승은 바로 1이다.

\`\`\`c-run
#include <stdio.h>

int factorial(int n) {
    printf("factorial(%d) 시작\n", n);
    if (n <= 1) {
        return 1;                            // 끝나는 조건
    }
    int result = n * factorial(n - 1);       // 더 작은 문제를 맡긴다
    printf("factorial(%d) = %d\n", n, result);
    return result;
}

int main(void) {
    factorial(3);
    return 0;
}
\`\`\`

\`\`\`output
factorial(3) 시작
factorial(2) 시작
factorial(1) 시작
factorial(2) = 2
factorial(3) = 6
\`\`\`

\`factorial(3)\`은 \`factorial(2)\`가 끝날 때까지 기다린다. 호출마다 매개변수와 지역 변수가 **따로** 생기므로 \`n\`이 섞이지 않는다. 나중에 부른 것이 먼저 끝나는 순서는 스택과 같고, 실제로 이 값들은 스택 영역에 쌓인다.

재귀 함수에는 두 가지가 있어야 한다.

1. **끝나는 조건**: 더 나누지 않고 바로 답하는 경우
2. **작아지는 호출**: 부를 때마다 끝나는 조건에 가까워지는 입력

### 끝나는 조건이 없으면

\`\`\`c-run
#include <stdio.h>

int sum_to(int n) {
    return n + sum_to(n - 1);                // 멈추는 경우가 없다
}

int main(void) {
    printf("%d\n", sum_to(3));
    return 0;
}
\`\`\`

\`\`\`output
경고 · 3번째 줄: 이 함수는 어떤 경우에도 자기 자신을 다시 부릅니다. 끝나는 조건이 필요합니다.
    int sum_to(int n) {
                      ^
    all paths through this function will call itself
3번째 줄: 함수 호출이 끝없이 이어져 스택이 넘쳤습니다. 재귀가 끝나는 조건을 확인하십시오.
\`\`\`

호출이 끝나지 않으면 스택 영역이 가득 차서 멈춘다. 끝나는 조건이 있어도 \`sum_to(-1)\`처럼 그 조건을 건너뛰는 입력이 있는지 확인한다.

### 작은 문제가 풀렸다고 가정한다

하노이의 탑은 원판을 한 번에 하나씩, 큰 원판을 작은 원판 위에 놓지 않으며 옮기는 문제다. \`n\`개를 A에서 C로 옮기는 일은 세 단계로 나뉜다.

\`\`\`c
void hanoi(int n, char from, char spare, char to) {
    if (n == 0) {
        return;
    }
    hanoi(n - 1, from, to, spare);      /* 위의 n-1개를 비켜 둔다 */
    printf("%d번: %c → %c\n", n, from, to);
    hanoi(n - 1, spare, from, to);      /* 비켜 둔 것을 그 위로 옮긴다 */
}
\`\`\`

모든 이동을 머릿속으로 따라갈 필요는 없다. **\`n - 1\`개는 옳게 옮겨 준다고 가정하고**, 그 결과로 \`n\`개가 풀리는지만 확인한다. 옮기는 횟수는 \`2 × (n - 1개의 횟수) + 1\`이라 3개에 7번, 10개에 1,023번이다.

### 같은 계산을 되풀이하지 않는지 확인한다

\`\`\`c-run
#include <stdio.h>

int calls = 0;

int fib(int n) {
    calls++;
    if (n < 2) {
        return n;
    }
    return fib(n - 1) + fib(n - 2);
}

int main(void) {
    for (int n = 10; n <= 30; n += 10) {
        calls = 0;
        int value = fib(n);
        printf("fib(%d) = %d, 호출 %d번\n", n, value, calls);
    }
    return 0;
}
\`\`\`

\`\`\`output
fib(10) = 55, 호출 177번
fib(20) = 6765, 호출 21891번
fib(30) = 832040, 호출 2692537번
\`\`\`

\`fib(30)\`은 \`fib(28)\`을 두 번, \`fib(27)\`을 세 번 계산한다. \`n\`이 10 커질 때마다 호출이 약 120배로 늘어난다. 앞의 두 값만 기억하는 반복문은 30번이면 끝난다. 이미 구한 답을 배열에 적어 두고 다시 쓰는 방법도 있다.

| 알맞은 방법 | 언제 |
| --- | --- |
| 반복문 | 한 줄로 이어진 값을 차례로 다룰 때 |
| 재귀 | 한 번에 둘 이상으로 갈라질 때(폴더, 트리, 조합, 병합 정렬) |

:::warn 흔한 오해: 재귀는 반복문보다 빠르다
호출마다 스택에 자리를 만들어야 하므로 같은 일을 하면 대개 조금 느리고, 깊이만큼 메모리도 쓴다. 재귀를 쓰는 까닭은 속도가 아니라 갈라지는 문제를 간단히 적을 수 있어서다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

void show(int n) {
    if (n == 0) {
        return;
    }
    printf("%d ", n);
    show(n - 1);
    printf("%d ", n);
}

int main(void) {
    show(3);
    printf("\n");
    return 0;
}
`,
      expected: "3 2 1 1 2 3",
      explanation: "부르기 전에 3, 2, 1을 차례로 출력한다. `show(0)`이 돌아오면 나중에 부른 것부터 끝나므로 1, 2, 3을 출력한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "배열의 합을 재귀로 구하는 함수에서 끝나는 조건과 작아지는 호출을 쓰고, 이 문제에는 반복문이 더 나은 까닭을 설명하라.",
      answer: md`
끝나는 조건은 \`n == 0\`일 때 0을 돌려주는 것이다. 작아지는 호출은 \`values[0] + sum(values + 1, n - 1)\`로, 첫 값을 뺀 나머지의 합을 맡긴다.

배열은 한 줄로 이어져 있어 갈라지지 않는다. 재귀는 원소마다 함수를 한 번씩 불러 스택에 \`n\`단계를 쌓으므로, 원소가 아주 많으면 스택이 넘칠 수 있다. 반복문은 변수 하나로 같은 일을 한다.
`,
      keyPoints: [
        "원소가 없을 때 0을 돌려준다고 썼다.",
        "나머지 배열로 자기 자신을 부른다고 썼다.",
        "깊이만큼 스택을 쓴다는 단점을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "재귀 함수가 멈추려면 반드시 필요한 것은?",
      choices: [
        "전역 변수",
        "끝나는 조건과, 그 조건에 가까워지는 호출",
        "두 개 이상의 매개변수",
        "반복문",
      ],
      answer: 1,
      explanation: "끝나는 조건이 있어도 입력이 가까워지지 않으면 멈추지 않는다. `f(n)`이 `f(n)`이나 `f(n + 1)`을 부르면 조건에 닿지 않는다.",
    },
    {
      key: "c2",
      question: "`factorial(4)`를 계산하는 동안 가장 깊이 들어갔을 때 끝나지 않은 `factorial` 호출은 몇 개인가? (끝나는 조건은 `n <= 1`)",
      choices: ["1개", "3개", "5개", "4개"],
      answer: 3,
      explanation: "4, 3, 2, 1을 받은 호출이 모두 쌓여 있다. 1에서 돌아오기 시작한다. 0을 부르지 않으므로 5개가 아니다.",
    },
    {
      key: "c3",
      question: "하노이의 탑에서 원판 4개를 옮기는 횟수는? (3개는 7번)",
      choices: ["15번", "8번", "11번", "28번"],
      answer: 0,
      explanation: "3개를 비켜 두고(7), 가장 큰 것을 옮기고(1), 다시 3개를 옮긴다(7). `7 × 2 + 1 = 15`다. 원판이 하나 늘 때마다 약 두 배가 된다.",
    },
    {
      key: "c4",
      question: "`fib(n) = fib(n - 1) + fib(n - 2)`를 그대로 옮긴 재귀가 느린 까닭은?",
      choices: [
        "덧셈이 느리기 때문이다.",
        "함수가 `int`를 돌려주기 때문이다.",
        "같은 값을 여러 번 다시 계산하기 때문이다.",
        "끝나는 조건이 없기 때문이다.",
      ],
      answer: 2,
      explanation: "두 호출이 서로 겹치는 값을 저마다 다시 구한다. 구한 값을 적어 두거나 작은 값부터 차례로 구하면 `n`번이면 된다. 끝나는 조건은 있다.",
    },
    {
      key: "c5",
      question: "재귀 함수의 지역 변수에 대한 설명으로 옳은 것은?",
      choices: [
        "모든 호출이 하나를 함께 쓴다.",
        "함수가 끝나도 남는다.",
        "호출마다 따로 생긴다.",
        "전역 변수와 같은 곳에 있다.",
      ],
      answer: 2,
      explanation: "호출할 때마다 스택에 새 자리가 생기므로 안쪽 호출이 바깥쪽의 값을 바꾸지 않는다. 함께 쓰는 값이 필요하면 포인터로 넘긴다.",
    },
  ],
  references: [
    {
      title: "CS50's Introduction to Computer Science (영문)",
      url: "https://cs50.harvard.edu/x/",
      note: "C로 재귀와 병합 정렬을 배우는 공개 강의 (영문)",
    },
    {
      title: "Open Data Structures (영문)",
      url: "https://opendatastructures.org/",
      note: "재귀로 다루는 자료구조와 그 비용 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Functions (영문)",
      url: "https://beej.us/guide/bgc/html/split/functions.html",
      note: "함수 호출과 매개변수 (영문)",
    },
  ],
});
