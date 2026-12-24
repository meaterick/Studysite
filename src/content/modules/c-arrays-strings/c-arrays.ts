import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-arrays";

export default defineLesson({
  id: "c-arrays",
  title: "배열",
  tier: "core",
  requires: ["c-functions-scope", "c-scanf-input"],
  goal: "같은 종류의 값을 배열에 담고, 범위를 벗어나지 않는 반복으로 합계·최댓값·개수를 구한다.",
  why: "점수 100개를 변수 100개에 담을 수는 없다. 배열은 값을 번호로 다루게 해 주지만, C는 번호가 맞는지 확인하지 않는다. 한 칸 벗어난 접근이 다른 변수를 바꾸는 일은 오래된 보안 사고의 흔한 원인이다.",
  body: md`
### 번호가 붙은 칸

\`int scores[5]\`는 \`int\` 다섯 칸을 메모리에 나란히 놓는다. 칸의 번호(**인덱스**)는 **0부터** 시작하므로 마지막 칸은 4번이다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int scores[5] = {80, 95, 60, 75, 90};
    printf("%d %d\n", scores[0], scores[4]);    // 첫 칸과 마지막 칸
    scores[2] = 65;                             // 세 번째 칸을 바꾼다

    int sum = 0;
    for (int i = 0; i < 5; i++) {               // i는 0, 1, 2, 3, 4
        sum += scores[i];
    }
    printf("평균 %.1f\n", sum / 5.0);
    return 0;
}
\`\`\`

\`\`\`output
80 90
평균 81.0
\`\`\`

크기가 \`n\`인 배열은 언제나 \`for (int i = 0; i < n; i++)\`로 돈다. 0에서 시작하고 **\`n\`은 포함하지 않는다**.

### 크기와 처음 값

| 선언 | 들어 있는 값 |
| --- | --- |
| \`int a[5] = {3, 1};\` | 3 1 0 0 0. 적지 않은 칸은 0이 된다. |
| \`int a[5] = {0};\` | 모두 0 |
| \`int a[] = {3, 1, 4};\` | 적은 개수만큼, 여기서는 세 칸 |
| \`int a[5];\` | 정해지지 않은 값. 읽기 전에 채워야 한다. |

배열이 선언된 함수 안에서는 원소의 개수를 계산할 수 있다. 전체 바이트 수를 한 칸의 바이트 수로 나눈다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int days[] = {31, 28, 31, 30, 31};
    int n = sizeof(days) / sizeof(days[0]);     // 20바이트 / 4바이트
    printf("%d개\n", n);
    return 0;
}
\`\`\`

\`\`\`output
5개
\`\`\`

배열의 크기는 만든 뒤에 바꿀 수 없다. 개수를 미리 알 수 없을 때 쓰는 방법은 [[lesson:c-dynamic-array]]에서 다룬다.

### 범위를 벗어나면

\`<\` 대신 \`<=\`를 쓰면 없는 칸까지 읽는다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int scores[5] = {80, 95, 60, 75, 90};
    int sum = 0;
    for (int i = 0; i <= 5; i++) {              // i가 5일 때 범위를 벗어난다
        sum += scores[i];
    }
    printf("%d\n", sum);
    return 0;
}
\`\`\`

\`\`\`output
7번째 줄: 배열 범위를 벗어났습니다. int[5]에서 쓸 수 있는 번호는 0~4인데 5번에 접근했습니다.
\`\`\`

이 사이트는 검사를 켜 두어 바로 멈춘다. **보통의 C 프로그램은 확인하지 않는다**. 배열 바로 뒤에 있는 값을 점수로 여겨 더하고, 틀린 합계를 아무 말 없이 출력한다. 읽지 않고 쓰면 그 자리에 있던 다른 변수가 바뀐다. 내 컴퓨터에서 같은 검사를 켜려면 \`gcc -fsanitize=address,undefined\`로 컴파일한다.

### 함수에 배열을 넘긴다

\`\`\`c-run
#include <stdio.h>

int sum_of(const int values[], int n) {
    int sum = 0;
    for (int i = 0; i < n; i++) {
        sum += values[i];
    }
    return sum;
}

void double_all(int values[], int n) {
    for (int i = 0; i < n; i++) {
        values[i] *= 2;
    }
}

int main(void) {
    int data[3] = {1, 2, 3};
    printf("%d\n", sum_of(data, 3));
    double_all(data, 3);
    printf("%d %d %d\n", data[0], data[1], data[2]);
    return 0;
}
\`\`\`

\`\`\`output
6
2 4 6
\`\`\`

- 배열을 넘기면 칸들이 복사되지 않고 **배열이 있는 자리**만 전달된다. 그래서 \`double_all\`이 바꾼 값이 \`main\`에 남는다. 자세한 원리는 [[lesson:c-pointer-array]]에서 다룬다.
- 함수는 몇 칸인지 알 수 없으므로 **개수를 함께 넘긴다**. 함수 안에서 \`sizeof(values)\`를 구하면 배열이 아니라 주소의 크기가 나온다.
- 읽기만 하는 함수에는 \`const\`를 붙인다. 실수로 값을 바꾸는 코드는 컴파일되지 않는다.

:::warn 흔한 오해: 배열끼리 =로 복사하고 ==로 비교한다
\`b = a;\`는 컴파일되지 않고, \`a == b\`는 내용이 아니라 놓인 자리를 비교해 언제나 거짓이다. 복사와 비교는 반복문으로 칸마다 한다.
:::

:::warn 흔한 오해: 최댓값은 0에서 시작해 찾는다
기온처럼 모두 음수일 수 있는 값에서는 \`int best = 0;\`이 끝까지 남아, 배열에 없는 0을 답으로 내놓는다. **첫 번째 원소에서 시작**해 나머지와 비교한다.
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

int main(void) {
    int a[5] = {4, 1};
    for (int i = 2; i < 5; i++) {
        a[i] = a[i - 1] + a[i - 2];
    }
    printf("%d %d %d %d %d\n", a[0], a[1], a[2], a[3], a[4]);
    return 0;
}
`,
      expected: "4 1 5 6 11",
      explanation: "처음에는 4 1 0 0 0이다. `a[2]`는 1 + 4 = 5, `a[3]`은 5 + 1 = 6, `a[4]`는 6 + 5 = 11이 된다. 앞에서 바꾼 값이 다음 계산에 쓰인다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`int average(int values[]) { int n = sizeof(values) / sizeof(values[0]); … }`가 원소 10개의 평균을 틀리게 구한다. 까닭을 설명하고 함수의 첫 줄을 고쳐 쓰라.",
      answer: md`
배열을 함수에 넘기면 배열이 있는 자리(주소)만 전달된다. 함수 안에서 \`sizeof(values)\`는 배열 전체가 아니라 주소 하나의 크기이므로 \`n\`이 10이 아니다. 이 사이트에서는 4 / 4로 1이 된다.

개수는 함수가 알 수 없으므로 넘겨받아야 한다. \`double average(const int values[], int n)\`으로 고친다. 값을 바꾸지 않으므로 \`const\`를 붙이고, 소수점 아래를 남기려면 반환형을 \`double\`로 한다.
`,
      keyPoints: [
        "함수에는 배열이 있는 자리만 전달된다고 썼다.",
        "sizeof가 배열 전체의 크기가 아니라고 썼다.",
        "개수를 매개변수로 넘겨받게 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`int a[6];`에서 쓸 수 있는 인덱스는?",
      choices: ["1 ~ 6", "0 ~ 6", "0 ~ 5", "1 ~ 5"],
      answer: 2,
      explanation: "인덱스는 0부터 시작하고 칸이 여섯 개이므로 마지막은 5다. `a[6]`은 배열의 바로 뒤에 있는 없는 칸이다.",
    },
    {
      key: "c2",
      question: "`int a[4] = {7};`의 내용은?",
      choices: ["7 0 0 0", "7 7 7 7", "7과 정해지지 않은 값 세 개", "컴파일되지 않는다."],
      answer: 0,
      explanation: "처음 값을 하나라도 적으면 적지 않은 칸은 0이 된다. 모두 7로 채워지지 않는다. 중괄호를 아예 적지 않았을 때만 정해지지 않은 값이 들어 있다.",
    },
    {
      key: "c3",
      question: "보통의 C 환경에서 `int a[5];`의 `a[5] = 1;`을 실행하면?",
      choices: [
        "배열이 여섯 칸으로 늘어난다.",
        "언제나 오류가 나서 멈춘다.",
        "아무 일도 하지 않고 넘어간다.",
        "배열 밖의 메모리에 써서 무슨 일이 생길지 알 수 없다.",
      ],
      answer: 3,
      explanation: "C는 인덱스를 확인하지 않는다. 다른 변수가 바뀔 수도, 멈출 수도, 겉으로 아무 일이 없을 수도 있어 찾기 어렵다. 이 사이트에서 바로 멈추는 것은 검사를 켜 두었기 때문이다. 배열은 만든 뒤에 늘어나지 않는다.",
    },
    {
      key: "c4",
      question: "`void clear(int a[], int n)`이 모든 칸을 0으로 바꾼다. `main`에서 `clear(data, 3);`을 부른 뒤 `data`는?",
      choices: [
        "복사본만 바뀌므로 그대로다.",
        "0 0 0이 된다.",
        "`return`이 없어 정해지지 않은 값이 된다.",
        "첫 칸만 0이 된다.",
      ],
      answer: 1,
      explanation: "배열을 넘기면 칸이 복사되지 않고 배열이 있는 자리가 전달되므로, 함수가 바꾼 값이 원래 배열에 남는다. `int` 하나를 넘길 때 값이 복사되는 것과 다르다.",
    },
    {
      key: "c5",
      question: "개수가 `n`인 배열의 모든 칸을 한 번씩 읽는 반복은?",
      choices: [
        "`for (int i = 1; i <= n; i++)`",
        "`for (int i = 0; i <= n; i++)`",
        "`for (int i = 0; i < n; i++)`",
        "`for (int i = 1; i < n; i++)`",
      ],
      answer: 2,
      explanation: "0에서 시작해 `n - 1`까지 `n`번 돈다. `i <= n`은 없는 칸 `a[n]`을 읽고, 1에서 시작하면 첫 칸을 빠뜨린다.",
    },
  ],
  references: [
    {
      title: "Beej's Guide to C Programming · Arrays (영문)",
      url: "https://beej.us/guide/bgc/html/split/arrays.html",
      note: "배열의 선언, 처음 값, 함수에 넘기기 (영문)",
    },
    {
      title: "AddressSanitizer · Clang documentation (영문)",
      url: "https://clang.llvm.org/docs/AddressSanitizer.html",
      note: "범위를 벗어난 접근을 찾아 주는 검사 (영문)",
    },
    {
      title: "씹어먹는 C 언어",
      url: "https://modoocode.com/231",
      note: "배열을 다루는 강의가 있는 한국어 강좌",
    },
  ],
});
