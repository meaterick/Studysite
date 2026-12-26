import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "정수로 된 문자열만 변환하기",
    prompt: md`
문자열로 입력된 개수를 정수로 변환하는 함수 \`parse_count(text)\`를 완성합니다. 옳은 개수는 **0 이상 1000 이하**의 정수입니다.

- **전달받는 값**: \`text\` — 변환할 문자열
- **반환하는 값**: 옳은 개수이면 변환한 정수, 틀린 입력이면 -1

**규칙**

1. 숫자를 하나도 읽지 못했으면 -1을 반환합니다.
2. 숫자 뒤에 다른 문자가 남았으면 -1을 반환합니다.
3. 변환한 값이 0보다 작거나 1000보다 크면 -1을 반환합니다.
4. 위의 어느 경우도 아니면 변환한 값을 반환합니다.

다음은 전달한 문자열과 반환하는 값의 예입니다.

\`\`\`text
"42" → 42    "0" → 0    "42개" → -1    "abc" → -1    "" → -1    "1001" → -1
\`\`\`
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

int parse_count(const char text[]) {
    char *end;
    long value = strtol(text, &end, 10);
    // TODO: 문자열 전체가 변환되었는지, 값이 0 이상 1000 이하인지
    // 확인합니다.
    //       하나라도 어긋나면 -1을 반환합니다.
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

TEST("숫자를 하나도 읽지 못한 문자열은 -1") {
    CHECK_EQ(parse_count("abc"), -1, "parse_count(\"abc\")");
    CHECK_EQ(parse_count(""), -1, "parse_count(\"\")");
}

TEST("숫자 뒤에 다른 문자가 있으면 -1") {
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
      "`strtol`은 시작 코드에서 이미 호출했습니다. 그 아래에서 세 가지를 차례로 확인합니다. 숫자를 하나라도 읽었는지(`end`와 `text`가 다른지), 남은 문자가 없는지, 값이 0 이상 1000 이하인지입니다. 하나라도 어긋나면 `-1`을 반환합니다.",
      "빈 문자열 `\"\"`은 읽은 숫자도 남은 문자도 없습니다. 그래서 `end[0] == '\\0'`만 확인하면 옳은 입력으로 잘못 판정합니다. 숫자를 하나도 읽지 못한 경우인 `end == text`도 함께 확인합니다.",
      "`return value;` 앞에 조건문 두 개를 추가합니다. 첫 번째는 `if (end == text || end[0] != '\\0') { return -1; }`입니다. 두 번째는 `if (value < 0 || value > 1000) { return -1; }`입니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>

int parse_count(const char text[]) {
    char *end;
    long value = strtol(text, &end, 10);
    if (end == text || end[0] != '\0') {
        return -1;    // 숫자를 읽지 못했거나 다른 문자가 남았다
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
    title: "장보기 목록의 수량 더하기",
    prompt: md`
한 줄에 \`이름 개수\`가 하나씩 있는 장보기 목록을 읽어, 품목의 수와 수량의 합을 출력하는 프로그램을 완성합니다.

- **입력**: 한 줄에 \`milk 2\`처럼 이름과 개수가 있습니다. 줄의 수는 정해져 있지 않으며, 입력이 끝날 때까지 읽습니다.
- **출력**: 틀린 줄이 있으면 그 줄의 번호를 알립니다. 마지막에 옳은 줄의 수와 개수의 합을 출력합니다.

**규칙**

1. 이름과 1 이상의 개수만 있는 줄은 옳은 줄입니다. 품목의 수를 1 늘리고, 개수를 합계에 더합니다.
2. 개수가 없거나, 개수가 1보다 작거나, 개수 뒤에 다른 문자가 있으면 틀린 줄입니다. \`2번째 줄을 읽을 수 없습니다\`처럼 줄 번호를 출력하고, 합계에는 더하지 않습니다.
3. 빈 줄에서는 아무것도 출력하지 않습니다. 단, 줄 번호를 셀 때는 빈 줄도 포함합니다.
4. 입력이 끝나면 \`품목 3개, 수량 17\`처럼 출력합니다. 앞의 수는 옳은 줄의 수이고, 뒤의 수는 개수의 합입니다.

처음에 들어 있는 입력은 \`milk 2\`, \`bread\`, \`egg 12\`, 빈 줄, \`pear 3\`입니다. 이때의 출력은 다음과 같습니다.

\`\`\`text
2번째 줄을 읽을 수 없습니다
품목 3개, 수량 17
\`\`\`

실행 창의 **입력** 칸에서 내용을 바꾸어 가며 확인합니다.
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
        // TODO: 빈 줄이면 다음 줄을 읽습니다.
        //       옳은 줄이면 items와 total을 늘리고, 틀린 줄이면 줄
        //       번호를 출력합니다.
    }
    printf("품목 %d개, 수량 %d\n", items, total);  // 품목 3개, 수량 17
    return 0;
}
`,
    tests: c`
TEST("옳은 줄의 개수를 더한다") {
    CHECK_OUTPUT(RUN_MAIN("milk 2\negg 12\n"), "품목 2개, 수량 14", "두 줄을 읽었을 때");
}

TEST("틀린 줄은 번호를 출력하고 더하지 않는다") {
    CHECK_OUTPUT(RUN_MAIN("milk 2\nbread\npear 3\n"), "2번째 줄을 읽을 수 없습니다\n품목 2개, 수량 5", "가운데 줄에 개수가 없을 때");
    CHECK_OUTPUT(RUN_MAIN("egg twelve\n"), "1번째 줄을 읽을 수 없습니다\n품목 0개, 수량 0", "개수가 숫자가 아닐 때");
    CHECK_OUTPUT(RUN_MAIN("x\n"), "1번째 줄을 읽을 수 없습니다\n품목 0개, 수량 0", "한 문자만 있을 때");
}

TEST("개수 뒤에 다른 문자가 있거나 개수가 1보다 작으면 틀린 줄이다") {
    CHECK_OUTPUT(RUN_MAIN("egg 12 fresh\n"), "1번째 줄을 읽을 수 없습니다\n품목 0개, 수량 0", "개수 뒤에 다른 문자가 있을 때");
    CHECK_OUTPUT(RUN_MAIN("egg 0\nmilk -2\n"), "1번째 줄을 읽을 수 없습니다\n2번째 줄을 읽을 수 없습니다\n품목 0개, 수량 0", "개수가 0과 -2일 때");
}

TEST("빈 줄에서는 출력하지 않지만 줄 번호에는 포함한다") {
    CHECK_OUTPUT(RUN_MAIN("milk 1\n\nbread\n"), "3번째 줄을 읽을 수 없습니다\n품목 1개, 수량 1", "둘째 줄이 비었을 때");
}

TEST("입력이 없으면 0개") {
    CHECK_OUTPUT(RUN_MAIN(""), "품목 0개, 수량 0", "입력이 없을 때");
}
`,
    hints: [
      "읽은 줄을 세 경우로 나누어 처리합니다. 빈 줄이면 `continue`로 다음 줄을 읽습니다. 옳은 줄이면 `items`와 `total`을 늘립니다. 나머지는 틀린 줄이므로 줄 번호를 출력합니다.",
      "시작 코드에서 줄바꿈 문자를 지웠으므로, 빈 줄이면 `line[0] == '\\0'`입니다. 이름과 개수는 `sscanf`로 읽습니다. 서식 끝에 `%c`를 넣으면 개수 뒤에 남은 문자를 찾을 수 있습니다. 반환값이 정확히 2인지, 개수가 1 이상인지 모두 확인해야 합니다.",
      "변수는 `char name[64], extra;`와 `int count;`로 선언합니다. 옳은 줄의 조건은 `sscanf(line, \"%63s %d %c\", name, &count, &extra) == 2 && count >= 1`입니다. 조건이 참이면 `items++;`와 `total += count;`를 실행합니다. 거짓이면 `printf(\"%d번째 줄을 읽을 수 없습니다\\n\", number);`를 실행합니다.",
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
    printf("품목 %d개, 수량 %d\n", items, total);  // 품목 3개, 수량 17
    return 0;
}
`,
  },
]);
