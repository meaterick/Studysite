import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "배열의 원소를 읽고 쓰는 어셈블리 코드",
    prompt: md`
32비트 정수 배열 $v$를 다루는 어셈블리 코드 두 개를 작성합니다. 시작할 때 \`a0\`에는 배열의 시작 주소가 저장되어 있습니다.

**1. \`SWAP\`**: \`a1\`에 $k$가 저장되어 있습니다. $v[k]$와 $v[k + 1]$의 값을 서로 바꿉니다. 다른 원소는 바꾸지 않습니다.

**2. \`RANGE\`**: \`a1\`에 원소의 수 $n$이 저장되어 있습니다. $v[n - 1] - v[0]$을 \`a0\`에 저장합니다. $n$은 1 이상입니다.

| 코드 | 배열 | \`a1\` | 결과 |
| --- | --- | ---: | --- |
| \`SWAP\` | 5, 6, 7, 8 | 1 | 배열이 5, 7, 6, 8로 바뀐다 |
| \`RANGE\` | 5, 6, 7, 18 | 4 | \`a0\` = 13 |
`,
    starter: py`
from riscv import run

SWAP = """
    # TODO: v[k]의 주소를 t0에 만든 뒤, 두 원소를 읽고
    # 순서를 바꾸어 저장합니다.
"""

RANGE = """
    # TODO: 마지막 원소의 주소를 계산해 읽고, 첫 원소의 값을
    # 뺍니다.
"""

START = 0x1000
m = run(SWAP, a0=START, a1=1, memory={START: [5, 6, 7, 8]})
print(m.words(START, 4))
m = run(RANGE, a0=START, a1=4, memory={START: [5, 6, 7, 18]})
print(m["a0"])
`,
    tests: py`
from riscv import run

def swapped(values, k, start=0x1000):
    return run(SWAP, a0=start, a1=k, memory={start: values}).words(start, len(values))

@test("SWAP: 이웃한 두 원소를 바꾼다")
def _():
    assert swapped([5, 6, 7, 8], 1) == [5, 7, 6, 8], f"결과: {swapped([5, 6, 7, 8], 1)}"

@test("SWAP: 첫 원소와 마지막 원소에서도 동작한다")
def _():
    assert swapped([5, 6, 7, 8], 0) == [6, 5, 7, 8], f"k=0의 결과: {swapped([5, 6, 7, 8], 0)}"
    assert swapped([5, 6, 7, 8], 2) == [5, 6, 8, 7], f"k=2의 결과: {swapped([5, 6, 7, 8], 2)}"

@test("SWAP: 배열이 다른 주소에 있어도 동작한다")
def _():
    got = swapped([-1, 300, 70000], 1, start=0x2400)
    assert got == [-1, 70000, 300], f"결과: {got}"

@test("RANGE: 마지막 원소에서 첫 원소를 뺀다")
def _():
    for values in ([5, 6, 7, 18], [9, 2], [-4, 0, 0, 0, 10]):
        got = run(RANGE, a0=0x1800, a1=len(values), memory={0x1800: values})["a0"]
        assert got == values[-1] - values[0], f"{values}의 결과: {got}"

@test("RANGE: 원소가 하나이면 0이다")
def _():
    got = run(RANGE, a0=0x1000, a1=1, memory={0x1000: [42]})["a0"]
    assert got == 0, f"결과: {got}"
`,
    hints: [
      "$v[k]$의 주소는 시작 주소에 $4k$를 더한 값입니다. 이 주소를 `t0`에 저장하면 다음 원소는 `4(t0)`으로 접근할 수 있습니다.",
      "바꿀 때는 두 값을 모두 읽은 뒤에 저장해야 합니다. 하나를 읽고 바로 저장하면 다른 원소의 값이 사라집니다. `RANGE`에서는 첨자가 $n - 1$이므로 오프셋 $-4$를 사용하거나 먼저 1을 뺍니다.",
      "`SWAP`은 `slli t0, a1, 2`, `add t0, a0, t0`, `lw t1, 0(t0)`, `lw t2, 4(t0)`, `sw t2, 0(t0)`, `sw t1, 4(t0)`입니다. `RANGE`는 같은 방법으로 주소를 만든 뒤 `lw t1, -4(t0)`, `lw t2, 0(a0)`, `sub a0, t1, t2`입니다.",
    ],
    solution: py`
from riscv import run

SWAP = """
    slli t0, a1, 2
    add  t0, a0, t0
    lw   t1, 0(t0)
    lw   t2, 4(t0)
    sw   t2, 0(t0)
    sw   t1, 4(t0)
"""

RANGE = """
    slli t0, a1, 2
    add  t0, a0, t0
    lw   t1, -4(t0)
    lw   t2, 0(a0)
    sub  a0, t1, t2
"""

START = 0x1000
m = run(SWAP, a0=START, a1=1, memory={START: [5, 6, 7, 8]})
print(m.words(START, 4))
m = run(RANGE, a0=START, a1=4, memory={START: [5, 6, 7, 18]})
print(m["a0"])
`,
  },
  {
    key: "ex2",
    title: "바이트 단위 메모리 구현하기",
    prompt: md`
리틀 엔디언으로 동작하는 메모리의 읽기와 쓰기를 Python으로 구현합니다. \`memory\`는 0부터 255까지의 값을 저장하는 \`bytearray\`이고, 첨자가 주소입니다.

**1. \`store(memory, address, size, value)\`**

- \`value\`의 하위 \`size\`바이트를 \`address\`번지부터 저장합니다. 하위 바이트를 작은 주소에 저장합니다. 값은 반환하지 않습니다.
- \`size\`는 1, 2, 4 가운데 하나이고 \`value\`는 음수일 수 있습니다.

**2. \`load(memory, address, size, is_signed)\`**

- \`address\`번지부터 \`size\`바이트를 읽어 만든 정수를 반환합니다.
- \`is_signed\`가 \`True\`이면 부호 있는 정수로, \`False\`이면 부호 없는 정수로 읽습니다.

**공통 규칙**: \`address\`가 \`size\`의 배수가 아니면 \`ValueError\`를 발생시킵니다.

예를 들어 \`store(memory, 0, 4, 0x123456F0)\`을 실행하면 앞의 네 바이트는 \`F0 56 34 12\`가 됩니다. 이때 \`load(memory, 0, 1, True)\`는 \`-16\`입니다.
`,
    starter: py`
def store(memory, address, size, value):
    # TODO: 정렬을 확인하고 하위 바이트부터 저장합니다.
    pass

def load(memory, address, size, is_signed):
    # TODO: 정렬을 확인하고 바이트를 모아 정수를 만듭니다.
    return 0

memory = bytearray(16)
store(memory, 0, 4, 0x123456F0)
print(memory[:4].hex(" "))
print(load(memory, 0, 1, True), load(memory, 0, 1, False),
      load(memory, 0, 4, True))
`,
    tests: py`
@test("store: 하위 바이트를 작은 주소에 저장한다")
def _():
    memory = bytearray(8)
    store(memory, 4, 4, 0x123456F0)
    assert memory.hex() == "00000000f0563412", f"저장된 바이트: {memory.hex(' ')}"

@test("store: 크기만큼만 저장한다")
def _():
    memory = bytearray(b"\xaa" * 8)
    store(memory, 1, 1, 0x1234)
    store(memory, 2, 2, -2)
    assert memory.hex() == "aa34feffaaaaaaaa", f"저장된 바이트: {memory.hex(' ')}"

@test("load: 저장한 워드를 그대로 읽는다")
def _():
    memory = bytearray(16)
    for value in (0, 1, -1, 2147483647, -2147483648, 305419896):
        store(memory, 8, 4, value)
        got = load(memory, 8, 4, True)
        assert got == value, f"{value}을 저장하고 읽은 값: {got}"

@test("load: 부호 확장과 영 확장을 구분한다")
def _():
    memory = bytearray([0xF0, 0x7F, 0xFF, 0x80])
    got = [load(memory, 0, 1, True), load(memory, 0, 1, False), load(memory, 1, 1, True), load(memory, 2, 2, True), load(memory, 2, 2, False)]
    assert got == [-16, 240, 127, -32513, 33023], f"결과: {got}"

@test("load와 store: 정렬되지 않은 주소는 ValueError다")
def _():
    memory = bytearray(8)
    for work in (lambda: load(memory, 2, 4, True), lambda: load(memory, 3, 2, True), lambda: store(memory, 1, 4, 5)):
        try:
            work()
        except ValueError:
            continue
        assert False, "정렬되지 않은 주소에 접근했지만 오류가 발생하지 않았습니다"
    assert memory == bytearray(8), "오류가 발생하면 메모리를 바꾸지 않아야 합니다"
`,
    hints: [
      "$i$번째 바이트는 `value`를 오른쪽으로 $8i$비트 이동한 값의 하위 8비트입니다. `& 0xFF`를 사용하면 음수에서도 올바른 비트를 얻습니다.",
      "읽을 때는 $i$번째 바이트를 왼쪽으로 $8i$비트 이동해 모두 더합니다. 부호 있는 정수이고 최상위 비트가 1이면 $2^{8 \\times size}$를 빼야 합니다. 정렬은 가장 먼저 확인합니다.",
      "`for i in range(size): memory[address + i] = (value >> (8 * i)) & 0xFF`와 `value = sum(memory[address + i] << (8 * i) for i in range(size))`를 작성합니다. 부호는 `if is_signed and value >> (8 * size - 1): value -= 1 << (8 * size)`로 처리합니다.",
    ],
    solution: py`
def check(address, size):
    if address % size:
        raise ValueError(f"정렬되지 않은 주소입니다: {address}")

def store(memory, address, size, value):
    check(address, size)
    for i in range(size):
        memory[address + i] = (value >> (8 * i)) & 0xFF

def load(memory, address, size, is_signed):
    check(address, size)
    value = sum(memory[address + i] << (8 * i) for i in range(size))
    if is_signed and value >> (8 * size - 1):
        value -= 1 << (8 * size)
    return value

memory = bytearray(16)
store(memory, 0, 4, 0x123456F0)
print(memory[:4].hex(" "))
print(load(memory, 0, 1, True), load(memory, 0, 1, False),
      load(memory, 0, 4, True))
`,
  },
]);
