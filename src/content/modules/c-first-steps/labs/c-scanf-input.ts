import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "입력을 확인하는 넓이 계산기",
    prompt: md`
가로와 세로를 정수로 입력받아 넓이를 출력하는 프로그램을 완성합니다. 입력은 **입력** 칸에 적습니다.

| 입력 | 출력 | 종료 코드 |
| --- | --- | ---: |
| \`4 5\` | \`넓이 20\` | 0 |
| \`4 다섯\` | \`숫자 두 개를 입력하십시오.\` | 1 |
| \`4 -5\` | \`0보다 큰 수를 입력하십시오.\` | 1 |

- 숫자 두 개를 모두 읽었는지 \`scanf\`가 돌려준 개수로 확인합니다.
- 50000과 60000처럼 큰 수에서도 넓이가 맞아야 합니다.
`,
    stdin: "4 5",
    starter: c`
#include <stdio.h>

int main(void) {
    int width = 0, height = 0;
    // TODO: 두 수를 읽고, 두 개를 모두 읽지 못했으면 안내한 뒤 return 1을 합니다.
    scanf("%d %d", &width, &height);

    // TODO: 0 이하의 수가 있으면 안내한 뒤 return 1을 합니다.

    // TODO: 큰 수에서도 넘치지 않게 계산합니다.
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

TEST("숫자 두 개를 읽지 못하면 안내하고 1로 끝난다") {
    CHECK_OUTPUT(RUN_MAIN("4 다섯\n"), "숫자 두 개를 입력하십시오.\n", "4 다섯을 입력한 출력");
    CHECK_EQ(EXIT_CODE(), 1, "4 다섯을 입력한 종료 코드");
    CHECK_OUTPUT(RUN_MAIN("4\n"), "숫자 두 개를 입력하십시오.\n", "4만 입력한 출력");
    CHECK_EQ(EXIT_CODE(), 1, "4만 입력한 종료 코드");
}

TEST("0 이하의 수는 안내하고 1로 끝난다") {
    CHECK_OUTPUT(RUN_MAIN("4 -5\n"), "0보다 큰 수를 입력하십시오.\n", "4 -5를 입력한 출력");
    CHECK_EQ(EXIT_CODE(), 1, "4 -5를 입력한 종료 코드");
    CHECK_OUTPUT(RUN_MAIN("0 5\n"), "0보다 큰 수를 입력하십시오.\n", "0 5를 입력한 출력");
    CHECK_OUTPUT(RUN_MAIN("5 0\n"), "0보다 큰 수를 입력하십시오.\n", "5 0을 입력한 출력");
}

TEST("큰 수에서도 넓이가 맞다") {
    CHECK_OUTPUT(RUN_MAIN("50000 60000\n"), "넓이 3000000000\n", "50000 60000을 입력한 출력");
}
`,
    hints: [
      "입력 확인, 범위 확인, 계산의 순서로 적습니다. 문제가 있으면 안내를 출력하고 바로 `return 1;`로 끝내면 뒤의 계산을 하지 않습니다.",
      "`scanf(\"%d %d\", &width, &height)`는 둘 다 읽었을 때만 2를 돌려줍니다. 하나만 읽으면 1, 처음부터 글자면 0입니다.",
      "`if (scanf(\"%d %d\", &width, &height) != 2) { … return 1; }`, `if (width <= 0 || height <= 0) { … return 1; }`, `printf(\"넓이 %lld\\n\", (long long)width * height);`입니다.",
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
정수 점수를 입력이 끝날 때까지 읽어 개수, 평균, 최댓값을 출력합니다. 몇 개가 들어올지는 정해져 있지 않습니다.

입력이 \`80 95 60\`이면 다음과 같이 출력합니다.

\`\`\`text
개수 3
평균 78.33
최댓값 95
\`\`\`

- 숫자가 아닌 글자를 만나면 거기에서 읽기를 멈추고, 그때까지 읽은 점수로 계산합니다.
- 읽은 점수가 하나도 없으면 \`입력이 없습니다.\`만 출력하고 1을 돌려줍니다.
- 음수도 점수로 봅니다.
`,
    stdin: "80 95 60",
    starter: c`
#include <stdio.h>

int main(void) {
    int count = 0, best = 0;
    double sum = 0;
    int score;
    // TODO: 읽는 데 성공한 동안 count, sum, best를 갱신합니다.

    // TODO: 하나도 읽지 못했으면 안내하고 1을 돌려줍니다.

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

TEST("숫자가 아닌 글자에서 멈춘다") {
    CHECK_OUTPUT(RUN_MAIN("10 20 결석 90\n"), "개수 2\n평균 15.00\n최댓값 20\n", "10 20 결석 90을 입력한 출력");
}

TEST("읽은 점수가 없으면 안내하고 1로 끝난다") {
    CHECK_OUTPUT(RUN_MAIN(""), "입력이 없습니다.\n", "아무것도 입력하지 않은 출력");
    CHECK_EQ(EXIT_CODE(), 1, "아무것도 입력하지 않은 종료 코드");
    CHECK_OUTPUT(RUN_MAIN("결석\n"), "입력이 없습니다.\n", "결석을 입력한 출력");
}
`,
    hints: [
      "반복의 조건은 `scanf(\"%d\", &score) == 1`입니다. 본문에서 개수를 늘리고, 합에 더하고, 최댓값을 비교합니다.",
      "`best`를 0에서 시작하면 음수만 들어왔을 때 0이 최댓값으로 남습니다. 첫 점수는 비교하지 않고 그대로 `best`에 넣어야 합니다.",
      "`while (scanf(\"%d\", &score) == 1) { if (count == 0 || score > best) best = score; sum += score; count++; }` 다음에 `if (count == 0) { … return 1; }`를 적습니다.",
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
