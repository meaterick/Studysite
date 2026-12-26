import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "블록 포인터 따라가기",
    prompt: md`
파일 안의 위치에 해당하는 데이터 블록을 찾는 함수 \`path\`와, 저장할 수 있는 가장 큰 파일의 크기를 구하는 함수 \`max_size\`를 완성합니다. inode에는 포인터가 15개 있습니다. 0~11번은 직접, 12번은 단일 간접, 13번은 이중 간접, 14번은 삼중 간접 포인터입니다.

**전달받는 값**

- \`offset\`: 파일 안의 위치(바이트). 0부터 셉니다.
- \`block\`: 블록 하나의 크기(바이트)
- \`pointer\`: 포인터 하나의 크기(바이트)

**반환하는 값**

- \`path(offset, block, pointer)\`: 데이터 블록을 찾을 때 사용하는 번호를 순서대로 저장한 리스트
- \`max_size(block, pointer)\`: 저장할 수 있는 가장 큰 파일의 크기(바이트)

**\`path\`의 규칙**

1. 리스트의 첫 번째 값은 inode의 포인터 번호(0~14)입니다. 직접 포인터이면 이 값만 있습니다.
2. 간접 포인터이면 거치는 포인터 블록마다, 그 블록에서 읽을 포인터의 번호를 추가합니다. 번호는 0부터 셉니다.
3. 삼중 간접으로도 가리킬 수 없는 위치이면 \`ValueError\`를 일으킵니다.

**예**: 블록이 4,096바이트이고 포인터가 4바이트일 때의 결과입니다.

| 호출 | 결과 | 뜻 |
| --- | --- | --- |
| \`path(10_000, 4096, 4)\` | \`[2]\` | 직접 포인터 2번 |
| \`path(1_000_000, 4096, 4)\` | \`[12, 232]\` | 단일 간접, 포인터 블록의 232번 |
| \`path(100_000_000, 4096, 4)\` | \`[13, 22, 850]\` | 이중 간접, 첫 블록의 22번, 둘째 블록의 850번 |
`,
    starter: py`
def path(offset, block, pointer):
    per = block // pointer               # 포인터 블록 하나에 들어가는 번호의 수
    n = offset // block                  # 파일의 몇 번 블록인가(0부터 센다)
    if n < 12:
        return [n]
    n -= 12
    # TODO: 단일, 이중, 삼중 간접의 순서로 n이 그 범위 안에 있는지 확인하고 번호를 계산합니다.
    raise ValueError(offset)

def max_size(block, pointer):
    # TODO: 네 종류의 포인터가 가리키는 블록 수를 더하고 블록의 크기를 곱합니다.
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

@test("max_size: 마지막 바이트까지 찾고 그다음 위치는 ValueError를 일으킨다")
def _():
    assert max_size(4096, 4) == 1_074_791_436 * 4096, f"결과: {max_size(4096, 4)}"
    limit = max_size(1024, 4)
    assert path(limit - 1, 1024, 4) == [14, 255, 255, 255]
    try:
        path(limit, 1024, 4)
    except ValueError:
        return
    raise AssertionError("가장 큰 파일의 크기를 넘는 위치이면 ValueError를 일으켜야 합니다")
`,
    hints: [
      "`path`부터 작성합니다. 시작 코드는 `n`에서 직접 포인터 12개를 이미 뺐습니다. 남은 `n`이 단일 간접이 가리키는 블록 수 `per`보다 작은지 확인합니다. 작으면 번호를 반환합니다. 그렇지 않으면 `n`에서 `per`를 빼고, 이중 간접(`per ** 2`개)과 삼중 간접(`per ** 3`개)도 같은 순서로 확인합니다.",
      "다음 범위로 넘어가기 전에 앞 범위의 블록 수를 빼야 번호가 맞습니다. 이중 간접의 번호는 `n // per`와 `n % per`입니다. 삼중 간접의 번호는 `n // per ** 2`, `n // per % per`, `n % per`입니다.",
      "단일 간접은 `if n < per: return [12, n]`이고, 그다음 줄에서 `n -= per`를 실행합니다. `max_size`는 `per = block // pointer`를 계산한 뒤 `(12 + per + per ** 2 + per ** 3) * block`을 반환합니다.",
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
비트맵에서 빈 블록을 찾아 할당하고, 할당한 블록을 익스텐트로 묶는 함수 세 개를 완성합니다. 비트맵 \`bitmap\`은 \`0\`(빈 블록)과 \`1\`(사용 중인 블록)을 저장한 리스트이고, 위치가 곧 블록 번호입니다.

1. \`find_run(bitmap, n)\`: 번호가 이어진 빈 블록 \`n\`개를 찾습니다.
   - 가장 앞에 있는 구간의 시작 번호를 반환합니다.
   - 그런 구간이 없으면 \`None\`을 반환합니다.
2. \`allocate(bitmap, n)\`: 빈 블록 \`n\`개를 할당하고 \`(블록 번호 리스트, 새 비트맵)\`을 반환합니다.
   - 이어진 빈 블록 \`n\`개가 있으면 그 구간을 할당합니다.
   - 없으면 앞에서부터 빈 블록을 \`n\`개 선택합니다.
   - 빈 블록이 \`n\`개보다 적으면 \`OSError\`를 일으킵니다.
   - 전달받은 \`bitmap\`은 변경하지 않습니다.
3. \`to_extents(blocks)\`: 파일의 순서대로 나열한 블록 번호를 이어진 구간끼리 묶어 \`[(시작, 길이), ...]\`로 반환합니다.

**예**: \`bitmap\`이 \`[1, 0, 0, 1, 0, 0, 0, 1, 0]\`이면 빈 블록은 1, 2, 4, 5, 6, 8번입니다.

| 호출 | 결과 |
| --- | --- |
| \`find_run(bitmap, 3)\` | \`4\` |
| \`allocate(bitmap, 5)\`의 블록 번호 | \`[1, 2, 4, 5, 6]\` |
| \`to_extents([1, 2, 4, 5, 6])\` | \`[(1, 2), (4, 3)]\` |
`,
    starter: py`
def find_run(bitmap, n):
    # TODO: 그 위치부터 블록 n개가 모두 0인 첫 위치를 찾습니다.
    return None

def allocate(bitmap, n):
    # TODO: 이어진 구간을 먼저 찾고, 없으면 앞에서부터 빈 블록을 n개 선택합니다.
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

@test("allocate: 이어진 구간이 있으면 그 구간을 할당한다")
def _():
    blocks, after = allocate(BITMAP, 3)
    assert blocks == [4, 5, 6] and after == [1, 0, 0, 1, 1, 1, 1, 1, 0], f"결과: {blocks}"
    assert BITMAP == [1, 0, 0, 1, 0, 0, 0, 1, 0], "입력 비트맵을 바꾸지 않아야 합니다"

@test("allocate: 이어진 구간이 없으면 앞에서부터 빈 블록을 선택한다")
def _():
    blocks, after = allocate(BITMAP, 5)
    assert blocks == [1, 2, 4, 5, 6] and after == [1, 1, 1, 1, 1, 1, 1, 1, 0], f"결과: {blocks}"

@test("allocate: 빈 블록이 부족하면 OSError를 일으킨다")
def _():
    try:
        allocate(BITMAP, 7)
    except OSError:
        return
    raise AssertionError("빈 블록이 6개뿐이므로 7개를 요청하면 OSError를 일으켜야 합니다")

@test("to_extents: 이어진 번호를 묶는다")
def _():
    assert to_extents([1, 2, 4, 5, 6]) == [(1, 2), (4, 3)], f"결과: {to_extents([1, 2, 4, 5, 6])}"
    assert to_extents([9, 3, 4]) == [(9, 1), (3, 2)], "파일의 순서를 지켜야 합니다"
    assert to_extents([]) == []
`,
    hints: [
      "`find_run`부터 작성합니다. 시작 위치 `i`를 0부터 하나씩 늘리며 `bitmap[i:i + n]`(위치 `i`부터 `n`개)이 모두 0인지 확인합니다. 마지막 시작 위치는 `len(bitmap) - n`이므로 `range(len(bitmap) - n + 1)`로 반복합니다. `any(리스트)`는 0이 아닌 값이 하나라도 있으면 참이므로 `not any(...)`이면 모두 비어 있습니다.",
      "`allocate`는 `start = find_run(bitmap, n)`으로 이어진 구간을 먼저 찾습니다. 시작 번호가 0일 수 있으므로 `if start:`가 아니라 `if start is not None:`으로 비교합니다. 구간이 없으면 `[i for i, used in enumerate(bitmap) if not used][:n]`으로 앞의 빈 블록을 선택합니다. 비트맵은 `after = list(bitmap)`으로 복사한 뒤 복사본만 변경합니다.",
      "`to_extents`에서 마지막 구간의 시작과 길이를 더하면 그 구간 바로 다음의 블록 번호입니다. `if extents and sum(extents[-1]) == b:`이면 이어진 블록입니다. 이때 `extents[-1] = (extents[-1][0], extents[-1][1] + 1)`로 길이를 1 늘립니다. 아니면 `extents.append((b, 1))`로 새 구간을 추가합니다.",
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
            raise OSError("빈 블록이 부족합니다")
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
블록의 사용 여부를 저장하는 비트맵을 C로 작성합니다. 선택 실습이므로 건너뛰어도 됩니다. C를 배우지 않았다면 [[lesson:c-language-basics]]를 먼저 학습하십시오.

디스크에 저장하는 비트맵은 블록 하나에 1비트만 씁니다. 바이트 하나에 블록 8개의 정보를 저장하므로, \`n\`번 블록은 \`n / 8\`번 바이트의 \`n % 8\`번 비트입니다. 비트가 1이면 사용 중, 0이면 빈 블록입니다. 0번 비트는 이진수의 가장 오른쪽 자리입니다. 예를 들어 0번 바이트가 \`0x07\`(이진수 \`00000111\`)이면 0, 1, 2번 블록이 사용 중입니다.

**전달받는 값**

- \`map\`: 비트맵이 저장된 바이트 배열(\`uint8_t\`는 0~255를 저장하는 1바이트 정수형)
- \`n\`: 블록 번호
- \`count\`: 전체 블록의 수

**완성할 함수**

1. \`is_used(map, n)\`: \`n\`번 블록이 사용 중이면 \`true\`, 비어 있으면 \`false\`를 반환합니다.
2. \`set_used(map, n, used)\`: \`used\`가 \`true\`이면 \`n\`번 비트를 1로, \`false\`이면 0으로 바꿉니다. 나머지 비트는 변경하지 않습니다.
3. \`alloc_block(map, count)\`: 번호가 가장 작은 빈 블록을 사용 중으로 표시하고 그 번호를 반환합니다. 빈 블록이 없으면 -1을 반환합니다.
4. \`count_free(map, count)\`: 빈 블록의 수를 반환합니다.

\`count\`가 8의 배수가 아니면 마지막 바이트에 블록이 없는 비트가 남습니다. 이 비트는 빈 블록으로 세지 않습니다.

**예**: 블록이 12개이고 비트맵이 \`07 00\`이면 빈 블록은 9개입니다. \`alloc_block\`은 3을 반환하고 0번 바이트는 \`0F\`가 됩니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

bool is_used(const uint8_t *map, int n) {
    // TODO: n번 블록의 정보가 있는 바이트에서 해당하는 비트를 확인합니다.
    return false;
}

void set_used(uint8_t *map, int n, bool used) {
    // TODO: used에 따라 비트 하나를 1이나 0으로 바꿉니다.
}

int alloc_block(uint8_t *map, int count) {
    // TODO: 번호가 가장 작은 빈 블록을 찾아 사용 중으로 표시합니다.
    return -1;
}

int count_free(const uint8_t *map, int count) {
    // TODO: 0인 비트를 셉니다.
    return 0;
}

int main(void) {
    uint8_t map[2] = {0x07, 0x00};                          // 블록 12개 가운데 0, 1, 2번이 사용 중
    printf("빈 블록 %d (9)\n", count_free(map, 12));
    int first = alloc_block(map, 12);
    printf("할당한 블록 %d (3), 비트맵 %02X (0F)\n", first, map[0]);
    set_used(map, 1, false);
    printf("1번을 해제한 뒤 %02X (0D), ", map[0]);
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

TEST("set_used: 비트 하나만 1이나 0으로 바꾼다") {
    uint8_t map[2] = {0x81, 0xC3};
    set_used(map, 3, true);
    CHECK_HEX(map[0], 0x89, "81에서 3번을 1로 바꾼 뒤의 0번 바이트");
    set_used(map, 3, true);
    CHECK_HEX(map[0], 0x89, "이미 1인 3번을 다시 1로 바꾼 뒤의 0번 바이트");
    set_used(map, 8, false);
    CHECK_HEX(map[1], 0xC2, "C3에서 8번을 0으로 바꾼 뒤의 1번 바이트");
    set_used(map, 8, false);
    CHECK_HEX(map[1], 0xC2, "이미 0인 8번을 다시 0으로 바꾼 뒤의 1번 바이트");
}

TEST("alloc_block: 가장 앞의 빈 블록을 표시하고 번호를 반환한다") {
    uint8_t map[2] = {0xFB, 0x00};
    CHECK_EQ(alloc_block(map, 16), 2, "비트맵 FB 00에서 첫 할당");
    CHECK_HEX(map[0], 0xFF, "2번을 할당한 뒤의 0번 바이트");
    CHECK_EQ(alloc_block(map, 16), 8, "0번 바이트가 모두 찬 뒤의 할당");
    CHECK_HEX(map[1], 0x01, "8번을 할당한 뒤의 1번 바이트");
    uint8_t empty[1] = {0};
    CHECK_EQ(alloc_block(empty, 8), 0, "모두 빈 디스크에서 첫 할당");
}

TEST("alloc_block: 빈 블록이 없으면 -1을 반환한다") {
    uint8_t map[2] = {0xFF, 0x0F};
    CHECK_EQ(alloc_block(map, 12), -1, "블록 12개가 모두 사용 중일 때(12번 비트부터는 블록이 없음)");
    CHECK_HEX(map[1], 0x0F, "실패한 뒤의 1번 바이트");
}

TEST("count_free: 블록이 있는 비트 가운데 0인 것만 센다") {
    uint8_t map[2] = {0x07, 0x00}, full[2] = {0xFF, 0x0F}, empty[1] = {0};
    CHECK_EQ(count_free(map, 12), 9, "비트맵 07 00, 블록 12개");
    CHECK_EQ(count_free(full, 12), 0, "비트맵 FF 0F, 블록 12개");
    CHECK_EQ(count_free(empty, 5), 5, "비트맵 00, 블록 5개");
}
`,
    hints: [
      "`is_used`와 `set_used`부터 작성합니다. 먼저 `n`번 비트만 1인 값 `mask = 1u << (n % 8)`을 만듭니다. `1u << k`는 1을 왼쪽으로 `k`자리 옮긴 값입니다. 확인할 때는 `&`(AND)를, 1로 바꿀 때는 `|`(OR)를 사용합니다. 0으로 바꿀 때는 비트를 뒤집은 `~mask`와 `&`를 사용합니다.",
      "`alloc_block`과 `count_free`는 `is_used`와 `set_used`를 호출해 작성합니다. 반복 조건을 바이트 수가 아니라 `n < count`로 지정해야 블록이 없는 비트를 세거나 할당하지 않습니다.",
      "`is_used`는 `return (map[n / 8] >> (n % 8)) & 1u;`입니다. `set_used`는 `used`가 참이면 `map[n / 8] |= mask;`, 거짓이면 `map[n / 8] &= ~mask;`를 실행합니다.",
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
    uint8_t map[2] = {0x07, 0x00};                          // 블록 12개 가운데 0, 1, 2번이 사용 중
    printf("빈 블록 %d (9)\n", count_free(map, 12));
    int first = alloc_block(map, 12);
    printf("할당한 블록 %d (3), 비트맵 %02X (0F)\n", first, map[0]);
    set_used(map, 1, false);
    printf("1번을 해제한 뒤 %02X (0D), ", map[0]);
    printf("다음 할당 %d (1)\n", alloc_block(map, 12));
    return 0;
}
`,
  },
]);
