import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "블록 포인터 따라가기",
    prompt: md`
inode에는 포인터가 15개 있습니다. 0~11번은 직접, 12번은 단일 간접, 13번은 이중 간접, 14번은 삼중 간접입니다.

1. \`path(offset, block, pointer)\`: 파일 안의 위치 \`offset\`을 찾아갈 때 쓰는 번호를 차례로 담은 리스트를 돌려줍니다. 첫 번째는 inode의 포인터 번호입니다. 예를 들어 블록 4 KiB, 포인터 4바이트에서 1,000,000은 \`[12, 232]\`입니다. 나타낼 수 없는 위치이면 \`ValueError\`를 일으킵니다.
2. \`max_size(block, pointer)\`: 나타낼 수 있는 가장 큰 파일의 크기(바이트)를 돌려줍니다.
`,
    starter: py`
def path(offset, block, pointer):
    per = block // pointer               # 포인터 블록 하나에 들어가는 번호의 수
    n = offset // block                  # 파일에서 몇 번째 블록인가
    if n < 12:
        return [n]
    n -= 12
    # TODO: 단일, 이중, 삼중 간접의 순서로 범위를 확인하고 번호를 나눕니다.
    raise ValueError(offset)

def max_size(block, pointer):
    # TODO: 네 종류의 포인터가 닿는 블록 수를 더합니다.
    return 12 * block

print(path(10_000, 4096, 4))
print(max_size(4096, 4) / 2**40, "TiB")
`,
    tests: py`
@test("path: 직접과 단일 간접")
def _():
    assert path(10_000, 4096, 4) == [2]
    assert path(48 * 1024 - 1, 4096, 4) == [11]
    assert path(48 * 1024, 4096, 4) == [12, 0], f"결과: {path(48 * 1024, 4096, 4)}"
    assert path(1_000_000, 4096, 4) == [12, 232]

@test("path: 이중과 삼중 간접")
def _():
    assert path(100_000_000, 4096, 4) == [13, 22, 850], f"결과: {path(100_000_000, 4096, 4)}"
    assert path((12 + 1024) * 4096, 4096, 4) == [13, 0, 0]
    assert path((12 + 1024 + 1024 ** 2) * 4096, 4096, 4) == [14, 0, 0, 0]
    assert path(5 * 2**30, 4096, 4) == [14, 0, 254, 1012]

@test("path: 블록과 포인터의 크기가 달라도 계산한다")
def _():
    assert path(300_000, 1024, 4) == [13, 0, 24]
    assert path((12 + 512) * 4096, 4096, 8) == [13, 0, 0]

@test("max_size: 마지막 바이트는 되고 그다음은 안 된다")
def _():
    assert max_size(4096, 4) == 1_074_791_436 * 4096, f"결과: {max_size(4096, 4)}"
    limit = max_size(1024, 4)
    assert path(limit - 1, 1024, 4) == [14, 255, 255, 255]
    try:
        path(limit, 1024, 4)
    except ValueError:
        return
    raise AssertionError("한계를 넘으면 ValueError를 일으켜야 합니다")
`,
    hints: [
      "단일 간접은 `if n < per: return [12, n]`이고, 넘으면 `n -= per`를 한 뒤 이중 간접을 확인합니다.",
      "이중 간접의 번호는 `n // per`와 `n % per`, 삼중 간접은 `n // per**2`, `n // per % per`, `n % per`입니다.",
      "`max_size`는 `(12 + per + per**2 + per**3) * block`입니다.",
    ],
    solution: py`
def path(offset, block, pointer):
    per = block // pointer
    n = offset // block
    if n < 12:
        return [n]
    n -= 12
    if n < per:
        return [12, n]
    n -= per
    if n < per ** 2:
        return [13, n // per, n % per]
    n -= per ** 2
    if n < per ** 3:
        return [14, n // per ** 2, n // per % per, n % per]
    raise ValueError(offset)

def max_size(block, pointer):
    per = block // pointer
    return (12 + per + per ** 2 + per ** 3) * block

print(path(10_000, 4096, 4))
print(max_size(4096, 4) / 2**40, "TiB")
`,
  },
  {
    key: "ex2",
    title: "비트맵과 익스텐트",
    prompt: md`
비트맵은 \`0\`(빈 블록)과 \`1\`(쓰는 블록)의 리스트입니다.

1. \`find_run(bitmap, n)\`: 이어진 빈 블록 \`n\`개가 처음 시작하는 번호를 돌려줍니다. 없으면 \`None\`입니다.
2. \`allocate(bitmap, n)\`: 블록 \`n\`개를 골라 \`(블록 번호 리스트, 새 비트맵)\`을 돌려줍니다. 이어진 구간이 있으면 그것을 쓰고, 없으면 앞에서부터 빈 블록을 모읍니다. 빈 블록이 모자라면 \`OSError\`를 일으킵니다. 입력 비트맵은 바꾸지 않습니다.
3. \`to_extents(blocks)\`: 파일의 순서대로 적은 블록 번호를 \`[(시작, 길이), ...]\`로 묶습니다.
`,
    starter: py`
def find_run(bitmap, n):
    # TODO: 길이가 n인 구간이 모두 0인 첫 위치를 찾습니다.
    return None

def allocate(bitmap, n):
    # TODO: 이어진 구간을 먼저 찾고, 없으면 흩어진 빈 블록을 모읍니다.
    return [], list(bitmap)

def to_extents(blocks):
    extents = []
    for b in blocks:
        # TODO: 앞 구간의 바로 다음 번호이면 길이를 늘리고, 아니면 새 구간을 만듭니다.
        extents.append((b, 1))
    return extents

bitmap = [1, 0, 0, 1, 0, 0, 0, 1, 0]
print(find_run(bitmap, 3))
blocks, after = allocate(bitmap, 5)
print(blocks, to_extents(blocks))
`,
    tests: py`
BITMAP = [1, 0, 0, 1, 0, 0, 0, 1, 0]

@test("find_run: 이어진 빈 구간의 시작을 찾는다")
def _():
    assert find_run(BITMAP, 1) == 1
    assert find_run(BITMAP, 3) == 4, f"결과: {find_run(BITMAP, 3)}"
    assert find_run(BITMAP, 4) is None
    assert find_run([1, 0, 0], 2) == 1, "마지막 블록까지 확인해야 합니다"

@test("allocate: 이어진 구간을 먼저 쓴다")
def _():
    blocks, after = allocate(BITMAP, 3)
    assert blocks == [4, 5, 6] and after == [1, 0, 0, 1, 1, 1, 1, 1, 0], f"결과: {blocks}"
    assert BITMAP == [1, 0, 0, 1, 0, 0, 0, 1, 0], "입력 비트맵을 바꾸지 않아야 합니다"

@test("allocate: 없으면 흩어진 블록을 모은다")
def _():
    blocks, after = allocate(BITMAP, 5)
    assert blocks == [1, 2, 4, 5, 6] and after == [1, 1, 1, 1, 1, 1, 1, 1, 0], f"결과: {blocks}"

@test("allocate: 모자라면 OSError")
def _():
    try:
        allocate(BITMAP, 7)
    except OSError:
        return
    raise AssertionError("빈 블록 6개로 7개를 줄 수 없습니다")

@test("to_extents: 이어진 번호를 묶는다")
def _():
    assert to_extents([1, 2, 4, 5, 6]) == [(1, 2), (4, 3)], f"결과: {to_extents([1, 2, 4, 5, 6])}"
    assert to_extents([9, 3, 4]) == [(9, 1), (3, 2)], "파일의 순서를 지켜야 합니다"
    assert to_extents([]) == []
`,
    hints: [
      "`for i in range(len(bitmap) - n + 1): if not any(bitmap[i:i + n]): return i`로 찾습니다.",
      "`allocate`에서 `start = find_run(bitmap, n)`이 `None`이면 `[i for i, used in enumerate(bitmap) if not used][:n]`을 쓰고, 개수가 `n`보다 적으면 `OSError`를 일으킵니다. 시작이 0일 수 있으므로 `is None`으로 비교합니다.",
      "`to_extents`에서는 `if extents and sum(extents[-1]) == b:`이면 `extents[-1] = (extents[-1][0], extents[-1][1] + 1)`로 늘립니다.",
    ],
    solution: py`
def find_run(bitmap, n):
    for i in range(len(bitmap) - n + 1):
        if not any(bitmap[i:i + n]):
            return i
    return None

def allocate(bitmap, n):
    start = find_run(bitmap, n)
    if start is not None:
        blocks = list(range(start, start + n))
    else:
        blocks = [i for i, used in enumerate(bitmap) if not used][:n]
        if len(blocks) < n:
            raise OSError("빈 블록이 모자랍니다")
    after = list(bitmap)
    for b in blocks:
        after[b] = 1
    return blocks, after

def to_extents(blocks):
    extents = []
    for b in blocks:
        if extents and sum(extents[-1]) == b:
            extents[-1] = (extents[-1][0], extents[-1][1] + 1)
        else:
            extents.append((b, 1))
    return extents

bitmap = [1, 0, 0, 1, 0, 0, 0, 1, 0]
print(find_run(bitmap, 3))
blocks, after = allocate(bitmap, 5)
print(blocks, to_extents(blocks))
`,
  },
  {
    key: "ex3",
    lang: "c",
    optional: true,
    title: "C로 블록 비트맵 다루기",
    prompt: md`
디스크에 저장되는 비트맵은 블록 하나에 **1비트**만 씁니다. 바이트 하나에 블록 8개가 들어가므로 \`n\`번 블록은 \`n / 8\`번 바이트의 \`n % 8\`번 비트입니다. 1이면 쓰는 블록, 0이면 빈 블록입니다. C가 처음이면 [[lesson:c-language-basics]]부터 보십시오.

1. \`is_used(map, n)\`: \`n\`번 블록이 쓰이고 있으면 \`true\`를 돌려줍니다.
2. \`set_used(map, n, used)\`: \`n\`번 비트만 바꾸고 나머지 비트는 그대로 둡니다.
3. \`alloc_block(map, count)\`: 가장 앞의 빈 블록을 쓰는 것으로 표시하고 번호를 돌려줍니다. 빈 블록이 없으면 -1입니다.
4. \`count_free(map, count)\`: 빈 블록의 수를 돌려줍니다.

\`count\`는 전체 블록 수입니다. 8의 배수가 아닐 수 있으므로 마지막 바이트에는 블록이 없는 비트가 남을 수 있습니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

bool is_used(const uint8_t *map, int n) {
    // TODO: n번 블록이 들어 있는 바이트에서 비트를 확인합니다.
    return false;
}

void set_used(uint8_t *map, int n, bool used) {
    // TODO: used에 따라 비트 하나를 켜거나 끕니다.
}

int alloc_block(uint8_t *map, int count) {
    // TODO: 가장 앞의 빈 블록을 찾아 표시합니다.
    return -1;
}

int count_free(const uint8_t *map, int count) {
    // TODO: 0인 비트를 셉니다.
    return 0;
}

int main(void) {
    uint8_t map[2] = {0x07, 0x00};                          // 0, 1, 2번을 쓰는 12블록 디스크
    printf("빈 블록 %d (9)\n", count_free(map, 12));
    int first = alloc_block(map, 12);
    printf("할당한 블록 %d (3), 비트맵 %02X (0F)\n", first, map[0]);
    set_used(map, 1, false);
    printf("1번을 돌려준 뒤 %02X (0D), ", map[0]);
    printf("다음 할당 %d (1)\n", alloc_block(map, 12));
    return 0;
}
`,
    tests: c`
TEST("is_used: 9번 블록은 1번 바이트의 1번 비트") {
    uint8_t map[2] = {0x00, 0x02};
    CHECK(is_used(map, 9), "비트맵이 00 02이면 9번 블록은 쓰이고 있습니다.");
    CHECK(!is_used(map, 1), "비트맵이 00 02이면 1번 블록은 비어 있습니다.");
    CHECK(!is_used(map, 8), "비트맵이 00 02이면 8번 블록은 비어 있습니다.");
}

TEST("set_used: 비트 하나만 켜고 끈다") {
    uint8_t map[2] = {0x81, 0xC3};
    set_used(map, 3, true);
    CHECK_HEX(map[0], 0x89, "81에서 3번을 켠 뒤의 0번 바이트");
    set_used(map, 3, true);
    CHECK_HEX(map[0], 0x89, "이미 켜진 3번을 다시 켠 뒤의 0번 바이트");
    set_used(map, 8, false);
    CHECK_HEX(map[1], 0xC2, "C3에서 8번을 끈 뒤의 1번 바이트");
    set_used(map, 8, false);
    CHECK_HEX(map[1], 0xC2, "이미 꺼진 8번을 다시 끈 뒤의 1번 바이트");
}

TEST("alloc_block: 가장 앞의 빈 블록을 표시하고 돌려준다") {
    uint8_t map[2] = {0xFB, 0x00};
    CHECK_EQ(alloc_block(map, 16), 2, "비트맵 FB 00에서 첫 할당");
    CHECK_HEX(map[0], 0xFF, "2번을 할당한 뒤의 0번 바이트");
    CHECK_EQ(alloc_block(map, 16), 8, "0번 바이트가 모두 찬 뒤의 할당");
    CHECK_HEX(map[1], 0x01, "8번을 할당한 뒤의 1번 바이트");
    uint8_t empty[1] = {0};
    CHECK_EQ(alloc_block(empty, 8), 0, "모두 빈 디스크에서 첫 할당");
}

TEST("alloc_block: 모두 찼으면 -1") {
    uint8_t map[2] = {0xFF, 0x0F};
    CHECK_EQ(alloc_block(map, 12), -1, "12블록 디스크가 모두 찼을 때(12번 비트부터는 없는 블록)");
    CHECK_HEX(map[1], 0x0F, "실패한 뒤의 1번 바이트");
}

TEST("count_free: 12블록 가운데 0인 비트만 센다") {
    uint8_t map[2] = {0x07, 0x00}, full[2] = {0xFF, 0x0F}, empty[1] = {0};
    CHECK_EQ(count_free(map, 12), 9, "비트맵 07 00, 블록 12개");
    CHECK_EQ(count_free(full, 12), 0, "비트맵 FF 0F, 블록 12개");
    CHECK_EQ(count_free(empty, 5), 5, "비트맵 00, 블록 5개");
}
`,
    hints: [
      "마스크 `1u << (n % 8)`을 먼저 만들면 세 가지 일이 모두 간단해집니다. 확인은 AND, 켜기는 OR, 끄기는 뒤집은 마스크와의 AND입니다.",
      "`alloc_block`과 `count_free`는 `is_used`와 `set_used`를 불러 만듭니다. 반복 조건을 바이트 수가 아니라 `n < count`로 두면 없는 블록을 건드리지 않습니다.",
      "`set_used`는 `if (used) map[n / 8] |= mask;`와 `else map[n / 8] &= ~mask;`로 나눕니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

bool is_used(const uint8_t *map, int n) {
    return (map[n / 8] >> (n % 8)) & 1u;
}

void set_used(uint8_t *map, int n, bool used) {
    uint8_t mask = (uint8_t)(1u << (n % 8));
    if (used) {
        map[n / 8] |= mask;
    } else {
        map[n / 8] &= (uint8_t)~mask;
    }
}

int alloc_block(uint8_t *map, int count) {
    for (int n = 0; n < count; n++) {
        if (!is_used(map, n)) {
            set_used(map, n, true);
            return n;
        }
    }
    return -1;
}

int count_free(const uint8_t *map, int count) {
    int total = 0;
    for (int n = 0; n < count; n++) {
        if (!is_used(map, n)) {
            total++;
        }
    }
    return total;
}

int main(void) {
    uint8_t map[2] = {0x07, 0x00};                          // 0, 1, 2번을 쓰는 12블록 디스크
    printf("빈 블록 %d (9)\n", count_free(map, 12));
    int first = alloc_block(map, 12);
    printf("할당한 블록 %d (3), 비트맵 %02X (0F)\n", first, map[0]);
    set_used(map, 1, false);
    printf("1번을 돌려준 뒤 %02X (0D), ", map[0]);
    printf("다음 할당 %d (1)\n", alloc_block(map, 12));
    return 0;
}
`,
  },
]);
