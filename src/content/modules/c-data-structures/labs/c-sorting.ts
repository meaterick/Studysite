import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "삽입 정렬 만들기",
    prompt: md`
작은 값부터 정렬하는 \`insertion_sort\`를 완성합니다. 손에 든 카드를 정리하듯, 앞쪽 \`i\`개가 정렬된 상태에서 \`i\`번 값을 알맞은 자리에 넣습니다.

1. \`i\`번 값을 따로 담아 둡니다.
2. 그 값보다 **큰** 앞의 값들을 한 칸씩 뒤로 밉니다.
3. 멈춘 자리에 담아 둔 값을 넣습니다.

함수는 값을 한 칸 뒤로 민 **횟수**를 돌려줍니다. 이미 정렬된 배열이면 0입니다.
`,
    starter: c`
#include <stdio.h>

int insertion_sort(int values[], int n) {
    int moves = 0;
    for (int i = 1; i < n; i++) {
        int value = values[i];
        // TODO: 큰 값들을 한 칸씩 뒤로 밀고, 빈 자리에 value를 넣습니다.
    }
    return moves;
}

int main(void) {
    int values[] = {40, 10, 30, 20};
    int moves = insertion_sort(values, 4);
    for (int i = 0; i < 4; i++) {
        printf("%d ", values[i]);       // 10 20 30 40
    }
    printf("\n%d번 밀었다\n", moves);    // 4번 밀었다
    return 0;
}
`,
    tests: c`
static void check_sorted(int values[], const int expected[], int n, const char *what) {
    for (int i = 0; i < n; i++) {
        CHECK_EQ(values[i], expected[i], "%s: %d번 칸", what, i);
    }
}

TEST("작은 값부터 정렬한다") {
    int a[] = {40, 10, 30, 20}, ea[] = {10, 20, 30, 40};
    insertion_sort(a, 4);
    check_sorted(a, ea, 4, "40, 10, 30, 20");
    int b[] = {5, -3, 0, 5, -3}, eb[] = {-3, -3, 0, 5, 5};
    insertion_sort(b, 5);
    check_sorted(b, eb, 5, "음수와 같은 값이 있을 때");
}

TEST("민 횟수를 돌려준다") {
    int a[] = {40, 10, 30, 20};
    CHECK_EQ(insertion_sort(a, 4), 4, "40, 10, 30, 20을 정렬할 때");
    int b[] = {1, 2, 3, 4, 5};
    CHECK_EQ(insertion_sort(b, 5), 0, "이미 정렬된 배열");
    int c[] = {5, 4, 3, 2, 1};
    CHECK_EQ(insertion_sort(c, 5), 10, "거꾸로 된 다섯 개");
}

TEST("같은 값은 밀지 않는다") {
    int a[] = {7, 7, 7};
    CHECK_EQ(insertion_sort(a, 3), 0, "7, 7, 7을 정렬할 때 민 횟수");
}

TEST("값이 하나이거나 없을 때") {
    int one[] = {9};
    CHECK_EQ(insertion_sort(one, 1), 0, "하나일 때 민 횟수");
    CHECK_EQ(one[0], 9, "하나일 때의 값");
    CHECK_EQ(insertion_sort(one, 0), 0, "없을 때 민 횟수");
}
`,
    hints: [
      "`j`를 `i`에서 시작해 왼쪽으로 옮깁니다. `j`는 지금 비어 있는 칸이고, 바로 앞 칸의 값이 `value`보다 크면 그 값을 `j`로 옮기고 `j`를 1 줄입니다.",
      "`values[j - 1]`을 읽기 전에 `j > 0`인지 먼저 확인해야 합니다. 비교를 `>=`로 하면 같은 값까지 밀어 순서가 뒤바뀝니다.",
      "`int j = i; while (j > 0 && values[j - 1] > value) { values[j] = values[j - 1]; j--; moves++; } values[j] = value;`입니다.",
    ],
    solution: c`
#include <stdio.h>

int insertion_sort(int values[], int n) {
    int moves = 0;
    for (int i = 1; i < n; i++) {
        int value = values[i];
        int j = i;
        while (j > 0 && values[j - 1] > value) {
            values[j] = values[j - 1];
            j--;
            moves++;
        }
        values[j] = value;
    }
    return moves;
}

int main(void) {
    int values[] = {40, 10, 30, 20};
    int moves = insertion_sort(values, 4);
    for (int i = 0; i < 4; i++) {
        printf("%d ", values[i]);       // 10 20 30 40
    }
    printf("\n%d번 밀었다\n", moves);    // 4번 밀었다
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "성적순으로 등수 매기기",
    prompt: md`
학생을 점수가 **높은 순서**로 정렬하고 등수를 매깁니다.

- \`by_score\`는 \`qsort\`에 넘길 비교 함수입니다. 점수가 높은 학생이 앞이고, 점수가 같으면 이름이 사전에서 빠른 학생이 앞입니다.
- \`rank_students(list, n)\`은 \`qsort\`로 정렬한 뒤 \`rank\`를 채웁니다. 점수가 같으면 등수도 같고, 그다음 등수는 앞에 있는 사람 수 + 1입니다. 예를 들어 95, 80, 80, 70점이면 1, 2, 2, 4등입니다.
`,
    starter: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    char name[16];
    int score;
    int rank;
} Student;

int by_score(const void *a, const void *b) {
    const Student *x = a, *y = b;
    // TODO: 점수가 높은 쪽이 앞, 같으면 이름순입니다.
    return 0;
}

void rank_students(Student list[], int n) {
    // TODO: 정렬한 뒤 앞 학생과 비교하며 등수를 채웁니다.
}

int main(void) {
    Student list[] = {{"mina", 80}, {"jun", 95}, {"hana", 80}, {"sora", 70}};
    rank_students(list, 4);
    for (int i = 0; i < 4; i++) {
        printf("%d등 %s %d점\n", list[i].rank, list[i].name, list[i].score);
    }
    // 1등 jun 95점, 2등 hana 80점, 2등 mina 80점, 4등 sora 70점
    return 0;
}
`,
    tests: c`
TEST("by_score: 앞에 올 쪽이면 음수") {
    Student high = {"z", 90}, low = {"a", 50};
    CHECK(by_score(&high, &low) < 0, "점수가 높은 쪽이 첫째이면 음수입니다");
    CHECK(by_score(&low, &high) > 0, "점수가 낮은 쪽이 첫째이면 양수입니다");
}

TEST("by_score: 점수가 같으면 이름순") {
    Student a = {"hana", 80}, b = {"mina", 80}, same = {"hana", 80};
    CHECK(by_score(&a, &b) < 0, "hana가 mina보다 앞입니다");
    CHECK(by_score(&b, &a) > 0, "mina가 hana보다 뒤입니다");
    CHECK_EQ(by_score(&a, &same), 0, "점수와 이름이 모두 같을 때");
}

TEST("by_score: 점수의 차가 커도 순서를 지킨다") {
    Student high = {"a", 2000000000}, low = {"b", -2000000000};
    CHECK(by_score(&high, &low) < 0, "점수가 20억과 -20억일 때 높은 쪽이 앞입니다");
}

TEST("rank_students: 정렬하고 등수를 매긴다") {
    Student list[] = {{"mina", 80}, {"jun", 95}, {"hana", 80}, {"sora", 70}};
    const char *names[] = {"jun", "hana", "mina", "sora"};
    int ranks[] = {1, 2, 2, 4};
    rank_students(list, 4);
    for (int i = 0; i < 4; i++) {
        CHECK_STR(list[i].name, names[i], "%d번 칸의 이름", i);
        CHECK_EQ(list[i].rank, ranks[i], "%s의 등수", names[i]);
    }
}

TEST("rank_students: 모두 같은 점수, 한 명, 없을 때") {
    Student list[] = {{"c", 50}, {"a", 50}, {"b", 50}};
    rank_students(list, 3);
    CHECK_STR(list[0].name, "a", "0번 칸의 이름");
    CHECK_EQ(list[2].rank, 1, "점수가 모두 같을 때 마지막 학생의 등수");
    Student one[] = {{"solo", 10}};
    rank_students(one, 1);
    CHECK_EQ(one[0].rank, 1, "한 명일 때의 등수");
    rank_students(one, 0);
}
`,
    hints: [
      "비교 함수는 점수를 먼저 보고, 다르면 바로 결과를 돌려줍니다. 높은 쪽이 앞이므로 `x`가 더 크면 음수여야 합니다. 이름은 `strcmp`에 맡깁니다.",
      "등수는 정렬한 뒤 앞 학생의 점수와 비교해 정합니다. 같으면 앞 학생의 등수를 그대로 쓰고, 다르면 `i + 1`입니다. 0번 학생은 앞이 없으므로 따로 다룹니다.",
      "`if (x->score != y->score) return (x->score < y->score) - (x->score > y->score); return strcmp(x->name, y->name);`이고, `qsort(list, n, sizeof(list[0]), by_score);` 뒤에 `list[i].rank = (i > 0 && list[i].score == list[i - 1].score) ? list[i - 1].rank : i + 1;`입니다.",
    ],
    solution: c`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    char name[16];
    int score;
    int rank;
} Student;

int by_score(const void *a, const void *b) {
    const Student *x = a, *y = b;
    if (x->score != y->score) {
        return (x->score < y->score) - (x->score > y->score);
    }
    return strcmp(x->name, y->name);
}

void rank_students(Student list[], int n) {
    qsort(list, n, sizeof(list[0]), by_score);
    for (int i = 0; i < n; i++) {
        if (i > 0 && list[i].score == list[i - 1].score) {
            list[i].rank = list[i - 1].rank;
        } else {
            list[i].rank = i + 1;
        }
    }
}

int main(void) {
    Student list[] = {{"mina", 80}, {"jun", 95}, {"hana", 80}, {"sora", 70}};
    rank_students(list, 4);
    for (int i = 0; i < 4; i++) {
        printf("%d등 %s %d점\n", list[i].rank, list[i].name, list[i].score);
    }
    // 1등 jun 95점, 2등 hana 80점, 2등 mina 80점, 4등 sora 70점
    return 0;
}
`,
  },
  {
    key: "ex3",
    lang: "c",
    title: "병합 정렬 완성하기",
    optional: true,
    prompt: md`
본문의 \`merge\`를 써서 재귀로 정렬하는 \`merge_sort\`를 완성합니다. \`merge\`는 완성되어 있습니다.

1. 값이 하나 이하이면 이미 정렬된 것입니다.
2. 앞의 절반과 뒤의 절반을 각각 정렬합니다.
3. 둘을 \`buffer\`에 합치고, 결과를 \`values\`로 다시 옮깁니다.

\`buffer\`는 \`values\`와 같은 크기이고 호출한 쪽이 마련합니다. 함수 안에서 메모리를 새로 받지 않습니다.
`,
    starter: c`
#include <stdio.h>
#include <string.h>

int compared = 0;    // 두 값을 비교한 횟수

void merge(const int a[], int na, const int b[], int nb, int out[]) {
    int i = 0, j = 0, k = 0;
    while (i < na && j < nb) {
        compared++;
        if (a[i] <= b[j]) {
            out[k++] = a[i++];
        } else {
            out[k++] = b[j++];
        }
    }
    while (i < na) {
        out[k++] = a[i++];
    }
    while (j < nb) {
        out[k++] = b[j++];
    }
}

void merge_sort(int values[], int n, int buffer[]) {
    // TODO: 반으로 나누어 각각 정렬하고, buffer에 합친 뒤 values로 옮깁니다.
}

int main(void) {
    int values[] = {30, 10, 50, 20, 40, 60, 0}, buffer[7];
    merge_sort(values, 7, buffer);
    for (int i = 0; i < 7; i++) {
        printf("%d ", values[i]);    // 0 10 20 30 40 50 60
    }
    printf("\n");
    return 0;
}
`,
    tests: c`
static int is_sorted(const int values[], int n) {
    for (int i = 1; i < n; i++) {
        if (values[i - 1] > values[i]) {
            return 0;
        }
    }
    return 1;
}

TEST("작은 값부터 정렬한다") {
    int a[] = {30, 10, 50, 20, 40, 60, 0}, buffer[7];
    merge_sort(a, 7, buffer);
    for (int i = 0; i < 7; i++) {
        CHECK_EQ(a[i], i * 10, "%d번 칸", i);
    }
}

TEST("값이 하나이거나 없을 때 그대로 둔다") {
    int one[] = {5}, buffer[1] = {0};
    merge_sort(one, 1, buffer);
    CHECK_EQ(one[0], 5, "하나일 때의 값");
    merge_sort(one, 0, buffer);
    CHECK_EQ(one[0], 5, "0개를 정렬한 뒤");
}

TEST("1,000개를 10,000번 안에 비교한다") {
    static int a[1000], buffer[1000];
    long before = 0, after = 0;
    unsigned next = 1;
    for (int i = 0; i < 1000; i++) {
        next = next * 1103515245u + 12345u;
        a[i] = (int)((next >> 16) % 10000);
        before += a[i];
    }
    compared = 0;
    merge_sort(a, 1000, buffer);
    CHECK(is_sorted(a, 1000), "모두 작은 값부터 놓입니다");
    for (int i = 0; i < 1000; i++) {
        after += a[i];
    }
    CHECK_EQ(after, before, "정렬한 뒤 모든 값의 합");
    CHECK(compared > 0, "merge로 합칩니다");
    CHECK(compared <= 10000, "비교 횟수가 10,000번을 넘지 않습니다");
}

TEST("메모리를 새로 받지 않는다") {
    int a[] = {3, 1, 2}, buffer[3];
    merge_sort(a, 3, buffer);
    CHECK_EQ(MALLOC_CALLS(), 0, "malloc을 부른 횟수");
    CHECK_EQ(a[0], 1, "0번 칸");
}
`,
    hints: [
      "끝나는 조건은 `n <= 1`입니다. 앞의 절반은 `values`부터 `half`개, 뒤의 절반은 `values + half`부터 `n - half`개입니다.",
      "`merge`의 결과를 `values`에 바로 쓰면 아직 읽지 않은 값을 덮어씁니다. `buffer`에 합친 뒤 옮깁니다. 복사하는 크기는 개수가 아니라 바이트입니다.",
      "`int half = n / 2; merge_sort(values, half, buffer); merge_sort(values + half, n - half, buffer); merge(values, half, values + half, n - half, buffer); memcpy(values, buffer, n * sizeof(values[0]));`입니다.",
    ],
    solution: c`
#include <stdio.h>
#include <string.h>

int compared = 0;    // 두 값을 비교한 횟수

void merge(const int a[], int na, const int b[], int nb, int out[]) {
    int i = 0, j = 0, k = 0;
    while (i < na && j < nb) {
        compared++;
        if (a[i] <= b[j]) {
            out[k++] = a[i++];
        } else {
            out[k++] = b[j++];
        }
    }
    while (i < na) {
        out[k++] = a[i++];
    }
    while (j < nb) {
        out[k++] = b[j++];
    }
}

void merge_sort(int values[], int n, int buffer[]) {
    if (n <= 1) {
        return;
    }
    int half = n / 2;
    merge_sort(values, half, buffer);
    merge_sort(values + half, n - half, buffer);
    merge(values, half, values + half, n - half, buffer);
    memcpy(values, buffer, n * sizeof(values[0]));
}

int main(void) {
    int values[] = {30, 10, 50, 20, 40, 60, 0}, buffer[7];
    merge_sort(values, 7, buffer);
    for (int i = 0; i < 7; i++) {
        printf("%d ", values[i]);    // 0 10 20 30 40 50 60
    }
    printf("\n");
    return 0;
}
`,
  },
]);
