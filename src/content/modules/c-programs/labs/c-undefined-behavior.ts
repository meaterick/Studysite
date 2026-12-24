import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "넘치지 않는 계산기",
    prompt: md`
결과가 \`int\`에 들어갈 때만 계산하는 세 함수를 완성합니다. 들어가면 \`*out\`에 쓰고 \`true\`를 돌려줍니다. 들어가지 않으면 \`*out\`을 바꾸지 않고 \`false\`를 돌려줍니다.

- \`safe_add(a, b, out)\`: \`a + b\`. 두 수 모두 음수일 수 있습니다.
- \`safe_negate(a, out)\`: \`-a\`. \`int\`에는 양수보다 음수가 하나 더 많습니다.
- \`safe_divide(a, b, out)\`: \`a / b\`. 안 되는 경우가 두 가지입니다.

\`long long\` 같은 더 큰 자료형을 쓰지 않고, 계산하기 전에 비교로 확인합니다.
`,
    starter: c`
#include <limits.h>
#include <stdbool.h>
#include <stdio.h>

bool safe_add(int a, int b, int *out) {
    // TODO: 더하기 전에 확인합니다. b가 양수일 때와 음수일 때를 나눕니다.
    return false;
}

bool safe_negate(int a, int *out) {
    // TODO
    return false;
}

bool safe_divide(int a, int b, int *out) {
    // TODO
    return false;
}

int main(void) {
    int result = 0;
    bool ok = safe_add(-5, 3, &result);
    printf("%d %d\n", ok, result);                     // 1 -2
    ok = safe_add(2000000000, 2000000000, &result);
    printf("%d %d\n", ok, result);                     // 0 -2
    ok = safe_divide(7, 0, &result);
    printf("%d %d\n", ok, result);                     // 0 -2
    return 0;
}
`,
    tests: c`
static void check_add(int a, int b, bool fits) {
    int out = 77;
    CHECK_EQ(safe_add(a, b, &out), fits, "safe_add(%d, %d)이 돌려준 값", a, b);
    CHECK_EQ(out, fits ? a + b : 77, "safe_add(%d, %d) 뒤의 *out", a, b);
}

TEST("safe_add: 들어가는 합을 계산한다") {
    check_add(2, 3, true);
    check_add(-5, 3, true);
    check_add(-5, -6, true);
    check_add(INT_MAX, 0, true);
    check_add(INT_MIN, 0, true);
    check_add(INT_MIN, INT_MAX, true);
}

TEST("safe_add: 위로 넘치면 false") {
    check_add(INT_MAX - 1, 1, true);
    check_add(INT_MAX, 1, false);
    check_add(1, INT_MAX, false);
    check_add(2000000000, 2000000000, false);
}

TEST("safe_add: 아래로 넘치면 false") {
    check_add(INT_MIN + 1, -1, true);
    check_add(INT_MIN, -1, false);
    check_add(-1, INT_MIN, false);
    check_add(-2000000000, -2000000000, false);
}

TEST("safe_negate: 가장 작은 int만 false") {
    int out = 77;
    CHECK_EQ(safe_negate(5, &out), true, "safe_negate(5)");
    CHECK_EQ(out, -5, "safe_negate(5) 뒤의 *out");
    CHECK_EQ(safe_negate(-INT_MAX, &out), true, "safe_negate(-INT_MAX)");
    CHECK_EQ(out, INT_MAX, "safe_negate(-INT_MAX) 뒤의 *out");
    out = 77;
    CHECK_EQ(safe_negate(INT_MIN, &out), false, "safe_negate(INT_MIN)");
    CHECK_EQ(out, 77, "실패한 뒤의 *out");
}

TEST("safe_divide: 두 가지 경우에 false") {
    int out = 77;
    CHECK_EQ(safe_divide(7, 0, &out), false, "7을 0으로 나눌 때");
    CHECK_EQ(safe_divide(INT_MIN, -1, &out), false, "INT_MIN을 -1로 나눌 때");
    CHECK_EQ(out, 77, "실패한 뒤의 *out");
    CHECK_EQ(safe_divide(-7, 2, &out), true, "-7을 2로 나눌 때");
    CHECK_EQ(out, -3, "-7 / 2");
    CHECK_EQ(safe_divide(INT_MIN, 1, &out), true, "INT_MIN을 1로 나눌 때");
    CHECK_EQ(out, INT_MIN, "INT_MIN / 1");
    CHECK_EQ(safe_divide(9, -1, &out), true, "9를 -1로 나눌 때");
    CHECK_EQ(out, -9, "9 / -1");
}
`,
    hints: [
      "넘치는 조건을 뺄셈으로 옮겨 적습니다. `b`가 양수면 `a + b > INT_MAX`는 `a > INT_MAX - b`와 같고, `b`가 음수면 아래로 넘치는 쪽을 봅니다.",
      "`int`의 범위는 -2147483648에서 2147483647입니다. `INT_MIN`의 부호를 바꾼 값은 들어가지 않습니다. 이 사실이 `safe_negate`와 `safe_divide`에 모두 쓰입니다.",
      "`if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b)) return false;`이고, 나눗셈은 `if (b == 0 || (a == INT_MIN && b == -1)) return false;`입니다.",
    ],
    solution: c`
#include <limits.h>
#include <stdbool.h>
#include <stdio.h>

bool safe_add(int a, int b, int *out) {
    if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b)) {
        return false;
    }
    *out = a + b;
    return true;
}

bool safe_negate(int a, int *out) {
    if (a == INT_MIN) {
        return false;
    }
    *out = -a;
    return true;
}

bool safe_divide(int a, int b, int *out) {
    if (b == 0 || (a == INT_MIN && b == -1)) {
        return false;
    }
    *out = a / b;
    return true;
}

int main(void) {
    int result = 0;
    bool ok = safe_add(-5, 3, &result);
    printf("%d %d\n", ok, result);                     // 1 -2
    ok = safe_add(2000000000, 2000000000, &result);
    printf("%d %d\n", ok, result);                     // 0 -2
    ok = safe_divide(7, 0, &result);
    printf("%d %d\n", ok, result);                     // 0 -2
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "정의되지 않은 동작 네 가지 고치기",
    faulty: true,
    prompt: md`
네 함수가 어떤 입력에서는 맞는 답을 내지만, 저마다 정의되지 않은 동작이 하나씩 있습니다. 실행하면 처음 만난 곳에서 멈춥니다. 고칠 때마다 다시 실행해 다음 것을 찾습니다.

- \`middle(low, high)\`: 두 수의 가운데. \`0 ≤ low ≤ high\`이고 소수점 아래는 버립니다.
- \`bit(n)\`: n번째 비트만 1인 값. \`n\`이 0에서 31 사이가 아니면 0입니다.
- \`count_even(a, n)\`: 짝수의 개수
- \`first_digit(s)\`: 글에서 처음 나오는 숫자 글자. 없으면 \`'?'\`입니다.
`,
    starter: c`
#include <stdio.h>

// TODO: 실행해 멈춘 곳을 읽고, 네 함수를 하나씩 고칩니다.
int middle(int low, int high) {
    return (low + high) / 2;
}

unsigned bit(int n) {
    return 1 << n;
}

int count_even(const int *a, int n) {
    int count;
    for (int i = 0; i < n; i++) {
        if (a[i] % 2 == 0) {
            count++;
        }
    }
    return count;
}

char first_digit(const char *s) {
    for (int i = 0; s[i] != '\0'; i++) {
        if (s[i] >= '0' && s[i] <= '9') {
            return s[i];
        }
    }
}

int main(void) {
    int a[] = {4, 7, 10};
    printf("%d\n", middle(2, 9));                        // 5
    printf("%d\n", middle(2000000000, 2100000000));      // 2050000000
    printf("%u %u\n", bit(3), bit(40));                  // 8 0
    printf("%d\n", count_even(a, 3));                    // 2
    printf("%c%c\n", first_digit("room 42"), first_digit("none"));    // 4?
    return 0;
}
`,
    tests: c`
#include <limits.h>

TEST("middle: 큰 수에서도 넘치지 않는다") {
    CHECK_EQ(middle(2, 9), 5, "middle(2, 9)");
    CHECK_EQ(middle(4, 4), 4, "middle(4, 4)");
    CHECK_EQ(middle(1, 3), 2, "middle(1, 3)");
    CHECK_EQ(middle(3, 4), 3, "middle(3, 4)");
    CHECK_EQ(middle(2000000000, 2100000000), 2050000000, "middle(2000000000, 2100000000)");
    CHECK_EQ(middle(INT_MAX, INT_MAX), INT_MAX, "middle(INT_MAX, INT_MAX)");
}

TEST("bit: 0번부터 31번까지 만들고 나머지는 0") {
    CHECK_EQ(bit(0), 1u, "bit(0)");
    CHECK_EQ(bit(3), 8u, "bit(3)");
    CHECK_EQ(bit(31), 2147483648u, "bit(31)");
    CHECK_EQ(bit(32), 0u, "bit(32)");
    CHECK_EQ(bit(-1), 0u, "bit(-1)");
}

TEST("count_even: 언제나 0부터 센다") {
    int a[] = {4, 7, 10}, b[] = {1, 3};
    CHECK_EQ(count_even(a, 3), 2, "{4, 7, 10}의 짝수 개수");
    CHECK_EQ(count_even(b, 2), 0, "{1, 3}의 짝수 개수");
    CHECK_EQ(count_even(b, 0), 0, "빈 배열의 짝수 개수");
}

TEST("first_digit: 없을 때도 값을 돌려준다") {
    CHECK_EQ(first_digit("room 42"), '4', "\"room 42\"(글자 번호)");
    CHECK_EQ(first_digit("0"), '0', "\"0\"(글자 번호)");
    CHECK_EQ(first_digit("none"), '?', "\"none\"(글자 번호)");
    CHECK_EQ(first_digit(""), '?', "빈 글(글자 번호)");
}
`,
    hints: [
      "멈춘 줄과 함께 나온 설명을 읽습니다. 경고로만 알려 주는 것도 있으므로 실행 결과의 맨 위도 확인합니다.",
      "`middle`은 두 수를 더하지 않고 `low`에서 차이의 절반만큼 갑니다. `bit`는 범위를 먼저 확인하고, 31번째 비트는 `int`의 1로 만들 수 없으므로 부호 없는 1을 옮깁니다.",
      "`low + (high - low) / 2`, `n < 0 || n > 31 ? 0 : 1u << n`, `int count = 0;`, 그리고 `first_digit`의 반복이 끝난 자리에 `return '?';`입니다.",
    ],
    solution: c`
#include <stdio.h>

int middle(int low, int high) {
    return low + (high - low) / 2;
}

unsigned bit(int n) {
    return n < 0 || n > 31 ? 0 : 1u << n;
}

int count_even(const int *a, int n) {
    int count = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] % 2 == 0) {
            count++;
        }
    }
    return count;
}

char first_digit(const char *s) {
    for (int i = 0; s[i] != '\0'; i++) {
        if (s[i] >= '0' && s[i] <= '9') {
            return s[i];
        }
    }
    return '?';
}

int main(void) {
    int a[] = {4, 7, 10};
    printf("%d\n", middle(2, 9));                        // 5
    printf("%d\n", middle(2000000000, 2100000000));      // 2050000000
    printf("%u %u\n", bit(3), bit(40));                  // 8 0
    printf("%d\n", count_even(a, 3));                    // 2
    printf("%c%c\n", first_digit("room 42"), first_digit("none"));    // 4?
    return 0;
}
`,
  },
]);
