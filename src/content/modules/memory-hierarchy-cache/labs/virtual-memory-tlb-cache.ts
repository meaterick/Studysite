import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "변환 결과를 저장하는 TLB 만들기",
    prompt: md`
페이지 테이블의 변환 결과를 저장하는 TLB를 완성합니다. 페이지의 크기는 4,096바이트입니다.

\`Tlb(table, entries)\`의 \`table\`은 \`{페이지 번호: 프레임 번호}\` 딕셔너리이고 \`entries\`는 TLB의 항목 수입니다. TLB는 완전 연관이고 LRU로 교체합니다. \`self.stored\`에는 \`(페이지 번호, 프레임 번호)\`를 버릴 순서로 저장하며, 맨 앞의 항목을 가장 먼저 버립니다.

**\`translate(address)\`**: 가상 주소를 물리 주소로 바꾸어 반환합니다.

- TLB에 있으면 \`self.hits\`를 1 늘리고, 그 항목을 \`self.stored\`의 끝으로 옮깁니다.
- TLB에 없고 \`table\`에 있으면 \`self.misses\`를 1 늘리고, 변환 결과를 \`self.stored\`의 끝에 추가합니다. TLB가 가득 차 있으면 먼저 맨 앞의 항목을 버립니다.
- \`table\`에도 없으면 \`self.faults\`를 1 늘리고 \`None\`을 반환합니다. TLB는 바꾸지 않으며 \`self.misses\`도 늘리지 않습니다.

예를 들어 \`table\`이 \`{0: 5, 1: 12, 2: 3}\`이면 0x1A2F는 0xCA2F로 변환됩니다.
`,
    starter: py`
PAGE = 4096

class Tlb:
    def __init__(self, table, entries):
        self.table, self.entries = table, entries
        # (페이지 번호, 프레임 번호)의 리스트. 맨 앞을 먼저 버립니다.
        self.stored = []
        self.hits = self.misses = self.faults = 0

    def translate(self, address):
        # TODO: TLB, 페이지 테이블의 순서로 프레임 번호를 찾습니다.
        return None

tlb = Tlb({0: 5, 1: 12, 2: 3}, 2)
for address in [0x1A2F, 0x1A30, 0x0004, 0x2000, 0x1000, 0x5000]:
    physical = tlb.translate(address)
    if physical is not None:
        physical = hex(physical)
    print(hex(address), "->", physical)
print(tlb.hits, tlb.misses, tlb.faults, tlb.stored)
`,
    tests: py`
TABLE = {0: 5, 1: 12, 2: 3}

@test("translate: 오프셋은 그대로 두고 페이지 번호만 바꾼다")
def _():
    tlb = Tlb(TABLE, 4)
    got = [tlb.translate(a) for a in [0x1A2F, 0x1FFF, 0x2000, 0x0010]]
    assert got == [0xCA2F, 0xCFFF, 0x3000, 0x5010], f"결과: {got}"

@test("translate: 같은 페이지를 다시 사용하면 적중이다")
def _():
    tlb = Tlb(TABLE, 4)
    for a in [0x1000, 0x1004, 0x1FFC, 0x2000]:
        tlb.translate(a)
    assert (tlb.hits, tlb.misses) == (2, 2), f"적중과 실패: {tlb.hits}, {tlb.misses}"

@test("translate: 적중한 결과도 올바른 주소다")
def _():
    tlb = Tlb(TABLE, 4)
    tlb.translate(0x2000)
    assert tlb.translate(0x2ABC) == 0x3ABC, "적중했을 때의 주소가 다릅니다."

@test("translate: 가득 차면 가장 오래전에 사용한 항목을 버린다")
def _():
    tlb = Tlb(TABLE, 2)
    for a in [0x0000, 0x1000, 0x0000, 0x2000]:
        tlb.translate(a)
    assert tlb.stored == [(0, 5), (2, 3)], f"저장된 항목: {tlb.stored}"
    tlb.translate(0x1000)
    assert tlb.stored == [(2, 3), (1, 12)], f"한 번 더 접근한 뒤의 항목: {tlb.stored}"
    assert (tlb.hits, tlb.misses) == (1, 4), f"적중과 실패: {tlb.hits}, {tlb.misses}"

@test("translate: 페이지 테이블에 없으면 페이지 폴트다")
def _():
    tlb = Tlb(TABLE, 2)
    assert tlb.translate(0x5000) is None, "페이지 테이블에 없는 페이지는 변환할 수 없습니다."
    assert (tlb.hits, tlb.misses, tlb.faults) == (0, 0, 1), f"적중, 실패, 폴트: {tlb.hits}, {tlb.misses}, {tlb.faults}"
    assert tlb.stored == [], f"저장된 항목: {tlb.stored}"
`,
    hints: [
      "`page, offset = divmod(address, PAGE)`로 나눕니다. 물리 주소는 `프레임 번호 * PAGE + offset`입니다.",
      "TLB에서 찾을 때는 `for item in self.stored:`에서 `item[0] == page`인 항목을 찾습니다. 찾으면 `self.stored.remove(item)`과 `self.stored.append(item)`을 실행하고 바로 반환합니다.",
      "찾지 못했으면 `if page not in self.table:`로 폴트를 먼저 처리합니다. 그다음 `if len(self.stored) == self.entries: self.stored.pop(0)`으로 항목을 버리고 새 항목을 추가합니다.",
    ],
    solution: py`
PAGE = 4096

class Tlb:
    def __init__(self, table, entries):
        self.table, self.entries = table, entries
        # (페이지 번호, 프레임 번호)의 리스트. 맨 앞을 먼저 버립니다.
        self.stored = []
        self.hits = self.misses = self.faults = 0

    def translate(self, address):
        page, offset = divmod(address, PAGE)
        for item in self.stored:
            if item[0] == page:
                self.hits += 1
                self.stored.remove(item)
                self.stored.append(item)
                return item[1] * PAGE + offset
        if page not in self.table:
            self.faults += 1
            return None
        self.misses += 1
        if len(self.stored) == self.entries:
            self.stored.pop(0)
        self.stored.append((page, self.table[page]))
        return self.table[page] * PAGE + offset

tlb = Tlb({0: 5, 1: 12, 2: 3}, 2)
for address in [0x1A2F, 0x1A30, 0x0004, 0x2000, 0x1000, 0x5000]:
    physical = tlb.translate(address)
    if physical is not None:
        physical = hex(physical)
    print(hex(address), "->", physical)
print(tlb.hits, tlb.misses, tlb.faults, tlb.stored)
`,
  },
  {
    key: "ex2",
    title: "변환하기 전에 집합을 고를 수 있는지 판정하기",
    prompt: md`
캐시의 구성이 페이지의 크기와 맞는지 확인합니다. 용량 \`size\`, 블록의 크기 \`block\`, 페이지의 크기 \`page\`는 모두 바이트 단위이고 2의 거듭제곱입니다.

**1. \`index_field(size, ways, block)\`**: 인덱스가 차지하는 가장 낮은 비트와 가장 높은 비트의 번호를 \`(낮은 비트, 높은 비트)\` 튜플로 반환합니다. 비트 번호는 0부터 시작합니다. 집합은 두 개 이상이라고 가정합니다.

**2. \`ways_required(size, page)\`**: 인덱스와 블록 오프셋이 모두 페이지 오프셋에 들어가는 가장 적은 웨이의 수를 반환합니다. 값은 1 이상입니다.

**3. \`possible_sets(offset, size, ways, block, page)\`**: 페이지 오프셋 \`offset\`만 알 때 데이터가 저장되어 있을 수 있는 집합의 번호를 작은 것부터 리스트로 반환합니다. 인덱스가 페이지 오프셋 안에 들어가면 원소는 하나입니다. 벗어나는 비트가 있으면 그 비트가 0일 때와 1일 때를 모두 넣습니다.

| 호출 | 결과 |
| --- | --- |
| \`index_field(32768, 8, 64)\` | \`(6, 11)\` |
| \`ways_required(65536, 4096)\` | 16 |
| \`possible_sets(0x040, 32768, 8, 64, 4096)\` | \`[1]\` |
| \`possible_sets(0x040, 32768, 4, 64, 4096)\` | \`[1, 65]\` |
`,
    starter: py`
def index_field(size, ways, block):
    # TODO: 블록 오프셋의 길이와 집합의 수로 구합니다.
    return 0, 0

def ways_required(size, page):
    # TODO: 웨이 하나의 용량이 페이지 이하가 되는 가장 작은 값입니다.
    return 1

def possible_sets(offset, size, ways, block, page):
    # TODO: 페이지 오프셋이 같은 주소의 집합 번호를 모두 구합니다.
    return []

print(index_field(32768, 8, 64), ways_required(65536, 4096))
print(possible_sets(0x040, 32768, 8, 64, 4096),
      possible_sets(0x040, 32768, 4, 64, 4096))
`,
    tests: py`
@test("index_field: 인덱스의 비트 번호")
def _():
    got = [index_field(32768, 8, 64), index_field(32768, 4, 64), index_field(1024, 1, 16)]
    assert got == [(6, 11), (6, 12), (4, 9)], f"결과: {got}"

@test("ways_required: 용량을 페이지의 크기로 나눈다")
def _():
    got = [ways_required(32768, 4096), ways_required(65536, 4096), ways_required(131072, 16384)]
    assert got == [8, 16, 8], f"결과: {got}"

@test("ways_required: 용량이 페이지보다 작아도 웨이는 하나 이상이다")
def _():
    assert ways_required(2048, 4096) == 1, f"결과: {ways_required(2048, 4096)}"

@test("possible_sets: 조건을 만족하면 집합이 하나로 정해진다")
def _():
    got = [possible_sets(o, 32768, 8, 64, 4096) for o in [0x000, 0x040, 0xFFF]]
    assert got == [[0], [1], [63]], f"결과: {got}"

@test("possible_sets: 부족한 비트마다 후보가 두 배가 된다")
def _():
    got = possible_sets(0x040, 32768, 4, 64, 4096)
    assert got == [1, 65], f"1비트가 부족할 때: {got}"
    got = possible_sets(0x080, 131072, 8, 64, 4096)
    assert got == [2, 66, 130, 194], f"2비트가 부족할 때: {got}"
`,
    hints: [
      "블록 오프셋은 `block.bit_length() - 1`비트이므로 인덱스의 가장 낮은 비트 번호와 같습니다. 집합의 수는 `size // ways // block`입니다.",
      "가장 높은 비트 번호는 낮은 비트 번호에 인덱스의 비트 수를 더하고 1을 뺀 값입니다. 웨이의 수는 `max(1, size // page)`입니다.",
      "페이지 번호가 달라지면 주소는 `offset + page * k`입니다. 웨이 하나의 용량 `way = size // ways` 안에서 `range(offset, way, page)`의 주소마다 `address // block`을 구합니다. `way`가 `page`보다 작으면 `offset % way`부터 시작해야 합니다.",
    ],
    solution: py`
def index_field(size, ways, block):
    low = block.bit_length() - 1
    sets = size // ways // block
    return low, low + sets.bit_length() - 2

def ways_required(size, page):
    return max(1, size // page)

def possible_sets(offset, size, ways, block, page):
    way = size // ways
    return [address // block
            for address in range(offset % way, way, page)]

print(index_field(32768, 8, 64), ways_required(65536, 4096))
print(possible_sets(0x040, 32768, 8, 64, 4096),
      possible_sets(0x040, 32768, 4, 64, 4096))
`,
  },
]);
