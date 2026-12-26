import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "문자열을 반복해 새 문자열 만들기",
    prompt: md`
문자열 하나를 여러 번 이어 붙인 새 문자열을 만드는 함수 \`repeat(text, times)\`를 완성합니다. 결과는 \`malloc\`으로 할당받은 **새 메모리**에 저장합니다.

**전달받는 값**

- \`text\`: 반복할 문자열
- \`times\`: 반복할 횟수. 0 이상의 정수입니다.

**반환하는 값**: 새 문자열의 시작 주소입니다.

**규칙**

1. 결과의 끝에는 널 문자 \`'\0'\`을 저장합니다.
2. \`times\`가 0이거나 \`text\`가 빈 문자열이면 결과는 빈 문자열입니다. 이때도 널 문자를 저장할 메모리는 할당받습니다.
3. 메모리를 할당받지 못하면 \`NULL\`을 반환합니다.
4. 할당받은 메모리는 호출한 쪽이 해제합니다. \`main\`의 TODO에도 해제하는 문장을 작성합니다.

**예**

| 호출 | 새 메모리에 저장되는 문자열 |
| --- | --- |
| \`repeat("ab", 3)\` | \`"ababab"\` |
| \`repeat("x", 1)\` | \`"x"\` |
| \`repeat("ab", 0)\` | \`""\` |
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *repeat(const char *text, int times) {
    size_t length = strlen(text);
    // TODO: 널 문자까지 저장할 메모리를 할당받아 text를 times번
    // 복사하고 주소를 반환합니다.
    return NULL;
}

int main(void) {
    char *line = repeat("=-", 5);
    if (line == NULL) {
        printf("메모리를 받지 못했습니다\n");
        return 1;
    }
    printf("%s\n", line);    // =-=-=-=-=-
    // TODO: repeat가 할당받은 메모리를 해제합니다.
    return 0;
}
`,
    tests: c`
TEST("times번 이어 붙인다") {
    char *a = repeat("ab", 3);
    CHECK(a != NULL, "새 메모리의 주소를 반환해야 합니다");
    CHECK_STR(a, "ababab", "repeat(\"ab\", 3)");
    free(a);
    char *b = repeat("x", 1);
    CHECK(b != NULL, "새 메모리의 주소를 반환해야 합니다");
    CHECK_STR(b, "x", "repeat(\"x\", 1)");
    free(b);
}

TEST("0번 반복하거나 빈 문자열을 반복하면 빈 문자열") {
    char *a = repeat("ab", 0);
    CHECK(a != NULL, "0번이어도 널 문자를 저장할 메모리를 할당받아야 합니다");
    CHECK_STR(a, "", "repeat(\"ab\", 0)");
    free(a);
    char *b = repeat("", 4);
    CHECK(b != NULL, "빈 문자열이어도 널 문자를 저장할 메모리를 할당받아야 합니다");
    CHECK_STR(b, "", "repeat(\"\", 4)");
    free(b);
}

TEST("반환한 메모리 외에 해제하지 않은 메모리가 없다") {
    char *a = repeat("abc", 4);
    CHECK_EQ(LIVE_BLOCKS(), 1, "할당받고 아직 해제하지 않은 메모리의 수");
    free(a);
    CHECK_NO_LEAK("해제한 뒤");
}

TEST("메모리를 할당받지 못하면 NULL") {
    FAIL_MALLOC(1);
    CHECK(repeat("ab", 3) == NULL, "malloc이 실패하면 NULL을 반환해야 합니다");
}

TEST("main: 출력하고 해제한다") {
    CHECK_OUTPUT(RUN_MAIN(""), "=-=-=-=-=-", "프로그램의 출력");
    CHECK_NO_LEAK("프로그램이 끝났을 때");
}
`,
    hints: [
      "필요한 바이트 수를 먼저 구합니다. `text`의 문자 수에 횟수를 곱하고 널 문자의 1바이트를 더한 `length * times + 1`입니다.\n\n그다음 메모리를 할당받고, `NULL`인지 확인하고, `text`를 `times`번 복사하고, 마지막에 널 문자를 저장합니다.",
      "`i`번째 복사본은 시작 주소에서 `i * length`바이트 뒤에 저장합니다. `\"ab\"`를 세 번 복사하면 시작 위치는 0, 2, 4입니다.\n\n`times`가 0이면 복사하는 반복문을 한 번도 실행하지 않습니다. 널 문자를 반복문 안에서만 저장하면 이때 결과에 널 문자가 없습니다. 반복문이 끝난 뒤에 따로 저장합니다.",
      "`char *result = malloc(length * times + 1);`로 할당받고, `NULL`이면 `NULL`을 반환합니다.\n\n`for (int i = 0; i < times; i++)` 안에서 `memcpy(result + i * length, text, length);`를 실행합니다. 반복문이 끝나면 `result[length * times] = '\\0';`을 실행하고 `result`를 반환합니다. `main`에서는 `free(line);`을 호출합니다.",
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
    title: "조건에 맞는 값만 새 배열에 저장하기",
    prompt: md`
정수 배열에서 기준값 이상인 값만 선택해 새 배열에 저장하는 함수 \`pick_large\`를 완성합니다. 새 배열은 선택한 개수에 **꼭 맞는 크기**로 할당받습니다.

**전달받는 값**

- \`values\`, \`n\`: 원래 배열과 원소 수
- \`limit\`: 기준값. \`limit\`과 같은 값도 선택합니다.
- \`count\`: 선택한 개수를 저장할 변수의 주소

**반환하는 값**: 새 배열의 시작 주소입니다. 선택한 개수는 반환하지 않고 \`*count\`에 저장합니다.

**규칙**

1. 새 배열에는 원래 배열의 순서대로 저장합니다.
2. 선택한 값이 없거나 메모리를 할당받지 못하면 \`*count\`에 0을 저장하고 \`NULL\`을 반환합니다.
3. 원래 배열은 바꾸지 않습니다.

**예**: \`scores\`가 \`{55, 92, 78, 85, 40, 90}\`이고 \`limit\`이 80이면 새 배열은 \`{92, 85, 90}\`이고 \`*count\`는 3입니다. 새 배열의 크기는 \`int\` 3개인 12바이트입니다.

선택할 개수를 알아야 할당받을 크기를 정할 수 있습니다. 따라서 개수를 먼저 세고, 메모리를 할당받은 뒤, 배열을 다시 처음부터 확인하며 값을 저장합니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>

int *pick_large(const int values[], int n, int limit, int *count) {
    *count = 0;
    // TODO: limit 이상인 값의 개수를 세고, 그 크기만큼 할당받아,
    // 값을 차례로 저장합니다.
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
TEST("limit 이상인 값만 순서대로 저장한다") {
    int a[] = {55, 92, 78, 80, 40, 90};
    int count = -1;
    int *p = pick_large(a, 6, 80, &count);
    CHECK_EQ(count, 3, "선택한 개수");
    CHECK(p != NULL, "선택한 값이 있으면 새 배열의 주소를 반환해야 합니다");
    CHECK_EQ(p[0], 92, "새 배열의 0번 원소");
    CHECK_EQ(p[1], 80, "새 배열의 1번 원소(80도 80 이상)");
    CHECK_EQ(p[2], 90, "새 배열의 2번 원소");
    CHECK_EQ(a[0], 55, "원래 배열의 0번 원소");
    free(p);
}

TEST("선택한 개수에 꼭 맞는 크기로 할당받는다") {
    int a[] = {200, 1, 3, 400, 5};
    int count = -1;
    int *p = pick_large(a, 5, 100, &count);
    CHECK_EQ(LIVE_BYTES(), 2 * sizeof(int), "할당받은 바이트 수");
    CHECK_EQ(count, 2, "선택한 개수");
    CHECK_EQ(p[0], 200, "원래 배열의 첫 값도 선택할 때 새 배열의 0번 원소");
    free(p);
    CHECK_NO_LEAK("해제한 뒤");
}

TEST("선택한 값이 없으면 NULL을 반환하고 *count는 0") {
    int a[] = {1, 2, 3};
    int count = -1;
    CHECK(pick_large(a, 3, 10, &count) == NULL, "선택한 값이 없으면 NULL을 반환해야 합니다");
    CHECK_EQ(count, 0, "*count");
    CHECK_NO_LEAK("선택한 값이 없을 때");
}

TEST("메모리를 할당받지 못하면 NULL을 반환하고 *count는 0") {
    int a[] = {1, 2, 3};
    int count = -1;
    FAIL_MALLOC(1);
    CHECK(pick_large(a, 3, 2, &count) == NULL, "malloc이 실패하면 NULL을 반환해야 합니다");
    CHECK_EQ(count, 0, "*count");
}
`,
    hints: [
      "반복문을 두 번 작성합니다. 첫 번째 반복문에서는 `limit` 이상인 값의 개수만 셉니다. 그 개수로 메모리를 할당받고, 두 번째 반복문에서 값을 새 배열에 저장합니다.",
      "선택한 개수가 0이면 `malloc`을 호출하기 전에 `NULL`을 반환합니다. `malloc(0)`의 결과는 환경마다 다르기 때문입니다.\n\n`*count`에는 할당에 성공한 것을 확인한 뒤에 개수를 저장합니다. 먼저 저장하면 할당에 실패했을 때 0이 아닌 값이 남습니다. 1을 늘리는 식은 `(*count)++`로 작성합니다. `*count++`는 값이 아니라 포인터 `count`를 바꿉니다.",
      "첫 번째 반복문에서 `found`에 개수를 저장하고, `if (found == 0) { return NULL; }`을 실행합니다. 그다음 `int *picked = malloc(found * sizeof(*picked));`로 할당받고, `NULL`이면 `NULL`을 반환합니다.\n\n두 번째 반복문에서는 `values[i] >= limit`일 때 `picked[*count] = values[i];`와 `(*count)++;`를 차례로 실행합니다. 반복문이 끝나면 `picked`를 반환합니다.",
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
