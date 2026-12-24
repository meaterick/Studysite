import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "숫자만 받아들이기",
    prompt: md`
글로 적힌 개수를 정수로 바꾸는 \`parse_count\`를 완성합니다. 옳은 개수는 **0 이상 1000 이하**이고, 그 밖의 글은 모두 −1을 돌려줍니다.

\`\`\`text
"42" → 42    "0" → 0    "42개" → -1    "abc" → -1    "" → -1    "1001" → -1
\`\`\`

\`strtol\`이 숫자를 읽었는지, 끝까지 읽었는지, 범위 안인지를 차례로 확인합니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

int parse_count(const char text[]) {
    char *end;
    long value = strtol(text, &end, 10);
    // TODO: 숫자로만 된 글인지, 0 이상 1000 이하인지 확인합니다.
    return value;
}

int main(void) {
    printf("%d\n", parse_count("42"));       // 42
    printf("%d\n", parse_count("42개"));     // -1
    printf("%d\n", parse_count("abc"));      // -1
    printf("%d\n", parse_count("1001"));     // -1
    return 0;
}
`,
    tests: c`
TEST("0부터 1000까지의 수") {
    CHECK_EQ(parse_count("42"), 42, "parse_count(\"42\")");
    CHECK_EQ(parse_count("0"), 0, "parse_count(\"0\")");
    CHECK_EQ(parse_count("1000"), 1000, "parse_count(\"1000\")");
}

TEST("숫자를 하나도 읽지 못한 글은 -1") {
    CHECK_EQ(parse_count("abc"), -1, "parse_count(\"abc\")");
    CHECK_EQ(parse_count(""), -1, "parse_count(\"\")");
}

TEST("숫자 뒤에 다른 글이 있으면 -1") {
    CHECK_EQ(parse_count("42개"), -1, "parse_count(\"42개\")");
    CHECK_EQ(parse_count("4 2"), -1, "parse_count(\"4 2\")");
    CHECK_EQ(parse_count("3.5"), -1, "parse_count(\"3.5\")");
}

TEST("범위를 벗어난 수는 -1") {
    CHECK_EQ(parse_count("1001"), -1, "parse_count(\"1001\")");
    CHECK_EQ(parse_count("-5"), -1, "parse_count(\"-5\")");
    CHECK_EQ(parse_count("99999999999"), -1, "parse_count(\"99999999999\")");
}
`,
    hints: [
      "확인할 것은 세 가지입니다. 하나라도 읽었는지(`end`와 `text`가 다른지), 남은 글이 없는지, 0~1000인지입니다.",
      "빈 문자열은 남은 글도 비어 있으므로 `end[0] == '\\0'`만으로는 걸러지지 않습니다. `end == text`인지 함께 봅니다.",
      "`if (end == text || end[0] != '\\0' || value < 0 || value > 1000) { return -1; }`을 넣습니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>

int parse_count(const char text[]) {
    char *end;
    long value = strtol(text, &end, 10);
    if (end == text || end[0] != '\0') {
        return -1;    // 숫자를 읽지 못했거나 다른 글이 남았다
    }
    if (value < 0 || value > 1000) {
        return -1;
    }
    return value;
}

int main(void) {
    printf("%d\n", parse_count("42"));       // 42
    printf("%d\n", parse_count("42개"));     // -1
    printf("%d\n", parse_count("abc"));      // -1
    printf("%d\n", parse_count("1001"));     // -1
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "장보기 목록 정리하기",
    prompt: md`
한 줄에 \`이름 개수\`를 적은 목록을 입력이 끝날 때까지 읽어 정리하는 프로그램을 완성합니다.

- 옳은 줄은 개수를 더합니다. 이름과 개수 말고 다른 글이 있거나, 개수가 없거나, 개수가 1보다 작으면 틀린 줄입니다.
- 틀린 줄은 \`2번째 줄을 읽을 수 없습니다\`처럼 줄 번호를 알리고 건너뜁니다.
- 빈 줄은 아무 말 없이 건너뜁니다. 줄 번호는 셉니다.
- 마지막에 \`품목 3개, 수량 17\`처럼 옳은 줄의 수와 개수의 합을 출력합니다.

실행 창의 **입력** 칸에 글을 바꾸어 넣으며 확인합니다.
`,
    stdin: "milk 2\nbread\negg 12\n\npear 3\n",
    starter: c`
#include <stdio.h>
#include <string.h>

int main(void) {
    char line[128];
    int number = 0, items = 0, total = 0;
    while (fgets(line, sizeof(line), stdin) != NULL) {
        number++;
        line[strcspn(line, "\n")] = '\0';
        // TODO: 빈 줄은 건너뛰고, 옳은 줄은 더하고, 틀린 줄은 알립니다.
    }
    printf("품목 %d개, 수량 %d\n", items, total);    // 품목 3개, 수량 17
    return 0;
}
`,
    tests: c`
TEST("옳은 줄을 더한다") {
    CHECK_OUTPUT(RUN_MAIN("milk 2\negg 12\n"), "품목 2개, 수량 14", "두 줄을 읽었을 때");
}

TEST("틀린 줄은 번호를 알리고 건너뛴다") {
    CHECK_OUTPUT(RUN_MAIN("milk 2\nbread\npear 3\n"), "2번째 줄을 읽을 수 없습니다\n품목 2개, 수량 5", "가운데 줄에 개수가 없을 때");
    CHECK_OUTPUT(RUN_MAIN("egg twelve\n"), "1번째 줄을 읽을 수 없습니다\n품목 0개, 수량 0", "개수가 숫자가 아닐 때");
    CHECK_OUTPUT(RUN_MAIN("x\n"), "1번째 줄을 읽을 수 없습니다\n품목 0개, 수량 0", "한 글자만 있을 때");
}

TEST("개수 뒤에 다른 글이 있거나 1보다 작으면 틀린 줄이다") {
    CHECK_OUTPUT(RUN_MAIN("egg 12 fresh\n"), "1번째 줄을 읽을 수 없습니다\n품목 0개, 수량 0", "개수 뒤에 글이 있을 때");
    CHECK_OUTPUT(RUN_MAIN("egg 0\nmilk -2\n"), "1번째 줄을 읽을 수 없습니다\n2번째 줄을 읽을 수 없습니다\n품목 0개, 수량 0", "개수가 0과 -2일 때");
}

TEST("빈 줄은 말없이 건너뛰지만 줄 번호는 센다") {
    CHECK_OUTPUT(RUN_MAIN("milk 1\n\nbread\n"), "3번째 줄을 읽을 수 없습니다\n품목 1개, 수량 1", "둘째 줄이 비었을 때");
}

TEST("입력이 없으면 0개") {
    CHECK_OUTPUT(RUN_MAIN(""), "품목 0개, 수량 0", "입력이 없을 때");
}
`,
    hints: [
      "줄마다 세 갈래로 나뉩니다. 빈 줄이면 `continue`, 옳은 줄이면 `items`와 `total`을 늘리고, 나머지는 줄 번호를 출력합니다.",
      "줄바꿈을 지운 뒤 빈 줄은 `line[0] == '\\0'`입니다. 뒤에 남은 글은 서식 끝의 `%c`로 잡습니다. 읽은 값이 정확히 두 개이고 개수가 1 이상이어야 합니다.",
      "`char name[64], extra; int count; if (sscanf(line, \"%63s %d %c\", name, &count, &extra) == 2 && count >= 1) { items++; total += count; } else { … }`입니다.",
    ],
    solution: c`
#include <stdio.h>
#include <string.h>

int main(void) {
    char line[128];
    int number = 0, items = 0, total = 0;
    while (fgets(line, sizeof(line), stdin) != NULL) {
        number++;
        line[strcspn(line, "\n")] = '\0';
        if (line[0] == '\0') {
            continue;
        }
        char name[64], extra;
        int count;
        if (sscanf(line, "%63s %d %c", name, &count, &extra) == 2 && count >= 1) {
            items++;
            total += count;
        } else {
            printf("%d번째 줄을 읽을 수 없습니다\n", number);
        }
    }
    printf("품목 %d개, 수량 %d\n", items, total);    // 품목 3개, 수량 17
    return 0;
}
`,
  },
]);
