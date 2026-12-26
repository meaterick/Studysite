import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "명령어를 32비트 기계어로 바꾸기",
    prompt: md`
레지스터 번호와 즉시값을 받아 명령어의 32비트를 정수로 만드는 함수를 작성합니다.

**1. \`encode_r(funct7, rs2, rs1, funct3, rd, opcode)\`**: R 형식의 필드를 이어 붙인 정수를 반환합니다.

**2. \`encode_i(imm, rs1, funct3, rd, opcode)\`**: I 형식의 정수를 반환합니다. \`imm\`은 $-2048$부터 $2047$까지의 정수이며 음수일 수 있습니다.

**3. \`encode_s(imm, rs2, rs1, funct3, opcode)\`**: S 형식의 정수를 반환합니다. 즉시값의 11~5번 비트는 명령어의 31~25번 비트에, 4~0번 비트는 11~7번 비트에 저장합니다.

| 명령어 | 호출 | 결과 |
| --- | --- | --- |
| \`add a0, a1, a2\` | \`encode_r(0, 12, 11, 0, 10, 0b0110011)\` | \`0x00C58533\` |
| \`addi a0, a1, -5\` | \`encode_i(-5, 11, 0, 10, 0b0010011)\` | \`0xFFB58513\` |
| \`sw a0, 8(sp)\` | \`encode_s(8, 10, 2, 0b010, 0b0100011)\` | \`0x00A12423\` |
`,
    starter: py`
def encode_r(funct7, rs2, rs1, funct3, rd, opcode):
    # TODO: 필드를 알맞은 비트 번호로 이동해 합칩니다.
    return 0

def encode_i(imm, rs1, funct3, rd, opcode):
    # TODO: 즉시값의 하위 12비트를 31~20번 비트에 둡니다.
    return 0

def encode_s(imm, rs2, rs1, funct3, opcode):
    # TODO: 즉시값을 상위 7비트와 하위 5비트로 나눕니다.
    return 0

print(f"{encode_r(0, 12, 11, 0, 10, 0b0110011):#010x}")
print(f"{encode_i(-5, 11, 0, 10, 0b0010011):#010x}")
print(f"{encode_s(8, 10, 2, 0b010, 0b0100011):#010x}")
`,
    tests: py`
def h(value):
    return f"{value:#010x}"

@test("encode_r: add와 sub")
def _():
    got = encode_r(0, 12, 11, 0, 10, 0b0110011)
    assert h(got) == "0x00c58533", f"add a0, a1, a2의 결과: {h(got)}"
    got = encode_r(0b0100000, 12, 11, 0, 10, 0b0110011)
    assert h(got) == "0x40c58533", f"sub a0, a1, a2의 결과: {h(got)}"

@test("encode_r: 모든 필드가 자기 위치에 들어간다")
def _():
    got = encode_r(0b1111111, 0, 31, 0, 31, 0)
    assert f"{got:032b}" == "11111110000011111000111110000000", f"결과: {got:032b}"
    got = encode_r(0, 31, 0, 0b111, 0, 0b1111111)
    assert f"{got:032b}" == "00000001111100000111000001111111", f"결과: {got:032b}"

@test("encode_i: 양수와 음수 즉시값")
def _():
    got = encode_i(8, 2, 0b010, 10, 0b0000011)
    assert h(got) == "0x00812503", f"lw a0, 8(sp)의 결과: {h(got)}"
    got = encode_i(-5, 11, 0, 10, 0b0010011)
    assert h(got) == "0xffb58513", f"addi a0, a1, -5의 결과: {h(got)}"
    assert h(encode_i(-2048, 0, 0, 5, 0b0010011)) == "0x80000293"

@test("encode_s: 즉시값을 두 곳에 나누어 저장한다")
def _():
    got = encode_s(8, 10, 2, 0b010, 0b0100011)
    assert h(got) == "0x00a12423", f"sw a0, 8(sp)의 결과: {h(got)}"
    got = encode_s(-4, 5, 10, 0b010, 0b0100011)
    assert h(got) == "0xfe552e23", f"sw t0, -4(a0)의 결과: {h(got)}"
    assert h(encode_s(100, 1, 2, 0b010, 0b0100011)) == "0x06112223"
`,
    hints: [
      "필드의 가장 낮은 비트 번호만큼 왼쪽으로 이동한 값을 모두 OR로 합칩니다. rd는 7, funct3은 12, rs1은 15, rs2는 20, funct7은 25번 비트에서 시작합니다.",
      "음수를 그대로 이동하면 결과가 음수가 됩니다. 먼저 `imm & 0xFFF`로 하위 12비트만 남깁니다. S 형식에서는 이렇게 만든 값을 다시 상위 7비트와 하위 5비트로 나눕니다.",
      "`return (funct7 << 25 | rs2 << 20 | rs1 << 15 | funct3 << 12 | rd << 7 | opcode)`를 작성합니다. S 형식은 `imm &= 0xFFF` 뒤에 `(imm >> 5) << 25`와 `(imm & 0x1F) << 7`을 사용합니다.",
    ],
    solution: py`
def encode_r(funct7, rs2, rs1, funct3, rd, opcode):
    return (funct7 << 25 | rs2 << 20 | rs1 << 15
            | funct3 << 12 | rd << 7 | opcode)

def encode_i(imm, rs1, funct3, rd, opcode):
    return ((imm & 0xFFF) << 20 | rs1 << 15
            | funct3 << 12 | rd << 7 | opcode)

def encode_s(imm, rs2, rs1, funct3, opcode):
    imm &= 0xFFF
    return encode_r(imm >> 5, rs2, rs1, funct3, imm & 0x1F, opcode)

print(f"{encode_r(0, 12, 11, 0, 10, 0b0110011):#010x}")
print(f"{encode_i(-5, 11, 0, 10, 0b0010011):#010x}")
print(f"{encode_s(8, 10, 2, 0b010, 0b0100011):#010x}")
`,
  },
  {
    key: "ex2",
    title: "기계어를 어셈블리 코드로 바꾸기",
    prompt: md`
32비트 기계어를 해독해 어셈블리 코드로 바꿉니다. \`add\`, \`sub\`, \`addi\`, \`lw\`, \`sw\`, \`beq\`의 여섯 명령어를 다룹니다.

**1. \`sign_extend(value, bits)\`**: 하위 \`bits\`비트를 부호 있는 정수로 읽은 값을 반환합니다.

**2. \`immediate(word)\`**: 명령어의 즉시값을 반환합니다. opcode로 형식을 정합니다.

- I 형식(\`addi\`, \`lw\`): 31~20번 비트
- S 형식(\`sw\`): 31~25번 비트가 상위 7비트, 11~7번 비트가 하위 5비트
- B 형식(\`beq\`): 즉시값의 12번 비트는 명령어의 31번, 11번 비트는 7번, 10~5번 비트는 30~25번, 4~1번 비트는 11~8번 비트에 있습니다. 0번 비트는 0입니다.

**3. \`disassemble(word)\`**: 명령어를 문자열로 반환합니다. 레지스터는 \`x번호\`로 적습니다.

| 기계어 | 결과 |
| --- | --- |
| \`0x00C58533\` | \`"add x10, x11, x12"\` |
| \`0xFFB58513\` | \`"addi x10, x11, -5"\` |
| \`0x00812503\` | \`"lw x10, 8(x2)"\` |
| \`0x00A12423\` | \`"sw x10, 8(x2)"\` |
| \`0x00B50463\` | \`"beq x10, x11, 8"\` |
`,
    starter: py`
def sign_extend(value, bits):
    # TODO: 최상위 비트가 1이면 음수로 바꿉니다.
    return value

def immediate(word):
    opcode = word & 0x7F
    if opcode in (0b0010011, 0b0000011):       # I 형식
        return sign_extend(word >> 20, 12)
    # TODO: S 형식과 B 형식의 즉시값을 만듭니다.
    return 0

def disassemble(word):
    opcode = word & 0x7F
    rd = (word >> 7) & 31
    rs1 = (word >> 15) & 31
    rs2 = (word >> 20) & 31
    if opcode == 0b0110011:
        name = "sub" if word >> 25 == 0b0100000 else "add"
        return f"{name} x{rd}, x{rs1}, x{rs2}"
    # TODO: 나머지 명령어를 문자열로 바꿉니다.
    return "알 수 없는 명령어"

for word in [0x00C58533, 0xFFB58513, 0x00812503,
             0x00A12423, 0x00B50463]:
    print(f"{word:#010x}", disassemble(word))
`,
    tests: py`
@test("sign_extend: 부호 비트를 확인한다")
def _():
    for value, bits, want in [(5, 12, 5), (0xFFB, 12, -5), (0x800, 12, -2048), (0x7FF, 12, 2047), (0x1FF8, 13, -8)]:
        assert sign_extend(value, bits) == want, f"sign_extend({value:#x}, {bits})의 결과: {sign_extend(value, bits)}"

@test("immediate: I 형식")
def _():
    assert immediate(0xFFB58513) == -5, f"결과: {immediate(0xFFB58513)}"
    assert immediate(0x00812503) == 8

@test("immediate: S 형식")
def _():
    assert immediate(0x00A12423) == 8, f"sw x10, 8(x2)의 결과: {immediate(0x00A12423)}"
    assert immediate(0xFE552E23) == -4, f"sw x5, -4(x10)의 결과: {immediate(0xFE552E23)}"

@test("immediate: B 형식")
def _():
    assert immediate(0x00B50463) == 8, f"앞으로 이동하는 분기의 결과: {immediate(0x00B50463)}"
    assert immediate(0xFEB50EE3) == -4, f"뒤로 이동하는 분기의 결과: {immediate(0xFEB50EE3)}"
    assert immediate(0x7E000FE3) == 4094, f"가장 먼 분기의 결과: {immediate(0x7E000FE3)}"

@test("disassemble: 여섯 명령어")
def _():
    want = {
        0x00C58533: "add x10, x11, x12", 0x40C58533: "sub x10, x11, x12", 0xFFB58513: "addi x10, x11, -5",
        0x00812503: "lw x10, 8(x2)", 0x00A12423: "sw x10, 8(x2)", 0x00B50463: "beq x10, x11, 8",
    }
    for word, text in want.items():
        assert disassemble(word) == text, f"{word:#010x}의 결과: {disassemble(word)}"
`,
    hints: [
      "`sign_extend`에서는 먼저 하위 비트만 남기고, 최상위 비트가 1이면 $2^{bits}$를 뺍니다. S 형식의 즉시값은 `word >> 25`를 왼쪽으로 5비트 이동한 뒤 `(word >> 7) & 31`과 합칩니다.",
      "B 형식은 네 부분을 각자의 비트 번호로 이동해 합칩니다. 12번 비트까지 있으므로 부호 확장은 13비트로 합니다. `sw`와 `beq`에는 rd가 없으므로 rs1과 rs2를 사용합니다.",
      "B 형식은 `(word >> 31) << 12 | ((word >> 7) & 1) << 11 | ((word >> 25) & 63) << 5 | ((word >> 8) & 15) << 1`입니다. `sw`는 `f\"sw x{rs2}, {immediate(word)}(x{rs1})\"`, `beq`는 `f\"beq x{rs1}, x{rs2}, {immediate(word)}\"`로 만듭니다.",
    ],
    solution: py`
def sign_extend(value, bits):
    value &= (1 << bits) - 1
    return value - (1 << bits) if value >> (bits - 1) else value

def immediate(word):
    opcode = word & 0x7F
    if opcode in (0b0010011, 0b0000011):       # I 형식
        return sign_extend(word >> 20, 12)
    if opcode == 0b0100011:                    # S 형식
        return sign_extend((word >> 25) << 5 | ((word >> 7) & 31), 12)
    high = (word >> 31) << 12 | ((word >> 7) & 1) << 11
    return sign_extend(high | ((word >> 25) & 63) << 5
                       | ((word >> 8) & 15) << 1, 13)

def disassemble(word):
    opcode = word & 0x7F
    rd = (word >> 7) & 31
    rs1 = (word >> 15) & 31
    rs2 = (word >> 20) & 31
    if opcode == 0b0110011:
        name = "sub" if word >> 25 == 0b0100000 else "add"
        return f"{name} x{rd}, x{rs1}, x{rs2}"
    imm = immediate(word)
    if opcode == 0b0010011:
        return f"addi x{rd}, x{rs1}, {imm}"
    if opcode == 0b0000011:
        return f"lw x{rd}, {imm}(x{rs1})"
    if opcode == 0b0100011:
        return f"sw x{rs2}, {imm}(x{rs1})"
    if opcode == 0b1100011:
        return f"beq x{rs1}, x{rs2}, {imm}"
    return "알 수 없는 명령어"

for word in [0x00C58533, 0xFFB58513, 0x00812503,
             0x00A12423, 0x00B50463]:
    print(f"{word:#010x}", disassemble(word))
`,
  },
]);
