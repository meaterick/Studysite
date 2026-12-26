import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "명령어 일곱 개를 실행하는 프로세서",
    prompt: md`
예제 컴퓨터의 모든 명령어를 실행하는 클래스를 완성합니다. 상태는 \`memory\`, \`pc\`, \`ir\`, \`a\`, \`halted\`, \`count\`입니다. \`count\`는 실행한 명령어의 수입니다.

**\`step(self)\`**: 명령어 하나를 인출하고 해독하고 실행합니다.

1. 이미 멈췄으면(\`halted\`가 참) 아무것도 바꾸지 않습니다.
2. 인출: \`ir\`에 명령어를 저장하고 \`pc\`에 1을 더합니다. 이때 \`count\`에도 1을 더합니다.
3. 해독: 상위 4비트와 하위 4비트로 나눕니다.
4. 실행: 다음 표의 동작을 합니다. 덧셈과 뺄셈의 결과는 하위 8비트만 남깁니다.

| 연산 코드 | 명령어 | 동작 |
| ---: | --- | --- |
| 0 | \`HALT\` | \`halted\`를 참으로 바꾼다 |
| 1 | \`LOAD n\` | \`a\`에 $M[n]$을 저장한다 |
| 2 | \`ADD n\` | \`a\`에 $M[n]$을 더한다 |
| 3 | \`SUB n\` | \`a\`에서 $M[n]$을 뺀다 |
| 4 | \`STORE n\` | $M[n]$에 \`a\`를 저장한다 |
| 5 | \`JUMP n\` | \`pc\`에 \`n\`을 저장한다 |
| 6 | \`JZERO n\` | \`a\`가 0이면 \`pc\`에 \`n\`을 저장한다 |

**\`run(self, limit=1000)\`**: 멈출 때까지 \`step\`을 반복합니다. 명령어를 \`limit\`개 실행해도 멈추지 않으면 \`RuntimeError\`를 발생시킵니다.
`,
    starter: py`
class TinyCPU:
    def __init__(self, memory):
        self.memory = list(memory)
        self.pc = 0
        self.ir = 0
        self.a = 0
        self.halted = False
        self.count = 0

    def step(self):
        # TODO: 멈춘 상태이면 바로 끝냅니다.
        # TODO: 인출, 해독, 실행을 차례로 처리합니다.
        self.halted = True

    def run(self, limit=1000):
        # TODO: 멈출 때까지 반복하고, limit개를 넘으면
        # RuntimeError를 발생시킵니다.
        self.step()

# 3 + 2 + 1을 구하는 프로그램
code = [0x1D, 0x68, 0x2E, 0x4E, 0x1D, 0x3F, 0x4D, 0x51, 0x00]
cpu = TinyCPU(code + [0] * 4 + [3, 0, 1])
cpu.run()
print("합:", cpu.memory[14], "실행한 명령어:", cpu.count)
`,
    tests: py`
LOOP = [0x1D, 0x68, 0x2E, 0x4E, 0x1D, 0x3F, 0x4D, 0x51, 0x00, 0, 0, 0, 0]

@test("step: 인출한 뒤 PC와 IR이 바뀐다")
def _():
    cpu = TinyCPU([0x1D, 0] + [0] * 11 + [5, 0, 0])
    cpu.step()
    assert (cpu.pc, cpu.ir, cpu.a, cpu.count) == (1, 0x1D, 5, 1), f"PC={cpu.pc} IR={cpu.ir} A={cpu.a} count={cpu.count}"

@test("step: 덧셈, 뺄셈, 저장은 하위 8비트를 사용한다")
def _():
    cpu = TinyCPU([0x1D, 0x2E, 0x4F, 0x3E, 0x3E, 0] + [0] * 7 + [250, 10, 0])
    for _ in range(3):
        cpu.step()
    assert cpu.a == 4 and cpu.memory[15] == 4, f"250 + 10의 결과: {cpu.a}"
    cpu.step()
    assert cpu.a == 250, f"4 - 10의 결과: {cpu.a}"

@test("step: 조건부 분기는 A가 0일 때만 PC를 바꾼다")
def _():
    taken = TinyCPU([0x65] + [0] * 15)
    taken.step()
    assert taken.pc == 5, f"A가 0일 때의 PC: {taken.pc}"
    other = TinyCPU([0x65] + [0] * 15)
    other.a = 2
    other.step()
    assert other.pc == 1, f"A가 2일 때의 PC: {other.pc}"

@test("run: 반복하는 프로그램의 결과와 명령어 수")
def _():
    cpu = TinyCPU(LOOP + [3, 0, 1])
    cpu.run()
    assert (cpu.memory[14], cpu.count, cpu.halted) == (6, 24, True), f"합 {cpu.memory[14]}, 명령어 {cpu.count}개"
    big = TinyCPU(LOOP + [10, 0, 1])
    big.run()
    assert big.memory[14] == 55 and big.count == 73, f"합 {big.memory[14]}, 명령어 {big.count}개"

@test("run: 멈추지 않는 프로그램에서 오류를 발생시킨다")
def _():
    try:
        TinyCPU([0x50] + [0] * 15).run(limit=50)
    except RuntimeError:
        return
    raise AssertionError("JUMP 0을 반복하면 RuntimeError가 발생해야 합니다")

@test("step: 멈춘 뒤에는 상태가 바뀌지 않는다")
def _():
    cpu = TinyCPU([0] * 16)
    cpu.step()
    before = (cpu.pc, cpu.count)
    cpu.step()
    assert (cpu.pc, cpu.count) == before, f"멈춘 뒤의 PC와 명령어 수: {(cpu.pc, cpu.count)}"
`,
    hints: [
      "본문의 코드를 `step`으로 옮기고 빠진 명령어 세 개를 추가합니다. 변수 대신 `self.pc`, `self.a`를 사용합니다.",
      "분기 명령어는 인출 단계에서 1을 더한 PC를 다시 바꿉니다. 인출보다 먼저 실행하면 결과가 달라집니다. 뺄셈의 결과가 음수이면 `& 255`로 하위 8비트만 남깁니다.",
      "`run`은 `while not self.halted:` 안에서 `if self.count >= limit: raise RuntimeError(\"멈추지 않습니다\")`를 확인한 뒤 `self.step()`을 실행합니다. 연산 코드 6은 `elif op == 6 and self.a == 0: self.pc = n`으로 처리합니다.",
    ],
    solution: py`
class TinyCPU:
    def __init__(self, memory):
        self.memory = list(memory)
        self.pc = 0
        self.ir = 0
        self.a = 0
        self.halted = False
        self.count = 0

    def step(self):
        if self.halted:
            return
        self.ir = self.memory[self.pc]
        self.pc += 1
        self.count += 1
        op, n = self.ir >> 4, self.ir & 15
        if op == 0:
            self.halted = True
        elif op == 1:
            self.a = self.memory[n]
        elif op == 2:
            self.a = (self.a + self.memory[n]) & 255
        elif op == 3:
            self.a = (self.a - self.memory[n]) & 255
        elif op == 4:
            self.memory[n] = self.a
        elif op == 5:
            self.pc = n
        elif op == 6 and self.a == 0:
            self.pc = n

    def run(self, limit=1000):
        while not self.halted:
            if self.count >= limit:
                raise RuntimeError("멈추지 않습니다")
            self.step()

# 3 + 2 + 1을 구하는 프로그램
code = [0x1D, 0x68, 0x2E, 0x4E, 0x1D, 0x3F, 0x4D, 0x51, 0x00]
cpu = TinyCPU(code + [0] * 4 + [3, 0, 1])
cpu.run()
print("합:", cpu.memory[14], "실행한 명령어:", cpu.count)
`,
  },
  {
    key: "ex2",
    title: "덧셈만으로 곱셈하는 프로그램 작성",
    prompt: md`
예제 컴퓨터에는 곱셈 명령어가 없습니다. 덧셈을 반복해 $x \times y$를 구하는 프로그램을 어셈블리어로 작성합니다. 시작 코드의 \`multiply(x, y)\`가 이 프로그램을 메모리에 저장하고 실행합니다.

데이터의 위치는 다음과 같이 정해져 있습니다.

| 주소 | 내용 |
| ---: | --- |
| 12 | $x$ |
| 13 | $y$(남은 반복 횟수) |
| 14 | 결과. 처음 값은 0입니다 |
| 15 | 상수 1 |

\`PROGRAM\` 리스트에 명령어를 순서대로 적습니다. 리스트의 위치가 메모리 주소입니다. 명령어는 12개까지 사용할 수 있습니다. 다음 순서로 작성합니다.

1. 13번 주소의 값을 읽습니다. 0이면 \`HALT\`가 있는 주소로 이동합니다.
2. 1을 빼서 13번 주소에 저장합니다.
3. 14번 주소의 값에 $x$를 더해 다시 14번 주소에 저장합니다.
4. 처음으로 돌아가 반복합니다.

\`multiply(6, 7)\`은 42를 반환해야 합니다. 결과가 255보다 큰 경우는 확인하지 않습니다.
`,
    starter: py`
NAMES = ["HALT", "LOAD", "ADD", "SUB",
         "STORE", "JUMP", "JZERO"]

PROGRAM = [
    "LOAD 13",
    # TODO: 나머지 명령어를 작성합니다.
    "HALT",
]

def assemble(lines):
    words = []
    for line in lines:
        name, *rest = line.split()
        address = int(rest[0]) if rest else 0
        words.append(NAMES.index(name) << 4 | address)
    return words

def multiply(x, y):
    code = assemble(PROGRAM)
    memory = code + [0] * (12 - len(code)) + [x, y, 0, 1]
    pc = a = count = 0
    while True:
        op, n = memory[pc] >> 4, memory[pc] & 15
        pc, count = pc + 1, count + 1
        if op == 0:
            return memory[14]
        if op == 1:
            a = memory[n]
        elif op == 2:
            a = (a + memory[n]) & 255
        elif op == 3:
            a = (a - memory[n]) & 255
        elif op == 4:
            memory[n] = a
        elif op == 5 or (op == 6 and a == 0):
            pc = n
        if count > 5000:
            raise RuntimeError("프로그램이 멈추지 않습니다")

print("6 x 7 =", multiply(6, 7))
`,
    tests: py`
@test("PROGRAM: 명령어를 12개까지 사용한다")
def _():
    assert len(PROGRAM) <= 12, f"명령어의 수: {len(PROGRAM)}"

@test("PROGRAM: 반복 횟수가 0이면 결과가 0이다")
def _():
    assert multiply(9, 0) == 0, f"9 x 0의 결과: {multiply(9, 0)}"

@test("PROGRAM: 한 번만 더하는 경우")
def _():
    assert multiply(9, 1) == 9, f"9 x 1의 결과: {multiply(9, 1)}"

@test("PROGRAM: 여러 번 더하는 경우")
def _():
    for x, y in [(6, 7), (7, 6), (15, 17), (0, 5), (1, 200)]:
        assert multiply(x, y) == x * y, f"{x} x {y}의 결과: {multiply(x, y)}"
`,
    hints: [
      "반복문의 구조를 먼저 정합니다. 조건 확인, 횟수 줄이기, 더하기, 처음으로 이동의 순서입니다. 각 명령어의 주소를 옆에 적어 두면 이동할 위치를 정하기 쉽습니다.",
      "`SUB 15`로 1을 뺀 결과는 `A`에만 있으므로 `STORE 13`으로 저장해야 합니다. 더할 때는 `LOAD 14`로 지금까지의 결과를 읽은 뒤 `ADD 12`를 실행합니다.",
      "0번부터 `LOAD 13`, `JZERO 8`, `SUB 15`, `STORE 13`, `LOAD 14`, `ADD 12`, `STORE 14`, `JUMP 0`, `HALT`입니다. `HALT`의 주소가 8이므로 `JZERO 8`입니다.",
    ],
    solution: py`
NAMES = ["HALT", "LOAD", "ADD", "SUB",
         "STORE", "JUMP", "JZERO"]

PROGRAM = [
    "LOAD 13",
    "JZERO 8",
    "SUB 15",
    "STORE 13",
    "LOAD 14",
    "ADD 12",
    "STORE 14",
    "JUMP 0",
    "HALT",
]

def assemble(lines):
    words = []
    for line in lines:
        name, *rest = line.split()
        address = int(rest[0]) if rest else 0
        words.append(NAMES.index(name) << 4 | address)
    return words

def multiply(x, y):
    code = assemble(PROGRAM)
    memory = code + [0] * (12 - len(code)) + [x, y, 0, 1]
    pc = a = count = 0
    while True:
        op, n = memory[pc] >> 4, memory[pc] & 15
        pc, count = pc + 1, count + 1
        if op == 0:
            return memory[14]
        if op == 1:
            a = memory[n]
        elif op == 2:
            a = (a + memory[n]) & 255
        elif op == 3:
            a = (a - memory[n]) & 255
        elif op == 4:
            memory[n] = a
        elif op == 5 or (op == 6 and a == 0):
            pc = n
        if count > 5000:
            raise RuntimeError("프로그램이 멈추지 않습니다")

print("6 x 7 =", multiply(6, 7))
`,
  },
]);
