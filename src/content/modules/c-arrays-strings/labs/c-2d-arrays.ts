import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "매장별, 요일별 합계",
    prompt: md`
행이 매장이고 열이 요일인 판매량 표가 있습니다. 두 함수를 완성합니다.

- \`store_total(sales, store)\`는 매장 하나(한 행)의 합계를 돌려줍니다.
- \`best_day(sales, stores)\`는 모든 매장의 판매량을 더했을 때 **가장 많이 팔린 요일의 열 번호**를 돌려줍니다. 같으면 앞의 요일입니다.
`,
    starter: c`
#include <stdio.h>

#define DAYS 5

int store_total(const int sales[][DAYS], int store) {
    // TODO: store번 행의 합계를 구합니다.
    return 0;
}

int best_day(const int sales[][DAYS], int stores) {
    // TODO: 열마다 합계를 구해 가장 큰 열을 찾습니다.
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

TEST("best_day: 모든 매장을 더해 비교한다") {
    int s[3][DAYS] = {{9, 4, 0, 0, 0}, {0, 4, 0, 0, 0}, {0, 4, 0, 0, 1}};
    CHECK_EQ(best_day(s, 3), 1, "한 매장의 최댓값이 아니라 합이 가장 큰 열");
}

TEST("best_day: 마지막 열도 보고, 같으면 앞의 요일") {
    int a[2][DAYS] = {{1, 1, 1, 1, 2}, {1, 1, 1, 1, 1}};
    CHECK_EQ(best_day(a, 2), 4, "마지막 요일이 가장 많을 때");
    int b[2][DAYS] = {{0, 3, 1, 2, 0}, {0, 0, 2, 1, 0}};
    CHECK_EQ(best_day(b, 2), 1, "1, 2, 3번 요일의 합이 3으로 같을 때");
}

TEST("best_day: 넘겨받은 매장 수만큼만 본다") {
    int s[2][DAYS] = {{5, 1, 1, 1, 1}, {0, 0, 0, 90, 0}};
    CHECK_EQ(best_day(s, 1), 0, "매장이 하나일 때");
}
`,
    hints: [
      "`store_total`은 행이 정해져 있으므로 열만 반복합니다. `best_day`는 바깥 반복이 열, 안쪽 반복이 행입니다.",
      "`best_day`의 합계 변수는 열마다 0에서 다시 시작해야 합니다. 바깥 반복 **안에** 선언하면 잊지 않습니다.",
      "`int best = 0, best_sum = 0;`으로 두고 `for (int d = 0; d < DAYS; d++) { int sum = 0; for (int s = 0; s < stores; s++) sum += sales[s][d]; if (d == 0 || sum > best_sum) { best = d; best_sum = sum; } }`입니다.",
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
\`*\`가 지뢰, \`.\`이 빈칸인 판에서 \`(r, c)\` **둘레 여덟 칸**에 있는 지뢰의 수를 돌려주는 \`count_mines\`를 완성합니다. 가운데 칸은 세지 않습니다. 판 밖은 보지 않습니다.

\`board[r]\`은 문자열이라 한 행을 글로 적을 수 있습니다. 한 행은 끝 표시까지 \`COLS + 1\`칸입니다.
`,
    starter: c`
#include <stdio.h>

#define ROWS 4
#define COLS 5

int count_mines(const char board[ROWS][COLS + 1], int r, int c) {
    int count = 0;
    for (int dr = -1; dr <= 1; dr++) {
        for (int dc = -1; dc <= 1; dc++) {
            // TODO: 가운데 칸과 판 밖을 빼고 지뢰를 셉니다.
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
        printf("\n");    // *211* / 2*221 / 221*1 / *1111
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

TEST("모서리와 가장자리에서 판 밖을 보지 않는다") {
    CHECK_EQ(count_mines(MAP, 0, 0), 1, "왼쪽 위 (0, 0)");
    CHECK_EQ(count_mines(MAP, 0, 4), 0, "오른쪽 위 (0, 4)");
    CHECK_EQ(count_mines(MAP, 3, 4), 1, "오른쪽 아래 (3, 4)");
    CHECK_EQ(count_mines(MAP, 1, 0), 2, "왼쪽 가장자리 (1, 0)");
}

TEST("모두 지뢰인 판") {
    char full[ROWS][COLS + 1] = {"*****", "*****", "*****", "*****"};
    CHECK_EQ(count_mines(full, 1, 1), 8, "가운데 칸의 둘레");
    CHECK_EQ(count_mines(full, 0, 2), 5, "위쪽 가장자리의 둘레");
    CHECK_EQ(count_mines(full, 3, 0), 3, "왼쪽 아래 모서리의 둘레");
}
`,
    hints: [
      "보려는 칸은 `(r + dr, c + dc)`입니다. 두 변수에 담아 두고 조건을 차례로 확인합니다.",
      "가운데 칸은 `dr == 0 && dc == 0`일 때입니다. `dr == 0 || dc == 0`으로 쓰면 위아래와 양옆까지 빠집니다. 판 안인지 확인한 **뒤에** `board`를 읽습니다.",
      "`int y = r + dr, x = c + dc; if (dr == 0 && dc == 0) continue; if (y < 0 || y >= ROWS || x < 0 || x >= COLS) continue; if (board[y][x] == '*') count++;`입니다.",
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
        printf("\n");    // *211* / 2*221 / 221*1 / *1111
    }
    return 0;
}
`,
  },
]);
