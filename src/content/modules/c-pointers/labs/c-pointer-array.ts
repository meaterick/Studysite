import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "시작과 끝으로 전달한 범위 계산하기",
    prompt: md`
정수 배열에서 이어진 원소들을 범위로 전달받아 계산하는 두 함수 \`sum_range\`와 \`max_in\`을 완성합니다. 배열 전체뿐 아니라 일부만 전달할 수도 있습니다.

**전달받는 값**(두 함수가 같습니다)

- \`first\`: 범위의 첫 원소를 가리키는 포인터
- \`last\`: 범위의 마지막 원소 **바로 다음 위치**를 가리키는 포인터. 이 위치의 값은 읽지 않습니다.

\`first\`와 \`last\`가 같으면 원소가 하나도 없는 빈 범위입니다. 자료형 \`const int *\`는 이 포인터로 원소의 값을 바꿀 수 없다는 뜻입니다.

**반환하는 값**

1. \`sum_range(first, last)\`는 범위에 있는 원소의 합계를 반환합니다. 빈 범위이면 0을 반환합니다.
2. \`max_in(first, last)\`는 가장 큰 원소의 값이 아니라 그 원소의 **주소**를 반환합니다. 가장 큰 값이 여러 개이면 가장 앞에 있는 원소의 주소를 반환합니다. 빈 범위이면 \`NULL\`을 반환합니다.

**예**: \`int rain[] = {4, 0, 17, 9, 17, 2};\`일 때의 결과입니다.

| 호출 | 결과 |
| --- | --- |
| \`sum_range(rain, rain + 6)\` | 원소 여섯 개의 합계 49 |
| \`sum_range(rain + 1, rain + 4)\` | \`rain[1]\`부터 \`rain[3]\`까지의 합계 26 |
| \`max_in(rain, rain + 6)\` | \`rain[2]\`의 주소 |
| \`max_in(rain, rain)\` | \`NULL\` |
`,
    starter: c`
#include <stdio.h>

int sum_range(const int *first, const int *last) {
    // TODO: first가 가리키는 원소부터 last 바로 앞의
    // 원소까지 더해 반환합니다.
    return 0;
}

const int *max_in(const int *first, const int *last) {
    // TODO: 빈 범위이면 NULL을 반환하고, 아니면 가장 큰 원소의
    // 주소를 찾아 반환합니다.
    return NULL;
}

int main(void) {
    int rain[] = {4, 0, 17, 9, 17, 2};
    printf("%d\n", sum_range(rain, rain + 6));          // 49
    printf("%d\n", sum_range(rain + 1, rain + 4));      // 26
    const int *wettest = max_in(rain, rain + 6);
    if (wettest != NULL) {
        // 출력: 2번 날 17mm
        printf("%d번 날 %dmm\n", (int)(wettest - rain), *wettest);
    }
    return 0;
}
`,
    tests: c`
static const int A[] = {4, 0, 17, 9, 17, 2};

TEST("sum_range: 범위 안의 원소만 더한다") {
    CHECK_EQ(sum_range(A, A + 6), 49, "원소 여섯 개의 합계");
    CHECK_EQ(sum_range(A + 1, A + 4), 26, "1번부터 3번 원소까지의 합계");
    CHECK_EQ(sum_range(A + 5, A + 6), 2, "마지막 원소 한 개의 합계");
}

TEST("sum_range: 빈 범위는 0") {
    CHECK_EQ(sum_range(A + 2, A + 2), 0, "시작과 끝이 같을 때");
}

TEST("max_in: 가장 큰 원소의 주소를 반환한다") {
    CHECK_EQ(max_in(A, A + 6) - A, 2, "배열 전체에서 찾은 원소의 번호(같은 값이면 앞의 원소)");
    CHECK_EQ(max_in(A + 3, A + 6) - A, 4, "3번부터 5번 원소까지에서 찾은 원소의 번호");
}

TEST("max_in: 모두 음수이거나 원소가 하나뿐일 때") {
    static const int cold[] = {-8, -3, -5};
    CHECK_EQ(max_in(cold, cold + 3) - cold, 1, "모두 음수일 때 찾은 원소의 번호");
    CHECK_EQ(max_in(cold, cold + 1) - cold, 0, "원소가 하나뿐일 때 찾은 원소의 번호");
}

TEST("max_in: 빈 범위는 NULL") {
    CHECK(max_in(A, A) == NULL, "빈 범위이면 NULL을 반환해야 합니다");
}
`,
    hints: [
      "두 함수 모두 포인터 `p`에 `first`를 저장하고, `p`가 `last`와 같아질 때까지 한 원소씩 이동하며 반복합니다. 반복문은 `for (const int *p = first; p < last; p++)`입니다. 지금 가리키는 원소의 값은 `*p`로 읽습니다.",
      "`last`가 가리키는 위치에는 범위의 원소가 없습니다. 조건을 `p <= last`로 작성하면 범위 밖의 값을 읽으므로 `p < last`로 작성합니다.\n\n`max_in`은 처음 비교할 원소가 필요합니다. 빈 범위에는 원소가 없으므로 `first == last`이면 먼저 `NULL`을 반환합니다. 가장 큰 값을 0으로 정해 두고 비교하면 모두 음수일 때 틀립니다.",
      "`sum_range`는 `int sum = 0;`으로 시작해 반복문에서 `sum += *p;`를 실행하고 `sum`을 반환합니다.\n\n`max_in`은 `if (first == last) { return NULL; }` 다음에 `const int *best = first;`로 첫 원소의 주소를 저장합니다. 반복문은 `first + 1`부터 시작합니다. 반복문 안에서 `if (*p > *best) { best = p; }`를 실행하고, 끝나면 `best`를 반환합니다.",
    ],
    solution: c`
#include <stdio.h>

int sum_range(const int *first, const int *last) {
    int sum = 0;
    for (const int *p = first; p < last; p++) {
        sum += *p;
    }
    return sum;
}

const int *max_in(const int *first, const int *last) {
    if (first == last) {
        return NULL;
    }
    const int *best = first;
    for (const int *p = first + 1; p < last; p++) {
        if (*p > *best) {
            best = p;
        }
    }
    return best;
}

int main(void) {
    int rain[] = {4, 0, 17, 9, 17, 2};
    printf("%d\n", sum_range(rain, rain + 6));          // 49
    printf("%d\n", sum_range(rain + 1, rain + 4));      // 26
    const int *wettest = max_in(rain, rain + 6);
    if (wettest != NULL) {
        // 출력: 2번 날 17mm
        printf("%d번 날 %dmm\n", (int)(wettest - rain), *wettest);
    }
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "문자열 앞뒤의 공백 제거하기",
    prompt: md`
사용자가 입력한 문자열에는 앞뒤에 필요 없는 공백이 있을 수 있습니다. 문자열 앞뒤의 공백을 제거하는 함수 \`trim(text)\`를 완성합니다. 문자를 다른 위치로 복사하지 않고 **포인터를 이동하는 방법**으로 처리합니다.

**전달받는 값**: \`text\`는 내용을 바꿀 수 있는 문자열의 시작 주소입니다.

**반환하는 값**: 공백을 제거한 문자열의 시작 주소입니다.

**규칙**

1. 앞에 공백이 있으면 공백이 아닌 첫 문자의 주소를 반환합니다.
2. 뒤에 공백이 있으면 그 공백이 시작되는 위치에 널 문자 \`'\0'\`을 저장합니다.
3. 단어 사이의 공백은 그대로 둡니다.
4. 공백만 있는 문자열은 빈 문자열이 됩니다.

포인터 \`p\`가 가리키는 문자가 공백인지는 \`<ctype.h>\`의 \`isspace((unsigned char)*p)\`로 확인합니다. \`isspace\`에는 0 이상의 수를 전달해야 합니다. \`char\`의 값은 음수일 수도 있으므로 \`(unsigned char)\`로 변환해 전달합니다. 이 함수는 공백 문자이면 0이 아닌 값(참)을, 아니면 0(거짓)을 반환합니다. 줄바꿈 \`\n\`과 탭 \`\t\`도 공백 문자로 판정합니다.

**예**: 원래 문자열과 \`trim\`을 호출한 결과입니다.

| 원래 문자열 | 결과 |
| --- | --- |
| \`"   iced coffee \n"\` | \`"iced coffee"\` |
| \`"a b  c"\` | \`"a b  c"\` |
| \`"   "\` | \`""\` |
`,
    starter: c`
#include <ctype.h>
#include <stdio.h>
#include <string.h>

char *trim(char *text) {
    // TODO: text가 공백이 아닌 첫 문자를 가리킬 때까지
    // 다음 문자로 이동합니다.
    char *end = text + strlen(text);    // 널 문자가 있는 위치
    // TODO: end 바로 앞의 문자가 공백인 동안 end를 한 문자씩 앞으로 이동한
    // 뒤, end가 가리키는 위치에 널 문자를 저장합니다.
    return text;
}

int main(void) {
    char line[] = "   iced coffee \n";
    printf("[%s]\n", trim(line));    // [iced coffee]
    return 0;
}
`,
    tests: c`
TEST("앞뒤의 공백을 제거한다") {
    char a[] = "   iced coffee \n";
    CHECK_STR(trim(a), "iced coffee", "앞에 공백 세 개, 뒤에 공백과 줄바꿈이 있을 때");
    char b[] = "\tx ";
    CHECK_STR(trim(b), "x", "앞에 탭, 뒤에 공백이 있을 때");
}

TEST("제거할 공백이 없으면 그대로다") {
    char a[] = "a b  c";
    CHECK_STR(trim(a), "a b  c", "문자 사이에만 공백이 있을 때");
}

TEST("공백이 앞에만 있거나 뒤에만 있을 때") {
    char a[] = "  front";
    CHECK_STR(trim(a), "front", "공백이 앞에만 있을 때");
    char b[] = "back  ";
    CHECK_STR(trim(b), "back", "공백이 뒤에만 있을 때");
}

TEST("공백만 있는 문자열과 빈 문자열") {
    char a[] = "   ";
    CHECK_STR(trim(a), "", "공백 세 개만 있을 때");
    char b[] = "";
    CHECK_STR(trim(b), "", "빈 문자열");
}
`,
    hints: [
      "앞의 공백, 뒤의 공백 순서로 처리합니다. 앞의 공백은 `text`가 가리키는 문자가 공백인 동안 `text++`를 반복하면 제외됩니다. 널 문자는 공백 문자가 아니므로, 공백만 있는 문자열이어도 널 문자에서 반복이 끝납니다.",
      "`end`는 널 문자를 가리키므로 `end`가 아니라 바로 앞의 문자 `end[-1]`이 공백인지 확인합니다. `end[-1]`은 `*(end - 1)`과 같은 뜻입니다.\n\n빈 문자열에서는 `end`와 `text`가 같습니다. 이때 `end[-1]`을 읽으면 문자열보다 앞의 메모리를 읽게 됩니다. 따라서 `end > text`인지 먼저 확인합니다.",
      "앞의 공백은 `while (isspace((unsigned char)*text)) { text++; }`로 제외합니다. 시작 코드에 있는 `end`의 선언은 이 반복문 다음에 그대로 둡니다.\n\n뒤의 공백은 `while (end > text && isspace((unsigned char)end[-1])) { end--; }`로 확인합니다. 마지막으로 `*end = '\\0';`을 실행하고 `text`를 반환합니다.",
    ],
    solution: c`
#include <ctype.h>
#include <stdio.h>
#include <string.h>

char *trim(char *text) {
    while (isspace((unsigned char)*text)) {
        text++;
    }
    char *end = text + strlen(text);    // 널 문자가 있는 위치
    while (end > text && isspace((unsigned char)end[-1])) {
        end--;
    }
    *end = '\0';
    return text;
}

int main(void) {
    char line[] = "   iced coffee \n";
    printf("[%s]\n", trim(line));    // [iced coffee]
    return 0;
}
`,
  },
]);
