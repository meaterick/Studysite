import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "최솟값과 최댓값 함께 구하기",
    prompt: md`
배열에서 가장 작은 값과 가장 큰 값을 함께 구하는 함수 \`min_max\`를 완성합니다. 그리고 \`main\`에서 이 함수를 호출해 키의 범위를 출력합니다.

**전달받는 값**

- \`values\`: 정수 배열
- \`n\`: \`values\`의 원소 수
- \`min\`, \`max\`: 최솟값과 최댓값을 저장할 변수의 주소

**반환하는 값**: 두 값을 구했으면 \`true\`, 원소가 없어 구할 수 없으면 \`false\`

**규칙**

1. \`n\`이 0이면 \`*min\`과 \`*max\`를 바꾸지 않고 \`false\`를 반환합니다.
2. \`n\`이 1 이상이면 최솟값을 \`*min\`에, 최댓값을 \`*max\`에 저장하고 \`true\`를 반환합니다.
3. 배열의 원소를 처음부터 끝까지 한 번만 읽으면서 두 값을 함께 구합니다.
4. \`main\`에서는 \`min_max\`가 \`true\`를 반환했을 때만 두 값을 출력합니다.

**예**: 키가 \`{172, 158, 181, 165}\`이면 다음과 같이 출력합니다.

\`\`\`text
키의 범위: 158 ~ 181
\`\`\`
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool min_max(const int values[], int n, int *min, int *max) {
    // TODO: 원소가 없으면 false를 반환합니다. 있으면 두 값을
    // 저장하고 true를 반환합니다.
    return false;
}

int main(void) {
    int heights[] = {172, 158, 181, 165};
    int low, high;
    printf("키의 범위: ");
    // TODO: min_max를 호출하고, true를 반환했을 때만 두 값을 출력합니다.
    printf("\n");    // 키의 범위: 158 ~ 181
    return 0;
}
`,
    tests: c`
TEST("최솟값과 최댓값을 함께 구한다") {
    int a[] = {172, 158, 181, 165};
    int low = 0, high = 0;
    CHECK_EQ(min_max(a, 4, &low, &high), true, "반환값");
    CHECK_EQ(low, 158, "최솟값");
    CHECK_EQ(high, 181, "최댓값");
}

TEST("모두 음수이거나 원소가 하나여도 올바르게 구한다") {
    int a[] = {-7, -2, -9};
    int low = 0, high = 0;
    CHECK_EQ(min_max(a, 3, &low, &high), true, "모두 음수일 때의 반환값");
    CHECK_EQ(low, -9, "모두 음수일 때의 최솟값");
    CHECK_EQ(high, -2, "모두 음수일 때의 최댓값");
    CHECK_EQ(min_max(a, 1, &low, &high), true, "원소가 하나일 때의 반환값");
    CHECK_EQ(low, -7, "원소가 하나일 때의 최솟값");
    CHECK_EQ(high, -7, "원소가 하나일 때의 최댓값");
}

TEST("원소가 없으면 false를 반환하고 결과를 바꾸지 않는다") {
    int a[] = {1};
    int low = 111, high = 222;
    CHECK_EQ(min_max(a, 0, &low, &high), false, "원소가 없을 때의 반환값");
    CHECK_EQ(low, 111, "실패한 뒤 *min의 값");
    CHECK_EQ(high, 222, "실패한 뒤 *max의 값");
}

TEST("main: 결과를 출력한다") {
    CHECK_OUTPUT(RUN_MAIN(""), "키의 범위: 158 ~ 181", "프로그램이 출력한 내용");
}
`,
    hints: [
      "세 단계로 나누어 작성합니다. 먼저 `n`이 0이면 바로 `false`를 반환합니다. 다음으로 `*min`과 `*max`에 첫 번째 원소 `values[0]`을 저장합니다. 마지막으로 나머지 원소를 차례로 비교해, 더 작으면 `*min`을, 더 크면 `*max`를 바꿉니다.",
      "`*min`과 `*max`를 0으로 시작하면 원소가 모두 음수일 때 최댓값이 0으로 남아 틀립니다. `main`에서는 이미 선언한 `low`와 `high`의 주소를 `&low`, `&high`로 전달합니다. `int *low`처럼 포인터를 새로 선언하면 결과를 저장할 변수가 없습니다.",
      "반복 안에서 최솟값은 `if (values[i] < *min) { *min = values[i]; }`로 바꿉니다. 최댓값은 `if (values[i] > *max) { *max = values[i]; }`로 바꿉니다. `main`에는 `if (min_max(heights, 4, &low, &high)) { printf(\"%d ~ %d\", low, high); }`를 작성합니다.",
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
    title: "설정 문자열을 이름과 값으로 나누기",
    prompt: md`
프로그램의 설정을 \`volume=70\`처럼 \`이름=값\` 형식의 문자열로 저장했습니다. 이 문자열을 이름과 값으로 나누는 함수 \`parse_setting\`을 완성합니다.

**전달받는 값**

- \`line\`: 나눌 문자열
- \`name\`: 이름을 저장할 \`char\` 배열
- \`size\`: \`name\` 배열의 크기(바이트). 자료형 \`size_t\`는 크기를 나타내는 부호 없는 정수입니다.
- \`value\`: 값을 저장할 \`int\` 변수의 주소

**반환하는 값**: 올바른 설정이면 \`true\`, 아니면 \`false\`

**규칙**

1. \`=\` 앞의 이름을 \`name\`에, \`=\` 뒤의 정수를 \`*value\`에 저장하고 \`true\`를 반환합니다.
2. \`=\`이 없거나, 이름이 비어 있거나, 값이 0 이상의 정수가 아니면 \`false\`를 반환합니다.
3. 이름 뒤에는 널 문자(\`'\0'\`)도 저장합니다. 이름과 널 문자가 \`size\`바이트에 들어가지 않으면 \`false\`를 반환합니다.
4. \`false\`를 반환할 때는 \`name\`과 \`*value\`를 바꾸지 않습니다.

**예**

\`\`\`text
"volume=70" → true, name은 "volume", *value는 70
"volume"    → false ('='이 없음)
"=70"       → false (이름이 없음)
"volume=7x" → false (숫자 뒤에 다른 문자가 있음)
\`\`\`
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

bool parse_setting(const char *line, char name[], size_t size, int *value) {
    const char *equal = strchr(line, '=');
    // TODO: '='의 위치, 이름의 길이, 값을 차례로
    // 확인한 뒤 결과를 저장합니다.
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
    CHECK_EQ(parse_setting("volume=70", name, sizeof(name), &value), true, "반환값");
    CHECK_STR(name, "volume", "이름");
    CHECK_EQ(value, 70, "값");
    CHECK_EQ(parse_setting("x=0", name, sizeof(name), &value), true, "\"x=0\"의 반환값");
    CHECK_STR(name, "x", "더 짧은 이름을 다시 저장했을 때");
    CHECK_EQ(value, 0, "값 0");
}

TEST("'='이 없거나 이름이 비어 있으면 false를 반환한다") {
    char name[16] = "old";
    int value = 5;
    CHECK_EQ(parse_setting("volume", name, sizeof(name), &value), false, "\"volume\"");
    CHECK_EQ(parse_setting("=70", name, sizeof(name), &value), false, "\"=70\"");
}

TEST("값이 0 이상의 정수가 아니면 false를 반환한다") {
    char name[16] = "old";
    int value = 5;
    CHECK_EQ(parse_setting("volume=7x", name, sizeof(name), &value), false, "\"volume=7x\"");
    CHECK_EQ(parse_setting("volume=", name, sizeof(name), &value), false, "\"volume=\"");
    CHECK_EQ(parse_setting("volume=-3", name, sizeof(name), &value), false, "\"volume=-3\"");
}

TEST("이름이 배열에 들어가면 저장하고, 들어가지 않으면 false를 반환한다") {
    char name[4] = "old";
    int value = 5;
    CHECK_EQ(parse_setting("abc=1", name, sizeof(name), &value), true, "문자 세 개인 이름을 4바이트 배열에 저장할 때");
    CHECK_STR(name, "abc", "이름");
    CHECK_EQ(parse_setting("abcd=1", name, sizeof(name), &value), false, "문자 네 개인 이름을 4바이트 배열에 저장할 때");
}

TEST("실패하면 결과를 바꾸지 않는다") {
    char name[16] = "old";
    int value = 5;
    parse_setting("volume=7x", name, sizeof(name), &value);
    CHECK_STR(name, "old", "값이 올바르지 않을 때 name에 남은 문자열");
    CHECK_EQ(value, 5, "값이 올바르지 않을 때 *value에 남은 값");
}
`,
    hints: [
      "먼저 모두 검사하고, 저장은 마지막에 합니다. `=`이 있는지, 이름이 비어 있지 않은지, 이름이 배열에 들어가는지, 값이 0 이상의 정수인지 차례로 확인합니다. 하나라도 조건에 맞지 않으면 바로 `false`를 반환합니다. 시작 코드의 `strchr`는 `=`의 주소를 반환하고, 없으면 `NULL`을 반환합니다.",
      "`equal`은 `=`의 주소이므로 이름의 길이는 `equal - line`입니다. 널 문자도 저장해야 하므로 길이가 `size`보다 작아야 합니다. 값은 `equal + 1`부터 `strtol`로 변환하고, 읽은 숫자가 없는지와 뒤에 남은 문자가 있는지 확인합니다. 이름을 먼저 저장하면 값이 올바르지 않을 때 `name`이 이미 바뀌어 있습니다.",
      "길이는 `size_t length = equal - line;`으로 구합니다. 값은 `char *end;`를 선언한 뒤 `long number = strtol(equal + 1, &end, 10);`으로 구합니다. `end == equal + 1`이면 읽은 숫자가 없고, `*end != '\\0'`이면 뒤에 다른 문자가 남아 있고, `number < 0`이면 음수입니다. 모든 검사를 통과하면 `snprintf(name, size, \"%.*s\", (int)length, line);`으로 이름을 저장합니다. `%.*s`는 문자열의 앞에서부터 `length`개의 문자만 사용하는 서식입니다. 마지막으로 `*value = number;`를 실행하고 `true`를 반환합니다.",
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
