import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "조건에 맞는 것만 남기기",
    prompt: md`
배열에서 조건에 맞는 원소만 앞으로 모으는 \`keep_if\`를 완성합니다. 조건은 함수로 넘겨받습니다.

- 남긴 원소의 순서는 원래와 같습니다.
- 남긴 개수를 돌려줍니다. 뒤에 남은 칸은 신경 쓰지 않습니다.
- 조건 함수는 원소마다 정확히 **한 번씩** 부릅니다.

그리고 1의 자리가 0인 수를 고르는 조건 함수 \`is_round\`를 완성합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool is_round(int n) {
    // TODO: 1의 자리가 0이면 true입니다.
    return false;
}

int keep_if(int values[], int n, bool (*keep)(int)) {
    // TODO: keep이 true를 돌려준 원소만 앞으로 모읍니다.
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

TEST("keep_if: 조건에 맞는 것만 순서대로 모은다") {
    int a[] = {1500, 1999, 300, 2450, 89};
    int n = keep_if(a, 5, is_round);
    CHECK_EQ(n, 3, "남긴 개수");
    CHECK_EQ(a[0], 1500, "0번 칸");
    CHECK_EQ(a[1], 300, "1번 칸");
    CHECK_EQ(a[2], 2450, "2번 칸");
}

TEST("keep_if: 다른 조건을 넘겨도 되고 한 번씩만 부른다") {
    int a[] = {3, -1, 4, -1, 5};
    calls = 0;
    CHECK_EQ(keep_if(a, 5, counted_positive), 3, "양수의 개수");
    CHECK_EQ(a[2], 5, "마지막으로 남은 값");
    CHECK_EQ(calls, 5, "조건 함수를 부른 횟수");
}

TEST("keep_if: 모두 빼거나 원소가 없을 때") {
    int a[] = {1, 2};
    CHECK_EQ(keep_if(a, 2, none), 0, "모두 뺄 때");
    CHECK_EQ(keep_if(a, 0, is_round), 0, "원소가 없을 때");
}
`,
    hints: [
      "읽는 자리와 쓰는 자리를 따로 셉니다. 조건에 맞을 때만 쓰는 자리가 늘어납니다.",
      "넘겨받은 조건은 `keep(values[i])`로 부릅니다. `is_round`를 직접 부르면 다른 조건을 넘겼을 때 틀립니다.",
      "`int kept = 0; for (int i = 0; i < n; i++) { if (keep(values[i])) { values[kept] = values[i]; kept++; } } return kept;`입니다.",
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
\`qsort\`에 넘길 비교 함수 \`even_first\`를 완성합니다.

1. 짝수가 홀수보다 앞에 옵니다.
2. 짝수끼리, 홀수끼리는 작은 수가 앞에 옵니다.

음수와 아주 큰 수에서도 맞아야 합니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

int even_first(const void *left, const void *right) {
    int a = *(const int *)left;
    int b = *(const int *)right;
    // TODO: 짝수인지를 먼저 비교하고, 같으면 크기를 비교합니다.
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
    CHECK_EQ(compare(10, 3), -1, "10과 3을 비교한 부호");
    CHECK_EQ(compare(3, 10), 1, "3과 10을 비교한 부호");
}

TEST("같은 종류끼리는 작은 수가 앞이다") {
    CHECK_EQ(compare(2, 8), -1, "2와 8을 비교한 부호");
    CHECK_EQ(compare(9, 5), 1, "9와 5를 비교한 부호");
    CHECK_EQ(compare(6, 6), 0, "같은 수를 비교한 값");
}

TEST("음수인 홀수도 홀수다") {
    CHECK_EQ(compare(-3, 4), 1, "-3과 4를 비교한 부호");
    CHECK_EQ(compare(-3, 1), -1, "-3과 1을 비교한 부호");
}

TEST("아주 큰 수에서도 넘치지 않는다") {
    CHECK_EQ(compare(-2000000000, 2000000000), -1, "-20억과 20억을 비교한 부호");
}

TEST("qsort로 정렬한 결과") {
    int a[] = {7, 4, 1, 10, 3, 2, -5, -2};
    int sorted[] = {-2, 2, 4, 10, -5, 1, 3, 7};
    qsort(a, 8, sizeof(a[0]), even_first);
    for (int i = 0; i < 8; i++) {
        CHECK_EQ(a[i], sorted[i], "%d번 칸", i);
    }
}
`,
    hints: [
      "`bool` 대신 `int`로 짝수인지 구해 둡니다. 두 값이 다르면 그것만으로 순서가 정해지고, 같을 때만 크기를 비교합니다.",
      "음수인 홀수를 2로 나눈 나머지는 −1이므로 `a % 2 == 1`은 틀립니다. `a % 2 == 0`인지로 확인합니다. 크기를 `a - b`로 비교하면 큰 수에서 넘칩니다.",
      "`int a_odd = a % 2 != 0, b_odd = b % 2 != 0; if (a_odd != b_odd) return a_odd - b_odd; return (a > b) - (a < b);`입니다.",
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
        return a_odd - b_odd;    // 홀수가 뒤로 간다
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
