import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "매장별, 요일별 합계",
    prompt: md`
매장 여러 곳의 요일별 판매량을 저장한 2차원 배열이 있습니다. 행은 매장, 열은 요일입니다. 매장 하나의 합계를 구하는 함수와, 가장 많이 팔린 요일을 찾는 함수를 완성합니다.

**\`store_total(sales, store)\`**

- **전달받는 값**: 판매량 배열 \`sales\`, 매장의 행 번호 \`store\`
- **반환하는 값**: 그 매장의 모든 요일 판매량을 더한 값

**\`best_day(sales, stores)\`**

- **전달받는 값**: 판매량 배열 \`sales\`, 매장의 수 \`stores\`
- **반환하는 값**: 가장 많이 팔린 요일의 열 번호

**규칙**

1. 열의 수는 \`DAYS\`이고, 요일의 열 번호는 0부터 \`DAYS - 1\`까지입니다.
2. \`best_day\`는 요일마다 모든 매장의 판매량을 더한 뒤, 그 합을 비교합니다.
3. 합이 가장 큰 요일이 여러 개이면 열 번호가 가장 작은 요일을 선택합니다.

시작 코드의 배열로 계산하면 결과는 다음과 같습니다.

| | 0열 | 1열 | 2열 | 3열 | 4열 | 매장 합계 |
| --- | --- | --- | --- | --- | --- | --- |
| **0행** | 3 | 5 | 2 | 8 | 1 | 19 |
| **1행** | 4 | 1 | 6 | 2 | 2 | 15 |
| **2행** | 1 | 2 | 3 | 1 | 9 | 16 |
| **요일 합계** | 8 | 8 | 11 | 11 | 12 | |

\`store_total(sales, 0)\`은 19, \`best_day(sales, 3)\`은 합이 12인 요일의 열 번호 4를 반환합니다.
`,
    starter: c`
#include <stdio.h>

#define DAYS 5

int store_total(const int sales[][DAYS], int store) {
    // TODO: store행의 모든 열을 더해 반환합니다.
    return 0;
}

int best_day(const int sales[][DAYS], int stores) {
    // TODO: 열마다 합계를 구하고, 합계가 가장 큰 열의 번호를 반환합니다.
    return 0;
}

int main(void) {
    int sales[3][DAYS] = {
        {3, 5, 2, 8, 1},
        {4, 1, 6, 2, 2},
        {1, 2, 3, 1, 9},
    };
    printf("0번 매장 %d개\n", store_total(sales, 0));    // 19개
    printf("가장 많이 팔린 날 %d번\n", best_day(sales, 3));   // 4번
    return 0;
}
`,
    tests: c`
TEST("store_total: 한 행만 더한다") {
    int s[2][DAYS] = {{1, 2, 3, 4, 5}, {10, 20, 30, 40, 50}};
    CHECK_EQ(store_total(s, 0), 15, "0번 매장의 합계");
    CHECK_EQ(store_total(s, 1), 150, "1번 매장의 합계");
}

TEST("best_day: 모든 매장의 판매량을 더해 비교한다") {
    int s[3][DAYS] = {{9, 4, 0, 0, 0}, {0, 4, 0, 0, 0}, {0, 4, 0, 0, 1}};
    CHECK_EQ(best_day(s, 3), 1, "한 매장의 최댓값이 아니라 합이 가장 큰 열");
}

TEST("best_day: 마지막 열까지 비교하고, 합이 같으면 앞의 요일을 선택한다") {
    int a[2][DAYS] = {{1, 1, 1, 1, 2}, {1, 1, 1, 1, 1}};
    CHECK_EQ(best_day(a, 2), 4, "마지막 요일이 가장 많을 때");
    int b[2][DAYS] = {{0, 3, 1, 2, 0}, {0, 0, 2, 1, 0}};
    CHECK_EQ(best_day(b, 2), 1, "1, 2, 3번 요일의 합이 3으로 같을 때");
}

TEST("best_day: 전달받은 매장 수만큼만 더한다") {
    int s[2][DAYS] = {{5, 1, 1, 1, 1}, {0, 0, 0, 90, 0}};
    CHECK_EQ(best_day(s, 1), 0, "매장이 하나일 때");
}
`,
    hints: [
      "`store_total`은 행 번호가 정해져 있으므로 열 번호만 0부터 `DAYS - 1`까지 바꾸며 더합니다. `best_day`는 열마다 합계를 구해야 합니다. 바깥쪽 반복문에서 열 번호를, 안쪽 반복문에서 행 번호를 바꿉니다.",
      "`best_day`의 합계 변수는 열이 바뀔 때마다 다시 0이 되어야 합니다. 그래서 바깥쪽 반복문 **안에** 선언합니다. 가장 큰 합계와 그 열 번호를 저장하는 변수는 바깥쪽 반복문 **앞에** 선언합니다. 합계가 더 클 때만(`>`) 바꾸면, 같은 값일 때 앞의 요일이 그대로 남습니다.",
      "`best_day`는 `int best = 0, best_sum = 0;`으로 시작합니다. 바깥쪽 반복문은 `for (int day = 0; day < DAYS; day++)`이고, 그 안에서 먼저 `int sum = 0;`을 선언합니다. 안쪽 반복문 `for (int store = 0; store < stores; store++)`에서 `sum += sales[store][day];`를 실행합니다. 안쪽 반복문이 끝나면 `if (day == 0 || sum > best_sum) { best = day; best_sum = sum; }`으로 비교합니다. `day == 0`은 첫 요일의 합계를 처음 비교할 값으로 저장하기 위한 조건입니다. 마지막에 `best`를 반환합니다.",
    ],
    solution: c`
#include <stdio.h>

#define DAYS 5

int store_total(const int sales[][DAYS], int store) {
    int sum = 0;
    for (int day = 0; day < DAYS; day++) {
        sum += sales[store][day];
    }
    return sum;
}

int best_day(const int sales[][DAYS], int stores) {
    int best = 0, best_sum = 0;
    for (int day = 0; day < DAYS; day++) {
        int sum = 0;
        for (int store = 0; store < stores; store++) {
            sum += sales[store][day];
        }
        if (day == 0 || sum > best_sum) {
            best = day;
            best_sum = sum;
        }
    }
    return best;
}

int main(void) {
    int sales[3][DAYS] = {
        {3, 5, 2, 8, 1},
        {4, 1, 6, 2, 2},
        {1, 2, 3, 1, 9},
    };
    printf("0번 매장 %d개\n", store_total(sales, 0));    // 19개
    printf("가장 많이 팔린 날 %d번\n", best_day(sales, 3));   // 4번
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "주변의 지뢰 세기",
    prompt: md`
지뢰 찾기 게임에서는 지뢰가 없는 칸에 주변 지뢰의 수를 표시합니다. 한 칸의 **둘레 여덟 칸**에 있는 지뢰의 수를 구하는 함수 \`count_mines(board, r, c)\`를 완성합니다.

- **전달받는 값**: 게임판 \`board\`, 행 번호 \`r\`, 열 번호 \`c\`
- **반환하는 값**: \`r\`행 \`c\`열의 둘레 여덟 칸에 있는 지뢰의 수

\`board\`는 한 행을 문자열 하나로 저장한 배열입니다. \`*\`는 지뢰가 있는 칸이고 \`.\`은 지뢰가 없는 칸입니다. 열은 \`COLS\`개이지만, 문자열 끝에 널 문자가 있으므로 한 행의 크기는 \`COLS + 1\`입니다.

**규칙**

1. 위, 아래, 왼쪽, 오른쪽과 대각선 방향의 칸을 확인합니다.
2. 가운데 칸인 \`r\`행 \`c\`열은 지뢰가 있어도 세지 않습니다.
3. 게임판의 범위를 벗어난 위치는 읽지 않습니다.

시작 코드의 \`dr\`은 행 번호에 더할 값이고 \`dc\`는 열 번호에 더할 값입니다. 둘 다 -1, 0, 1로 바뀌므로, \`r + dr\`행 \`c + dc\`열은 둘레 여덟 칸과 가운데 칸을 한 번씩 나타냅니다.

\`main\` 함수는 지뢰가 있는 칸에는 \`*\`를, 나머지 칸에는 \`count_mines\`의 결과를 출력합니다. 다음은 게임판과 출력의 예입니다.

| 행 | 게임판 | 출력 |
| --- | --- | --- |
| 0행 | \`*...*\` | \`*211*\` |
| 1행 | \`.*...\` | \`2*222\` |
| 2행 | \`...*.\` | \`222*1\` |
| 3행 | \`*....\` | \`*1111\` |

0행 1열의 둘레에서는 0행 0열과 1행 1열에 지뢰가 있으므로 2를 출력합니다.
`,
    starter: c`
#include <stdio.h>

#define ROWS 4
#define COLS 5

int count_mines(const char board[ROWS][COLS + 1], int r, int c) {
    int count = 0;
    for (int dr = -1; dr <= 1; dr++) {
        for (int dc = -1; dc <= 1; dc++) {
            // TODO: 가운데 칸과 게임판의 범위를 벗어난 위치를
            // 빼고 지뢰를 셉니다.
        }
    }
    return count;
}

int main(void) {
    char board[ROWS][COLS + 1] = {
        "*...*",
        ".*...",
        "...*.",
        "*....",
    };
    for (int r = 0; r < ROWS; r++) {
        for (int c = 0; c < COLS; c++) {
            if (board[r][c] == '*') {
                printf("*");
            } else {
                printf("%d", count_mines(board, r, c));
            }
        }
        printf("\n");    // *211* / 2*222 / 222*1 / *1111
    }
    return 0;
}
`,
    tests: c`
static const char MAP[ROWS][COLS + 1] = {
    "*...*",
    ".*...",
    "...*.",
    "*....",
};

TEST("가운데 칸의 둘레를 센다") {
    CHECK_EQ(count_mines(MAP, 1, 2), 2, "(1, 2) 둘레의 지뢰");
    CHECK_EQ(count_mines(MAP, 2, 1), 2, "(2, 1) 둘레의 지뢰");
}

TEST("지뢰가 있는 칸 자신은 세지 않는다") {
    CHECK_EQ(count_mines(MAP, 2, 3), 0, "지뢰가 있는 (2, 3)의 둘레");
    CHECK_EQ(count_mines(MAP, 1, 1), 1, "지뢰가 있는 (1, 1)의 둘레");
}

TEST("모서리와 가장자리에서 게임판의 범위를 벗어나지 않는다") {
    CHECK_EQ(count_mines(MAP, 0, 0), 1, "왼쪽 위 (0, 0)");
    CHECK_EQ(count_mines(MAP, 0, 4), 0, "오른쪽 위 (0, 4)");
    CHECK_EQ(count_mines(MAP, 3, 4), 1, "오른쪽 아래 (3, 4)");
    CHECK_EQ(count_mines(MAP, 1, 0), 2, "왼쪽 가장자리 (1, 0)");
}

TEST("모든 칸이 지뢰인 게임판") {
    char full[ROWS][COLS + 1] = {"*****", "*****", "*****", "*****"};
    CHECK_EQ(count_mines(full, 1, 1), 8, "가운데 칸의 둘레");
    CHECK_EQ(count_mines(full, 0, 2), 5, "위쪽 가장자리의 둘레");
    CHECK_EQ(count_mines(full, 3, 0), 3, "왼쪽 아래 모서리의 둘레");
}
`,
    hints: [
      "확인할 위치는 `r + dr`행 `c + dc`열입니다. 먼저 두 번호를 계산해 변수에 저장합니다. 그다음 가운데 칸인지, 범위 안인지, 지뢰가 있는지를 차례로 확인합니다. 가운데 칸이거나 범위 밖이면 `continue`로 다음 위치로 넘어갑니다.",
      "가운데 칸의 조건은 `dr == 0 && dc == 0`입니다. `||`를 쓰면 위, 아래, 왼쪽, 오른쪽 칸까지 빠집니다. 또 `board`의 원소는 범위 안인지 확인한 **뒤에** 읽어야 합니다. 먼저 읽으면 가장자리에서 범위를 벗어납니다.",
      "확인할 위치는 `int y = r + dr, x = c + dc;`로 저장합니다. 가운데 칸은 `if (dr == 0 && dc == 0) { continue; }`로 제외합니다. 범위 밖은 `if (y < 0 || y >= ROWS || x < 0 || x >= COLS) { continue; }`로 제외합니다. 마지막에 `if (board[y][x] == '*') { count++; }`로 셉니다.",
    ],
    solution: c`
#include <stdio.h>

#define ROWS 4
#define COLS 5

int count_mines(const char board[ROWS][COLS + 1], int r, int c) {
    int count = 0;
    for (int dr = -1; dr <= 1; dr++) {
        for (int dc = -1; dc <= 1; dc++) {
            int y = r + dr, x = c + dc;
            if (dr == 0 && dc == 0) {
                continue;
            }
            if (y < 0 || y >= ROWS || x < 0 || x >= COLS) {
                continue;
            }
            if (board[y][x] == '*') {
                count++;
            }
        }
    }
    return count;
}

int main(void) {
    char board[ROWS][COLS + 1] = {
        "*...*",
        ".*...",
        "...*.",
        "*....",
    };
    for (int r = 0; r < ROWS; r++) {
        for (int c = 0; c < COLS; c++) {
            if (board[r][c] == '*') {
                printf("*");
            } else {
                printf("%d", count_mines(board, r, c));
            }
        }
        printf("\n");    // *211* / 2*222 / 222*1 / *1111
    }
    return 0;
}
`,
  },
]);
