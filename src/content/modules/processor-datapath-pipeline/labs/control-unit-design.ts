import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "명령어에서 제어 신호 구하기",
    prompt: md`
주 제어 장치와 ALU 제어를 함수로 작성합니다.

**1. \`main_control(opcode)\`**

- 전달받는 값: opcode를 나타내는 정수
- 반환하는 값: \`"RegWrite"\`, \`"ALUSrc"\`, \`"MemWrite"\`, \`"MemToReg"\`, \`"Branch"\`, \`"ALUOp"\`을 키로 하는 딕셔너리. 본문의 표에서 X인 신호는 0으로 정합니다. \`"ALUOp"\`은 0, 1, 2 가운데 하나입니다.
- 표에 없는 opcode이면 모든 값이 0인 딕셔너리를 반환합니다. 어느 곳에도 값을 쓰지 않게 하기 위해서입니다.

**2. \`alu_control(alu_op, funct3, bit30)\`**

- 반환하는 값: \`(M, S)\`. \`S\`는 0부터 3까지의 정수입니다.
- \`alu_op\`이 0이면 덧셈 \`(0, 2)\`, 1이면 뺄셈 \`(1, 2)\`입니다. 2이면 본문의 표에 따라 정합니다.

**3. \`control(word)\`**: 명령어의 32비트에서 필드를 꺼내 두 함수를 호출하고, 주 제어 신호에 \`"M"\`과 \`"S"\`를 더한 딕셔너리를 반환합니다. funct3은 14~12번 비트입니다.
`,
    starter: py`
NAMES = ["RegWrite", "ALUSrc", "MemWrite", "MemToReg",
         "Branch", "ALUOp"]

def main_control(opcode):
    table = {
        0b0110011: [1, 0, 0, 0, 0, 2],
        # TODO: 나머지 네 opcode의 신호를 추가합니다.
    }
    return dict(zip(NAMES, table.get(opcode, [0] * 6)))

def alu_control(alu_op, funct3, bit30):
    # TODO: 덧셈, 뺄셈, R 형식의 세 경우로 나눕니다.
    return 0, 2

def control(word):
    signals = main_control(word & 0x7F)
    # TODO: funct3과 30번 비트를 꺼내 M과 S를 정합니다.
    signals["M"], signals["S"] = 0, 0
    return signals

for name, word in [("add", 0x00C582B3), ("lw", 0x00852283),
                   ("sw", 0x00B52223)]:
    print(name, control(word))
`,
    tests: py`
def row(signals):
    return "".join(str(signals[n]) for n in ("RegWrite", "ALUSrc", "MemWrite", "MemToReg", "Branch"))

@test("main_control: 다섯 opcode의 신호")
def _():
    want = {0b0110011: ("10000", 2), 0b0010011: ("11000", 0), 0b0000011: ("11010", 0), 0b0100011: ("01100", 0), 0b1100011: ("00001", 1)}
    for opcode, (bits, op) in want.items():
        got = main_control(opcode)
        assert (row(got), got["ALUOp"]) == (bits, op), f"opcode {opcode:07b}의 신호: {got}"

@test("main_control: 정의되지 않은 opcode는 아무 곳에도 쓰지 않는다")
def _():
    got = main_control(0b1111111)
    assert row(got) == "00000", f"신호: {got}"

@test("alu_control: R 형식의 다섯 연산")
def _():
    want = {(0, 0): (0, 2), (0, 1): (1, 2), (0b010, 0): (1, 3), (0b110, 0): (0, 1), (0b111, 0): (0, 0)}
    for (funct3, bit30), signals in want.items():
        got = alu_control(2, funct3, bit30)
        assert tuple(got) == signals, f"funct3={funct3:03b}, 30번 비트={bit30}의 결과: {got}"

@test("alu_control: 주소 계산과 분기는 funct 필드를 확인하지 않는다")
def _():
    for funct3 in range(8):
        for bit30 in (0, 1):
            assert tuple(alu_control(0, funct3, bit30)) == (0, 2), f"덧셈의 결과: {alu_control(0, funct3, bit30)}"
            assert tuple(alu_control(1, funct3, bit30)) == (1, 2), f"뺄셈의 결과: {alu_control(1, funct3, bit30)}"

@test("control: 32비트 명령어에서 모든 신호를 구한다")
def _():
    want = {0x00C582B3: "10000 02", 0x40C582B3: "10000 12", 0x00C5F2B3: "10000 00", 0x00C5E2B3: "10000 01", 0x00C5A2B3: "10000 13",
            0x00852283: "11010 02", 0x00B52223: "01100 02", 0xFE0006E3: "00001 12"}
    for word, text in want.items():
        s = control(word)
        got = f"{row(s)} {s['M']}{s['S']}"
        assert got == text, f"{word:#010x}의 신호: {got}, 올바른 신호: {text}"

@test("control: 음수를 더하는 addi는 덧셈이다")
def _():
    s = control(0xFFB50513)
    assert (s["M"], s["S"], s["ALUSrc"]) == (0, 2, 1), f"addi a0, a0, -5의 신호: {s}"
`,
    hints: [
      "`main_control`의 표는 본문의 진리표와 같은 순서입니다. `lw`, `sw`, `addi`의 `ALUOp`은 0이고 `beq`는 1입니다.",
      "`alu_control`에서는 `alu_op`을 먼저 확인합니다. 0과 1에서는 funct3과 30번 비트를 사용하지 않습니다. `addi`의 30번 비트는 즉시값의 한 비트이므로, 음수를 더할 때 1이 될 수 있습니다.",
      "R 형식에서는 `if funct3 == 0: return bit30, 2`로 `add`와 `sub`를 함께 처리하고, 나머지는 `{0b010: (1, 3), 0b110: (0, 1), 0b111: (0, 0)}[funct3]`을 반환합니다. `control`에서는 `(word >> 12) & 7`과 `(word >> 30) & 1`을 전달합니다.",
    ],
    solution: py`
NAMES = ["RegWrite", "ALUSrc", "MemWrite", "MemToReg",
         "Branch", "ALUOp"]

def main_control(opcode):
    table = {
        0b0110011: [1, 0, 0, 0, 0, 2],
        0b0010011: [1, 1, 0, 0, 0, 0],
        0b0000011: [1, 1, 0, 1, 0, 0],
        0b0100011: [0, 1, 1, 0, 0, 0],
        0b1100011: [0, 0, 0, 0, 1, 1],
    }
    return dict(zip(NAMES, table.get(opcode, [0] * 6)))

def alu_control(alu_op, funct3, bit30):
    if alu_op == 0:
        return 0, 2
    if alu_op == 1:
        return 1, 2
    if funct3 == 0:
        return bit30, 2
    return {0b010: (1, 3), 0b110: (0, 1), 0b111: (0, 0)}[funct3]

def control(word):
    signals = main_control(word & 0x7F)
    funct3, bit30 = (word >> 12) & 7, (word >> 30) & 1
    signals["M"], signals["S"] = alu_control(signals["ALUOp"], funct3, bit30)
    return signals

for name, word in [("add", 0x00C582B3), ("lw", 0x00852283),
                   ("sw", 0x00B52223)]:
    print(name, control(word))
`,
  },
  {
    key: "ex2",
    title: "논리식 확인과 고장 난 신호의 영향",
    prompt: md`
제어 신호의 진리표를 사용해 두 가지를 확인합니다. 시작 코드의 \`TABLE\`은 명령어의 이름마다 opcode의 6, 5, 4번 비트와 다섯 신호의 값을 저장합니다.

**1. \`matches(expression, signal)\`**

- 전달받는 값: \`expression\`은 $p$, $q$, $r$을 받아 0 또는 1을 반환하는 함수, \`signal\`은 신호의 이름
- 반환하는 값: 다섯 명령어에서 \`expression\`의 결과가 표의 값과 모두 같으면 \`True\`, 아니면 \`False\`. 표의 값이 \`"X"\`이면 어느 결과여도 맞은 것으로 처리합니다.

**2. \`affected(signal, stuck)\`**

- 회로가 고장 나서 \`signal\`이 항상 \`stuck\`(0 또는 1)의 값을 가질 때, 잘못 실행될 수 있는 명령어의 이름을 표의 순서대로 담은 리스트를 반환합니다. 표의 값이 \`"X"\`인 명령어는 영향을 받지 않습니다.

| 호출 | 결과 |
| --- | --- |
| \`matches(lambda p, q, r: p, "Branch")\` | \`True\` |
| \`affected("RegWrite", 1)\` | \`["sw", "beq"]\` |
`,
    starter: py`
SIGNALS = ["RegWrite", "ALUSrc", "MemWrite",
           "MemToReg", "Branch"]
TABLE = {
    "R":    ((0, 1, 1), "10000"),
    "addi": ((0, 0, 1), "11000"),
    "lw":   ((0, 0, 0), "11010"),
    "sw":   ((0, 1, 0), "011X0"),
    "beq":  ((1, 1, 0), "000X1"),
}

def matches(expression, signal):
    # TODO: 명령어마다 식의 결과와 표의 값을 비교합니다.
    return False

def affected(signal, stuck):
    # TODO: 표의 값이 stuck과 다른 명령어를 모읍니다.
    return []

print(matches(lambda p, q, r: p, "Branch"))
print(affected("RegWrite", 1))
`,
    tests: py`
@test("matches: 본문의 논리식은 모두 맞다")
def _():
    formulas = {
        "RegWrite": lambda p, q, r: (q ^ 1) | r, "ALUSrc": lambda p, q, r: (q ^ 1) | (p ^ 1) & (r ^ 1),
        "MemWrite": lambda p, q, r: (p ^ 1) & q & (r ^ 1), "MemToReg": lambda p, q, r: r ^ 1, "Branch": lambda p, q, r: p,
    }
    for name, f in formulas.items():
        assert matches(f, name) is True, f"{name}의 결과: {matches(f, name)}"

@test("matches: 틀린 식을 찾는다")
def _():
    assert matches(lambda p, q, r: q, "MemWrite") is False, "MemWrite = q는 R 형식과 beq에서 틀립니다"
    assert matches(lambda p, q, r: r, "RegWrite") is False, "RegWrite = r은 lw에서 틀립니다"
    assert matches(lambda p, q, r: 0, "MemToReg") is False, "MemToReg = 0은 lw에서 틀립니다"

@test("matches: 무관항에서는 0과 1을 모두 허용한다")
def _():
    only_lw = lambda p, q, r: int((p, q, r) == (0, 0, 0))
    assert matches(only_lw, "MemToReg") is True, "sw와 beq에서 0을 출력하는 식도 맞습니다"

@test("affected: 쓰기 신호가 고정된 경우")
def _():
    got = [affected("RegWrite", 1), affected("RegWrite", 0), affected("MemWrite", 1), affected("MemWrite", 0)]
    assert got == [["sw", "beq"], ["R", "addi", "lw"], ["R", "addi", "lw", "beq"], ["sw"]], f"결과: {got}"

@test("affected: 선택 신호가 고정된 경우")
def _():
    got = [affected("ALUSrc", 0), affected("MemToReg", 1), affected("MemToReg", 0), affected("Branch", 0)]
    assert got == [["addi", "lw", "sw"], ["R", "addi"], ["lw"], ["beq"]], f"결과: {got}"
`,
    hints: [
      "신호의 이름에서 표의 몇 번째 글자인지 먼저 구합니다. `SIGNALS.index(signal)`을 사용합니다.",
      "표의 값은 문자이고 식의 결과는 정수입니다. 비교하기 전에 한쪽을 `str`이나 `int`로 바꿉니다. `\"X\"`는 `int`로 바꿀 수 없으므로 먼저 확인합니다.",
      "`matches`는 `all(row[i] in (\"X\", str(expression(*bits))) for bits, row in TABLE.values())`입니다. `affected`는 `[name for name, (_, row) in TABLE.items() if row[i] not in (\"X\", str(stuck))]`입니다.",
    ],
    solution: py`
SIGNALS = ["RegWrite", "ALUSrc", "MemWrite",
           "MemToReg", "Branch"]
TABLE = {
    "R":    ((0, 1, 1), "10000"),
    "addi": ((0, 0, 1), "11000"),
    "lw":   ((0, 0, 0), "11010"),
    "sw":   ((0, 1, 0), "011X0"),
    "beq":  ((1, 1, 0), "000X1"),
}

def matches(expression, signal):
    i = SIGNALS.index(signal)
    return all(row[i] in ("X", str(expression(*bits)))
               for bits, row in TABLE.values())

def affected(signal, stuck):
    i = SIGNALS.index(signal)
    return [name for name, (_, row) in TABLE.items()
            if row[i] not in ("X", str(stuck))]

print(matches(lambda p, q, r: p, "Branch"))
print(affected("RegWrite", 1))
`,
  },
]);
