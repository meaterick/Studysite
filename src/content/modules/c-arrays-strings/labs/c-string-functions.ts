import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "명령어 알아보기",
    prompt: md`
글로 받은 명령을 번호로 바꾸는 \`command_id\`를 완성합니다. 대문자와 소문자는 구별합니다.

| 명령 | 돌려줄 값 |
| --- | --- |
| \`add\` | 1 |
| \`list\` 또는 \`ls\` | 2 |
| \`quit\` | 0 |
| 그 밖의 글 | −1 |

지금 코드는 \`==\`로 비교해 모든 명령을 알아보지 못합니다. **진단**을 눌러 경고를 확인하고 고칩니다.
`,
    faulty: true,
    starter: c`
#include <stdio.h>

int command_id(const char text[]) {
    // TODO: 내용을 비교하도록 고치고, 나머지 명령도 추가합니다.
    if (text == "add") {
        return 1;
    }
    return -1;
}

int main(void) {
    printf("%d\n", command_id("add"));     // 1
    printf("%d\n", command_id("ls"));      // 2
    printf("%d\n", command_id("quit"));    // 0
    printf("%d\n", command_id("addd"));    // -1
    return 0;
}
`,
    tests: c`
static int id_of(const char *text) {
    char copy[32];
    snprintf(copy, sizeof(copy), "%s", text);
    return command_id(copy);
}

TEST("명령마다 정한 번호를 돌려준다") {
    CHECK_EQ(id_of("add"), 1, "command_id(\"add\")");
    CHECK_EQ(id_of("list"), 2, "command_id(\"list\")");
    CHECK_EQ(id_of("quit"), 0, "command_id(\"quit\")");
}

TEST("ls도 list와 같다") {
    CHECK_EQ(id_of("ls"), 2, "command_id(\"ls\")");
}

TEST("비슷하지만 다른 글은 -1") {
    CHECK_EQ(id_of("addd"), -1, "command_id(\"addd\")");
    CHECK_EQ(id_of("ad"), -1, "command_id(\"ad\")");
    CHECK_EQ(id_of("Quit"), -1, "command_id(\"Quit\")");
    CHECK_EQ(id_of(""), -1, "command_id(\"\")");
}
`,
    hints: [
      "`<string.h>`를 포함하고, 두 글이 같은지 `strcmp`의 결과가 0인지로 확인합니다.",
      "`if (strcmp(text, \"add\"))`는 다를 때 참이 됩니다. `== 0`을 빼먹지 않습니다.",
      "`if (strcmp(text, \"list\") == 0 || strcmp(text, \"ls\") == 0) { return 2; }`처럼 두 명령을 묶습니다.",
    ],
    solution: c`
#include <stdio.h>
#include <string.h>

int command_id(const char text[]) {
    if (strcmp(text, "add") == 0) {
        return 1;
    }
    if (strcmp(text, "list") == 0 || strcmp(text, "ls") == 0) {
        return 2;
    }
    if (strcmp(text, "quit") == 0) {
        return 0;
    }
    return -1;
}

int main(void) {
    printf("%d\n", command_id("add"));     // 1
    printf("%d\n", command_id("ls"));      // 2
    printf("%d\n", command_id("quit"));    // 0
    printf("%d\n", command_id("addd"));    // -1
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "낱말 이어 붙이기",
    prompt: md`
\`words\`에 든 낱말 \`n\`개를 쉼표로 이어 \`out\`에 쓰는 \`join\`을 완성합니다. \`words[i]\`는 \`i\`번째 낱말입니다.

- 결과의 예는 \`사과,배,귤\`입니다. 맨 앞과 맨 뒤에는 쉼표가 없습니다.
- \`out\`의 크기는 \`size\`바이트입니다. 끝 표시까지 넘지 않게 씁니다.
- 모두 들어갔으면 \`true\`, 자리가 모자라 잘렸으면 \`false\`를 돌려줍니다.
- 낱말이 0개이면 빈 문자열을 쓰고 \`true\`를 돌려줍니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool join(char out[], size_t size, const char *words[], int n) {
    size_t used = 0;
    out[0] = '\0';
    for (int i = 0; i < n; i++) {
        // TODO: used 자리부터 쉼표와 낱말을 쓰고, 잘렸으면 false를 돌려줍니다.
    }
    return true;
}

int main(void) {
    const char *fruits[] = {"apple", "pear", "fig"};
    char line[32];
    bool all = join(line, sizeof(line), fruits, 3);
    printf("%s (%d)\n", line, all);      // apple,pear,fig (1)

    char small[8];
    all = join(small, sizeof(small), fruits, 3);
    printf("잘렸으면 0: %d\n", all);     // 0
    return 0;
}
`,
    tests: c`
#include <string.h>

TEST("쉼표로 잇는다") {
    const char *words[] = {"apple", "pear", "fig"};
    char out[32];
    CHECK_EQ(join(out, sizeof(out), words, 3), true, "돌려준 값");
    CHECK_STR(out, "apple,pear,fig", "세 낱말을 이은 글");
}

TEST("한 개와 0개") {
    const char *words[] = {"fig"};
    char out[8] = "xxxx";
    CHECK_EQ(join(out, sizeof(out), words, 1), true, "한 개일 때 돌려준 값");
    CHECK_STR(out, "fig", "한 개일 때의 글");
    CHECK_EQ(join(out, sizeof(out), words, 0), true, "0개일 때 돌려준 값");
    CHECK_STR(out, "", "0개일 때의 글");
}

TEST("크기에 꼭 맞으면 true, 한 바이트가 모자라면 false") {
    const char *words[] = {"ab", "cd"};
    char exact[6], small[5];
    CHECK_EQ(join(exact, sizeof(exact), words, 2), true, "\"ab,cd\"를 6바이트에 쓸 때");
    CHECK_STR(exact, "ab,cd", "6바이트에 쓴 글");
    CHECK_EQ(join(small, sizeof(small), words, 2), false, "\"ab,cd\"를 5바이트에 쓸 때");
}

TEST("자리가 많이 모자라도 배열을 넘지 않는다") {
    const char *words[] = {"strawberry", "banana", "pear", "fig"};
    char out[4];
    CHECK_EQ(join(out, sizeof(out), words, 4), false, "4바이트에 쓸 때");
    CHECK(strlen(out) < sizeof(out), "끝 표시가 배열 안에 있다");
}
`,
    hints: [
      "한 번에 쓸 글은 첫 낱말이면 낱말만, 둘째부터는 쉼표와 낱말입니다. 쓰는 자리는 `&out[used]`, 남은 크기는 `size - used`입니다.",
      "`snprintf`가 돌려준 길이가 남은 크기 이상이면 잘린 것입니다. `used`를 늘리기 **전에** 확인하고 바로 `false`를 돌려주어야 다음 계산이 배열을 벗어나지 않습니다.",
      "`int need = snprintf(&out[used], size - used, \"%s%s\", i == 0 ? \"\" : \",\", words[i]); if ((size_t)need >= size - used) return false; used += need;`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

bool join(char out[], size_t size, const char *words[], int n) {
    size_t used = 0;
    out[0] = '\0';
    for (int i = 0; i < n; i++) {
        int need = snprintf(&out[used], size - used, "%s%s", i == 0 ? "" : ",", words[i]);
        if ((size_t)need >= size - used) {
            return false;
        }
        used += need;
    }
    return true;
}

int main(void) {
    const char *fruits[] = {"apple", "pear", "fig"};
    char line[32];
    bool all = join(line, sizeof(line), fruits, 3);
    printf("%s (%d)\n", line, all);      // apple,pear,fig (1)

    char small[8];
    all = join(small, sizeof(small), fruits, 3);
    printf("잘렸으면 0: %d\n", all);     // 0
    return 0;
}
`,
  },
]);
