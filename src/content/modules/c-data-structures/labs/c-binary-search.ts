import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "정렬된 단어 배열에서 단어 찾기",
    prompt: md`
사전 순서로 정렬된 단어 배열에서 \`target\`과 같은 단어의 인덱스를 이진 탐색으로 찾는 함수 \`find_word(words, n, target)\`을 완성합니다.

**전달받는 값**

- \`words\`: 단어를 가리키는 포인터의 배열입니다. \`words[i]\`가 단어 하나입니다.
- \`n\`: 단어의 수입니다. 0일 수도 있습니다.
- \`target\`: 찾을 단어입니다.

**반환하는 값**: 찾은 단어의 인덱스입니다. 없으면 -1입니다.

**규칙**

1. 단어는 시작 코드의 \`compare(a, b)\`로만 비교합니다. 이 함수는 \`strcmp\`처럼 \`a\`가 사전 순서로 앞이면 음수, 같으면 0, 뒤이면 양수를 반환합니다.
2. \`compare\`는 호출될 때마다 변수 \`compared\`를 1 늘려 비교 횟수를 기록합니다.
3. 단어가 1,000개일 때 비교 횟수가 10번을 넘지 않아야 합니다. 앞에서부터 하나씩 비교하면 이 조건을 만족하지 못합니다.

**예**: 배열이 \`{"apple", "banana", "cherry", "grape", "lemon", "melon", "peach"}\`이면 \`grape\`의 결과는 3, \`kiwi\`의 결과는 -1입니다.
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
    int lo = 0, hi = n;    // 찾을 범위: 인덱스 lo부터 hi - 1까지
    // TODO: 가운데 단어와 비교하면서 범위를 절반씩 줄입니다.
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

TEST("배열에 있는 모든 단어를 찾는다") {
    for (int i = 0; i < 7; i++) {
        CHECK_EQ(find_word(fruits, 7, fruits[i]), i, "%s", fruits[i]);
    }
}

TEST("없는 단어이면 -1을 반환한다") {
    CHECK_EQ(find_word(fruits, 7, "kiwi"), -1, "사전 순서로 grape와 lemon 사이인 kiwi");
    CHECK_EQ(find_word(fruits, 7, "aaa"), -1, "첫 단어보다 앞인 aaa");
    CHECK_EQ(find_word(fruits, 7, "zebra"), -1, "마지막 단어보다 뒤인 zebra");
    CHECK_EQ(find_word(fruits, 0, "apple"), -1, "단어가 0개일 때");
}

TEST("단어 1,000개에서 10번 이하의 비교로 찾는다") {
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
        CHECK(compared <= 10, "단어 하나를 찾을 때 compare를 10번 이하로 호출합니다");
        CHECK(compared > 0, "단어를 compare로 비교합니다");
    }
}
`,
    hints: [
      "본문의 `binary_search`와 같은 순서로 작성합니다. 범위가 남아 있는 동안 가운데 인덱스 `mid`를 구하고, `words[mid]`를 `target`과 비교합니다. 정수를 비교하던 `==`와 `<` 대신 `compare`의 반환값이 0인지, 음수인지, 양수인지를 확인합니다.",
      "한 번 반복할 때 `compare`를 두 번 호출하면 비교 횟수가 10번을 넘습니다. 한 번만 호출해 결과를 변수에 저장하고, 그 변수를 여러 번 확인합니다. `compare(words[mid], target)`이 음수이면 가운데 단어가 `target`보다 앞이므로 오른쪽 범위를 남깁니다. 인자의 순서를 바꾸면 부호도 반대가 됩니다.",
      "반복문은 `while (lo < hi)`입니다. 그 안에서 `int mid = lo + (hi - lo) / 2;`와 `int order = compare(words[mid], target);`을 차례로 실행합니다. `order == 0`이면 `mid`를 반환합니다. `order < 0`이면 `lo = mid + 1;`, 그렇지 않으면 `hi = mid;`를 실행합니다. 반복문이 끝나면 -1을 반환합니다.",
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
    int lo = 0, hi = n;    // 찾을 범위: 인덱스 lo부터 hi - 1까지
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
    title: "점수 범위에 속하는 사람 수 구하기",
    prompt: md`
작은 값부터 정렬된 점수 배열에서, 정해진 범위에 속하는 점수의 개수를 구하는 두 함수를 완성합니다.

**전달받는 값**: 두 함수 모두 정렬된 점수 배열 \`values\`와 원소의 수 \`n\`을 전달받습니다.

**\`lower_bound(values, n, target)\`**

1. \`target\` **이상인 첫 번째 원소**의 인덱스를 반환합니다.
2. 모든 점수가 \`target\`보다 작으면 \`n\`을 반환합니다.

**\`count_between(values, n, low, high)\`**

1. \`low\` 이상 \`high\` 이하인 점수의 개수를 반환합니다. \`low\`와 \`high\`도 범위에 포함합니다.
2. 배열을 처음부터 끝까지 읽으며 세지 않고, \`lower_bound\`를 두 번 호출해 두 인덱스의 차이로 구합니다. 이렇게 하면 점수가 100만 개여도 약 40번만 비교합니다.

**예**: 점수가 \`{40, 55, 60, 60, 60, 72, 85, 90}\`일 때의 결과입니다.

| 호출 | 결과 | 이유 |
| --- | --- | --- |
| \`lower_bound(scores, 8, 60)\` | 2 | 첫 번째 60의 인덱스 |
| \`lower_bound(scores, 8, 61)\` | 5 | 61 이상인 첫 점수 72의 인덱스 |
| \`count_between(scores, 8, 60, 85)\` | 5 | 60, 60, 60, 72, 85 |
`,
    starter: c`
#include <stdio.h>

int lower_bound(const int values[], int n, int target) {
    // TODO: target 이상인 첫 번째 원소의 인덱스를 이진 탐색으로 찾습니다.
    return 0;
}

int count_between(const int values[], int n, int low, int high) {
    // TODO: lower_bound를 두 번 호출해 두 인덱스의 차이로 구합니다.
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

TEST("lower_bound: 같은 값이 여러 개이면 첫 번째 인덱스") {
    CHECK_EQ(lower_bound(scores, 8, 60), 2, "60 이상인 첫 원소의 인덱스");
    CHECK_EQ(lower_bound(scores, 8, 40), 0, "40 이상인 첫 원소의 인덱스");
    CHECK_EQ(lower_bound(scores, 8, 90), 7, "90 이상인 첫 원소의 인덱스");
}

TEST("lower_bound: 없는 값이면 삽입할 위치") {
    CHECK_EQ(lower_bound(scores, 8, 61), 5, "61 이상인 첫 원소의 인덱스");
    CHECK_EQ(lower_bound(scores, 8, 0), 0, "모두 0보다 클 때");
    CHECK_EQ(lower_bound(scores, 8, 91), 8, "모두 91보다 작을 때");
    CHECK_EQ(lower_bound(scores, 0, 5), 0, "점수가 0개일 때");
}

TEST("count_between: low와 high도 포함한다") {
    CHECK_EQ(count_between(scores, 8, 60, 85), 5, "60 이상 85 이하");
    CHECK_EQ(count_between(scores, 8, 60, 60), 3, "60 이상 60 이하");
    CHECK_EQ(count_between(scores, 8, 0, 100), 8, "0 이상 100 이하");
    CHECK_EQ(count_between(scores, 8, 61, 71), 0, "61 이상 71 이하");
    CHECK_EQ(count_between(scores, 8, 90, 90), 1, "90 이상 90 이하");
}

TEST("값이 100만 개여도 빨리 끝난다") {
    static int big[1000000];
    for (int i = 0; i < 1000000; i++) {
        big[i] = i / 2;
    }
    int total = 0;
    for (int i = 0; i < 20000; i++) {
        total += count_between(big, 1000000, i, i);
    }
    CHECK_EQ(total, 40000, "0부터 19,999까지 각 값의 개수를 모두 더한 값");
}
`,
    hints: [
      "`lower_bound`부터 작성합니다. 본문의 `lower_bound`처럼 값이 같아도 반복을 끝내지 않습니다. 가운데 값이 `target`보다 작으면 오른쪽 범위를 남기고, 같거나 크면 왼쪽 범위를 남깁니다. 반복이 끝났을 때의 `lo`가 결과입니다.",
      "`count_between`은 \"범위가 끝난 다음 인덱스\"에서 \"범위가 시작하는 인덱스\"를 뺀 값입니다. 끝난 다음 인덱스는 `high`보다 큰 첫 번째 원소의 인덱스이고, 점수가 정수이므로 `high + 1` 이상인 첫 번째 원소의 인덱스와 같습니다. `high + 1` 대신 `high`로 찾으면 `high`와 같은 점수가 개수에서 빠집니다.",
      "`lower_bound`의 반복문에서는 `values[mid] < target`이면 `lo = mid + 1;`, 그렇지 않으면 `hi = mid;`를 실행합니다. `count_between`에서는 `lower_bound(values, n, high + 1) - lower_bound(values, n, low)`를 반환합니다.",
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
