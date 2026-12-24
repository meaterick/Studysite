import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "최솟값과 최댓값을 한 번에",
    prompt: md`
배열을 한 번만 돌아 최솟값과 최댓값을 함께 구하는 \`min_max\`를 완성합니다.

- \`n\`이 0이면 \`false\`를 돌려주고 \`*min\`과 \`*max\`를 바꾸지 않습니다.
- 그 밖에는 두 자리에 값을 쓰고 \`true\`를 돌려줍니다.
- \`main\`에서도 함수가 성공했을 때만 결과를 출력하게 합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool min_max(const int values[], int n, int *min, int *max) {
    // TODO: 원소가 없으면 false, 있으면 최솟값과 최댓값을 씁니다.
    return false;
}

int main(void) {
    int heights[] = {172, 158, 181, 165};
    int low, high;
    printf("키의 범위: ");
    // TODO: 함수를 부르고, 성공했을 때만 두 값을 출력합니다.
    printf("\n");    // 키의 범위: 158 ~ 181
    return 0;
}
`,
    tests: c`
TEST("두 값을 함께 구한다") {
    int a[] = {172, 158, 181, 165};
    int low = 0, high = 0;
    CHECK_EQ(min_max(a, 4, &low, &high), true, "돌려준 값");
    CHECK_EQ(low, 158, "최솟값");
    CHECK_EQ(high, 181, "최댓값");
}

TEST("모두 음수이거나 원소가 하나여도 맞다") {
    int a[] = {-7, -2, -9};
    int low = 0, high = 0;
    CHECK_EQ(min_max(a, 3, &low, &high), true, "돌려준 값");
    CHECK_EQ(low, -9, "모두 음수일 때의 최솟값");
    CHECK_EQ(high, -2, "모두 음수일 때의 최댓값");
    CHECK_EQ(min_max(a, 1, &low, &high), true, "원소가 하나일 때 돌려준 값");
    CHECK_EQ(low, -7, "원소가 하나일 때의 최솟값");
    CHECK_EQ(high, -7, "원소가 하나일 때의 최댓값");
}

TEST("원소가 없으면 false이고 결과를 바꾸지 않는다") {
    int a[] = {1};
    int low = 111, high = 222;
    CHECK_EQ(min_max(a, 0, &low, &high), false, "돌려준 값");
    CHECK_EQ(low, 111, "*min에 있던 값");
    CHECK_EQ(high, 222, "*max에 있던 값");
}

TEST("main: 결과를 출력한다") {
    CHECK_OUTPUT(RUN_MAIN(""), "키의 범위: 158 ~ 181", "프로그램이 출력한 글");
}
`,
    hints: [
      "원소가 없으면 비교할 첫 값이 없으므로 가장 먼저 돌려보냅니다. 그다음 두 값을 모두 `values[0]`에서 시작합니다.",
      "`main`에서는 `int low, high;`의 주소를 넘깁니다. `int *low`를 선언해 넘기면 쓸 자리가 없습니다.",
      "`if (values[i] < *min) *min = values[i]; if (values[i] > *max) *max = values[i];`로 갱신하고, `main`은 `if (min_max(heights, 4, &low, &high)) { printf(\"%d ~ %d\", low, high); }`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

bool min_max(const int values[], int n, int *min, int *max) {
    if (n == 0) {
        return false;
    }
    *min = values[0];
    *max = values[0];
    for (int i = 1; i < n; i++) {
        if (values[i] < *min) {
            *min = values[i];
        }
        if (values[i] > *max) {
            *max = values[i];
        }
    }
    return true;
}

int main(void) {
    int heights[] = {172, 158, 181, 165};
    int low, high;
    printf("키의 범위: ");
    if (min_max(heights, 4, &low, &high)) {
        printf("%d ~ %d", low, high);
    }
    printf("\n");    // 키의 범위: 158 ~ 181
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "설정 한 줄 나누기",
    prompt: md`
\`이름=값\` 꼴의 설정 한 줄을 나누는 \`parse_setting\`을 완성합니다. 이름은 글로, 값은 0 이상의 정수로 돌려줍니다.

\`\`\`text
"volume=70" → true, name은 "volume", *value는 70
"volume"    → false ('='이 없음)
"=70"       → false (이름이 없음)
"volume=7x" → false (값이 숫자가 아님)
\`\`\`

- 이름은 \`name\` 배열(\`size\`바이트)에 끝 표시까지 씁니다. 들어가지 않으면 \`false\`입니다.
- 실패하면 \`name\`과 \`*value\`를 바꾸지 않습니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

bool parse_setting(const char *line, char name[], size_t size, int *value) {
    const char *equal = strchr(line, '=');
    // TODO: '='의 자리, 이름의 길이, 값을 차례로 확인한 뒤 결과를 씁니다.
    return false;
}

int main(void) {
    char name[16] = "";
    int value = 0;
    if (parse_setting("volume=70", name, sizeof(name), &value)) {
        printf("[%s] [%d]\n", name, value);    // [volume] [70]
    } else {
        printf("읽을 수 없습니다\n");
    }
    return 0;
}
`,
    tests: c`
TEST("이름과 값을 나눈다") {
    char name[16] = "";
    int value = -1;
    CHECK_EQ(parse_setting("volume=70", name, sizeof(name), &value), true, "돌려준 값");
    CHECK_STR(name, "volume", "이름");
    CHECK_EQ(value, 70, "값");
    CHECK_EQ(parse_setting("x=0", name, sizeof(name), &value), true, "\"x=0\"에서 돌려준 값");
    CHECK_STR(name, "x", "더 짧은 이름을 다시 썼을 때");
    CHECK_EQ(value, 0, "값 0");
}

TEST("'='이 없거나 이름이 비면 false") {
    char name[16] = "old";
    int value = 5;
    CHECK_EQ(parse_setting("volume", name, sizeof(name), &value), false, "\"volume\"");
    CHECK_EQ(parse_setting("=70", name, sizeof(name), &value), false, "\"=70\"");
}

TEST("값이 0 이상의 정수가 아니면 false") {
    char name[16] = "old";
    int value = 5;
    CHECK_EQ(parse_setting("volume=7x", name, sizeof(name), &value), false, "\"volume=7x\"");
    CHECK_EQ(parse_setting("volume=", name, sizeof(name), &value), false, "\"volume=\"");
    CHECK_EQ(parse_setting("volume=-3", name, sizeof(name), &value), false, "\"volume=-3\"");
}

TEST("이름이 배열에 꼭 맞으면 되고, 넘치면 false") {
    char name[4] = "old";
    int value = 5;
    CHECK_EQ(parse_setting("abc=1", name, sizeof(name), &value), true, "세 글자 이름을 4바이트에 쓸 때");
    CHECK_STR(name, "abc", "이름");
    CHECK_EQ(parse_setting("abcd=1", name, sizeof(name), &value), false, "네 글자 이름을 4바이트에 쓸 때");
}

TEST("실패하면 결과를 바꾸지 않는다") {
    char name[16] = "old";
    int value = 5;
    parse_setting("volume=7x", name, sizeof(name), &value);
    CHECK_STR(name, "old", "값이 틀렸을 때 name에 남은 글");
    CHECK_EQ(value, 5, "값이 틀렸을 때 *value에 남은 값");
}
`,
    hints: [
      "확인할 순서는 `=`이 있는가 → 이름이 비지 않았는가 → 이름이 들어가는가 → 값이 숫자로만 되어 있는가입니다. 모두 통과한 뒤에 `name`과 `*value`에 씁니다.",
      "이름의 길이는 `equal - line`입니다. 값은 `equal + 1`부터 `strtol`로 읽고, 숫자를 읽었는지와 남은 글이 없는지를 확인합니다. 이름을 먼저 복사하면 값이 틀렸을 때 되돌릴 수 없습니다.",
      "`size_t length = equal - line;`과 `long number = strtol(equal + 1, &end, 10);`을 구해 확인하고, 마지막에 `snprintf(name, size, \"%.*s\", (int)length, line); *value = number;`입니다. `%.*s`는 앞에서부터 정한 글자 수만 씁니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

bool parse_setting(const char *line, char name[], size_t size, int *value) {
    const char *equal = strchr(line, '=');
    if (equal == NULL) {
        return false;
    }
    size_t length = equal - line;
    if (length == 0 || length >= size) {
        return false;
    }
    char *end;
    long number = strtol(equal + 1, &end, 10);
    if (end == equal + 1 || *end != '\0' || number < 0) {
        return false;
    }
    snprintf(name, size, "%.*s", (int)length, line);
    *value = number;
    return true;
}

int main(void) {
    char name[16] = "";
    int value = 0;
    if (parse_setting("volume=70", name, sizeof(name), &value)) {
        printf("[%s] [%d]\n", name, value);    // [volume] [70]
    } else {
        printf("읽을 수 없습니다\n");
    }
    return 0;
}
`,
  },
]);
