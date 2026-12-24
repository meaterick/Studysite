import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "실패한 검사에서 원인 찾기",
    faulty: true,
    prompt: md`
세 함수에 오류가 하나씩 있습니다. 실행하면 실패한 검사가 출력됩니다. 메시지에서 **무엇을 넣었을 때 틀리는지** 보고 원인을 찾아 고칩니다.

- \`largest(a, n)\`: 가장 큰 값. \`n\`은 1 이상입니다.
- \`average(a, n)\`: 평균. 소수점 아래까지 구합니다.
- \`count_words(text)\`: 낱말의 수. 낱말은 빈칸 하나 이상으로 나뉘고, 글의 앞뒤에도 빈칸이 있을 수 있습니다. 빈 글은 0개입니다.

\`main\`의 검사는 고치지 않습니다. 채점은 \`main\`에 없는 경우도 확인합니다.
`,
    starter: c`
#include <stdio.h>

// TODO: 실행해 실패한 검사를 읽고, 세 함수의 오류를 하나씩 고칩니다.
int largest(const int *a, int n) {
    int best = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] > best) {
            best = a[i];
        }
    }
    return best;
}

double average(const int *a, int n) {
    int sum = 0;
    for (int i = 0; i < n; i++) {
        sum += a[i];
    }
    return sum / n;
}

int count_words(const char *text) {
    int count = 0;
    for (int i = 0; text[i] != '\0'; i++) {
        if (text[i] == ' ') {
            count++;
        }
    }
    return count + 1;
}

int main(void) {
    int a[] = {3, 8, 2}, b[] = {-5, -2, -9}, d[] = {1, 2};
    if (largest(a, 3) != 8) printf("실패: largest({3, 8, 2})는 %d, 기대한 값은 8\n", largest(a, 3));
    if (largest(b, 3) != -2) printf("실패: largest({-5, -2, -9})는 %d, 기대한 값은 -2\n", largest(b, 3));
    if (average(d, 2) != 1.5) printf("실패: average({1, 2})는 %.2f, 기대한 값은 1.50\n", average(d, 2));
    if (count_words("read the book") != 3) printf("실패: count_words(\"read the book\")은 %d, 기대한 값은 3\n", count_words("read the book"));
    if (count_words("a  b") != 2) printf("실패: count_words(\"a  b\")는 %d, 기대한 값은 2\n", count_words("a  b"));
    if (count_words("") != 0) printf("실패: count_words(\"\")은 %d, 기대한 값은 0\n", count_words(""));
    printf("검사를 마쳤습니다\n");
    return 0;
}
`,
    tests: c`
TEST("largest: 음수만 있어도 가장 큰 값을 찾는다") {
    int a[] = {-5, -2, -9}, b[] = {-7}, d[] = {3, 8, 2}, e[] = {9, 1, 4};
    CHECK_EQ(largest(a, 3), -2, "{-5, -2, -9}에서 가장 큰 값");
    CHECK_EQ(largest(b, 1), -7, "{-7}에서 가장 큰 값");
    CHECK_EQ(largest(d, 3), 8, "{3, 8, 2}에서 가장 큰 값");
    CHECK_EQ(largest(e, 3), 9, "{9, 1, 4}에서 가장 큰 값");
}

TEST("average: 소수점 아래까지 구한다") {
    int a[] = {1, 2}, b[] = {4, 4, 5}, d[] = {-1, -2};
    CHECK_NEAR(average(a, 2), 1.5, 1e-9, "{1, 2}의 평균");
    CHECK_NEAR(average(b, 3), 13.0 / 3, 1e-9, "{4, 4, 5}의 평균");
    CHECK_NEAR(average(d, 2), -1.5, 1e-9, "{-1, -2}의 평균");
}

TEST("count_words: 빈칸이 여러 개여도 낱말만 센다") {
    CHECK_EQ(count_words("read the book"), 3, "\"read the book\"의 낱말 수");
    CHECK_EQ(count_words("a  b"), 2, "\"a  b\"의 낱말 수");
    CHECK_EQ(count_words("a b    c"), 3, "\"a b    c\"의 낱말 수");
}

TEST("count_words: 앞뒤의 빈칸과 빈 글을 다룬다") {
    CHECK_EQ(count_words(""), 0, "빈 글의 낱말 수");
    CHECK_EQ(count_words("   "), 0, "빈칸만 있는 글의 낱말 수");
    CHECK_EQ(count_words(" one two "), 2, "\" one two \"의 낱말 수");
    CHECK_EQ(count_words("x"), 1, "\"x\"의 낱말 수");
}
`,
    hints: [
      "맞는 경우와 틀린 경우를 나란히 놓고 무엇이 다른지 봅니다. `largest`는 양수에서는 맞고 음수에서만 틀리고, `count_words`는 빈칸이 하나씩일 때만 맞습니다.",
      "`count_words`는 빈칸의 수가 아니라 **낱말이 시작하는 자리**를 세어야 합니다. 빈칸이 아닌 글자의 바로 앞이 빈칸이거나 글의 처음이면 시작하는 자리입니다.",
      "`best = a[0]`에서 시작하고, `(double)sum / n`으로 나눕니다. 낱말은 `if (text[i] != ' ' && (i == 0 || text[i - 1] == ' ')) count++;`로 세고 `count`를 그대로 돌려줍니다.",
    ],
    solution: c`
#include <stdio.h>

int largest(const int *a, int n) {
    int best = a[0];
    for (int i = 1; i < n; i++) {
        if (a[i] > best) {
            best = a[i];
        }
    }
    return best;
}

double average(const int *a, int n) {
    int sum = 0;
    for (int i = 0; i < n; i++) {
        sum += a[i];
    }
    return (double)sum / n;
}

int count_words(const char *text) {
    int count = 0;
    for (int i = 0; text[i] != '\0'; i++) {
        if (text[i] != ' ' && (i == 0 || text[i - 1] == ' ')) {
            count++;
        }
    }
    return count;
}

int main(void) {
    int a[] = {3, 8, 2}, b[] = {-5, -2, -9}, d[] = {1, 2};
    if (largest(a, 3) != 8) printf("실패: largest({3, 8, 2})는 %d, 기대한 값은 8\n", largest(a, 3));
    if (largest(b, 3) != -2) printf("실패: largest({-5, -2, -9})는 %d, 기대한 값은 -2\n", largest(b, 3));
    if (average(d, 2) != 1.5) printf("실패: average({1, 2})는 %.2f, 기대한 값은 1.50\n", average(d, 2));
    if (count_words("read the book") != 3) printf("실패: count_words(\"read the book\")은 %d, 기대한 값은 3\n", count_words("read the book"));
    if (count_words("a  b") != 2) printf("실패: count_words(\"a  b\")는 %d, 기대한 값은 2\n", count_words("a  b"));
    if (count_words("") != 0) printf("실패: count_words(\"\")은 %d, 기대한 값은 0\n", count_words(""));
    printf("검사를 마쳤습니다\n");
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "틀린 구현을 걸러 내는 테스트",
    prompt: md`
이번에는 함수가 아니라 **테스트**를 만듭니다. 점수를 등급으로 바꾸는 함수의 규칙은 다음과 같습니다. 점수는 0에서 100 사이입니다.

| 점수 | 90 이상 | 80 이상 | 70 이상 | 그 밖 |
| --- | --- | --- | --- | --- |
| 등급 | \`'A'\` | \`'B'\` | \`'C'\` | \`'F'\` |

\`passes_all\`은 등급 함수를 \`grade\`라는 이름으로 넘겨받습니다. 보통 함수처럼 \`grade(95)\`로 부릅니다. 모든 경우에 기대한 등급이 나오면 \`true\`, 하나라도 다르면 \`false\`를 돌려줍니다.

\`cases\`에 경우를 더해, 규칙을 지킨 구현은 통과시키고 **틀린 구현은 모두 걸러 내십시오.** 채점은 기준을 하나씩 어긋나게 만든 구현들을 넘겨 확인합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool passes_all(char (*grade)(int score)) {
    struct { int score; char expected; } cases[] = {
        {95, 'A'},
        // TODO: 틀린 구현을 걸러 낼 경우를 더합니다.
    };
    // TODO: 하나라도 기대한 등급과 다르면 false를 돌려줍니다.
    return true;
}

/* 규칙을 지킨 구현 */
char good_grade(int score) {
    return score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : 'F';
}

/* 90점이 B가 되는 틀린 구현 */
char strict_grade(int score) {
    return score > 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : 'F';
}

int main(void) {
    printf("바른 구현: %s\n", passes_all(good_grade) ? "통과" : "걸러 냄");      // 통과
    printf("틀린 구현: %s\n", passes_all(strict_grade) ? "통과" : "걸러 냄");    // 걸러 냄
    return 0;
}
`,
    tests: c`
static int calls;
static char right(int s) { calls++; return s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : 'F'; }
static char right2(int s) {
    static const char table[] = {'F', 'F', 'F', 'F', 'F', 'F', 'F', 'C', 'B', 'A', 'A'};
    return s < 0 || s > 100 ? '?' : table[s / 10];
}
static char a_high(int s) { return s > 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : 'F'; }
static char b_high(int s) { return s >= 90 ? 'A' : s > 80 ? 'B' : s >= 70 ? 'C' : 'F'; }
static char c_high(int s) { return s >= 90 ? 'A' : s >= 80 ? 'B' : s > 70 ? 'C' : 'F'; }
static char a_low(int s) { return s >= 89 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : 'F'; }
static char b_low(int s) { return s >= 90 ? 'A' : s >= 79 ? 'B' : s >= 70 ? 'C' : 'F'; }
static char c_low(int s) { return s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 69 ? 'C' : 'F'; }
static char no_full(int s) { return s >= 90 && s < 100 ? 'A' : s >= 80 && s < 90 ? 'B' : s >= 70 && s < 80 ? 'C' : 'F'; }
static char no_zero(int s) { return s == 0 ? '?' : right(s); }
static char only_a(int s) { (void)s; return 'A'; }

TEST("규칙을 지킨 구현은 통과시킨다") {
    CHECK_EQ(passes_all(right), true, "조건문으로 만든 바른 구현");
    CHECK_EQ(passes_all(right2), true, "표로 만든 바른 구현");
    CHECK(calls >= 2, "grade를 여러 점수로 불러야 합니다");
}

TEST("언제나 A를 주는 구현을 걸러 낸다") {
    CHECK_EQ(passes_all(only_a), false, "언제나 A를 주는 구현");
}

TEST("기준 점수에서 틀리는 구현을 걸러 낸다") {
    CHECK_EQ(passes_all(a_high), false, "90점에 A를 주지 않는 구현");
    CHECK_EQ(passes_all(b_high), false, "80점에 B를 주지 않는 구현");
    CHECK_EQ(passes_all(c_high), false, "70점에 C를 주지 않는 구현");
}

TEST("기준보다 1점 낮을 때 틀리는 구현을 걸러 낸다") {
    CHECK_EQ(passes_all(a_low), false, "89점에 A를 주는 구현");
    CHECK_EQ(passes_all(b_low), false, "79점에 B를 주는 구현");
    CHECK_EQ(passes_all(c_low), false, "69점에 C를 주는 구현");
}

TEST("양 끝의 점수에서 틀리는 구현을 걸러 낸다") {
    CHECK_EQ(passes_all(no_full), false, "100점을 빠뜨린 구현");
    CHECK_EQ(passes_all(no_zero), false, "0점을 빠뜨린 구현");
}
`,
    hints: [
      "먼저 `cases`의 모든 경우를 도는 반복을 완성합니다. 경우의 수는 `sizeof(cases) / sizeof(cases[0])`이고, 틀린 경우를 만나면 바로 `false`를 돌려줍니다.",
      "기준 점수마다 두 값이 필요합니다. 기준 그 값과 1점 낮은 값입니다. 가장 낮은 점수와 가장 높은 점수도 잊지 않습니다.",
      "경우는 `{100, 'A'}, {90, 'A'}, {89, 'B'}, {80, 'B'}, {79, 'C'}, {70, 'C'}, {69, 'F'}, {0, 'F'}`이고, 반복 안에서 `if (grade(cases[i].score) != cases[i].expected) return false;`로 비교합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

bool passes_all(char (*grade)(int score)) {
    struct { int score; char expected; } cases[] = {
        {100, 'A'}, {90, 'A'},
        {89, 'B'}, {80, 'B'},
        {79, 'C'}, {70, 'C'},
        {69, 'F'}, {0, 'F'},
    };
    int count = sizeof(cases) / sizeof(cases[0]);
    for (int i = 0; i < count; i++) {
        if (grade(cases[i].score) != cases[i].expected) {
            return false;
        }
    }
    return true;
}

/* 규칙을 지킨 구현 */
char good_grade(int score) {
    return score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : 'F';
}

/* 90점이 B가 되는 틀린 구현 */
char strict_grade(int score) {
    return score > 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : 'F';
}

int main(void) {
    printf("바른 구현: %s\n", passes_all(good_grade) ? "통과" : "걸러 냄");      // 통과
    printf("틀린 구현: %s\n", passes_all(strict_grade) ? "통과" : "걸러 냄");    // 걸러 냄
    return 0;
}
`,
  },
]);
