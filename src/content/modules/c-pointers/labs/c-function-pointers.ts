import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "조건에 맞는 원소만 남기기",
    prompt: md`
배열에서 조건에 맞는 원소만 앞쪽에 모으는 프로그램입니다. 조건을 확인하는 함수 \`is_round\`와, 그 함수를 전달받아 원소를 모으는 함수 \`keep_if\`를 완성합니다.

**\`is_round(n)\`**: 정수 \`n\`의 1의 자리가 0이면 \`true\`, 아니면 \`false\`를 반환합니다.

**\`keep_if(values, n, keep)\`**

- 전달받는 값: 정수 배열 \`values\`, 원소 수 \`n\`, 원소를 남길지 확인하는 조건 함수 \`keep\`
- 반환하는 값: 남긴 원소의 개수

**\`keep_if\`의 규칙**

1. 조건 함수 \`keep\`을 원소마다 정확히 **한 번씩** 호출합니다.
2. \`keep\`이 \`true\`를 반환한 원소만 배열의 0번 위치부터 차례로 저장합니다. 남긴 원소의 순서는 원래와 같습니다.
3. 남긴 원소 뒤에 있는 값은 어떤 값이어도 됩니다.

**예**: 배열 \`{1500, 1999, 300, 2450, 89}\`에 \`is_round\`를 전달하면 앞의 세 원소가 \`1500\`, \`300\`, \`2450\`이 되고 3을 반환합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool is_round(int n) {
    // TODO: 1의 자리가 0이면 true, 아니면 false를 반환합니다.
    return false;
}

int keep_if(int values[], int n, bool (*keep)(int)) {
    // TODO: keep이 true를 반환한 원소만 앞쪽에 모으고,
    // 그 개수를 반환합니다.
    return n;
}

int main(void) {
    int prices[] = {1500, 1999, 300, 2450, 89};
    int n = keep_if(prices, 5, is_round);
    for (int i = 0; i < n; i++) {
        printf("%d ", prices[i]);    // 1500 300 2450
    }
    printf("\n");
    return 0;
}
`,
    tests: c`
static int calls;
static bool counted_positive(int n) {
    calls++;
    return n > 0;
}
static bool none(int n) {
    (void)n;
    return false;
}

TEST("is_round: 1의 자리가 0인지 확인한다") {
    CHECK_EQ(is_round(1500), true, "is_round(1500)");
    CHECK_EQ(is_round(1999), false, "is_round(1999)");
    CHECK_EQ(is_round(0), true, "is_round(0)");
    CHECK_EQ(is_round(-30), true, "is_round(-30)");
}

TEST("keep_if: 조건에 맞는 원소만 순서대로 모은다") {
    int a[] = {1500, 1999, 300, 2450, 89};
    int n = keep_if(a, 5, is_round);
    CHECK_EQ(n, 3, "남긴 개수");
    CHECK_EQ(a[0], 1500, "0번 원소");
    CHECK_EQ(a[1], 300, "1번 원소");
    CHECK_EQ(a[2], 2450, "2번 원소");
}

TEST("keep_if: 전달받은 조건 함수를 원소마다 한 번씩 호출한다") {
    int a[] = {3, -1, 4, -1, 5};
    calls = 0;
    CHECK_EQ(keep_if(a, 5, counted_positive), 3, "양수의 개수");
    CHECK_EQ(a[2], 5, "마지막으로 남은 값");
    CHECK_EQ(calls, 5, "조건 함수를 호출한 횟수");
}

TEST("keep_if: 조건에 맞는 원소가 없거나 배열에 원소가 없을 때") {
    int a[] = {1, 2};
    CHECK_EQ(keep_if(a, 2, none), 0, "조건에 맞는 원소가 없을 때");
    CHECK_EQ(keep_if(a, 0, is_round), 0, "배열에 원소가 없을 때");
}
`,
    hints: [
      "읽을 위치와 저장할 위치를 두 변수로 나누어 셉니다. `i`는 읽을 원소의 번호이고, `kept`는 다음에 저장할 위치이면서 지금까지 남긴 개수입니다. `i`는 반복할 때마다 1 늘리고, `kept`는 조건에 맞는 원소를 저장했을 때만 1 늘립니다. 1의 자리는 10으로 나눈 나머지로 구합니다.",
      "조건은 전달받은 함수 포인터를 사용해 `keep(values[i])`로 확인합니다. `is_round(values[i])`를 직접 호출하면 다른 조건 함수를 전달했을 때 결과가 틀립니다. `values[i]`를 저장할 위치는 `values[i]`가 아니라 `values[kept]`입니다.",
      "`is_round`는 `return n % 10 == 0;`입니다. `keep_if`는 `int kept = 0;`으로 시작합니다. 반복 안에서는 `if (keep(values[i])) { values[kept] = values[i]; kept++; }`를 실행합니다. 반복이 끝나면 `return kept;`로 남긴 개수를 반환합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

bool is_round(int n) {
    return n % 10 == 0;
}

int keep_if(int values[], int n, bool (*keep)(int)) {
    int kept = 0;
    for (int i = 0; i < n; i++) {
        if (keep(values[i])) {
            values[kept] = values[i];
            kept++;
        }
    }
    return kept;
}

int main(void) {
    int prices[] = {1500, 1999, 300, 2450, 89};
    int n = keep_if(prices, 5, is_round);
    for (int i = 0; i < n; i++) {
        printf("%d ", prices[i]);    // 1500 300 2450
    }
    printf("\n");
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "두 기준으로 정렬하기",
    prompt: md`
\`qsort\`에 전달할 비교 함수 \`even_first\`를 완성합니다. 이 함수로 정수 배열을 정렬하면 짝수가 앞에, 홀수가 뒤에 놓입니다.

**전달받는 값**: 비교할 두 정수의 주소 \`left\`와 \`right\`. 시작 코드가 두 정수를 읽어 \`a\`와 \`b\`에 저장합니다.

**반환하는 값**: \`a\`가 앞에 놓여야 하면 음수, \`b\`가 앞에 놓여야 하면 양수, 두 수가 같으면 0

**규칙**

1. 한쪽만 짝수이면 짝수가 앞에 놓입니다.
2. 둘 다 짝수이거나 둘 다 홀수이면 작은 수가 앞에 놓입니다.
3. 음수와 20억처럼 큰 수도 올바르게 비교해야 합니다.

**예**: \`{7, 4, 1, 10, 3, 2}\`를 정렬하면 \`2 4 10 1 3 7\`이 됩니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

int even_first(const void *left, const void *right) {
    int a = *(const int *)left;
    int b = *(const int *)right;
    // TODO: 한쪽만 짝수이면 짝수를 앞에 놓고, 그 밖에는 크기를 비교합니다.
    return 0;
}

int main(void) {
    int data[] = {7, 4, 1, 10, 3, 2};
    qsort(data, 6, sizeof(data[0]), even_first);
    for (int i = 0; i < 6; i++) {
        printf("%d ", data[i]);    // 2 4 10 1 3 7
    }
    printf("\n");
    return 0;
}
`,
    tests: c`
static int compare(int a, int b) {
    int result = even_first(&a, &b);
    return (result > 0) - (result < 0);
}

TEST("짝수가 홀수보다 앞이다") {
    CHECK_EQ(compare(10, 3), -1, "10과 3을 비교한 반환값의 부호");
    CHECK_EQ(compare(3, 10), 1, "3과 10을 비교한 반환값의 부호");
}

TEST("짝수끼리, 홀수끼리는 작은 수가 앞이다") {
    CHECK_EQ(compare(2, 8), -1, "2와 8을 비교한 반환값의 부호");
    CHECK_EQ(compare(9, 5), 1, "9와 5를 비교한 반환값의 부호");
    CHECK_EQ(compare(6, 6), 0, "같은 수를 비교한 반환값");
}

TEST("음수인 홀수도 홀수로 처리한다") {
    CHECK_EQ(compare(-3, 4), 1, "-3과 4를 비교한 반환값의 부호");
    CHECK_EQ(compare(-3, 1), -1, "-3과 1을 비교한 반환값의 부호");
}

TEST("큰 수를 비교해도 오버플로가 일어나지 않는다") {
    CHECK_EQ(compare(-2000000000, 2000000000), -1, "-20억과 20억을 비교한 반환값의 부호");
}

TEST("qsort로 정렬한 결과") {
    int a[] = {7, 4, 1, 10, 3, 2, -5, -2};
    int sorted[] = {-2, 2, 4, 10, -5, 1, 3, 7};
    qsort(a, 8, sizeof(a[0]), even_first);
    for (int i = 0; i < 8; i++) {
        CHECK_EQ(a[i], sorted[i], "%d번 원소", i);
    }
}
`,
    hints: [
      "먼저 `int` 변수 두 개를 선언해, `a`와 `b`가 각각 홀수이면 1을, 짝수이면 0을 저장합니다. 두 변수의 값이 다르면 한쪽만 짝수이므로, 짝수가 앞에 놓이도록 바로 반환합니다. 두 변수의 값이 같을 때만 `a`와 `b`의 크기를 비교합니다.",
      "음수인 홀수를 2로 나눈 나머지는 −1입니다. `a % 2 == 1`로 확인하면 −3을 짝수로 잘못 판정하므로 `a % 2 != 0`으로 확인합니다. 크기를 `a - b`로 비교하면 큰 수에서 오버플로가 일어날 수 있습니다. 본문의 `(a > b) - (a < b)`를 사용합니다.",
      "홀수인지는 `int a_odd = a % 2 != 0;`과 `int b_odd = b % 2 != 0;`으로 구합니다. 홀수이면 1, 짝수이면 0이 저장됩니다. 이어서 `if (a_odd != b_odd) { return a_odd - b_odd; }`를 작성합니다. 마지막 줄은 `return (a > b) - (a < b);`입니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>

int even_first(const void *left, const void *right) {
    int a = *(const int *)left;
    int b = *(const int *)right;
    int a_odd = a % 2 != 0;
    int b_odd = b % 2 != 0;
    if (a_odd != b_odd) {
        return a_odd - b_odd;    // 홀수를 뒤에 놓는다
    }
    return (a > b) - (a < b);
}

int main(void) {
    int data[] = {7, 4, 1, 10, 3, 2};
    qsort(data, 6, sizeof(data[0]), even_first);
    for (int i = 0; i < 6; i++) {
        printf("%d ", data[i]);    // 2 4 10 1 3 7
    }
    printf("\n");
    return 0;
}
`,
  },
]);
