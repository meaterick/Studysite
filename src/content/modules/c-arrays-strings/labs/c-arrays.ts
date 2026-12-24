import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "기온 기록에서 값 찾기",
    prompt: md`
하루에 하나씩 적은 기온이 \`temps\`에 \`n\`개(1개 이상) 들어 있습니다. 두 함수를 완성합니다.

- \`warmest_day(temps, n)\`은 가장 높은 기온이 있는 **인덱스**를 돌려줍니다. 같은 기온이 여러 번이면 가장 앞의 인덱스입니다.
- \`count_below(temps, n, limit)\`는 \`limit\`보다 낮은 기온의 개수를 돌려줍니다. \`limit\`와 같은 기온은 세지 않습니다.
`,
    starter: c`
#include <stdio.h>

int warmest_day(const int temps[], int n) {
    int best = 0;    // 지금까지 가장 높은 기온이 있는 인덱스
    // TODO: 나머지 칸과 비교해 best를 갱신합니다.
    return best;
}

int count_below(const int temps[], int n, int limit) {
    // TODO: limit보다 낮은 기온을 셉니다.
    return 0;
}

int main(void) {
    int january[] = {-3, -7, 2, -1, 2, -10};
    int n = sizeof(january) / sizeof(january[0]);
    printf("가장 따뜻한 날 %d번\n", warmest_day(january, n));   // 2번
    printf("영하인 날 %d일\n", count_below(january, n, 0));     // 4일
    return 0;
}
`,
    tests: c`
TEST("warmest_day: 가장 높은 기온의 인덱스를 돌려준다") {
    int a[] = {3, 8, 5, 11, 7};
    CHECK_EQ(warmest_day(a, 5), 3, "warmest_day({3, 8, 5, 11, 7}, 5)");
    int b[] = {20, 8, 5};
    CHECK_EQ(warmest_day(b, 3), 0, "warmest_day({20, 8, 5}, 3)");
}

TEST("warmest_day: 모두 영하여도 맞다") {
    int a[] = {-9, -4, -6};
    CHECK_EQ(warmest_day(a, 3), 1, "warmest_day({-9, -4, -6}, 3)");
}

TEST("warmest_day: 기온이 같으면 앞의 인덱스, 하루뿐이면 0") {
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
      "`best`에는 기온이 아니라 인덱스를 담습니다. 비교할 때는 `temps[best]`와 `temps[i]`를 봅니다.",
      "같은 기온을 만났을 때 바꾸지 않으려면 `>=`가 아니라 `>`로 비교합니다. 반복은 1번 칸부터 `n`보다 작은 동안입니다.",
      "`for (int i = 1; i < n; i++) if (temps[i] > temps[best]) best = i;`입니다. `count_below`는 `temps[i] < limit`일 때 개수를 늘립니다.",
    ],
    solution: c`
#include <stdio.h>

int warmest_day(const int temps[], int n) {
    int best = 0;    // 지금까지 가장 높은 기온이 있는 인덱스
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
    int january[] = {-3, -7, 2, -1, 2, -10};
    int n = sizeof(january) / sizeof(january[0]);
    printf("가장 따뜻한 날 %d번\n", warmest_day(january, n));   // 2번
    printf("영하인 날 %d일\n", count_below(january, n, 0));     // 4일
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "점수 분포 세기",
    prompt: md`
점수를 10점 단위로 나누어 개수를 세는 \`histogram\`을 완성합니다. 0~9점은 \`bins[0]\`, 10~19점은 \`bins[1]\`, …, 90~99점은 \`bins[9]\`, 100점은 \`bins[10]\`에 셉니다.

- 시작할 때 \`bins\`의 11칸을 모두 0으로 만듭니다. 넘겨받은 배열에 무엇이 들어 있는지 알 수 없습니다.
- 0보다 작거나 100보다 큰 점수는 잘못된 기록이므로 세지 않습니다.
- 점수마다 \`if\`를 열한 번 쓰지 않아도 됩니다. 점수에서 칸 번호를 바로 계산합니다.
`,
    starter: c`
#include <stdio.h>

void histogram(const int scores[], int n, int bins[11]) {
    // TODO: bins를 0으로 만들고, 점수마다 알맞은 칸을 1 늘립니다.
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
    CHECK_EQ(bins[8], 3, "80점대의 수 bins[8]");
    CHECK_EQ(bins[9], 1, "90점대의 수 bins[9]");
    CHECK_EQ(bins[6], 1, "60점대의 수 bins[6]");
    CHECK_EQ(bins[0], 1, "10점 미만의 수 bins[0]");
    CHECK_EQ(sum(bins), 6, "모든 칸의 합");
}

TEST("구간의 경계: 0, 9, 10, 99, 100") {
    int scores[] = {0, 9, 10, 99, 100, 100};
    int bins[11] = {0};
    histogram(scores, 6, bins);
    CHECK_EQ(bins[0], 2, "0과 9가 들어갈 bins[0]");
    CHECK_EQ(bins[1], 1, "10이 들어갈 bins[1]");
    CHECK_EQ(bins[9], 1, "99가 들어갈 bins[9]");
    CHECK_EQ(bins[10], 2, "100이 들어갈 bins[10]");
}

TEST("bins에 남아 있던 값을 지우고 센다") {
    int scores[] = {55};
    int bins[11] = {9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9};
    histogram(scores, 1, bins);
    CHECK_EQ(bins[5], 1, "bins[5]");
    CHECK_EQ(sum(bins), 1, "모든 칸의 합");
}

TEST("0~100을 벗어난 점수는 세지 않는다") {
    int scores[] = {-1, 101, 110, -20, 70};
    int bins[11] = {0};
    histogram(scores, 5, bins);
    CHECK_EQ(bins[7], 1, "bins[7]");
    CHECK_EQ(sum(bins), 1, "모든 칸의 합");
}
`,
    hints: [
      "반복문이 두 개 필요합니다. 먼저 `bins`를 0으로 채우고, 그다음 점수를 차례로 봅니다.",
      "칸 번호는 점수를 10으로 나눈 몫입니다. 100점도 10으로 나누면 10이라 따로 처리할 필요가 없습니다. −1을 10으로 나눈 몫은 0이므로, 범위를 먼저 확인하지 않으면 0점대로 잘못 셉니다.",
      "`if (scores[i] >= 0 && scores[i] <= 100) { bins[scores[i] / 10]++; }`입니다.",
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
