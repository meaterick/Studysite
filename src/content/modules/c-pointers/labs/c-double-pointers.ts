import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "명령줄 인자로 전달받은 수 더하기",
    prompt: md`
명령줄 인자로 전달받은 정수를 모두 더해 출력하는 프로그램을 완성합니다.

**전달받는 값**

- \`argc\`: 프로그램 이름을 포함한 문자열의 개수
- \`argv\`: 각 문자열을 가리키는 포인터의 배열. 더할 수는 \`argv[1]\`부터 있습니다.

**규칙**

1. 명령줄 인자가 없으면 사용법을 출력하고 1을 반환합니다.
2. 모든 인자가 정수이면 합계를 출력하고 0을 반환합니다.
3. 정수가 아닌 인자가 있으면 그 문자열을 알리고 바로 1을 반환합니다. 이때 합계는 출력하지 않습니다.

\`main\`이 반환한 값은 프로그램의 종료 코드가 됩니다. 명령줄 인자에 따른 출력과 종료 코드는 다음과 같습니다.

| 명령줄 인자 | 화면 출력 | 종료 코드 |
| --- | --- | --- |
| \`3 -5 10\` | \`합계 8\` | 0 |
| 없음 | \`사용법: sum 수 ...\` | 1 |
| \`3 x 10\` | \`숫자가 아닙니다: x\` | 1 |

편집기 아래의 **실행 인자** 입력 칸에 표의 첫째 열에 있는 인자를 한 줄씩 입력하고 실행해 결과를 확인합니다. ‘없음’인 줄은 입력 칸을 비우고 실행합니다.
`,
    args: "3 -5 10",
    starter: c`
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    // TODO: 명령줄 인자가 없으면 사용법을 출력하고 1을 반환합니다.
    long sum = 0;
    // TODO: argv[1]부터 strtol로 변환해 더합니다. 정수가 아니면
    // 알리고 1을 반환합니다.
    printf("합계 %ld\n", sum);
    return 0;
}
`,
    tests: c`
TEST("전달받은 수를 모두 더한다") {
    CHECK_OUTPUT(RUN_ARGS("", "3", "-5", "10"), "합계 8", "3 -5 10");
    CHECK_EQ(EXIT_CODE(), 0, "종료 코드");
    CHECK_OUTPUT(RUN_ARGS("", "42"), "합계 42", "인자가 하나일 때");
}

TEST("인자가 없으면 사용법을 출력하고 1을 반환한다") {
    CHECK_OUTPUT(RUN_MAIN(""), "사용법: sum 수 ...", "인자가 없을 때");
    CHECK_EQ(EXIT_CODE(), 1, "종료 코드");
}

TEST("정수가 아닌 인자를 알리고 1을 반환한다") {
    CHECK_OUTPUT(RUN_ARGS("", "3", "x", "10"), "숫자가 아닙니다: x", "3 x 10");
    CHECK_EQ(EXIT_CODE(), 1, "종료 코드");
    CHECK_OUTPUT(RUN_ARGS("", "12kg"), "숫자가 아닙니다: 12kg", "숫자 뒤에 다른 문자가 있을 때");
}
`,
    hints: [
      "먼저 `argc`로 명령줄 인자가 있는지 확인합니다. `argc`에는 프로그램 이름도 포함되므로 인자가 없으면 1입니다. 인자가 있으면 `i = 1`부터 `argc`보다 작은 동안 반복하면서 `argv[i]`를 정수로 변환해 `sum`에 더합니다.",
      "`argv[0]`은 프로그램 이름이므로 더하지 않습니다. 정수인지는 `strtol`이 읽기를 멈춘 위치 `end`로 확인합니다. 읽은 숫자가 없거나(`end == argv[i]`) 뒤에 다른 문자가 남아 있으면(`*end != '\\0'`) 정수가 아닙니다. 이때 바로 `return 1;`을 실행해야 합계가 출력되지 않습니다.",
      "첫 번째 TODO에는 `if (argc < 2) { printf(\"사용법: sum 수 ...\\n\"); return 1; }`를 작성합니다. 반복 안에서는 `char *end;`를 선언하고 `long value = strtol(argv[i], &end, 10);`으로 변환합니다. `if (end == argv[i] || *end != '\\0')`이면 그 문자열을 알리고 1을 반환합니다. 그 밖에는 `sum += value;`를 실행합니다.",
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
    title: "문자열에서 단어를 하나씩 읽기",
    prompt: md`
문자열에서 공백으로 구분된 단어를 앞에서부터 하나씩 읽는 함수 \`next_word\`를 완성합니다. 호출할 때마다 단어 하나를 저장하고, 호출한 쪽의 포인터를 그 단어의 바로 뒤로 바꿉니다. 그래서 같은 포인터로 다시 호출하면 다음 단어를 읽습니다.

**전달받는 값**

- \`cursor\`: 읽을 위치를 저장한 포인터 변수의 주소
- \`word\`: 읽은 단어를 저장할 \`char\` 배열
- \`size\`: \`word\` 배열의 크기(바이트)

**반환하는 값**: 단어를 읽었으면 \`true\`, 남은 단어가 없으면 \`false\`

**규칙**

1. 앞에 있는 공백은 단어에 포함하지 않습니다. 단어는 다음 공백이나 문자열의 끝 바로 앞에서 끝납니다.
2. 읽은 단어를 \`word\`에 저장하고, \`*cursor\`가 그 단어의 바로 뒤를 가리키게 합니다.
3. 단어와 널 문자가 \`size\`바이트에 들어가지 않으면 들어가는 만큼만 저장합니다. 이때도 \`*cursor\`는 단어 전체의 바로 뒤를 가리켜야 합니다.
4. 남은 단어가 없으면 \`word\`를 바꾸지 않고 \`false\`를 반환합니다. \`*cursor\`는 문자열의 끝을 가리키게 합니다.

**예**: \`line\`이 다음 문자열을 가리킬 때 \`next_word(&line, word, sizeof(word))\`를 네 번 호출한 결과입니다.

\`\`\`text
처음의 line: "  add  milk 2500 "
1번째 호출 → true,  word는 "add",  line은 "  milk 2500 "
2번째 호출 → true,  word는 "milk", line은 " 2500 "
3번째 호출 → true,  word는 "2500", line은 " "
4번째 호출 → false, word는 바뀌지 않음, line은 ""
\`\`\`
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool next_word(const char **cursor, char word[], size_t size) {
    const char *p = *cursor;
    // TODO: 앞의 공백을 제외하고, 단어의 길이를 세고, 호출한
    // 쪽의 포인터를 바꿉니다.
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
TEST("단어를 차례로 읽는다") {
    const char *line = "  add  milk 2500 ";
    char word[16] = "";
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "첫 번째 호출의 반환값");
    CHECK_STR(word, "add", "첫 번째 단어");
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "두 번째 호출의 반환값");
    CHECK_STR(word, "milk", "두 번째 단어");
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "세 번째 호출의 반환값");
    CHECK_STR(word, "2500", "세 번째 단어");
    CHECK_EQ(next_word(&line, word, sizeof(word)), false, "남은 단어가 없을 때의 반환값");
    CHECK_STR(word, "2500", "false를 반환한 뒤 word에 남은 문자열");
}

TEST("포인터가 읽은 단어의 바로 뒤를 가리킨다") {
    const char *line = "go home";
    char word[16] = "";
    next_word(&line, word, sizeof(word));
    CHECK_STR(line, " home", "한 번 호출한 뒤 남은 문자열");
}

TEST("빈 문자열과 공백만 있는 문자열에서는 false를 반환한다") {
    const char *line = "", *spaces = "   ";
    char word[16] = "";
    CHECK_EQ(next_word(&line, word, sizeof(word)), false, "빈 문자열의 반환값");
    CHECK_EQ(next_word(&spaces, word, sizeof(word)), false, "공백만 있는 문자열의 반환값");
}

TEST("긴 단어는 일부만 저장하고 포인터는 단어의 뒤를 가리킨다") {
    const char *line = "strawberry jam";
    char word[6] = "";
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "긴 단어를 읽은 반환값");
    CHECK_STR(word, "straw", "6바이트 배열에 저장한 문자열");
    CHECK_EQ(next_word(&line, word, sizeof(word)), true, "다음 호출의 반환값");
    CHECK_STR(word, "jam", "다음 단어");
}
`,
    hints: [
      "지역 변수 `p`를 사용해 세 단계로 작성합니다. 먼저 `p`가 공백이 아닌 문자를 가리킬 때까지 `p`를 1씩 늘립니다. 다음으로 `p`부터 다음 공백이나 널 문자 앞까지 문자의 개수를 셉니다. 마지막으로 `*cursor`에 단어 바로 뒤의 주소를 저장하고, 단어가 있으면 `word`에 저장합니다.",
      "문자의 개수를 셀 때 공백만 확인하면 마지막 단어에서 문자열의 끝을 벗어나 읽습니다. 널 문자인지도 함께 확인합니다. `cursor = p + length;`는 매개변수만 바꾸므로 호출한 쪽의 포인터가 바뀌지 않습니다. `*cursor = p + length;`로 작성합니다.",
      "공백은 `while (*p == ' ') { p++; }`로 제외합니다. 길이는 `size_t length = 0;`을 선언한 뒤 `while (p[length] != ' ' && p[length] != '\\0') { length++; }`로 셉니다. `*cursor = p + length;`를 실행하고, `length`가 0이면 `false`를 반환합니다. 아니면 `snprintf(word, size, \"%.*s\", (int)length, p);`로 저장하고 `true`를 반환합니다. `%.*s`는 문자열의 앞에서부터 `length`개의 문자만 사용하는 서식입니다.",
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
