import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "집합 연관 캐시 완성하기",
    prompt: md`
교체 정책을 선택할 수 있는 집합 연관 캐시를 완성합니다. 데이터는 저장하지 않고 적중과 실패만 판정합니다.

\`SetCache(size, block, ways, policy)\`의 \`size\`는 캐시의 용량(바이트), \`block\`은 블록의 크기(바이트), \`ways\`는 웨이의 수, \`policy\`는 \`"LRU"\` 또는 \`"FIFO"\`입니다.

**1. \`__init__\`**: 집합의 수 \`self.sets\`를 구하고, 집합마다 빈 리스트를 하나씩 담은 \`self.lines\`를 만듭니다. 리스트에는 태그를 버릴 순서로 저장하며, 맨 앞의 태그를 가장 먼저 버립니다.

**2. \`access(address)\`**: 적중이면 \`True\`, 실패이면 \`False\`를 반환하고 \`self.hits\` 또는 \`self.misses\`를 1 늘립니다.

- 적중했을 때 LRU이면 그 태그를 리스트의 끝으로 옮기고, FIFO이면 순서를 바꾸지 않습니다.
- 실패했을 때 집합이 가득 차 있으면 맨 앞의 태그를 버린 뒤 새 태그를 끝에 추가합니다.

예를 들어 \`SetCache(128, 16, 2, "LRU")\`에는 집합이 4개 있습니다. 주소 0x00, 0x80, 0x00, 0x100, 0x00에 차례로 접근하면 \`[False, False, True, False, True]\`입니다.
`,
    starter: py`
class SetCache:
    def __init__(self, size, block, ways, policy):
        self.block, self.ways, self.policy = block, ways, policy
        self.sets = 1      # TODO: 집합의 수를 계산합니다.
        # TODO: 집합마다 빈 리스트를 하나씩 만듭니다.
        self.lines = [[]]
        self.hits = self.misses = 0

    def access(self, address):
        # TODO: 집합을 고르고 태그를 비교합니다.
        # 그 뒤에 버릴 순서를 갱신합니다.
        return False

for policy in ["LRU", "FIFO"]:
    cache = SetCache(128, 16, 2, policy)
    results = [cache.access(a)
               for a in [0x00, 0x80, 0x00, 0x100, 0x00]]
    print(policy, results, cache.lines[0])
`,
    tests: py`
@test("SetCache: 집합의 수")
def _():
    got = [SetCache(32768, 64, w, "LRU").sets for w in [1, 4, 8, 512]]
    assert got == [512, 128, 64, 1], f"결과: {got}"
    assert len(SetCache(128, 16, 2, "LRU").lines) == 4, "집합마다 리스트가 하나씩 있어야 합니다."

@test("access: LRU는 최근에 사용한 태그를 남긴다")
def _():
    cache = SetCache(128, 16, 2, "LRU")
    got = [cache.access(a) for a in [0x00, 0x80, 0x00, 0x100, 0x00]]
    assert got == [False, False, True, False, True], f"결과: {got}"

@test("access: FIFO는 먼저 저장한 태그를 버린다")
def _():
    cache = SetCache(128, 16, 2, "FIFO")
    got = [cache.access(a) for a in [0x00, 0x80, 0x00, 0x100, 0x00]]
    assert got == [False, False, True, False, False], f"결과: {got}"

@test("access: 집합마다 따로 저장한다")
def _():
    cache = SetCache(128, 16, 2, "LRU")
    for a in [0x00, 0x10, 0x20, 0x30, 0x80, 0x90]:
        cache.access(a)
    got = [cache.access(a) for a in [0x00, 0x14, 0x28, 0x3C, 0x84, 0x98]]
    assert got == [True] * 6, f"모두 저장되어 있어야 합니다. 결과: {got}"
    assert (cache.hits, cache.misses) == (6, 6), f"적중과 실패: {cache.hits}, {cache.misses}"

@test("access: 1웨이는 직접 사상 캐시와 같다")
def _():
    cache = SetCache(128, 16, 1, "LRU")
    for i in range(6):
        cache.access(0x1000 + 4 * i)
        cache.access(0x1080 + 4 * i)
    assert (cache.hits, cache.misses) == (0, 12), f"적중과 실패: {cache.hits}, {cache.misses}"

@test("access: 완전 연관 캐시에서 블록 9개를 반복하면 모두 실패한다")
def _():
    cache = SetCache(128, 16, 8, "LRU")
    for block in list(range(9)) * 3:
        cache.access(16 * block)
    assert cache.misses == 27, f"실패: {cache.misses}"
`,
    hints: [
      "집합의 수는 `size // block // ways`입니다. `[[]] * n`은 같은 리스트를 `n`번 담으므로 `[[] for _ in range(n)]`을 사용합니다.",
      "블록 번호를 집합의 수로 나눈 나머지가 집합의 번호이고 몫이 태그입니다. `tag in lines`로 적중을 판정합니다.",
      "적중이면 `if self.policy == \"LRU\":`에서 `lines.remove(tag)`와 `lines.append(tag)`를 차례로 실행합니다. 실패이면 `if len(lines) == self.ways: lines.pop(0)` 다음에 `lines.append(tag)`를 실행합니다.",
    ],
    solution: py`
class SetCache:
    def __init__(self, size, block, ways, policy):
        self.block, self.ways, self.policy = block, ways, policy
        self.sets = size // block // ways
        self.lines = [[] for _ in range(self.sets)]
        self.hits = self.misses = 0

    def access(self, address):
        number = address // self.block
        lines, tag = self.lines[number % self.sets], number // self.sets
        if tag in lines:
            self.hits += 1
            if self.policy == "LRU":
                lines.remove(tag)
                lines.append(tag)
            return True
        self.misses += 1
        if len(lines) == self.ways:
            lines.pop(0)
        lines.append(tag)
        return False

for policy in ["LRU", "FIFO"]:
    cache = SetCache(128, 16, 2, policy)
    results = [cache.access(a)
               for a in [0x00, 0x80, 0x00, 0x100, 0x00]]
    print(policy, results, cache.lines[0])
`,
  },
  {
    key: "ex2",
    title: "실패의 원인 나누기",
    prompt: md`
실패를 강제·용량·충돌로 나누고, 웨이를 늘렸을 때 줄어드는 실패를 확인합니다. 접근 기록 \`blocks\`는 블록 번호의 리스트이고, 모든 캐시는 LRU를 사용합니다.

**1. \`hits(blocks, sets, ways)\`**: 접근마다 적중이면 \`True\`, 실패이면 \`False\`를 담은 리스트를 반환합니다.

**2. \`miss_causes(blocks, sets, ways)\`**: 실패마다 원인을 정해 \`{"강제": 8, "용량": 0, "충돌": 8}\` 형태의 딕셔너리로 횟수를 반환합니다.

- 블록에 처음 접근했으면 강제 실패입니다.
- 처음이 아니고, 블록 \`sets * ways\`개를 저장하는 완전 연관 캐시에서도 실패하면 용량 실패입니다.
- 나머지는 충돌 실패입니다.

**3. \`ways_needed(blocks, size)\`**: 블록 \`size\`개를 저장하는 캐시에서 충돌 실패가 0이 되는 가장 작은 웨이의 수를 반환합니다. 웨이는 1, 2, 4, … 순서로 늘리고, 집합의 수는 \`size // 웨이\`입니다.

예를 들어 \`miss_causes([0, 8, 0, 8], 8, 1)\`은 \`{"강제": 2, "용량": 0, "충돌": 2}\`이고 \`ways_needed([0, 8, 0, 8], 8)\`은 2입니다.
`,
    starter: py`
def hits(blocks, sets, ways):
    # TODO: 집합마다 LRU 순서로 블록 번호를 저장하며 판정합니다.
    return [False for block in blocks]

def miss_causes(blocks, sets, ways):
    # TODO: 완전 연관 캐시의 결과와 비교해 원인을 정합니다.
    return {"강제": 0, "용량": 0, "충돌": 0}

def ways_needed(blocks, size):
    # TODO: 충돌 실패가 0이 될 때까지 웨이를 두 배로 늘립니다.
    return 1

pair = [0, 8, 1, 9, 2, 10, 3, 11] * 2
print(miss_causes(pair, 8, 1), miss_causes(pair, 4, 2))
print(miss_causes(list(range(9)) * 3, 8, 1))
print(ways_needed(pair, 8), ways_needed([0, 8, 16, 24] * 3, 8))
`,
    tests: py`
PAIR = [0, 8, 1, 9, 2, 10, 3, 11] * 2

@test("hits: 집합마다 LRU로 관리한다")
def _():
    got = hits([0, 8, 0, 16, 0, 24], 4, 2)
    assert got == [False, False, True, False, True, False], f"결과: {got}"
    got = hits([0, 1, 2, 3, 0, 1], 4, 1)
    assert got == [False] * 4 + [True] * 2, f"결과: {got}"

@test("miss_causes: 두 배열의 충돌 실패")
def _():
    got = miss_causes(PAIR, 8, 1)
    assert got == {"강제": 8, "용량": 0, "충돌": 8}, f"1웨이의 결과: {got}"
    got = miss_causes(PAIR, 4, 2)
    assert got == {"강제": 8, "용량": 0, "충돌": 0}, f"2웨이의 결과: {got}"

@test("miss_causes: 용량보다 많은 블록을 반복한다")
def _():
    got = miss_causes(list(range(9)) * 3, 8, 1)
    assert got == {"강제": 9, "용량": 4, "충돌": 0}, f"1웨이의 결과: {got}"
    got = miss_causes(list(range(9)) * 3, 1, 8)
    assert got == {"강제": 9, "용량": 18, "충돌": 0}, f"8웨이의 결과: {got}"

@test("miss_causes: 한 기록에 세 원인이 모두 있을 수 있다")
def _():
    got = miss_causes([0, 4, 0, 1, 2, 3, 5, 6, 0], 4, 1)
    assert got == {"강제": 7, "용량": 0, "충돌": 1}, f"결과: {got}"
    got = miss_causes([0, 4, 0, 1, 2, 3, 5, 6, 4, 0, 4], 4, 1)
    assert got == {"강제": 7, "용량": 2, "충돌": 2}, f"결과: {got}"

@test("ways_needed: 충돌 실패가 사라지는 웨이의 수")
def _():
    got = [ways_needed(PAIR, 8), ways_needed([0, 8, 16, 24] * 3, 8), ways_needed([1, 2, 3], 8)]
    assert got == [2, 4, 1], f"결과: {got}"
`,
    hints: [
      "`hits`는 본문의 `count_misses`와 같은 방법으로 작성하되 횟수 대신 `True`와 `False`를 리스트에 추가합니다.",
      "완전 연관 캐시는 집합이 하나이고 웨이가 `sets * ways`개인 캐시이므로 `hits(blocks, 1, sets * ways)`로 결과를 구할 수 있습니다. 접근한 적이 있는 블록은 집합 `seen`에 저장합니다.",
      "`for block, hit, full in zip(blocks, hits(blocks, sets, ways), hits(blocks, 1, sets * ways)):`에서 `hit`이면 넘어가고, `block not in seen`이면 강제, `not full`이면 용량, 나머지는 충돌로 셉니다. 적중했을 때도 `seen`에는 이미 들어 있습니다.",
    ],
    solution: py`
def hits(blocks, sets, ways):
    cache = [[] for _ in range(sets)]
    results = []
    for block in blocks:
        lines = cache[block % sets]
        results.append(block in lines)
        if block in lines:
            lines.remove(block)
        elif len(lines) == ways:
            lines.pop(0)
        lines.append(block)
    return results

def miss_causes(blocks, sets, ways):
    causes, seen = {"강제": 0, "용량": 0, "충돌": 0}, set()
    for block, hit, full in zip(blocks, hits(blocks, sets, ways),
                                hits(blocks, 1, sets * ways)):
        if hit:
            continue
        if block not in seen:
            causes["강제"] += 1
        elif not full:
            causes["용량"] += 1
        else:
            causes["충돌"] += 1
        seen.add(block)
    return causes

def ways_needed(blocks, size):
    ways = 1
    while miss_causes(blocks, size // ways, ways)["충돌"]:
        ways *= 2
    return ways

pair = [0, 8, 1, 9, 2, 10, 3, 11] * 2
print(miss_causes(pair, 8, 1), miss_causes(pair, 4, 2))
print(miss_causes(list(range(9)) * 3, 8, 1))
print(ways_needed(pair, 8), ways_needed([0, 8, 16, 24] * 3, 8))
`,
  },
]);
