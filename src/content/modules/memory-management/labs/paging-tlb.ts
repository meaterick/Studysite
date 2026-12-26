import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "MMU의 동작을 코드로 작성하기: 주소 변환과 권한 확인",
    prompt: md`
가상 주소를 물리 주소로 바꾸면서 접근해도 되는지 확인하는 함수 두 개를 완성합니다. 실제 컴퓨터에서는 MMU가 이 일을 합니다.

페이지 테이블은 페이지 번호로 항목을 찾는 딕셔너리입니다. 항목마다 값이 세 개 있습니다.

| 이름 | 값 |
| --- | --- |
| \`"frame"\` | 프레임 번호 |
| \`"present"\` | 메모리에 있으면 \`True\`, 없으면 \`False\` |
| \`"write"\` | 쓰기를 허용하면 \`True\`, 허용하지 않으면 \`False\` |

**1. \`split(va, page_size)\`**: 가상 주소를 나눕니다.

- 전달받는 값: 가상 주소 \`va\`와 페이지 크기 \`page_size\`
- 반환하는 값: \`(페이지 번호, 오프셋)\`

**2. \`access(va, table, page_size, write=False)\`**: 권한을 확인하고 주소를 변환합니다.

- 전달받는 값: 가상 주소, 페이지 테이블, 페이지 크기, 그리고 쓰기인지를 나타내는 \`write\`. \`write\`를 전달하지 않으면 \`False\`이므로 읽기입니다.
- 반환하는 값: 물리 주소
- 접근할 수 없으면 값을 반환하지 않고 오류를 발생시킵니다. \`raise 오류이름(...)\`을 실행하면 함수가 바로 끝나고 오류가 전달됩니다.

다음 순서로 확인합니다.

1. 페이지가 \`table\`에 없으면 \`PermissionError\`를 발생시킵니다.
2. 쓰기인데 항목의 \`"write"\`가 \`False\`이면 \`PermissionError\`를 발생시킵니다.
3. 항목의 \`"present"\`가 \`False\`이면 \`PageFault\`를 발생시킵니다.
4. 모두 통과하면 물리 주소를 반환합니다.

\`PermissionError\`는 Python에 원래 있는 오류이고, \`PageFault\`는 시작 코드의 첫 두 줄에서 만든 오류입니다. 시작 코드의 \`table\`을 쓴 결과의 예는 다음과 같습니다.

| 호출 | 결과 |
| --- | --- |
| \`split(0x1A2F, 4096)\` | \`(1, 2607)\` |
| \`access(0x1A2F, table, 4096)\` | \`0xCA2F\` |
| \`access(0x0010, table, 4096, write=True)\` | \`PermissionError\` 발생 |
| \`access(0x2000, table, 4096)\` | \`PageFault\` 발생 |
`,
    starter: py`
class PageFault(Exception):
    pass

def split(va, page_size):
    # TODO: va를 page_size로 나눈 몫과 나머지를 반환합니다.
    return 0, va

def access(va, table, page_size, write=False):
    page, offset = split(va, page_size)
    # TODO: 표에 있는지, 쓰기가 허용되는지, 메모리에 있는지 차례로 확인합니다.

    # TODO: 프레임 번호와 오프셋으로 물리 주소를 계산해 반환합니다.
    return va

table = {
    0: {"frame": 5, "present": True, "write": False},
    1: {"frame": 12, "present": True, "write": True},
    2: {"frame": 0, "present": False, "write": True},
}
print(split(0x1A2F, 4096))
print(hex(access(0x1A2F, table, 4096)))
`,
    tests: py`
TABLE = {
    0: {"frame": 5, "present": True, "write": False},
    1: {"frame": 12, "present": True, "write": True},
    2: {"frame": 0, "present": False, "write": True},
    3: {"frame": 0, "present": False, "write": False},
}

def raises(kind, *args, **kwargs):
    try:
        access(*args, **kwargs)
    except kind:
        return True
    except Exception as error:
        raise AssertionError(f"{kind.__name__}가 발생해야 하는데 {type(error).__name__}가 발생했습니다")
    return False

@test("split: 페이지 크기가 달라도 몫과 나머지를 반환한다")
def _():
    assert split(0x1A2F, 4096) == (1, 0xA2F)
    assert split(1500, 1024) == (1, 476)
    assert split(8191, 4096) == (1, 4095)

@test("access: 프레임 번호와 오프셋으로 물리 주소를 계산한다")
def _():
    assert access(0x1A2F, TABLE, 4096) == 0xCA2F, f"결과: {hex(access(0x1A2F, TABLE, 4096))}"
    assert access(0x0010, TABLE, 4096) == 0x5010
    assert access(0x1000, TABLE, 4096, write=True) == 0xC000

@test("access: 표에 없거나 쓰기가 허용되지 않으면 PermissionError")
def _():
    assert raises(PermissionError, 0x9000, TABLE, 4096), "페이지 9는 페이지 테이블에 없으므로 PermissionError가 발생해야 합니다"
    assert raises(PermissionError, 0x0010, TABLE, 4096, write=True), "페이지 0은 쓰기가 허용되지 않으므로 PermissionError가 발생해야 합니다"

@test("access: 메모리에 없으면 PageFault")
def _():
    assert raises(PageFault, 0x2000, TABLE, 4096)
    assert raises(PermissionError, 0x3000, TABLE, 4096, write=True), "메모리에 있는지보다 권한을 먼저 확인해야 합니다"
`,
    hints: [
      "`split`부터 완성합니다. 몫이 페이지 번호이고 나머지가 오프셋입니다. `divmod(va, page_size)`는 몫과 나머지를 함께 반환합니다. `access`에서는 먼저 페이지 번호로 항목을 찾고, 문제 설명의 순서대로 세 가지를 확인한 뒤 물리 주소를 계산합니다.",
      "확인하는 순서가 중요합니다. 표에 없는 페이지에서 `\"write\"`나 `\"present\"`를 읽으면 다른 오류가 발생하므로 항목이 있는지부터 확인합니다. `table.get(page)`는 항목이 없으면 `None`을 반환합니다. 권한이 없는 쓰기는 페이지가 메모리에 없어도 `PermissionError`입니다.",
      "`entry = table.get(page)`로 항목을 얻습니다. 권한은 `if entry is None or (write and not entry[\"write\"]):`로 확인합니다. 이 조건이 참이면 `raise PermissionError(\"허용되지 않은 접근\")`을 실행합니다. 다음으로 `if not entry[\"present\"]:`이면 `raise PageFault(page)`를 실행합니다. 마지막에 `entry[\"frame\"] * page_size + offset`을 반환합니다.",
    ],
    solution: py`
class PageFault(Exception):
    pass

def split(va, page_size):
    return divmod(va, page_size)

def access(va, table, page_size, write=False):
    page, offset = split(va, page_size)
    entry = table.get(page)
    if entry is None or (write and not entry["write"]):
        raise PermissionError(f"페이지 {page}에 허용되지 않은 접근입니다")
    if not entry["present"]:
        raise PageFault(page)
    return entry["frame"] * page_size + offset

table = {
    0: {"frame": 5, "present": True, "write": False},
    1: {"frame": 12, "present": True, "write": True},
    2: {"frame": 0, "present": False, "write": True},
}
print(split(0x1A2F, 4096))
print(hex(access(0x1A2F, table, 4096)))
`,
  },
  {
    key: "ex2",
    title: "TLB 적중률 측정하기",
    prompt: md`
저장할 수 있는 항목 수가 정해진 TLB의 동작을 코드로 작성하고, 배열을 읽는 순서에 따라 적중률이 얼마나 다른지 비교합니다.

**1. \`hit_rate(addresses, page_size, entries)\`**: 적중률을 계산합니다.

- 전달받는 값: 차례로 접근할 주소의 리스트 \`addresses\`, 페이지 크기 \`page_size\`, TLB에 저장할 수 있는 항목 수 \`entries\`
- 반환하는 값: 전체 접근 가운데 적중한 비율(0~1). TLB는 다음 규칙에 따라 처리합니다.

1. TLB는 처음에 비어 있습니다.
2. 접근한 주소의 페이지가 TLB에 있으면 적중입니다.
3. 없으면 실패이며, 그 페이지를 TLB에 추가합니다.
4. 추가할 때 TLB가 가득 차 있으면 **가장 오래전에 사용한** 페이지를 먼저 지웁니다. 적중한 페이지도 방금 사용한 것입니다.

예를 들어 \`hit_rate([0, 10, 0, 20, 0], 10, 2)\`는 다음과 같이 처리됩니다. 5번 가운데 2번 적중하므로 결과는 0.4입니다.

| 주소 | 페이지 | 결과 | 처리한 뒤의 TLB(오른쪽이 최근) |
| ---: | ---: | --- | --- |
| 0 | 0 | 실패 | 0 |
| 10 | 1 | 실패 | 0, 1 |
| 0 | 0 | 적중 | 1, 0 |
| 20 | 2 | 실패(1을 지움) | 0, 2 |
| 0 | 0 | 적중 | 2, 0 |

**2. \`access_time(h, tlb_ns, mem_ns)\`**: 유효 접근 시간을 계산합니다.

- 전달받는 값: 적중률 \`h\`, TLB 확인 시간 \`tlb_ns\`, 메모리 접근 시간 \`mem_ns\`
- 반환하는 값: 유효 접근 시간(ns). 실패하면 페이지 테이블을 읽느라 메모리에 한 번 더 접근합니다.
- 예: \`access_time(0.9, 2, 50)\`은 57입니다.

시작 코드는 TLB를 \`OrderedDict\`에 저장합니다. \`OrderedDict\`는 추가한 순서를 유지하면서 그 순서를 바꿀 수도 있는 딕셔너리입니다. 아래쪽의 \`by_row\`와 \`by_col\`은 64행 64열 배열을 행 방향과 열 방향으로 읽을 때의 주소 목록입니다.
`,
    starter: py`
from collections import OrderedDict

def hit_rate(addresses, page_size, entries):
    tlb, hits = OrderedDict(), 0          # 뒤에 있을수록 최근에 쓴 페이지
    for va in addresses:
        page = va // page_size
        # TODO: tlb에 있으면 적중으로 세고 맨 뒤로 옮깁니다.
        #       없으면 추가합니다. 가득 차 있으면 먼저 맨 앞의 페이지를 지웁니다.
        pass
    return hits / len(addresses)

def access_time(h, tlb_ns, mem_ns):
    # TODO: 적중할 때와 실패할 때의 시간에 각각의 비율을 곱해 더합니다.
    return 0.0

N = 64                                    # 8바이트 원소의 64행 64열 배열
by_row = [(r * N + c) * 8 for r in range(N) for c in range(N)]
by_col = [(r * N + c) * 8 for c in range(N) for r in range(N)]
for name, order in (("행", by_row), ("열", by_col)):
    h = hit_rate(order, page_size=256, entries=16)
    print(name, f"적중률 {h:.3f}, 평균 {access_time(h, 1, 100):.1f} ns")
`,
    tests: py`
def order(n, by_row):
    if by_row:
        return [(r * n + c) * 8 for r in range(n) for c in range(n)]
    return [(r * n + c) * 8 for c in range(n) for r in range(n)]

@test("hit_rate: 행 방향은 페이지마다 한 번만 실패한다")
def _():
    assert approx(hit_rate(order(64, True), 256, 16), 31 / 32), f"결과: {hit_rate(order(64, True), 256, 16)}"

@test("hit_rate: 열 방향은 거의 모두 실패한다")
def _():
    assert hit_rate(order(64, False), 256, 16) == 0
    assert hit_rate(order(64, False), 256, 128) > 0.9, "TLB의 항목 수가 충분하면 열 방향도 적중해야 합니다"

@test("hit_rate: 가장 오래전에 사용한 페이지를 지운다")
def _():
    assert approx(hit_rate([0, 10, 0, 20, 0], 10, 2), 2 / 5), "0번 페이지는 최근에 사용했으므로 TLB에 남아 있어야 합니다"

@test("access_time: 실패하면 메모리에 두 번 접근한다")
def _():
    assert approx(access_time(1, 1, 100), 101)
    assert approx(access_time(0, 1, 100), 201)
    assert approx(access_time(0.9, 2, 50), 57)
`,
    hints: [
      "주소마다 페이지 번호가 `tlb`에 있는지 `if page in tlb:`로 확인합니다. 있으면 `hits`를 1 늘리고, 방금 사용했으므로 그 페이지를 맨 뒤로 옮깁니다. 없으면 가득 찼는지 확인한 뒤 추가합니다. 이렇게 하면 맨 앞에는 항상 가장 오래전에 사용한 페이지가 있습니다.",
      "적중했을 때 맨 뒤로 옮기지 않으면 방금 사용한 페이지가 먼저 지워집니다. 맨 앞의 페이지를 지우는 코드는 접근한 페이지가 TLB에 없고 `len(tlb) == entries`일 때만 실행합니다. `access_time`에서 실패한 경우는 페이지 테이블과 데이터를 모두 읽으므로 `mem_ns`를 두 번 더합니다.",
      "맨 뒤로 옮기는 코드는 `tlb.move_to_end(page)`입니다. 맨 앞을 지우는 코드는 `tlb.popitem(last=False)`이고, 추가하는 코드는 `tlb[page] = True`입니다. `access_time`은 `h * (tlb_ns + mem_ns) + (1 - h) * (tlb_ns + 2 * mem_ns)`를 반환합니다.",
    ],
    solution: py`
from collections import OrderedDict

def hit_rate(addresses, page_size, entries):
    tlb, hits = OrderedDict(), 0
    for va in addresses:
        page = va // page_size
        if page in tlb:
            hits += 1
            tlb.move_to_end(page)
        else:
            if len(tlb) == entries:
                tlb.popitem(last=False)
            tlb[page] = True
    return hits / len(addresses)

def access_time(h, tlb_ns, mem_ns):
    return h * (tlb_ns + mem_ns) + (1 - h) * (tlb_ns + 2 * mem_ns)

N = 64
by_row = [(r * N + c) * 8 for r in range(N) for c in range(N)]
by_col = [(r * N + c) * 8 for c in range(N) for r in range(N)]
for name, order in (("행", by_row), ("열", by_col)):
    h = hit_rate(order, page_size=256, entries=16)
    print(name, f"적중률 {h:.3f}, 평균 {access_time(h, 1, 100):.1f} ns")
`,
  },
  {
    key: "ex3",
    lang: "c",
    optional: true,
    title: "C로 페이지 테이블 항목의 비트 다루기",
    prompt: md`
실제 페이지 테이블 항목은 32비트나 64비트 정수 하나이며, 프레임 번호와 권한을 정해진 비트에 나누어 저장합니다. 이 실습에서는 32비트 항목을 만들고, 그 항목으로 주소를 변환합니다. C가 처음이면 [[lesson:c-language-basics]]부터 보십시오.

항목의 비트는 x86 CPU와 같은 방법으로 배치합니다. 비트 번호는 오른쪽 끝을 0으로 셉니다.

| 비트 | 이름 | 뜻 |
| --- | --- | --- |
| 31~12 | 프레임 번호 | 물리 주소의 앞 20비트 |
| 6 | \`PTE_DIRTY\` | 이 페이지에 쓴 적이 있으면 1 |
| 5 | \`PTE_ACCESSED\` | 이 페이지를 읽거나 쓴 적이 있으면 1 |
| 1 | \`PTE_WRITE\` | 쓰기를 허용하면 1 |
| 0 | \`PTE_PRESENT\` | 메모리에 있으면 1 |

비트를 다룰 때는 다음 연산을 씁니다.

| 표기 | 뜻 |
| --- | --- |
| \`a << 12\`, \`a >> 12\` | 모든 비트를 왼쪽 또는 오른쪽으로 12자리 옮깁니다 |
| \`a \| b\` | 둘 가운데 하나라도 1인 비트를 1로 만듭니다(OR) |
| \`a & b\` | 둘 다 1인 비트만 1로 남깁니다(AND) |
| \`~a\` | 0과 1을 서로 바꿉니다 |

**1. \`make_pte(frame, flags)\`**: 프레임 번호 \`frame\`과 권한 비트 \`flags\`를 합친 항목을 반환합니다. 예를 들어 \`make_pte(12, PTE_PRESENT | PTE_WRITE)\`는 \`0x0000C003\`입니다.

**2. \`access_page(table, pages, va, write, pa)\`**: 권한을 확인하고 주소를 변환합니다.

- 전달받는 값: 항목의 배열 \`table\`, 항목 수 \`pages\`, 가상 주소 \`va\`, 쓰기인지를 나타내는 \`write\`, 물리 주소를 저장할 변수의 주소 \`pa\`
- 반환하는 값: 성공하면 \`OK\`, 실패하면 \`PAGE_FAULT\`나 \`PROTECTION_FAULT\`

1. 페이지 번호가 \`pages\` 이상이면 \`PROTECTION_FAULT\`를 반환합니다.
2. 쓰기인데 \`PTE_WRITE\`가 0이면 \`PROTECTION_FAULT\`를 반환합니다.
3. \`PTE_PRESENT\`가 0이면 \`PAGE_FAULT\`를 반환합니다.
4. 모두 통과하면 항목의 \`PTE_ACCESSED\`를 1로 만듭니다. 쓰기이면 \`PTE_DIRTY\`도 1로 만듭니다.
5. \`*pa\`에 물리 주소를 저장하고 \`OK\`를 반환합니다. \`*pa\`는 \`pa\`가 가리키는 변수입니다.

실패하면 항목과 \`*pa\`를 바꾸지 않습니다. 시작 코드의 \`main\`은 결과와 함께 올바른 값을 괄호 안에 출력합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define PAGE_SHIFT   12                 // 4 KiB = 2의 12제곱
#define OFFSET_MASK  0xFFFu
#define PTE_PRESENT  (1u << 0)
#define PTE_WRITE    (1u << 1)
#define PTE_ACCESSED (1u << 5)
#define PTE_DIRTY    (1u << 6)

typedef enum { OK, PAGE_FAULT, PROTECTION_FAULT } result_t;

uint32_t make_pte(uint32_t frame, uint32_t flags) {
    // TODO: 프레임 번호를 12번 비트부터 저장되도록 옮기고 flags와 합칩니다.
    return 0;
}

result_t access_page(uint32_t *table, uint32_t pages, uint32_t va, bool write, uint32_t *pa) {
    uint32_t page = va >> PAGE_SHIFT;
    uint32_t offset = va & OFFSET_MASK;
    // TODO: 페이지 번호의 범위, 쓰기 권한, 존재 비트를 차례로 확인합니다.

    // TODO: 항목의 참조 비트와 변경 비트를 바꾸고 *pa에 물리 주소를 저장합니다.
    return OK;
}

int main(void) {
    uint32_t table[] = {
        make_pte(5, PTE_PRESENT),
        make_pte(12, PTE_PRESENT | PTE_WRITE),
        make_pte(0, PTE_WRITE),
    };
    uint32_t pa = 0;
    printf("항목 1: 0x%08X (0000C003)\n", table[1]);
    result_t r = access_page(table, 3, 0x1A2F, true, &pa);
    printf("0x1A2F 쓰기: %d (0), 물리 주소 0x%X (CA2F)\n", r, pa);
    printf("쓴 뒤의 항목 1: 0x%08X (0000C063)\n", table[1]);
    printf("0x2000 읽기: %d (1)\n", access_page(table, 3, 0x2000, false, &pa));
    return 0;
}
`,
    tests: c`
TEST("make_pte: 프레임 12와 비트 0, 1은 0x0000C003") {
    CHECK_HEX(make_pte(12, PTE_PRESENT | PTE_WRITE), 0x0000C003, "make_pte(12, PTE_PRESENT | PTE_WRITE)");
    CHECK_HEX(make_pte(0xFFFFF, PTE_PRESENT), 0xFFFFF001u, "make_pte(0xFFFFF, PTE_PRESENT)");
}

TEST("access_page: 0x1A2F는 1번 페이지이므로 0xCA2F") {
    uint32_t table[] = {0x00005001, 0x0000C003}, pa = 0;
    CHECK_EQ(access_page(table, 2, 0x1A2F, false, &pa), OK, "0x1A2F 읽기의 결과(OK는 0)");
    CHECK_HEX(pa, 0xCA2F, "0x1A2F의 물리 주소");
    CHECK_EQ(access_page(table, 2, 0x0010, false, &pa), OK, "0x0010 읽기의 결과(OK는 0)");
    CHECK_HEX(pa, 0x5010, "0x0010의 물리 주소");
}

TEST("access_page: 읽으면 참조 비트만, 쓰면 변경 비트도 1로 만든다") {
    uint32_t table[] = {0x00005003, 0x0000C003}, pa;
    access_page(table, 2, 0x0000, false, &pa);
    CHECK_HEX(table[0], 0x00005023, "0번 페이지를 읽은 뒤의 항목");
    access_page(table, 2, 0x1000, true, &pa);
    CHECK_HEX(table[1], 0x0000C063, "1번 페이지에 쓴 뒤의 항목");
}

TEST("access_page: 쓰기가 허용되지 않으면 PROTECTION_FAULT") {
    uint32_t table[] = {0x00005001, 0x00000000}, pa = 7;
    CHECK_EQ(access_page(table, 2, 0x0123, true, &pa), PROTECTION_FAULT, "읽기 전용 0번 페이지에 쓸 때의 결과(PROTECTION_FAULT는 2)");
    CHECK_HEX(table[0], 0x00005001, "실패한 뒤의 항목");
    CHECK_EQ(pa, 7, "실패한 뒤의 *pa(처음 7)");
    CHECK_EQ(access_page(table, 2, 0x1000, true, &pa), PROTECTION_FAULT, "메모리에도 없고 쓰기도 금지된 1번 페이지에 쓸 때의 결과");
}

TEST("access_page: 메모리에 없으면 PAGE_FAULT") {
    uint32_t table[] = {0x00005001, 0x00000002}, pa = 7;
    CHECK_EQ(access_page(table, 2, 0x1000, false, &pa), PAGE_FAULT, "존재 비트가 0인 1번 페이지를 읽을 때의 결과(PAGE_FAULT는 1)");
    CHECK_HEX(table[1], 0x00000002, "실패한 뒤의 항목");
    CHECK_EQ(pa, 7, "실패한 뒤의 *pa(처음 7)");
}

TEST("access_page: 페이지 테이블에 없는 페이지는 PROTECTION_FAULT") {
    uint32_t table[] = {0x00005001, 0x0000C003}, pa;
    CHECK_EQ(access_page(table, 2, 0x2000, false, &pa), PROTECTION_FAULT, "2번 페이지(항목은 0번과 1번뿐)를 읽을 때의 결과");
    CHECK_EQ(access_page(table, 2, 0xFFFFFFFFu, false, &pa), PROTECTION_FAULT, "0xFFFFFFFF를 읽을 때의 결과");
}
`,
    hints: [
      "`make_pte`부터 완성합니다. 프레임 번호는 12번 비트부터 저장하므로 왼쪽으로 12자리 옮긴 뒤 `flags`와 OR합니다. `access_page`는 문제 설명의 순서대로 확인합니다. 어떤 비트가 1인지는 `table[page] & PTE_WRITE`처럼 AND한 결과가 0이 아닌지로 판단합니다.",
      "`table[page]`를 읽기 전에 `page >= pages`를 확인해야 합니다. 참조 비트와 변경 비트는 `table[page]`에 직접 저장합니다. 다른 변수에 복사한 값을 바꾸면 페이지 테이블은 그대로입니다. 항목의 프레임 번호는 이미 12번 비트부터 저장되어 있으므로, 물리 주소를 만들 때 다시 옮기지 않습니다.",
      "항목은 `(frame << PAGE_SHIFT) | flags`입니다. 읽을 때는 `table[page] |= PTE_ACCESSED;`를 실행합니다. 쓸 때는 `table[page] |= PTE_ACCESSED | PTE_DIRTY;`를 실행합니다. `a |= b`는 `a = a | b`와 같습니다. 물리 주소는 `*pa = (table[page] & ~OFFSET_MASK) | offset;`으로 저장합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define PAGE_SHIFT   12                 // 4 KiB = 2의 12제곱
#define OFFSET_MASK  0xFFFu
#define PTE_PRESENT  (1u << 0)
#define PTE_WRITE    (1u << 1)
#define PTE_ACCESSED (1u << 5)
#define PTE_DIRTY    (1u << 6)

typedef enum { OK, PAGE_FAULT, PROTECTION_FAULT } result_t;

uint32_t make_pte(uint32_t frame, uint32_t flags) {
    return (frame << PAGE_SHIFT) | flags;
}

result_t access_page(uint32_t *table, uint32_t pages, uint32_t va, bool write, uint32_t *pa) {
    uint32_t page = va >> PAGE_SHIFT;
    uint32_t offset = va & OFFSET_MASK;
    if (page >= pages) {
        return PROTECTION_FAULT;
    }
    if (write && !(table[page] & PTE_WRITE)) {
        return PROTECTION_FAULT;
    }
    if (!(table[page] & PTE_PRESENT)) {
        return PAGE_FAULT;
    }
    table[page] |= write ? PTE_ACCESSED | PTE_DIRTY : PTE_ACCESSED;
    *pa = (table[page] & ~OFFSET_MASK) | offset;
    return OK;
}

int main(void) {
    uint32_t table[] = {
        make_pte(5, PTE_PRESENT),
        make_pte(12, PTE_PRESENT | PTE_WRITE),
        make_pte(0, PTE_WRITE),
    };
    uint32_t pa = 0;
    printf("항목 1: 0x%08X (0000C003)\n", table[1]);
    result_t r = access_page(table, 3, 0x1A2F, true, &pa);
    printf("0x1A2F 쓰기: %d (0), 물리 주소 0x%X (CA2F)\n", r, pa);
    printf("쓴 뒤의 항목 1: 0x%08X (0000C063)\n", table[1]);
    printf("0x2000 읽기: %d (1)\n", access_page(table, 3, 0x2000, false, &pa));
    return 0;
}
`,
  },
]);
