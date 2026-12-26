import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "식을 RISC-V 명령어로 옮기기",
    prompt: md`
세 가지 계산을 하는 어셈블리 코드를 문자열로 작성합니다. 곱셈 명령어 \`mul\`은 사용하지 않습니다.

**1. \`EXPR\`**: \`a0\`에 $4 \times (a_0 + a_1) - a_2$를 저장합니다. 식의 $a_0, a_1, a_2$는 시작할 때 \`a0\`, \`a1\`, \`a2\`에 저장된 값입니다.

**2. \`TIMES10\`**: \`a0\`에 $a_0 \times 10$을 저장합니다.

**3. \`LOW_BYTE\`**: \`a0\`의 하위 8비트만 남기고 나머지 비트를 0으로 바꿉니다.

중간 결과를 저장할 레지스터가 더 필요하면 \`t0\`부터 \`t6\`까지를 사용합니다.

| 코드 | 시작값 | 결과 |
| --- | --- | ---: |
| \`EXPR\` | \`a0\`=2, \`a1\`=3, \`a2\`=7 | 13 |
| \`TIMES10\` | \`a0\`=7 | 70 |
| \`LOW_BYTE\` | \`a0\`=0x1234 | 52(0x34) |
`,
    starter: py`
from riscv import run

EXPR = """
    # TODO: 두 값을 더하고, 4를 곱한 뒤, a2를 뺍니다.
"""

TIMES10 = """
    # TODO: 8배와 2배를 만들어 더합니다.
"""

LOW_BYTE = """
    # TODO: 하위 8비트만 남깁니다.
"""

print(run(EXPR, a0=2, a1=3, a2=7)["a0"])
print(run(TIMES10, a0=7)["a0"])
print(hex(run(LOW_BYTE, a0=0x1234)["a0"]))
`,
    tests: py`
from riscv import run

@test("EXPR: 덧셈, 4배, 뺄셈")
def _():
    for a, b, c in [(2, 3, 7), (0, 0, 5), (-10, 4, 1), (1000, 2000, -3)]:
        got = run(EXPR, a0=a, a1=b, a2=c)["a0"]
        assert got == 4 * (a + b) - c, f"a0={a}, a1={b}, a2={c}의 결과: {got}"

@test("TIMES10: 10을 곱한 값")
def _():
    for a in [7, 0, 1, -3, 12345]:
        got = run(TIMES10, a0=a)["a0"]
        assert got == 10 * a, f"a0={a}의 결과: {got}"

@test("LOW_BYTE: 하위 8비트만 남는다")
def _():
    for a in [0x1234, 0xFF, 0x100, -1]:
        got = run(LOW_BYTE, a0=a)["a0"]
        assert got == a & 0xFF, f"a0={a}의 결과: {got}"

@test("곱셈 명령어를 사용하지 않는다")
def _():
    for name, code, given in [("EXPR", EXPR, dict(a0=2, a1=3, a2=7)), ("TIMES10", TIMES10, dict(a0=7))]:
        m = run(code, **given)
        assert m.count > 0, f"{name}에 명령어가 없습니다"
        assert m.counts["mul"] == 0, f"{name}에서 mul을 사용했습니다"
`,
    hints: [
      "계산 순서대로 명령어를 한 줄에 하나씩 씁니다. 결과를 저장하는 레지스터가 첫 번째 피연산자입니다.",
      "$2^k$를 곱하는 계산은 `slli`로 바꿉니다. 10을 곱한 값은 8을 곱한 값과 2를 곱한 값의 합입니다. 원래 값을 두 번 사용하므로 첫 결과를 `a0`에 저장하면 원래 값이 사라집니다.",
      "`EXPR`은 `add a0, a0, a1`, `slli a0, a0, 2`, `sub a0, a0, a2`입니다. `TIMES10`은 `slli t0, a0, 3`, `slli t1, a0, 1`, `add a0, t0, t1`이고, `LOW_BYTE`는 `andi a0, a0, 0xFF`입니다.",
    ],
    solution: py`
from riscv import run

EXPR = """
    add  a0, a0, a1
    slli a0, a0, 2
    sub  a0, a0, a2
"""

TIMES10 = """
    slli t0, a0, 3
    slli t1, a0, 1
    add  a0, t0, t1
"""

LOW_BYTE = """
    andi a0, a0, 0xFF
"""

print(run(EXPR, a0=2, a1=3, a2=7)["a0"])
print(run(TIMES10, a0=7)["a0"])
print(hex(run(LOW_BYTE, a0=0x1234)["a0"]))
`,
  },
  {
    key: "ex2",
    title: "산술 명령어의 동작을 함수로 구현하기",
    prompt: md`
RISC-V 명령어의 계산 규칙을 Python 함수로 구현합니다. Python의 정수에는 비트 수의 제한이 없으므로 32비트만 남기는 과정을 직접 작성해야 합니다. \`riscv\` 모듈은 사용하지 않습니다.

**1. \`to_signed(value)\`**

- 전달받는 값: 정수. 음수이거나 32비트를 넘을 수 있습니다.
- 반환하는 값: 하위 32비트를 부호 있는 정수로 읽은 값

**2. \`execute(op, a, b)\`**

- 전달받는 값: 명령어의 이름과 32비트 부호 있는 정수 두 개
- 반환하는 값: 계산 결과(32비트 부호 있는 정수)
- \`op\`는 다음 열 가지입니다. 이동하는 비트 수는 \`b\`의 하위 5비트입니다.

| \`op\` | 동작 |
| --- | --- |
| \`add\`, \`sub\` | 덧셈, 뺄셈 |
| \`and\`, \`or\`, \`xor\` | 비트마다 논리 연산 |
| \`sll\` | 왼쪽 이동 |
| \`srl\` | 오른쪽 이동, 빈 자리는 0 |
| \`sra\` | 오른쪽 이동, 빈 자리는 부호 비트 |
| \`slt\` | 부호 있는 정수로 비교해 $a < b$이면 1, 아니면 0 |
| \`sltu\` | 부호 없는 정수로 비교해 $a < b$이면 1, 아니면 0 |

예를 들어 \`execute("add", 2147483647, 1)\`은 \`-2147483648\`이고, \`execute("srl", -8, 1)\`은 \`2147483644\`입니다.
`,
    starter: py`
MASK = 0xFFFFFFFF

def to_signed(value):
    # TODO: 하위 32비트를 부호 있는 정수로 바꿉니다.
    return value

def execute(op, a, b):
    if op == "add":
        return to_signed(a + b)
    # TODO: 나머지 명령어를 구현합니다.
    return 0

for op in ["add", "sub", "and", "or", "xor",
           "sll", "srl", "sra", "slt", "sltu"]:
    print(op, execute(op, -8, 1))
`,
    tests: py`
@test("to_signed: 하위 32비트를 부호 있는 정수로 읽는다")
def _():
    for value, want in [(5, 5), (0x80000000, -2147483648), (0xFFFFFFFF, -1), (-1, -1), (1 << 32, 0), ((1 << 33) + 7, 7)]:
        assert to_signed(value) == want, f"to_signed({value})의 결과: {to_signed(value)}"

@test("execute: 덧셈과 뺄셈은 32비트만 남긴다")
def _():
    assert execute("add", 2147483647, 1) == -2147483648, f"결과: {execute('add', 2147483647, 1)}"
    assert execute("sub", -2147483648, 1) == 2147483647, f"결과: {execute('sub', -2147483648, 1)}"
    assert execute("sub", 3, 10) == -7

@test("execute: 비트마다 논리 연산")
def _():
    got = [execute(op, 12, 10) for op in ("and", "or", "xor")]
    assert got == [8, 14, 6], f"결과: {got}"
    assert execute("xor", 5, -1) == -6

@test("execute: 왼쪽 이동의 결과도 32비트다")
def _():
    assert execute("sll", 1, 31) == -2147483648, f"결과: {execute('sll', 1, 31)}"
    assert execute("sll", 3, 34) == 12, f"34비트 이동은 2비트 이동과 같습니다: {execute('sll', 3, 34)}"

@test("execute: 두 가지 오른쪽 이동을 구분한다")
def _():
    assert execute("srl", -8, 1) == 2147483644, f"srl의 결과: {execute('srl', -8, 1)}"
    assert execute("sra", -8, 1) == -4, f"sra의 결과: {execute('sra', -8, 1)}"
    assert execute("srl", 40, 3) == execute("sra", 40, 3) == 5

@test("execute: 부호 있는 비교와 부호 없는 비교")
def _():
    got = [execute("slt", -1, 1), execute("sltu", -1, 1), execute("slt", 1, -1), execute("sltu", 1, -1)]
    assert got == [1, 0, 0, 1], f"결과: {got}"
    assert execute("slt", 4, 4) == 0 and execute("sltu", 4, 4) == 0
`,
    hints: [
      "`value & MASK`로 하위 32비트를 구합니다. 최상위 비트가 1이면 $2^{32}$을 빼야 음수가 됩니다.",
      "Python의 `>>`는 음수에서 부호를 유지하므로 `sra`에 그대로 쓸 수 있습니다. `srl`과 `sltu`에서는 먼저 `a & MASK`로 부호 없는 값을 만들어야 합니다. 이동하는 비트 수는 `b & 31`입니다.",
      "`value &= MASK`, `return value - (1 << 32) if value >> 31 else value`를 작성합니다. `srl`은 `to_signed((a & MASK) >> (b & 31))`, `sltu`는 `int((a & MASK) < (b & MASK))`입니다.",
    ],
    solution: py`
MASK = 0xFFFFFFFF

def to_signed(value):
    value &= MASK
    return value - (1 << 32) if value >> 31 else value

def execute(op, a, b):
    shift = b & 31
    if op == "add":
        result = a + b
    elif op == "sub":
        result = a - b
    elif op == "and":
        result = a & b
    elif op == "or":
        result = a | b
    elif op == "xor":
        result = a ^ b
    elif op == "sll":
        result = a << shift
    elif op == "srl":
        result = (a & MASK) >> shift
    elif op == "sra":
        result = a >> shift
    elif op == "slt":
        result = int(a < b)
    else:
        result = int((a & MASK) < (b & MASK))
    return to_signed(result)

for op in ["add", "sub", "and", "or", "xor",
           "sll", "srl", "sra", "slt", "sltu"]:
    print(op, execute(op, -8, 1))
`,
  },
]);
