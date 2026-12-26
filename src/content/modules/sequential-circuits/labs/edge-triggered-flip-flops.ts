import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "래치 두 개로 플립플롭 만들기",
    prompt: md`
D 래치 두 개를 이어 상승 에지에서 동작하는 플립플롭을 만들고, 구간마다의 출력을 구합니다. 시작 코드의 \`d_latch(d, e, q)\`는 \`e\`가 1이면 \`d\`를, 0이면 저장된 값 \`q\`를 반환합니다.

**\`flip_flop_wave(d_wave, clock)\`**

- 전달받는 값: 데이터와 클록의 파형. 길이가 같은 0과 1의 리스트입니다.
- 반환하는 값: 구간마다의 출력 \`Q\`를 담은 리스트
- 두 래치의 상태 \`m\`과 \`q\`는 0에서 시작합니다.

구간마다 다음 순서로 계산합니다.

1. **둘째 래치**: 활성화 입력은 클록이고 데이터 입력은 첫째 래치에 저장된 \`m\`입니다.
2. **첫째 래치**: 활성화 입력은 클록의 부정이고 데이터 입력은 \`d\`입니다.
3. \`q\`를 기록합니다.

이 순서로 계산하면 출력이 에지 직전까지 저장된 \`m\`으로 정해진다는 것이 코드에 그대로 나타납니다.

| 파형 | 값 |
| --- | --- |
| 클록 | \`[0, 0, 1, 1, 0, 0, 1, 1]\` |
| 데이터 | \`[0, 1, 0, 0, 0, 0, 1, 1]\` |
| 결과 | \`[0, 0, 1, 1, 1, 1, 0, 0]\` |

둘째 상승 에지 직전의 데이터는 0이므로 그 뒤에 데이터가 1이 되어도 출력은 0입니다.
`,
    starter: py`
def d_latch(d, e, q):
    return d if e else q

def flip_flop_wave(d_wave, clock):
    m, q = 0, 0
    result = []
    for d, c in zip(d_wave, clock):
        # TODO: 두 래치의 활성화 입력을 서로 반대로 연결합니다.
        q = d_latch(d, c, q)
        result.append(q)
    return result

clock = [0, 0, 1, 1, 0, 0, 1, 1]
data = [0, 1, 0, 0, 0, 0, 1, 1]
print(flip_flop_wave(data, clock))
`,
    tests: py`
@test("flip_flop_wave: 상승 에지 직전의 값을 저장한다")
def _():
    got = flip_flop_wave([0, 1, 0, 0, 0, 0, 1, 1], [0, 0, 1, 1, 0, 0, 1, 1])
    assert got == [0, 0, 1, 1, 1, 1, 0, 0], f"결과: {got}"

@test("flip_flop_wave: 클록이 1인 동안의 변화는 저장하지 않는다")
def _():
    got = flip_flop_wave([0, 1, 0, 1, 0, 1], [0, 1, 1, 1, 1, 1])
    assert got == [0, 0, 0, 0, 0, 0], f"결과: {got}"

@test("flip_flop_wave: 클록이 바뀌지 않으면 출력도 바뀌지 않는다")
def _():
    assert flip_flop_wave([1, 0, 1, 1], [0, 0, 0, 0]) == [0, 0, 0, 0]

@test("flip_flop_wave: 한 주기에 최대 한 번만 바뀐다")
def _():
    clock = [0, 1] * 8
    data = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1]
    got = flip_flop_wave(data, clock)
    want, q = [], 0
    for i in range(16):
        if clock[i]:
            q = data[i - 1]
        want.append(q)
    assert got == want, f"결과: {got}"
`,
    hints: [
      "한 구간에서 두 래치를 모두 계산합니다. 활성화 입력이 서로 반대이므로 한쪽은 새 값을 받고 다른 쪽은 값을 유지합니다.",
      "첫째 래치를 먼저 계산해도 되는지 확인합니다. 클록이 1이면 첫째 래치는 값을 유지하므로 결과가 같지만, 순서를 고정해 두면 에지 직전의 값을 사용한다는 뜻이 분명합니다. 시작 코드처럼 `q`에 `d`를 바로 넣으면 래치가 됩니다.",
      "`q = d_latch(m, c, q)`와 `m = d_latch(d, 1 - c, m)`을 차례로 작성합니다.",
    ],
    solution: py`
def d_latch(d, e, q):
    return d if e else q

def flip_flop_wave(d_wave, clock):
    m, q = 0, 0
    result = []
    for d, c in zip(d_wave, clock):
        q = d_latch(m, c, q)
        m = d_latch(d, 1 - c, m)
        result.append(q)
    return result

clock = [0, 0, 1, 1, 0, 0, 1, 1]
data = [0, 1, 0, 0, 0, 0, 1, 1]
print(flip_flop_wave(data, clock))
`,
  },
  {
    key: "ex2",
    title: "신호가 1로 바뀐 순간 찾기",
    prompt: md`
단추를 누르고 있는 동안 신호는 여러 클록에 걸쳐 1입니다. 누른 횟수를 세려면 신호가 0에서 1로 바뀐 클록에서만 1을 출력하는 회로가 필요합니다. 플립플롭으로 바로 전 클록의 값을 저장하면 만들 수 있습니다.

**1. \`FlipFlop\` 클래스의 \`tick(d, reset)\`**: 상승 에지 한 번을 처리합니다. \`reset\`이 1이면 0을, 아니면 \`d\`를 저장하고 새 출력을 반환합니다. 동기식 초기화입니다.

**2. \`rising_pulses(signal)\`**: 클록마다의 신호를 담은 리스트를 전달받아, 신호가 0에서 1로 바뀐 클록에서만 1인 리스트를 반환합니다.

- 플립플롭 하나에 이전 클록의 신호를 저장합니다. 처음에는 0입니다.
- 출력은 (현재 신호) AND NOT(이전 신호)입니다.
- 출력을 계산한 뒤 \`tick\`으로 현재 신호를 저장합니다.

| 신호 | 결과 |
| --- | --- |
| \`[0, 1, 1, 1, 0, 0, 1, 0]\` | \`[0, 1, 0, 0, 0, 0, 1, 0]\` |
`,
    starter: py`
class FlipFlop:
    def __init__(self):
        self.q = 0

    def tick(self, d, reset=0):
        # TODO: reset과 d에 따라 저장할 값을 정합니다.
        return self.q

def rising_pulses(signal):
    previous = FlipFlop()
    result = []
    for s in signal:
        # TODO: 이전 값과 비교한 뒤 현재 값을 저장합니다.
        result.append(s)
    return result

print(rising_pulses([0, 1, 1, 1, 0, 0, 1, 0]))
`,
    tests: py`
@test("FlipFlop: 입력을 저장하고 출력한다")
def _():
    ff = FlipFlop()
    assert ff.q == 0
    assert ff.tick(1) == 1 and ff.q == 1, f"1을 저장한 뒤의 출력: {ff.q}"
    assert ff.tick(0) == 0 and ff.q == 0

@test("FlipFlop: reset이 1이면 입력과 관계없이 0을 저장한다")
def _():
    ff = FlipFlop()
    ff.tick(1)
    assert ff.tick(1, 1) == 0 and ff.q == 0, f"초기화한 뒤의 출력: {ff.q}"

@test("rising_pulses: 0에서 1로 바뀐 클록에서만 1이다")
def _():
    got = rising_pulses([0, 1, 1, 1, 0, 0, 1, 0])
    assert got == [0, 1, 0, 0, 0, 0, 1, 0], f"결과: {got}"

@test("rising_pulses: 처음부터 1이면 첫 클록에서 1이다")
def _():
    assert rising_pulses([1, 1, 0, 1]) == [1, 0, 0, 1], f"결과: {rising_pulses([1, 1, 0, 1])}"
    assert sum(rising_pulses([1, 1, 1, 1, 1])) == 1
`,
    hints: [
      "`tick`은 저장할 값을 정하고 `self.q`를 바꾼 뒤 반환합니다. `rising_pulses`는 출력 계산과 저장의 순서가 중요합니다.",
      "저장을 먼저 하면 이전 값과 현재 값이 같아져 출력이 언제나 0이 됩니다. `previous.q`를 읽어 출력을 계산한 다음 `tick`을 호출합니다.",
      "`self.q = 0 if reset else d`를 작성합니다. 반복 안에는 `result.append(s & (1 - previous.q))`와 `previous.tick(s)`를 차례로 작성합니다.",
    ],
    solution: py`
class FlipFlop:
    def __init__(self):
        self.q = 0

    def tick(self, d, reset=0):
        self.q = 0 if reset else d
        return self.q

def rising_pulses(signal):
    previous = FlipFlop()
    result = []
    for s in signal:
        result.append(s & (1 - previous.q))
        previous.tick(s)
    return result

print(rising_pulses([0, 1, 1, 1, 0, 0, 1, 0]))
`,
  },
]);
