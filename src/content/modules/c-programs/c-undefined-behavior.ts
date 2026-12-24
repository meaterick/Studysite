import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-undefined-behavior";

export default defineLesson({
  id: "c-undefined-behavior",
  title: "정의되지 않은 동작",
  tier: "advanced",
  requires: ["c-operators-conversions", "c-memory-errors"],
  goal: "정의되지 않은 동작이 무엇인지 설명하고, 컴파일러가 그것을 어떻게 이용하는지 이해하며, 계산하기 전에 확인하는 코드로 바꾼다.",
  why: "최적화를 켜면 멀쩡하던 프로그램이 틀리기 시작하고, 확인하는 코드가 통째로 사라지기도 한다. 컴파일러의 잘못이 아니라 코드가 약속을 어긴 결과다. 이런 오류가 보안 문제로 이어진 일이 많다.",
  body: md`
### 결과가 정해져 있지 않은 코드

C 표준은 몇 가지 상황에서 무슨 일이 일어나는지 정하지 않는다. 이를 **정의되지 않은 동작**(undefined behavior)이라 한다. 맞는 값이 나올 수도, 엉뚱한 값이 나올 수도, 멈출 수도 있다. 비슷해 보이는 세 가지를 구분한다.

| 종류 | 뜻 | 예 |
| --- | --- | --- |
| 구현이 정하는 동작 | 컴파일러마다 다르지만 설명서에 적혀 있다. | \`int\`의 크기 |
| 지정되지 않은 동작 | 몇 가지 가운데 하나지만 어느 것인지 알 수 없다. | 함수 인자를 계산하는 순서 |
| 정의되지 않은 동작 | 아무 약속도 없다. 프로그램 전체의 결과를 믿을 수 없다. | 배열을 넘어선 접근 |

부호 없는 정수의 넘침은 정의되어 있다. 최댓값 다음은 0이다. **부호 있는** 정수의 넘침은 정의되어 있지 않다.

\`\`\`c-run
#include <limits.h>
#include <stdio.h>

int main(void) {
    unsigned wide = UINT_MAX;
    printf("%u\n", wide + 1);       // 언제나 0
    int big = INT_MAX;
    printf("%d\n", big + 1);        // 정해져 있지 않다
    return 0;
}
\`\`\`

\`\`\`output
0
8번째 줄: 덧셈 결과가 int의 범위를 벗어났습니다(오버플로): 2147483647 + 1
\`\`\`

이 사이트는 이런 계산을 만나면 멈추고 알려 준다. 보통의 컴파일러는 아무 말 없이 지나간다.

### 컴파일러는 일어나지 않는다고 여긴다

다음 함수는 \`x\`가 \`int\`의 최댓값인지 확인하려고 만들었다.

\`\`\`c
int is_last(int x) {
    int next = x + 1;
    return next < x;        // 넘치면 음수가 된다고 기대한 비교
}
\`\`\`

\`INT_MAX\`를 넣어 실행한 결과다.

| 컴파일러 | \`-O0\`(최적화 안 함) | \`-O2\` |
| --- | ---: | ---: |
| GCC 13.3 | 1 | 0 |
| Clang 18.1 | 1 | 0 |

컴파일러는 정의되지 않은 동작이 **일어나지 않는다고 여기고** 최적화한다. 넘치지 않는다면 \`x + 1 < x\`는 언제나 거짓이므로 비교를 없애고 0만 돌려준다. 같은 까닭으로 포인터를 먼저 쓴 뒤에 하는 \`NULL\` 확인도 사라질 수 있다.

### 자주 만나는 것과 피하는 법

| 코드 | 피하는 법 |
| --- | --- |
| \`int\`끼리 더하거나 곱해 넘침 | 계산하기 **전에** 범위를 확인하거나 더 큰 자료형으로 계산한다. |
| \`1 << 32\`처럼 비트 수만큼 옮김 | 옮길 칸이 0부터 31 사이인지 확인한다. 부호 없는 수(\`1u\`)를 옮긴다. |
| 초기화하지 않은 변수를 읽음 | 만들 때 값을 넣는다. |
| 배열을 넘거나 해제한 메모리를 씀 | [[lesson:c-memory-errors]] |
| \`i = i++ + 1;\`처럼 한 식에서 두 번 바꿈 | 문장을 나눈다. |
| 값을 돌려주지 않고 끝난 함수의 결과를 씀 | 모든 길에 \`return\`을 적는다. |

### 계산하기 전에 확인한다

\`a + b\`가 넘칠지를 \`a + b\`로 확인하면 이미 늦다. 식을 옮겨 넘치지 않는 뺄셈으로 바꾼다.

\`\`\`c-run
#include <limits.h>
#include <stdbool.h>
#include <stdio.h>

/* b를 더해도 INT_MAX를 넘지 않으면 true (b는 0 이상) */
bool fits(int a, int b) {
    return a <= INT_MAX - b;        // a + b <= INT_MAX를 옮겨 적은 식
}

int main(void) {
    printf("%d\n", fits(2000000000, 100000000));
    printf("%d\n", fits(2000000000, 200000000));
    return 0;
}
\`\`\`

\`\`\`output
1
0
\`\`\`

자기 컴퓨터에서는 \`gcc -g -fsanitize=undefined app.c\`로 컴파일하면 실행 중에 만난 곳을 알려 준다. 지나간 코드만 확인하므로 테스트와 함께 쓴다.

:::warn 흔한 오해: 내 컴퓨터에서 잘 되니 맞는 코드다
최적화 수준, 컴파일러, CPU가 달라지면 결과도 달라질 수 있다. 몇 번 실행해 맞았다는 사실은 정의되지 않은 동작이 없다는 근거가 되지 못한다.
:::

:::warn 흔한 오해: 정수가 넘치면 음수로 돌아간다
많은 CPU의 덧셈이 그렇게 동작할 뿐이고, C의 부호 있는 정수에는 그런 약속이 없다. 돌아가는 계산이 필요하면(해시, 체크섬) \`unsigned\`로 계산한다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "모두 결과가 정해진 계산입니다. 출력되는 세 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    unsigned a = 3, b = 5;
    unsigned char c = 255;
    c++;
    printf("%d\n", a - b > 0);
    printf("%d\n", c);
    printf("%d\n", (int)a - (int)b);
    return 0;
}
`,
      expected: "1\n0\n-2",
      explanation: "`unsigned`끼리 뺀 결과는 음수가 되지 않고 아주 큰 수가 되므로 0보다 크다. `unsigned char`는 255 다음에 0으로 돌아간다. `int`로 바꾸어 빼면 -2가 나온다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`if (p->size > 0 && p != NULL)`의 문제를 쓰고, 최적화한 프로그램에서 `p != NULL` 확인이 사라질 수 있는 까닭을 설명하라.",
      answer: md`
\`p\`가 \`NULL\`인지 확인하기 전에 \`p->size\`를 읽는다. \`NULL\`을 따라가 읽는 것은 정의되지 않은 동작이다.

컴파일러는 정의되지 않은 동작이 일어나지 않는다고 여긴다. \`p->size\`를 이미 읽었으므로 \`p\`는 \`NULL\`일 수 없다고 판단하고, 뒤의 비교를 언제나 참으로 보아 없앤다. \`p != NULL && p->size > 0\`처럼 확인을 먼저 적으면 \`p\`가 \`NULL\`일 때 뒤를 계산하지 않는다.
`,
      keyPoints: [
        "확인하기 전에 이미 p를 따라가 읽는다고 썼다.",
        "컴파일러가 정의되지 않은 동작은 일어나지 않는다고 여긴다고 썼다.",
        "순서를 바꾸어 고친 식을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "다음 가운데 결과가 정의된 것은?",
      choices: [
        "`INT_MAX + 1`",
        "`UINT_MAX + 1u`",
        "길이 5인 배열의 `a[5]`를 읽는 것",
        "`1 << 40` (int가 32비트일 때)",
      ],
      answer: 1,
      explanation: "부호 없는 정수는 최댓값 다음이 0이라고 표준이 정했다. 부호 있는 정수의 넘침, 배열을 넘은 접근, 비트 수를 넘은 시프트는 모두 정의되어 있지 않다.",
    },
    {
      key: "c2",
      question: "최적화를 켜자 넘침을 확인하던 코드가 동작하지 않게 되었다. 까닭으로 알맞은 것은?",
      choices: [
        "컴파일러에 버그가 있다.",
        "최적화하면 `int`의 크기가 바뀐다.",
        "최적화하면 `if`문을 모두 없앤다.",
        "컴파일러가 넘치지 않는다고 여겨, 언제나 거짓인 비교로 보고 없앴다.",
      ],
      answer: 3,
      explanation: "이미 넘친 결과로 넘침을 확인하는 코드에서 생긴다. 더하기 전에 `a > INT_MAX - b`처럼 확인하면 최적화해도 남는다.",
    },
    {
      key: "c3",
      question: "`a`와 `b`가 0 이상일 때 `a * b`가 `int`를 넘는지 미리 확인하는 식은?",
      choices: ["`a * b > INT_MAX`", "`a * b < 0`", "`b != 0 && a > INT_MAX / b`", "`a > INT_MAX - b`"],
      answer: 2,
      explanation: "곱셈을 나눗셈으로 옮겨 적으면 넘치지 않고 비교할 수 있다. 앞의 두 식은 확인하는 순간 이미 넘친다. 마지막 식은 덧셈을 확인하는 식이다.",
    },
  ],
  references: [
    {
      title: "LLVM Blog · What Every C Programmer Should Know About Undefined Behavior (영문)",
      url: "https://blog.llvm.org/2011/05/what-every-c-programmer-should-know.html",
      note: "컴파일러가 정의되지 않은 동작을 이용하는 까닭 (영문)",
    },
    {
      title: "SEI CERT C · INT32-C (영문)",
      url: "https://wiki.sei.cmu.edu/confluence/display/c/INT32-C.+Ensure+that+operations+on+signed+integers+do+not+result+in+overflow",
      note: "연산마다 넘침을 미리 확인하는 식 (영문)",
    },
    {
      title: "ISO/IEC 9899 · C23 최종 초안 N3220 (영문)",
      url: "https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf",
      note: "부록 J.2가 정의되지 않은 동작의 목록이다 (영문)",
    },
  ],
});
