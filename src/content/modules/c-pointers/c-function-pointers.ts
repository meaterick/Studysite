import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-function-pointers";

export default defineLesson({
  id: "c-function-pointers",
  title: "함수 포인터와 콜백",
  tier: "supplement",
  requires: ["c-out-parameters"],
  goal: "함수를 변수와 매개변수에 담아 동작을 바꾸고, 표준 정렬 함수 qsort에 비교 함수를 넘긴다.",
  why: "정렬하는 방법은 같아도 무엇을 기준으로 삼을지는 그때그때 다르다. 바뀌는 부분만 함수로 넘기면 나머지 코드를 다시 쓰지 않아도 된다.",
  body: md`
### 함수에도 주소가 있다

함수 이름을 괄호 없이 쓰면 그 함수의 주소가 된다. 주소를 담는 변수는 **받는 값과 돌려주는 값의 자료형**을 적어 선언한다.

\`\`\`c-run
#include <stdio.h>

int add(int a, int b) { return a + b; }
int multiply(int a, int b) { return a * b; }

int main(void) {
    int (*operation)(int, int) = add;     // 괄호 없이 이름만 적는다
    printf("%d\n", operation(3, 4));      // add(3, 4)
    operation = multiply;
    printf("%d\n", operation(3, 4));      // multiply(3, 4)
    return 0;
}
\`\`\`

\`\`\`output
7
12
\`\`\`

\`(*operation)\`의 괄호는 꼭 필요하다. \`int *operation(int, int)\`는 \`int *\`를 돌려주는 **함수의 선언**이 된다.

### 동작을 넘겨받는 함수

함수에 넘겨 나중에 불리게 하는 함수를 **콜백**이라고 한다. 아래 \`count_if\`는 세는 방법만 알고, 무엇을 셀지는 넘겨받은 함수에 묻는다.

\`\`\`c-run
#include <stdbool.h>
#include <stdio.h>

bool is_even(int n) { return n % 2 == 0; }
bool is_big(int n) { return n >= 100; }

int count_if(const int values[], int n, bool (*matches)(int)) {
    int count = 0;
    for (int i = 0; i < n; i++) {
        if (matches(values[i])) {
            count++;
        }
    }
    return count;
}

int main(void) {
    int data[] = {12, 7, 100, 250, 31, 8};
    printf("짝수 %d개\n", count_if(data, 6, is_even));
    printf("100 이상 %d개\n", count_if(data, 6, is_big));
    return 0;
}
\`\`\`

\`\`\`output
짝수 4개
100 이상 2개
\`\`\`

### qsort에 비교 방법을 알려 준다

\`<stdlib.h>\`의 \`qsort(배열, 개수, 한 칸의 크기, 비교 함수)\`는 어떤 자료형의 배열이든 정렬한다. 자료형을 모르므로 두 칸의 주소를 \`const void *\`로 넘겨주고, 어느 쪽이 앞인지 묻는다.

| 비교 함수가 돌려줄 값 | 뜻 |
| --- | --- |
| 0보다 작다 | 왼쪽이 앞이다. |
| 0 | 순서를 정하지 않는다. |
| 0보다 크다 | 오른쪽이 앞이다. |

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

int by_value(const void *left, const void *right) {
    int a = *(const int *)left;           // 원래 자료형의 포인터로 바꾸어 읽는다
    int b = *(const int *)right;
    return (a > b) - (a < b);             // 크면 1, 같으면 0, 작으면 -1
}

int main(void) {
    int data[] = {42, -5, 17, 0, 8};
    qsort(data, 5, sizeof(data[0]), by_value);
    for (int i = 0; i < 5; i++) {
        printf("%d ", data[i]);
    }
    printf("\n");
    return 0;
}
\`\`\`

\`\`\`output
-5 0 8 17 42
\`\`\`

\`void *\`는 자료형을 정하지 않은 주소다. 바로 \`*left\`로 읽을 수 없으므로 실제 자료형의 포인터로 바꾼 뒤 읽는다. 여기서 자료형을 틀리게 적어도 컴파일러는 알려 주지 못한다.

:::warn 흔한 오해: return a - b;로 비교하면 된다
작은 수에서는 맞지만, 20억에서 −20억을 빼면 \`int\`의 범위를 넘는다. 넘친 결과는 정해져 있지 않아 순서가 뒤집힐 수 있다. 크고 작음을 비교해 1, 0, −1을 만든다.
:::

:::warn 흔한 오해: 함수를 넘길 때 괄호를 붙인다
\`count_if(data, 6, is_even())\`은 \`is_even\`을 **지금 불러** 그 결과를 넘기려는 식이다. 함수 자체를 넘길 때는 이름만 적는다.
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

int twice(int n) { return n * 2; }
int minus_one(int n) { return n - 1; }

int main(void) {
    int (*steps[])(int) = {twice, minus_one, twice};
    int value = 5;
    for (int i = 0; i < 3; i++) {
        value = steps[i](value);
    }
    printf("%d\n", value);
    return 0;
}
`,
      expected: "18",
      explanation: "함수 포인터를 배열에 담아 차례로 부른다. 5 → `twice` 10 → `minus_one` 9 → `twice` 18이 된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`int (*f)(int)`와 `int *f(int)`의 차이를 설명하고, `f`에 함수 `int square(int n)`을 넣어 부르는 두 줄을 쓰라.",
      answer: md`
\`int (*f)(int)\`는 \`int\`를 받아 \`int\`를 돌려주는 함수의 주소를 담는 **변수**다. \`int *f(int)\`는 \`int\`를 받아 \`int *\`를 돌려주는 **함수** \`f\`의 선언이다. 괄호가 \`*\`를 이름에 먼저 묶는다.

\`\`\`c
int (*f)(int) = square;
printf("%d\n", f(5));
\`\`\`
`,
      keyPoints: [
        "괄호가 있으면 함수의 주소를 담는 변수라고 썼다.",
        "괄호가 없으면 포인터를 돌려주는 함수의 선언이라고 썼다.",
        "이름만 적어 넣고 괄호를 붙여 부르는 코드를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`double`을 받아 `double`을 돌려주는 함수를 담는 변수의 선언은?",
      choices: ["`double *f(double);`", "`double f*(double);`", "`double (*f)(double);`", "`(*double) f(double);`"],
      answer: 2,
      explanation: "`(*f)`가 이름이 포인터임을 나타내고, 앞뒤의 `double`이 돌려주는 값과 받는 값이다. 괄호가 없으면 `double *`를 돌려주는 함수의 선언이 된다.",
    },
    {
      key: "c2",
      question: "`qsort`의 비교 함수가 음수를 돌려주면?",
      choices: ["왼쪽 원소가 앞에 놓인다.", "오른쪽 원소가 앞에 놓인다.", "두 원소를 같다고 본다.", "정렬을 멈춘다."],
      answer: 0,
      explanation: "음수는 왼쪽이 앞, 양수는 오른쪽이 앞이라는 뜻이다. 두 결과를 바꾸면 내림차순이 된다. 0일 때 두 원소의 순서는 정해져 있지 않다.",
    },
    {
      key: "c3",
      question: "비교 함수의 매개변수가 `const void *`인 까닭은?",
      choices: [
        "원소를 바꾸어도 된다는 표시다.",
        "원소가 없을 수 있기 때문이다.",
        "언제나 `char` 배열을 정렬하기 때문이다.",
        "`qsort`가 원소의 자료형을 모른 채 주소만 넘기기 때문이다.",
      ],
      answer: 3,
      explanation: "`qsort`는 한 칸의 바이트 수만 알고 자료형은 모른다. 자료형을 아는 비교 함수가 실제 포인터로 바꾸어 읽는다. `const`는 비교하면서 원소를 바꾸지 않는다는 뜻이다.",
    },
    {
      key: "c4",
      question: "`count_if(data, 6, is_even)`을 `count_if(data, 6, is_even())`으로 바꾸면?",
      choices: [
        "결과가 같다.",
        "컴파일되지 않는다.",
        "원소마다 두 번씩 센다.",
        "실행할 때 짝수만 넘어간다.",
      ],
      answer: 1,
      explanation: "괄호를 붙이면 함수를 부르는 식이 된다. `is_even`은 값을 하나 받아야 하므로 인자가 모자라 컴파일되지 않는다. 넘기려는 것은 부른 결과가 아니라 함수의 주소다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · qsort",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/qsort",
      note: "비교 함수의 규칙과 예제",
    },
    {
      title: "POSIX · qsort (영문)",
      url: "https://pubs.opengroup.org/onlinepubs/9799919799/functions/qsort.html",
      note: "표준이 정한 동작 (영문)",
    },
    {
      title: "Beej's Guide to C Programming · Pointers III (영문)",
      url: "https://beej.us/guide/bgc/html/split/pointers-iii-pointers-to-pointers-and-more.html",
      note: "함수 포인터와 이중 포인터 (영문)",
    },
  ],
});
