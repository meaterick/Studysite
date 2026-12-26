import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "장치에 알맞은 입출력 방법 고르기",
    prompt: md`
1초에 1,000,000,000클록을 실행하는 프로세서에서 세 방법이 사용하는 시간의 비율을 계산합니다. 비율은 1이 100%입니다. 장치는 다음 값을 가진 딕셔너리로 나타냅니다.

- \`rate\`: 데이터를 보내는 동안의 속도(바이트/초)
- \`active\`: 전체 시간 가운데 데이터를 보내는 시간의 비율
- \`chunk\`: 폴링과 인터럽트에서 한 번에 처리하는 바이트 수
- \`block\`: DMA로 한 번에 옮기는 바이트 수

**1. \`shares(device)\`**: 다음 세 비율을 딕셔너리로 반환합니다.

| 키 | 1초에 하는 횟수 | 한 번의 클록 수 |
| --- | --- | ---: |
| \`"폴링"\` | \`rate / chunk\` | 400 |
| \`"인터럽트"\` | \`rate * active / chunk\` | 500 |
| \`"DMA"\` | \`rate * active / block\` | 1500 |

**2. \`choose(device)\`**: 비율이 1을 넘지 않는 방법 가운데 비율이 가장 작은 방법의 이름을 반환합니다. 모두 1을 넘으면 \`None\`을 반환합니다.

**3. \`block_size(device, limit)\`**: DMA의 비율이 \`limit\` 이하가 되는 가장 작은 전송량을 1,024바이트부터 두 배씩 늘리며 찾아 반환합니다.

예를 들어 \`STORAGE\`의 비율은 폴링 1.6, 인터럽트 0.1, DMA 0.0006이므로 \`choose\`의 결과는 \`"DMA"\`입니다.
`,
    starter: py`
CLOCK = 1_000_000_000

def shares(device):
    # TODO: 세 방법의 횟수와 클록 수를 곱하고 CLOCK으로 나눕니다.
    return {"폴링": 0, "인터럽트": 0, "DMA": 0}

def choose(device):
    # TODO: 비율이 1 이하인 방법에서 가장 작은 것을 고릅니다.
    return None

def block_size(device, limit):
    # TODO: 1024부터 두 배씩 늘립니다.
    return 1024

STORAGE = {"rate": 64_000_000, "active": 0.05,
           "chunk": 16, "block": 8000}
print(shares(STORAGE), choose(STORAGE))
print(block_size(STORAGE, 0.001))
`,
    tests: py`
@test("shares: 저장 장치가 시간의 5%만 전송할 때")
def _():
    got = shares({"rate": 64_000_000, "active": 0.05, "chunk": 16, "block": 8000})
    assert approx(got["폴링"], 1.6, 1e-9), f"폴링의 결과: {got['폴링']}"
    assert approx(got["인터럽트"], 0.1, 1e-9), f"인터럽트의 결과: {got['인터럽트']}"
    assert approx(got["DMA"], 0.0006, 1e-9), f"DMA의 결과: {got['DMA']}"

@test("shares: 폴링은 전송하는 비율과 관계없다")
def _():
    device = {"rate": 16_000_000, "active": 1, "chunk": 16, "block": 4000}
    full, idle = shares(device), shares({**device, "active": 0.1})
    assert approx(full["폴링"], idle["폴링"], 1e-9), f"폴링의 결과: {full['폴링']}, {idle['폴링']}"
    assert approx(full["인터럽트"], 10 * idle["인터럽트"], 1e-9), f"인터럽트의 결과: {full['인터럽트']}, {idle['인터럽트']}"

@test("choose: 비율이 가장 작은 방법")
def _():
    got = choose({"rate": 64_000_000, "active": 1, "chunk": 16, "block": 8000})
    assert got == "DMA", f"저장 장치의 결과: {got}"
    got = choose({"rate": 1_000_000, "active": 1, "chunk": 16, "block": 16})
    assert got == "폴링", f"계속 전송하고 DMA의 전송량이 작은 장치의 결과: {got}"
    got = choose({"rate": 1_000_000, "active": 0.1, "chunk": 16, "block": 16})
    assert got == "인터럽트", f"드물게 전송하는 장치의 결과: {got}"

@test("choose: 어느 방법으로도 처리할 수 없으면 None이다")
def _():
    got = choose({"rate": 3_200_000_000, "active": 1, "chunk": 16, "block": 1000})
    assert got is None, f"결과: {got}"

@test("block_size: 조건을 만족하는 가장 작은 전송량")
def _():
    fast = {"rate": 3_200_000_000, "active": 1, "chunk": 16, "block": 1000}
    got = block_size(fast, 0.1)
    assert got == 65536, f"비율이 10% 이하일 때의 결과: {got}"
    got = block_size({"rate": 1000, "active": 1, "chunk": 1, "block": 1000}, 0.5)
    assert got == 1024, f"느린 장치의 결과: {got}"
`,
    hints: [
      "`shares`의 세 값은 모두 `횟수 * 클록 수 / CLOCK`입니다. 폴링의 횟수에만 `active`를 곱하지 않습니다.",
      "`choose`에서는 `usable = {name: s for name, s in shares(device).items() if s <= 1}`로 사용할 수 있는 방법만 남깁니다. 비어 있지 않으면 `min(usable, key=usable.get)`이 비율이 가장 작은 이름입니다.",
      "`block_size`에서는 `{**device, \"block\": block}`으로 전송량만 바꾼 딕셔너리를 만들어 `shares`에 전달할 수 있습니다. 조건을 만족하지 않는 동안 `block *= 2`를 반복합니다.",
    ],
    solution: py`
CLOCK = 1_000_000_000

def shares(device):
    rate, moved = device["rate"], device["rate"] * device["active"]
    return {
        "폴링": rate / device["chunk"] * 400 / CLOCK,
        "인터럽트": moved / device["chunk"] * 500 / CLOCK,
        "DMA": moved / device["block"] * 1500 / CLOCK,
    }

def choose(device):
    usable = {name: s for name, s in shares(device).items() if s <= 1}
    return min(usable, key=usable.get) if usable else None

def block_size(device, limit):
    block = 1024
    while shares({**device, "block": block})["DMA"] > limit:
        block *= 2
    return block

STORAGE = {"rate": 64_000_000, "active": 0.05,
           "chunk": 16, "block": 8000}
print(shares(STORAGE), choose(STORAGE))
print(block_size(STORAGE, 0.001))
`,
  },
  {
    key: "ex2",
    title: "인터럽트 처리기 완성하기",
    prompt: md`
센서가 보낸 값의 개수와 합을 메모리에 기록하는 처리기 \`HANDLER\`를 완성합니다. 주 프로그램 \`MAIN\`은 1부터 \`a1\`까지의 합을 구하며, 처리기가 어느 명령어 뒤에서 실행되어도 결과가 같아야 합니다.

처리기는 다음 일을 합니다.

1. 사용할 레지스터를 모두 스택에 저장합니다. \`sp\`를 16만큼 줄이고 \`0(sp)\`, \`4(sp)\`, \`8(sp)\`에 저장합니다.
2. 센서의 데이터 레지스터 \`0x10000\`번지에서 값을 읽습니다. 값을 읽으면 인터럽트 요청이 취소됩니다.
3. \`0x1100\`번지에 저장된 개수에 1을 더합니다.
4. \`0x1104\`번지에 저장된 합에 읽은 값을 더합니다.
5. 레지스터와 \`sp\`를 원래 값으로 복원하고 \`mret\`을 실행합니다.

처음에 작성된 코드는 2번만 실행합니다. 레지스터를 저장하지 않으므로 주 프로그램의 합도 틀립니다. \`Sensor\`와 \`MAIN\`은 고치지 않습니다.
`,
    starter: py`
from riscv import run

class Sensor:
    # 명령어를 period개 실행할 때마다 값 하나를 준비하고
    # 인터럽트를 요청합니다.
    def __init__(self, values, period):
        self.values, self.period = list(values), period
        self.now, self.data, self.interrupt = 0, 0, False

    def tick(self):
        self.now += 1
        if self.values and self.now % self.period == 0:
            self.data, self.interrupt = self.values.pop(0), True

    def read(self, offset):
        self.interrupt = False
        return self.data

MAIN = """
      li   a0, 0
      li   t0, 1
loop: add  a0, a0, t0
      addi t0, t0, 1
      ble  t0, a1, loop
      j    end
"""

HANDLER = """
isr:
      # TODO: 사용할 레지스터를 스택에 저장합니다.
      li   t0, 0x10000
      lw   t1, 0(t0)       # 센서의 값
      # TODO: 0x1100번지의 개수와 0x1104번지의 합을 고칩니다.
      # TODO: 레지스터와 sp를 복원합니다.
      mret
"""

def simulate(values, period, n=100):
    sensor = Sensor(values, period)
    source = MAIN + HANDLER + "end:"
    return run(source, device=sensor, handler="isr", a1=n)

m = simulate([10, 20, 30], 40)
print("주 프로그램의 합:", m["a0"], "(정답 5050)")
print("센서 값의 개수와 합:", m.words(0x1100, 2),
      "(정답 [3, 60])")
`,
    tests: py`
@test("HANDLER: 센서 값의 개수와 합을 기록한다")
def _():
    m = simulate([10, 20, 30], 40)
    assert m.words(0x1100, 2) == [3, 60], f"개수와 합의 결과: {m.words(0x1100, 2)}"
    m = simulate([5, -8], 60)
    assert m.words(0x1100, 2) == [2, -3], f"음수가 있을 때의 결과: {m.words(0x1100, 2)}"

@test("HANDLER: 어느 위치에서 중단해도 주 프로그램의 합이 같다")
def _():
    for period in range(30, 60):
        got = simulate([1, 2, 3], period)["a0"]
        assert got == 5050, f"명령어 {period}개마다 중단할 때의 합: {got}"

@test("HANDLER: 스택 포인터를 원래 값으로 되돌린다")
def _():
    got = simulate([1, 2, 3], 45)["sp"]
    assert got == 0x8000, f"sp의 결과: {got:#x}"

@test("HANDLER: 센서가 없으면 처리기를 실행하지 않는다")
def _():
    m = simulate([], 40)
    got = (m["a0"], m.interrupts, m.words(0x1100, 2))
    assert got == (5050, 0, [0, 0]), f"합, 인터럽트 횟수, 기록의 결과: {got}"
`,
    hints: [
      "처리기에는 레지스터가 세 개 필요합니다. 하나는 주소, 하나는 센서의 값, 나머지 하나는 메모리에서 읽은 개수나 합을 저장합니다. 세 개를 모두 저장하고 복원해야 합니다.",
      "값을 읽은 뒤 `li t0, 0x1100`으로 주소를 바꾸면 개수는 `0(t0)`, 합은 `4(t0)`에 있습니다. 메모리의 값은 적재, 덧셈, 저장의 세 명령어로 고칩니다.",
      "시작은 `addi sp, sp, -16`, `sw t0, 0(sp)`, `sw t1, 4(sp)`, `sw t2, 8(sp)`이고, 끝은 `lw` 세 개와 `addi sp, sp, 16`, `mret`입니다.",
    ],
    solution: py`
from riscv import run

class Sensor:
    # 명령어를 period개 실행할 때마다 값 하나를 준비하고
    # 인터럽트를 요청합니다.
    def __init__(self, values, period):
        self.values, self.period = list(values), period
        self.now, self.data, self.interrupt = 0, 0, False

    def tick(self):
        self.now += 1
        if self.values and self.now % self.period == 0:
            self.data, self.interrupt = self.values.pop(0), True

    def read(self, offset):
        self.interrupt = False
        return self.data

MAIN = """
      li   a0, 0
      li   t0, 1
loop: add  a0, a0, t0
      addi t0, t0, 1
      ble  t0, a1, loop
      j    end
"""

HANDLER = """
isr:
      addi sp, sp, -16
      sw   t0, 0(sp)
      sw   t1, 4(sp)
      sw   t2, 8(sp)
      li   t0, 0x10000
      lw   t1, 0(t0)       # 센서의 값
      li   t0, 0x1100
      lw   t2, 0(t0)       # 개수
      addi t2, t2, 1
      sw   t2, 0(t0)
      lw   t2, 4(t0)       # 합
      add  t2, t2, t1
      sw   t2, 4(t0)
      lw   t0, 0(sp)
      lw   t1, 4(sp)
      lw   t2, 8(sp)
      addi sp, sp, 16
      mret
"""

def simulate(values, period, n=100):
    sensor = Sensor(values, period)
    source = MAIN + HANDLER + "end:"
    return run(source, device=sensor, handler="isr", a1=n)

m = simulate([10, 20, 30], 40)
print("주 프로그램의 합:", m["a0"], "(정답 5050)")
print("센서 값의 개수와 합:", m.words(0x1100, 2),
      "(정답 [3, 60])")
`,
  },
]);
