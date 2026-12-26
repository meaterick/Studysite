import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "주소의 비트 나누기와 캐시의 크기",
    prompt: md`
직접 사상 캐시에서 주소를 나누고 합치는 함수와, 캐시에 필요한 비트 수를 구하는 함수를 작성합니다. \`block\`은 블록의 크기(바이트), \`lines\`는 저장할 수 있는 블록의 수이며 둘 다 2의 거듭제곱입니다.

**1. \`split(address, block, lines)\`**: \`(태그, 인덱스, 오프셋)\` 튜플을 반환합니다.

**2. \`first_address(tag, index, block, lines)\`**: 태그가 \`tag\`이고 인덱스가 \`index\`인 블록의 첫 주소를 반환합니다. 캐시에 저장된 태그로 원래의 주소를 구하는 계산입니다.

**3. \`total_bits(block, lines, address_bits)\`**: 데이터, 태그, 유효 비트를 모두 더한 비트 수를 반환합니다. 주소는 \`address_bits\`비트입니다.

| 호출 | 결과 |
| --- | --- |
| \`split(0x1234, 16, 8)\` | \`(36, 3, 4)\` |
| \`first_address(36, 3, 16, 8)\` | 4656 (0x1230) |
| \`total_bits(16, 8, 32)\` | 1232 |
`,
    starter: py`
def split(address, block, lines):
    # TODO: 블록 번호를 구한 뒤 인덱스와 태그로 나눕니다.
    return 0, 0, 0

def first_address(tag, index, block, lines):
    # TODO: 태그와 인덱스로 블록 번호를 구하고 주소로 바꿉니다.
    return 0

def total_bits(block, lines, address_bits):
    # TODO: 한 줄의 비트 수를 구해 블록 수를 곱합니다.
    return 0

print(split(0x1234, 16, 8), hex(first_address(36, 3, 16, 8)))
print(total_bits(16, 8, 32), total_bits(64, 512, 32))
`,
    tests: py`
@test("split: 태그, 인덱스, 오프셋")
def _():
    assert split(0x1234, 16, 8) == (36, 3, 4), f"결과: {split(0x1234, 16, 8)}"
    assert split(0x2468, 32, 16) == (18, 3, 8), f"결과: {split(0x2468, 32, 16)}"
    assert split(63, 64, 256) == (0, 0, 63), f"결과: {split(63, 64, 256)}"

@test("first_address: 블록의 첫 주소")
def _():
    assert first_address(36, 3, 16, 8) == 0x1230, f"결과: {first_address(36, 3, 16, 8)}"

@test("first_address: split의 결과와 맞는다")
def _():
    for address in [0, 0x1008, 0x7FFF, 0x12345]:
        tag, index, offset = split(address, 64, 32)
        got = first_address(tag, index, 64, 32) + offset
        assert got == address, f"주소 {address}를 나누었다가 합친 결과: {got}"

@test("total_bits: 태그와 유효 비트를 포함한다")
def _():
    got = [total_bits(16, 8, 32), total_bits(64, 512, 32), total_bits(4, 1024, 32)]
    assert got == [1232, 271360, 54272], f"결과: {got}"

@test("total_bits: 주소의 비트 수가 다르면 태그의 길이도 다르다")
def _():
    assert total_bits(64, 512, 48) == 279552, f"결과: {total_bits(64, 512, 48)}"
`,
    hints: [
      "블록 번호는 `address // block`입니다. 블록 번호를 `lines`로 나눈 나머지가 인덱스이고 몫이 태그입니다.",
      "거꾸로 블록 번호는 `tag * lines + index`이고, 첫 주소는 블록 번호에 `block`을 곱한 값입니다.",
      "2의 거듭제곱 `n`에서 $\\log_2 n$은 `n.bit_length() - 1`입니다. 태그의 비트 수는 `address_bits`에서 오프셋과 인덱스의 비트 수를 뺀 값이고, 한 줄은 `8 * block + 태그 + 1`비트입니다.",
    ],
    solution: py`
def split(address, block, lines):
    number = address // block
    return number // lines, number % lines, address % block

def first_address(tag, index, block, lines):
    return (tag * lines + index) * block

def total_bits(block, lines, address_bits):
    offset_bits = block.bit_length() - 1
    index_bits = lines.bit_length() - 1
    tag_bits = address_bits - index_bits - offset_bits
    return lines * (8 * block + tag_bits + 1)

print(split(0x1234, 16, 8), hex(first_address(36, 3, 16, 8)))
print(total_bits(16, 8, 32), total_bits(64, 512, 32))
`,
  },
  {
    key: "ex2",
    title: "데이터를 저장하는 직접 사상 캐시",
    prompt: md`
태그와 함께 데이터도 저장하는 읽기 전용 캐시를 완성합니다. \`Memory\`는 주기억장치이며, \`read_block(number)\`를 호출하면 블록 하나를 워드의 리스트로 반환하고 읽은 횟수 \`reads\`를 1 늘립니다.

\`DirectCache(memory, lines)\`의 블록은 \`memory.block\`바이트이고 블록 \`lines\`개를 저장합니다. 다음 두 메서드를 작성하십시오.

**1. \`read(address)\`**: 주소에 있는 4바이트 워드의 값을 반환합니다.

- 유효 비트가 1이고 태그가 같으면 캐시에 저장된 데이터에서 읽고 \`self.hits\`를 1 늘립니다.
- 아니면 \`self.memory.read_block(블록 번호)\`로 블록을 가져와 데이터와 태그, 유효 비트를 저장하고 \`self.misses\`를 1 늘립니다.

**2. \`stored_blocks()\`**: 지금 저장된 블록의 번호를 인덱스 순서로 담은 리스트를 반환합니다. 유효 비트가 0인 위치는 넣지 않습니다. 캐시에는 태그만 있으므로 인덱스와 함께 계산해야 합니다.

시작 코드의 메모리에는 $n$번 워드에 $10n$이 저장되어 있습니다.
`,
    starter: py`
class Memory:
    def __init__(self, words, block):
        self.words, self.block, self.reads = words, block, 0

    def read_block(self, number):
        self.reads += 1
        size = self.block // 4
        return self.words[number * size:(number + 1) * size]

class DirectCache:
    def __init__(self, memory, lines):
        self.memory, self.lines = memory, lines
        self.valid = [0] * lines
        self.tags = [0] * lines
        self.data = [None] * lines
        self.hits = self.misses = 0

    def read(self, address):
        # TODO: 적중이면 캐시에서 읽습니다.
        # 실패이면 블록을 가져와 저장한 뒤 읽습니다.
        return 0

    def stored_blocks(self):
        # TODO: 태그와 인덱스로 블록 번호를 계산합니다.
        return []

memory = Memory([10 * n for n in range(256)], 16)
cache = DirectCache(memory, 8)
print([cache.read(a) for a in [0, 4, 128, 12, 20]])
print(cache.hits, cache.misses, memory.reads,
      cache.stored_blocks())
`,
    tests: py`
def fresh(block=16, lines=8):
    memory = Memory([10 * n for n in range(256)], block)
    return memory, DirectCache(memory, lines)

@test("read: 주소에 있는 워드를 반환한다")
def _():
    memory, cache = fresh()
    got = [cache.read(a) for a in [0, 4, 128, 12, 20]]
    assert got == [0, 10, 320, 30, 50], f"읽은 값: {got}"

@test("read: 적중하면 메모리를 읽지 않는다")
def _():
    memory, cache = fresh()
    for a in [64, 68, 72, 76, 64]:
        cache.read(a)
    assert (cache.hits, cache.misses) == (4, 1), f"적중과 실패: {cache.hits}, {cache.misses}"
    assert memory.reads == 1, f"메모리에서 블록을 읽은 횟수: {memory.reads}"

@test("read: 인덱스가 같은 블록은 서로 교체된다")
def _():
    memory, cache = fresh()
    for a in [0, 128, 0, 128]:
        cache.read(a)
    assert (cache.hits, cache.misses) == (0, 4), f"적중과 실패: {cache.hits}, {cache.misses}"
    assert cache.read(132) == 330, f"교체한 뒤에 읽은 값: {cache.read(132)}"

@test("read: 태그가 0인 첫 접근도 실패다")
def _():
    memory, cache = fresh()
    cache.read(0)
    assert cache.misses == 1, "유효 비트가 0이면 태그가 같아도 실패입니다."

@test("stored_blocks: 저장된 블록의 번호")
def _():
    memory, cache = fresh()
    assert cache.stored_blocks() == [], f"처음의 결과: {cache.stored_blocks()}"
    for a in [0, 16, 128 + 32, 256 + 16]:
        cache.read(a)
    assert cache.stored_blocks() == [0, 17, 10], f"결과: {cache.stored_blocks()}"

@test("DirectCache: 블록의 크기가 달라도 동작한다")
def _():
    memory, cache = fresh(block=32, lines=4)
    got = [cache.read(a) for a in range(0, 256, 4)]
    assert got == [10 * n for n in range(64)], "읽은 값이 메모리의 내용과 다릅니다."
    assert (cache.hits, cache.misses) == (56, 8), f"적중과 실패: {cache.hits}, {cache.misses}"
`,
    hints: [
      "블록 번호, 인덱스, 태그를 먼저 구합니다. 블록 안에서 워드의 위치는 `address % block // 4`입니다.",
      "적중일 때와 실패일 때 모두 마지막에는 `self.data[index]`에서 읽습니다. 실패일 때만 그 앞에서 블록을 저장합니다.",
      "`stored_blocks`는 `[self.tags[i] * self.lines + i for i in range(self.lines) if self.valid[i]]`입니다. `read`의 실패 처리에서는 `self.data[index] = self.memory.read_block(number)`와 함께 태그와 유효 비트도 저장합니다.",
    ],
    solution: py`
class Memory:
    def __init__(self, words, block):
        self.words, self.block, self.reads = words, block, 0

    def read_block(self, number):
        self.reads += 1
        size = self.block // 4
        return self.words[number * size:(number + 1) * size]

class DirectCache:
    def __init__(self, memory, lines):
        self.memory, self.lines = memory, lines
        self.valid = [0] * lines
        self.tags = [0] * lines
        self.data = [None] * lines
        self.hits = self.misses = 0

    def read(self, address):
        block = self.memory.block
        number = address // block
        index, tag = number % self.lines, number // self.lines
        if self.valid[index] and self.tags[index] == tag:
            self.hits += 1
        else:
            self.misses += 1
            self.data[index] = self.memory.read_block(number)
            self.tags[index], self.valid[index] = tag, 1
        return self.data[index][address % block // 4]

    def stored_blocks(self):
        return [self.tags[i] * self.lines + i
                for i in range(self.lines) if self.valid[i]]

memory = Memory([10 * n for n in range(256)], 16)
cache = DirectCache(memory, 8)
print([cache.read(a) for a in [0, 4, 128, 12, 20]])
print(cache.hits, cache.misses, memory.reads,
      cache.stored_blocks())
`,
  },
]);
