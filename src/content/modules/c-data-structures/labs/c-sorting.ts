import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "삽입 정렬 만들기",
    prompt: md`
배열을 작은 값부터 정렬하는 함수 \`insertion_sort(values, n)\`을 삽입 정렬로 완성합니다.

**전달받는 값**

- \`values\`: 정렬할 정수 배열입니다. 함수가 이 배열의 원소 순서를 직접 바꿉니다.
- \`n\`: 원소의 수입니다. 0이나 1일 수도 있습니다.

**반환하는 값**: 원소를 한 위치 뒤로 옮긴 **횟수**입니다. 이미 정렬된 배열이면 0입니다.

**규칙**: 인덱스 \`i\`를 1부터 \`n - 1\`까지 늘리면서 다음을 반복합니다. 이때 앞쪽 원소 \`i\`개는 이미 정렬되어 있습니다.

1. \`values[i]\`를 변수 \`value\`에 저장합니다. 이 줄은 시작 코드에 있습니다.
2. 앞부분에서 \`value\`보다 **큰** 원소를 뒤쪽부터 하나씩 한 위치 뒤로 옮깁니다. \`value\`와 같은 원소는 옮기지 않습니다.
3. 옮기기를 멈춘 위치에 \`value\`를 저장합니다.

**예**: \`{40, 10, 30, 20}\`을 정렬하면 다음과 같이 4번 옮깁니다.

| 삽입할 값 | 뒤로 옮긴 값 | 삽입한 뒤의 배열 | 옮긴 횟수 |
| --- | --- | --- | --- |
| 10 | 40 | 10, 40, 30, 20 | 1 |
| 30 | 40 | 10, 30, 40, 20 | 1 |
| 20 | 40, 30 | 10, 20, 30, 40 | 2 |

시작 코드의 \`main\`은 반환된 횟수를 \`4번 밀었다\`처럼 출력합니다.
`,
    starter: c`
#include <stdio.h>

int insertion_sort(int values[], int n) {
    int moves = 0;
    for (int i = 1; i < n; i++) {
        int value = values[i];
        // TODO: value보다 큰 앞의 원소를 한 위치씩 뒤로 옮기고,
        // 멈춘 위치에 value를 저장합니다.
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
        CHECK_EQ(values[i], expected[i], "%s: 인덱스 %d의 값", what, i);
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

TEST("뒤로 옮긴 횟수를 반환한다") {
    int a[] = {40, 10, 30, 20};
    CHECK_EQ(insertion_sort(a, 4), 4, "40, 10, 30, 20을 정렬할 때");
    int b[] = {1, 2, 3, 4, 5};
    CHECK_EQ(insertion_sort(b, 5), 0, "이미 정렬된 배열");
    int c[] = {5, 4, 3, 2, 1};
    CHECK_EQ(insertion_sort(c, 5), 10, "큰 값부터 나열된 다섯 개");
}

TEST("같은 값은 옮기지 않는다") {
    int a[] = {7, 7, 7};
    CHECK_EQ(insertion_sort(a, 3), 0, "7, 7, 7을 정렬할 때 옮긴 횟수");
}

TEST("값이 하나이거나 없을 때") {
    int one[] = {9};
    CHECK_EQ(insertion_sort(one, 1), 0, "하나일 때 옮긴 횟수");
    CHECK_EQ(one[0], 9, "하나일 때의 값");
    CHECK_EQ(insertion_sort(one, 0), 0, "없을 때 옮긴 횟수");
}
`,
    hints: [
      "먼저 `value`를 저장할 위치를 찾습니다. 그 위치를 나타내는 변수 `j`를 `i`로 초기화합니다. 바로 앞의 원소 `values[j - 1]`이 `value`보다 크면 그 원소를 `values[j]`로 옮기고 `j`를 1 줄입니다. 더 옮길 원소가 없을 때까지 반복한 뒤 `values[j]`에 `value`를 저장합니다.",
      "`j`가 0이면 앞에 원소가 없습니다. `values[j - 1]`을 읽기 전에 `j > 0`인지 먼저 확인해야 배열의 범위를 벗어나지 않습니다. 비교에 `>=`를 쓰면 같은 값까지 옮기므로 횟수가 틀리고 같은 값끼리의 순서도 바뀝니다. 옮긴 횟수는 반복문 안에서 한 원소를 옮길 때마다 1 늘립니다.",
      "반복문 앞에 `int j = i;`를 작성합니다. 반복문은 `while (j > 0 && values[j - 1] > value)`입니다. 그 안에서 `values[j] = values[j - 1];`, `j--;`, `moves++;`를 차례로 실행합니다. 반복문이 끝난 뒤 `values[j] = value;`를 실행합니다.",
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
학생 배열을 점수가 **높은 순서**로 정렬하고 등수를 저장하는 두 함수를 완성합니다. 구조체 \`Student\`에는 이름 \`name\`, 점수 \`score\`, 등수 \`rank\`가 있습니다.

**\`by_score(a, b)\`**: \`qsort\`에 전달할 비교 함수입니다. 두 학생의 주소를 전달받아 첫째 학생이 앞에 와야 하면 음수, 둘째 학생이 앞에 와야 하면 양수를 반환합니다.

1. 점수가 다르면 점수가 높은 학생이 앞에 옵니다.
2. 점수가 같으면 이름이 사전 순서로 앞인 학생이 앞에 옵니다.
3. 점수와 이름이 모두 같으면 0을 반환합니다.

**\`rank_students(list, n)\`**: 학생 배열 \`list\`와 학생 수 \`n\`을 전달받습니다. 반환하는 값은 없고, 배열의 내용을 바꿉니다.

1. \`qsort\`와 \`by_score\`로 배열을 정렬합니다.
2. 각 학생의 \`rank\`에 등수를 저장합니다. 바로 앞 학생과 점수가 같으면 등수도 같습니다.
3. 바로 앞 학생과 점수가 다르면 등수는 앞에 있는 학생 수 + 1입니다.

**예**: 정렬한 점수가 95, 80, 80, 70이면 등수는 1, 2, 2, 4입니다. 70점인 학생은 앞에 세 명이 있으므로 3등이 아니라 4등입니다.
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
    // TODO: 점수가 높은 학생이 앞에 오고, 점수가 같으면 이름이 사전 순서로
    // 앞인 학생이 앞에 옵니다.
    return 0;
}

void rank_students(Student list[], int n) {
    // TODO: 정렬한 뒤, 바로 앞 학생과 점수를 비교해 등수를 저장합니다.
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
TEST("by_score: 첫째 학생이 앞에 와야 하면 음수") {
    Student high = {"z", 90}, low = {"a", 50};
    CHECK(by_score(&high, &low) < 0, "첫째 학생의 점수가 더 높으면 음수입니다");
    CHECK(by_score(&low, &high) > 0, "첫째 학생의 점수가 더 낮으면 양수입니다");
}

TEST("by_score: 점수가 같으면 이름의 사전 순서") {
    Student a = {"hana", 80}, b = {"mina", 80}, same = {"hana", 80};
    CHECK(by_score(&a, &b) < 0, "hana가 mina보다 앞입니다");
    CHECK(by_score(&b, &a) > 0, "mina가 hana보다 뒤입니다");
    CHECK_EQ(by_score(&a, &same), 0, "점수와 이름이 모두 같을 때");
}

TEST("by_score: 점수의 차가 커도 순서가 옳다") {
    Student high = {"a", 2000000000}, low = {"b", -2000000000};
    CHECK(by_score(&high, &low) < 0, "점수가 20억과 -20억일 때 높은 점수가 앞입니다");
}

TEST("rank_students: 정렬하고 등수를 저장한다") {
    Student list[] = {{"mina", 80}, {"jun", 95}, {"hana", 80}, {"sora", 70}};
    const char *names[] = {"jun", "hana", "mina", "sora"};
    int ranks[] = {1, 2, 2, 4};
    rank_students(list, 4);
    for (int i = 0; i < 4; i++) {
        CHECK_STR(list[i].name, names[i], "인덱스 %d의 이름", i);
        CHECK_EQ(list[i].rank, ranks[i], "%s의 등수", names[i]);
    }
}

TEST("rank_students: 점수가 모두 같을 때, 한 명일 때, 학생이 없을 때") {
    Student list[] = {{"c", 50}, {"a", 50}, {"b", 50}};
    rank_students(list, 3);
    CHECK_STR(list[0].name, "a", "인덱스 0의 이름");
    CHECK_EQ(list[2].rank, 1, "점수가 모두 같을 때 마지막 학생의 등수");
    Student one[] = {{"solo", 10}};
    rank_students(one, 1);
    CHECK_EQ(one[0].rank, 1, "한 명일 때의 등수");
    rank_students(one, 0);
}
`,
    hints: [
      "`by_score`부터 작성합니다. 점수가 다른지 먼저 확인하고, 다르면 점수만으로 결과를 반환합니다. 점수가 높은 학생이 앞에 와야 하므로 `x`의 점수가 더 높을 때 음수를 반환해야 합니다. 점수가 같으면 이름을 `strcmp`로 비교한 결과를 반환합니다.",
      "본문의 `by_price`는 작은 값이 앞에 오는 비교 함수이므로, 점수에 그대로 쓰면 순서가 반대가 됩니다. 두 점수를 빼서 반환하면 오버플로가 일어날 수 있습니다. 등수는 반드시 정렬한 뒤에 정합니다. 인덱스 0의 학생은 앞에 학생이 없으므로 `list[i - 1]`을 읽기 전에 `i > 0`인지 확인합니다.",
      "`by_score`에서는 `x->score != y->score`이면 `(x->score < y->score) - (x->score > y->score)`를 반환합니다. 같으면 `strcmp(x->name, y->name)`을 반환합니다. `rank_students`에서는 `qsort(list, n, sizeof(list[0]), by_score);`를 먼저 실행합니다. 그다음 `i`를 0부터 `n - 1`까지 늘리면서 `i > 0 && list[i].score == list[i - 1].score`인지 확인합니다. 참이면 `list[i].rank = list[i - 1].rank;`, 거짓이면 `list[i].rank = i + 1;`을 실행합니다.",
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
배열을 작은 값부터 정렬하는 함수 \`merge_sort(values, n, buffer)\`를 병합 정렬로 완성합니다. 정렬된 두 배열을 합치는 \`merge\`는 본문의 함수와 같으며 이미 완성되어 있습니다. \`merge\`에는 비교 횟수를 세는 줄만 추가되어 있습니다.

**전달받는 값**

- \`values\`: 정렬할 정수 배열입니다.
- \`n\`: 원소의 수입니다.
- \`buffer\`: 합친 결과를 잠시 저장할 배열입니다. 크기는 \`values\`와 같고, 함수를 호출한 쪽에서 준비합니다.

**반환하는 값**: 없습니다. 함수가 끝나면 \`values\`가 정렬되어 있어야 합니다.

**규칙**: 함수가 자신을 다시 호출하는 재귀([[lesson:c-recursion]])를 사용합니다.

1. 값이 하나 이하이면 이미 정렬된 상태이므로 바로 끝냅니다.
2. 앞의 절반과 뒤의 절반을 각각 \`merge_sort\`로 정렬합니다.
3. 정렬된 두 부분을 \`merge\`로 합쳐 \`buffer\`에 저장합니다.
4. \`buffer\`의 값을 \`values\`로 복사합니다.

함수 안에서 \`malloc\`으로 메모리를 할당하지 않습니다.

**예**: \`{30, 10, 50, 20, 40, 60, 0}\`을 정렬하면 \`{0, 10, 20, 30, 40, 50, 60}\`이 됩니다.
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
    // TODO: 절반으로 나누어 각각 정렬하고, 합친 결과를 buffer에 저장한
    // 뒤 values로 복사합니다.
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
        CHECK_EQ(a[i], i * 10, "인덱스 %d의 값", i);
    }
}

TEST("값이 하나이거나 없으면 배열을 바꾸지 않는다") {
    int one[] = {5}, buffer[1] = {0};
    merge_sort(one, 1, buffer);
    CHECK_EQ(one[0], 5, "하나일 때의 값");
    merge_sort(one, 0, buffer);
    CHECK_EQ(one[0], 5, "0개를 정렬한 뒤");
}

TEST("1,000개를 정렬할 때 비교가 10,000번 이하이다") {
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
    CHECK(is_sorted(a, 1000), "모든 값이 작은 값부터 정렬되어 있습니다");
    for (int i = 0; i < 1000; i++) {
        after += a[i];
    }
    CHECK_EQ(after, before, "정렬한 뒤 모든 값의 합");
    CHECK(compared > 0, "merge를 호출해 합칩니다");
    CHECK(compared <= 10000, "비교 횟수가 10,000번을 넘지 않습니다");
}

TEST("메모리를 새로 할당하지 않는다") {
    int a[] = {3, 1, 2}, buffer[3];
    merge_sort(a, 3, buffer);
    CHECK_EQ(MALLOC_CALLS(), 0, "malloc을 호출한 횟수");
    CHECK_EQ(a[0], 1, "인덱스 0의 값");
}
`,
    hints: [
      "재귀 함수이므로 종료 조건부터 작성합니다. 값이 하나 이하이면(`n <= 1`) 바로 반환합니다. 그다음 `n / 2`를 변수 `half`에 저장합니다. 앞의 절반은 `values`부터 `half`개, 뒤의 절반은 `values + half`부터 `n - half`개입니다. 두 부분을 각각 정렬한 다음 합칩니다.",
      "`merge`의 결과를 `values`에 바로 저장하면 아직 읽지 않은 값을 덮어씁니다. `buffer`에 합친 뒤 복사해야 합니다. 복사에는 `<string.h>`의 `memcpy(대상, 원본, 바이트 수)`를 사용합니다. 셋째 인자는 원소의 수가 아니라 바이트 수이므로 원소의 수에 `sizeof(values[0])`을 곱합니다.",
      "종료 조건 다음에 `int half = n / 2;`를 작성합니다. `merge_sort(values, half, buffer);`와 `merge_sort(values + half, n - half, buffer);`로 두 부분을 정렬합니다. `merge(values, half, values + half, n - half, buffer);`로 합칩니다. 마지막으로 `memcpy(values, buffer, n * sizeof(values[0]));`로 복사합니다.",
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
