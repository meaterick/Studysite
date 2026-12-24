import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "사전에서 낱말 찾기",
    prompt: md`
사전 순서로 정렬된 낱말 배열에서 \`target\`의 번호를 이분 탐색으로 찾는 \`find_word\`를 완성합니다.

- 없으면 -1을 돌려줍니다.
- 앞에서부터 하나씩 비교하지 않습니다. 비교는 \`compare\` 함수로만 하고, 이 함수가 비교한 횟수를 셉니다. 낱말이 1,000개이면 열 번 안에 찾아야 합니다.

\`compare(a, b)\`는 \`strcmp\`처럼 앞이면 음수, 같으면 0, 뒤이면 양수를 돌려줍니다.
`,
    starter: c`
#include <stdio.h>
#include <string.h>

int compared = 0;

int compare(const char *a, const char *b) {
    compared++;
    return strcmp(a, b);
}

int find_word(const char *words[], int n, const char *target) {
    int lo = 0, hi = n;    // lo번부터 hi번 앞까지 남았다
    // TODO: 가운데 낱말과 비교하며 범위를 줄입니다.
    return -1;
}

int main(void) {
    const char *words[] = {"apple", "banana", "cherry", "grape", "lemon", "melon", "peach"};
    printf("%d\n", find_word(words, 7, "grape"));    // 3
    printf("%d\n", find_word(words, 7, "kiwi"));     // -1
    return 0;
}
`,
    tests: c`
static const char *fruits[] = {"apple", "banana", "cherry", "grape", "lemon", "melon", "peach"};

TEST("모든 낱말을 찾는다") {
    for (int i = 0; i < 7; i++) {
        CHECK_EQ(find_word(fruits, 7, fruits[i]), i, "%s", fruits[i]);
    }
}

TEST("없는 낱말은 -1") {
    CHECK_EQ(find_word(fruits, 7, "kiwi"), -1, "가운데에 들어갈 kiwi");
    CHECK_EQ(find_word(fruits, 7, "aaa"), -1, "맨 앞보다 앞인 aaa");
    CHECK_EQ(find_word(fruits, 7, "zebra"), -1, "맨 뒤보다 뒤인 zebra");
    CHECK_EQ(find_word(fruits, 0, "apple"), -1, "낱말이 없을 때");
}

TEST("1,000개에서 열 번 안에 찾는다") {
    static char texts[1000][8];
    static const char *words[1000];
    for (int i = 0; i < 1000; i++) {
        snprintf(texts[i], sizeof(texts[i]), "w%03d", i);
        words[i] = texts[i];
    }
    int targets[] = {0, 1, 499, 500, 998, 999};
    for (int i = 0; i < 6; i++) {
        compared = 0;
        CHECK_EQ(find_word(words, 1000, texts[targets[i]]), targets[i], "%s", texts[targets[i]]);
        CHECK(compared <= 10, "낱말마다 compare를 열 번 넘게 부르지 않습니다");
        CHECK(compared > 0, "비교는 compare로 합니다");
    }
}
`,
    hints: [
      "본문의 `binary_search`에서 값을 비교하는 부분만 글의 비교로 바꿉니다. 결과를 변수에 담아 0인지, 음수인지, 양수인지 봅니다.",
      "한 번 돌 때 `compare`를 두 번 부르면 열 번을 넘습니다. 한 번만 불러 결과를 여러 번 씁니다. `compare(words[mid], target)`이 음수이면 가운데 낱말이 앞이므로 오른쪽을 봅니다.",
      "`while (lo < hi) { int mid = lo + (hi - lo) / 2; int order = compare(words[mid], target); if (order == 0) return mid; if (order < 0) lo = mid + 1; else hi = mid; }`입니다.",
    ],
    solution: c`
#include <stdio.h>
#include <string.h>

int compared = 0;

int compare(const char *a, const char *b) {
    compared++;
    return strcmp(a, b);
}

int find_word(const char *words[], int n, const char *target) {
    int lo = 0, hi = n;    // lo번부터 hi번 앞까지 남았다
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        int order = compare(words[mid], target);
        if (order == 0) {
            return mid;
        }
        if (order < 0) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    return -1;
}

int main(void) {
    const char *words[] = {"apple", "banana", "cherry", "grape", "lemon", "melon", "peach"};
    printf("%d\n", find_word(words, 7, "grape"));    // 3
    printf("%d\n", find_word(words, 7, "kiwi"));     // -1
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "점수대에 든 사람 세기",
    prompt: md`
정렬된 점수 배열에서 두 함수를 완성합니다.

- \`lower_bound(values, n, target)\`은 \`target\` **이상인 첫 번째 칸**의 번호를 돌려줍니다. 모두 작으면 \`n\`입니다.
- \`count_between(values, n, low, high)\`는 \`low\` 이상 \`high\` 이하인 값의 수를 돌려줍니다. 배열을 훑어 세지 말고 \`lower_bound\`를 두 번 불러 구합니다.

100만 명의 점수에서도 값을 40개 남짓만 읽고 답할 수 있습니다.
`,
    starter: c`
#include <stdio.h>

int lower_bound(const int values[], int n, int target) {
    // TODO: target 이상인 첫 번째 칸을 이분 탐색으로 찾습니다.
    return 0;
}

int count_between(const int values[], int n, int low, int high) {
    // TODO: lower_bound를 두 번 불러 그 차이로 구합니다.
    return 0;
}

int main(void) {
    int scores[] = {40, 55, 60, 60, 60, 72, 85, 90};
    printf("%d\n", lower_bound(scores, 8, 60));          // 2
    printf("%d명\n", count_between(scores, 8, 60, 85));   // 5명
    return 0;
}
`,
    tests: c`
static int scores[] = {40, 55, 60, 60, 60, 72, 85, 90};

TEST("lower_bound: 같은 값이 여럿이면 맨 앞") {
    CHECK_EQ(lower_bound(scores, 8, 60), 2, "60 이상인 첫 칸");
    CHECK_EQ(lower_bound(scores, 8, 40), 0, "40 이상인 첫 칸");
    CHECK_EQ(lower_bound(scores, 8, 90), 7, "90 이상인 첫 칸");
}

TEST("lower_bound: 없는 값은 들어갈 자리") {
    CHECK_EQ(lower_bound(scores, 8, 61), 5, "61 이상인 첫 칸");
    CHECK_EQ(lower_bound(scores, 8, 0), 0, "모두 0보다 클 때");
    CHECK_EQ(lower_bound(scores, 8, 91), 8, "모두 91보다 작을 때");
    CHECK_EQ(lower_bound(scores, 0, 5), 0, "값이 없을 때");
}

TEST("count_between: 양쪽 끝을 포함한다") {
    CHECK_EQ(count_between(scores, 8, 60, 85), 5, "60 이상 85 이하");
    CHECK_EQ(count_between(scores, 8, 60, 60), 3, "60만");
    CHECK_EQ(count_between(scores, 8, 0, 100), 8, "0 이상 100 이하");
    CHECK_EQ(count_between(scores, 8, 61, 71), 0, "61 이상 71 이하");
    CHECK_EQ(count_between(scores, 8, 90, 90), 1, "맨 끝의 90만");
}

TEST("큰 배열에서 금방 끝난다") {
    static int big[1000000];
    for (int i = 0; i < 1000000; i++) {
        big[i] = i / 2;
    }
    int total = 0;
    for (int i = 0; i < 20000; i++) {
        total += count_between(big, 1000000, i, i);
    }
    CHECK_EQ(total, 40000, "0부터 19,999까지 한 값씩 센 수의 합");
}
`,
    hints: [
      "본문의 `lower_bound`는 값을 찾아도 멈추지 않습니다. 가운데 값이 `target`보다 작을 때만 오른쪽을 보고, 같거나 크면 왼쪽을 봅니다.",
      "`high` 이하인 값의 끝은 \"`high`보다 큰 첫 번째 칸\"입니다. 정수에서는 `high + 1` 이상인 첫 번째 칸과 같습니다. `lower_bound(high)`를 쓰면 `high`와 같은 값을 빠뜨립니다.",
      "`return lower_bound(values, n, high + 1) - lower_bound(values, n, low);`입니다.",
    ],
    solution: c`
#include <stdio.h>

int lower_bound(const int values[], int n, int target) {
    int lo = 0, hi = n;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (values[mid] < target) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    return lo;
}

int count_between(const int values[], int n, int low, int high) {
    return lower_bound(values, n, high + 1) - lower_bound(values, n, low);
}

int main(void) {
    int scores[] = {40, 55, 60, 60, 60, 72, 85, 90};
    printf("%d\n", lower_bound(scores, 8, 60));          // 2
    printf("%d명\n", count_between(scores, 8, 60, 85));   // 5명
    return 0;
}
`,
  },
]);
