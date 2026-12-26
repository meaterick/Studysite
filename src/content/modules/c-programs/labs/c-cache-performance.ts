import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "캐시의 동작 재현하기",
    prompt: md`
CPU의 캐시가 하는 일을 프로그램으로 재현합니다. 읽을 주소를 차례로 전달받아, 그 주소의 캐시 라인이 캐시에 있었는지 판단하고 횟수를 셉니다. 메모리를 실제로 읽지는 않고 주소만 계산합니다.

캐시 라인은 64바이트이고, 캐시 라인을 저장할 자리는 \`SLOTS\`개입니다. 구조체 \`Cache\`의 \`used[i]\`와 \`line[i]\`는 \`i\`번 자리의 사용 여부와 그 자리에 저장된 캐시 라인의 번호입니다. \`hits\`는 캐시 적중, \`misses\`는 캐시 미스의 횟수입니다.

**\`cache_read(cache, address)\`**

- 전달받는 값: 캐시의 주소 \`cache\`와 읽을 메모리 주소 \`address\`
- 반환하는 값: 캐시 라인이 캐시에 있었으면 \`true\`, 없었으면 \`false\`

1. 캐시 라인의 번호는 \`address / 64\`이고, 저장할 자리는 번호를 \`SLOTS\`로 나눈 나머지입니다.
2. 그 자리에 같은 번호의 캐시 라인이 있으면 \`hits\`를 1 늘립니다.
3. 없으면 \`misses\`를 1 늘리고 그 자리에 새 번호를 저장합니다. 자리마다 하나만 저장하므로 전에 있던 번호는 없어집니다.
4. 처음에는 모든 자리가 비어 있습니다. 번호가 0인 캐시 라인도 있으므로, 자리가 비었는지는 \`used\`로 판단합니다.

**\`misses_for_stride(count, stride)\`**

- 전달받는 값: 읽는 횟수 \`count\`와 주소의 간격 \`stride\`(바이트)
- 반환하는 값: 캐시 미스의 횟수
- 빈 캐시에서 시작해 주소 0, \`stride\`, \`2 * stride\`, …를 차례로 \`count\`번 읽습니다.

**예**

- 빈 캐시에서 주소 100을 읽으면 \`false\`를 반환합니다. 이어서 100, 64, 127을 읽으면 모두 같은 1번 캐시 라인이므로 \`true\`를 반환합니다.
- \`misses_for_stride(64, 4)\`는 4를 반환합니다. 주소 0부터 252까지가 캐시 라인 네 개에 들어 있기 때문입니다.
- \`misses_for_stride(64, 64)\`는 64를 반환합니다. 읽을 때마다 다른 캐시 라인이기 때문입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>

#define LINE_BYTES 64
#define SLOTS 8

typedef struct {
    bool used[SLOTS];       // 자리에 캐시 라인이 저장되어 있으면 true
    unsigned line[SLOTS];   // 자리에 저장된 캐시 라인의 번호
    int hits, misses;       // 캐시 적중의 횟수, 캐시 미스의 횟수
} Cache;

bool cache_read(Cache *cache, unsigned address) {
    // TODO: 캐시 라인의 번호와 자리를 구하고, 캐시에 있는지 확인합니다.
    return false;
}

int misses_for_stride(int count, unsigned stride) {
    Cache cache = {0};      // 모든 멤버가 0이므로 모든 자리가 비어 있다
    // TODO: 주소 0, stride, 2 * stride, ...를 count번 읽습니다.
    return cache.misses;
}

int main(void) {
    // 간격이 4바이트일 때: 4
    printf("%d\n", misses_for_stride(64, 4));
    // 간격이 16바이트일 때: 16
    printf("%d\n", misses_for_stride(64, 16));
    // 간격이 64바이트일 때: 64
    printf("%d\n", misses_for_stride(64, 64));
    return 0;
}
`,
    tests: c`
TEST("cache_read: 같은 캐시 라인을 다시 읽으면 캐시에 있다") {
    Cache cache = {0};
    CHECK_EQ(cache_read(&cache, 100), false, "주소 100을 처음 읽을 때의 반환값");
    CHECK_EQ(cache_read(&cache, 100), true, "주소 100을 다시 읽을 때의 반환값");
    CHECK_EQ(cache_read(&cache, 64), true, "같은 캐시 라인의 첫 바이트인 주소 64를 읽을 때의 반환값");
    CHECK_EQ(cache_read(&cache, 127), true, "같은 캐시 라인의 마지막 바이트인 주소 127을 읽을 때의 반환값");
    CHECK_EQ(cache_read(&cache, 128), false, "다음 캐시 라인에 있는 주소 128을 읽을 때의 반환값");
    CHECK_EQ(cache.hits, 3, "hits");
    CHECK_EQ(cache.misses, 2, "misses");
}

TEST("cache_read: 0번 캐시 라인도 처음에는 캐시에 없다") {
    Cache cache = {0};
    CHECK_EQ(cache_read(&cache, 0), false, "주소 0을 처음 읽을 때의 반환값");
    CHECK_EQ(cache_read(&cache, 63), true, "이어서 주소 63을 읽을 때의 반환값");
}

TEST("cache_read: 자리가 같은 캐시 라인을 읽으면 전에 저장한 번호가 바뀐다") {
    Cache cache = {0};
    cache_read(&cache, 0);
    CHECK_EQ(cache_read(&cache, 64 * SLOTS), false, "0번 캐시 라인과 자리가 같은 캐시 라인을 읽을 때의 반환값");
    CHECK_EQ(cache_read(&cache, 0), false, "저장한 번호가 바뀐 뒤 주소 0을 다시 읽을 때의 반환값");
    CHECK_EQ(cache_read(&cache, 64), false, "자리가 다른 1번 캐시 라인을 읽을 때의 반환값");
    CHECK_EQ(cache_read(&cache, 0), true, "1번 캐시 라인을 저장한 뒤 주소 0을 다시 읽을 때의 반환값");
}

TEST("misses_for_stride: 주소의 간격이 클수록 캐시 미스가 많다") {
    CHECK_EQ(misses_for_stride(64, 4), 4, "간격 4바이트로 64번 읽을 때");
    CHECK_EQ(misses_for_stride(64, 16), 16, "간격 16바이트로 64번 읽을 때");
    CHECK_EQ(misses_for_stride(64, 64), 64, "간격 64바이트로 64번 읽을 때");
    CHECK_EQ(misses_for_stride(10, 0), 1, "간격이 0이어서 같은 주소를 10번 읽을 때");
    CHECK_EQ(misses_for_stride(0, 4), 0, "한 번도 읽지 않을 때");
}
`,
    hints: [
      "`cache_read`부터 완성합니다. 주소를 `LINE_BYTES`로 나누어 캐시 라인의 번호를 구하고, 번호를 `SLOTS`로 나눈 나머지로 자리를 구합니다. 그 자리의 `used`가 `true`이고 저장된 번호도 같으면 캐시 적중입니다. 두 조건을 모두 확인합니다.",
      "캐시 미스일 때는 세 가지를 모두 해야 합니다. `misses`를 1 늘리고, 그 자리의 `used`를 `true`로 바꾸고, `line`에 새 번호를 저장합니다. 하나라도 빠지면 다음에 읽을 때 잘못 판정합니다. `misses_for_stride`에서는 `i`를 0부터 1씩 늘리면서 주소 `i * stride`를 읽습니다.",
      "번호는 `unsigned line = address / LINE_BYTES;`로, 자리는 `int slot = line % SLOTS;`로 구합니다. 캐시 적중인지는 `cache->used[slot] && cache->line[slot] == line`으로 확인합니다. 참이면 `cache->hits++;`를 실행하고 `true`를 반환합니다. 거짓이면 `used[slot]`과 `line[slot]`에 새 값을 저장하고 `cache->misses++;`를 실행한 뒤 `false`를 반환합니다. `misses_for_stride`의 반복문에서는 `cache_read(&cache, i * stride);`를 호출합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>

#define LINE_BYTES 64
#define SLOTS 8

typedef struct {
    bool used[SLOTS];       // 자리에 캐시 라인이 저장되어 있으면 true
    unsigned line[SLOTS];   // 자리에 저장된 캐시 라인의 번호
    int hits, misses;       // 캐시 적중의 횟수, 캐시 미스의 횟수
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
    Cache cache = {0};      // 모든 멤버가 0이므로 모든 자리가 비어 있다
    for (int i = 0; i < count; i++) {
        cache_read(&cache, i * stride);
    }
    return cache.misses;
}

int main(void) {
    // 간격이 4바이트일 때: 4
    printf("%d\n", misses_for_stride(64, 4));
    // 간격이 16바이트일 때: 16
    printf("%d\n", misses_for_stride(64, 16));
    // 간격이 64바이트일 때: 64
    printf("%d\n", misses_for_stride(64, 64));
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "메모리에서 가져오는 횟수를 줄이는 반복 순서",
    prompt: md`
행렬은 수를 행과 열로 배치한 것이며, 이 실습에서는 32행 32열인 2차원 배열에 저장합니다. 두 함수의 결과는 맞지만 메모리에서 가져오는 횟수가 많습니다. **결과는 그대로 유지하고** 반복문의 순서를 바꾸어 횟수를 줄입니다.

**고칠 함수**

1. \`column_sums(m, sums)\`: 행렬 \`m\`에서 \`c\`열의 합을 구해 \`sums[c]\`에 저장합니다. 메모리에서 가져오는 횟수를 64번까지 줄일 수 있습니다.
2. \`multiply(a, b, out)\`: 행렬 \`a\`와 \`b\`의 곱을 \`out\`에 저장합니다. 지금은 3만 번 넘게 가져오지만 3000번보다 적게 줄일 수 있습니다.

행렬 곱에서 \`out\`의 \`i\`행 \`j\`열은 \`a\`의 \`i\`행과 \`b\`의 \`j\`열을 차례로 짝지어 곱한 뒤 모두 더한 값입니다. 예를 들어 \`a\`의 0행이 1, 2이고 \`b\`의 0열이 3, 4이면 \`out\`의 0행 0열은 \`1 × 3 + 2 × 4 = 11\`입니다.

**원소를 읽고 저장하는 방법**

- 원소는 반드시 \`at\` 함수로 사용합니다. \`at(m, r, c)\`는 행렬 \`m\`의 \`r\`행 \`c\`열 원소의 주소를 반환하므로, \`*at(m, r, c)\`로 값을 읽거나 저장합니다.
- \`at\`은 캐시 라인을 16개까지 저장하는 캐시의 동작을 재현합니다. 원소의 캐시 라인이 캐시에 없으면 \`misses\`를 1 늘리고, 가장 오래 사용하지 않은 캐시 라인을 새 캐시 라인으로 바꿉니다. 완성된 함수이므로 고치지 않습니다.

**예**

- 시작 코드의 \`main\`에서 \`column_sums\`를 실행하면 첫 열의 합은 496이고, 순서를 바꾼 뒤의 횟수는 64입니다.
- \`multiply\`를 실행하면 \`out\`의 3행 5열은 8이고, 순서를 바꾼 뒤의 횟수는 3000보다 작습니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define N 32
#define LINES 16

typedef struct { int cell[N][N]; } Matrix;

// 최근에 사용한 순서로 저장한 캐시 라인의 번호
static uintptr_t recent[LINES];
static int misses;

/* 원소의 주소를 반환한다. 그 캐시 라인이 캐시에 없으면 misses를 1 늘린다 */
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
    // 앞의 번호 i개를 한 위치씩 뒤로 옮긴다
    memmove(recent + 1, recent, i * sizeof(recent[0]));
    recent[0] = line;    // 방금 사용한 번호를 맨 앞에 저장한다
    return p;
}

void column_sums(Matrix *m, int sums[N]) {
    // TODO: 행을 따라 읽도록 두 반복문의 순서를 바꿉니다.
    for (int c = 0; c < N; c++) {
        sums[c] = 0;
        for (int r = 0; r < N; r++) {
            sums[c] += *at(m, r, c);
        }
    }
}

void multiply(Matrix *a, Matrix *b, Matrix *out) {
    // TODO: 가장 안쪽 반복문이 b와 out을 행을 따라 읽도록 순서를 바꿉니다.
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
            // r과 c가 같으면 1, 다르면 0. a와 곱하면 결과가 a와 같다
            b.cell[r][c] = r == c;
        }
    }
    int sums[N];
    column_sums(&a, sums);
    // 출력: 496, 64
    printf("첫 열의 합 %d, 가져온 횟수 %d\n", sums[0], misses);
    misses = 0;
    multiply(&a, &b, &out);
    // out[3][5]는 8이고, 횟수는 3000보다 작다
    printf("out[3][5] = %d, 가져온 횟수 %d\n", out.cell[3][5], misses);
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

TEST("column_sums: 각 열의 합이 맞다") {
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

TEST("column_sums: 메모리에서 가져오는 횟수를 약 64번으로 줄인다") {
    fill();
    int sums[N];
    column_sums(&x, sums);
    CHECK(misses > 0, "원소를 at 함수로 읽어야 합니다");
    CHECK(misses <= 66, "메모리에서 %d번 가져왔습니다. 행을 따라 읽으면 64번이면 됩니다", misses);
}

TEST("multiply: 행렬 곱의 결과가 맞다") {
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

TEST("multiply: 메모리에서 가져오는 횟수를 3000번보다 적게 줄인다") {
    fill();
    multiply(&x, &y, &z);
    CHECK(misses > 0, "원소를 at 함수로 읽고 저장해야 합니다");
    CHECK(misses < 3000, "메모리에서 %d번 가져왔습니다. 가장 안쪽 반복문이 j를 바꾸어야 합니다", misses);
}
`,
    hints: [
      "먼저 `column_sums`를 고칩니다. `at(m, r, c)`를 실행하는 가장 안쪽 반복문이 열 번호 `c`를 바꾸면 행을 따라 읽습니다. 지금은 행 번호 `r`을 바꾸고 있습니다. `multiply`에서도 `at`의 마지막 인자인 열 번호를 가장 안쪽 반복문이 바꾸게 합니다.",
      "순서를 바꾸면 합 하나를 이어서 구하지 못하고 여러 번에 나누어 더하게 됩니다. 그래서 더하기 전에 0으로 초기화하는 반복문이 따로 필요합니다. `column_sums`에서는 `sums`의 모든 원소를, `multiply`에서는 `out`의 `i`행을 먼저 0으로 만듭니다.",
      "`multiply`에서는 `i`마다 `out`의 `i`행을 모두 0으로 만든 뒤, `k`를 바꾸는 반복문 안에 `j`를 바꾸는 반복문을 둡니다. `k`의 반복문에서는 먼저 `int value = *at(a, i, k);`를 실행합니다. `j`의 반복문에서는 `*at(out, i, j) += value * *at(b, k, j);`를 실행합니다.",
    ],
    solution: c`
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#define N 32
#define LINES 16

typedef struct { int cell[N][N]; } Matrix;

// 최근에 사용한 순서로 저장한 캐시 라인의 번호
static uintptr_t recent[LINES];
static int misses;

/* 원소의 주소를 반환한다. 그 캐시 라인이 캐시에 없으면 misses를 1 늘린다 */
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
            // r과 c가 같으면 1, 다르면 0. a와 곱하면 결과가 a와 같다
            b.cell[r][c] = r == c;
        }
    }
    int sums[N];
    column_sums(&a, sums);
    // 출력: 496, 64
    printf("첫 열의 합 %d, 가져온 횟수 %d\n", sums[0], misses);
    misses = 0;
    multiply(&a, &b, &out);
    // out[3][5]는 8이고, 횟수는 3000보다 작다
    printf("out[3][5] = %d, 가져온 횟수 %d\n", out.cell[3][5], misses);
    return 0;
}
`,
  },
]);
