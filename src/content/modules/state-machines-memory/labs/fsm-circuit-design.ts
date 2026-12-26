import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "무어 기계의 논리식 구하고 검증하기",
    prompt: md`
비트열 101을 찾는 무어 기계를 이진 할당으로 설계합니다. $S_0 = 00$, $S_1 = 01$, $S_2 = 10$, $S_3 = 11$이고 $S_3$에서만 1을 출력합니다. 상태표는 시작 코드의 \`NEXT\`에 있습니다. 종이에 카르노 맵을 그려 식을 구한 뒤 작성합니다.

**1. \`next_logic(q1, q0, x)\`**: \`(D1, D0)\`을 반환합니다. \`&\`, \`|\`, \`1 - v\`만 사용합니다.

**2. \`output_logic(q1, q0)\`**: 출력 \`Z\`를 반환합니다.

**3. \`mismatches(next_table, logic)\`**: 식이 상태표와 다른 조합을 모두 찾아 \`(상태 번호, 입력)\`의 리스트로 반환합니다. 모두 일치하면 빈 리스트입니다. 상태 번호 \`s\`의 두 비트는 \`s >> 1\`과 \`s & 1\`입니다.

| 호출 | 결과 |
| --- | --- |
| \`next_logic(0, 1, 0)\` | \`(1, 0)\` |
| \`output_logic(1, 1)\` | \`1\` |
| \`mismatches(NEXT, next_logic)\` | \`[]\` |
`,
    starter: py`
# NEXT[상태 번호][입력] = 다음 상태 번호
NEXT = [[0, 1], [2, 1], [0, 3], [2, 1]]

def next_logic(q1, q0, x):
    # TODO: 카르노 맵에서 구한 두 식을 작성합니다.
    return 0, 0

def output_logic(q1, q0):
    # TODO
    return 0

def mismatches(next_table, logic):
    wrong = []
    for s, row in enumerate(next_table):
        for x, following in enumerate(row):
            # TODO: 식의 결과를 번호로 바꾸어 비교합니다.
            pass
    return wrong

print(mismatches(NEXT, next_logic))
`,
    tests: py`
@test("next_logic: 여덟 가지 조합의 다음 상태")
def _():
    table = [[0, 1], [2, 1], [0, 3], [2, 1]]
    for s in range(4):
        for x in [0, 1]:
            d1, d0 = next_logic(s >> 1, s & 1, x)
            assert d1 * 2 + d0 == table[s][x], f"상태 {s}, 입력 {x}의 결과: {(d1, d0)}"

@test("output_logic: 마지막 상태에서만 1이다")
def _():
    got = [output_logic(s >> 1, s & 1) for s in range(4)]
    assert got == [0, 0, 0, 1], f"상태 0부터 3까지의 출력: {got}"

@test("mismatches: 올바른 식이면 빈 리스트다")
def _():
    good = lambda q1, q0, x: (q0 & (1 - x) | q1 & (1 - q0) & x, x)
    assert mismatches([[0, 1], [2, 1], [0, 3], [2, 1]], good) == []

@test("mismatches: 다른 조합을 모두 찾는다")
def _():
    simple = lambda q1, q0, x: (q0 & (1 - x), x)
    got = mismatches([[0, 1], [2, 1], [0, 3], [2, 1]], simple)
    assert got == [(2, 1)], f"결과: {got}"
    zero = lambda q1, q0, x: (0, 0)
    assert mismatches([[0, 1], [2, 1], [0, 3], [2, 1]], zero) == [(0, 1), (1, 0), (1, 1), (2, 1), (3, 0), (3, 1)]
`,
    hints: [
      "다음 상태의 높은 비트가 1인 조합과 낮은 비트가 1인 조합을 각각 찾습니다. 높은 비트가 1인 조합은 세 개, 낮은 비트가 1인 조합은 네 개입니다.",
      "낮은 비트는 입력이 1인 네 조합에서만 1이므로 식이 매우 간단합니다. 높은 비트의 세 조합 가운데 두 개만 이웃해 하나로 묶이고, 나머지 하나는 변수 세 개를 모두 사용합니다.",
      "`return q0 & (1 - x) | q1 & (1 - q0) & x, x`와 `return q1 & q0`을 작성합니다. 비교는 `d1, d0 = logic(s >> 1, s & 1, x)`를 계산한 뒤 `if d1 * 2 + d0 != following: wrong.append((s, x))`로 합니다.",
    ],
    solution: py`
# NEXT[상태 번호][입력] = 다음 상태 번호
NEXT = [[0, 1], [2, 1], [0, 3], [2, 1]]

def next_logic(q1, q0, x):
    return q0 & (1 - x) | q1 & (1 - q0) & x, x

def output_logic(q1, q0):
    return q1 & q0

def mismatches(next_table, logic):
    wrong = []
    for s, row in enumerate(next_table):
        for x, following in enumerate(row):
            d1, d0 = logic(s >> 1, s & 1, x)
            if d1 * 2 + d0 != following:
                wrong.append((s, x))
    return wrong

print(mismatches(NEXT, next_logic))
`,
  },
  {
    key: "ex2",
    title: "횡단보도 신호를 상태 기계와 카운터로 제어하기",
    prompt: md`
보행자가 단추를 누르면 신호가 바뀌는 횡단보도의 제어 회로를 만듭니다. 상태 기계가 어느 신호를 켤지 정하고, 카운터가 그 상태에 머문 클록 수를 셉니다.

| 상태 | 차량 신호 | 보행 신호 | 다음 상태로 바뀌는 조건 |
| --- | --- | --- | --- |
| \`"차량"\` | 녹색 | 적색 | 단추가 1이면 \`"황색"\` |
| \`"황색"\` | 황색 | 적색 | 2클록이 지나면 \`"보행"\` |
| \`"보행"\` | 적색 | 녹색 | 4클록이 지나면 \`"차량"\` |

**\`Crossing\` 클래스**

- \`self.state\`는 \`"차량"\`, \`self.count\`는 0에서 시작합니다.
- \`outputs(self)\`: 현재 상태의 \`(차량 신호, 보행 신호)\`를 반환합니다. 시작 코드의 \`LIGHTS\`를 사용합니다.
- \`tick(self, button)\`: 상승 에지 한 번을 처리합니다.
  1. \`"차량"\` 상태에서는 단추가 1이면 \`"황색"\`으로 바꾸고 카운터를 0으로 만듭니다. 단추가 0이면 그대로 있습니다.
  2. \`"황색"\`과 \`"보행"\` 상태에서는 카운터를 1 늘립니다. 카운터가 \`LIMIT\`의 값이 되면 다음 상태로 바꾸고 카운터를 0으로 만듭니다. 이때 단추는 확인하지 않습니다.

단추를 한 번 누르면 상태는 다음과 같이 바뀝니다.

| 클록 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 단추 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 상태 | 차량 | 황색 | 황색 | 보행 | 보행 | 보행 | 보행 | 차량 |
`,
    starter: py`
LIGHTS = {"차량": ("녹색", "적색"), "황색": ("황색", "적색"),
          "보행": ("적색", "녹색")}
LIMIT = {"황색": 2, "보행": 4}
FOLLOWING = {"차량": "황색", "황색": "보행", "보행": "차량"}

class Crossing:
    def __init__(self):
        self.state = "차량"
        self.count = 0

    def outputs(self):
        # TODO
        return ("녹색", "적색")

    def tick(self, button):
        # TODO: 상태와 카운터를 갱신합니다.
        pass

c = Crossing()
for button in [1, 0, 0, 0, 0, 0, 0, 0]:
    print(c.state, c.outputs())
    c.tick(button)
`,
    tests: py`
def states(buttons):
    c = Crossing()
    seen = []
    for b in buttons:
        seen.append(c.state)
        c.tick(b)
    return seen

@test("Crossing: 단추를 누르지 않으면 차량 신호를 유지한다")
def _():
    assert states([0] * 10) == ["차량"] * 10

@test("Crossing: 단추를 한 번 누른 뒤의 상태")
def _():
    got = states([1, 0, 0, 0, 0, 0, 0, 0, 0])
    assert got == ["차량", "황색", "황색", "보행", "보행", "보행", "보행", "차량", "차량"], f"결과: {got}"

@test("Crossing: 단추를 계속 눌러도 머무는 시간은 같다")
def _():
    got = states([1] * 15)
    assert got == (["차량", "황색", "황색"] + ["보행"] * 4) * 2 + ["차량"], f"결과: {got}"

@test("Crossing: 두 신호가 함께 녹색이 되지 않는다")
def _():
    c = Crossing()
    seen = set()
    for i in range(40):
        seen.add((c.state, c.outputs()))
        assert c.outputs() != ("녹색", "녹색")
        c.tick(int(i % 5 == 0))
    assert seen == {("차량", ("녹색", "적색")), ("황색", ("황색", "적색")), ("보행", ("적색", "녹색"))}, f"상태와 출력: {seen}"
`,
    hints: [
      "`tick`을 두 경우로 나눕니다. 첫째는 단추를 확인하는 `\"차량\"` 상태이고, 둘째는 카운터를 사용하는 나머지 두 상태입니다.",
      "카운터를 먼저 늘린 뒤 `LIMIT`과 비교하면 표와 같은 시간이 됩니다. 비교한 뒤에 늘리면 한 클록씩 더 머뭅니다. 상태를 바꿀 때 카운터를 0으로 만들지 않으면 다음 상태가 짧아집니다.",
      "`\"차량\"`이면 `if button: self.state, self.count = \"황색\", 0`을 작성합니다. 아니면 `self.count += 1`을 실행하고, `if self.count == LIMIT[self.state]: self.state, self.count = FOLLOWING[self.state], 0`을 작성합니다.",
    ],
    solution: py`
LIGHTS = {"차량": ("녹색", "적색"), "황색": ("황색", "적색"),
          "보행": ("적색", "녹색")}
LIMIT = {"황색": 2, "보행": 4}
FOLLOWING = {"차량": "황색", "황색": "보행", "보행": "차량"}

class Crossing:
    def __init__(self):
        self.state = "차량"
        self.count = 0

    def outputs(self):
        return LIGHTS[self.state]

    def tick(self, button):
        if self.state == "차량":
            if button:
                self.state, self.count = FOLLOWING[self.state], 0
            return
        self.count += 1
        if self.count == LIMIT[self.state]:
            self.state, self.count = FOLLOWING[self.state], 0

c = Crossing()
for button in [1, 0, 0, 0, 0, 0, 0, 0]:
    print(c.state, c.outputs())
    c.tick(button)
`,
  },
]);
