import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "센서 값 배열에서 최댓값과 평균 구하기",
    prompt: md`
온도 센서로 측정한 정수 값들이 배열에 저장되어 있습니다. 이 배열을 읽어 최댓값, 평균, 기준보다 큰 값의 개수를 각각 구하는 세 함수를 완성합니다.

**전달받는 값**

- \`values\`: 측정값이 저장된 배열입니다.
- \`count\`: 읽을 원소의 개수이며 1 이상입니다. 배열에는 길이가 기록되지 않으므로 따로 전달받습니다.
- \`limit\`: 기준이 되는 값입니다. \`count_over\`만 전달받습니다.

**반환하는 값**

| 함수 | 반환하는 값 | \`{21, 35, 18, 27}\`의 결과 |
| --- | --- | --- |
| \`max_of\` | 가장 큰 값 | 35 |
| \`average_of\` | 평균에서 소수점 아래를 버린 정수 | $101 \div 4 = 25.25$이므로 25 |
| \`count_over\` | \`limit\`보다 큰 값의 개수 | \`limit\`이 20이면 21, 35, 27의 3개 |

**규칙**

1. 인덱스 0부터 \`count - 1\`까지의 원소만 읽습니다.
2. 측정값은 모두 음수일 수도 있습니다.
3. \`limit\`과 같은 값은 개수에 포함하지 않습니다.

시작 코드의 \`return 0;\`은 임시로 작성한 문장이므로, 구한 결과를 반환하도록 고칩니다. 실행하면 \`main\`이 세 함수의 결과를 출력합니다. 괄호 안의 수가 올바른 결과입니다.
`,
    starter: c`
#include <stdio.h>

int max_of(const int values[], int count) {
    // TODO: 가장 큰 값을 찾아 반환합니다.
    return 0;
}

int average_of(const int values[], int count) {
    // TODO: 모든 원소를 더한 뒤 원소의 개수로 나눈 값을 반환합니다.
    return 0;
}

int count_over(const int values[], int count, int limit) {
    // TODO: limit보다 큰 값의 개수를 세어 반환합니다.
    return 0;
}

int main(void) {
    int celsius[] = {21, 35, 18, 27};
    printf("최댓값 %d (35)\n", max_of(celsius, 4));
    printf("평균 %d (25)\n", average_of(celsius, 4));
    printf("20도 초과 %d개 (3)\n", count_over(celsius, 4, 20));
    return 0;
}
`,
    tests: c`
TEST("max_of: {21, 35, 18, 27}의 최댓값은 35") {
    int v[] = {21, 35, 18, 27};
    CHECK_EQ(max_of(v, 4), 35, "max_of({21, 35, 18, 27}, 4)");
}

TEST("max_of: 값이 모두 음수여도 가장 큰 값을 찾는다") {
    int v[] = {-12, -5, -30};
    CHECK_EQ(max_of(v, 3), -5, "max_of({-12, -5, -30}, 3)");
}

TEST("average_of: 합 101을 4로 나누면 25") {
    int v[] = {21, 35, 18, 27}, one[] = {10};
    CHECK_EQ(average_of(v, 4), 25, "average_of({21, 35, 18, 27}, 4)");
    CHECK_EQ(average_of(one, 1), 10, "average_of({10}, 1)");
}

TEST("count_over: limit과 같은 값은 세지 않는다") {
    int v[] = {21, 35, 18, 27}, same[] = {20, 21, 20};
    CHECK_EQ(count_over(v, 4, 20), 3, "count_over({21, 35, 18, 27}, 4, 20)");
    CHECK_EQ(count_over(same, 3, 20), 1, "count_over({20, 21, 20}, 3, 20)");
}

TEST("count로 전달받은 개수만큼만 읽는다") {
    int v[] = {4, 2, 100};
    CHECK_EQ(max_of(v, 2), 4, "max_of({4, 2, 100}, 2)");
    CHECK_EQ(average_of(v, 2), 3, "average_of({4, 2, 100}, 2)");
    CHECK_EQ(count_over(v, 2, 3), 1, "count_over({4, 2, 100}, 2, 3)");
}
`,
    hints: [
      "세 함수는 모두 배열의 원소를 처음부터 하나씩 읽습니다. 먼저 결과를 저장할 변수를 반복문 앞에서 선언하고 초기화합니다. 그다음 `for (int i = 0; i < count; i++)`로 반복하면서 `values[i]`를 읽습니다. 반복이 끝나면 결과를 저장한 변수를 반환합니다.",
      "`max_of`의 초깃값을 0으로 정하면 값이 모두 음수일 때 0을 반환합니다. 첫 원소 `values[0]`으로 초기화하고, 더 큰 값이 나올 때만 바꿉니다. `count_over`에서는 `>=`가 아니라 `>`로 비교해야 `limit`과 같은 값이 제외됩니다.",
      "`max_of`는 `int best = values[0];`으로 시작해 반복문 안에서 `if (values[i] > best) { best = values[i]; }`를 실행합니다. `average_of`는 `total += values[i];`로 모두 더한 뒤 `return total / count;`로 나눕니다. `count_over`는 `if (values[i] > limit) { found++; }`로 셉니다.",
    ],
    solution: c`
#include <stdio.h>

int max_of(const int values[], int count) {
    int best = values[0];
    for (int i = 1; i < count; i++) {
        if (values[i] > best) {
            best = values[i];
        }
    }
    return best;
}

int average_of(const int values[], int count) {
    int total = 0;
    for (int i = 0; i < count; i++) {
        total += values[i];
    }
    return total / count;
}

int count_over(const int values[], int count, int limit) {
    int found = 0;
    for (int i = 0; i < count; i++) {
        if (values[i] > limit) {
            found++;
        }
    }
    return found;
}

int main(void) {
    int celsius[] = {21, 35, 18, 27};
    printf("최댓값 %d (35)\n", max_of(celsius, 4));
    printf("평균 %d (25)\n", average_of(celsius, 4));
    printf("20도 초과 %d개 (3)\n", count_over(celsius, 4, 20));
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "바이트를 16진수 문자열로 바꾸기",
    prompt: md`
펌웨어를 개발할 때는 통신으로 주고받은 바이트를 16진수로 출력해 문제를 찾습니다. 1바이트(8비트)를 16진수 두 자리의 문자열로 바꾸는 두 함수를 완성합니다. 예를 들어 \`0xA5\`는 문자열 \`"A5"\`로 바꿉니다.

| 함수 | 전달받는 값 | 결과 |
| --- | --- | --- |
| \`hex_digit(nibble)\` | 0~15의 정수 \`nibble\` | 16진수 한 자리를 나타내는 문자를 반환합니다. |
| \`byte_to_hex(value, out)\` | 바꿀 바이트 \`value\`, 결과를 저장할 배열 \`out\` | \`out\`에 문자열을 저장합니다. 반환값은 없습니다. |

**규칙**

1. \`hex_digit\`은 0~9를 \`'0'\`~\`'9'\`로, 10~15를 \`'A'\`~\`'F'\`로 바꿉니다.
2. \`byte_to_hex\`는 \`out[0]\`에 위쪽 4비트의 문자를, \`out[1]\`에 아래쪽 4비트의 문자를 저장합니다.
3. \`out[2]\`에는 문자열의 끝을 나타내는 \`'\0'\`을 저장합니다.

**예**

| 호출 | 결과 |
| --- | --- |
| \`hex_digit(3)\` | \`'3'\`을 반환합니다. |
| \`hex_digit(12)\` | \`'C'\`를 반환합니다. |
| \`byte_to_hex(0x07, out)\` | \`out\`에 \`"07"\`을 저장합니다. |

**필요한 지식**

- 문자는 정수로 저장되고, 숫자와 영문 대문자의 문자 코드는 순서대로 1씩 커집니다. 그래서 \`'0' + 3\`은 \`'3'\`이고 \`'A' + 2\`는 \`'C'\`입니다.
- \`>>\`는 비트를 오른쪽으로 옮기는 연산자입니다. \`&\`는 두 수의 같은 자리가 모두 1인 비트만 1로 만드는 연산자입니다.
- 정수 변수와 달리 배열은 복사되지 않습니다. 함수에서 \`out\`의 원소를 바꾸면 호출한 쪽의 배열이 바뀝니다. 그 이유는 다음 레슨에서 다룹니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>

char hex_digit(uint8_t nibble) {
    // TODO: 0~9와 10~15를 구분해 알맞은 문자를 반환합니다.
    return '?';
}

void byte_to_hex(uint8_t value, char out[3]) {
    // TODO: 위쪽 4비트의 문자, 아래쪽 4비트의 문자, 문자열의
    // 끝을 차례로 저장합니다.
    out[0] = '?';
    out[1] = '\0';
}

int main(void) {
    uint8_t packet[] = {0xA5, 0x07, 0xFF};
    for (int i = 0; i < 3; i++) {
        char text[3];
        byte_to_hex(packet[i], text);
        printf("%s ", text);          // 올바른 출력: A5 07 FF
    }
    printf("\n");
    return 0;
}
`,
    tests: c`
TEST("hex_digit: 0은 '0', 9는 '9'") {
    CHECK_EQ(hex_digit(0), '0', "hex_digit(0)의 문자 코드('0'은 48)");
    CHECK_EQ(hex_digit(9), '9', "hex_digit(9)의 문자 코드('9'는 57)");
}

TEST("hex_digit: 10은 'A', 15는 'F'") {
    CHECK_EQ(hex_digit(10), 'A', "hex_digit(10)의 문자 코드('A'는 65)");
    CHECK_EQ(hex_digit(15), 'F', "hex_digit(15)의 문자 코드('F'는 70)");
}

TEST("byte_to_hex: 0xA5는 A5, 0x3C는 3C") {
    char out[3] = "??";
    byte_to_hex(0xA5, out);
    CHECK_STR(out, "A5", "byte_to_hex(0xA5)");
    byte_to_hex(0x3C, out);
    CHECK_STR(out, "3C", "byte_to_hex(0x3C)");
}

TEST("byte_to_hex: 0x07은 앞자리를 0으로 채워 07") {
    char out[3] = "??";
    byte_to_hex(0x07, out);
    CHECK_STR(out, "07", "byte_to_hex(0x07)");
}

TEST("byte_to_hex: out[2]에 문자열의 끝을 나타내는 0을 저장하고 그 뒤의 원소는 바꾸지 않는다") {
    char out[5] = {'x', 'x', 'x', 'x', 'x'};
    byte_to_hex(0x12, out);
    CHECK_EQ(out[2], 0, "out[2]");
    CHECK(out[3] == 'x' && out[4] == 'x', "out에는 out[0]부터 out[2]까지만 저장해야 합니다. out[3]이나 out[4]의 값이 바뀌었습니다.");
}
`,
    hints: [
      "먼저 `hex_digit`을 완성하고, `byte_to_hex`에서 `hex_digit`을 두 번 호출합니다. `value`를 오른쪽으로 4비트 옮기면 위쪽 4비트만 남습니다. `value`와 `0x0F`에 `&` 연산을 하면 아래쪽 4비트만 남습니다.",
      "`hex_digit`에서는 `nibble`이 10보다 작은지 먼저 확인합니다. 10~15를 문자로 바꿀 때 `'A'`에 `nibble`을 그대로 더하면 틀립니다. 10이 `'A'`가 되어야 하므로 `nibble - 10`을 더합니다.",
      "`hex_digit`은 `nibble < 10`이면 `'0' + nibble`을, 아니면 `'A' + (nibble - 10)`을 반환합니다. `byte_to_hex`는 `out[0] = hex_digit(value >> 4);`, `out[1] = hex_digit(value & 0x0F);`, `out[2] = '\\0';` 세 줄입니다.",
    ],
    solution: c`
#include <stdint.h>
#include <stdio.h>

char hex_digit(uint8_t nibble) {
    if (nibble < 10) {
        return '0' + nibble;
    }
    return 'A' + (nibble - 10);
}

void byte_to_hex(uint8_t value, char out[3]) {
    out[0] = hex_digit(value >> 4);
    out[1] = hex_digit(value & 0x0F);
    out[2] = '\0';
}

int main(void) {
    uint8_t packet[] = {0xA5, 0x07, 0xFF};
    for (int i = 0; i < 3; i++) {
        char text[3];
        byte_to_hex(packet[i], text);
        printf("%s ", text);          // A5 07 FF
    }
    printf("\n");
    return 0;
}
`,
  },
]);
