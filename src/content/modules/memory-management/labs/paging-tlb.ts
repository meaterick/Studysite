import { defineExercises, md, py } from "../../../kit";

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
]);
