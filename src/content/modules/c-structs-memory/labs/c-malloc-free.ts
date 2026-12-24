import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "글을 여러 번 이어 새로 만들기",
    prompt: md`
\`text\`를 \`times\`번 이어 붙인 글을 **새 메모리에** 만들어 돌려주는 \`repeat\`를 완성합니다.

- \`repeat("ab", 3)\`은 \`"ababab"\`입니다. \`times\`가 0이면 빈 문자열입니다.
- 메모리를 받지 못하면 \`NULL\`을 돌려줍니다.
- 받은 메모리는 호출한 쪽이 해제합니다. \`main\`에도 해제하는 문장을 넣습니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *repeat(const char *text, int times) {
    size_t length = strlen(text);
    // TODO: 끝 표시까지 담을 메모리를 받아 times번 복사합니다.
    return NULL;
}

int main(void) {
    char *line = repeat("=-", 5);
    if (line == NULL) {
        printf("메모리를 받지 못했습니다\n");
        return 1;
    }
    printf("%s\n", line);    // =-=-=-=-=-
    // TODO: 받은 메모리를 해제합니다.
    return 0;
}
`,
    tests: c`
TEST("times번 이어 붙인다") {
    char *a = repeat("ab", 3);
    CHECK(a != NULL, "메모리를 받아 돌려줍니다");
    CHECK_STR(a, "ababab", "repeat(\"ab\", 3)");
    free(a);
    char *b = repeat("x", 1);
    CHECK(b != NULL, "메모리를 받아 돌려줍니다");
    CHECK_STR(b, "x", "repeat(\"x\", 1)");
    free(b);
}

TEST("0번이거나 빈 글이면 빈 문자열") {
    char *a = repeat("ab", 0);
    CHECK(a != NULL, "0번이어도 끝 표시를 담을 메모리를 받습니다");
    CHECK_STR(a, "", "repeat(\"ab\", 0)");
    free(a);
    char *b = repeat("", 4);
    CHECK(b != NULL, "빈 글이어도 끝 표시를 담을 메모리를 받습니다");
    CHECK_STR(b, "", "repeat(\"\", 4)");
    free(b);
}

TEST("돌려준 것 말고는 메모리를 남기지 않는다") {
    char *a = repeat("abc", 4);
    CHECK_EQ(LIVE_BLOCKS(), 1, "받아 둔 메모리의 수");
    free(a);
    CHECK_NO_LEAK("해제한 뒤");
}

TEST("메모리를 받지 못하면 NULL") {
    FAIL_MALLOC(1);
    CHECK(repeat("ab", 3) == NULL, "malloc이 실패하면 NULL을 돌려줍니다");
}

TEST("main: 출력하고 해제한다") {
    CHECK_OUTPUT(RUN_MAIN(""), "=-=-=-=-=-", "프로그램이 출력한 글");
    CHECK_NO_LEAK("프로그램이 끝났을 때");
}
`,
    hints: [
      "필요한 크기는 `length * times + 1`바이트입니다. 받은 뒤 `NULL`인지 확인하고, 반복해서 복사하고, 끝 표시를 넣습니다.",
      "`times`가 0이면 복사하는 반복이 한 번도 돌지 않습니다. 끝 표시를 반복문 밖에서 따로 넣어야 이 경우에도 글이 끝납니다.",
      "`char *result = malloc(length * times + 1);`로 받고 `for (int i = 0; i < times; i++) memcpy(result + i * length, text, length);` 다음에 `result[length * times] = '\\0';`입니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *repeat(const char *text, int times) {
    size_t length = strlen(text);
    char *result = malloc(length * times + 1);
    if (result == NULL) {
        return NULL;
    }
    for (int i = 0; i < times; i++) {
        memcpy(result + i * length, text, length);
    }
    result[length * times] = '\0';
    return result;
}

int main(void) {
    char *line = repeat("=-", 5);
    if (line == NULL) {
        printf("메모리를 받지 못했습니다\n");
        return 1;
    }
    printf("%s\n", line);    // =-=-=-=-=-
    free(line);
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "맞는 것만 담을 만큼 받기",
    prompt: md`
\`limit\` 이상인 값만 골라 새 배열에 담아 돌려주는 \`pick_large\`를 완성합니다.

- 고른 개수는 \`*count\`에 씁니다. 새 배열은 고른 개수에 **꼭 맞는 크기**로 받습니다.
- 고른 것이 없거나 메모리를 받지 못하면 \`*count\`를 0으로 하고 \`NULL\`을 돌려줍니다.
- 원래 배열은 바꾸지 않습니다. 순서는 그대로입니다.

몇 개인지 모르고는 크기를 정할 수 없습니다. 먼저 세고, 받고, 다시 돌며 담습니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

int *pick_large(const int values[], int n, int limit, int *count) {
    *count = 0;
    // TODO: 개수를 세고, 그만큼 받아, 골라 담습니다.
    return NULL;
}

int main(void) {
    int scores[] = {55, 92, 78, 85, 40, 90};
    int count;
    int *picked = pick_large(scores, 6, 80, &count);
    printf("%d개:", count);
    for (int i = 0; i < count; i++) {
        printf(" %d", picked[i]);
    }
    printf("\n");    // 3개: 92 85 90
    free(picked);
    return 0;
}
`,
    tests: c`
TEST("limit 이상인 값만 순서대로 담는다") {
    int a[] = {55, 92, 78, 80, 40, 90};
    int count = -1;
    int *p = pick_large(a, 6, 80, &count);
    CHECK_EQ(count, 3, "고른 개수");
    CHECK(p != NULL, "고른 것이 있으면 새 배열을 돌려줍니다");
    CHECK_EQ(p[0], 92, "0번 칸");
    CHECK_EQ(p[1], 80, "1번 칸(80도 80 이상)");
    CHECK_EQ(p[2], 90, "2번 칸");
    CHECK_EQ(a[0], 55, "원래 배열의 0번 칸");
    free(p);
}

TEST("고른 개수에 꼭 맞게 받는다") {
    int a[] = {200, 1, 3, 400, 5};
    int count = -1;
    int *p = pick_large(a, 5, 100, &count);
    CHECK_EQ(LIVE_BYTES(), 2 * sizeof(int), "받은 바이트 수");
    CHECK_EQ(count, 2, "고른 개수");
    CHECK_EQ(p[0], 200, "맨 앞의 값도 고를 때의 0번 칸");
    free(p);
    CHECK_NO_LEAK("해제한 뒤");
}

TEST("고른 것이 없으면 NULL과 0") {
    int a[] = {1, 2, 3};
    int count = -1;
    CHECK(pick_large(a, 3, 10, &count) == NULL, "고른 것이 없으면 NULL입니다");
    CHECK_EQ(count, 0, "*count");
    CHECK_NO_LEAK("고른 것이 없을 때");
}

TEST("메모리를 받지 못하면 NULL과 0") {
    int a[] = {1, 2, 3};
    int count = -1;
    FAIL_MALLOC(1);
    CHECK(pick_large(a, 3, 2, &count) == NULL, "malloc이 실패하면 NULL입니다");
    CHECK_EQ(count, 0, "*count");
}
`,
    hints: [
      "배열을 두 번 돕니다. 첫 번째에는 개수만 세고, 메모리를 받은 뒤 두 번째에 담습니다.",
      "`malloc(0)`의 결과는 환경마다 다르므로 고른 개수가 0이면 부르지 않고 돌려보냅니다. `*count`는 메모리를 받은 것을 확인한 뒤에 채웁니다.",
      "`int found = 0;`으로 세고, `if (found == 0) return NULL; int *picked = malloc(found * sizeof(*picked)); if (picked == NULL) return NULL;` 다음에 담으며 `(*count)++`를 합니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>

int *pick_large(const int values[], int n, int limit, int *count) {
    *count = 0;
    int found = 0;
    for (int i = 0; i < n; i++) {
        if (values[i] >= limit) {
            found++;
        }
    }
    if (found == 0) {
        return NULL;
    }
    int *picked = malloc(found * sizeof(*picked));
    if (picked == NULL) {
        return NULL;
    }
    for (int i = 0; i < n; i++) {
        if (values[i] >= limit) {
            picked[*count] = values[i];
            (*count)++;
        }
    }
    return picked;
}

int main(void) {
    int scores[] = {55, 92, 78, 85, 40, 90};
    int count;
    int *picked = pick_large(scores, 6, 80, &count);
    printf("%d개:", count);
    for (int i = 0; i < count; i++) {
        printf(" %d", picked[i]);
    }
    printf("\n");    // 3개: 92 85 90
    free(picked);
    return 0;
}
`,
  },
]);
