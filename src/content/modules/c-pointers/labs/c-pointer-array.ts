import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "시작과 끝으로 넘긴 범위",
    prompt: md`
범위를 \`first\`(첫 칸)와 \`last\`(마지막 칸 **다음**)로 받는 두 함수를 포인터를 옮겨 가며 완성합니다. 배열의 일부만 넘길 수 있습니다.

- \`sum_range(first, last)\`는 범위의 합계를 돌려줍니다. 두 값이 같으면 빈 범위이므로 0입니다.
- \`max_in(first, last)\`는 가장 큰 값이 있는 칸의 **주소**를 돌려줍니다. 같은 값이면 앞의 칸이고, 빈 범위이면 \`NULL\`입니다.
`,
    starter: c`
#include <stdio.h>

int sum_range(const int *first, const int *last) {
    // TODO: first부터 last 앞까지 더합니다.
    return 0;
}

const int *max_in(const int *first, const int *last) {
    // TODO: 빈 범위를 먼저 확인하고, 가장 큰 칸의 주소를 찾습니다.
    return NULL;
}

int main(void) {
    int rain[] = {4, 0, 17, 9, 17, 2};
    printf("%d\n", sum_range(rain, rain + 6));          // 49
    printf("%d\n", sum_range(rain + 1, rain + 4));      // 26
    const int *wettest = max_in(rain, rain + 6);
    if (wettest != NULL) {
        printf("%d번 날 %dmm\n", (int)(wettest - rain), *wettest);   // 2번 날 17mm
    }
    return 0;
}
`,
    tests: c`
static const int A[] = {4, 0, 17, 9, 17, 2};

TEST("sum_range: 범위 안의 칸만 더한다") {
    CHECK_EQ(sum_range(A, A + 6), 49, "여섯 칸 모두");
    CHECK_EQ(sum_range(A + 1, A + 4), 26, "1번부터 3번 칸까지");
    CHECK_EQ(sum_range(A + 5, A + 6), 2, "마지막 한 칸");
}

TEST("sum_range: 빈 범위는 0") {
    CHECK_EQ(sum_range(A + 2, A + 2), 0, "시작과 끝이 같을 때");
}

TEST("max_in: 가장 큰 값이 있는 칸의 주소") {
    CHECK_EQ(max_in(A, A + 6) - A, 2, "전체에서 찾은 칸 번호(같은 값이면 앞의 칸)");
    CHECK_EQ(max_in(A + 3, A + 6) - A, 4, "3번부터 5번 칸까지에서 찾은 칸 번호");
}

TEST("max_in: 모두 음수이거나 한 칸뿐일 때") {
    static const int cold[] = {-8, -3, -5};
    CHECK_EQ(max_in(cold, cold + 3) - cold, 1, "모두 음수일 때 찾은 칸 번호");
    CHECK_EQ(max_in(cold, cold + 1) - cold, 0, "한 칸뿐일 때 찾은 칸 번호");
}

TEST("max_in: 빈 범위는 NULL") {
    CHECK(max_in(A, A) == NULL, "빈 범위에서는 NULL을 돌려줍니다");
}
`,
    hints: [
      "반복은 `for (const int *p = first; p < last; p++)`입니다. 값은 `*p`로 읽습니다.",
      "`last`가 가리키는 자리에는 값이 없습니다. `p <= last`로 돌면 범위 밖을 읽습니다. `max_in`은 비교할 첫 값이 필요하므로 빈 범위를 먼저 돌려보냅니다.",
      "`max_in`은 `if (first == last) return NULL; const int *best = first; for (const int *p = first + 1; p < last; p++) if (*p > *best) best = p; return best;`입니다.",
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
        printf("%d번 날 %dmm\n", (int)(wettest - rain), *wettest);   // 2번 날 17mm
    }
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "앞뒤의 빈칸 떼기",
    prompt: md`
문자열의 앞뒤에 있는 빈칸을 떼는 \`trim\`을 완성합니다. 글자를 옮기지 않고 **포인터를 옮겨** 해결합니다.

- 앞의 빈칸을 건너뛴 자리를 돌려줍니다.
- 뒤의 빈칸이 시작하는 자리에 끝 표시를 넣습니다.
- 글 사이의 빈칸은 그대로 둡니다. 빈칸뿐인 글은 빈 문자열이 됩니다.

빈칸인지는 \`isspace((unsigned char)*p)\`로 확인합니다. 줄바꿈과 탭도 빈칸입니다.
`,
    starter: c`
#include <ctype.h>
#include <stdio.h>
#include <string.h>

char *trim(char *text) {
    // TODO: 앞의 빈칸이 아닌 첫 자리로 text를 옮깁니다.
    char *end = text + strlen(text);    // 끝 표시가 있는 자리
    // TODO: 바로 앞 글자가 빈칸인 동안 end를 앞으로 옮기고, 그 자리에 끝 표시를 넣습니다.
    return text;
}

int main(void) {
    char line[] = "   iced coffee \n";
    printf("[%s]\n", trim(line));    // [iced coffee]
    return 0;
}
`,
    tests: c`
TEST("앞뒤의 빈칸을 뗀다") {
    char a[] = "   iced coffee \n";
    CHECK_STR(trim(a), "iced coffee", "앞에 셋, 뒤에 둘이 있을 때");
    char b[] = "\tx ";
    CHECK_STR(trim(b), "x", "탭과 빈칸이 있을 때");
}

TEST("뗄 빈칸이 없으면 그대로다") {
    char a[] = "a b  c";
    CHECK_STR(trim(a), "a b  c", "가운데에만 빈칸이 있을 때");
}

TEST("앞에만, 뒤에만 있을 때") {
    char a[] = "  front";
    CHECK_STR(trim(a), "front", "앞에만 있을 때");
    char b[] = "back  ";
    CHECK_STR(trim(b), "back", "뒤에만 있을 때");
}

TEST("빈칸뿐인 글과 빈 글") {
    char a[] = "   ";
    CHECK_STR(trim(a), "", "빈칸 셋");
    char b[] = "";
    CHECK_STR(trim(b), "", "빈 문자열");
}
`,
    hints: [
      "앞은 `while (isspace((unsigned char)*text)) { text++; }`로 건너뜁니다. 끝 표시는 빈칸이 아니므로 저절로 멈춥니다.",
      "뒤는 `end`가 아니라 바로 앞의 글자 `end[-1]`을 봅니다. 글이 비었을 때 배열 앞으로 나가지 않도록 `end > text`를 먼저 확인합니다.",
      "`while (end > text && isspace((unsigned char)end[-1])) { end--; } *end = '\\0';`입니다. 앞을 먼저 건너뛴 **뒤에** `end`를 구해야 합니다.",
    ],
    solution: c`
#include <ctype.h>
#include <stdio.h>
#include <string.h>

char *trim(char *text) {
    while (isspace((unsigned char)*text)) {
        text++;
    }
    char *end = text + strlen(text);    // 끝 표시가 있는 자리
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
