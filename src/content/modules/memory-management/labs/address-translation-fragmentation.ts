import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "연속 할당기 만들기",
    prompt: md`
빈 구역의 목록 \`holes\`로 메모리를 나누어 주고 돌려받는 할당기를 완성합니다. 빈 구역은 \`(시작, 크기)\` 튜플이고 시작 주소 순서로 정렬되어 있습니다. 모든 함수는 입력 리스트를 바꾸지 않습니다.

1. \`translate(va, base, limit)\`: 물리 주소를 돌려줍니다. 가상 주소가 0보다 작거나 한계 이상이면 \`ValueError\`를 일으킵니다.
2. \`allocate(holes, size, how)\`: \`how\`는 \`"first"\`, \`"best"\`, \`"worst"\`입니다. \`(할당한 시작 주소, 새 빈 구역 목록)\`을 돌려줍니다. 고른 구역의 앞부분을 쓰고, 남은 크기가 0이면 목록에서 뺍니다. 넣을 곳이 없으면 \`(None, 원래 목록의 복사본)\`입니다. 크기가 같은 구역은 앞의 것을 고릅니다.
3. \`release(holes, start, size)\`: 돌려받은 구역을 넣은 새 목록을 돌려줍니다. **맞닿은 빈 구역은 하나로 합칩니다.**
`,
    starter: py`
def translate(va, base, limit):
    # TODO: 한계를 확인한 뒤 베이스를 더합니다.
    return va

def allocate(holes, size, how):
    fit = [h for h in holes if h[1] >= size]
    # TODO: 넣을 곳이 없으면 (None, 복사본), 있으면 how에 따라 하나를 고릅니다.

    # TODO: 고른 구역을 줄이거나 뺀 새 목록을 만듭니다.
    return None, list(holes)

def release(holes, start, size):
    merged = []
    for s, n in sorted([*holes, (start, size)]):
        # TODO: 앞 구역의 끝이 s와 같으면 합치고, 아니면 덧붙입니다.
        merged.append((s, n))
    return merged

holes = [(0, 100), (200, 500), (800, 200), (1100, 300), (1500, 600)]
print(translate(100, 32768, 16384))
print(allocate(holes, 212, "best"))
print(release([(0, 100), (300, 50)], 100, 200))
`,
    tests: py`
HOLES = [(0, 100), (200, 500), (800, 200), (1100, 300), (1500, 600)]

@test("translate: 한계 안이면 베이스를 더한다")
def _():
    assert translate(100, 32768, 16384) == 32868
    assert translate(16383, 32768, 16384) == 49151

@test("translate: 한계를 벗어나면 ValueError")
def _():
    for bad in (16384, 20000, -1):
        try:
            translate(bad, 32768, 16384)
        except ValueError:
            continue
        raise AssertionError(f"가상 주소 {bad}는 ValueError를 일으켜야 합니다")

@test("allocate: 배치 방법마다 다른 구역을 고른다")
def _():
    assert allocate(HOLES, 212, "first")[0] == 200
    assert allocate(HOLES, 212, "best")[0] == 1100
    assert allocate(HOLES, 212, "worst")[0] == 1500

@test("allocate: 최적 적합만 네 요청을 모두 넣는다")
def _():
    def run(how):
        holes, starts = HOLES, []
        for size in (212, 417, 112, 426):
            start, holes = allocate(holes, size, how)
            starts.append(start)
        return starts, holes
    starts, holes = run("first")
    assert starts == [200, 1500, 412, None], f"최초 적합 결과: {starts}"
    assert sum(n for _, n in holes) == 959
    assert run("best")[0] == [1100, 200, 800, 1500], f"최적 적합 결과: {run('best')[0]}"
    assert run("worst")[0][-1] is None

@test("allocate: 꼭 맞으면 구역을 빼고 입력은 바꾸지 않는다")
def _():
    holes = [(0, 10), (20, 5)]
    assert allocate(holes, 5, "best") == (20, [(0, 10)])
    assert holes == [(0, 10), (20, 5)]

@test("release: 앞뒤로 맞닿은 구역을 합친다")
def _():
    assert release([(0, 100), (300, 50)], 100, 200) == [(0, 350)]
    assert release([(0, 10)], 20, 5) == [(0, 10), (20, 5)], "맞닿지 않으면 따로 둡니다"
    assert release([], 7, 3) == [(7, 3)]
`,
    hints: [
      "`fit[0]`, `min(fit, key=lambda h: h[1])`, `max(fit, key=lambda h: h[1])`이 각각 최초, 최적, 최악 적합입니다. `min`과 `max`는 같은 값이면 앞의 것을 돌려줍니다.",
      "고른 구역이 `(s, n)`이면 남은 구역은 `(s + size, n - size)`입니다. `n - size`가 0이면 넣지 않습니다. 다른 구역은 그대로 옮깁니다.",
      "`release`에서는 `if merged and merged[-1][0] + merged[-1][1] == s:`이면 `merged[-1] = (merged[-1][0], merged[-1][1] + n)`으로 합칩니다.",
    ],
    solution: py`
def translate(va, base, limit):
    if not 0 <= va < limit:
        raise ValueError(f"가상 주소 {va}가 한계 {limit}을 벗어났습니다")
    return base + va

def allocate(holes, size, how):
    fit = [h for h in holes if h[1] >= size]
    if not fit:
        return None, list(holes)
    if how == "first":
        chosen = fit[0]
    elif how == "best":
        chosen = min(fit, key=lambda h: h[1])
    else:
        chosen = max(fit, key=lambda h: h[1])
    after = []
    for s, n in holes:
        if (s, n) != chosen:
            after.append((s, n))
        elif n > size:
            after.append((s + size, n - size))
    return chosen[0], after

def release(holes, start, size):
    merged = []
    for s, n in sorted([*holes, (start, size)]):
        if merged and merged[-1][0] + merged[-1][1] == s:
            merged[-1] = (merged[-1][0], merged[-1][1] + n)
        else:
            merged.append((s, n))
    return merged

holes = [(0, 100), (200, 500), (800, 200), (1100, 300), (1500, 600)]
print(translate(100, 32768, 16384))
print(allocate(holes, 212, "best"))
print(release([(0, 100), (300, 50)], 100, 200))
`,
  },
  {
    key: "ex2",
    lang: "c",
    optional: true,
    title: "C로 malloc과 free 만들기",
    prompt: md`
\`malloc\`은 큰 메모리 하나를 받아 두고 잘라서 나누어 줍니다. 자른 조각마다 앞에 8바이트 **머리(header)**를 두어 크기와 사용 여부를 적습니다. 128바이트 배열 \`pool\` 위에 같은 할당기를 만듭니다. C가 처음이면 [[lesson:c-language-basics]]와 [[lesson:embedded-c-pointers-structs]]부터 보십시오.

\`\`\`text
[머리 8][데이터 24][머리 8][데이터 88]     ← 24바이트를 할당한 뒤
\`\`\`

1. \`pool_alloc(size)\`: 앞에서부터 크기가 충분한 첫 빈 블록을 찾습니다(최초 적합). \`size\`는 이미 8의 배수로 올려 둡니다.
   - 쓰고 남는 공간이 \`sizeof(block_t) + 8\` 이상이면 블록을 둘로 나누고, 뒤쪽을 빈 블록으로 만듭니다. 모자라면 나누지 않고 통째로 줍니다.
   - 사용 중으로 표시하고 머리 **바로 뒤**의 주소를 돌려줍니다. 맞는 블록이 없으면 \`NULL\`입니다.
2. \`pool_free(ptr)\`: 머리를 찾아 빈 블록으로 표시하고, 이웃한 빈 블록들을 하나로 합칩니다. \`NULL\`이면 아무 일도 하지 않습니다.
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t size;                     // 머리 뒤에 이어지는 데이터의 바이트 수
    uint32_t used;                     // 사용 중이면 1, 비어 있으면 0
} block_t;

_Alignas(8) static uint8_t pool[128];

void pool_init(void) {
    *(block_t *)pool = (block_t){.size = sizeof pool - sizeof(block_t), .used = 0};
}

// 바로 뒤에 있는 블록. 풀의 끝이면 NULL입니다.
block_t *next_block(block_t *b) {
    uint8_t *end = (uint8_t *)(b + 1) + b->size;      // b + 1은 머리 바로 뒤의 주소
    return end < pool + sizeof pool ? (block_t *)end : NULL;
}

void *pool_alloc(uint32_t size) {
    size = (size + 7) & ~7u;           // 8의 배수로 올립니다.
    for (block_t *b = (block_t *)pool; b != NULL; b = next_block(b)) {
        // TODO: 비어 있고 충분히 크면, 필요할 때 나누고 사용 중으로 표시해 돌려줍니다.
    }
    return NULL;
}

void pool_free(void *ptr) {
    // TODO: 머리를 찾아 비웠다고 표시합니다.
    // TODO: 처음부터 훑으면서 이웃한 빈 블록을 합칩니다.
}

void dump(void) {
    for (block_t *b = (block_t *)pool; b != NULL; b = next_block(b)) {
        printf("[%s %u] ", b->used ? "사용" : "빈", b->size);
    }
    printf("\n");
}

int main(void) {
    pool_init();
    dump();                            // [빈 120]
    void *a = pool_alloc(20);
    void *b = pool_alloc(16);
    dump();                            // [사용 24] [사용 16] [빈 64]
    pool_free(a);
    pool_free(b);
    dump();                            // [빈 120]
    return 0;
}
`,
    tests: c`
// 블록 배치를 "사용 24, 빈 88"처럼 적어 비교한다
static const char *layout(void) {
    static char text[200];
    int n = 0;
    text[0] = '\0';
    for (block_t *b = (block_t *)pool; b != NULL && n < 170; b = next_block(b))
        n += snprintf(text + n, sizeof text - n, "%s%s %u", n ? ", " : "", b->used ? "사용" : "빈", (unsigned)b->size);
    return text;
}

TEST("pool_alloc: 20바이트를 24바이트 블록으로 나누어 준다") {
    pool_init();
    void *p = pool_alloc(20);
    CHECK_STR(layout(), "사용 24, 빈 88", "pool_alloc(20) 뒤의 블록 배치");
    CHECK(p == pool + 8, "첫 블록의 머리 8바이트 바로 뒤 주소를 돌려주어야 합니다.");
}

TEST("pool_alloc: 받은 두 구역이 겹치지 않는다") {
    pool_init();
    uint8_t *a = pool_alloc(24), *b = pool_alloc(16);
    CHECK(a != NULL && b != NULL, "빈 공간이 충분하므로 둘 다 NULL이 아니어야 합니다.");
    for (int i = 0; i < 24; i++) a[i] = 0xAA;
    for (int i = 0; i < 16; i++) b[i] = 0xBB;
    CHECK_HEX(a[23], 0xAA, "두 번째 구역에 값을 쓴 뒤 첫 구역의 마지막 바이트");
    CHECK_STR(layout(), "사용 24, 사용 16, 빈 64", "두 번 할당한 뒤의 블록 배치");
}

TEST("pool_alloc: 맞는 빈 블록이 없으면 NULL") {
    pool_init();
    CHECK(pool_alloc(121) == NULL, "데이터로 쓸 수 있는 공간은 120바이트이므로 121바이트 요청은 NULL이어야 합니다.");
    CHECK(pool_alloc(120) != NULL, "120바이트 요청은 성공해야 합니다.");
    CHECK(pool_alloc(8) == NULL, "빈 블록이 없으므로 NULL이어야 합니다.");
}

TEST("pool_alloc: 남는 공간이 16바이트보다 작으면 나누지 않는다") {
    pool_init();
    pool_alloc(104);
    CHECK_STR(layout(), "사용 104, 빈 8", "104바이트를 할당한 뒤의 배치(남는 16바이트는 머리 8과 데이터 8)");
    pool_init();
    pool_alloc(112);
    CHECK_STR(layout(), "사용 120", "112바이트를 할당한 뒤의 배치(남는 8바이트에는 머리만 들어가므로 통째로 준다)");
}

TEST("pool_alloc: 전에 쓰던 값이 남아 있어도 올바르게 나눈다") {
    pool_init();
    uint8_t *p = pool_alloc(120);
    CHECK(p != NULL, "120바이트 요청은 성공해야 합니다.");
    for (int i = 0; i < 120; i++) p[i] = 0xFF;
    pool_free(p);
    pool_alloc(24);
    CHECK_STR(layout(), "사용 24, 빈 88", "0xFF로 채운 블록을 돌려주고 24바이트를 할당한 뒤의 배치");
}

TEST("pool_free: 돌려받은 구역을 다시 나누어 준다") {
    pool_init();
    void *a = pool_alloc(24);
    void *b = pool_alloc(24);
    pool_free(a);
    CHECK_STR(layout(), "빈 24, 사용 24, 빈 56", "첫 블록을 돌려준 뒤의 배치");
    CHECK(pool_alloc(24) == a, "앞에서부터 찾으므로 돌려받은 첫 블록을 다시 주어야 합니다.");
    CHECK(b != NULL, "두 번째 할당도 성공해야 합니다.");
}

TEST("pool_free: 앞뒤의 빈 블록과 모두 합친다") {
    pool_init();
    void *a = pool_alloc(16), *b = pool_alloc(16), *c = pool_alloc(16);
    pool_free(a);
    pool_free(c);
    CHECK_STR(layout(), "빈 16, 사용 16, 빈 72", "첫 번째와 세 번째를 돌려준 뒤의 배치");
    pool_free(b);
    CHECK_STR(layout(), "빈 120", "가운데까지 돌려준 뒤의 배치");
}

TEST("pool_free: NULL을 넘기면 아무것도 바꾸지 않는다") {
    pool_init();
    pool_alloc(24);
    pool_free(NULL);
    CHECK_STR(layout(), "사용 24, 빈 88", "pool_free(NULL) 뒤의 배치");
}
`,
    hints: [
      "`b + 1`은 `block_t` 하나만큼 뒤, 곧 머리 바로 뒤의 주소입니다. 돌려줄 주소가 이것이고, `pool_free`에서는 반대로 `(block_t *)ptr - 1`이 머리입니다.",
      "블록을 나눌 때는 뒤쪽 블록의 머리를 먼저 적습니다. 뒤쪽의 크기는 `b->size - size - sizeof(block_t)`이고, 그다음에 `b->size`를 `size`로 줄여야 `next_block(b)`가 새 머리를 가리킵니다. 합칠 때는 사라지는 머리의 크기도 더합니다.",
      "합치기는 `while (b != NULL)`로 훑습니다. `next_block(b)`가 있고 둘 다 비었으면 `b->size += sizeof(block_t) + next->size;`로 합치고 **제자리에 머물며**, 아니면 `b = next;`로 옮깁니다.",
    ],
    solution: c`
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t size;                     // 머리 뒤에 이어지는 데이터의 바이트 수
    uint32_t used;                     // 사용 중이면 1, 비어 있으면 0
} block_t;

_Alignas(8) static uint8_t pool[128];

void pool_init(void) {
    *(block_t *)pool = (block_t){.size = sizeof pool - sizeof(block_t), .used = 0};
}

// 바로 뒤에 있는 블록. 풀의 끝이면 NULL입니다.
block_t *next_block(block_t *b) {
    uint8_t *end = (uint8_t *)(b + 1) + b->size;      // b + 1은 머리 바로 뒤의 주소
    return end < pool + sizeof pool ? (block_t *)end : NULL;
}

void *pool_alloc(uint32_t size) {
    size = (size + 7) & ~7u;           // 8의 배수로 올립니다.
    for (block_t *b = (block_t *)pool; b != NULL; b = next_block(b)) {
        if (b->used || b->size < size) {
            continue;
        }
        if (b->size - size >= sizeof(block_t) + 8) {
            block_t *rest = (block_t *)((uint8_t *)(b + 1) + size);
            rest->size = b->size - size - sizeof(block_t);
            rest->used = 0;
            b->size = size;
        }
        b->used = 1;
        return b + 1;
    }
    return NULL;
}

void pool_free(void *ptr) {
    if (ptr == NULL) {
        return;
    }
    ((block_t *)ptr - 1)->used = 0;
    block_t *b = (block_t *)pool;
    while (b != NULL) {
        block_t *next = next_block(b);
        if (next != NULL && !b->used && !next->used) {
            b->size += sizeof(block_t) + next->size;   // 합친 뒤 제자리에서 다시 확인한다
        } else {
            b = next;
        }
    }
}

void dump(void) {
    for (block_t *b = (block_t *)pool; b != NULL; b = next_block(b)) {
        printf("[%s %u] ", b->used ? "사용" : "빈", b->size);
    }
    printf("\n");
}

int main(void) {
    pool_init();
    dump();                            // [빈 120]
    void *a = pool_alloc(20);
    void *b = pool_alloc(16);
    dump();                            // [사용 24] [사용 16] [빈 64]
    pool_free(a);
    pool_free(b);
    dump();                            // [빈 120]
    return 0;
}
`,
  },
]);
