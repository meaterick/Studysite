import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "버스의 전송 시간과 대역폭",
    prompt: md`
버스트 전송 한 번에 보낼 수 있는 데이터의 양에는 상한이 있습니다. 상한보다 많은 데이터는 여러 번으로 나누어 보냅니다. 버스는 한 클록에 \`width\`바이트를 보내고, 전송마다 주소에 1클록, 대기에 \`wait\`클록이 걸립니다.

**1. \`bus_clocks(size, width, wait, burst)\`**: \`size\`바이트를 읽는 데 걸리는 클록 수를 반환합니다. \`burst\`는 전송 한 번에 보낼 수 있는 최대 횟수, 곧 데이터를 보내는 클록 수의 상한입니다.

- 데이터를 보내는 데 필요한 클록 수는 \`size\`를 \`width\`로 나누어 올림한 값입니다.
- 전송 횟수는 이 값을 \`burst\`로 나누어 올림한 값입니다.
- 전체는 전송 횟수 $\times$ (1 + 대기) + 데이터를 보내는 클록 수입니다.

**2. \`bandwidth(size, width, wait, burst, mhz)\`**: 대역폭을 MB/s 단위로 반환합니다. 보낸 바이트 수를 클록 수로 나누고 \`mhz\`를 곱합니다.

**3. \`shortest_burst(target, size, width, wait, mhz)\`**: 대역폭이 \`target\` MB/s 이상이 되는 가장 작은 \`burst\`를 1, 2, 4, 8, …, 256에서 찾아 반환합니다. 없으면 \`None\`을 반환합니다.

| 호출 | 결과 |
| --- | --- |
| \`bus_clocks(16, 4, 8, 1)\` | 40 |
| \`bus_clocks(16, 4, 8, 4)\` | 13 |
| \`bus_clocks(64, 4, 8, 8)\` | 34 |
| \`bandwidth(64, 4, 8, 16, 100)\` | 256.0 |
`,
    starter: py`
def bus_clocks(size, width, wait, burst):
    # TODO: 데이터를 보내는 클록 수와 전송 횟수를 올림해 구합니다.
    return 0

def bandwidth(size, width, wait, burst, mhz):
    # TODO: 1클록에 보낸 평균 바이트 수에 mhz를 곱합니다.
    return 0

def shortest_burst(target, size, width, wait, mhz):
    # TODO: 1부터 두 배씩 늘리며 조건을 만족하는 값을 찾습니다.
    return None

print(bus_clocks(16, 4, 8, 1), bus_clocks(16, 4, 8, 4))
print(shortest_burst(200, 64, 4, 8, 100))
`,
    tests: py`
@test("bus_clocks: 한 번에 하나씩 보내면 매번 주소를 보낸다")
def _():
    got = bus_clocks(16, 4, 8, 1)
    assert got == 40, f"결과: {got}"

@test("bus_clocks: 상한보다 많은 데이터는 나누어 보낸다")
def _():
    assert bus_clocks(16, 4, 8, 4) == 13, f"전송 한 번의 결과: {bus_clocks(16, 4, 8, 4)}"
    assert bus_clocks(64, 4, 8, 8) == 34, f"전송 두 번의 결과: {bus_clocks(64, 4, 8, 8)}"

@test("bus_clocks: 나누어떨어지지 않으면 올림한다")
def _():
    got = bus_clocks(18, 4, 2, 2)
    assert got == 14, f"18바이트의 결과: {got}"
    got = bus_clocks(3, 8, 5, 4)
    assert got == 7, f"3바이트의 결과: {got}"

@test("bandwidth: MB/s 단위의 대역폭")
def _():
    got = bandwidth(64, 4, 8, 16, 100)
    assert approx(got, 256, 1e-9), f"결과: {got}"
    got = bandwidth(64, 8, 8, 16, 200)
    assert approx(got, 64 / 17 * 200, 1e-9), f"폭 8바이트의 결과: {got}"

@test("shortest_burst: 조건을 만족하는 가장 작은 값")
def _():
    got = shortest_burst(200, 64, 4, 8, 100)
    assert got == 16, f"결과: {got}"
    got = shortest_burst(40, 64, 4, 8, 100)
    assert got == 1, f"목표가 40 MB/s일 때의 결과: {got}"

@test("shortest_burst: 최대 속도를 넘는 목표는 None이다")
def _():
    got = shortest_burst(400, 4096, 4, 8, 100)
    assert got is None, f"결과: {got}"
`,
    hints: [
      "양의 정수 `a`를 `b`로 나누어 올림한 값은 `(a + b - 1) // b`입니다. 데이터를 보내는 클록 수에 한 번, 전송 횟수에 한 번 사용합니다.",
      "대기 시간은 전송마다 한 번씩만 더합니다. 데이터를 보내는 클록 수에는 곱하지 않습니다.",
      "`shortest_burst`는 `for burst in [1, 2, 4, 8, 16, 32, 64, 128, 256]:`으로 반복하면서 `bandwidth(...) >= target`이면 바로 반환합니다.",
    ],
    solution: py`
def bus_clocks(size, width, wait, burst):
    # beats: 데이터를 보내는 클록 수, transfers: 주소를 보내는 횟수
    beats = (size + width - 1) // width
    transfers = (beats + burst - 1) // burst
    return transfers * (1 + wait) + beats

def bandwidth(size, width, wait, burst, mhz):
    return size / bus_clocks(size, width, wait, burst) * mhz

def shortest_burst(target, size, width, wait, mhz):
    for burst in [1, 2, 4, 8, 16, 32, 64, 128, 256]:
        if bandwidth(size, width, wait, burst, mhz) >= target:
            return burst
    return None

print(bus_clocks(16, 4, 8, 1), bus_clocks(16, 4, 8, 4))
print(shortest_burst(200, 64, 4, 8, 100))
`,
  },
  {
    key: "ex2",
    title: "입력한 글자를 화면에 출력하기",
    prompt: md`
키보드에서 읽은 글자를 화면에 출력하는 RISC-V 프로그램 \`ECHO\`를 완성합니다. \`Terminal\` 클래스는 키보드와 화면을 나타내며, 장치 레지스터는 네 개입니다.

| 주소 | 장치 레지스터 | 값 |
| --- | --- | --- |
| \`0x10000\` | 키보드 상태 | 읽지 않은 글자가 있으면 1 |
| \`0x10004\` | 키보드 데이터 | 입력한 글자의 문자 코드 |
| \`0x10008\` | 화면 상태 | 새 글자를 받을 수 있으면 1 |
| \`0x1000C\` | 화면 데이터 | 출력할 글자의 문자 코드 |

프로그램은 다음 순서로 동작해야 합니다.

1. 키보드 상태가 1이 될 때까지 확인한 뒤 키보드 데이터를 읽습니다. 데이터를 읽으면 키보드 상태는 0으로 바뀝니다.
2. 읽은 글자가 줄바꿈(문자 코드 10)이면 \`done\`으로 이동해 끝냅니다. 줄바꿈은 출력하지 않습니다.
3. 화면 상태가 1이 될 때까지 확인한 뒤 화면 데이터에 글자를 씁니다.
4. 출력한 글자의 수를 \`a0\`에 더하고 1번부터 반복합니다.

키보드 상태를 확인하지 않고 데이터를 읽으면 0이 나오고, 화면 상태를 확인하지 않고 쓰면 글자가 출력되지 않습니다. \`Terminal\`의 코드는 고치지 않습니다.
`,
    starter: py`
from riscv import run

class Terminal:
    # gap: 글자가 도착하는 간격(명령어의 수)
    # delay: 글자 하나를 출력하는 시간(명령어의 수)
    def __init__(self, typed, gap, delay):
        self.typed = list(typed)
        self.gap, self.delay = gap, delay
        self.now = self.busy = 0
        self.key, self.screen = None, ""

    def tick(self):
        self.now += 1
        self.busy = max(0, self.busy - 1)
        if (self.key is None and self.typed
                and self.now >= self.gap):
            self.key, self.now = ord(self.typed.pop(0)), 0

    def read(self, offset):
        if offset == 0:
            return int(self.key is not None)
        if offset == 4:
            key, self.key = self.key, None
            return key or 0
        return int(self.busy == 0) if offset == 8 else 0

    def write(self, offset, value):
        if offset == 12 and self.busy == 0:
            self.screen += chr(value)
            self.busy = self.delay

ECHO = """
      li   s0, 0x10000    # 장치의 첫 주소
      li   a0, 0          # 출력한 글자의 수
      li   s1, 10         # 줄바꿈의 문자 코드
key:
      # TODO: 키보드 상태가 1이 될 때까지 확인합니다.
      lw   t0, 4(s0)      # 키보드 데이터
      beq  t0, s1, done
screen:
      # TODO: 화면 상태가 1이 될 때까지 확인하고 글자를 씁니다.
      addi a0, a0, 1
      j    done           # TODO: 다음 글자를 읽도록 고칩니다.
done:
"""

terminal = Terminal("hello" + chr(10), gap=20, delay=8)
m = run(ECHO, device=terminal)
print(terminal.screen, m["a0"])
`,
    tests: py`
def echo(text, gap, delay):
    terminal = Terminal(text + chr(10), gap, delay)
    m = run(ECHO, device=terminal, limit=50_000)
    return terminal.screen, m["a0"]

@test("ECHO: 입력한 글자를 모두 출력한다")
def _():
    got = echo("hello", 20, 8)
    assert got == ("hello", 5), f"화면과 a0의 결과: {got}"

@test("ECHO: 글자가 늦게 도착하면 기다린다")
def _():
    got = echo("slow", 200, 3)
    assert got == ("slow", 4), f"화면과 a0의 결과: {got}"

@test("ECHO: 출력이 느려도 글자를 잃지 않는다")
def _():
    got = echo("printer", 1, 90)
    assert got == ("printer", 7), f"화면과 a0의 결과: {got}"

@test("ECHO: 줄바꿈만 입력하면 아무것도 출력하지 않는다")
def _():
    got = echo("", 15, 5)
    assert got == ("", 0), f"화면과 a0의 결과: {got}"
`,
    hints: [
      "상태 확인은 두 명령어로 이루어진 반복문입니다. 본문의 `wait: lw t1, 0(s0)`과 `beqz t1, wait`를 참고하십시오.",
      "키보드 상태는 `0(s0)`, 화면 상태는 `8(s0)`, 화면 데이터는 `12(s0)`입니다. 상태를 읽는 레지스터는 글자가 들어 있는 `t0`과 달라야 합니다.",
      "`key:` 아래에 `lw t1, 0(s0)`과 `beqz t1, key`, `screen:` 아래에 `lw t1, 8(s0)`, `beqz t1, screen`, `sw t0, 12(s0)`을 쓰고, 마지막 `j done`을 `j key`로 바꿉니다.",
    ],
    solution: py`
from riscv import run

class Terminal:
    # gap: 글자가 도착하는 간격(명령어의 수)
    # delay: 글자 하나를 출력하는 시간(명령어의 수)
    def __init__(self, typed, gap, delay):
        self.typed = list(typed)
        self.gap, self.delay = gap, delay
        self.now = self.busy = 0
        self.key, self.screen = None, ""

    def tick(self):
        self.now += 1
        self.busy = max(0, self.busy - 1)
        if (self.key is None and self.typed
                and self.now >= self.gap):
            self.key, self.now = ord(self.typed.pop(0)), 0

    def read(self, offset):
        if offset == 0:
            return int(self.key is not None)
        if offset == 4:
            key, self.key = self.key, None
            return key or 0
        return int(self.busy == 0) if offset == 8 else 0

    def write(self, offset, value):
        if offset == 12 and self.busy == 0:
            self.screen += chr(value)
            self.busy = self.delay

ECHO = """
      li   s0, 0x10000    # 장치의 첫 주소
      li   a0, 0          # 출력한 글자의 수
      li   s1, 10         # 줄바꿈의 문자 코드
key:  lw   t1, 0(s0)      # 키보드 상태
      beqz t1, key
      lw   t0, 4(s0)      # 키보드 데이터
      beq  t0, s1, done
screen:
      lw   t1, 8(s0)      # 화면 상태
      beqz t1, screen
      sw   t0, 12(s0)     # 화면 데이터
      addi a0, a0, 1
      j    key
done:
"""

terminal = Terminal("hello" + chr(10), gap=20, delay=8)
m = run(ECHO, device=terminal)
print(terminal.screen, m["a0"])
`,
  },
]);
