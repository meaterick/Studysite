import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "즉시값 생성기 만들기",
    prompt: md`
명령어의 32비트에서 즉시값을 구하는 즉시값 생성기를 함수로 작성합니다.

**\`immediate(word)\`**

- 전달받는 값: \`addi\`, \`lw\`, \`sw\`, \`beq\` 가운데 하나를 나타내는 32비트 정수
- 반환하는 값: 부호 확장한 즉시값. 음수일 수 있습니다.

**규칙**: 하위 7비트인 opcode로 형식을 구분하고, 다음 비트를 모읍니다.

| opcode | 형식 | 즉시값의 비트 |
| --- | --- | --- |
| \`0010011\`, \`0000011\` | I | 31~20번 비트가 imm[11:0] |
| \`0100011\` | S | 31~25번 비트가 imm[11:5], 11~7번 비트가 imm[4:0] |
| \`1100011\` | B | 31번이 imm[12], 7번이 imm[11], 30~25번이 imm[10:5], 11~8번이 imm[4:1], imm[0]은 0 |

I 형식과 S 형식은 12비트, B 형식은 13비트의 부호 있는 정수입니다.

| 명령어 | 호출 | 결과 |
| --- | --- | ---: |
| \`addi t0, a1, -2\` | \`immediate(0xFFE58293)\` | $-2$ |
| \`sw a1, 4(a0)\` | \`immediate(0x00B52223)\` | 4 |
| \`beq x0, x0, -20\` | \`immediate(0xFE0006E3)\` | $-20$ |
`,
    starter: py`
def signed(value, bits):
    """하위 bits비트를 부호 있는 정수로 읽습니다."""
    if value >> (bits - 1) & 1:
        return value - (1 << bits)
    return value

def immediate(word):
    opcode = word & 0x7F
    # TODO: 형식에 맞게 비트를 모으고 부호 확장합니다.
    return 0

for word in [0xFFE58293, 0x00852283, 0x00B52223, 0xFE0006E3]:
    print(f"{word:#010x}", immediate(word))
`,
    tests: py`
def i_type(imm, opcode):
    return (imm & 0xFFF) << 20 | 11 << 15 | 5 << 7 | opcode

def s_type(imm):
    imm &= 0xFFF
    return imm >> 5 << 25 | 11 << 20 | 10 << 15 | 2 << 12 | (imm & 31) << 7 | 0b0100011

def b_type(imm):
    imm &= 0x1FFF
    return (imm >> 12) << 31 | (imm >> 5 & 63) << 25 | 6 << 20 | 5 << 15 | (imm >> 1 & 15) << 8 | (imm >> 11 & 1) << 7 | 0b1100011

@test("immediate: 문제에 나온 명령어")
def _():
    got = [immediate(w) for w in (0xFFE58293, 0x00852283, 0x00B52223, 0xFE0006E3)]
    assert got == [-2, 8, 4, -20], f"결과: {got}"

@test("immediate: I 형식의 모든 범위")
def _():
    for imm in (0, 1, 31, 32, 2047, -1, -5, -2048):
        for opcode in (0b0010011, 0b0000011):
            got = immediate(i_type(imm, opcode))
            assert got == imm, f"I 형식 {imm}의 결과: {got}"

@test("immediate: S 형식은 두 필드를 합친다")
def _():
    for imm in (0, 4, 31, 32, 100, 2047, -4, -8, -2048):
        got = immediate(s_type(imm))
        assert got == imm, f"S 형식 {imm}의 결과: {got}"

@test("immediate: B 형식은 13비트이고 0번 비트가 0이다")
def _():
    for imm in (0, 2, 16, 24, 32, 2048, 4094, -2, -12, -2048, -4096):
        got = immediate(b_type(imm))
        assert got == imm, f"B 형식 {imm}의 결과: {got}"
`,
    hints: [
      "opcode를 비교해 세 경우로 나눕니다. 형식마다 필드를 꺼내 자기 위치로 이동하고 OR로 합친 뒤 `signed`를 호출합니다.",
      "B 형식은 네 조각의 순서가 섞여 있습니다. 31번 비트는 12번 자리로, 7번 비트는 11번 자리로 이동합니다. 부호 확장의 비트 수는 13입니다.",
      "S 형식은 `(word >> 25) << 5 | (word >> 7) & 0x1F`입니다. B 형식은 `(word >> 31) << 12 | ((word >> 7) & 1) << 11 | ((word >> 25) & 0x3F) << 5 | ((word >> 8) & 0xF) << 1`입니다.",
    ],
    solution: py`
def signed(value, bits):
    """하위 bits비트를 부호 있는 정수로 읽습니다."""
    if value >> (bits - 1) & 1:
        return value - (1 << bits)
    return value

def immediate(word):
    opcode = word & 0x7F
    if opcode == 0b0100011:
        return signed((word >> 25) << 5 | (word >> 7) & 0x1F, 12)
    if opcode == 0b1100011:
        high = (word >> 31) << 12 | ((word >> 7) & 1) << 11
        return signed(high | ((word >> 25) & 0x3F) << 5
                      | ((word >> 8) & 0xF) << 1, 13)
    return signed(word >> 20, 12)

for word in [0xFFE58293, 0x00852283, 0x00B52223, 0xFE0006E3]:
    print(f"{word:#010x}", immediate(word))
`,
  },
  {
    key: "ex2",
    title: "명령어 하나를 실행하는 클록",
    prompt: md`
단일 사이클 데이터패스가 한 클록 동안 하는 일을 함수로 작성합니다.

**\`clock(state, ins)\`**

- \`state\`: 프로세서의 상태를 저장한 딕셔너리. \`"pc"\`는 정수, \`"x"\`는 레지스터 32개의 리스트, \`"memory"\`는 주소에서 값으로 연결된 딕셔너리입니다.
- \`ins\`: 해독을 마친 명령어. \`"op"\`, \`"rd"\`, \`"rs1"\`, \`"rs2"\`, \`"imm"\`이 들어 있습니다.
- 반환하는 값은 없습니다. \`state\`를 다음 상승 에지의 상태로 바꿉니다.

**규칙**

1. ALU의 둘째 입력은 \`addi\`, \`lw\`, \`sw\`에서 즉시값이고, 나머지에서는 rs2의 값입니다.
2. ALU의 계산은 시작 코드의 \`alu\`가 합니다. \`beq\`에서는 두 값의 차를 구합니다.
3. \`lw\`는 메모리에서 읽은 값을, 계산 명령어는 ALU의 결과를 rd에 씁니다. \`sw\`와 \`beq\`는 레지스터에 쓰지 않습니다.
4. rd가 0이면 쓰지 않습니다. x0은 항상 0입니다.
5. \`beq\`에서 ALU의 결과가 0이면 다음 PC는 \`pc + imm\`입니다. 나머지 경우에는 \`pc + 4\`입니다.
`,
    starter: py`
def alu(op, a, b):
    """명령어에 맞는 계산을 합니다. 주소는 더하고 beq는 뺍니다."""
    if op in ("sub", "beq"):
        return a - b
    if op == "and":
        return a & b
    if op == "or":
        return a | b
    if op == "slt":
        return int(a < b)
    return a + b

def clock(state, ins):
    x, op = state["x"], ins["op"]
    b = x[ins["rs2"]]              # TODO: 둘째 입력을 고릅니다.
    result = alu(op, x[ins["rs1"]], b)
    # TODO: 메모리와 레지스터에 값을 씁니다.
    state["pc"] += 4               # TODO: 다음 PC를 고릅니다.

def ins(op, rd=0, rs1=0, rs2=0, imm=0):
    return {"op": op, "rd": rd, "rs1": rs1,
            "rs2": rs2, "imm": imm}

state = {"pc": 0, "x": [0] * 32,
         "memory": {0x1000: 3, 0x1004: 9}}
state["x"][10] = 0x1000
clock(state, ins("lw", rd=5, rs1=10, imm=4))   # lw t0, 4(a0)
clock(state, ins("addi", rd=5, rs1=5, imm=1))  # addi t0, t0, 1
print(state["pc"], state["x"][5])
`,
    tests: py`
def start(**registers):
    x = [0] * 32
    for name, value in registers.items():
        x[int(name[1:])] = value
    return {"pc": 8, "x": x, "memory": {0x1000: 3, 0x1004: 9, 0x1008: 4}}

def make(op, rd=0, rs1=0, rs2=0, imm=0):
    return {"op": op, "rd": rd, "rs1": rs1,
            "rs2": rs2, "imm": imm}

@test("clock: 계산 명령어는 ALU의 결과를 쓴다")
def _():
    for op, want in (("add", 12), ("sub", 2), ("and", 5), ("or", 7), ("slt", 0)):
        s = start(x11=7, x12=5)
        clock(s, make(op, rd=5, rs1=11, rs2=12, imm=99))
        assert (s["x"][5], s["pc"]) == (want, 12), f"{op}의 결과: {s['x'][5]}, 다음 PC: {s['pc']}"

@test("clock: addi와 lw는 즉시값을 사용한다")
def _():
    s = start(x11=7)
    clock(s, make("addi", rd=11, rs1=11, rs2=30, imm=-2))
    assert s["x"][11] == 5, f"addi a1, a1, -2의 결과: {s['x'][11]}"
    s = start(x10=0x1000)
    clock(s, make("lw", rd=5, rs1=10, imm=8))
    assert s["x"][5] == 4, f"lw t0, 8(a0)의 결과: {s['x'][5]}"

@test("clock: sw는 메모리에만 쓴다")
def _():
    s = start(x10=0x1000, x11=7)
    before = s["x"][:]
    clock(s, make("sw", rs1=10, rs2=11, imm=4))
    assert s["memory"][0x1004] == 7, f"0x1004번지의 값: {s['memory'][0x1004]}"
    assert s["x"] == before, "sw를 실행한 뒤 레지스터가 바뀌었습니다"

@test("clock: beq는 두 값이 같을 때만 분기한다")
def _():
    s = start(x11=7, x12=7)
    clock(s, make("beq", rs1=11, rs2=12, imm=-8))
    assert s["pc"] == 0, f"두 값이 같을 때의 다음 PC: {s['pc']}"
    s = start(x11=7, x12=5)
    clock(s, make("beq", rs1=11, rs2=12, imm=-8))
    assert s["pc"] == 12, f"두 값이 다를 때의 다음 PC: {s['pc']}"

@test("clock: x0에는 쓰지 않는다")
def _():
    s = start(x11=7)
    clock(s, make("addi", rd=0, rs1=11, imm=1))
    assert s["x"][0] == 0, f"x0의 값: {s['x'][0]}"

@test("clock: 배열의 합을 구하는 프로그램")
def _():
    program = [
        make("add", rd=5), make("beq", rs1=11, imm=24), make("lw", rd=6, rs1=10), make("add", rd=5, rs1=5, rs2=6),
        make("addi", rd=10, rs1=10, imm=4), make("addi", rd=11, rs1=11, imm=-1), make("beq", imm=-20), make("sw", rs1=12, rs2=5),
    ]
    s = start(x10=0x1000, x11=3, x12=0x1010)
    s["pc"], count = 0, 0
    while s["pc"] < 32 and count < 100:
        clock(s, program[s["pc"] // 4])
        count += 1
    assert s["memory"].get(0x1010) == 16, f"저장한 합: {s['memory'].get(0x1010)}"
    assert count == 21, f"실행한 명령어의 수: {count}"
`,
    hints: [
      "그림에서 멀티플렉서는 세 개입니다. 함수에서도 값을 고르는 곳이 세 곳입니다. ALU의 둘째 입력, 레지스터에 쓸 값, 다음 PC입니다.",
      "`sw`에서 메모리에 쓰는 값은 ALU의 둘째 입력이 아니라 rs2의 값입니다. 둘째 입력은 즉시값이므로 두 값을 다른 변수에 저장합니다.",
      "`b = ins[\"imm\"] if op in (\"addi\", \"lw\", \"sw\") else value2`로 고릅니다. 쓰기는 `if op == \"sw\": state[\"memory\"][result] = value2`, `elif op != \"beq\" and ins[\"rd\"]: x[ins[\"rd\"]] = state[\"memory\"][result] if op == \"lw\" else result`로 작성합니다.",
    ],
    solution: py`
def alu(op, a, b):
    """명령어에 맞는 계산을 합니다. 주소는 더하고 beq는 뺍니다."""
    if op in ("sub", "beq"):
        return a - b
    if op == "and":
        return a & b
    if op == "or":
        return a | b
    if op == "slt":
        return int(a < b)
    return a + b

def clock(state, ins):
    x, op, memory = state["x"], ins["op"], state["memory"]
    value2 = x[ins["rs2"]]
    b = ins["imm"] if op in ("addi", "lw", "sw") else value2
    result = alu(op, x[ins["rs1"]], b)
    if op == "sw":
        memory[result] = value2
    elif op != "beq" and ins["rd"]:
        x[ins["rd"]] = memory[result] if op == "lw" else result
    state["pc"] += ins["imm"] if op == "beq" and result == 0 else 4

def ins(op, rd=0, rs1=0, rs2=0, imm=0):
    return {"op": op, "rd": rd, "rs1": rs1,
            "rs2": rs2, "imm": imm}

state = {"pc": 0, "x": [0] * 32,
         "memory": {0x1000: 3, 0x1004: 9}}
state["x"][10] = 0x1000
clock(state, ins("lw", rd=5, rs1=10, imm=4))   # lw t0, 4(a0)
clock(state, ins("addi", rd=5, rs1=5, imm=1))  # addi t0, t0, 1
print(state["pc"], state["x"][5])
`,
  },
]);
