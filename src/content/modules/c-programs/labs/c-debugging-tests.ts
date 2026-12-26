import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "실패한 검사에서 원인 찾기",
    faulty: true,
    prompt: md`
세 함수 \`largest\`, \`average\`, \`count_words\`에 오류가 하나씩 있습니다. 실패 메시지를 읽고 원인을 찾아 세 함수를 수정합니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`largest(a, n)\` | 정수 배열 \`a\`, 원소의 개수 \`n\` | 가장 큰 원소의 값 |
| \`average(a, n)\` | 정수 배열 \`a\`, 원소의 개수 \`n\` | 소수점 아래까지 구한 평균 |
| \`count_words(text)\` | 문자열 \`text\` | 단어의 수 |

**규칙**

1. \`n\`은 항상 1 이상입니다.
2. 단어는 공백이 아닌 문자가 이어진 부분입니다. 단어와 단어 사이에는 공백이 하나 이상 있습니다.
3. 문자열의 앞뒤에도 공백이 있을 수 있습니다.
4. 빈 문자열과 공백만 있는 문자열의 단어 수는 0입니다.

**입력과 결과의 예**

| 입력 | 맞는 결과 |
| --- | --- |
| \`{-5, -2, -9}\`의 가장 큰 값 | -2 |
| \`{1, 2}\`의 평균 | 1.5 |
| \`"a  b"\`(공백 두 개)의 단어 수 | 2 |
| \`" one two "\`의 단어 수 | 2 |

**진행 순서**

1. 코드를 그대로 실행해 실패 메시지를 읽습니다. 메시지에는 입력, 실제 결과, 기대한 값이 있습니다.
2. 같은 함수에서 통과한 입력과 실패한 입력을 비교해 원인을 추정합니다.
3. 한 함수를 수정하고 다시 실행합니다. 실패 메시지가 모두 없어질 때까지 반복합니다.

\`main\`의 검사는 수정하지 않습니다. 채점은 \`main\`에 없는 입력도 확인합니다.
`,
    starter: c`
#include <stdio.h>

// TODO: 먼저 실행해 실패 메시지를 읽고, 아래 세 함수의
// 오류를 하나씩 수정합니다.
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

TEST("count_words: 공백이 여러 개 이어져도 단어의 수를 구한다") {
    CHECK_EQ(count_words("read the book"), 3, "\"read the book\"의 단어 수");
    CHECK_EQ(count_words("a  b"), 2, "\"a  b\"의 단어 수");
    CHECK_EQ(count_words("a b    c"), 3, "\"a b    c\"의 단어 수");
}

TEST("count_words: 앞뒤의 공백과 빈 문자열을 처리한다") {
    CHECK_EQ(count_words(""), 0, "빈 문자열의 단어 수");
    CHECK_EQ(count_words("   "), 0, "공백만 있는 문자열의 단어 수");
    CHECK_EQ(count_words(" one two "), 2, "\" one two \"의 단어 수");
    CHECK_EQ(count_words("x"), 1, "\"x\"의 단어 수");
}
`,
    hints: [
      "먼저 코드를 실행해 함수마다 통과한 입력과 실패한 입력의 차이를 찾습니다. `largest`는 양수만 있으면 맞고 음수만 있으면 0을 반환합니다. `average`는 1.50이어야 하는데 1.00을 반환합니다. `count_words`는 공백이 하나씩 있으면 맞고, 공백이 이어지거나 빈 문자열이면 실제보다 큰 수를 반환합니다.",
      "`largest`는 `best`의 초깃값이 배열에 없는 0인 것이 원인입니다. `average`의 `sum / n`은 정수끼리 나누므로 소수점 아래가 없어집니다. `count_words`는 공백의 수가 아니라 단어가 시작하는 위치의 수를 구해야 합니다. 공백이 아닌 문자가 문자열의 첫 문자이거나 바로 앞의 문자가 공백이면, 그 문자에서 단어가 시작합니다.",
      "`largest`는 `int best = a[0];`으로 시작하고, `average`는 `return (double)sum / n;`으로 반환합니다. `count_words`의 조건은 `if (text[i] != ' ' && (i == 0 || text[i - 1] == ' '))`로 바꿉니다. 마지막 줄은 `return count;`로 수정합니다. `i == 0`을 먼저 확인해야 첫 문자에서 `text[-1]`을 읽지 않습니다.",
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
점수를 등급으로 바꾸는 함수가 규칙을 지키는지 검사하는 테스트 함수 \`passes_all(grade)\`를 완성합니다. 등급의 규칙은 다음과 같고, 점수는 0 이상 100 이하의 정수입니다.

| 점수 | 90 이상 | 80 이상 90 미만 | 70 이상 80 미만 | 70 미만 |
| --- | --- | --- | --- | --- |
| 등급 | \`'A'\` | \`'B'\` | \`'C'\` | \`'F'\` |

같은 규칙을 코드로 작성하는 방법은 여러 가지입니다. 이렇게 작성한 함수 하나하나를 구현이라 합니다. \`passes_all\`은 규칙을 지킨 구현과 틀린 구현을 구분해야 합니다.

**전달받는 값**: 검사할 구현의 주소를 저장한 함수 포인터 \`grade\`입니다. 일반 함수처럼 \`grade(95)\`로 호출하면 95점의 등급을 반환합니다.

**반환하는 값**: 모든 경우에 기대한 등급이 나오면 \`true\`, 하나라도 다르면 \`false\`입니다. 틀린 구현에 \`false\`를 반환하는 것을 "걸러 낸다"라고 합니다.

**할 일**

1. 배열 \`cases\`에 점수와 기대한 등급을 추가합니다. 틀린 구현에서 결과가 달라지는 점수를 선택해야 합니다.
2. \`cases\`의 모든 점수로 \`grade\`를 호출하고 반환값을 기대한 등급과 비교합니다.

**예**

- \`passes_all(good_grade)\`는 \`true\`를 반환합니다. \`good_grade\`는 규칙을 지킨 구현입니다.
- \`passes_all(strict_grade)\`는 \`false\`를 반환합니다. \`strict_grade\`는 90점에 \`'B'\`를 반환하는 틀린 구현입니다.

시작 코드의 \`조건 ? 값1 : 값2\`는 조건이 참이면 값1, 거짓이면 값2가 되는 식입니다. \`good_grade\`는 이 식을 이어 작성해, 앞에서부터 처음으로 참인 조건의 등급을 반환합니다.

채점은 규칙을 지킨 구현과, 일부 점수에서만 틀리는 여러 구현을 \`passes_all\`에 전달해 확인합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

bool passes_all(char (*grade)(int score)) {
    struct { int score; char expected; } cases[] = {
        {95, 'A'},
        // TODO: 틀린 구현을 걸러 낼 점수와 기대한 등급을 추가합니다.
    };
    // TODO: 모든 경우를 검사하고, 하나라도 기대한 등급과
    // 다르면 false를 반환합니다.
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
    // 출력: 통과
    printf("바른 구현: %s\n", passes_all(good_grade) ? "통과" : "걸러 냄");
    // 출력: 걸러 냄
    printf("틀린 구현: %s\n", passes_all(strict_grade) ? "통과" : "걸러 냄");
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
    CHECK(calls >= 2, "grade를 여러 점수로 호출해야 합니다");
}

TEST("항상 A를 반환하는 구현을 걸러 낸다") {
    CHECK_EQ(passes_all(only_a), false, "항상 A를 반환하는 구현");
}

TEST("기준 점수에서 틀리는 구현을 걸러 낸다") {
    CHECK_EQ(passes_all(a_high), false, "90점에 A를 반환하지 않는 구현");
    CHECK_EQ(passes_all(b_high), false, "80점에 B를 반환하지 않는 구현");
    CHECK_EQ(passes_all(c_high), false, "70점에 C를 반환하지 않는 구현");
}

TEST("기준보다 1점 낮을 때 틀리는 구현을 걸러 낸다") {
    CHECK_EQ(passes_all(a_low), false, "89점에 A를 반환하는 구현");
    CHECK_EQ(passes_all(b_low), false, "79점에 B를 반환하는 구현");
    CHECK_EQ(passes_all(c_low), false, "69점에 C를 반환하는 구현");
}

TEST("양 끝의 점수에서 틀리는 구현을 걸러 낸다") {
    CHECK_EQ(passes_all(no_full), false, "100점에 A를 반환하지 않는 구현");
    CHECK_EQ(passes_all(no_zero), false, "0점에 F를 반환하지 않는 구현");
}
`,
    hints: [
      "먼저 `cases`의 모든 경우를 검사하는 반복문을 작성합니다. 경우의 수는 `sizeof(cases) / sizeof(cases[0])`입니다. `grade(cases[i].score)`의 반환값이 `cases[i].expected`와 다르면 바로 `false`를 반환합니다. 반복이 끝날 때까지 기대한 등급과 다른 결과가 없으면 `true`를 반환합니다.",
      "점수는 경계값으로 선택합니다. 기준 점수 90, 80, 70마다 기준 점수와 1점 낮은 점수가 모두 필요합니다. 기준 점수만 검사하면 89점에 `'A'`를 반환하는 구현을 걸러 내지 못합니다. 가장 낮은 점수 0과 가장 높은 점수 100도 추가합니다.",
      "`'A'`가 나와야 하는 경우는 `{100, 'A'}, {90, 'A'}`이고, `'B'`는 `{89, 'B'}, {80, 'B'}`입니다. `'C'`는 `{79, 'C'}, {70, 'C'}`이고, `'F'`는 `{69, 'F'}, {0, 'F'}`입니다. 반복문 안에서는 `if (grade(cases[i].score) != cases[i].expected) return false;`로 비교합니다.",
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
    // 출력: 통과
    printf("바른 구현: %s\n", passes_all(good_grade) ? "통과" : "걸러 냄");
    // 출력: 걸러 냄
    printf("틀린 구현: %s\n", passes_all(strict_grade) ? "통과" : "걸러 냄");
    return 0;
}
`,
  },
]);
