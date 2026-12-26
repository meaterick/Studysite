import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "연속 할당기 만들기",
    prompt: md`
프로세스에 연속된 메모리 구역을 할당하는 할당기를 함수 세 개로 완성합니다.

빈 구역 하나는 \`(시작 주소, 크기)\`로 나타냅니다. 이렇게 값 여러 개를 괄호로 묶은 것을 튜플이라 합니다. \`holes\`는 빈 구역을 시작 주소 순서로 저장한 리스트입니다. 예를 들어 \`[(0, 100), (300, 50)]\`은 주소 0부터 크기 100, 주소 300부터 크기 50인 구역이 비어 있다는 뜻입니다.

1. \`translate(va, base, limit)\`: 가상 주소를 물리 주소로 변환합니다.
   - 전달받는 값: 가상 주소 \`va\`, 베이스 \`base\`, 한계 \`limit\`
   - 반환하는 값: 물리 주소
   - \`va\`가 0보다 작거나 \`limit\` 이상이면 \`ValueError\`를 일으킵니다. \`ValueError\`는 잘못된 값을 전달받았음을 나타내는 Python의 예외입니다.
2. \`allocate(holes, size, how)\`: 빈 구역 하나를 선택해 앞부분을 할당합니다.
   - 전달받는 값: 빈 구역 목록 \`holes\`, 요청한 크기 \`size\`, 배치 방법 \`how\`. \`how\`는 \`"first"\`(최초 적합), \`"best"\`(최적 적합), \`"worst"\`(최악 적합) 가운데 하나입니다.
   - 반환하는 값: \`(할당한 시작 주소, 새 빈 구역 목록)\`
   - 할당하고 남은 뒷부분은 새 목록에 빈 구역으로 저장합니다. 남은 크기가 0이면 저장하지 않습니다.
   - 조건에 맞는 구역의 크기가 같으면 앞에 있는 구역을 선택합니다.
   - 할당할 수 있는 구역이 없으면 \`(None, 원래 목록의 복사본)\`을 반환합니다. \`None\`은 값이 없음을 나타냅니다.
3. \`release(holes, start, size)\`: 구역을 해제해 빈 구역 목록에 추가합니다.
   - 전달받는 값: 빈 구역 목록 \`holes\`, 해제할 구역의 시작 주소 \`start\`와 크기 \`size\`
   - 반환하는 값: 해제한 구역을 추가한 새 목록(시작 주소 순서)
   - **이어진 빈 구역은 하나로 합칩니다.** 앞 구역의 시작 주소와 크기를 더한 값이 다음 구역의 시작 주소와 같으면 두 구역은 이어져 있습니다.

\`allocate\`와 \`release\`는 전달받은 \`holes\`를 바꾸지 않습니다. 호출과 결과의 예는 다음과 같습니다.

| 호출 | 결과 | 설명 |
| --- | --- | --- |
| \`translate(100, 32768, 16384)\` | \`32868\` | 베이스 32768에 100을 더합니다 |
| \`allocate([(0, 10), (20, 5)], 3, "first")\` | \`(0, [(3, 7), (20, 5)])\` | 첫 구역에서 3을 할당하고 7이 남습니다 |
| \`allocate([(0, 10), (20, 5)], 5, "best")\` | \`(20, [(0, 10)])\` | 크기가 5인 구역을 모두 할당해 목록에서 제외합니다 |
| \`release([(0, 100), (300, 50)], 100, 200)\` | \`[(0, 350)]\` | 세 구역이 모두 이어져 하나로 합칩니다 |
`,
    starter: py`
def translate(va, base, limit):
    # TODO: va가 0보다 작거나 limit 이상이면 ValueError를 일으키고, 아니면 물리 주소를 반환합니다.
    return va

def allocate(holes, size, how):
    fit = [h for h in holes if h[1] >= size]      # 크기(h[1])가 size 이상인 빈 구역의 리스트
    # TODO: fit이 비어 있으면 (None, holes의 복사본)을 반환하고, 아니면 how에 따라 하나를 선택합니다.

    # TODO: 선택한 구역만 남은 부분으로 바꾼 새 목록을 만듭니다. 남은 크기가 0이면 제외합니다.
    return None, list(holes)

def release(holes, start, size):
    merged = []                                   # 합친 결과를 저장할 새 목록
    # 해제한 구역까지 시작 주소 순서로 정렬해, 시작 주소 s와 크기 n을 하나씩 읽습니다.
    for s, n in sorted([*holes, (start, size)]):
        # TODO: merged의 마지막 구역이 s에서 끝나면 두 구역을 합치고, 아니면 (s, n)을 추가합니다.
        merged.append((s, n))
    return merged

holes = [(0, 100), (200, 500), (800, 200), (1100, 300), (1500, 600)]
print(translate(100, 32768, 16384))
print(allocate(holes, 212, "best"))
print(release([(0, 100), (300, 50)], 100, 200))
`,
    tests: py`
HOLES = [(0, 100), (200, 500), (800, 200), (1100, 300), (1500, 600)]

@test("translate: 가상 주소가 한계보다 작으면 베이스를 더한다")
def _():
    assert translate(100, 32768, 16384) == 32868
    assert translate(16383, 32768, 16384) == 49151

@test("translate: 가상 주소가 0보다 작거나 한계 이상이면 ValueError를 일으킨다")
def _():
    for bad in (16384, 20000, -1):
        try:
            translate(bad, 32768, 16384)
        except ValueError:
            continue
        raise AssertionError(f"가상 주소 {bad}는 ValueError를 일으켜야 합니다")

@test("allocate: 배치 방법에 따라 다른 구역을 선택한다")
def _():
    assert allocate(HOLES, 212, "first")[0] == 200
    assert allocate(HOLES, 212, "best")[0] == 1100
    assert allocate(HOLES, 212, "worst")[0] == 1500

@test("allocate: 본문의 네 요청을 최적 적합만 모두 할당한다")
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

@test("allocate: 남은 크기가 0이면 목록에서 제외하고, 전달받은 목록은 바꾸지 않는다")
def _():
    holes = [(0, 10), (20, 5)]
    assert allocate(holes, 5, "best") == (20, [(0, 10)])
    assert holes == [(0, 10), (20, 5)]

@test("release: 앞뒤로 이어진 빈 구역을 하나로 합친다")
def _():
    assert release([(0, 100), (300, 50)], 100, 200) == [(0, 350)]
    assert release([(0, 10)], 20, 5) == [(0, 10), (20, 5)], "이어지지 않은 구역은 합치지 않아야 합니다"
    assert release([], 7, 3) == [(7, 3)]
`,
    hints: [
      "`translate`부터 완성합니다. `if`로 `va`의 범위를 확인해 벗어났으면 `raise ValueError(\"안내문\")`으로 예외를 일으키고, 아니면 `base + va`를 반환합니다. `allocate`는 세 단계로 작성합니다. 먼저 `fit`이 비어 있는지 확인하고, `how`에 따라 `fit`에서 하나를 선택한 뒤, `holes`를 처음부터 읽으며 새 목록을 만듭니다. `release`는 정렬된 구역을 하나씩 읽으며 바로 앞의 구역과 이어지는지 확인합니다.",
      "`allocate`에서 선택한 구역이 `(s, n)`이면 남은 구역은 `(s + size, n - size)`입니다. `n - size`가 0이면 새 목록에 추가하지 않고, 선택하지 않은 구역은 그대로 추가합니다. `holes`를 직접 고치면 전달받은 목록이 바뀌므로 빈 리스트를 만들어 추가합니다. `release`에서는 구역 세 개가 이어질 수도 있으므로, `merged`의 마지막 구역 `merged[-1]`과 비교해야 합니다. 이 구역에는 앞에서 합친 결과가 저장되어 있습니다.",
      "최초 적합은 `fit[0]`, 최적 적합은 `min(fit, key=lambda h: h[1])`, 최악 적합은 `max(fit, key=lambda h: h[1])`입니다. `key=lambda h: h[1]`은 튜플의 두 번째 값인 크기로 비교하라는 뜻입니다. `min`과 `max`는 크기가 같으면 앞의 구역을 반환합니다. `release`의 조건은 `if merged and merged[-1][0] + merged[-1][1] == s:`입니다. 조건이 참이면 `merged[-1] = (merged[-1][0], merged[-1][1] + n)`으로 합칩니다.",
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
C 프로그램은 실행 중에 메모리가 필요하면 \`malloc\` 함수를 호출하고, 사용이 끝나면 \`free\` 함수로 해제합니다. \`malloc\`은 운영체제에서 큰 메모리를 할당받은 뒤, 요청이 올 때마다 그 일부를 나누어 할당합니다. 이 실습에서는 128바이트 배열 \`pool\`을 큰 메모리로 사용해 같은 일을 하는 두 함수를 완성합니다. C가 처음이면 [[lesson:c-language-basics]]와 [[lesson:embedded-c-pointers-structs]]를 먼저 배우십시오.

\`pool\`은 여러 블록으로 나뉩니다. 블록은 8바이트 **헤더(header)**와 그 뒤에 이어지는 데이터 공간으로 이루어집니다. 헤더에는 데이터 공간의 크기 \`size\`와 사용 여부 \`used\`를 저장합니다. 처음에는 전체가 빈 블록 하나(헤더 8바이트, 데이터 120바이트)이고, 24바이트를 할당하면 다음과 같이 두 블록이 됩니다.

\`\`\`text
[헤더 8][데이터 24][헤더 8][데이터 88]     ← 24바이트를 할당한 뒤(단위: 바이트)
\`\`\`

1. \`pool_alloc(size)\`: 블록 하나를 할당합니다.
   - 전달받는 값: 필요한 바이트 수 \`size\`. 시작 코드가 8의 배수로 올립니다(20은 24가 됩니다).
   - 반환하는 값: 할당한 블록의 헤더 **바로 뒤**의 주소. 할당할 수 있는 블록이 없으면 \`NULL\`(주소가 없음을 나타내는 값)
   - 앞에서부터 확인해 크기가 \`size\` 이상인 첫 번째 빈 블록을 선택합니다(최초 적합).
   - 할당하고 남는 공간이 \`sizeof(block_t) + 8\`, 곧 헤더 8바이트와 데이터 8바이트를 더한 16바이트 이상이면 블록을 둘로 나누고 뒤쪽을 빈 블록으로 만듭니다. 16바이트보다 작으면 나누지 않고 블록 전체를 할당합니다.
   - 선택한 블록의 \`used\`를 1로 바꿉니다.
2. \`pool_free(ptr)\`: 블록을 해제합니다. 반환하는 값은 없습니다.
   - 전달받는 값: \`pool_alloc\`이 반환한 주소 \`ptr\`. \`NULL\`이면 아무 일도 하지 않습니다.
   - \`ptr\` 바로 앞에 있는 헤더의 \`used\`를 0으로 바꿉니다.
   - 이어진 빈 블록을 모두 하나로 합칩니다. 합치면 뒤쪽 블록의 헤더도 데이터 공간이 됩니다.

시작 코드의 \`main\`을 실행할 때 블록의 배치는 다음과 같이 바뀌어야 합니다. 수는 데이터 공간의 바이트 수입니다.

| 호출 | 호출한 뒤의 블록 배치 |
| --- | --- |
| \`pool_init()\` | 빈 120 |
| \`a = pool_alloc(20)\` | 사용 24, 빈 88 |
| \`b = pool_alloc(16)\` | 사용 24, 사용 16, 빈 64 |
| \`pool_free(a)\` | 빈 24, 사용 16, 빈 64 |
| \`pool_free(b)\` | 빈 120 |
`,
    starter: c`
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t size;                     // 헤더 뒤에 이어지는 데이터 공간의 바이트 수
    uint32_t used;                     // 사용 중이면 1, 비어 있으면 0
} block_t;

_Alignas(8) static uint8_t pool[128];  // 시작 주소가 8의 배수인 128바이트 배열

void pool_init(void) {
    *(block_t *)pool = (block_t){.size = sizeof pool - sizeof(block_t), .used = 0};
}

// b의 바로 뒤에 있는 블록의 주소를 반환합니다. b가 마지막 블록이면 NULL을 반환합니다.
block_t *next_block(block_t *b) {
    uint8_t *end = (uint8_t *)(b + 1) + b->size;      // b + 1은 헤더 바로 뒤의 주소
    return end < pool + sizeof pool ? (block_t *)end : NULL;
}

void *pool_alloc(uint32_t size) {
    size = (size + 7) & ~7u;           // 8의 배수로 올립니다(20은 24가 됩니다).
    for (block_t *b = (block_t *)pool; b != NULL; b = next_block(b)) {
        // TODO: b가 비어 있고 크기가 충분하면 b를 할당합니다.
        //       남는 공간이 16바이트 이상이면 둘로 나누고, used를 1로 바꾼 뒤 헤더 바로 뒤의 주소를 반환합니다.
    }
    return NULL;
}

void pool_free(void *ptr) {
    // TODO: ptr이 NULL이면 바로 끝냅니다. 아니면 ptr 바로 앞에 있는 헤더의 used를 0으로 바꿉니다.
    // TODO: 첫 블록부터 차례로 확인하면서 이어진 빈 블록을 합칩니다.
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
// 블록 배치를 "사용 24, 빈 88"과 같은 문자열로 만들어 비교한다
static const char *layout(void) {
    static char text[200];
    int n = 0;
    text[0] = '\0';
    for (block_t *b = (block_t *)pool; b != NULL && n < 170; b = next_block(b))
        n += snprintf(text + n, sizeof text - n, "%s%s %u", n ? ", " : "", b->used ? "사용" : "빈", (unsigned)b->size);
    return text;
}

TEST("pool_alloc: 20바이트를 요청하면 24바이트 블록을 할당한다") {
    pool_init();
    void *p = pool_alloc(20);
    CHECK_STR(layout(), "사용 24, 빈 88", "pool_alloc(20) 뒤의 블록 배치");
    CHECK(p == pool + 8, "첫 블록의 헤더 8바이트 바로 뒤의 주소를 반환해야 합니다.");
}

TEST("pool_alloc: 두 번 할당한 구역이 서로 겹치지 않는다") {
    pool_init();
    uint8_t *a = pool_alloc(24), *b = pool_alloc(16);
    CHECK(a != NULL && b != NULL, "빈 공간이 충분하므로 둘 다 NULL이 아니어야 합니다.");
    for (int i = 0; i < 24; i++) a[i] = 0xAA;
    for (int i = 0; i < 16; i++) b[i] = 0xBB;
    CHECK_HEX(a[23], 0xAA, "두 번째 구역에 값을 쓴 뒤 첫 구역의 마지막 바이트");
    CHECK_STR(layout(), "사용 24, 사용 16, 빈 64", "두 번 할당한 뒤의 블록 배치");
}

TEST("pool_alloc: 크기가 충분한 빈 블록이 없으면 NULL을 반환한다") {
    pool_init();
    CHECK(pool_alloc(121) == NULL, "데이터로 쓸 수 있는 공간은 120바이트이므로 121바이트 요청은 NULL이어야 합니다.");
    CHECK(pool_alloc(120) != NULL, "120바이트 요청은 성공해야 합니다.");
    CHECK(pool_alloc(8) == NULL, "빈 블록이 없으므로 NULL이어야 합니다.");
}

TEST("pool_alloc: 남는 공간이 16바이트보다 작으면 나누지 않는다") {
    pool_init();
    pool_alloc(104);
    CHECK_STR(layout(), "사용 104, 빈 8", "104바이트를 할당한 뒤의 배치(남는 16바이트는 헤더 8과 데이터 8)");
    pool_init();
    pool_alloc(112);
    CHECK_STR(layout(), "사용 120", "112바이트를 할당한 뒤의 배치(남는 8바이트에는 헤더만 저장할 수 있으므로 120바이트를 모두 할당한다)");
}

TEST("pool_alloc: 이전에 저장한 값이 남아 있어도 블록을 올바르게 나눈다") {
    pool_init();
    uint8_t *p = pool_alloc(120);
    CHECK(p != NULL, "120바이트 요청은 성공해야 합니다.");
    for (int i = 0; i < 120; i++) p[i] = 0xFF;
    pool_free(p);
    pool_alloc(24);
    CHECK_STR(layout(), "사용 24, 빈 88", "모든 바이트에 0xFF를 저장한 블록을 해제하고 24바이트를 할당한 뒤의 배치");
}

TEST("pool_free: 해제한 블록을 다시 할당할 수 있다") {
    pool_init();
    void *a = pool_alloc(24);
    void *b = pool_alloc(24);
    pool_free(a);
    CHECK_STR(layout(), "빈 24, 사용 24, 빈 56", "첫 번째 블록을 해제한 뒤의 배치");
    CHECK(pool_alloc(24) == a, "앞에서부터 확인하므로 해제한 첫 번째 블록을 다시 할당해야 합니다.");
    CHECK(b != NULL, "두 번째 할당도 성공해야 합니다.");
}

TEST("pool_free: 앞뒤의 빈 블록과 모두 합친다") {
    pool_init();
    void *a = pool_alloc(16), *b = pool_alloc(16), *c = pool_alloc(16);
    pool_free(a);
    pool_free(c);
    CHECK_STR(layout(), "빈 16, 사용 16, 빈 72", "첫 번째와 세 번째 블록을 해제한 뒤의 배치");
    pool_free(b);
    CHECK_STR(layout(), "빈 120", "두 번째 블록까지 해제한 뒤의 배치");
}

TEST("pool_free: NULL을 전달하면 아무것도 바꾸지 않는다") {
    pool_init();
    pool_alloc(24);
    pool_free(NULL);
    CHECK_STR(layout(), "사용 24, 빈 88", "pool_free(NULL) 뒤의 배치");
}
`,
    hints: [
      "`pool_alloc`부터 완성합니다. 시작 코드의 `for`문은 첫 블록부터 차례로 `b`에 대입합니다. 사용 중이거나 크기가 모자라면 `continue`로 다음 블록을 확인합니다. 조건에 맞는 블록을 찾으면 필요할 때 둘로 나누고, `used`를 1로 바꾼 뒤 `b + 1`을 반환합니다. `b + 1`은 `block_t` 하나의 크기인 8바이트만큼 뒤, 곧 헤더 바로 뒤의 주소입니다. `pool_free`에서는 반대로 `(block_t *)ptr - 1`이 헤더의 주소입니다.",
      "블록을 나눌 때는 뒤쪽 블록의 헤더를 먼저 저장합니다. 뒤쪽 블록의 크기는 새 헤더의 크기도 빼야 하므로 `b->size - size - sizeof(block_t)`입니다. 그다음에 `b->size`를 `size`로 줄입니다. 순서를 바꾸면 남은 크기를 구할 수 없습니다. 이전에 저장한 값이 남아 있을 수 있으므로 뒤쪽 블록의 `used`에도 0을 저장합니다. 합칠 때는 데이터 공간으로 바뀌는 헤더의 크기도 더합니다.",
      "뒤쪽 블록의 주소는 `(block_t *)((uint8_t *)(b + 1) + size)`입니다. 합치는 코드는 `while (b != NULL)` 반복문으로 작성하고, 반복할 때마다 `next_block(b)`를 `next`에 저장합니다. `next`가 `NULL`이 아니고 두 블록이 모두 비어 있으면 `b->size += sizeof(block_t) + next->size;`를 실행합니다. 이때 `b`를 바꾸지 않아야 그다음 블록과도 합칠 수 있습니다. 그 밖의 경우에는 `b = next;`로 다음 블록을 확인합니다.",
    ],
    solution: c`
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t size;                     // 헤더 뒤에 이어지는 데이터 공간의 바이트 수
    uint32_t used;                     // 사용 중이면 1, 비어 있으면 0
} block_t;

_Alignas(8) static uint8_t pool[128];

void pool_init(void) {
    *(block_t *)pool = (block_t){.size = sizeof pool - sizeof(block_t), .used = 0};
}

// b의 바로 뒤에 있는 블록의 주소를 반환합니다. b가 마지막 블록이면 NULL을 반환합니다.
block_t *next_block(block_t *b) {
    uint8_t *end = (uint8_t *)(b + 1) + b->size;      // b + 1은 헤더 바로 뒤의 주소
    return end < pool + sizeof pool ? (block_t *)end : NULL;
}

void *pool_alloc(uint32_t size) {
    size = (size + 7) & ~7u;           // 8의 배수로 올립니다(20은 24가 됩니다).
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
            b->size += sizeof(block_t) + next->size;   // 합친 뒤 b를 바꾸지 않고 다음 블록과 다시 비교합니다.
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
