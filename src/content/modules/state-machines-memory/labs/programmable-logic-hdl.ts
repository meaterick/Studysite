import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "참조표 두 개로 전가산기 만들기",
    prompt: md`
논리 함수에서 설정 비트를 자동으로 만들고, 참조표로 전가산기를 구성합니다.

**1. \`make_config(function, inputs)\`**: 입력 조합마다 \`function\`의 결과를 구해 설정 비트의 리스트를 만듭니다. 첫 입력이 가장 높은 자리이므로 3입력이면 000, 001, 010, … 111 순서입니다. 결과가 참이면 1, 거짓이면 0을 저장합니다.

**2. \`lut(config, *values)\`**: 입력을 이진수로 읽은 번호의 설정 비트를 반환합니다. \`values\`는 전달한 입력을 모두 담은 튜플입니다. 논리 연산은 사용하지 않습니다.

**3. \`SUM\`, \`CARRY\`**: \`make_config\`로 만든 전가산기의 두 출력의 설정 비트입니다.

| 이름 | 결과 |
| --- | --- |
| \`make_config(lambda a, b: a and b, 2)\` | \`[0, 0, 0, 1]\` |
| \`SUM\` | \`[0, 1, 1, 0, 1, 0, 0, 1]\` |

\`product([0, 1], repeat=3)\`은 000부터 111까지의 조합을 순서대로 만듭니다.
`,
    starter: py`
from itertools import product

def make_config(function, inputs):
    # TODO: 모든 입력 조합의 결과를 0과 1로 저장합니다.
    return [0] * 2 ** inputs

def lut(config, *values):
    # TODO: 입력을 이진수로 읽어 설정 비트를 고릅니다.
    return config[0]

SUM = make_config(lambda a, b, c: False, 3)      # TODO: 합
CARRY = make_config(lambda a, b, c: False, 3)  # TODO: 자리올림

for a, b, c in product([0, 1], repeat=3):
    print(a, b, c, "→", lut(CARRY, a, b, c), lut(SUM, a, b, c))
`,
    tests: py`
@test("make_config: 2입력과 3입력 함수")
def _():
    assert make_config(lambda a, b: a and b, 2) == [0, 0, 0, 1], f"결과: {make_config(lambda a, b: a and b, 2)}"
    assert make_config(lambda a, b, c: a and not c, 3) == [0, 0, 0, 0, 1, 0, 1, 0]
    assert make_config(lambda a: not a, 1) == [1, 0]

@test("lut: 첫 입력이 가장 높은 자리다")
def _():
    config = [0, 0, 0, 0, 1, 0, 0, 0]
    assert lut(config, 1, 0, 0) == 1, "입력 1, 0, 0은 4번 설정 비트를 고릅니다"
    assert lut(config, 0, 0, 1) == 0
    assert lut([1, 0], 1) == 0

@test("SUM, CARRY: 전가산기의 여덟 가지 조합")
def _():
    for a in [0, 1]:
        for b in [0, 1]:
            for c in [0, 1]:
                got = lut(CARRY, a, b, c) * 2 + lut(SUM, a, b, c)
                assert got == a + b + c, f"{a} + {b} + {c}의 결과: {got}"

@test("lut: 참조표를 이어 4비트 덧셈을 한다")
def _():
    for x, y in [(3, 5), (15, 1), (9, 9), (0, 0)]:
        carry, total = 0, 0
        for i in range(4):
            a, b = x >> i & 1, y >> i & 1
            total |= lut(SUM, a, b, carry) << i
            carry = lut(CARRY, a, b, carry)
        assert total + carry * 16 == x + y, f"{x} + {y}의 결과: {total + carry * 16}"
`,
    hints: [
      "`make_config`는 `product`가 만든 조합마다 함수를 한 번씩 호출합니다. 조합이 튜플이므로 `function(*values)`로 나누어 전달합니다.",
      "설정 비트에는 `True`와 `False`가 아니라 1과 0을 저장해야 합니다. `lut`의 번호는 첫 입력부터 차례로 `번호 * 2 + 값`을 반복해 구합니다.",
      "`return [int(bool(function(*values))) for values in product([0, 1], repeat=inputs)]`를 작성합니다. 전가산기의 함수는 `a ^ b ^ c`와 `a + b + c >= 2`입니다.",
    ],
    solution: py`
from itertools import product

def make_config(function, inputs):
    return [int(bool(function(*values)))
            for values in product([0, 1], repeat=inputs)]

def lut(config, *values):
    index = 0
    for v in values:
        index = index * 2 + v
    return config[index]

SUM = make_config(lambda a, b, c: a ^ b ^ c, 3)
CARRY = make_config(lambda a, b, c: a + b + c >= 2, 3)

for a, b, c in product([0, 1], repeat=3):
    print(a, b, c, "→", lut(CARRY, a, b, c), lut(SUM, a, b, c))
`,
  },
  {
    key: "ex2",
    title: "논블로킹 대입으로 회로 시뮬레이션하기",
    prompt: md`
Verilog 시뮬레이터가 상승 에지를 처리하는 방법을 구현합니다. 레지스터의 값은 딕셔너리 \`regs\`에 저장하고, 레지스터마다 다음 값을 계산하는 함수를 딕셔너리 \`rules\`에 저장합니다. 함수는 현재 레지스터 값의 딕셔너리와 입력의 딕셔너리를 전달받습니다.

**1. \`posedge(regs, rules, inputs)\`**: 상승 에지 한 번을 처리한 **새 딕셔너리**를 반환합니다. 모든 오른쪽을 이전 값으로 계산한 뒤 함께 저장합니다. \`rules\`에 없는 레지스터는 값을 유지하고, 전달받은 \`regs\`는 바꾸지 않습니다.

**2. \`DETECTOR\`**: 본문의 101 검출기를 규칙으로 작성합니다. 레지스터는 \`q1\`과 \`q0\`, 입력은 \`x\`입니다. 다음 값은 $D_1 = Q_0 \cdot \overline{X}$, $D_0 = X$입니다.

**3. \`simulate(rules, regs, xs, output)\`**: 입력을 차례로 넣으며 클록마다의 출력을 리스트로 반환합니다. \`output(regs, inputs)\`는 상승 에지 **전에** 계산합니다. 입력 딕셔너리는 \`{"x": 값}\`입니다.

| 호출 | 결과 |
| --- | --- |
| 두 값을 바꾸는 규칙으로 \`posedge({"a": 1, "b": 0}, …, {})\` | \`{"a": 0, "b": 1}\` |
| 검출기에 \`[1, 0, 1, 0, 1]\` 입력 | \`[0, 0, 1, 0, 1]\` |
`,
    starter: py`
def posedge(regs, rules, inputs):
    # TODO: 이전 값으로 모두 계산한 뒤 새 딕셔너리에 저장합니다.
    for name, rule in rules.items():
        regs[name] = rule(regs, inputs)
    return regs

DETECTOR = {
    "q1": lambda r, i: 0,       # TODO
    "q0": lambda r, i: 0,       # TODO
}

def simulate(rules, regs, xs, output):
    outputs = []
    for x in xs:
        # TODO: 출력을 기록한 뒤 상승 에지를 처리합니다.
        pass
    return outputs

swap = {"a": lambda r, i: r["b"], "b": lambda r, i: r["a"]}
print(posedge({"a": 1, "b": 0}, swap, {}))
z = lambda r, i: r["q1"] & i["x"]
print(simulate(DETECTOR, {"q1": 0, "q0": 0},
               [1, 0, 1, 0, 1], z))
`,
    tests: py`
@test("posedge: 모든 값을 함께 저장한다")
def _():
    swap = {"a": lambda r, i: r["b"], "b": lambda r, i: r["a"]}
    got = posedge({"a": 1, "b": 0}, swap, {})
    assert got == {"a": 0, "b": 1}, f"결과: {got}"

@test("posedge: 전달받은 딕셔너리를 바꾸지 않는다")
def _():
    regs = {"a": 1, "b": 0, "c": 5}
    got = posedge(regs, {"a": lambda r, i: i["d"]}, {"d": 9})
    assert regs == {"a": 1, "b": 0, "c": 5}, f"원래 값: {regs}"
    assert got == {"a": 9, "b": 0, "c": 5}, f"새 값: {got}"

@test("posedge: 시프트 레지스터가 한 칸씩 이동한다")
def _():
    rules = {"q0": lambda r, i: i["x"], "q1": lambda r, i: r["q0"], "q2": lambda r, i: r["q1"]}
    regs = {"q0": 0, "q1": 0, "q2": 0}
    regs = posedge(regs, rules, {"x": 1})
    assert regs == {"q0": 1, "q1": 0, "q2": 0}, f"한 번 뒤의 값: {regs}"
    regs = posedge(regs, rules, {"x": 0})
    assert regs == {"q0": 0, "q1": 1, "q2": 0}, f"두 번 뒤의 값: {regs}"

@test("simulate: 101이 완성된 클록에서 1을 출력한다")
def _():
    z = lambda r, i: r["q1"] & i["x"]
    start = {"q1": 0, "q0": 0}
    assert simulate(DETECTOR, start, [1, 0, 1, 0, 1], z) == [0, 0, 1, 0, 1]
    got = simulate(DETECTOR, start, [1, 1, 0, 1, 1, 0, 0, 1], z)
    assert got == [0, 0, 0, 1, 0, 0, 0, 0], f"결과: {got}"
`,
    hints: [
      "새 값을 모두 계산해 다른 딕셔너리에 저장한 다음, 원래 값의 복사본에 합칩니다. 시작 코드는 계산하면서 바로 저장하므로 뒤의 규칙이 바뀐 값을 사용합니다.",
      "딕셔너리 컴프리헨션 `{이름: 함수(regs, inputs) for …}`을 사용하면 계산하는 동안 `regs`가 바뀌지 않습니다. 밀리 기계의 출력은 상태가 바뀌기 전의 값으로 계산해야 합니다.",
      "`new = {name: rule(regs, inputs) for name, rule in rules.items()}`, `return {**regs, **new}`를 작성합니다. 검출기의 규칙은 `r[\"q0\"] & (1 - i[\"x\"])`와 `i[\"x\"]`입니다. `simulate`에서는 `outputs.append(output(regs, {\"x\": x}))` 다음에 `regs = posedge(regs, rules, {\"x\": x})`를 실행합니다.",
    ],
    solution: py`
def posedge(regs, rules, inputs):
    new = {name: rule(regs, inputs) for name, rule in rules.items()}
    return {**regs, **new}

DETECTOR = {
    "q1": lambda r, i: r["q0"] & (1 - i["x"]),
    "q0": lambda r, i: i["x"],
}

def simulate(rules, regs, xs, output):
    outputs = []
    for x in xs:
        inputs = {"x": x}
        outputs.append(output(regs, inputs))
        regs = posedge(regs, rules, inputs)
    return outputs

swap = {"a": lambda r, i: r["b"], "b": lambda r, i: r["a"]}
print(posedge({"a": 1, "b": 0}, swap, {}))
z = lambda r, i: r["q1"] & i["x"]
print(simulate(DETECTOR, {"q1": 0, "q0": 0},
               [1, 0, 1, 0, 1], z))
`,
  },
]);
