import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "각 자리 숫자를 재귀로 처리하기",
    prompt: md`
정수의 각 자리 숫자를 처리하는 재귀 함수 두 개를 완성합니다. \`digit_sum\`은 십진수의 각 자리 숫자를 더하고, \`print_binary\`는 정수를 이진수로 출력합니다. 이진수는 0과 1만 사용해 나타낸 수입니다.

**전달받는 값**

- \`n\`: 0 이상의 정수입니다. 두 함수 모두 이 값 하나만 전달받습니다.

**반환하는 값과 출력**

- \`digit_sum(n)\`은 \`n\`의 각 자리 숫자를 더한 값을 반환합니다.
- \`print_binary(n)\`은 \`n\`을 이진수로 출력하고, 값을 반환하지 않습니다.

**규칙**

1. 두 함수 모두 자기 자신을 호출해 문제를 풉니다.
2. \`print_binary\`는 앞자리부터 출력합니다. 맨 앞에 필요 없는 0을 붙이지 않고, 줄도 바꾸지 않습니다.
3. \`n\`이 0이면 \`print_binary\`는 \`0\`을 출력합니다.

**마지막 자리를 구하는 방법**

- 십진수: \`n % 10\`은 마지막 자리 숫자이고, \`n / 10\`은 마지막 자리를 뺀 수입니다. 2507이면 7과 250입니다.
- 이진수: \`n % 2\`는 마지막 자리 숫자이고, \`n / 2\`는 마지막 자리를 뺀 수입니다. 10이면 0과 5, 5이면 1과 2, 2이면 0과 1입니다. 마지막에 남은 1이 맨 앞자리이므로, 10의 이진수는 나중에 구한 숫자부터 나열한 \`1010\`입니다.

**예**

- \`digit_sum(2507)\`은 \`2 + 5 + 0 + 7\`을 계산해 14를 반환합니다.
- \`print_binary(10)\`은 \`1010\`을, \`print_binary(0)\`은 \`0\`을 출력합니다.
`,
    starter: c`
#include <stdio.h>

int digit_sum(int n) {
    // TODO: 한 자리 수이면 n을 반환하고, 아니면 앞자리들의 합에 마지막 자리
    // 숫자를 더해 반환합니다.
    return 0;
}

void print_binary(int n) {
    // TODO: 앞자리들을 먼저 출력한 다음 마지막 자리 숫자를 출력합니다.
}

int main(void) {
    printf("%d\n", digit_sum(2507));    // 14
    print_binary(10);                    // 1010
    printf("\n");
    return 0;
}
`,
    tests: c`
TEST("digit_sum: 각 자리 숫자의 합을 반환한다") {
    CHECK_EQ(digit_sum(2507), 14, "digit_sum(2507)");
    CHECK_EQ(digit_sum(7), 7, "digit_sum(7)");
    CHECK_EQ(digit_sum(0), 0, "digit_sum(0)");
    CHECK_EQ(digit_sum(1000000), 1, "digit_sum(1000000)");
}

TEST("print_binary: 앞자리부터 출력한다") {
    CHECK_OUTPUT(OUTPUT_OF(print_binary(10)), "1010", "print_binary(10)");
    CHECK_OUTPUT(OUTPUT_OF(print_binary(1)), "1", "print_binary(1)");
    CHECK_OUTPUT(OUTPUT_OF(print_binary(255)), "11111111", "print_binary(255)");
}

TEST("print_binary: 앞에 0을 붙이지 않는다") {
    CHECK_OUTPUT(OUTPUT_OF(print_binary(2)), "10", "print_binary(2)");
    CHECK_OUTPUT(OUTPUT_OF(print_binary(0)), "0", "print_binary(0)");
}
`,
    hints: [
      "자기 자신을 호출하지 않아도 되는 경우, 곧 종료 조건부터 정합니다. `digit_sum`은 `n < 10`이면 한 자리 수이므로 `n`을 그대로 반환합니다. `print_binary`는 `n < 2`이면 앞자리가 없으므로 `n`만 출력합니다. 그다음 나머지 경우에 `n / 10`이나 `n / 2`로 자기 자신을 호출합니다.",
      "`print_binary`에서 마지막 자리를 먼저 출력하면 숫자의 순서가 거꾸로 됩니다. 앞자리들을 출력하는 재귀 호출 `print_binary(n / 2)`를 `printf`보다 먼저 실행해야 합니다.",
      "`digit_sum`에는 `if (n < 10) return n;`과 `return digit_sum(n / 10) + n % 10;`을 차례로 작성합니다. `print_binary`에는 `if (n >= 2) print_binary(n / 2);`와 `printf(\"%d\", n % 2);`를 차례로 작성합니다.",
    ],
    solution: c`
#include <stdio.h>

int digit_sum(int n) {
    if (n < 10) {
        return n;
    }
    return digit_sum(n / 10) + n % 10;
}

void print_binary(int n) {
    if (n >= 2) {
        print_binary(n / 2);
    }
    printf("%d", n % 2);
}

int main(void) {
    printf("%d\n", digit_sum(2507));    // 14
    print_binary(10);                    // 1010
    printf("\n");
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "예산과 가격의 합이 같아지는 방법의 수 구하기",
    prompt: md`
재귀 함수 \`count_ways(prices, n, budget)\`을 완성합니다. 여러 상품 가운데 살 상품을 선택할 때, 가격의 합이 예산과 **정확히 같아지는** 방법이 몇 가지인지 구하는 함수입니다.

**전달받는 값**

- \`prices\`: 상품의 가격을 저장한 배열입니다. 가격은 모두 1 이상입니다.
- \`n\`: 상품의 개수입니다. 0일 수도 있습니다.
- \`budget\`: 예산입니다.

**반환하는 값**: 가격의 합이 \`budget\`과 같아지는 방법의 수입니다. 방법이 없으면 0입니다.

**규칙**

1. 상품마다 한 번 사거나 사지 않습니다.
2. 가격이 같아도 배열의 위치가 다르면 서로 다른 상품입니다.
3. 아무것도 사지 않는 것도 한 가지 방법입니다. 그래서 \`budget\`이 0이면 1을 반환합니다.

**예**: 가격이 \`{3, 5, 8, 2}\`일 때의 결과입니다.

- \`budget\`이 10이면 \`3 + 5 + 2\`와 \`8 + 2\`가 있으므로 2를 반환합니다.
- \`budget\`이 4이면 합이 4인 방법이 없으므로 0을 반환합니다.

**더 작은 문제로 나누는 방법**: 첫 상품을 사지 않는 경우와 사는 경우로 나눕니다. 사지 않으면 나머지 상품의 가격으로 \`budget\`을 만들어야 합니다. 사면 나머지 상품의 가격으로 \`budget - prices[0]\`을 만들어야 합니다. 두 경우 모두 상품이 하나 줄어든 같은 종류의 문제입니다.
`,
    starter: c`
#include <stdio.h>

int count_ways(const int prices[], int n, int budget) {
    // TODO: 상품이 없을 때의 결과를 먼저 정합니다. 그다음 첫 상품을 사지
    // 않는 방법의 수와 사는 방법의 수를 더해 반환합니다.
    return 0;
}

int main(void) {
    int prices[] = {3, 5, 8, 2};
    printf("%d\n", count_ways(prices, 4, 10));    // 2
    printf("%d\n", count_ways(prices, 4, 4));     // 0
    return 0;
}
`,
    tests: c`
TEST("합이 예산과 같은 방법을 센다") {
    int a[] = {3, 5, 8, 2};
    CHECK_EQ(count_ways(a, 4, 10), 2, "10원을 만드는 방법(3 + 5 + 2, 8 + 2)");
    CHECK_EQ(count_ways(a, 4, 8), 2, "8원을 만드는 방법(8, 3 + 5)");
    CHECK_EQ(count_ways(a, 4, 18), 1, "18원을 만드는 방법(모두)");
}

TEST("만들 수 없으면 0") {
    int a[] = {3, 5, 8, 2};
    CHECK_EQ(count_ways(a, 4, 4), 0, "4원을 만드는 방법");
    CHECK_EQ(count_ways(a, 4, 100), 0, "모두 사도 모자란 100원");
    CHECK_EQ(count_ways(a, 0, 3), 0, "상품이 없을 때 3원");
}

TEST("아무것도 사지 않는 방법도 센다") {
    int a[] = {3, 5, 8, 2};
    CHECK_EQ(count_ways(a, 4, 0), 1, "0원을 만드는 방법");
    CHECK_EQ(count_ways(a, 0, 0), 1, "상품이 없을 때 0원");
}

TEST("가격이 같아도 위치가 다르면 다른 상품으로 센다") {
    int a[] = {5, 5, 5};
    CHECK_EQ(count_ways(a, 3, 5), 3, "5원짜리 상품 3개로 5원을 만드는 방법");
    CHECK_EQ(count_ways(a, 3, 10), 3, "5원짜리 상품 3개로 10원을 만드는 방법");
}
`,
    hints: [
      "종료 조건부터 정합니다. `n`이 0이면 더 선택할 상품이 없습니다. 이때 `budget`이 0이면 합이 예산과 정확히 같으므로 1을 반환하고, 0이 아니면 0을 반환합니다. 상품이 남아 있으면 첫 상품을 사지 않는 경우와 사는 경우로 나누어 자기 자신을 두 번 호출합니다.",
      "첫 상품을 뺀 나머지는 `prices + 1`에서 시작하는 `n - 1`개입니다. 첫 상품을 사는 경우에만 `budget`에서 `prices[0]`을 뺍니다. 두 호출의 반환값은 서로 다른 방법의 수이므로 **더합니다**. 뺀 값이 음수가 되어도 가격이 모두 1 이상이라 다시 0이 될 수 없으므로 따로 처리하지 않아도 됩니다.",
      "종료 조건은 `if (n == 0) return budget == 0;`입니다. `budget == 0`의 값은 참이면 1, 거짓이면 0입니다. 사지 않는 경우는 `int skip = count_ways(prices + 1, n - 1, budget);`입니다. 사는 경우는 `int buy = count_ways(prices + 1, n - 1, budget - prices[0]);`입니다. 마지막에 `return skip + buy;`를 작성합니다.",
    ],
    solution: c`
#include <stdio.h>

int count_ways(const int prices[], int n, int budget) {
    if (n == 0) {
        return budget == 0;
    }
    int skip = count_ways(prices + 1, n - 1, budget);
    int buy = count_ways(prices + 1, n - 1, budget - prices[0]);
    return skip + buy;
}

int main(void) {
    int prices[] = {3, 5, 8, 2};
    printf("%d\n", count_ways(prices, 4, 10));    // 2
    printf("%d\n", count_ways(prices, 4, 4));     // 0
    return 0;
}
`,
  },
]);
