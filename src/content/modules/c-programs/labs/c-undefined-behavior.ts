import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "오버플로를 미리 확인하는 계산 함수",
    prompt: md`
계산 결과를 \`int\`에 저장할 수 있을 때만 계산하는 함수 세 개를 완성합니다. 계산하기 전에 비교로 확인하여 정의되지 않은 동작이 일어나지 않게 합니다.

**전달받는 값**

- \`a\`, \`b\`: 계산할 정수입니다. 음수일 수도 있습니다. \`safe_negate\`는 \`a\`만 전달받습니다.
- \`out\`: 계산 결과를 저장할 변수의 주소입니다.

**반환하는 값**

- 계산할 수 있으면 결과를 \`*out\`에 저장하고 \`true\`를 반환합니다.
- 계산할 수 없으면 \`*out\`을 바꾸지 않고 \`false\`를 반환합니다.

**규칙**

1. \`safe_add(a, b, out)\`은 \`a + b\`를 계산합니다. 합이 \`INT_MAX\`보다 크거나 \`INT_MIN\`보다 작으면 계산할 수 없습니다. \`INT_MIN\`은 \`int\`의 최솟값입니다.
2. \`safe_negate(a, out)\`은 부호를 바꾼 \`-a\`를 계산합니다. \`int\`의 범위는 -2147483648부터 2147483647까지이므로, 부호를 바꾸면 범위를 벗어나는 값이 하나 있습니다.
3. \`safe_divide(a, b, out)\`은 \`a / b\`를 계산합니다. 계산할 수 없는 경우는 두 가지입니다. 하나는 0으로 나눌 때이고, 다른 하나는 몫이 \`INT_MAX\`보다 클 때입니다.
4. \`long long\`처럼 더 큰 자료형을 사용하지 않습니다.

**예**

- \`safe_add(-5, 3, &result)\`는 \`result\`에 -2를 저장하고 \`true\`를 반환합니다.
- \`safe_add(2000000000, 2000000000, &result)\`는 \`false\`를 반환하고 \`result\`를 바꾸지 않습니다.
- \`safe_negate(5, &result)\`는 \`result\`에 -5를 저장하고 \`true\`를 반환합니다.
- \`safe_divide(7, 0, &result)\`는 \`false\`를 반환하고 \`result\`를 바꾸지 않습니다.
`,
    starter: c`
#include <limits.h>
#include <stdbool.h>
#include <stdio.h>

bool safe_add(int a, int b, int *out) {
    // TODO: 더하기 전에 범위를 확인합니다. b가 양수일 때와 음수일 때의 조건이 다릅니다.
    return false;
}

bool safe_negate(int a, int *out) {
    // TODO: 부호를 바꾸면 int의 범위를 벗어나는 값을 먼저 확인합니다.
    return false;
}

bool safe_divide(int a, int b, int *out) {
    // TODO: 나누기 전에 계산할 수 없는 두 가지 경우를 확인합니다.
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
    CHECK_EQ(safe_add(a, b, &out), fits, "safe_add(%d, %d)의 반환값", a, b);
    CHECK_EQ(out, fits ? a + b : 77, "safe_add(%d, %d)를 호출한 뒤의 *out", a, b);
}

TEST("safe_add: int의 범위 안에 있는 합을 계산한다") {
    check_add(2, 3, true);
    check_add(-5, 3, true);
    check_add(-5, -6, true);
    check_add(INT_MAX, 0, true);
    check_add(INT_MIN, 0, true);
    check_add(INT_MIN, INT_MAX, true);
}

TEST("safe_add: 합이 INT_MAX보다 크면 false를 반환한다") {
    check_add(INT_MAX - 1, 1, true);
    check_add(INT_MAX, 1, false);
    check_add(1, INT_MAX, false);
    check_add(2000000000, 2000000000, false);
}

TEST("safe_add: 합이 INT_MIN보다 작으면 false를 반환한다") {
    check_add(INT_MIN + 1, -1, true);
    check_add(INT_MIN, -1, false);
    check_add(-1, INT_MIN, false);
    check_add(-2000000000, -2000000000, false);
}

TEST("safe_negate: INT_MIN일 때만 false를 반환한다") {
    int out = 77;
    CHECK_EQ(safe_negate(5, &out), true, "safe_negate(5)의 반환값");
    CHECK_EQ(out, -5, "safe_negate(5)를 호출한 뒤의 *out");
    CHECK_EQ(safe_negate(-INT_MAX, &out), true, "safe_negate(-INT_MAX)의 반환값");
    CHECK_EQ(out, INT_MAX, "safe_negate(-INT_MAX)를 호출한 뒤의 *out");
    out = 77;
    CHECK_EQ(safe_negate(INT_MIN, &out), false, "safe_negate(INT_MIN)의 반환값");
    CHECK_EQ(out, 77, "safe_negate(INT_MIN)를 호출한 뒤 바뀌지 않은 *out");
}

TEST("safe_divide: 계산할 수 없는 두 가지 경우에 false를 반환한다") {
    int out = 77;
    CHECK_EQ(safe_divide(7, 0, &out), false, "safe_divide(7, 0)의 반환값");
    CHECK_EQ(safe_divide(INT_MIN, -1, &out), false, "safe_divide(INT_MIN, -1)의 반환값");
    CHECK_EQ(out, 77, "false를 반환한 뒤 바뀌지 않은 *out");
    CHECK_EQ(safe_divide(-7, 2, &out), true, "safe_divide(-7, 2)의 반환값");
    CHECK_EQ(out, -3, "safe_divide(-7, 2)를 호출한 뒤의 *out");
    CHECK_EQ(safe_divide(INT_MIN, 1, &out), true, "safe_divide(INT_MIN, 1)의 반환값");
    CHECK_EQ(out, INT_MIN, "safe_divide(INT_MIN, 1)을 호출한 뒤의 *out");
    CHECK_EQ(safe_divide(9, -1, &out), true, "safe_divide(9, -1)의 반환값");
    CHECK_EQ(out, -9, "safe_divide(9, -1)을 호출한 뒤의 *out");
}
`,
    hints: [
      "`safe_add`부터 완성합니다. 합이 범위를 벗어나는 조건을 식으로 쓴 다음, 양쪽에서 `b`를 뺍니다. `b`가 양수이면 `a + b > INT_MAX`를 `a > INT_MAX - b`로 바꿉니다. `b`가 음수이면 합이 `INT_MIN`보다 작아질 수 있으므로 `a + b < INT_MIN`을 같은 방법으로 바꿉니다.",
      "`b`의 부호를 먼저 확인해야 합니다. `b`가 음수일 때 `INT_MAX - b`를 계산하면 이 뺄셈에서 오버플로가 일어납니다. 나머지 두 함수에서는 `INT_MIN`에 주의합니다. `INT_MIN`의 부호를 바꾼 2147483648은 `INT_MAX`보다 1 큽니다. `INT_MIN`을 -1로 나눈 몫도 같은 값입니다.",
      "`safe_add`에서 확인할 조건은 `(b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b)`입니다. `safe_negate`의 조건은 `a == INT_MIN`입니다. `safe_divide`의 조건은 `b == 0 || (a == INT_MIN && b == -1)`입니다. 조건이 참이면 `false`를 반환하고, 거짓이면 결과를 `*out`에 저장한 뒤 `true`를 반환합니다.",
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
함수 네 개에 정의되지 않은 동작이 하나씩 있습니다. 어떤 입력에서는 맞는 값을 반환하지만 다른 입력에서는 결과를 믿을 수 없습니다. 각 함수에서 정의되지 않은 동작을 찾아 고칩니다.

실행기는 대개 정의되지 않은 동작이 처음 일어난 줄에서 프로그램을 멈추고 안내문을 출력합니다. 멈추지 않고 실행 결과의 맨 위에 경고만 출력하는 것도 있습니다. 함수 하나를 고칠 때마다 다시 실행해 다음 문제를 찾습니다.

**함수가 전달받는 값과 반환하는 값**

- \`middle(low, high)\`: \`0 ≤ low ≤ high\`인 두 정수를 전달받아 가운데 값을 반환합니다. 소수점 아래는 버립니다.
- \`bit(n)\`: \`n\`번 비트만 1인 값을 반환합니다. 가장 오른쪽 비트가 0번입니다. \`n\`이 0부터 31 사이가 아니면 0을 반환합니다.
- \`count_even(a, n)\`: 원소가 \`n\`개인 배열 \`a\`를 전달받아 짝수인 원소의 개수를 반환합니다.
- \`first_digit(s)\`: 문자열 \`s\`에서 처음 나오는 숫자 문자를 반환합니다. 숫자가 없으면 \`'?'\`를 반환합니다.

**예**

- \`middle(2, 9)\`는 5를, \`middle(2000000000, 2100000000)\`은 2050000000을 반환합니다.
- \`bit(3)\`은 8을, \`bit(40)\`은 0을 반환합니다.
- \`first_digit("room 42")\`는 \`'4'\`를, \`first_digit("none")\`은 \`'?'\`를 반환합니다.
`,
    starter: c`
#include <stdio.h>

// TODO: 실행해서 프로그램이 멈춘 줄과 안내문을 확인하고, 네 함수를 하나씩 고칩니다.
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

TEST("middle: 큰 수에서도 오버플로가 일어나지 않는다") {
    CHECK_EQ(middle(2, 9), 5, "middle(2, 9)");
    CHECK_EQ(middle(4, 4), 4, "middle(4, 4)");
    CHECK_EQ(middle(1, 3), 2, "middle(1, 3)");
    CHECK_EQ(middle(3, 4), 3, "middle(3, 4)");
    CHECK_EQ(middle(2000000000, 2100000000), 2050000000, "middle(2000000000, 2100000000)");
    CHECK_EQ(middle(INT_MAX, INT_MAX), INT_MAX, "middle(INT_MAX, INT_MAX)");
}

TEST("bit: 0번부터 31번까지는 그 비트만 1이고, 다른 번호는 0이다") {
    CHECK_EQ(bit(0), 1u, "bit(0)");
    CHECK_EQ(bit(3), 8u, "bit(3)");
    CHECK_EQ(bit(31), 2147483648u, "bit(31)");
    CHECK_EQ(bit(32), 0u, "bit(32)");
    CHECK_EQ(bit(-1), 0u, "bit(-1)");
}

TEST("count_even: 개수를 0부터 세기 시작한다") {
    int a[] = {4, 7, 10}, b[] = {1, 3};
    CHECK_EQ(count_even(a, 3), 2, "{4, 7, 10}의 짝수 개수");
    CHECK_EQ(count_even(b, 2), 0, "{1, 3}의 짝수 개수");
    CHECK_EQ(count_even(b, 0), 0, "빈 배열의 짝수 개수");
}

TEST("first_digit: 숫자가 없을 때도 값을 반환한다") {
    CHECK_EQ(first_digit("room 42"), '4', "first_digit(\"room 42\")의 반환값(문자 코드)");
    CHECK_EQ(first_digit("0"), '0', "first_digit(\"0\")의 반환값(문자 코드)");
    CHECK_EQ(first_digit("none"), '?', "first_digit(\"none\")의 반환값(문자 코드)");
    CHECK_EQ(first_digit(""), '?', "first_digit(\"\")의 반환값(문자 코드)");
}
`,
    hints: [
      "먼저 시작 코드를 그대로 실행합니다. 안내문에 나온 줄 번호로 어느 함수인지 찾고, 본문의 표에서 같은 종류의 문제를 찾습니다. 프로그램을 멈추지 않고 경고로만 알려 주는 것도 있으므로 실행 결과의 맨 위에 나온 경고도 확인합니다.",
      "`middle`에서는 두 수를 더하지 않고, `low`에 두 수의 차의 절반을 더합니다. `bit`에서는 `n`의 범위를 먼저 확인합니다. `1 << 31`은 `int`의 최댓값을 넘으므로 부호 없는 `1u`를 시프트합니다. `count_even`에서는 `count`에 초깃값이 있는지 확인하고, `first_digit`에서는 숫자를 찾지 못하고 반복이 끝났을 때를 확인합니다.",
      "`middle`은 `low + (high - low) / 2`를 반환합니다. `bit`는 `n < 0 || n > 31 ? 0 : 1u << n`을 반환합니다. 이 식은 `n`이 범위를 벗어나면 0, 아니면 `1u << n`이라는 뜻입니다. `count_even`에서는 `int count = 0;`으로 초기화합니다. `first_digit`에서는 반복문이 끝난 다음 줄에 `return '?';`를 추가합니다.",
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
