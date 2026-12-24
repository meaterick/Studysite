import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "작은 캐시 만들기",
    prompt: md`
주소를 차례로 받아 캐시에 있었는지 알려 주는 캐시를 만듭니다. 한 줄은 64바이트이고 줄을 담는 자리는 \`SLOTS\`개입니다.

- \`cache_read(cache, address)\`: 주소가 든 줄이 캐시에 있으면 \`hits\`를, 없으면 \`misses\`를 1 늘리고 그 줄을 담습니다. 있었으면 \`true\`를 돌려줍니다.
- 줄 번호는 \`address / 64\`, 담을 자리는 \`줄 번호 % SLOTS\`입니다. 자리마다 줄을 하나만 담으므로 새 줄이 오면 앞의 줄은 밀려납니다.
- 처음에는 모든 자리가 비어 있습니다. 줄 번호 0도 올 수 있으므로, 비었는지는 \`used\`로 구분합니다.
- \`misses_for_stride(count, stride)\`: 빈 캐시로 시작해 주소 0, \`stride\`, \`2 * stride\`, …를 \`count\`번 읽었을 때 캐시에 없었던 횟수를 돌려줍니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

#define LINE_BYTES 64
#define SLOTS 8

typedef struct {
    bool used[SLOTS];       // 자리에 줄이 담겨 있는지
    unsigned line[SLOTS];   // 담긴 줄의 번호
    int hits, misses;
} Cache;

bool cache_read(Cache *cache, unsigned address) {
    // TODO
    return false;
}

int misses_for_stride(int count, unsigned stride) {
    Cache cache = {0};      // 모든 자리가 비어 있다
    // TODO
    return cache.misses;
}

int main(void) {
    printf("%d\n", misses_for_stride(64, 4));      // 4바이트씩: 4
    printf("%d\n", misses_for_stride(64, 16));     // 16바이트씩: 16
    printf("%d\n", misses_for_stride(64, 64));     // 64바이트씩: 64
    return 0;
}
`,
    tests: c`
TEST("같은 줄을 다시 읽으면 캐시에 있다") {
    Cache cache = {0};
    CHECK_EQ(cache_read(&cache, 100), false, "처음 읽은 100번지");
    CHECK_EQ(cache_read(&cache, 100), true, "다시 읽은 100번지");
    CHECK_EQ(cache_read(&cache, 64), true, "같은 줄의 첫 바이트인 64번지");
    CHECK_EQ(cache_read(&cache, 127), true, "같은 줄의 마지막 바이트인 127번지");
    CHECK_EQ(cache_read(&cache, 128), false, "다음 줄의 128번지");
    CHECK_EQ(cache.hits, 3, "hits");
    CHECK_EQ(cache.misses, 2, "misses");
}

TEST("0번 줄도 처음에는 캐시에 없다") {
    Cache cache = {0};
    CHECK_EQ(cache_read(&cache, 0), false, "처음 읽은 0번지");
    CHECK_EQ(cache_read(&cache, 63), true, "그다음에 읽은 63번지");
}

TEST("같은 자리를 쓰는 줄은 앞의 줄을 밀어낸다") {
    Cache cache = {0};
    cache_read(&cache, 0);
    CHECK_EQ(cache_read(&cache, 64 * SLOTS), false, "0번 줄과 자리가 같은 줄");
    CHECK_EQ(cache_read(&cache, 0), false, "밀려난 뒤 다시 읽은 0번지");
    CHECK_EQ(cache_read(&cache, 64), false, "자리가 다른 1번 줄");
    CHECK_EQ(cache_read(&cache, 0), true, "1번 줄을 담은 뒤에도 남아 있는 0번지");
}

TEST("misses_for_stride: 띄어 읽을수록 많이 가져온다") {
    CHECK_EQ(misses_for_stride(64, 4), 4, "4바이트씩 64번");
    CHECK_EQ(misses_for_stride(64, 16), 16, "16바이트씩 64번");
    CHECK_EQ(misses_for_stride(64, 64), 64, "64바이트씩 64번");
    CHECK_EQ(misses_for_stride(10, 0), 1, "같은 주소를 10번");
    CHECK_EQ(misses_for_stride(0, 4), 0, "한 번도 읽지 않을 때");
}
`,
    hints: [
      "`cache_read`는 줄 번호와 자리를 구한 뒤, 그 자리가 쓰이고 있고 담긴 줄이 같은지 확인합니다. 둘 다 맞아야 캐시에 있는 것입니다.",
      "캐시에 없을 때는 세 가지를 모두 해야 합니다. `misses`를 늘리고, `used`를 켜고, 줄 번호를 담습니다. 하나라도 빠지면 다음 읽기가 틀립니다.",
      "`unsigned line = address / LINE_BYTES; int slot = line % SLOTS; if (cache->used[slot] && cache->line[slot] == line) { cache->hits++; return true; }` 다음에 새 줄을 담고 `false`를 돌려줍니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

#define LINE_BYTES 64
#define SLOTS 8

typedef struct {
    bool used[SLOTS];       // 자리에 줄이 담겨 있는지
    unsigned line[SLOTS];   // 담긴 줄의 번호
    int hits, misses;
} Cache;

bool cache_read(Cache *cache, unsigned address) {
    unsigned line = address / LINE_BYTES;
    int slot = line % SLOTS;
    if (cache->used[slot] && cache->line[slot] == line) {
        cache->hits++;
        return true;
    }
    cache->used[slot] = true;
    cache->line[slot] = line;
    cache->misses++;
    return false;
}

int misses_for_stride(int count, unsigned stride) {
    Cache cache = {0};      // 모든 자리가 비어 있다
    for (int i = 0; i < count; i++) {
        cache_read(&cache, i * stride);
    }
    return cache.misses;
}

int main(void) {
    printf("%d\n", misses_for_stride(64, 4));      // 4바이트씩: 4
    printf("%d\n", misses_for_stride(64, 16));     // 16바이트씩: 16
    printf("%d\n", misses_for_stride(64, 64));     // 64바이트씩: 64
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "메모리에 덜 가는 순서로 바꾸기",
    prompt: md`
두 함수는 맞는 답을 내지만 메모리에서 가져오는 횟수가 너무 많습니다. **결과는 그대로 두고** 반복의 순서를 바꾸어 횟수를 줄입니다. 칸은 반드시 \`at(&행렬, 행, 열)\`로 읽고 씁니다. 이 함수가 16줄짜리 캐시를 흉내 내어 \`misses\`를 셉니다.

- \`column_sums(m, sums)\`: 열마다의 합을 \`sums\`에 씁니다. 64번까지 줄일 수 있습니다.
- \`multiply(a, b, out)\`: 행렬 곱 $\\text{out} = a \\times b$입니다. 지금은 3만 번이 넘지만 3000번보다 적게 줄일 수 있습니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define N 32
#define LINES 16

typedef struct { int cell[N][N]; } Matrix;

static uintptr_t recent[LINES];    // 가장 최근에 쓴 줄부터 차례로 담는다
static int misses;

/* 칸의 주소를 돌려주면서, 그 줄이 캐시에 없으면 misses를 늘린다 */
static int *at(Matrix *m, int row, int col) {
    int *p = &m->cell[row][col];
    uintptr_t line = (uintptr_t)p / 64;
    int i = 0;
    while (i < LINES - 1 && recent[i] != line) {
        i++;
    }
    if (recent[i] != line) {
        misses++;
    }
    memmove(recent + 1, recent, i * sizeof(recent[0]));
    recent[0] = line;
    return p;
}

void column_sums(Matrix *m, int sums[N]) {
    // TODO: 행을 따라 읽도록 순서를 바꿉니다.
    for (int c = 0; c < N; c++) {
        sums[c] = 0;
        for (int r = 0; r < N; r++) {
            sums[c] += *at(m, r, c);
        }
    }
}

void multiply(Matrix *a, Matrix *b, Matrix *out) {
    // TODO: 가장 안쪽 반복이 b와 out을 행을 따라 읽도록 바꿉니다.
    for (int i = 0; i < N; i++) {
        for (int j = 0; j < N; j++) {
            *at(out, i, j) = 0;
            for (int k = 0; k < N; k++) {
                *at(out, i, j) += *at(a, i, k) * *at(b, k, j);
            }
        }
    }
}

static Matrix a, b, out;

int main(void) {
    for (int r = 0; r < N; r++) {
        for (int c = 0; c < N; c++) {
            a.cell[r][c] = r + c;
            b.cell[r][c] = r == c;              // a에 곱하면 a가 그대로 나온다
        }
    }
    int sums[N];
    column_sums(&a, sums);
    printf("첫 열의 합 %d, 가져온 횟수 %d\n", sums[0], misses);              // 496, 64
    misses = 0;
    multiply(&a, &b, &out);
    printf("out[3][5] = %d, 가져온 횟수 %d\n", out.cell[3][5], misses);      // 8, 3000보다 작은 수
    return 0;
}
`,
    tests: c`
static Matrix x, y, z;

static void fill(void) {
    for (int r = 0; r < N; r++) {
        for (int c = 0; c < N; c++) {
            x.cell[r][c] = (r * 7 + c * 3) % 11 - 5;
            y.cell[r][c] = (r * 5 + c * 2) % 13 - 6;
            z.cell[r][c] = 999;
        }
    }
    memset(recent, 0, sizeof(recent));
    misses = 0;
}

TEST("column_sums: 열마다의 합이 맞다") {
    fill();
    int sums[N];
    for (int c = 0; c < N; c++) sums[c] = 777;
    column_sums(&x, sums);
    for (int c = 0; c < N; c++) {
        int expected = 0;
        for (int r = 0; r < N; r++) expected += x.cell[r][c];
        CHECK_EQ(sums[c], expected, "%d번 열의 합", c);
    }
}

TEST("column_sums: 64번만 가져온다") {
    fill();
    int sums[N];
    column_sums(&x, sums);
    CHECK(misses > 0, "칸을 at으로 읽어야 합니다");
    CHECK(misses <= 66, "메모리에서 %d번 가져왔습니다. 행을 따라 읽으면 64번이면 됩니다", misses);
}

TEST("multiply: 곱한 결과가 맞다") {
    fill();
    multiply(&x, &y, &z);
    for (int i = 0; i < N; i++) {
        for (int j = 0; j < N; j++) {
            int expected = 0;
            for (int k = 0; k < N; k++) expected += x.cell[i][k] * y.cell[k][j];
            CHECK_EQ(z.cell[i][j], expected, "out[%d][%d]", i, j);
        }
    }
}

TEST("multiply: 3000번보다 적게 가져온다") {
    fill();
    multiply(&x, &y, &z);
    CHECK(misses > 0, "칸을 at으로 읽고 써야 합니다");
    CHECK(misses < 3000, "메모리에서 %d번 가져왔습니다. 가장 안쪽 반복이 j여야 합니다", misses);
}
`,
    hints: [
      "`at(m, r, c)`에서 가장 안쪽 반복이 바꾸는 것이 열이면 행을 따라 읽는 것입니다. 두 함수 모두 가장 안쪽 반복이 열을 바꾸게 합니다.",
      "순서를 바꾸면 한 칸의 합을 한 번에 끝내지 못하고 조금씩 더하게 됩니다. 그래서 더하기 전에 `sums`와 `out`의 한 행을 모두 0으로 만들어 두어야 합니다.",
      "`multiply`는 `i`마다 `out`의 i행을 0으로 만든 뒤 `for (k) { int value = *at(a, i, k); for (j) *at(out, i, j) += value * *at(b, k, j); }`로 더합니다.",
    ],
    solution: c`
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define N 32
#define LINES 16

typedef struct { int cell[N][N]; } Matrix;

static uintptr_t recent[LINES];    // 가장 최근에 쓴 줄부터 차례로 담는다
static int misses;

/* 칸의 주소를 돌려주면서, 그 줄이 캐시에 없으면 misses를 늘린다 */
static int *at(Matrix *m, int row, int col) {
    int *p = &m->cell[row][col];
    uintptr_t line = (uintptr_t)p / 64;
    int i = 0;
    while (i < LINES - 1 && recent[i] != line) {
        i++;
    }
    if (recent[i] != line) {
        misses++;
    }
    memmove(recent + 1, recent, i * sizeof(recent[0]));
    recent[0] = line;
    return p;
}

void column_sums(Matrix *m, int sums[N]) {
    for (int c = 0; c < N; c++) {
        sums[c] = 0;
    }
    for (int r = 0; r < N; r++) {
        for (int c = 0; c < N; c++) {
            sums[c] += *at(m, r, c);
        }
    }
}

void multiply(Matrix *a, Matrix *b, Matrix *out) {
    for (int i = 0; i < N; i++) {
        for (int j = 0; j < N; j++) {
            *at(out, i, j) = 0;
        }
        for (int k = 0; k < N; k++) {
            int value = *at(a, i, k);
            for (int j = 0; j < N; j++) {
                *at(out, i, j) += value * *at(b, k, j);
            }
        }
    }
}

static Matrix a, b, out;

int main(void) {
    for (int r = 0; r < N; r++) {
        for (int c = 0; c < N; c++) {
            a.cell[r][c] = r + c;
            b.cell[r][c] = r == c;              // a에 곱하면 a가 그대로 나온다
        }
    }
    int sums[N];
    column_sums(&a, sums);
    printf("첫 열의 합 %d, 가져온 횟수 %d\n", sums[0], misses);              // 496, 64
    misses = 0;
    multiply(&a, &b, &out);
    printf("out[3][5] = %d, 가져온 횟수 %d\n", out.cell[3][5], misses);      // 8, 3000보다 작은 수
    return 0;
}
`,
  },
]);
