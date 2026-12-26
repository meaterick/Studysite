import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "예제 컴퓨터의 어셈블러",
    prompt: md`
어셈블리어로 적은 프로그램을 기계어로 바꾸고, 기계어를 다시 어셈블리어로 바꾸는 함수를 만듭니다. 명령어의 형식은 본문의 표와 같습니다. 상위 4비트가 연산 코드이고 하위 4비트가 주소입니다.

**1. \`assemble(lines)\`**

- 전달받는 값: \`"LOAD 13"\`이나 \`"HALT"\` 같은 문자열의 리스트
- 반환하는 값: 8비트 정수의 리스트
- \`HALT\`처럼 주소를 적지 않은 명령어의 하위 4비트는 0입니다.

**2. \`disassemble(word)\`**

- 전달받는 값: 8비트 정수 하나
- 반환하는 값: 명령어를 나타내는 문자열. \`HALT\`는 주소 없이 \`"HALT"\`로 적습니다.
- 표에 없는 연산 코드(7 이상)이면 \`"?"\`를 반환합니다.

| 호출 | 결과 |
| --- | --- |
| \`assemble(["LOAD 13", "HALT"])\` | \`[29, 0]\` |
| \`disassemble(46)\` | \`"ADD 14"\` |
| \`disassemble(0b11110000)\` | \`"?"\` |

\`"LOAD 13".split()\`은 공백을 기준으로 나눈 리스트 \`["LOAD", "13"]\`을 반환합니다.
`,
    starter: py`
NAMES = ["HALT", "LOAD", "ADD", "SUB",
         "STORE", "JUMP", "JZERO"]

def assemble(lines):
    words = []
    for line in lines:
        parts = line.split()
        # TODO: 연산 코드와 주소를 합쳐 8비트 정수를 만듭니다.
        words.append(0)
    return words

def disassemble(word):
    # TODO: 상위 4비트와 하위 4비트로 나누어 문자열을 만듭니다.
    return "?"

program = ["LOAD 13", "ADD 14", "STORE 15", "HALT"]
for word in assemble(program):
    print(f"{word:08b}", disassemble(word))
`,
    tests: py`
@test("assemble: 5 + 3을 계산하는 프로그램")
def _():
    got = assemble(["LOAD 13", "ADD 14", "STORE 15", "HALT"])
    assert got == [0b00011101, 0b00101110, 0b01001111, 0], f"결과: {got}"

@test("assemble: 모든 명령어의 연산 코드")
def _():
    got = assemble(["SUB 1", "JUMP 0", "JZERO 9"])
    assert got == [0b00110001, 0b01010000, 0b01101001], f"결과: {got}"

@test("disassemble: 명령어를 문자열로 바꾼다")
def _():
    assert disassemble(46) == "ADD 14", f"결과: {disassemble(46)}"
    assert disassemble(0b01100010) == "JZERO 2"
    assert disassemble(0) == "HALT"

@test("disassemble: 정해지지 않은 연산 코드는 물음표로 나타낸다")
def _():
    assert disassemble(0b11110000) == "?" and disassemble(0b01110001) == "?"

@test("assemble, disassemble: 두 번 바꾸면 처음과 같다")
def _():
    lines = ["LOAD 15", "SUB 14", "JZERO 6", "STORE 0", "JUMP 1", "HALT"]
    got = [disassemble(w) for w in assemble(lines)]
    assert got == lines, f"결과: {got}"
`,
    hints: [
      "연산 코드는 `NAMES`에서 이름의 위치와 같습니다. `NAMES.index(이름)`으로 구합니다.",
      "주소가 없는 명령어에서는 `parts`의 길이가 1이므로 `parts[1]`을 바로 읽으면 오류가 발생합니다. 연산 코드는 네 자리 위에 있으므로 16을 곱하거나 `<< 4`로 이동합니다.",
      "`operand = int(parts[1]) if len(parts) > 1 else 0`, `words.append(NAMES.index(parts[0]) << 4 | operand)`를 작성합니다. `disassemble`에서는 `opcode, n = word >> 4, word & 15`를 구하고 `opcode >= len(NAMES)`인 경우와 `opcode == 0`인 경우를 먼저 처리합니다.",
    ],
    solution: py`
NAMES = ["HALT", "LOAD", "ADD", "SUB",
         "STORE", "JUMP", "JZERO"]

def assemble(lines):
    words = []
    for line in lines:
        parts = line.split()
        operand = int(parts[1]) if len(parts) > 1 else 0
        words.append(NAMES.index(parts[0]) << 4 | operand)
    return words

def disassemble(word):
    opcode, n = word >> 4, word & 15
    if opcode >= len(NAMES):
        return "?"
    if opcode == 0:
        return "HALT"
    return f"{NAMES[opcode]} {n}"

program = ["LOAD 13", "ADD 14", "STORE 15", "HALT"]
for word in assemble(program):
    print(f"{word:08b}", disassemble(word))
`,
  },
  {
    key: "ex2",
    title: "프로그램을 만드는 프로그램",
    prompt: md`
수의 리스트를 전달받아, 그 합을 구하는 예제 컴퓨터의 프로그램을 만드는 함수 \`build_sum(values)\`를 작성합니다. 명령어도 데이터이므로 이런 프로그램을 만들 수 있습니다.

- 전달받는 값: 0부터 255까지의 정수가 한 개 이상 저장된 리스트
- 반환하는 값: 메모리 전체를 나타내는 길이 16의 리스트

메모리는 다음 규칙으로 채웁니다.

1. 0번 주소부터 명령어를 저장합니다. 첫 값을 \`LOAD\`로 읽고, 나머지 값을 차례로 \`ADD\`로 더한 뒤, \`STORE 15\`와 \`HALT\`를 저장합니다.
2. 명령어 바로 다음 주소부터 \`values\`를 차례로 저장합니다.
3. 나머지는 모두 0입니다. 15번 주소는 결과를 저장할 위치이므로 데이터를 저장하지 않습니다.
4. 값이 많아 데이터가 15번 주소까지 이어지면 \`ValueError\`를 발생시킵니다.

\`build_sum([5, 3])\`의 결과는 다음과 같습니다. 명령어가 네 개이므로 데이터는 4번 주소부터 저장됩니다.

| 주소 | 0 | 1 | 2 | 3 | 4 | 5 | 6~15 |
| --- | --- | --- | --- | --- | ---: | ---: | ---: |
| 내용 | \`LOAD 4\` | \`ADD 5\` | \`STORE 15\` | \`HALT\` | 5 | 3 | 0 |
`,
    starter: py`
NAMES = ["HALT", "LOAD", "ADD", "SUB",
         "STORE", "JUMP", "JZERO"]

def encode(name, operand=0):
    return NAMES.index(name) << 4 | operand

def build_sum(values):
    count = len(values)
    # TODO: 명령어의 수를 구해 데이터의 시작 주소를 정합니다.
    # TODO: 데이터가 15번 주소까지 이어지면 ValueError를
    # 발생시킵니다.
    # TODO: 명령어와 데이터를 저장한 길이 16의 리스트를 만듭니다.
    return [0] * 16

memory = build_sum([5, 3])
print([f"{word:08b}" for word in memory[:6]])
`,
    tests: py`
def _run(memory):
    memory = list(memory)
    a = pc = 0
    for _ in range(100):
        op, n = memory[pc] >> 4, memory[pc] & 15
        pc += 1
        if op == 0:
            return memory
        if op == 1:
            a = memory[n]
        elif op == 2:
            a = (a + memory[n]) & 255
        elif op == 4:
            memory[n] = a
    raise AssertionError("프로그램이 멈추지 않습니다")

@test("build_sum: 값이 두 개인 메모리의 내용")
def _():
    got = build_sum([5, 3])
    assert len(got) == 16, f"길이: {len(got)}"
    assert got[:6] == [0b00010100, 0b00100101, 0b01001111, 0, 5, 3], f"앞의 여섯 워드: {got[:6]}"
    assert got[6:] == [0] * 10

@test("build_sum: 만든 프로그램을 실행하면 합이 저장된다")
def _():
    for values in [[7], [5, 3], [10, 20, 30], [1, 2, 3, 4, 5, 6]]:
        assert _run(build_sum(values))[15] == sum(values), f"{values}의 결과: {_run(build_sum(values))[15]}"

@test("build_sum: 저장할 공간이 부족하면 ValueError를 발생시킨다")
def _():
    try:
        build_sum([1] * 7)
    except ValueError:
        return
    raise AssertionError("값이 일곱 개이면 ValueError가 발생해야 합니다")
`,
    hints: [
      "명령어의 수를 먼저 식으로 구합니다. 값마다 읽거나 더하는 명령어가 하나씩 필요하고, 저장과 정지에 두 개가 더 필요합니다.",
      "값이 `count`개이면 명령어는 `count + 2`개이므로 데이터의 시작 주소도 `count + 2`입니다. 마지막 데이터의 주소는 `2 * count + 1`이고 이 값이 15보다 작아야 합니다.",
      "`start = count + 2`를 구하고 `code = [encode(\"LOAD\" if i == 0 else \"ADD\", start + i) for i in range(count)]`에 `encode(\"STORE\", 15)`와 `encode(\"HALT\")`를 추가합니다. `memory = code + list(values)`를 만든 뒤 `memory + [0] * (16 - len(memory))`를 반환합니다.",
    ],
    solution: py`
NAMES = ["HALT", "LOAD", "ADD", "SUB",
         "STORE", "JUMP", "JZERO"]

def encode(name, operand=0):
    return NAMES.index(name) << 4 | operand

def build_sum(values):
    count = len(values)
    start = count + 2
    if start + count - 1 >= 15:
        raise ValueError("데이터를 저장할 공간이 부족합니다")
    code = [encode("LOAD" if i == 0 else "ADD", start + i)
            for i in range(count)]
    code += [encode("STORE", 15), encode("HALT")]
    memory = code + list(values)
    return memory + [0] * (16 - len(memory))

memory = build_sum([5, 3])
print([f"{word:08b}" for word in memory[:6]])
`,
  },
]);
