import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "입력을 확인하는 넓이 계산기",
    prompt: md`
직사각형의 가로와 세로를 입력받아 넓이를 출력하는 프로그램을 완성합니다. 입력이 잘못되었으면 넓이 대신 안내문을 출력합니다.

**입력**: 정수 두 개를 표준 입력으로 받습니다. 직접 실행할 때는 **입력** 칸에 입력합니다.

**출력과 종료 코드**: 다음 규칙을 순서대로 적용합니다. 종료 코드는 \`main\`이 반환하는 값입니다.

1. 정수 두 개를 모두 읽었는지 \`scanf\`의 반환값으로 확인합니다. 모두 읽지 못했으면 \`숫자 두 개를 입력하십시오.\`를 출력하고 1을 반환합니다.
2. 두 수 가운데 0 이하인 수가 있으면 \`0보다 큰 수를 입력하십시오.\`를 출력하고 1을 반환합니다.
3. 두 수가 모두 0보다 크면 넓이를 출력하고 0을 반환합니다.
4. 50000과 60000처럼 곱한 값이 \`int\`의 범위를 넘을 때도 정확한 넓이를 출력합니다.

| 입력 | 출력 | 종료 코드 |
| --- | --- | ---: |
| \`4 5\` | \`넓이 20\` | 0 |
| \`4 다섯\` | \`숫자 두 개를 입력하십시오.\` | 1 |
| \`4 -5\` | \`0보다 큰 수를 입력하십시오.\` | 1 |
`,
    stdin: "4 5",
    starter: c`
#include <stdio.h>

int main(void) {
    int width = 0, height = 0;
    // TODO: 두 수를 모두 읽지 못했으면 안내문을 출력하고 1을 반환합니다.
    scanf("%d %d", &width, &height);

    // TODO: 0 이하인 수가 있으면 안내문을 출력하고 1을 반환합니다.

    // TODO: 곱한 값이 int의 범위를 넘어도 정확하게 계산합니다.
    printf("넓이 %d\n", width * height);
    return 0;
}
`,
    tests: c`
TEST("두 수를 읽어 넓이를 출력한다") {
    CHECK_OUTPUT(RUN_MAIN("4 5\n"), "넓이 20\n", "4 5를 입력한 출력");
    CHECK_EQ(EXIT_CODE(), 0, "4 5를 입력한 종료 코드");
    CHECK_OUTPUT(RUN_MAIN("7\n1\n"), "넓이 7\n", "7과 1을 두 줄에 입력한 출력");
    CHECK_OUTPUT(RUN_MAIN("1 1\n"), "넓이 1\n", "1 1을 입력한 출력");
}

TEST("숫자 두 개를 읽지 못하면 안내문을 출력하고 종료 코드 1로 끝난다") {
    CHECK_OUTPUT(RUN_MAIN("4 다섯\n"), "숫자 두 개를 입력하십시오.\n", "4 다섯을 입력한 출력");
    CHECK_EQ(EXIT_CODE(), 1, "4 다섯을 입력한 종료 코드");
    CHECK_OUTPUT(RUN_MAIN("4\n"), "숫자 두 개를 입력하십시오.\n", "4만 입력한 출력");
    CHECK_EQ(EXIT_CODE(), 1, "4만 입력한 종료 코드");
}

TEST("0 이하인 수가 있으면 안내문을 출력하고 종료 코드 1로 끝난다") {
    CHECK_OUTPUT(RUN_MAIN("4 -5\n"), "0보다 큰 수를 입력하십시오.\n", "4 -5를 입력한 출력");
    CHECK_EQ(EXIT_CODE(), 1, "4 -5를 입력한 종료 코드");
    CHECK_OUTPUT(RUN_MAIN("0 5\n"), "0보다 큰 수를 입력하십시오.\n", "0 5를 입력한 출력");
    CHECK_OUTPUT(RUN_MAIN("5 0\n"), "0보다 큰 수를 입력하십시오.\n", "5 0을 입력한 출력");
}

TEST("넓이가 int의 범위를 넘어도 정확하게 출력한다") {
    CHECK_OUTPUT(RUN_MAIN("50000 60000\n"), "넓이 3000000000\n", "50000 60000을 입력한 출력");
}
`,
    hints: [
      "먼저 `scanf`의 반환값을 확인하고, 다음으로 두 수가 0보다 큰지 확인한 뒤, 마지막에 넓이를 계산합니다. 잘못된 입력이면 안내문을 출력하고 바로 `return 1;`을 실행합니다. 그러면 프로그램이 끝나므로 뒤의 계산을 실행하지 않습니다.",
      "`scanf(\"%d %d\", &width, &height)`는 두 수를 모두 저장했을 때만 2를 반환합니다. 하나만 저장하면 1, 처음부터 숫자가 아니면 0을 반환합니다. 넓이는 곱하기 전에 한쪽을 `long long`으로 변환해야 합니다. 곱한 뒤에 변환하면 이미 `int`의 범위를 넘은 값을 변환하게 됩니다.",
      "읽은 개수는 `if (scanf(\"%d %d\", &width, &height) != 2) { … return 1; }`로 확인합니다. 범위는 `if (width <= 0 || height <= 0) { … return 1; }`로 확인합니다. 넓이는 `printf(\"넓이 %lld\\n\", (long long)width * height);`로 출력합니다.",
    ],
    solution: c`
#include <stdio.h>

int main(void) {
    int width = 0, height = 0;
    if (scanf("%d %d", &width, &height) != 2) {
        printf("숫자 두 개를 입력하십시오.\n");
        return 1;
    }
    if (width <= 0 || height <= 0) {
        printf("0보다 큰 수를 입력하십시오.\n");
        return 1;
    }
    printf("넓이 %lld\n", (long long)width * height);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "점수를 끝까지 읽어 정리하기",
    prompt: md`
정수 점수를 입력이 끝날 때까지 읽어 개수, 평균, 최댓값을 출력하는 프로그램을 완성합니다.

**입력**: 정수 점수를 표준 입력으로 받습니다. 점수는 공백이나 줄바꿈으로 구분하며, 몇 개가 입력될지는 정해져 있지 않습니다.

**출력**: 점수의 개수, 소수점 아래 두 자리까지 나타낸 평균, 최댓값을 한 줄에 하나씩 출력합니다. 출력하는 코드는 시작 코드에 있습니다. 입력이 \`80 95 60\`이면 다음과 같이 출력합니다.

\`\`\`text
개수 3
평균 78.33
최댓값 95
\`\`\`

1. 숫자가 아닌 문자를 만나면 읽기를 멈추고, 그때까지 읽은 점수로 계산합니다. 입력이 \`10 20 결석 90\`이면 10과 20만 계산합니다.
2. 읽은 점수가 하나도 없으면 \`입력이 없습니다.\`만 출력하고 1을 반환합니다.
3. 음수도 올바른 점수로 계산합니다. 입력이 \`-5 -2 -9\`이면 최댓값은 -2입니다.
`,
    stdin: "80 95 60",
    starter: c`
#include <stdio.h>

int main(void) {
    int count = 0, best = 0;
    double sum = 0;
    int score;
    // TODO: 점수를 하나 읽을 때마다 count, sum, best의 값을 바꿉니다.

    // TODO: 점수를 하나도 읽지 못했으면 안내문을 출력하고 1을 반환합니다.

    printf("개수 %d\n", count);
    printf("평균 %.2f\n", sum / count);
    printf("최댓값 %d\n", best);
    return 0;
}
`,
    tests: c`
TEST("점수를 끝까지 읽어 개수, 평균, 최댓값을 출력한다") {
    CHECK_OUTPUT(RUN_MAIN("80 95 60\n"), "개수 3\n평균 78.33\n최댓값 95\n", "80 95 60을 입력한 출력");
    CHECK_OUTPUT(RUN_MAIN("70\n65\n90\n85\n"), "개수 4\n평균 77.50\n최댓값 90\n", "네 줄로 입력한 출력");
}

TEST("음수만 있어도 최댓값이 맞다") {
    CHECK_OUTPUT(RUN_MAIN("-5 -2 -9\n"), "개수 3\n평균 -5.33\n최댓값 -2\n", "-5 -2 -9를 입력한 출력");
    CHECK_OUTPUT(RUN_MAIN("-7\n"), "개수 1\n평균 -7.00\n최댓값 -7\n", "-7만 입력한 출력");
}

TEST("숫자가 아닌 문자를 만나면 읽기를 멈춘다") {
    CHECK_OUTPUT(RUN_MAIN("10 20 결석 90\n"), "개수 2\n평균 15.00\n최댓값 20\n", "10 20 결석 90을 입력한 출력");
}

TEST("읽은 점수가 없으면 안내문을 출력하고 종료 코드 1로 끝난다") {
    CHECK_OUTPUT(RUN_MAIN(""), "입력이 없습니다.\n", "아무것도 입력하지 않은 출력");
    CHECK_EQ(EXIT_CODE(), 1, "아무것도 입력하지 않은 종료 코드");
    CHECK_OUTPUT(RUN_MAIN("결석\n"), "입력이 없습니다.\n", "결석을 입력한 출력");
}
`,
    hints: [
      "먼저 점수를 읽는 반복문을 작성합니다. 조건을 `scanf(\"%d\", &score) == 1`로 작성하면 점수를 읽는 동안에만 반복합니다. 반복할 때마다 개수를 1 늘리고, 합에 점수를 더하고, 점수를 최댓값과 비교합니다.",
      "음수만 입력되면 어떤 점수도 0보다 크지 않으므로, `best`가 초깃값 0에서 바뀌지 않습니다. 첫 점수는 비교하지 않고 그대로 `best`에 저장합니다. 첫 점수인지는 `count`가 0인지로 알 수 있습니다. 또한 `count`가 0이면 평균을 구할 수 없으므로, 나누기 전에 확인합니다.",
      "반복문은 `while (scanf(\"%d\", &score) == 1) { … }`입니다. 그 안에 `if (count == 0 || score > best) { best = score; }`, `sum += score;`, `count++;`를 차례로 작성합니다. 반복문 다음에는 `if (count == 0) { … return 1; }`을 작성합니다.",
    ],
    solution: c`
#include <stdio.h>

int main(void) {
    int count = 0, best = 0;
    double sum = 0;
    int score;
    while (scanf("%d", &score) == 1) {
        if (count == 0 || score > best) {
            best = score;
        }
        sum += score;
        count++;
    }

    if (count == 0) {
        printf("입력이 없습니다.\n");
        return 1;
    }

    printf("개수 %d\n", count);
    printf("평균 %.2f\n", sum / count);
    printf("최댓값 %d\n", best);
    return 0;
}
`,
  },
]);
