import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "자릿수를 재귀로 다루기",
    prompt: md`
두 함수를 재귀로 완성합니다. \`n\`은 0 이상입니다.

- \`digit_sum(n)\`은 십진수 자릿수의 합을 돌려줍니다. \`digit_sum(2507)\`은 14입니다.
- \`print_binary(n)\`은 이진수를 출력합니다. \`print_binary(10)\`은 \`1010\`, \`print_binary(0)\`은 \`0\`입니다. 줄은 바꾸지 않습니다.

이진수의 마지막 자리는 \`n % 2\`이고, 그 앞의 자리들은 \`n / 2\`의 이진수입니다. 앞자리부터 출력해야 합니다.
`,
    starter: c`
#include <stdio.h>

int digit_sum(int n) {
    // TODO: 한 자리 수이면 그대로, 아니면 마지막 자리와 나머지로 나눕니다.
    return 0;
}

void print_binary(int n) {
    // TODO: 앞자리를 먼저 출력하고 마지막 자리를 출력합니다.
}

int main(void) {
    printf("%d\n", digit_sum(2507));    // 14
    print_binary(10);                    // 1010
    printf("\n");
    return 0;
}
`,
    tests: c`
TEST("digit_sum: 자릿수의 합") {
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
      "더 나눌 필요가 없는 경우부터 적습니다. `digit_sum`은 `n < 10`, `print_binary`는 `n < 2`이면 바로 끝낼 수 있습니다.",
      "`print_binary`에서 마지막 자리를 먼저 출력하면 순서가 거꾸로 나옵니다. 앞자리들을 맡기는 호출이 출력보다 먼저 와야 합니다.",
      "`if (n < 10) return n; return digit_sum(n / 10) + n % 10;`이고, `if (n >= 2) print_binary(n / 2); printf(\"%d\", n % 2);`입니다.",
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
    title: "예산에 꼭 맞게 고르는 방법 세기",
    prompt: md`
상품을 골라 가격의 합이 \`budget\`과 **정확히 같아지는** 방법이 몇 가지인지 세는 \`count_ways\`를 완성합니다. 상품마다 사거나 사지 않습니다. 가격은 모두 1 이상입니다.

- 가격이 \`{3, 5, 8, 2}\`이고 예산이 10이면 \`3 + 5 + 2\`와 \`8 + 2\`의 두 가지입니다.
- 아무것도 사지 않는 것도 한 가지로 셉니다. 그래서 예산이 0이면 1입니다.

첫 상품을 **사지 않는 경우**와 **사는 경우**로 나누면, 두 경우 모두 나머지 상품으로 푸는 더 작은 문제가 됩니다.
`,
    starter: c`
#include <stdio.h>

int count_ways(const int prices[], int n, int budget) {
    // TODO: 상품이 없을 때를 먼저 다루고, 첫 상품을 사지 않는 경우와 사는 경우를 더합니다.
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

TEST("가격이 같아도 다른 상품이다") {
    int a[] = {5, 5, 5};
    CHECK_EQ(count_ways(a, 3, 5), 3, "5원짜리 셋으로 5원");
    CHECK_EQ(count_ways(a, 3, 10), 3, "5원짜리 셋으로 10원");
}
`,
    hints: [
      "끝나는 조건은 상품이 하나도 남지 않은 때입니다. 그때 남은 예산이 0이면 방법을 하나 찾은 것이고, 아니면 실패한 것입니다.",
      "나머지 상품은 `prices + 1`부터 `n - 1`개입니다. 첫 상품을 사면 예산에서 그 가격을 뺀 만큼을 나머지로 만들어야 합니다. 두 경우의 수를 **더합니다**.",
      "`if (n == 0) return budget == 0;` 다음에 `return count_ways(prices + 1, n - 1, budget) + count_ways(prices + 1, n - 1, budget - prices[0]);`입니다.",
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
