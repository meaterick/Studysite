import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "문자열 명령을 번호로 바꾸기",
    prompt: md`
명령을 나타내는 문자열을 번호로 바꾸는 함수 \`command_id(text)\`를 완성합니다. 지금 코드는 \`==\`로 저장된 위치를 비교하므로, 내용이 같은 문자열도 다르다고 판정할 수 있습니다. **진단**을 눌러 경고를 확인한 다음 고칩니다.

**전달받는 값**: 명령 하나를 저장한 문자열 \`text\`

**반환하는 값**: 명령마다 다음 표의 번호를 반환합니다.

| \`text\`의 내용 | 반환하는 값 |
| --- | --- |
| \`add\` | 1 |
| \`list\` 또는 \`ls\` | 2 |
| \`quit\` | 0 |
| 그 밖의 문자열 | −1 |

**규칙**

1. 문자열 전체가 같을 때만 그 명령으로 판정합니다. \`ad\`와 \`addd\`는 \`add\`가 아니므로 −1입니다.
2. 대문자와 소문자를 구별합니다. \`Quit\`은 \`quit\`이 아니므로 −1입니다.

**예**: \`command_id("ls")\`는 2, \`command_id("addd")\`는 −1을 반환합니다.
`,
    faulty: true,
    starter: c`
#include <stdio.h>

int command_id(const char text[]) {
    // TODO: 문자열의 내용을 비교하도록 고치고, list,
    // ls, quit도 추가합니다.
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

TEST("명령마다 정한 번호를 반환한다") {
    CHECK_EQ(id_of("add"), 1, "command_id(\"add\")");
    CHECK_EQ(id_of("list"), 2, "command_id(\"list\")");
    CHECK_EQ(id_of("quit"), 0, "command_id(\"quit\")");
}

TEST("ls는 list와 같은 번호를 반환한다") {
    CHECK_EQ(id_of("ls"), 2, "command_id(\"ls\")");
}

TEST("비슷하지만 다른 문자열은 -1을 반환한다") {
    CHECK_EQ(id_of("addd"), -1, "command_id(\"addd\")");
    CHECK_EQ(id_of("ad"), -1, "command_id(\"ad\")");
    CHECK_EQ(id_of("Quit"), -1, "command_id(\"Quit\")");
    CHECK_EQ(id_of(""), -1, "command_id(\"\")");
}
`,
    hints: [
      "먼저 `<string.h>`를 포함합니다. 그다음 `text == \"add\"`를 `strcmp`의 반환값이 0인지 비교하는 조건으로 바꿉니다. 나머지 명령도 같은 방법으로 비교하고, 어느 명령과도 같지 않으면 마지막 줄에서 −1을 반환합니다.",
      "`strcmp`는 두 문자열이 같을 때 0을 반환합니다. `if (strcmp(text, \"add\"))`는 다를 때 참이 되므로 `== 0`을 빠뜨리지 않습니다.",
      "`list`와 `ls`는 반환하는 값이 같으므로 \"또는\"을 뜻하는 `||`로 묶습니다. `if (strcmp(text, \"list\") == 0 || strcmp(text, \"ls\") == 0) { return 2; }`로 작성합니다.",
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
    title: "단어를 쉼표로 연결하기",
    prompt: md`
단어 여러 개를 쉼표로 연결해 한 문자열로 만드는 함수 \`join(out, size, words, n)\`을 완성합니다.

**전달받는 값**

- \`out\`: 결과를 저장할 배열
- \`size\`: 배열 \`out\`의 크기(바이트). 자료형 \`size_t\`는 \`sizeof\`의 결과처럼 크기를 저장하는 부호 없는 정수입니다.
- \`words\`: 연결할 단어들. \`const char *words[]\`는 문자열 여러 개를 전달받는 표기이고, \`words[i]\`는 \`i\`번 단어입니다. 번호는 0부터 시작합니다.
- \`n\`: 단어의 수

**반환하는 값**: 단어를 모두 저장했으면 \`true\`, 배열의 크기가 부족해 잘렸으면 \`false\`를 반환합니다.

**규칙**

1. 단어와 단어 사이에만 쉼표를 하나씩 저장합니다. 맨 앞과 맨 뒤에는 쉼표가 없습니다.
2. 널 문자를 포함해 \`size\`바이트를 넘지 않게 저장합니다.
3. 단어가 0개이면 \`out\`에 빈 문자열을 저장하고 \`true\`를 반환합니다.

**예**: 단어가 \`apple\`, \`pear\`, \`fig\`이면 \`out\`에 \`apple,pear,fig\`를 저장합니다. 널 문자까지 15바이트가 필요하므로 \`size\`가 32이면 \`true\`, 8이면 \`false\`를 반환합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool join(char out[], size_t size, const char *words[], int n) {
    size_t used = 0;    // 지금까지 저장한 길이
    out[0] = '\0';
    for (int i = 0; i < n; i++) {
        // TODO: used번 원소부터 쉼표와 단어를 저장하고,
        // 잘렸으면 false를 반환합니다.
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

TEST("단어를 쉼표로 연결한다") {
    const char *words[] = {"apple", "pear", "fig"};
    char out[32];
    CHECK_EQ(join(out, sizeof(out), words, 3), true, "단어가 세 개일 때의 반환값");
    CHECK_STR(out, "apple,pear,fig", "단어 세 개를 연결한 문자열");
}

TEST("단어가 한 개일 때와 0개일 때") {
    const char *words[] = {"fig"};
    char out[8] = "xxxx";
    CHECK_EQ(join(out, sizeof(out), words, 1), true, "단어가 한 개일 때의 반환값");
    CHECK_STR(out, "fig", "단어가 한 개일 때의 문자열");
    CHECK_EQ(join(out, sizeof(out), words, 0), true, "단어가 0개일 때의 반환값");
    CHECK_STR(out, "", "단어가 0개일 때의 문자열");
}

TEST("크기가 정확히 맞으면 true, 1바이트가 부족하면 false") {
    const char *words[] = {"ab", "cd"};
    char exact[6], small[5];
    CHECK_EQ(join(exact, sizeof(exact), words, 2), true, "\"ab,cd\"를 6바이트 배열에 저장할 때");
    CHECK_STR(exact, "ab,cd", "6바이트 배열에 저장한 문자열");
    CHECK_EQ(join(small, sizeof(small), words, 2), false, "\"ab,cd\"를 5바이트 배열에 저장할 때");
}

TEST("크기가 많이 부족해도 배열 밖에 쓰지 않는다") {
    const char *words[] = {"strawberry", "banana", "pear", "fig"};
    char out[4];
    CHECK_EQ(join(out, sizeof(out), words, 4), false, "4바이트 배열에 저장할 때");
    CHECK(strlen(out) < sizeof(out), "널 문자가 배열 안에 있다");
}
`,
    hints: [
      "반복할 때마다 저장할 내용을 먼저 정합니다. 첫 단어는 단어만, 둘째 단어부터는 쉼표와 단어를 함께 저장합니다. 저장을 시작할 위치는 `&out[used]`이고, 남은 크기는 `size - used`입니다.",
      "`snprintf`의 반환값이 남은 크기 이상이면 문자열이 잘린 것입니다. `used`에 더하기 **전에** 확인하고 바로 `false`를 반환합니다. 먼저 더하면 다음 반복에서 `size - used`가 매우 큰 수가 되어 배열 밖에 쓸 수 있습니다.",
      "`i == 0 ? \"\" : \",\"`는 `i`가 0이면 빈 문자열, 아니면 쉼표가 되는 식입니다. 반복문 안에 `int need = snprintf(&out[used], size - used, \"%s%s\", i == 0 ? \"\" : \",\", words[i]);`를 작성합니다. 다음 줄에서 `if ((size_t)need >= size - used) { return false; }`로 잘렸는지 확인합니다. `(size_t)need`는 `need`를 `size`, `used`와 같은 자료형으로 변환한 값입니다. 잘리지 않았으면 `used += need;`를 실행합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

bool join(char out[], size_t size, const char *words[], int n) {
    size_t used = 0;
    out[0] = '\0';
    // 첫 단어 앞에는 쉼표 대신 빈 문자열을 쓴다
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
