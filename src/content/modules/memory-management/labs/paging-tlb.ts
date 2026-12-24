import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "MMU 흉내 내기: 주소 변환과 권한 확인",
    prompt: md`
페이지 테이블로 주소를 변환하는 함수를 완성합니다. 페이지 테이블은 \`{페이지 번호: {"frame": 프레임, "present": 참/거짓, "write": 참/거짓}}\`입니다.

1. \`split(va, page_size)\`: \`(페이지 번호, 오프셋)\`을 돌려줍니다.
2. \`access(va, table, page_size, write=False)\`: 물리 주소를 돌려줍니다.
   - 페이지가 표에 없거나, 쓰기인데 \`write\`가 거짓이면 \`PermissionError\`를 일으킵니다. 표에 없는 페이지를 먼저 확인합니다.
   - \`present\`가 거짓이면 \`PageFault\`를 일으킵니다. 권한을 먼저 확인합니다.
`,
    starter: py`
class PageFault(Exception):
    pass

def split(va, page_size):
    # TODO: 몫과 나머지로 나눕니다.
    return 0, va

def access(va, table, page_size, write=False):
    page, offset = split(va, page_size)
    # TODO: 표에 있는지, 쓸 수 있는지, 메모리에 있는지 차례로 확인합니다.

    # TODO: 프레임 번호와 오프셋으로 물리 주소를 만듭니다.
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
        raise AssertionError(f"{kind.__name__}가 일어나야 하는데 {type(error).__name__}가 일어났습니다")
    return False

@test("split: 페이지 크기가 달라도 나눈다")
def _():
    assert split(0x1A2F, 4096) == (1, 0xA2F)
    assert split(1500, 1024) == (1, 476)
    assert split(8191, 4096) == (1, 4095)

@test("access: 프레임 번호와 오프셋을 붙인다")
def _():
    assert access(0x1A2F, TABLE, 4096) == 0xCA2F, f"결과: {hex(access(0x1A2F, TABLE, 4096))}"
    assert access(0x0010, TABLE, 4096) == 0x5010
    assert access(0x1000, TABLE, 4096, write=True) == 0xC000

@test("access: 표에 없거나 쓸 수 없으면 PermissionError")
def _():
    assert raises(PermissionError, 0x9000, TABLE, 4096), "페이지 9는 이 프로세스의 것이 아닙니다"
    assert raises(PermissionError, 0x0010, TABLE, 4096, write=True), "페이지 0은 읽기 전용입니다"

@test("access: 메모리에 없으면 PageFault")
def _():
    assert raises(PageFault, 0x2000, TABLE, 4096)
    assert raises(PermissionError, 0x3000, TABLE, 4096, write=True), "권한이 없는 접근은 폴트로 처리하지 않습니다"
`,
    hints: [
      "`divmod(va, page_size)`는 몫과 나머지를 튜플로 돌려줍니다.",
      "`entry = table.get(page)`로 줄을 얻고 `if entry is None or (write and not entry[\"write\"]): raise PermissionError(...)`로 확인합니다.",
      "그다음 `if not entry[\"present\"]: raise PageFault(page)`를 확인하고, 마지막에 `entry[\"frame\"] * page_size + offset`을 돌려줍니다.",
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
        raise PermissionError(f"페이지 {page}에 허락되지 않은 접근입니다")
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
    title: "TLB 적중률 재기",
    prompt: md`
칸 수가 정해진 TLB를 흉내 내어 읽는 순서에 따른 적중률을 비교합니다.

1. \`hit_rate(addresses, page_size, entries)\`: 주소를 차례로 접근할 때의 적중률(0~1)을 돌려줍니다. TLB는 처음에 비어 있습니다. 칸이 모자라면 **가장 오래전에 쓴** 페이지를 지웁니다.
2. \`access_time(h, tlb_ns, mem_ns)\`: 유효 접근 시간을 돌려줍니다. 실패하면 페이지 테이블을 읽느라 메모리에 한 번 더 접근합니다.
`,
    starter: py`
from collections import OrderedDict

def hit_rate(addresses, page_size, entries):
    tlb, hits = OrderedDict(), 0          # 뒤에 있을수록 최근에 쓴 페이지
    for va in addresses:
        page = va // page_size
        # TODO: 있으면 적중으로 세고 맨 뒤로 옮깁니다. 없으면 필요할 때 맨 앞을 지우고 넣습니다.
        pass
    return hits / len(addresses)

def access_time(h, tlb_ns, mem_ns):
    # TODO: 적중할 때와 실패할 때의 시간을 적중률로 평균합니다.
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
    assert hit_rate(order(64, False), 256, 128) > 0.9, "칸이 충분하면 열 방향도 적중합니다"

@test("hit_rate: 가장 오래전에 쓴 페이지를 지운다")
def _():
    assert approx(hit_rate([0, 10, 0, 20, 0], 10, 2), 2 / 5), "0번 페이지는 방금 썼으므로 남아 있어야 합니다"

@test("access_time: 실패하면 메모리에 두 번 접근한다")
def _():
    assert approx(access_time(1, 1, 100), 101)
    assert approx(access_time(0, 1, 100), 201)
    assert approx(access_time(0.9, 2, 50), 57)
`,
    hints: [
      "`if page in tlb:`이면 `hits += 1`과 `tlb.move_to_end(page)`를 실행합니다.",
      "없으면 `if len(tlb) == entries: tlb.popitem(last=False)`로 맨 앞을 지운 뒤 `tlb[page] = True`로 넣습니다.",
      "`access_time`은 `h * (tlb_ns + mem_ns) + (1 - h) * (tlb_ns + 2 * mem_ns)`입니다.",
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
실제 페이지 테이블의 한 줄은 32비트나 64비트 정수 하나이고, 프레임 번호와 권한이 비트로 들어 있습니다. x86과 같은 배치의 32비트 항목을 다룹니다. C가 처음이면 [[lesson:c-language-basics]]부터 보십시오.

| 비트 | 이름 | 뜻 |
| --- | --- | --- |
| 31~12 | 프레임 번호 | 물리 주소의 위쪽 20비트 |
| 6 | \`PTE_DIRTY\` | 이 페이지에 쓴 적이 있다 |
| 5 | \`PTE_ACCESSED\` | 이 페이지를 읽거나 쓴 적이 있다 |
| 1 | \`PTE_WRITE\` | 쓰기를 허용한다 |
| 0 | \`PTE_PRESENT\` | 메모리에 있다 |

1. \`make_pte(frame, flags)\`: 프레임 번호와 비트들을 합친 항목을 만듭니다.
2. \`access_page(table, pages, va, write, pa)\`: 가상 주소를 변환해 \`*pa\`에 물리 주소를 쓰고 \`OK\`를 돌려줍니다.
   - 페이지 번호가 \`pages\` 이상이거나, 쓰기인데 \`PTE_WRITE\`가 0이면 \`PROTECTION_FAULT\`입니다.
   - 권한은 맞지만 \`PTE_PRESENT\`가 0이면 \`PAGE_FAULT\`입니다.
   - 성공하면 항목의 \`PTE_ACCESSED\`를, 쓰기이면 \`PTE_DIRTY\`도 1로 만듭니다. 실패하면 항목과 \`*pa\`를 바꾸지 않습니다.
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
    // TODO: 프레임 번호를 제자리로 옮기고 비트들과 합칩니다.
    return 0;
}

result_t access_page(uint32_t *table, uint32_t pages, uint32_t va, bool write, uint32_t *pa) {
    uint32_t page = va >> PAGE_SHIFT;
    uint32_t offset = va & OFFSET_MASK;
    // TODO: 범위, 권한, 존재를 차례로 확인합니다.

    // TODO: 참조 비트와 변경 비트를 적고 물리 주소를 만듭니다.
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

TEST("access_page: 읽으면 참조 비트만, 쓰면 변경 비트까지 켠다") {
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

TEST("access_page: 표의 범위를 벗어난 주소는 PROTECTION_FAULT") {
    uint32_t table[] = {0x00005001, 0x0000C003}, pa;
    CHECK_EQ(access_page(table, 2, 0x2000, false, &pa), PROTECTION_FAULT, "2번 페이지(줄은 0, 1번뿐)를 읽을 때의 결과");
    CHECK_EQ(access_page(table, 2, 0xFFFFFFFFu, false, &pa), PROTECTION_FAULT, "0xFFFFFFFF를 읽을 때의 결과");
}
`,
    hints: [
      "프레임 번호는 12번 비트부터 들어가므로 왼쪽으로 12칸 밉니다. 항목에서 프레임 부분만 남기려면 `~OFFSET_MASK`와 AND합니다. 물리 주소는 여기에 오프셋을 OR한 값이라 다시 밀 필요가 없습니다.",
      "`table[page]`를 읽기 전에 `page >= pages`를 확인해야 합니다. 비트를 적을 때는 지역 변수에 복사한 값이 아니라 `table[page]`를 바꾸어야 표에 남습니다.",
      "확인이 끝나면 `table[page] |= write ? PTE_ACCESSED | PTE_DIRTY : PTE_ACCESSED;`와 `*pa = (table[page] & ~OFFSET_MASK) | offset;`을 실행합니다.",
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
