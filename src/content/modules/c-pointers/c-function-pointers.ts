import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-function-pointers";

export default defineLesson({
  id: "c-function-pointers",
  title: "함수 포인터와 콜백",
  tier: "supplement",
  requires: ["c-out-parameters"],
  goal: "함수의 주소를 변수와 매개변수에 저장해 호출할 함수를 바꾸고, 표준 라이브러리의 정렬 함수 qsort에 비교 함수를 전달한다.",
  why: "상품 목록은 가격이 낮은 순서로도, 이름 순서로도 정렬할 수 있다. 순서를 바꾸는 절차는 같고 두 상품을 비교하는 기준만 다르다. 기준에 해당하는 부분만 함수로 작성해 전달하면 나머지 코드를 다시 작성하지 않아도 된다.",
  body: md`
### 함수에도 주소가 있다

지금까지는 \`add(3, 4)\`처럼 호출할 함수의 이름을 코드에 직접 작성했다. 사용자의 선택에 따라 덧셈이나 곱셈을 실행하는 프로그램에서는 호출할 함수가 실행 도중에 정해진다. 이때 호출할 함수를 변수에 저장해 두면 같은 코드로 여러 함수를 호출할 수 있다.

프로그램을 실행하면 함수의 기계어도 메모리에 저장되므로 함수에도 주소가 있다. 함수의 주소를 저장하는 포인터를 **함수 포인터(function pointer)**라 한다. 함수 포인터 뒤에 괄호를 붙이고 인자를 작성하면 저장된 주소의 함수가 호출된다.

함수 포인터를 선언할 때는 저장할 함수의 **반환 형식과 매개변수의 자료형**을 작성한다. \`int (*operation)(int, int) = add;\`는 다음과 같이 나누어 읽는다.

| 부분 | 뜻 |
| --- | --- |
| \`(*operation)\` | \`operation\`은 포인터 변수다. |
| 앞의 \`int\` | 가리키는 함수의 반환 형식은 \`int\`다. |
| 뒤의 \`(int, int)\` | 가리키는 함수는 \`int\` 두 개를 전달받는다. |
| \`= add\` | 함수 \`add\`의 주소를 저장한다. 함수 이름 뒤에 괄호가 없으면 함수를 호출하지 않고 그 주소를 뜻한다. |

아래 코드는 \`operation\`에 두 수를 더하는 \`add\`와 곱하는 \`multiply\`를 차례로 저장한다. 그리고 같은 식 \`operation(3, 4)\`를 두 번 실행한다. 두 결과가 어떻게 다른지 확인한다.

\`\`\`c-run
#include <stdio.h>

int add(int a, int b) { return a + b; }
int multiply(int a, int b) { return a * b; }

int main(void) {
    int (*operation)(int, int) = add;     // 함수 이름 뒤에 괄호를 붙이지 않는다
    printf("%d\n", operation(3, 4));      // add(3, 4)를 호출한다
    operation = multiply;
    printf("%d\n", operation(3, 4));      // multiply(3, 4)를 호출한다
    return 0;
}
\`\`\`

\`\`\`output
7
12
\`\`\`

첫 번째 \`operation(3, 4)\`를 실행할 때는 \`operation\`에 \`add\`의 주소가 저장되어 있으므로 7이 출력된다. \`operation = multiply;\`는 저장된 주소를 \`multiply\`의 주소로 바꾼다. 그래서 같은 식을 다시 실행하면 \`multiply(3, 4)\`가 호출되어 12가 출력된다.

함수 포인터에는 반환 형식과 매개변수의 자료형이 선언과 같은 함수만 저장한다. 예를 들어 \`double\`을 전달받는 함수를 \`operation\`에 저장하려 하면 컴파일러가 자료형이 다르다고 알린다.

\`(*operation)\`의 괄호는 생략할 수 없다. 괄호가 없는 \`int *operation(int, int);\`는 변수가 아니라 \`int *\`를 반환하는 **함수의 선언**이다. 이름 뒤의 \`(int, int)\`가 앞의 \`*\`보다 먼저 적용되기 때문이다.

### 함수를 전달받는 함수

함수 포인터는 매개변수로도 쓸 수 있다. 다른 함수에 인자로 전달되어 그 함수 안에서 호출되는 함수를 **콜백 함수(callback function)**라 한다. 콜백 함수를 사용하면 반복하는 코드는 그대로 두고 조건이나 기준만 바꿀 수 있다.

아래 \`count_if\`는 배열에서 조건에 맞는 원소의 개수를 센다. 매개변수 \`bool (*matches)(int)\`에는 \`int\` 하나를 전달받아 \`bool\`을 반환하는 함수의 주소가 저장된다. \`count_if\`는 원소마다 \`matches\`를 호출하고, \`true\`를 반환받으면 개수를 1 늘린다.

조건을 확인하는 함수는 두 개다. \`is_even\`은 짝수인지, \`is_big\`은 100 이상인지 확인한다. \`return n % 2 == 0;\`은 비교한 결과를 그대로 반환하므로, 나머지가 0이면 \`true\`, 아니면 \`false\`를 반환한다. 같은 \`count_if\`에 두 함수를 각각 전달했을 때 결과가 어떻게 다른지 확인한다.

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

첫 번째 호출에서는 \`matches\`에 \`is_even\`의 주소가 저장된다. 원소를 하나 읽을 때마다 \`matches\`의 반환값과 \`count\`는 다음과 같이 바뀐다.

| \`values[i]\` | 12 | 7 | 100 | 250 | 31 | 8 |
| --- | --- | --- | --- | --- | --- | --- |
| \`matches(values[i])\` | \`true\` | \`false\` | \`true\` | \`true\` | \`false\` | \`true\` |
| \`count\` | 1 | 1 | 2 | 3 | 3 | 4 |

두 번째 호출에서는 \`matches\`에 \`is_big\`의 주소가 저장되므로 100과 250만 센다. 조건이 달라져도 \`count_if\`의 코드는 고치지 않는다.

### typedef로 자료형에 이름을 붙인다

함수 포인터의 자료형은 길어서 여러 번 작성하면 읽기 어렵다. **typedef**(type definition)는 이미 있는 자료형에 새 이름을 붙이는 선언이다. 예를 들어 \`typedef int Price;\`를 선언하면 \`Price\`를 \`int\` 대신 쓸 수 있다. \`Price total;\`은 \`int total;\`과 같은 뜻이다.

함수 포인터에서는 변수 이름을 작성하던 위치에 새 자료형의 이름을 작성한다. 아래 코드는 \`int\`를 전달받아 \`bool\`을 반환하는 함수 포인터의 자료형에 \`Condition\`이라는 이름을 붙인다. 그리고 \`count_if\`의 매개변수를 이 이름으로 선언한다.

\`\`\`c
typedef bool (*Condition)(int);

int count_if(const int values[], int n, Condition matches);
\`\`\`

\`Condition matches\`는 앞의 코드에 있는 \`bool (*matches)(int)\`와 뜻이 같다. \`typedef\`는 자료형을 부르는 이름만 추가하며, 저장하는 값이나 크기는 바꾸지 않는다.

### qsort에 비교 함수를 전달한다

원소를 크기순처럼 정해진 순서로 다시 배치하는 작업을 **정렬(sorting)**이라 한다. 작은 값부터 놓은 순서를 오름차순, 큰 값부터 놓은 순서를 내림차순이라 한다. 표준 라이브러리 \`<stdlib.h>\`의 \`qsort\`는 배열을 정렬하는 함수이며, 다음 네 가지를 차례로 전달받는다.

| 순서 | 전달하는 값 | 아래 코드의 인자 |
| --- | --- | --- |
| 1 | 정렬할 배열 | \`data\` |
| 2 | 원소의 개수 | \`5\` |
| 3 | 원소 하나의 크기(바이트) | \`sizeof(data[0])\` |
| 4 | 두 원소의 순서를 정하는 함수 | \`by_value\` |

\`qsort\`는 원소의 크기만 전달받으므로 원소가 정수인지 다른 자료형인지 알 수 없다. 그래서 두 원소의 순서를 직접 정하지 못하고, 네 번째 인자로 전달받은 함수에 두 원소의 주소를 전달한다. 이 콜백 함수를 **비교 함수(comparison function)**라 한다. 비교 함수는 두 원소의 순서를 다음과 같은 정수로 반환한다.

| 비교 함수의 반환값 | 정렬한 배열에서의 순서 |
| --- | --- |
| 0보다 작은 수 | 첫 번째 인자가 가리키는 원소가 앞에 놓인다. |
| 0 | 두 원소의 순서가 같다. 어느 원소가 앞에 놓일지는 정해져 있지 않다. |
| 0보다 큰 수 | 두 번째 인자가 가리키는 원소가 앞에 놓인다. |

아래 코드에서 비교 함수의 두 매개변수 \`left\`와 \`right\`는 자료형이 모두 \`const void *\`다. \`void *\`는 가리키는 값의 자료형을 정하지 않은 포인터이므로 어떤 자료형의 주소든 저장할 수 있다. 그 대신 몇 바이트를 어떤 자료형으로 읽어야 하는지 알 수 없어 \`*left\`로 값을 읽을 수 없다. \`const\`는 비교하면서 원소를 바꾸지 않는다는 뜻이다.

아래 \`by_value\`는 \`int\` 배열을 오름차순으로 정렬하는 비교 함수다. 함수 안에 있는 두 식은 다음과 같이 읽는다.

- \`*(const int *)left\`: \`left\`를 \`const int *\`로 형 변환한 뒤, 맨 앞의 \`*\`로 그 주소에 있는 \`int\`를 읽는다.
- \`(a > b) - (a < b)\`: 비교식의 값은 참이면 1, 거짓이면 0이다. \`a\`가 더 크면 1 − 0 = 1, 같으면 0 − 0 = 0, \`a\`가 더 작으면 0 − 1 = −1이 된다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

int by_value(const void *left, const void *right) {
    int a = *(const int *)left;           // 실제 자료형의 포인터로 변환해 읽는다
    int b = *(const int *)right;
    return (a > b) - (a < b);             // a가 크면 1, 같으면 0, 작으면 -1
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

예를 들어 \`left\`가 42를, \`right\`가 −5를 가리키면 \`by_value\`는 1을 반환한다. 0보다 크므로 두 번째 인자가 가리키는 −5가 42보다 앞에 놓인다. \`qsort\`는 이런 비교를 여러 번 실행해 모든 원소의 순서를 정한다. 어떤 두 원소를 몇 번 비교할지는 \`qsort\`가 정한다.

반환값의 부호를 반대로 바꾸면 내림차순이 된다. \`by_value\`의 마지막 줄을 \`return (a < b) - (a > b);\`로 바꾸면 큰 값부터 놓인다.

배열의 자료형과 다른 자료형으로 형 변환해도 컴파일러는 오류를 표시하지 않는다. 예를 들어 \`int\` 배열을 정렬하면서 \`*(const char *)left\`로 읽으면 원소의 일부 바이트만 비교하므로 순서가 틀릴 수 있다. 비교 함수의 자료형이 배열의 자료형과 같은지 직접 확인해야 한다.

:::warn 흔한 오해: return a - b;로 비교하면 된다
작은 수에서는 결과가 맞지만 큰 수에서는 오버플로가 일어날 수 있다. 20억에서 −20억을 빼면 40억이며, 이 값은 \`int\`로 나타낼 수 있는 가장 큰 값인 약 21억을 넘는다. 이때의 결과는 정해져 있지 않으므로 순서가 틀릴 수 있다. 뺄셈 대신 크기를 비교해 1, 0, −1을 반환한다.
:::

:::warn 흔한 오해: 함수를 전달할 때 괄호를 붙인다
\`count_if(data, 6, is_even())\`의 \`is_even()\`은 함수의 주소가 아니라 \`is_even\`을 **호출하는 식**이다. 이 식에는 \`int\` 인자가 빠졌으므로 컴파일 오류가 난다. 함수를 전달할 때는 \`is_even\`처럼 이름만 작성한다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "`int (*steps[])(int)`는 함수 포인터를 원소로 저장하는 배열이고, `steps[i](value)`는 `i`번 원소에 저장된 함수를 호출합니다. 프로그램이 출력하는 한 줄을 입력하십시오.",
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
      explanation: "배열 `steps`에는 `twice`, `minus_one`, `twice`의 주소가 차례로 저장되어 있다. 반복할 때마다 함수의 반환값을 `value`에 다시 저장한다. `twice(5)`는 10, `minus_one(10)`은 9, `twice(9)`는 18을 반환하므로 18이 출력된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`int (*f)(int)`와 `int *f(int)`의 차이를 설명하라. 그리고 함수 `int square(int n)`이 정의되어 있을 때, 함수 포인터 `f`에 `square`를 저장하고 `f`로 호출한 결과를 출력하는 코드 두 줄을 쓰라.",
      answer: md`
\`int (*f)(int)\`는 \`int\`를 전달받아 \`int\`를 반환하는 함수의 주소를 저장하는 **변수**의 선언이다. 괄호가 있어 \`*\`가 이름 \`f\`에 먼저 적용되므로 \`f\`는 포인터다.

\`int *f(int)\`는 \`int\`를 전달받아 \`int *\`를 반환하는 **함수** \`f\`의 선언이다. 괄호가 없으면 이름 뒤의 \`(int)\`가 먼저 적용되므로 \`f\`는 함수다.

\`\`\`c
int (*f)(int) = square;
printf("%d\n", f(5));
\`\`\`
`,
      keyPoints: [
        "괄호가 있으면 함수의 주소를 저장하는 변수의 선언이라고 썼다.",
        "괄호가 없으면 포인터를 반환하는 함수의 선언이라고 썼다.",
        "함수 이름만 작성해 저장하고, 함수 포인터 뒤에 괄호와 인자를 붙여 호출하는 코드를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`double` 하나를 전달받아 `double`을 반환하는 함수가 있다. 이 함수의 주소를 저장할 변수 `f`의 선언은?",
      choices: ["`double *f(double);`", "`double f*(double);`", "`double (*f)(double);`", "`(*double) f(double);`"],
      answer: 2,
      explanation: "`(*f)`는 `f`가 포인터임을, 앞의 `double`은 함수의 반환 형식을, 뒤의 `(double)`은 매개변수의 자료형을 나타낸다. 괄호가 없는 `double *f(double);`은 `double *`를 반환하는 함수의 선언이다. 나머지 두 선언은 `*`의 위치가 문법에 맞지 않아 컴파일 오류가 난다.",
    },
    {
      key: "c2",
      question: "`qsort`는 두 원소의 주소를 비교 함수에 전달한다. 비교 함수가 음수를 반환하면 두 원소는 어떻게 처리되는가?",
      choices: ["첫 번째 인자가 가리키는 원소가 앞에 놓인다.", "두 번째 인자가 가리키는 원소가 앞에 놓인다.", "두 원소의 순서가 같다고 처리된다.", "정렬이 중단된다."],
      answer: 0,
      explanation: "음수는 첫 번째 인자가 가리키는 원소가 앞에 놓인다는 뜻이다. 두 번째 인자가 가리키는 원소를 앞에 놓으려면 양수를 반환한다. 두 원소의 순서가 같을 때는 0을 반환하며, 이때 어느 원소가 앞에 놓일지는 정해져 있지 않다. 정렬을 중단하는 반환값은 없다.",
    },
    {
      key: "c3",
      question: "`qsort`에 전달하는 비교 함수의 매개변수가 `const void *`인 이유는?",
      choices: [
        "비교 함수가 원소의 값을 바꿀 수 있어야 하기 때문이다.",
        "배열에 원소가 없을 수 있기 때문이다.",
        "`qsort`는 `char` 배열만 정렬하기 때문이다.",
        "`qsort`는 원소의 자료형을 모른 채 주소만 전달하기 때문이다.",
      ],
      answer: 3,
      explanation: "`qsort`는 원소 하나의 바이트 수만 전달받고 자료형은 모른다. 그래서 자료형을 정하지 않은 주소 `const void *`를 전달하고, 비교 함수가 실제 자료형의 포인터로 변환해 읽는다. `const`는 원소를 바꾸지 않는다는 뜻이다. `void`는 원소가 없다는 뜻이 아니며, `qsort`는 `char`가 아닌 배열도 정렬한다.",
    },
    {
      key: "c4",
      question: "`count_if`의 세 번째 매개변수는 함수 포인터이고, `is_even`은 `int` 하나를 전달받는 함수다. `count_if(data, 6, is_even)`을 `count_if(data, 6, is_even())`으로 바꾸면 어떻게 되는가?",
      choices: [
        "결과가 같다.",
        "컴파일되지 않는다.",
        "원소마다 두 번씩 센다.",
        "실행할 때 짝수만 전달된다.",
      ],
      answer: 1,
      explanation: "함수 이름 뒤에 괄호를 붙이면 함수를 호출하는 식이 된다. `is_even`에는 `int` 인자가 필요한데 전달하지 않았으므로 컴파일 오류가 난다. 컴파일되지 않으면 실행 파일이 만들어지지 않으므로, 개수를 세거나 짝수를 전달하는 일도 일어나지 않는다. 함수의 주소를 전달하려면 `is_even`만 작성한다.",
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
