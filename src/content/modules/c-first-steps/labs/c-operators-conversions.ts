import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "초를 시:분:초로 바꾸기",
    prompt: md`
초 단위의 시간 \`seconds\`(0 이상)를 받아 \`시:분:초\`로 출력하는 \`print_clock\`을 완성합니다. 자리마다 두 칸이고 앞은 0으로 채웁니다.

| \`seconds\` | 출력 |
| ---: | --- |
| 59 | \`00:00:59\` |
| 3725 | \`01:02:05\` |
| 86399 | \`23:59:59\` |

- \`print_clock\`의 중괄호 안만 채웁니다. \`seconds\`에는 값이 이미 들어 있습니다.
- 시, 분, 초를 각각 변수에 담은 뒤 한 번에 출력합니다.
`,
    starter: c`
#include <stdio.h>

void print_clock(int seconds) {
    int h = 0, m = 0, s = 0;
    // TODO: /와 %로 시, 분, 초를 구합니다.
    printf("%02d:%02d:%02d\n", h, m, s);
}

int main(void) {
    print_clock(59);      // 00:00:59
    print_clock(3725);    // 01:02:05
    print_clock(86399);   // 23:59:59
    return 0;
}
`,
    tests: c`
TEST("1분이 안 되는 시간") {
    CHECK_OUTPUT(OUTPUT_OF(print_clock(0)), "00:00:00\n", "print_clock(0)");
    CHECK_OUTPUT(OUTPUT_OF(print_clock(59)), "00:00:59\n", "print_clock(59)");
}

TEST("60초는 1분, 3600초는 1시간으로 올린다") {
    CHECK_OUTPUT(OUTPUT_OF(print_clock(60)), "00:01:00\n", "print_clock(60)");
    CHECK_OUTPUT(OUTPUT_OF(print_clock(3600)), "01:00:00\n", "print_clock(3600)");
}

TEST("시, 분, 초가 모두 있는 시간") {
    CHECK_OUTPUT(OUTPUT_OF(print_clock(3725)), "01:02:05\n", "print_clock(3725)");
    CHECK_OUTPUT(OUTPUT_OF(print_clock(86399)), "23:59:59\n", "print_clock(86399)");
}

TEST("하루가 넘으면 시간이 24 이상이 된다") {
    CHECK_OUTPUT(OUTPUT_OF(print_clock(90061)), "25:01:01\n", "print_clock(90061)");
}
`,
    hints: [
      "큰 단위부터 구합니다. 한 시간은 3600초이므로 시간은 `seconds`를 3600으로 나눈 몫입니다.",
      "분은 한 시간이 안 되는 초(`seconds % 3600`)에서 구해야 합니다. `seconds / 60`은 전체 시간을 분으로 바꾼 값이라 60을 넘습니다.",
      "`h = seconds / 3600; m = seconds % 3600 / 60; s = seconds % 60;`입니다.",
    ],
    solution: c`
#include <stdio.h>

void print_clock(int seconds) {
    int h = seconds / 3600;
    int m = seconds % 3600 / 60;
    int s = seconds % 60;
    printf("%02d:%02d:%02d\n", h, m, s);
}

int main(void) {
    print_clock(59);      // 00:00:59
    print_clock(3725);    // 01:02:05
    print_clock(86399);   // 23:59:59
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "잘리고 넘치는 계산 고치기",
    prompt: md`
아래 세 함수는 식의 모양은 맞지만 결과가 틀립니다. 식을 고칩니다. \`return\` 뒤의 값이 함수의 결과입니다.

| 함수 | 결과 | 예 |
| --- | --- | --- |
| \`to_celsius(f)\` | 화씨를 섭씨로 바꾼 값 | \`to_celsius(212)\` → 100.0 |
| \`average(total, count)\` | 소수점까지 구한 평균 | \`average(7, 2)\` → 3.5 |
| \`percent(part, whole)\` | 백분율의 정수 부분 | \`percent(1, 3)\` → 33 |

- \`percent\`는 30,000,000명 가운데 24,000,000명처럼 큰 수에서도 80을 돌려주어야 합니다.
- \`whole\`과 \`count\`는 0이 아닙니다.
`,
    starter: c`
#include <stdio.h>

double to_celsius(double f) {
    // TODO: 나눗셈이 0이 되지 않게 고칩니다.
    return 5 / 9 * (f - 32);
}

double average(int total, int count) {
    // TODO: 소수점 아래를 남깁니다.
    return total / count;
}

int percent(int part, int whole) {
    // TODO: 먼저 곱하고 나중에 나눕니다. 곱한 값이 int를 넘을 수 있습니다.
    return part / whole * 100;
}

int main(void) {
    printf("%.1f\n", to_celsius(212));               // 100.0
    printf("%.1f\n", average(7, 2));                 // 3.5
    printf("%d\n", percent(1, 3));                   // 33
    printf("%d\n", percent(24000000, 30000000));     // 80
    return 0;
}
`,
    tests: c`
TEST("to_celsius: 화씨를 섭씨로 바꾼다") {
    CHECK_NEAR(to_celsius(212), 100.0, 0.001, "to_celsius(212)");
    CHECK_NEAR(to_celsius(32), 0.0, 0.001, "to_celsius(32)");
    CHECK_NEAR(to_celsius(98.6), 37.0, 0.001, "to_celsius(98.6)");
}

TEST("average: 소수점 아래를 남긴다") {
    CHECK_NEAR(average(7, 2), 3.5, 0.001, "average(7, 2)");
    CHECK_NEAR(average(1, 3), 0.3333, 0.001, "average(1, 3)");
    CHECK_NEAR(average(-5, 2), -2.5, 0.001, "average(-5, 2)");
}

TEST("percent: 백분율의 소수점 아래를 버린다") {
    CHECK_EQ(percent(1, 3), 33, "percent(1, 3)");
    CHECK_EQ(percent(2, 3), 66, "percent(2, 3)");
    CHECK_EQ(percent(5, 5), 100, "percent(5, 5)");
    CHECK_EQ(percent(0, 7), 0, "percent(0, 7)");
}

TEST("percent: 곱한 값이 int를 넘어도 맞다") {
    CHECK_EQ(percent(24000000, 30000000), 80, "percent(24000000, 30000000)");
    CHECK_EQ(percent(2000000000, 2100000000), 95, "percent(2000000000, 2100000000)");
}
`,
    hints: [
      "식에서 가장 먼저 계산되는 두 값의 자료형을 봅니다. 둘 다 정수면 그 자리에서 소수점 아래가 사라집니다.",
      "`percent`는 `part * 100`을 먼저 해야 합니다. 그런데 24,000,000에 100을 곱하면 `int`의 최댓값인 약 21억을 넘습니다.",
      "`5.0 / 9 * (f - 32)`, `(double)total / count`, `(int)((long long)part * 100 / whole)`로 고칩니다.",
    ],
    solution: c`
#include <stdio.h>

double to_celsius(double f) {
    return 5.0 / 9 * (f - 32);
}

double average(int total, int count) {
    return (double)total / count;
}

int percent(int part, int whole) {
    return (int)((long long)part * 100 / whole);
}

int main(void) {
    printf("%.1f\n", to_celsius(212));               // 100.0
    printf("%.1f\n", average(7, 2));                 // 3.5
    printf("%d\n", percent(1, 3));                   // 33
    printf("%d\n", percent(24000000, 30000000));     // 80
    return 0;
}
`,
  },
]);
