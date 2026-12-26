import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "초를 시:분:초로 바꾸기",
    prompt: md`
초 단위의 시간을 \`시:분:초\` 형식으로 출력하는 함수 \`print_clock\`을 완성합니다.

\`main\`에 있는 \`print_clock(59);\`는 이 함수를 호출하는 문장입니다. 호출하면 변수 \`seconds\`에 59가 저장되고, \`print_clock\`의 중괄호 안에 있는 문장이 실행됩니다. 함수를 직접 만드는 방법은 [[lesson:c-functions-scope]]에서 배웁니다. 여기서는 \`print_clock\`의 중괄호 안만 작성합니다.

- **전달받는 값**: \`seconds\`. 초 단위의 시간이며 0 이상의 정수입니다.
- **출력**: \`시:분:초\` 한 줄

**규칙**

1. 1시간은 3600초, 1분은 60초입니다. 시, 분, 초를 구해 각각 변수 \`h\`, \`m\`, \`s\`에 저장합니다.
2. 시, 분, 초를 두 자리로 출력하고, 한 자리 수이면 앞에 0을 채웁니다. 시작 코드의 \`%02d\`가 이 형식의 서식 지정자이므로 \`printf\` 줄은 고치지 않습니다.
3. 24시간을 넘어도 날짜로 바꾸지 않습니다. 90061초는 \`25:01:01\`로 출력합니다.

| \`seconds\` | 출력 |
| ---: | --- |
| 59 | \`00:00:59\` |
| 3725 | \`01:02:05\` |
| 86399 | \`23:59:59\` |
`,
    starter: c`
#include <stdio.h>

void print_clock(int seconds) {
    int h = 0, m = 0, s = 0;
    // TODO: /와 %를 사용해 시, 분, 초를 구하고 h, m, s에 저장합니다.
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
TEST("1분보다 짧은 시간은 초 자리에만 나온다") {
    CHECK_OUTPUT(OUTPUT_OF(print_clock(0)), "00:00:00\n", "print_clock(0)");
    CHECK_OUTPUT(OUTPUT_OF(print_clock(59)), "00:00:59\n", "print_clock(59)");
}

TEST("60초는 1분, 3600초는 1시간으로 바꾼다") {
    CHECK_OUTPUT(OUTPUT_OF(print_clock(60)), "00:01:00\n", "print_clock(60)");
    CHECK_OUTPUT(OUTPUT_OF(print_clock(3600)), "01:00:00\n", "print_clock(3600)");
}

TEST("시, 분, 초를 모두 맞게 구한다") {
    CHECK_OUTPUT(OUTPUT_OF(print_clock(3725)), "01:02:05\n", "print_clock(3725)");
    CHECK_OUTPUT(OUTPUT_OF(print_clock(86399)), "23:59:59\n", "print_clock(86399)");
}

TEST("24시간을 넘어도 시 자리에 그대로 출력한다") {
    CHECK_OUTPUT(OUTPUT_OF(print_clock(90061)), "25:01:01\n", "print_clock(90061)");
}
`,
    hints: [
      "큰 단위부터 시, 분, 초의 순서로 구합니다. 1시간은 3600초이므로 시는 `seconds`를 3600으로 나눈 몫입니다. 분은 시를 뺀 나머지 초에서 구하고, 초는 60으로 나눈 나머지로 구합니다.",
      "분을 `seconds / 60`으로 구하면 전체 시간을 분으로 바꾼 값이 되어 60을 넘을 수 있습니다. 3725초라면 2가 아니라 62가 나옵니다. 먼저 `seconds % 3600`으로 1시간이 안 되는 초만 남긴 뒤 60으로 나눕니다.",
      "TODO 주석 아래에 `h = seconds / 3600;`, `m = seconds % 3600 / 60;`, `s = seconds % 60;`을 작성합니다.",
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
    title: "소수점 아래가 사라지거나 범위를 넘는 계산 고치기",
    prompt: md`
수학의 식으로는 맞지만 C에서 계산하면 틀린 결과가 나오는 함수 세 개를 고칩니다. 각 함수에서 \`return\` 뒤에 있는 식만 바꿉니다.

\`return\`은 뒤에 있는 식의 값을 함수의 결과로 전달하는 문장입니다. 이처럼 결과를 전달하는 것을 **반환한다**고 합니다. \`average(7, 2)\`를 호출하면 \`total\`에 7, \`count\`에 2가 저장되고, \`return\` 뒤의 식을 계산한 값이 반환됩니다.

| 함수 | 전달받는 값 | 반환하는 값 | 예 |
| --- | --- | --- | --- |
| \`to_celsius(f)\` | 화씨온도 \`f\` | 섭씨온도 | \`to_celsius(212)\` → 100.0 |
| \`average(total, count)\` | 합계 \`total\`, 개수 \`count\` | 소수점 아래까지 구한 평균 | \`average(7, 2)\` → 3.5 |
| \`percent(part, whole)\` | 부분 \`part\`, 전체 \`whole\` | 부분이 전체의 몇 %인지 나타내는 정수 | \`percent(1, 3)\` → 33 |

**규칙**

1. 섭씨온도는 화씨온도에서 32를 빼고 9분의 5를 곱한 값입니다.
2. \`percent\`는 소수점 아래를 반올림하지 않고 버립니다. 2는 3의 66.6…%이므로 \`percent(2, 3)\`은 66입니다.
3. \`percent\`는 30,000,000명 가운데 24,000,000명처럼 큰 수에서도 80을 반환해야 합니다.
4. \`count\`와 \`whole\`에는 0이 전달되지 않습니다.
`,
    starter: c`
#include <stdio.h>

double to_celsius(double f) {
    // TODO: 5 / 9가 0이 되지 않게 식을 고칩니다.
    return 5 / 9 * (f - 32);
}

double average(int total, int count) {
    // TODO: 평균의 소수점 아래가 사라지지 않게 식을 고칩니다.
    return total / count;
}

int percent(int part, int whole) {
    // TODO: 100을 먼저 곱하고 나중에 나눕니다. 곱한 값은 int의
    // 범위를 넘을 수 있습니다.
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

TEST("percent: 곱한 값이 int의 범위를 넘어도 맞게 계산한다") {
    CHECK_EQ(percent(24000000, 30000000), 80, "percent(24000000, 30000000)");
    CHECK_EQ(percent(2000000000, 2100000000), 95, "percent(2000000000, 2100000000)");
}
`,
    hints: [
      "각 식에서 가장 먼저 계산하는 연산자를 찾고, 그 양쪽 값의 자료형을 확인합니다. 둘 다 정수인 나눗셈이면 거기서 소수점 아래가 사라집니다. `to_celsius`와 `average`는 나누기 전에 한쪽을 실수로 바꿉니다.",
      "`percent`에서 `part / whole`을 먼저 계산하면 거의 언제나 0이 됩니다. `part * 100`을 먼저 계산해야 합니다. 그런데 24,000,000에 100을 곱하면 24억이 되어 `int`의 최댓값인 약 21억을 넘습니다. 곱하기 전에 `part`를 `long long`으로 바꿉니다.",
      "`return` 뒤의 식을 `to_celsius`는 `5.0 / 9 * (f - 32)`, `average`는 `(double)total / count`로 바꿉니다. `percent`는 `(int)((long long)part * 100 / whole)`로 바꿉니다. 맨 앞의 `(int)`는 계산이 끝난 값을 `int`로 바꾸는 캐스트입니다.",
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
