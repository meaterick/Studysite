import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "센서 값 배열에서 최댓값과 평균 구하기",
    prompt: md`
온도 센서가 잰 정수 값들이 배열에 들어 있습니다. 배열을 읽어 결과를 돌려주는 세 함수를 완성합니다. 배열은 자기 길이를 모르므로 칸 수 \`count\`(1 이상)를 함께 받습니다.

| 함수 | 돌려주는 값 | \`{21, 35, 18, 27}\`의 결과 |
| --- | --- | --- |
| \`max_of\` | 가장 큰 값 | 35 |
| \`average_of\` | 평균에서 소수점 아래를 버린 값 | 25 |
| \`count_over\` | \`limit\`보다 큰 값의 개수 | \`limit\`이 20이면 3 |
`,
    starter: c`
#include <stdio.h>

int max_of(const int values[], int count) {
    // TODO: 가장 큰 값을 찾아 돌려줍니다.
    return 0;
}

int average_of(const int values[], int count) {
    // TODO: 모두 더해 칸 수로 나눈 값을 돌려줍니다.
    return 0;
}

int count_over(const int values[], int count, int limit) {
    // TODO: limit보다 큰 값이 몇 개인지 세어 돌려줍니다.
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

TEST("count로 받은 칸까지만 읽는다") {
    int v[] = {4, 2, 100};
    CHECK_EQ(max_of(v, 2), 4, "max_of({4, 2, 100}, 2)");
    CHECK_EQ(average_of(v, 2), 3, "average_of({4, 2, 100}, 2)");
    CHECK_EQ(count_over(v, 2, 3), 1, "count_over({4, 2, 100}, 2, 3)");
}
`,
    hints: [
      "세 함수 모두 배열을 한 번 훑습니다. `for (int i = 0; i < count; i++)`로 쓰면 0번부터 `count - 1`번 칸까지 읽습니다. 결과를 모을 변수는 반복문 앞에서 선언하고 처음 값을 정합니다.",
      "`max_of`의 처음 값을 0으로 두면 값이 모두 음수일 때 0이 남습니다. 배열의 첫 값 `values[0]`에서 시작해 더 큰 값이 나올 때만 바꿉니다.",
      "`average_of`는 `total += values[i];`로 모두 더한 뒤 `return total / count;`로 나눕니다. `count_over`는 `if (values[i] > limit) found++;`로 셉니다.",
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
    title: "바이트를 16진수 글자로 바꾸기",
    prompt: md`
펌웨어는 통신으로 주고받은 바이트를 16진수로 적어 문제를 찾습니다. \`0xA5\`를 문자열 \`"A5"\`로 바꾸는 두 함수를 완성합니다.

1. \`hex_digit(nibble)\`: 0~15를 글자 하나로 바꿉니다. 0~9는 \`'0'\`~\`'9'\`, 10~15는 \`'A'\`~\`'F'\`입니다.
2. \`byte_to_hex(value, out)\`: \`out[0]\`에 위쪽 4비트의 글자, \`out[1]\`에 아래쪽 4비트의 글자, \`out[2]\`에 문자열의 끝 \`'\0'\`을 넣습니다.

글자는 정수로 저장되고 숫자와 영문자의 코드는 차례로 이어집니다. 그래서 \`'0' + 3\`은 \`'3'\`, \`'A' + 2\`는 \`'C'\`입니다. 정수와 달리 배열은 함수에서 값을 바꾸면 호출한 쪽의 배열이 바뀝니다. 그 까닭은 다음 레슨에서 다룹니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>

char hex_digit(uint8_t nibble) {
    // TODO: 0~9와 10~15를 나누어 알맞은 글자를 돌려줍니다.
    return '?';
}

void byte_to_hex(uint8_t value, char out[3]) {
    // TODO: 위쪽 4비트, 아래쪽 4비트, 문자열의 끝을 차례로 넣습니다.
    out[0] = '?';
    out[1] = '\0';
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
    tests: c`
TEST("hex_digit: 0은 '0', 9는 '9'") {
    CHECK_EQ(hex_digit(0), '0', "hex_digit(0)의 글자 코드('0'은 48)");
    CHECK_EQ(hex_digit(9), '9', "hex_digit(9)의 글자 코드('9'는 57)");
}

TEST("hex_digit: 10은 'A', 15는 'F'") {
    CHECK_EQ(hex_digit(10), 'A', "hex_digit(10)의 글자 코드('A'는 65)");
    CHECK_EQ(hex_digit(15), 'F', "hex_digit(15)의 글자 코드('F'는 70)");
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

TEST("byte_to_hex: out[2]에 끝 표시를 넣고 그 뒤는 건드리지 않는다") {
    char out[5] = {'x', 'x', 'x', 'x', 'x'};
    byte_to_hex(0x12, out);
    CHECK_EQ(out[2], 0, "out[2]");
    CHECK(out[3] == 'x' && out[4] == 'x', "out은 3칸짜리 배열입니다. out[3]이나 out[4]에 값을 썼습니다.");
}
`,
    hints: [
      "위쪽 4비트는 오른쪽으로 4칸 시프트하면 남고, 아래쪽 4비트는 `0x0F`와 AND하면 남습니다.",
      "10~15를 글자로 바꿀 때는 `'A'`에 `nibble - 10`을 더합니다. 10이면 `'A' + 0`입니다.",
      "`out[0] = hex_digit(value >> 4);`, `out[1] = hex_digit(value & 0x0F);`, `out[2] = '\\0';`입니다.",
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
