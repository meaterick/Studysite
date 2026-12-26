import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "읽기 포트가 두 개인 레지스터 파일",
    prompt: md`
프로세서가 사용하는 레지스터 파일을 만듭니다. 두 레지스터를 동시에 읽고, 상승 에지에서 레지스터 하나에 값을 씁니다. 많은 프로세서처럼 0번 레지스터는 언제나 0입니다.

**\`RegisterFile\` 클래스**

- \`__init__(self, count)\`: 레지스터 \`count\`개를 저장하는 리스트 \`self.words\`를 만들고 모두 0으로 초기화합니다.
- \`read(self, a1, a2)\`: 두 주소의 값을 \`(값1, 값2)\`로 반환합니다. 상태를 바꾸지 않습니다.
- \`tick(self, address, data, we)\`: 상승 에지 한 번을 처리합니다.
  - 시작 코드의 \`decoder(address, count)\`로 선택 신호의 리스트를 구합니다.
  - 줄마다 (선택 신호) AND \`we\`가 1이면 \`data\`를 저장합니다.
  - 0번 레지스터에는 쓰지 않습니다. 오류를 발생시키지 않고 무시합니다.

| 차례로 실행한 코드 | 결과 |
| --- | --- |
| \`tick(1, 7, 1)\`, \`tick(2, 5, 1)\`, \`read(1, 2)\` | \`(7, 5)\` |
| \`tick(1, 9, 0)\`, \`read(1, 1)\` | \`(7, 7)\` |
| \`tick(0, 3, 1)\`, \`read(0, 2)\` | \`(0, 5)\` |
`,
    starter: py`
def decoder(address, count):
    return [int(i == address) for i in range(count)]

class RegisterFile:
    def __init__(self, count):
        self.words = [0] * count

    def read(self, a1, a2):
        # TODO: 두 주소의 값을 반환합니다.
        return (0, 0)

    def tick(self, address, data, we):
        select = decoder(address, len(self.words))
        for i in range(len(self.words)):
            # TODO: 저장 활성화 신호가 1인 줄에만 저장합니다.
            self.words[i] = data

regs = RegisterFile(4)
regs.tick(1, 7, 1)
regs.tick(2, 5, 1)
print(regs.read(1, 2), regs.words)
`,
    tests: py`
@test("RegisterFile: 선택한 레지스터에만 저장한다")
def _():
    r = RegisterFile(4)
    r.tick(1, 7, 1)
    r.tick(2, 5, 1)
    assert r.words == [0, 7, 5, 0], f"저장된 값: {r.words}"

@test("RegisterFile: 두 값을 동시에 읽는다")
def _():
    r = RegisterFile(8)
    for i in range(1, 8):
        r.tick(i, i * 10, 1)
    assert r.read(3, 6) == (30, 60), f"결과: {r.read(3, 6)}"
    assert r.read(5, 5) == (50, 50)

@test("RegisterFile: 쓰기 신호가 0이면 유지한다")
def _():
    r = RegisterFile(4)
    r.tick(1, 7, 1)
    r.tick(1, 9, 0)
    assert r.read(1, 1) == (7, 7), f"결과: {r.read(1, 1)}"

@test("RegisterFile: 0번 레지스터는 언제나 0이다")
def _():
    r = RegisterFile(4)
    r.tick(0, 3, 1)
    r.tick(2, 8, 1)
    assert r.read(0, 2) == (0, 8), f"결과: {r.read(0, 2)}"
`,
    hints: [
      "읽기는 리스트의 두 위치를 튜플로 반환하면 됩니다. 쓰기는 반복 안에 조건을 추가합니다.",
      "조건은 세 가지가 모두 참이어야 합니다. 선택 신호가 1, 쓰기 신호가 1, 그리고 0번이 아닌 줄입니다. 조건을 빠뜨리면 모든 레지스터가 같은 값이 됩니다.",
      "`return self.words[a1], self.words[a2]`와 `if select[i] & we and i != 0: self.words[i] = data`를 작성합니다.",
    ],
    solution: py`
def decoder(address, count):
    return [int(i == address) for i in range(count)]

class RegisterFile:
    def __init__(self, count):
        self.words = [0] * count

    def read(self, a1, a2):
        return self.words[a1], self.words[a2]

    def tick(self, address, data, we):
        select = decoder(address, len(self.words))
        for i in range(len(self.words)):
            if select[i] & we and i != 0:
                self.words[i] = data

regs = RegisterFile(4)
regs.tick(1, 7, 1)
regs.tick(2, 5, 1)
print(regs.read(1, 2), regs.words)
`,
  },
  {
    key: "ex2",
    title: "메모리 네 개를 연결해 네 배로 늘리기",
    prompt: md`
시작 코드의 \`Chip\`은 $16 \times 8$ 메모리 하나입니다. \`select\`가 1일 때만 읽고 쓸 수 있습니다. 이 메모리 네 개로 $64 \times 8$ 메모리 \`Memory64\`를 만듭니다.

**1. \`split(address)\`**: 6비트 주소를 \`(메모리 번호, 메모리 안의 주소)\`로 나눕니다. 높은 2비트가 메모리 번호이고 낮은 4비트가 메모리 안의 주소입니다. 이동 연산자 \`>>\`와 비트 연산자 \`&\`를 사용합니다.

**2. \`Memory64\` 클래스**

- \`chips\`: \`Chip\` 네 개의 리스트입니다.
- \`tick(address, data, we)\`: 네 메모리 모두에 같은 안쪽 주소, 데이터, 쓰기 신호를 전달하고, 칩 선택 신호는 번호가 같은 메모리에만 1을 전달합니다.
- \`read(address)\`: 선택하지 않은 메모리의 출력은 0이므로, 네 메모리의 출력을 모두 OR로 합쳐 반환합니다.

| 호출 | 결과 |
| --- | --- |
| \`split(0b100101)\` | \`(2, 5)\` |
| \`split(63)\` | \`(3, 15)\` |
`,
    starter: py`
class Chip:
    """워드 16개를 저장하는 메모리. select가 0이면 동작하지 않는다."""
    def __init__(self):
        self.words = [0] * 16

    def tick(self, address, data, we, select):
        if select & we:
            self.words[address] = data

    def read(self, address, select):
        return self.words[address] if select else 0

def split(address):
    # TODO: 높은 2비트와 낮은 4비트를 나눕니다.
    return 0, 0

class Memory64:
    def __init__(self):
        self.chips = [Chip() for _ in range(4)]

    def tick(self, address, data, we):
        # TODO: 메모리마다 칩 선택 신호를 구해 전달합니다.
        pass

    def read(self, address):
        # TODO: 네 메모리의 출력을 OR로 합칩니다.
        return 0

m = Memory64()
m.tick(37, 200, 1)
print(split(37), m.read(37))
`,
    tests: py`
@test("split: 높은 2비트와 낮은 4비트로 나눈다")
def _():
    assert split(0b100101) == (2, 5), f"결과: {split(0b100101)}"
    assert split(63) == (3, 15) and split(15) == (0, 15) and split(16) == (1, 0)

@test("Memory64: 모든 주소에 서로 다른 값을 저장하고 읽는다")
def _():
    m = Memory64()
    for a in range(64):
        m.tick(a, a * 3 + 1, 1)
    wrong = [a for a in range(64) if m.read(a) != a * 3 + 1]
    assert wrong == [], f"값이 다른 주소: {wrong[:8]}"

@test("Memory64: 메모리 하나에만 저장한다")
def _():
    m = Memory64()
    m.tick(37, 200, 1)
    where = [(i, a) for i, c in enumerate(m.chips) for a, w in enumerate(c.words) if w]
    assert where == [(2, 5)], f"값이 저장된 위치: {where}"

@test("Memory64: 쓰기 신호가 0이면 저장하지 않는다")
def _():
    m = Memory64()
    m.tick(10, 77, 0)
    assert m.read(10) == 0, f"결과: {m.read(10)}"
`,
    hints: [
      "주소를 나누는 함수를 먼저 완성합니다. 나머지 두 함수는 이 결과로 네 메모리를 차례로 확인합니다.",
      "안쪽 주소는 네 메모리에 모두 같은 값을 전달합니다. 구분하는 것은 칩 선택 신호뿐입니다. 선택 신호를 모두 1로 전달하면 네 메모리에 같은 값이 저장됩니다.",
      "`return address >> 4, address & 15`를 작성합니다. 쓰기는 `for i, chip in enumerate(self.chips): chip.tick(inner, data, we, int(i == number))`로, 읽기는 `out |= chip.read(inner, int(i == number))`로 작성합니다.",
    ],
    solution: py`
class Chip:
    """워드 16개를 저장하는 메모리. select가 0이면 동작하지 않는다."""
    def __init__(self):
        self.words = [0] * 16

    def tick(self, address, data, we, select):
        if select & we:
            self.words[address] = data

    def read(self, address, select):
        return self.words[address] if select else 0

def split(address):
    return address >> 4, address & 15

class Memory64:
    def __init__(self):
        self.chips = [Chip() for _ in range(4)]

    def tick(self, address, data, we):
        number, inner = split(address)
        for i, chip in enumerate(self.chips):
            chip.tick(inner, data, we, int(i == number))

    def read(self, address):
        number, inner = split(address)
        out = 0
        for i, chip in enumerate(self.chips):
            out |= chip.read(inner, int(i == number))
        return out

m = Memory64()
m.tick(37, 200, 1)
print(split(37), m.read(37))
`,
  },
]);
