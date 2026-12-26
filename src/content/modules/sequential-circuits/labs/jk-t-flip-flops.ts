import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "D 플립플롭으로 T와 JK 만들기",
    prompt: md`
D 플립플롭 앞에 놓을 조합 논리회로를 작성해 T와 JK 플립플롭을 만듭니다. 시작 코드의 \`DFlipFlop\`은 완성되어 있습니다.

**1. \`t_input(t, q)\`**: T 플립플롭으로 동작하게 하는 \`D\`의 값을 반환합니다.

**2. \`jk_input(j, k, q)\`**: JK 플립플롭으로 동작하게 하는 \`D\`의 값을 반환합니다.

- \`&\`, \`|\`, \`^\`, \`1 - x\`만 사용하고 \`if\`는 사용하지 않습니다.
- 전달받는 값과 반환하는 값은 0 또는 1입니다.

**3. \`run(ff, inputs, logic)\`**: 상승 에지마다의 출력을 리스트로 반환합니다.

- \`ff\`: \`DFlipFlop\` 객체
- \`inputs\`: 에지마다의 입력을 담은 튜플의 리스트. T이면 \`[(1,), (0,)]\`, JK이면 \`[(1, 0), (1, 1)]\`과 같습니다.
- \`logic\`: \`t_input\` 또는 \`jk_input\`. 튜플의 값들을 나누어 전달하려면 \`logic(*values, ff.q)\`로 호출합니다.

| 호출 | 결과 |
| --- | --- |
| \`run(DFlipFlop(), [(1,), (0,), (1,)], t_input)\` | \`[1, 1, 0]\` |
| \`run(DFlipFlop(), [(1, 0), (1, 1), (1, 1)], jk_input)\` | \`[1, 0, 1]\` |
`,
    starter: py`
class DFlipFlop:
    def __init__(self):
        self.q = 0

    def tick(self, d):
        self.q = d
        return self.q

def t_input(t, q):
    # TODO
    return t

def jk_input(j, k, q):
    # TODO
    return j

def run(ff, inputs, logic):
    outputs = []
    for values in inputs:
        # TODO: 조합 논리회로의 결과를 상승 에지에서 저장합니다.
        outputs.append(ff.q)
    return outputs

print(run(DFlipFlop(), [(1,), (0,), (1,)], t_input))
print(run(DFlipFlop(), [(1, 0), (1, 1), (1, 1)], jk_input))
`,
    tests: py`
@test("t_input: 네 가지 조합")
def _():
    got = [t_input(t, q) for t in [0, 1] for q in [0, 1]]
    assert got == [0, 1, 1, 0], f"T, Q = 00, 01, 10, 11의 결과: {got}"

@test("jk_input: 여덟 가지 조합")
def _():
    got = [jk_input(j, k, q) for j in [0, 1] for k in [0, 1] for q in [0, 1]]
    assert got == [0, 1, 0, 0, 1, 1, 1, 0], f"J, K, Q = 000부터 111까지의 결과: {got}"

@test("run: T 플립플롭의 출력")
def _():
    got = run(DFlipFlop(), [(1,), (0,), (1,), (1,)], t_input)
    assert got == [1, 1, 0, 1], f"결과: {got}"

@test("run: JK 플립플롭의 출력")
def _():
    got = run(DFlipFlop(), [(1, 0), (0, 0), (1, 1), (0, 0), (1, 1), (0, 1)], jk_input)
    assert got == [1, 1, 0, 0, 1, 0], f"결과: {got}"
`,
    hints: [
      "특성 방정식의 오른쪽이 그대로 `D`의 값입니다. 두 함수를 먼저 완성하고 진리표로 확인합니다.",
      "`run`에서는 현재 상태 `ff.q`를 사용해 입력을 계산한 뒤 `tick`을 호출합니다. `values`는 튜플이므로 `*values`로 나누어 전달해야 합니다.",
      "`return t ^ q`, `return j & (1 - q) | (1 - k) & q`, 반복 안에는 `outputs.append(ff.tick(logic(*values, ff.q)))`를 작성합니다.",
    ],
    solution: py`
class DFlipFlop:
    def __init__(self):
        self.q = 0

    def tick(self, d):
        self.q = d
        return self.q

def t_input(t, q):
    return t ^ q

def jk_input(j, k, q):
    return j & (1 - q) | (1 - k) & q

def run(ff, inputs, logic):
    outputs = []
    for values in inputs:
        outputs.append(ff.tick(logic(*values, ff.q)))
    return outputs

print(run(DFlipFlop(), [(1,), (0,), (1,)], t_input))
print(run(DFlipFlop(), [(1, 0), (1, 1), (1, 1)], jk_input))
`,
  },
  {
    key: "ex2",
    title: "특성 함수에서 여기표 만들기",
    prompt: md`
다음 상태를 계산하는 함수만 있으면 여기표를 자동으로 만들 수 있습니다. 가능한 입력을 모두 넣어 보고, 원하는 다음 상태가 되는 입력만 모읍니다.

**\`excitation(next_state, n, q, q_next)\`**

- \`next_state\`: 다음 상태를 계산하는 함수. 입력 \`n\`개와 현재 상태를 차례로 전달받습니다.
- \`n\`: 플립플롭의 입력 수. T는 1, JK는 2입니다.
- \`q\`, \`q_next\`: 현재 상태와 원하는 다음 상태
- 반환하는 값: 입력마다 한 글자를 이은 문자열. 원하는 변화를 만드는 모든 조합에서 0이면 \`"0"\`, 1이면 \`"1"\`, 두 값이 모두 나오면 \`"X"\`입니다. 만드는 방법이 없으면 \`None\`을 반환합니다.

| 호출 | 결과 | 뜻 |
| --- | :---: | --- |
| \`excitation(jk, 2, 0, 1)\` | \`"1X"\` | $J = 1$, $K$는 어느 값이든 됩니다 |
| \`excitation(toggle, 1, 1, 0)\` | \`"1"\` | $T = 1$ |

\`itertools.product([0, 1], repeat=n)\`은 길이가 \`n\`인 0과 1의 조합을 모두 만듭니다. \`set\`은 같은 값을 한 번만 저장합니다.
`,
    starter: py`
from itertools import product

def toggle(t, q):
    return t ^ q

def jk(j, k, q):
    return j & (1 - q) | (1 - k) & q

def excitation(next_state, n, q, q_next):
    # TODO: 다음 상태가 q_next인 입력 조합만 고릅니다.
    found = [values for values in product([0, 1], repeat=n)]
    text = ""
    for i in range(n):
        column = set(values[i] for values in found)
        # TODO: 값이 한 종류이면 그 값을, 두 종류이면 X를 적습니다.
        text += "X"
    return text

for q, q_next in [(0, 0), (0, 1), (1, 0), (1, 1)]:
    print(q, q_next, "T:", excitation(toggle, 1, q, q_next),
          "JK:", excitation(jk, 2, q, q_next))
`,
    tests: py`
@test("excitation: T 플립플롭의 여기표")
def _():
    got = [excitation(toggle, 1, q, n) for q in [0, 1] for n in [0, 1]]
    assert got == ["0", "1", "1", "0"], f"결과: {got}"

@test("excitation: JK 플립플롭의 여기표")
def _():
    got = [excitation(jk, 2, q, n) for q in [0, 1] for n in [0, 1]]
    assert got == ["0X", "1X", "X1", "X0"], f"결과: {got}"

@test("excitation: 입력이 세 개인 플립플롭에도 사용할 수 있다")
def _():
    enabled = lambda d, e, r, q: 0 if r else (d if e else q)
    assert excitation(enabled, 3, 0, 1) == "110", f"결과: {excitation(enabled, 3, 0, 1)}"
    assert excitation(enabled, 3, 1, 0) == "XXX", f"결과: {excitation(enabled, 3, 1, 0)}"

@test("excitation: 만들 수 없는 변화는 None이다")
def _():
    only_set = lambda s, q: s | q
    assert excitation(only_set, 1, 1, 0) is None
    assert excitation(only_set, 1, 0, 1) == "1"
`,
    hints: [
      "먼저 모든 조합 가운데 조건에 맞는 것만 남깁니다. 그다음 입력의 위치마다 남은 값이 한 종류인지 두 종류인지 확인합니다.",
      "`next_state(*values, q) == q_next`가 조건입니다. 남은 조합이 하나도 없으면 반복하기 전에 `None`을 반환합니다. 입력마다 따로 판단하므로, 결과가 모두 `X`이어도 모든 조합이 가능하다는 뜻은 아닙니다.",
      "리스트 컴프리헨션에 `if next_state(*values, q) == q_next`를 추가하고, `if not found: return None`을 작성합니다. 반복 안에서는 `text += str(column.pop()) if len(column) == 1 else \"X\"`를 사용합니다.",
    ],
    solution: py`
from itertools import product

def toggle(t, q):
    return t ^ q

def jk(j, k, q):
    return j & (1 - q) | (1 - k) & q

def excitation(next_state, n, q, q_next):
    found = [values for values in product([0, 1], repeat=n)
             if next_state(*values, q) == q_next]
    if not found:
        return None
    text = ""
    for i in range(n):
        column = set(values[i] for values in found)
        text += str(column.pop()) if len(column) == 1 else "X"
    return text

for q, q_next in [(0, 0), (0, 1), (1, 0), (1, 1)]:
    print(q, q_next, "T:", excitation(toggle, 1, q, q_next),
          "JK:", excitation(jk, 2, q, q_next))
`,
  },
]);
