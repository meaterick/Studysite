import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "포화 카운터 예측기의 오류 세기",
    prompt: md`
카운터의 비트 수를 정할 수 있는 예측기를 작성하고, 예측 오류가 CPI에 주는 영향을 계산합니다.

카운터가 \`bits\`비트이면 상태는 0부터 $2^{bits} - 1$까지입니다. 상태가 $2^{bits-1}$ 이상이면 이동한다고 예측합니다. \`bits\`가 1이면 1비트 예측기, 2이면 2비트 예측기와 같습니다.

**1. \`step(state, taken, bits)\`**: 분기의 결과를 반영한 다음 상태를 반환합니다. 이동하면 1을 더하고, 아니면 1을 뺍니다. 범위를 벗어나면 그대로 유지합니다.

**2. \`count_misses(outcomes, bits)\`**: 분기의 결과를 담은 리스트에서 예측이 틀린 횟수를 반환합니다. 처음 상태는 0입니다. 리스트의 값이 \`True\`이면 이동한 분기입니다.

**3. \`cpi(instructions, misses, penalty)\`**: 예측이 틀릴 때마다 \`penalty\`클록을 잃는 프로세서의 CPI를 반환합니다. 다른 정지는 없습니다.

| 호출 | 결과 |
| --- | ---: |
| \`step(3, True, 2)\` | 3 |
| \`count_misses([True, True, True, False], 2)\` | 3 |
| \`cpi(1000, 20, 15)\` | 1.3 |
`,
    starter: py`
def step(state, taken, bits):
    # TODO: 0부터 2 ** bits - 1까지의 범위에서 상태를 바꿉니다.
    return state

def count_misses(outcomes, bits):
    # TODO: 상태 0에서 시작해 예측과 결과를 비교합니다.
    return 0

def cpi(instructions, misses, penalty):
    # TODO
    return 1.0

# 다섯 번 반복하는 반복문을 100번 실행할 때의 분기 결과입니다.
loop = ([True] * 4 + [False]) * 100
for bits in [1, 2, 3]:
    print(bits, "비트:", count_misses(loop, bits), "/", len(loop))
print(cpi(1000, 20, 15))
`,
    tests: py`
LOOP = ([True] * 4 + [False]) * 100

@test("step: 이동하면 늘고 이동하지 않으면 준다")
def _():
    got = [step(0, True, 2), step(1, True, 2), step(2, False, 2), step(1, False, 2)]
    assert got == [1, 2, 1, 0], f"결과: {got}"

@test("step: 범위를 벗어나지 않는다")
def _():
    got = [step(0, False, 2), step(3, True, 2), step(7, True, 3), step(1, True, 1), step(0, False, 1)]
    assert got == [0, 3, 7, 1, 0], f"결과: {got}"

@test("count_misses: 짧은 예")
def _():
    assert count_misses([True, True, True, False], 2) == 3, f"결과: {count_misses([True, True, True, False], 2)}"
    assert count_misses([], 2) == 0

@test("count_misses: 반복문에서 1비트는 두 번, 2비트는 한 번씩 틀린다")
def _():
    assert count_misses(LOOP, 1) == 200, f"1비트의 결과: {count_misses(LOOP, 1)}"
    assert count_misses(LOOP, 2) == 102, f"2비트의 결과: {count_misses(LOOP, 2)}"

@test("count_misses: 번갈아 나오는 결과와 3비트 카운터")
def _():
    other = [True, False] * 50
    assert count_misses(other, 1) == 100, f"1비트의 결과: {count_misses(other, 1)}"
    assert count_misses(other, 2) == 50, f"2비트의 결과: {count_misses(other, 2)}"
    assert count_misses([True] * 10, 3) == 4, f"3비트의 결과: {count_misses([True] * 10, 3)}"

@test("cpi: 틀린 횟수와 손실을 명령어의 수로 나눈다")
def _():
    assert approx(cpi(1000, 20, 15), 1.3, 1e-9), f"결과: {cpi(1000, 20, 15)}"
    assert approx(cpi(5511, 509, 15), 1 + 509 * 15 / 5511, 1e-9), f"결과: {cpi(5511, 509, 15)}"
    assert approx(cpi(500, 0, 15), 1.0, 1e-9), f"예측이 모두 맞을 때의 결과: {cpi(500, 0, 15)}"
`,
    hints: [
      "분기 하나마다 세 가지를 차례로 합니다. 지금 상태로 예측하고, 실제 결과와 비교하고, 상태를 바꿉니다. 상태를 먼저 바꾸면 결과를 보고 예측하는 셈이 됩니다.",
      "범위의 끝은 `min`과 `max`로 처리합니다. 가장 큰 상태는 `2 ** bits - 1`이고, 예측의 기준은 `2 ** (bits - 1)`입니다.",
      "`step`은 `return min(2 ** bits - 1, state + 1) if taken else max(0, state - 1)`입니다. `cpi`는 전체 클록 수 `instructions + misses * penalty`를 명령어의 수로 나눈 값입니다.",
    ],
    solution: py`
def step(state, taken, bits):
    return min(2 ** bits - 1, state + 1) if taken else max(0, state - 1)

def count_misses(outcomes, bits):
    state = misses = 0
    for taken in outcomes:
        predicted = state >= 2 ** (bits - 1)
        if predicted != taken:
            misses += 1
        state = step(state, taken, bits)
    return misses

def cpi(instructions, misses, penalty):
    return (instructions + misses * penalty) / instructions

# 다섯 번 반복하는 반복문을 100번 실행할 때의 분기 결과입니다.
loop = ([True] * 4 + [False]) * 100
for bits in [1, 2, 3]:
    print(bits, "비트:", count_misses(loop, bits), "/", len(loop))
print(cpi(1000, 20, 15))
`,
  },
  {
    key: "ex2",
    title: "분기 이력 표로 프로그램의 분기 예측하기",
    prompt: md`
분기의 주소로 2비트 카운터를 고르는 분기 이력 표를 클래스로 작성하고, 실제 프로그램의 분기에 적용합니다.

**1. \`BranchTable(entries)\`**

- 카운터 \`entries\`개를 만듭니다. 처음 상태는 모두 0입니다.
- \`index(address)\`: 사용할 카운터의 번호를 반환합니다. 명령어의 주소는 4의 배수이므로 4로 나눈 뒤, \`entries\`로 나눈 나머지를 사용합니다.
- \`predict(address)\`: 카운터가 2 이상이면 \`True\`를 반환합니다. 상태는 바꾸지 않습니다.
- \`update(address, taken)\`: 분기의 결과를 카운터에 반영합니다.

**2. \`misses_by_branch(branches, entries)\`**

- 전달받는 값: \`(분기의 주소, 이동했는지)\`를 실행 순서대로 담은 리스트와 카운터의 수
- 반환하는 값: 분기의 주소를 키로, 예측이 틀린 횟수를 값으로 하는 딕셔너리. 한 번도 틀리지 않은 분기의 값은 0입니다.

시작 코드의 프로그램은 배열에서 가장 큰 값을 찾습니다. 카운터가 1개일 때와 16개일 때를 비교하십시오.
`,
    starter: py`
from riscv import run

class BranchTable:
    def __init__(self, entries):
        self.counters = [0] * entries

    def index(self, address):
        # TODO
        return 0

    def predict(self, address):
        # TODO
        return False

    def update(self, address, taken):
        # TODO
        pass

def misses_by_branch(branches, entries):
    table = BranchTable(entries)
    # TODO: 예측하고, 비교하고, 카운터를 바꿉니다.
    return {}

SOURCE = """
    lw   t0, 0(a0)
loop:
    addi a1, a1, -1
    beqz a1, done          # 남은 원소가 없으면 끝냅니다
    addi a0, a0, 4
    lw   t1, 0(a0)
    ble  t1, t0, loop      # 지금까지의 최댓값 이하이면 다음 원소로
    mv   t0, t1
    j    loop
done:
"""
data = [3, 9, 4, 1, 8, 2, 7, 5, 6, 0] * 10
m = run(SOURCE, memory={0x1000: data}, a0=0x1000, a1=len(data))
print("최댓값", m["t0"], "분기", len(m.branches))
for entries in [1, 16]:
    print(entries, misses_by_branch(m.branches, entries))
`,
    tests: py`
@test("BranchTable: 주소로 카운터를 고른다")
def _():
    t = BranchTable(16)
    got = [t.index(a) for a in (0x00, 0x04, 0x3C, 0x40, 0x48)]
    assert got == [0, 1, 15, 0, 2], f"결과: {got}"

@test("BranchTable: 두 번 이동한 뒤에 이동한다고 예측한다")
def _():
    t = BranchTable(8)
    got = []
    for taken in (True, True, True, False, False):
        got.append(t.predict(8))
        t.update(8, taken)
    got.append(t.predict(8))
    assert got == [False, False, True, True, True, False], f"예측: {got}"

@test("BranchTable: 다른 카운터에는 영향을 주지 않는다")
def _():
    t = BranchTable(8)
    for _ in range(5):
        t.update(4, True)
    assert (t.predict(4), t.predict(8)) == (True, False), f"결과: {t.predict(4)}, {t.predict(8)}"
    assert t.predict(4 + 8 * 4) is True, "번호가 같은 주소는 같은 카운터를 사용합니다"

@test("misses_by_branch: 분기마다 따로 센다")
def _():
    branches = [(8, True), (20, False)] * 6
    got = misses_by_branch(branches, 16)
    assert got == {8: 2, 20: 0}, f"결과: {got}"

@test("misses_by_branch: 카운터가 하나이면 두 분기가 서로 영향을 준다")
def _():
    branches = [(8, True), (20, False)] * 6
    got = misses_by_branch(branches, 1)
    assert got == {8: 6, 20: 0}, f"결과: {got}"

@test("misses_by_branch: 최댓값을 찾는 프로그램")
def _():
    from riscv import run as execute
    program = "lw t0, 0(a0)\nloop:\naddi a1, a1, -1\nbeqz a1, done\naddi a0, a0, 4\nlw t1, 0(a0)\nble t1, t0, loop\nmv t0, t1\nj loop\ndone:"
    values = [3, 9, 4, 1, 8, 2, 7, 5, 6, 0] * 10
    m2 = execute(program, memory={0x1000: values}, a0=0x1000, a1=100)
    many, one = misses_by_branch(m2.branches, 16), misses_by_branch(m2.branches, 1)
    assert many == {8: 1, 20: 2}, f"카운터 16개의 결과: {many}"
    assert sum(one.values()) == 99, f"카운터 1개에서 틀린 횟수의 합: {sum(one.values())}"
`,
    hints: [
      "`misses_by_branch`에서 분기 하나마다 하는 일의 순서는 앞 문제와 같습니다. 예측하고, 비교하고, 카운터를 바꿉니다.",
      "카운터의 번호는 `address // 4 % len(self.counters)`입니다. `predict`와 `update`는 모두 `index`를 호출해 같은 번호를 사용합니다.",
      "딕셔너리에는 `result.setdefault(address, 0)`으로 0을 먼저 넣고, `result[address] += table.predict(address) != taken`으로 더한 뒤 `table.update(address, taken)`을 호출합니다.",
    ],
    solution: py`
from riscv import run

class BranchTable:
    def __init__(self, entries):
        self.counters = [0] * entries

    def index(self, address):
        return address // 4 % len(self.counters)

    def predict(self, address):
        return self.counters[self.index(address)] >= 2

    def update(self, address, taken):
        i = self.index(address)
        state = self.counters[i]
        self.counters[i] = min(3, state + 1) if taken else max(0, state - 1)

def misses_by_branch(branches, entries):
    table = BranchTable(entries)
    result = {}
    for address, taken in branches:
        result.setdefault(address, 0)
        if table.predict(address) != taken:
            result[address] += 1
        table.update(address, taken)
    return result

SOURCE = """
    lw   t0, 0(a0)
loop:
    addi a1, a1, -1
    beqz a1, done          # 남은 원소가 없으면 끝냅니다
    addi a0, a0, 4
    lw   t1, 0(a0)
    ble  t1, t0, loop      # 지금까지의 최댓값 이하이면 다음 원소로
    mv   t0, t1
    j    loop
done:
"""
data = [3, 9, 4, 1, 8, 2, 7, 5, 6, 0] * 10
m = run(SOURCE, memory={0x1000: data}, a0=0x1000, a1=len(data))
print("최댓값", m["t0"], "분기", len(m.branches))
for entries in [1, 16]:
    print(entries, misses_by_branch(m.branches, entries))
`,
  },
]);
