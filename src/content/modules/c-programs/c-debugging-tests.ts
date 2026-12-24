import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-debugging-tests";

export default defineLesson({
  id: "c-debugging-tests",
  title: "디버깅과 테스트",
  tier: "core",
  requires: ["c-arrays", "c-strings", "c-functions-scope"],
  goal: "표로 만든 테스트와 경계값으로 오류를 드러내고, 실패한 경우를 줄여 원인을 찾으며, 고친 뒤 테스트로 남긴다.",
  why: "프로그램을 처음 쓰는 시간보다 틀린 곳을 찾는 시간이 더 길 때가 많다. 짐작으로 여기저기 고치면 다른 곳이 망가진다. 틀리는 경우를 하나로 좁히는 순서를 익히면 찾는 시간이 줄고, 테스트가 있으면 다시 망가졌을 때 바로 알 수 있다.",
  body: md`
### 테스트를 표로 적는다

함수가 맞는지 확인하는 가장 쉬운 방법은 입력과 기대한 값을 짝지어 두고 차례로 비교하는 것이다. 한 경우를 더하는 데 한 줄이면 된다.

\`\`\`c-run
#include <stdbool.h>
#include <stdio.h>

bool is_leap(int year) {
    return year % 4 == 0 && year % 100 != 0;
}

int main(void) {
    struct { int year; bool expected; } cases[] = {
        {2023, false}, {2024, true}, {1900, false}, {2000, true},
    };
    int count = sizeof(cases) / sizeof(cases[0]);
    int failed = 0;
    for (int i = 0; i < count; i++) {
        bool got = is_leap(cases[i].year);
        if (got != cases[i].expected) {
            printf("실패: is_leap(%d)는 %d, 기대한 값은 %d\n", cases[i].year, got, cases[i].expected);
            failed++;
        }
    }
    printf("%d개 가운데 %d개 실패\n", count, failed);
    return failed > 0;
}
\`\`\`

\`\`\`output
실패: is_leap(2000)는 0, 기대한 값은 1
4개 가운데 1개 실패
종료 코드: 1
\`\`\`

실패 메시지에는 **무엇을 넣었고, 무엇이 나왔고, 무엇을 기대했는지**가 모두 있어야 한다. 이 한 줄로 400으로 나누어떨어지는 해를 빠뜨렸다는 것을 짐작할 수 있다.

### 경계값을 고른다

모든 입력을 시험할 수는 없으므로 틀리기 쉬운 값을 고른다. 조건이 바뀌는 자리의 **바로 앞과 그 값**이 가장 쓸모 있다.

| 상황 | 고를 값 |
| --- | --- |
| \`score >= 90\`처럼 기준이 있을 때 | 89와 90 |
| 배열이나 글 | 비어 있을 때, 하나일 때, 처음과 끝 |
| 가장 큰 값 찾기 | 모두 음수일 때, 같은 값이 여럿일 때 |
| 나눗셈 | 나누어떨어지지 않을 때, 0으로 나눌 때 |

기준이 90일 때 95를 넣으면 \`>\`와 \`>=\`가 모두 맞는 결과를 낸다. 90을 넣어야 둘을 구분할 수 있다.

### 원인을 찾는 순서

1. **다시 일으킨다.** 틀린 결과가 나오는 입력을 적어 둔다.
2. **줄인다.** 같은 문제가 나는 가장 작은 입력을 찾는다.
3. **가설을 하나 세운다.** "첫 값이 음수면 틀린다"처럼 확인할 수 있게 적는다.
4. **확인한다.** 중간값을 출력하거나 디버거로 멈추어 본다. 틀렸으면 3으로 돌아간다.
5. **고치고 테스트로 남긴다.** 1의 입력을 표에 더해 다시 생기지 않게 한다.

중간값은 표준 오류에 출력하면 프로그램의 결과와 섞이지 않는다.

\`\`\`c-run
#include <stdio.h>

int largest(const int *a, int n) {
    int best = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] > best) {
            best = a[i];
        }
        fprintf(stderr, "i=%d a[i]=%d best=%d\n", i, a[i], best);
    }
    return best;
}

int main(void) {
    int cold[] = {-5, -2, -9};
    printf("%d\n", largest(cold, 3));
    return 0;
}
\`\`\`

\`\`\`output
i=0 a[i]=-5 best=0
i=1 a[i]=-2 best=0
i=2 a[i]=-9 best=0
0
\`\`\`

첫 줄에서 이미 \`best\`가 0이다. 배열에 없는 값으로 시작한 것이 원인이고, \`best = a[0]\`으로 고친다.

### assert는 지켜야 할 약속을 적는다

\`\`\`c-run
#include <assert.h>
#include <stdio.h>

int percent(int part, int whole) {
    assert(whole > 0);          // 부르는 쪽이 지켜야 할 약속
    return part * 100 / whole;
}

int main(void) {
    printf("%d\n", percent(3, 4));
    printf("%d\n", percent(3, 0));
    return 0;
}
\`\`\`

\`\`\`output
75
5번째 줄: assert(whole > 0)가 거짓입니다.
\`\`\`

조건이 거짓이면 그 자리에서 멈추고 줄 번호를 알린다. 틀린 값이 멀리 퍼진 뒤에 찾는 것보다 훨씬 쉽다. \`NDEBUG\`를 정의해 컴파일하면 \`assert\`가 통째로 사라지므로, 괄호 안에 꼭 실행되어야 할 일을 적으면 안 된다.

:::info 자기 컴퓨터에서 쓰는 도구
\`gcc -g -Wall -Wextra -fsanitize=address,undefined app.c\`로 컴파일하면 이 사이트처럼 배열을 넘거나 해제한 메모리를 쓴 줄을 알려 준다. \`gdb ./a.out\`에서는 \`break 12\`(12번째 줄에서 멈춤), \`run\`, \`next\`, \`print best\`, \`backtrace\`(부른 차례)로 한 줄씩 따라간다.
:::

:::warn 흔한 오해: 테스트를 모두 통과하면 오류가 없다
테스트는 적어 둔 경우만 확인한다. 통과했다는 것은 그 경우에 맞았다는 뜻이다. 그래서 많이 적는 것보다 틀리기 쉬운 값을 고르는 것이 중요하다.
:::

:::warn 흔한 오해: 사용자의 입력도 assert로 확인한다
사용자가 잘못 적는 일은 프로그램의 오류가 아니다. 다시 묻거나 메시지를 보여 주어야 한다. \`assert\`는 코드가 맞다면 결코 거짓이 될 수 없는 조건에 쓴다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "세 경우를 검사합니다. 출력되는 글을 모두 적으십시오.",
      code: c`
#include <stdio.h>

/* a에서 key가 처음 나오는 자리, 없으면 -1 */
int find(const int *a, int n, int key) {
    for (int i = 0; i < n - 1; i++) {
        if (a[i] == key) {
            return i;
        }
    }
    return -1;
}

int main(void) {
    int a[] = {4, 7, 9};
    int keys[] = {4, 9, 5}, expected[] = {0, 2, -1};
    for (int i = 0; i < 3; i++) {
        int got = find(a, 3, keys[i]);
        if (got != expected[i]) {
            printf("%d: %d (%d)\n", keys[i], got, expected[i]);
        }
    }
    printf("done\n");
    return 0;
}
`,
      expected: "9: -1 (2)\ndone",
      explanation: "반복 조건이 `n - 1`이라 마지막 요소를 보지 않는다. 처음에 있는 4와 없는 5는 맞는 답이 나오고, 마지막에 있는 9에서만 -1이 나와 드러난다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`price >= 50000`이면 배송비가 0원, 아니면 3000원인 함수를 시험할 값을 세 개 이상 고르고, 각각 어떤 실수를 드러내는지 쓰라.",
      answer: md`
- **50000**: \`>=\`를 \`>\`로 잘못 적으면 3000원이 나와 드러난다.
- **49999**: 기준을 \`>= 49999\`나 \`> 49998\`처럼 낮게 적으면 0원이 나와 드러난다.
- **0이나 1000**: 두 경우를 거꾸로 적었거나 언제나 0원을 돌려주면 드러난다.
- **100000**: 기준보다 훨씬 큰 값에서도 0원인지 확인한다. 언제나 3000원을 돌려주면 드러난다.
`,
      keyPoints: [
        "기준값 50000을 골랐다.",
        "기준 바로 아래의 값을 골랐다.",
        "값마다 드러나는 실수를 구체적으로 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "18세 이상이면 `true`인 함수를 시험한다. `>`와 `>=`를 바꾸어 적은 실수를 드러내는 값은?",
      choices: ["0", "30", "18", "100"],
      answer: 2,
      explanation: "`age > 18`과 `age >= 18`은 18에서만 결과가 다르다. 나머지 값에서는 틀린 함수도 맞는 답을 내므로 실수가 드러나지 않는다.",
    },
    {
      key: "c2",
      question: "1만 줄짜리 파일에서 프로그램이 틀린 합계를 냈다. 가장 먼저 할 일은?",
      choices: [
        "의심되는 줄을 여러 곳 한꺼번에 고친다.",
        "틀린 결과가 나는 더 작은 파일을 만든다.",
        "컴퓨터를 다시 켠다.",
        "프로그램을 처음부터 새로 쓴다.",
      ],
      answer: 1,
      explanation: "파일을 반으로 나누어 어느 쪽에서 틀리는지 보면 금세 몇 줄로 줄어든다. 여러 곳을 한꺼번에 고치면 무엇이 원인이었는지 알 수 없고 새 오류가 생기기 쉽다.",
    },
    {
      key: "c3",
      question: "`assert`에 알맞은 조건은?",
      choices: [
        "사용자가 적은 나이가 0 이상이다.",
        "읽으려는 파일이 있다.",
        "사용자가 비밀번호를 맞게 적었다.",
        "부르는 함수가 넘겨준 배열의 길이가 0보다 크다.",
      ],
      answer: 3,
      explanation: "코드가 맞다면 거짓이 될 수 없는 약속에 쓴다. 사용자의 입력이나 파일은 언제든 틀릴 수 있으므로 메시지를 보여 주고 처리해야 한다.",
    },
    {
      key: "c4",
      question: "`assert(remove_first(&list) == 0);`이 위험한 까닭은?",
      choices: [
        "`NDEBUG`를 정의하면 `remove_first`가 아예 불리지 않아서",
        "`assert`가 함수의 반환값을 받을 수 없어서",
        "비교 결과가 항상 거짓이어서",
        "목록을 두 번 지워서",
      ],
      answer: 0,
      explanation: "`NDEBUG`를 정의하면 괄호 안의 코드까지 사라진다. 먼저 `int result = remove_first(&list);`로 부르고 `assert(result == 0);`으로 확인한다.",
    },
    {
      key: "c5",
      question: "오류를 고친 뒤 그 입력을 테스트 표에 더하는 까닭은?",
      choices: [
        "프로그램이 빨라지기 때문에",
        "컴파일러가 요구하기 때문에",
        "나중에 다른 곳을 고치다 같은 오류가 다시 생기면 바로 알 수 있어서",
        "고친 줄을 되돌릴 수 있어서",
      ],
      answer: 2,
      explanation: "이미 한 번 틀렸던 경우는 다시 틀리기 쉽다. 표에 있으면 실행할 때마다 확인된다. 고친 내용을 되돌리는 일은 Git이 한다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · assert 매크로",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/assert-macro-assert-wassert",
      note: "assert의 동작과 NDEBUG",
    },
    {
      title: "Clang · AddressSanitizer (영문)",
      url: "https://clang.llvm.org/docs/AddressSanitizer.html",
      note: "메모리 오류를 찾는 컴파일 옵션 (영문)",
    },
    {
      title: "GCC · Warning Options (영문)",
      url: "https://gcc.gnu.org/onlinedocs/gcc/Warning-Options.html",
      note: "-Wall과 -Wextra가 알려 주는 것 (영문)",
    },
  ],
});
