import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "구간마다 단가가 다른 전기 요금 계산하기",
    prompt: md`
전기 사용량에 맞는 요금을 계산하는 함수 \`electric_fee\`를 완성합니다. 함수를 만드는 방법은 [[lesson:c-functions-scope]]에서 배우므로, 지금은 \`electric_fee\`의 중괄호 안만 작성합니다.

**전달받는 값**: \`kwh\`는 전기 사용량을 저장한 \`int\` 변수입니다. 단위는 kWh(킬로와트시)입니다.

**반환하는 값**: 요금(원)을 \`int\`로 반환합니다. \`return 900;\`처럼 \`return\` 뒤에 값을 쓰면 그 값을 반환하고 함수의 실행을 끝냅니다.

**요금표**(연습을 위해 단순하게 정한 금액입니다)

| 사용량(kWh) | 기본요금(원) | 이 구간에 속한 1kWh의 단가(원) |
| --- | ---: | ---: |
| 200 이하 | 900 | 100 |
| 201 ~ 400 | 1600 | 200 |
| 401 이상 | 7300 | 300 |

**규칙**
1. \`kwh\`가 음수이면 −1을 반환합니다.
2. 기본요금은 전체 사용량이 속한 구간의 금액 하나만 더합니다.
3. 단가는 사용량을 구간별로 나누어 적용합니다. 사용량이 250이면 처음 200에는 100원, 나머지 50에는 200원을 곱합니다.

**예**

| \`kwh\` | 계산 | 반환하는 값 |
| ---: | --- | ---: |
| 100 | $900 + 100 \times 100$ | 10900 |
| 250 | $1600 + 200 \times 100 + 50 \times 200$ | 31600 |
| 500 | $7300 + 200 \times 100 + 200 \times 200 + 100 \times 300$ | 97300 |
`,
    starter: c`
#include <stdio.h>

int electric_fee(int kwh) {
    // TODO: kwh가 속한 구간의 요금을 계산해 반환합니다. 아래의 return 0;도 고칩니다.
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
TEST("200 이하이면 첫째 구간의 요금을 반환한다") {
    CHECK_EQ(electric_fee(0), 900, "electric_fee(0)");
    CHECK_EQ(electric_fee(100), 10900, "electric_fee(100)");
    CHECK_EQ(electric_fee(200), 20900, "electric_fee(200)");
}

TEST("201부터 400까지는 둘째 구간의 요금을 반환한다") {
    CHECK_EQ(electric_fee(201), 21800, "electric_fee(201)");
    CHECK_EQ(electric_fee(250), 31600, "electric_fee(250)");
    CHECK_EQ(electric_fee(400), 61600, "electric_fee(400)");
}

TEST("401 이상이면 셋째 구간의 요금을 반환한다") {
    CHECK_EQ(electric_fee(401), 67600, "electric_fee(401)");
    CHECK_EQ(electric_fee(500), 97300, "electric_fee(500)");
}

TEST("음수이면 -1을 반환한다") {
    CHECK_EQ(electric_fee(-1), -1, "electric_fee(-1)");
}
`,
    hints: [
      "음수인지, 200 이하인지, 400 이하인지를 이 순서로 `if`에서 검사합니다. `return`을 실행하면 함수가 끝나므로, 400 이하인지 검사할 때 `kwh`는 이미 200보다 큽니다. 세 조건이 모두 거짓이면 401 이상입니다.",
      "둘째 구간에서 전체 사용량에 200원을 곱하면 틀립니다. 기본요금 1600원에 처음 200의 요금 `200 * 100`과 200을 넘은 양의 요금 `(kwh - 200) * 200`을 더합니다. 셋째 구간에서는 앞의 두 구간을 모두 사용한 요금도 더해야 합니다.",
      "첫째 구간은 `if (kwh <= 200) { return 900 + kwh * 100; }`으로 작성합니다. 둘째 구간의 요금은 `1600 + 200 * 100 + (kwh - 200) * 200`입니다. 셋째 구간의 요금은 `7300 + 200 * 100 + 200 * 200 + (kwh - 400) * 300`입니다.",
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
    title: "소수인지 판단하고 개수 세기",
    prompt: md`
어떤 수가 소수인지 판단하는 함수 \`is_prime\`과, 소수의 개수를 세는 함수 \`count_primes\`를 완성합니다. 여기에서 **소수(prime number)**는 소수점이 있는 수가 아니라, 1보다 크면서 1과 자신으로만 나누어떨어지는 정수입니다. 7은 소수이고, 9는 3으로 나누어떨어지므로 소수가 아닙니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`is_prime(n)\` | 정수 \`n\` | \`n\`이 소수이면 \`true\`, 아니면 \`false\` |
| \`count_primes(limit)\` | 정수 \`limit\` | 2부터 \`limit\`까지(\`limit\` 포함) 소수의 개수 |

**규칙**
1. 0, 1, 음수는 소수가 아닙니다.
2. \`is_prime\`은 \`n\`을 2부터 차례로 나누고, 나누어떨어지는 수가 있으면 \`false\`를 반환합니다.
3. 나누는 수를 \`i\`라 할 때, \`i * i\`가 \`n\`보다 커지면 더 나누지 않습니다.
4. \`count_primes\`는 2부터 \`limit\`까지의 수마다 \`is_prime\`을 호출해 소수의 개수를 셉니다.

**규칙 3의 이유**: 곱해서 24가 되는 두 수는 2와 12, 3과 8, 4와 6입니다. 두 수가 모두 5 이상이면 곱이 25 이상이므로, 둘 가운데 작은 수는 항상 4 이하입니다. 따라서 4까지 나누어도 나누어떨어지는 수가 없다면 그보다 큰 수는 확인하지 않아도 됩니다.

**예**: \`is_prime(2)\`는 \`true\`, \`is_prime(9)\`는 \`false\`를 반환합니다. \`count_primes(10)\`은 2, 3, 5, 7을 세어 4를 반환합니다. \`%d\`로 출력하면 \`true\`는 1, \`false\`는 0으로 표시됩니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool is_prime(int n) {
    // TODO: n을 2부터 차례로 나누어, 나누어떨어지는 수가 있는지 확인합니다.
    return false;
}

int count_primes(int limit) {
    int count = 0;
    // TODO: 2부터 limit까지의 수 가운데 소수의 개수를 셉니다.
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

TEST("is_prime: 소수이면 true를 반환한다") {
    CHECK_EQ(is_prime(2), true, "is_prime(2)");
    CHECK_EQ(is_prime(3), true, "is_prime(3)");
    CHECK_EQ(is_prime(97), true, "is_prime(97)");
}

TEST("is_prime: 4, 9, 49, 91은 소수가 아니라고 판단한다") {
    CHECK_EQ(is_prime(4), false, "is_prime(4)");
    CHECK_EQ(is_prime(9), false, "is_prime(9)");
    CHECK_EQ(is_prime(49), false, "is_prime(49)");
    CHECK_EQ(is_prime(91), false, "is_prime(91)");
}

TEST("count_primes: limit까지 포함해 소수의 개수를 반환한다") {
    CHECK_EQ(count_primes(1), 0, "count_primes(1)");
    CHECK_EQ(count_primes(2), 1, "count_primes(2)");
    CHECK_EQ(count_primes(10), 4, "count_primes(10)");
    CHECK_EQ(count_primes(11), 5, "count_primes(11)");
    CHECK_EQ(count_primes(100), 25, "count_primes(100)");
}

TEST("is_prime: int의 최댓값도 올바르게 판단한다") {
    CHECK_EQ(is_prime(2147483647), true, "is_prime(2147483647)");
}
`,
    hints: [
      "`is_prime`부터 작성합니다. 먼저 `n`이 2보다 작으면 `false`를 반환합니다. 그다음 `for`로 `i`를 2부터 1씩 늘리며 `n % i == 0`인지 검사합니다. `n % i`는 나머지이므로 0이면 나누어떨어진다는 뜻이고, 이때 바로 `false`를 반환합니다. 반복이 끝날 때까지 그런 수가 없으면 `true`를 반환합니다.",
      "반복 조건을 `i * i < n`으로 쓰면 `n`이 9일 때 3으로 나누어 보지 않아 소수로 잘못 판단합니다. `i * i`가 `n`과 같은 경우도 포함해야 합니다. 또 `n`이 `int`의 최댓값에 가까우면 `i * i`가 `int`의 범위를 넘으므로, 곱셈 대신 나눗셈으로 비교합니다.",
      "`for (int i = 2; i <= n / i; i++)`로 쓰면 `int`의 범위를 넘지 않으면서 같은 수까지 확인합니다. `count_primes`에서는 `for (int n = 2; n <= limit; n++)`의 본문에 `if (is_prime(n)) { count++; }`를 작성합니다.",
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
