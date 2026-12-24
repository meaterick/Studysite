import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "실행 인자로 받은 수 더하기",
    prompt: md`
실행할 때 적은 수를 모두 더해 출력하는 프로그램을 완성합니다. 편집기 아래의 **실행 인자** 칸을 표처럼 바꾸어 가며 확인합니다.

| 실행 인자 | 화면 출력 | 종료 코드 |
| --- | --- | --- |
| \`3 -5 10\` | \`합계 8\` | 0 |
| 없음 | \`사용법: sum 수 ...\` | 1 |
| \`3 x 10\` | \`숫자가 아닙니다: x\` | 1 |

숫자가 아닌 글을 만나면 합계는 출력하지 않습니다.
`,
    args: "3 -5 10",
    starter: c`
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    // TODO: 인자가 없으면 사용법을 알립니다.
    long sum = 0;
    // TODO: argv[1]부터 strtol로 읽어 더합니다.
    printf("합계 %ld\n", sum);
    return 0;
}
`,
    tests: c`
TEST("받은 수를 모두 더한다") {
    CHECK_OUTPUT(RUN_ARGS("", "3", "-5", "10"), "합계 8", "3 -5 10");
    CHECK_EQ(EXIT_CODE(), 0, "종료 코드");
    CHECK_OUTPUT(RUN_ARGS("", "42"), "합계 42", "하나만 적었을 때");
}

TEST("인자가 없으면 사용법을 알리고 1로 끝난다") {
    CHECK_OUTPUT(RUN_MAIN(""), "사용법: sum 수 ...", "인자가 없을 때");
    CHECK_EQ(EXIT_CODE(), 1, "종료 코드");
}

TEST("숫자가 아닌 글을 알리고 1로 끝난다") {
    CHECK_OUTPUT(RUN_ARGS("", "3", "x", "10"), "숫자가 아닙니다: x", "3 x 10");
    CHECK_EQ(EXIT_CODE(), 1, "종료 코드");
    CHECK_OUTPUT(RUN_ARGS("", "12kg"), "숫자가 아닙니다: 12kg", "숫자 뒤에 글이 있을 때");
}
`,
    hints: [
      "`argc`는 프로그램 이름까지 센 수이므로 인자가 없으면 1입니다. 반복은 `i = 1`에서 시작합니다.",
      "숫자인지는 `end`로 확인합니다. 하나도 읽지 못했거나(`end == argv[i]`) 남은 글이 있으면(`*end != '\\0'`) 숫자가 아닙니다. 이때 `return 1;`로 끝내야 합계가 출력되지 않습니다.",
      "`if (argc < 2) { printf(\"사용법: sum 수 ...\\n\"); return 1; }`를 넣고, 반복 안에서 `char *end; long value = strtol(argv[i], &end, 10);`을 확인한 뒤 더합니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    if (argc < 2) {
        printf("사용법: sum 수 ...\n");
        return 1;
    }
    long sum = 0;
    for (int i = 1; i < argc; i++) {
        char *end;
        long value = strtol(argv[i], &end, 10);
        if (end == argv[i] || *end != '\0') {
            printf("숫자가 아닙니다: %s\n", argv[i]);
            return 1;
        }
        sum += value;
    }
    printf("합계 %ld\n", sum);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "낱말을 하나씩 꺼내기",
    prompt: md`
글에서 빈칸으로 나뉜 낱말을 앞에서부터 하나씩 꺼내는 \`next_word\`를 완성합니다. 부를 때마다 호출한 쪽의 포인터가 꺼낸 낱말 뒤로 옮겨 갑니다.

- 앞의 빈칸을 건너뛰고 낱말을 \`word\`에 쓴 뒤 \`true\`를 돌려줍니다.
- 남은 낱말이 없으면 \`false\`를 돌려주고 \`word\`는 바꾸지 않습니다.
- 낱말이 \`word\`(\`size\`바이트)보다 길면 들어가는 만큼만 쓰되, 포인터는 낱말 끝까지 옮깁니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool next_word(const char **cursor, char word[], size_t size) {
    const char *p = *cursor;
    // TODO: 빈칸을 건너뛰고, 낱말의 길이를 세고, 호출한 쪽의 포인터를 옮깁니다.
    return false;
}

int main(void) {
    const char *line = "  add  milk 2500 ";
    char word[16];
    while (next_word(&line, word, sizeof(word))) {
        printf("[%s]\n", word);    // [add] [milk] [2500]
    }
    printf("남은 글 [%s]\n", line);    // 남은 글 []
    return 0;
}
`,
    tests: c`
TEST("낱말을 차례로 꺼낸다") {
    const char *line = "  add  milk 2500 ";
    char word[16] = "";
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "첫 번째로 부른 결과");
    CHECK_STR(word, "add", "첫 번째 낱말");
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "두 번째로 부른 결과");
    CHECK_STR(word, "milk", "두 번째 낱말");
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "세 번째로 부른 결과");
    CHECK_STR(word, "2500", "세 번째 낱말");
    CHECK_EQ(next_word(&line, word, sizeof(word)), false, "남은 낱말이 없을 때");
    CHECK_STR(word, "2500", "false일 때 word에 남은 글");
}

TEST("포인터는 꺼낸 낱말 바로 뒤로 간다") {
    const char *line = "go home";
    char word[16] = "";
    next_word(&line, word, sizeof(word));
    CHECK_STR(line, " home", "한 번 부른 뒤 남은 글");
}

TEST("빈 글과 빈칸뿐인 글") {
    const char *line = "", *spaces = "   ";
    char word[16] = "";
    CHECK_EQ(next_word(&line, word, sizeof(word)), false, "빈 글");
    CHECK_EQ(next_word(&spaces, word, sizeof(word)), false, "빈칸뿐인 글");
}

TEST("긴 낱말은 잘라 쓰고 끝까지 건너뛴다") {
    const char *line = "strawberry jam";
    char word[6] = "";
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "긴 낱말을 꺼낸 결과");
    CHECK_STR(word, "straw", "6바이트에 쓴 글");
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "그다음 결과");
    CHECK_STR(word, "jam", "그다음 낱말");
}
`,
    hints: [
      "지역 변수 `p`로 읽어 나가고, 다 읽은 뒤 `*cursor`에 새 자리를 넣습니다. 반복은 두 번입니다. 빈칸을 건너뛰는 반복과 낱말의 길이를 세는 반복입니다.",
      "낱말은 빈칸이나 끝 표시에서 끝납니다. 끝 표시를 확인하지 않으면 마지막 낱말에서 글을 벗어납니다. `cursor = p + length;`는 복사본만 바꾸므로 `*cursor`에 넣어야 합니다.",
      "`while (*p == ' ') p++; size_t length = 0; while (p[length] != ' ' && p[length] != '\\0') length++; *cursor = p + length;` 다음에 `length`가 0이면 `false`, 아니면 `snprintf(word, size, \"%.*s\", (int)length, p);`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

bool next_word(const char **cursor, char word[], size_t size) {
    const char *p = *cursor;
    while (*p == ' ') {
        p++;
    }
    size_t length = 0;
    while (p[length] != ' ' && p[length] != '\0') {
        length++;
    }
    *cursor = p + length;
    if (length == 0) {
        return false;
    }
    snprintf(word, size, "%.*s", (int)length, p);
    return true;
}

int main(void) {
    const char *line = "  add  milk 2500 ";
    char word[16];
    while (next_word(&line, word, sizeof(word))) {
        printf("[%s]\n", word);    // [add] [milk] [2500]
    }
    printf("남은 글 [%s]\n", line);    // 남은 글 []
    return 0;
}
`,
  },
]);
