import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "구간마다 단가가 다른 전기 요금",
    prompt: md`
사용량 \`kwh\`의 전기 요금(원)을 돌려주는 \`electric_fee\`를 완성합니다. 요금은 연습을 위해 단순하게 정했습니다.

| 사용량 | 기본요금 | 이 구간에 속한 1kWh마다 |
| --- | ---: | ---: |
| 200 이하 | 900 | 100 |
| 201 ~ 400 | 1600 | 200 |
| 401 이상 | 7300 | 300 |

- 기본요금은 전체 사용량이 속한 구간의 것 하나만 냅니다.
- 단가는 구간별로 나누어 계산합니다. 250kWh는 처음 200에 100원, 나머지 50에 200원이므로 1600 + 20000 + 10000 = 31600원입니다.
- 음수가 들어오면 −1을 돌려줍니다.
`,
    starter: c`
#include <stdio.h>

int electric_fee(int kwh) {
    // TODO: 구간에 맞는 요금을 돌려줍니다.
    return 0;
}

int main(void) {
    printf("%d\n", electric_fee(100));   // 10900
    printf("%d\n", electric_fee(250));   // 31600
    printf("%d\n", electric_fee(500));   // 97300
    return 0;
}
`,
    tests: c`
TEST("200 이하: 첫 구간의 요금") {
    CHECK_EQ(electric_fee(0), 900, "electric_fee(0)");
    CHECK_EQ(electric_fee(100), 10900, "electric_fee(100)");
    CHECK_EQ(electric_fee(200), 20900, "electric_fee(200)");
}

TEST("201부터 둘째 구간이 된다") {
    CHECK_EQ(electric_fee(201), 21800, "electric_fee(201)");
    CHECK_EQ(electric_fee(250), 31600, "electric_fee(250)");
    CHECK_EQ(electric_fee(400), 61600, "electric_fee(400)");
}

TEST("401부터 셋째 구간이 된다") {
    CHECK_EQ(electric_fee(401), 67600, "electric_fee(401)");
    CHECK_EQ(electric_fee(500), 97300, "electric_fee(500)");
}

TEST("음수는 -1을 돌려준다") {
    CHECK_EQ(electric_fee(-1), -1, "electric_fee(-1)");
}
`,
    hints: [
      "잘못된 값(음수)을 먼저 처리하고, 작은 구간부터 `if`로 나눕니다. 앞의 조건을 지나왔다면 그보다 큰 값이라는 뜻입니다.",
      "둘째 구간의 요금은 ‘기본요금 + 첫 구간을 가득 쓴 요금 + 200을 넘은 만큼의 요금’입니다. 200을 넘은 만큼은 `kwh - 200`입니다.",
      "`if (kwh <= 200) return 900 + kwh * 100;`, 둘째 구간은 `1600 + 200 * 100 + (kwh - 200) * 200`, 셋째 구간은 `7300 + 200 * 100 + 200 * 200 + (kwh - 400) * 300`입니다.",
    ],
    solution: c`
#include <stdio.h>

int electric_fee(int kwh) {
    if (kwh < 0) {
        return -1;
    }
    if (kwh <= 200) {
        return 900 + kwh * 100;
    }
    if (kwh <= 400) {
        return 1600 + 200 * 100 + (kwh - 200) * 200;
    }
    return 7300 + 200 * 100 + 200 * 200 + (kwh - 400) * 300;
}

int main(void) {
    printf("%d\n", electric_fee(100));   // 10900
    printf("%d\n", electric_fee(250));   // 31600
    printf("%d\n", electric_fee(500));   // 97300
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "소수를 판단하고 세기",
    prompt: md`
**소수**는 1보다 크고, 1과 자신으로만 나누어떨어지는 정수입니다. 두 함수를 완성합니다.

- \`is_prime(n)\`은 \`n\`이 소수면 \`true\`, 아니면 \`false\`를 돌려줍니다. 0, 1, 음수는 소수가 아닙니다.
- \`count_primes(limit)\`는 2부터 \`limit\`까지(\`limit\` 포함) 소수의 개수를 돌려줍니다. \`is_prime\`을 불러 셉니다.

2부터 차례로 나누어 보되, \`n\`까지 모두 확인할 필요는 없습니다. 24를 4와 6의 곱으로 나타내듯 약수는 짝을 이루므로, \`i * i\`가 \`n\`을 넘으면 더 볼 것이 없습니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool is_prime(int n) {
    // TODO: 2부터 차례로 나누어 떨어지는 수가 있는지 확인합니다.
    return false;
}

int count_primes(int limit) {
    int count = 0;
    // TODO: 2부터 limit까지 소수를 셉니다.
    return count;
}

int main(void) {
    printf("%d %d %d\n", is_prime(1), is_prime(2), is_prime(9));   // 0 1 0
    printf("%d\n", count_primes(10));                              // 4
    printf("%d\n", count_primes(100));                             // 25
    return 0;
}
`,
    tests: c`
TEST("is_prime: 1 이하의 수는 소수가 아니다") {
    CHECK_EQ(is_prime(1), false, "is_prime(1)");
    CHECK_EQ(is_prime(0), false, "is_prime(0)");
    CHECK_EQ(is_prime(-7), false, "is_prime(-7)");
}

TEST("is_prime: 소수를 알아본다") {
    CHECK_EQ(is_prime(2), true, "is_prime(2)");
    CHECK_EQ(is_prime(3), true, "is_prime(3)");
    CHECK_EQ(is_prime(97), true, "is_prime(97)");
}

TEST("is_prime: 같은 수를 곱한 수도 가려낸다") {
    CHECK_EQ(is_prime(4), false, "is_prime(4)");
    CHECK_EQ(is_prime(9), false, "is_prime(9)");
    CHECK_EQ(is_prime(49), false, "is_prime(49)");
    CHECK_EQ(is_prime(91), false, "is_prime(91)");
}

TEST("count_primes: limit까지 포함해 센다") {
    CHECK_EQ(count_primes(1), 0, "count_primes(1)");
    CHECK_EQ(count_primes(2), 1, "count_primes(2)");
    CHECK_EQ(count_primes(10), 4, "count_primes(10)");
    CHECK_EQ(count_primes(11), 5, "count_primes(11)");
    CHECK_EQ(count_primes(100), 25, "count_primes(100)");
}

TEST("is_prime: int의 최댓값도 넘치지 않고 판단한다") {
    CHECK_EQ(is_prime(2147483647), true, "is_prime(2147483647)");
}
`,
    hints: [
      "먼저 1 이하를 걸러 냅니다. 그다음 `i`를 2부터 늘리며 `n % i == 0`인 수를 만나면 바로 `return false;`입니다. 끝까지 없으면 `true`입니다.",
      "조건을 `i * i < n`으로 적으면 9나 49를 소수로 봅니다. 같을 때도 확인해야 합니다. 또 `n`이 `int`의 최댓값에 가까우면 `i * i`가 `int`를 넘습니다.",
      "`for (int i = 2; i <= n / i; i++)`로 적으면 곱하지 않고도 같은 범위를 확인합니다. `count_primes`는 `for (int n = 2; n <= limit; n++)` 안에서 `if (is_prime(n)) count++;`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

bool is_prime(int n) {
    if (n < 2) {
        return false;
    }
    for (int i = 2; i <= n / i; i++) {
        if (n % i == 0) {
            return false;
        }
    }
    return true;
}

int count_primes(int limit) {
    int count = 0;
    for (int n = 2; n <= limit; n++) {
        if (is_prime(n)) {
            count++;
        }
    }
    return count;
}

int main(void) {
    printf("%d %d %d\n", is_prime(1), is_prime(2), is_prime(9));   // 0 1 0
    printf("%d\n", count_primes(10));                              // 4
    printf("%d\n", count_primes(100));                             // 25
    return 0;
}
`,
  },
]);
