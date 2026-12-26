import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "기온 기록에서 값 찾기",
    prompt: md`
기온을 저장한 배열에서 값을 찾는 함수 두 개를 완성합니다.

- \`warmest_day(temps, n)\`: 가장 높은 기온의 **인덱스**를 반환합니다.
- \`count_below(temps, n, limit)\`: \`limit\`보다 낮은 기온의 개수를 반환합니다.

**전달받는 값**

- \`temps\`: 하루에 한 번 측정한 기온을 날짜 순서로 저장한 배열
- \`n\`: \`temps\`의 원소 개수. 1 이상입니다.
- \`limit\`: 비교할 기준 기온

**규칙**

1. \`warmest_day\`는 기온이 아니라 인덱스를 반환합니다.
2. 가장 높은 기온이 여러 번 나오면 그중 가장 작은 인덱스를 반환합니다.
3. \`count_below\`는 \`limit\`와 같은 기온을 세지 않습니다.

**예**

\`temps\`가 \`{-3, -7, 5, -1, 5, -10}\`이고 \`n\`이 6일 때의 결과입니다.

| 호출 | 반환하는 값 | 이유 |
| --- | --- | --- |
| \`warmest_day(temps, n)\` | 2 | 최고 기온 5가 인덱스 2와 4에 있으므로 작은 쪽인 2를 반환합니다. |
| \`count_below(temps, n, 0)\` | 4 | 0보다 낮은 기온은 -3, -7, -1, -10입니다. |
`,
    starter: c`
#include <stdio.h>

int warmest_day(const int temps[], int n) {
    int best = 0;    // 지금까지 찾은 최고 기온의 인덱스
    // TODO: 나머지 원소와 비교해,
    // 더 높은 기온을 찾으면 그 인덱스를 best에 저장합니다.
    return best;
}

int count_below(const int temps[], int n, int limit) {
    // TODO: limit보다 낮은 기온의 개수를 세어 반환합니다.
    return 0;
}

int main(void) {
    int january[] = {-3, -7, 5, -1, 5, -10};
    int n = sizeof(january) / sizeof(january[0]);
    // 완성하면 2번
    printf("가장 따뜻한 날 %d번\n", warmest_day(january, n));
    // 완성하면 4일
    printf("영하인 날 %d일\n", count_below(january, n, 0));
    return 0;
}
`,
    tests: c`
TEST("warmest_day: 가장 높은 기온의 인덱스를 반환한다") {
    int a[] = {3, 8, 5, 11, 7};
    CHECK_EQ(warmest_day(a, 5), 3, "warmest_day({3, 8, 5, 11, 7}, 5)");
    int b[] = {20, 8, 5};
    CHECK_EQ(warmest_day(b, 3), 0, "warmest_day({20, 8, 5}, 3)");
}

TEST("warmest_day: 모든 기온이 영하일 때도 인덱스를 찾는다") {
    int a[] = {-9, -4, -6};
    CHECK_EQ(warmest_day(a, 3), 1, "warmest_day({-9, -4, -6}, 3)");
}

TEST("warmest_day: 최고 기온이 여러 번이면 가장 작은 인덱스, 원소가 하나이면 0") {
    int a[] = {1, 5, 5, 2};
    CHECK_EQ(warmest_day(a, 4), 1, "warmest_day({1, 5, 5, 2}, 4)");
    CHECK_EQ(warmest_day(a, 1), 0, "warmest_day({1}, 1)");
}

TEST("count_below: limit보다 낮은 기온만 센다") {
    int a[] = {-3, 0, 4, -1, 0};
    CHECK_EQ(count_below(a, 5, 0), 2, "count_below({-3, 0, 4, -1, 0}, 5, 0)");
    CHECK_EQ(count_below(a, 5, 5), 5, "count_below({-3, 0, 4, -1, 0}, 5, 5)");
    CHECK_EQ(count_below(a, 5, -10), 0, "count_below({-3, 0, 4, -1, 0}, 5, -10)");
}
`,
    hints: [
      "`warmest_day`부터 작성합니다. 첫 번째 원소를 최고 기온으로 보고 `best`를 0으로 시작합니다. 인덱스 1부터 `n - 1`까지의 원소를 `temps[best]`와 차례로 비교하고, 더 높은 기온을 찾으면 그 인덱스를 `best`에 저장합니다. `count_below`에서는 개수를 저장할 변수를 0으로 시작해, 조건에 맞는 원소가 나올 때마다 1을 더합니다.",
      "`best`에는 기온이 아니라 인덱스를 저장합니다. 그래서 `temps[i]`를 `best`가 아니라 `temps[best]`와 비교해야 합니다. `>=`로 비교하면 같은 기온이 나왔을 때 뒤쪽 인덱스로 바뀌므로 `>`로 비교합니다.",
      "`warmest_day`의 반복문은 `for (int i = 1; i < n; i++)`입니다. 반복문 안에 `if (temps[i] > temps[best]) { best = i; }`를 작성합니다. `count_below`의 반복문은 `i`를 0에서 시작합니다. 반복문 안에 `if (temps[i] < limit) { count++; }`를 작성하고, 반복이 끝나면 `count`를 반환합니다.",
    ],
    solution: c`
#include <stdio.h>

int warmest_day(const int temps[], int n) {
    int best = 0;    // 지금까지 찾은 최고 기온의 인덱스
    for (int i = 1; i < n; i++) {
        if (temps[i] > temps[best]) {
            best = i;
        }
    }
    return best;
}

int count_below(const int temps[], int n, int limit) {
    int count = 0;
    for (int i = 0; i < n; i++) {
        if (temps[i] < limit) {
            count++;
        }
    }
    return count;
}

int main(void) {
    int january[] = {-3, -7, 5, -1, 5, -10};
    int n = sizeof(january) / sizeof(january[0]);
    printf("가장 따뜻한 날 %d번\n", warmest_day(january, n));  // 2번
    printf("영하인 날 %d일\n", count_below(january, n, 0));   // 4일
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "점수를 구간별로 세기",
    prompt: md`
점수를 10점 단위의 구간으로 나누어 구간마다 점수가 몇 개인지 세는 함수 \`histogram(scores, n, bins)\`를 완성합니다. 히스토그램(histogram)은 값을 구간으로 나누고 구간별 개수를 나타낸 것입니다.

**전달받는 값**

- \`scores\`: 점수를 저장한 배열
- \`n\`: 점수의 개수
- \`bins\`: 구간별 개수를 저장할 배열. 원소는 11개입니다. 매개변수 \`int bins[11]\`은 \`int bins[]\`와 같은 뜻이며, 11은 필요한 원소의 개수를 알리는 표시입니다.

**결과**

반환하는 값은 없습니다. \`bins\`에 저장한 개수는 함수를 호출한 쪽의 배열에 남습니다. 구간별로 개수를 저장할 원소는 다음과 같습니다.

| 점수 | 0~9 | 10~19 | … | 90~99 | 100 |
| --- | --- | --- | --- | --- | --- |
| 개수를 저장할 원소 | \`bins[0]\` | \`bins[1]\` | … | \`bins[9]\` | \`bins[10]\` |

**규칙**

1. 점수를 세기 전에 \`bins\`의 모든 원소를 0으로 만듭니다. 전달받은 배열에 어떤 값이 저장되어 있는지 알 수 없기 때문입니다.
2. 0보다 작거나 100보다 큰 점수는 잘못된 기록이므로 세지 않습니다.
3. 구간마다 \`if\`를 작성하지 않아도 됩니다. 점수로 \`bins\`의 인덱스를 계산합니다.

**예**

점수가 \`{85, 92, 88, 67, 5, 81}\`이면 \`bins[8]\`은 3이고, \`bins[0]\`, \`bins[6]\`, \`bins[9]\`는 1입니다. 나머지 원소는 모두 0입니다.

시작 코드의 \`%3d\`는 정수를 세 자리 너비에 맞추어 출력하라는 뜻입니다.
`,
    starter: c`
#include <stdio.h>

void histogram(const int scores[], int n, int bins[11]) {
    // TODO: bins의 모든 원소를 0으로 만든 뒤, 점수마다 해당
    // 구간의 원소에 1을 더합니다.
}

int main(void) {
    int scores[] = {85, 92, 88, 100, 67, 71, 85, 59};
    int bins[11] = {0};
    histogram(scores, 8, bins);
    for (int i = 5; i < 11; i++) {
        // 완성하면 차례로 1 1 1 3 1 1명
        printf("%3d점대 %d명\n", i * 10, bins[i]);
    }
    return 0;
}
`,
    tests: c`
static int sum(const int bins[11]) {
    int total = 0;
    for (int i = 0; i < 11; i++) {
        total += bins[i];
    }
    return total;
}

TEST("점수를 10점 단위로 센다") {
    int scores[] = {85, 92, 88, 67, 5, 81};
    int bins[11] = {0};
    histogram(scores, 6, bins);
    CHECK_EQ(bins[8], 3, "80점대 점수의 개수 bins[8]");
    CHECK_EQ(bins[9], 1, "90점대 점수의 개수 bins[9]");
    CHECK_EQ(bins[6], 1, "60점대 점수의 개수 bins[6]");
    CHECK_EQ(bins[0], 1, "10점 미만인 점수의 개수 bins[0]");
    CHECK_EQ(sum(bins), 6, "bins의 모든 원소의 합");
}

TEST("구간의 경계: 0, 9, 10, 99, 100") {
    int scores[] = {0, 9, 10, 99, 100, 100};
    int bins[11] = {0};
    histogram(scores, 6, bins);
    CHECK_EQ(bins[0], 2, "0점과 9점을 세는 bins[0]");
    CHECK_EQ(bins[1], 1, "10점을 세는 bins[1]");
    CHECK_EQ(bins[9], 1, "99점을 세는 bins[9]");
    CHECK_EQ(bins[10], 2, "100점을 세는 bins[10]");
}

TEST("bins에 남아 있던 값을 지우고 센다") {
    int scores[] = {55};
    int bins[11] = {9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9};
    histogram(scores, 1, bins);
    CHECK_EQ(bins[5], 1, "55점을 세는 bins[5]");
    CHECK_EQ(sum(bins), 1, "bins의 모든 원소의 합");
}

TEST("0~100을 벗어난 점수는 세지 않는다") {
    int scores[] = {-1, 101, 110, -20, 70};
    int bins[11] = {0};
    histogram(scores, 5, bins);
    CHECK_EQ(bins[7], 1, "70점을 세는 bins[7]");
    CHECK_EQ(sum(bins), 1, "bins의 모든 원소의 합");
}
`,
    hints: [
      "반복문 두 개를 차례로 작성합니다. 첫 번째 반복문은 `bins`의 원소 11개에 0을 저장합니다. 두 번째 반복문은 점수를 하나씩 읽고, 0 이상 100 이하이면 그 점수가 속한 구간의 원소에 1을 더합니다.",
      "구간의 인덱스는 점수를 10으로 나눈 몫입니다. 85 / 10은 8이므로 `bins[8]`에 1을 더합니다. 100 / 10은 10이므로 100점도 따로 처리할 필요가 없습니다. 인덱스를 계산하기 전에 점수의 범위를 확인해야 합니다. 확인하지 않으면 -1 / 10은 0이므로 -1점을 0점대로 잘못 세고, 110 / 10은 11이므로 배열의 범위를 벗어납니다.",
      "첫 번째 반복문은 `for (int i = 0; i < 11; i++) { bins[i] = 0; }`입니다. 두 번째 반복문은 `i`를 0부터 `n - 1`까지 늘립니다. 그 안에 `if (scores[i] >= 0 && scores[i] <= 100) { bins[scores[i] / 10]++; }`를 작성합니다. `bins[scores[i] / 10]++`는 대괄호 안의 몫을 먼저 계산하고, 그 인덱스의 원소에 1을 더합니다.",
    ],
    solution: c`
#include <stdio.h>

void histogram(const int scores[], int n, int bins[11]) {
    for (int i = 0; i < 11; i++) {
        bins[i] = 0;
    }
    for (int i = 0; i < n; i++) {
        if (scores[i] >= 0 && scores[i] <= 100) {
            bins[scores[i] / 10]++;
        }
    }
}

int main(void) {
    int scores[] = {85, 92, 88, 100, 67, 71, 85, 59};
    int bins[11] = {0};
    histogram(scores, 8, bins);
    for (int i = 5; i < 11; i++) {
        printf("%3d점대 %d명\n", i * 10, bins[i]);   // 1 1 1 3 1 1
    }
    return 0;
}
`,
  },
]);
