import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "여러 비트 값을 고르는 멀티플렉서",
    prompt: md`
2:1 멀티플렉서에서 시작해 여러 비트로 된 값 네 개 가운데 하나를 고르는 회로를 만듭니다. 값은 비트 리스트로 나타냅니다.

**1. \`mux2(d0, d1, s)\`**: 비트 하나를 고릅니다. \`if\`를 사용하지 않고 \`&\`, \`|\`, \`1 - s\`로 식을 작성합니다.

**2. \`mux2_word(w0, w1, s)\`**: 길이가 같은 비트 리스트 두 개 가운데 하나를 고릅니다. 비트마다 \`mux2\`를 호출하고 같은 \`s\`를 전달합니다.

**3. \`mux4_word(words, s1, s0)\`**: 비트 리스트 네 개를 담은 \`words\`에서 하나를 고릅니다. \`mux2_word\`를 세 번 호출합니다.

| 호출 | 결과 |
| --- | --- |
| \`mux2(0, 1, 1)\` | \`1\` |
| \`mux2_word([0, 0, 1], [1, 1, 0], 1)\` | \`[1, 1, 0]\` |
| \`mux4_word([[0, 0], [0, 1], [1, 0], [1, 1]], 1, 0)\` | \`[1, 0]\` |
`,
    starter: py`
calls = []

def mux2(d0, d1, s):
    calls.append((d0, d1, s))
    # TODO: 논리식으로 하나를 고릅니다.
    return d0

def mux2_word(w0, w1, s):
    # TODO: 비트마다 mux2를 호출합니다.
    return w0

def mux4_word(words, s1, s0):
    # TODO: mux2_word를 세 번 호출합니다.
    return words[0]

print(mux2(0, 1, 1))
print(mux2_word([0, 0, 1], [1, 1, 0], 1))
print(mux4_word([[0, 0], [0, 1], [1, 0], [1, 1]], 1, 0))
`,
    tests: py`
@test("mux2: 여덟 가지 입력에서 선택된 비트를 출력한다")
def _():
    for n in range(8):
        d0, d1, s = n >> 2 & 1, n >> 1 & 1, n & 1
        got = mux2(d0, d1, s)
        assert got == (d1 if s else d0), f"mux2({d0}, {d1}, {s})의 결과: {got}"

@test("mux2_word: 모든 비트가 같은 값에서 나온다")
def _():
    assert mux2_word([0, 0, 1], [1, 1, 0], 0) == [0, 0, 1]
    assert mux2_word([0, 0, 1], [1, 1, 0], 1) == [1, 1, 0]

@test("mux2_word: 비트마다 mux2를 한 번 호출한다")
def _():
    calls.clear()
    mux2_word([0] * 8, [1] * 8, 1)
    assert len(calls) == 8, f"mux2 호출 횟수: {len(calls)}"

@test("mux4_word: 선택 입력의 번호에 해당하는 값을 출력한다")
def _():
    words = [[0, 0, 0, 1], [0, 0, 1, 0], [0, 1, 0, 0], [1, 0, 0, 0]]
    for n in range(4):
        got = mux4_word(words, n >> 1, n & 1)
        assert got == words[n], f"{n}번을 골랐을 때의 결과: {got}"
    calls.clear()
    mux4_word(words, 1, 1)
    assert len(calls) == 12, f"4비트 값에서 mux2는 12번 필요합니다. 호출 횟수: {len(calls)}"
`,
    hints: [
      "세 함수를 차례로 완성하면 앞에서 만든 함수를 다음 함수에서 사용할 수 있습니다. `mux4_word`는 본문의 두 단 구조와 같습니다.",
      "`mux4_word`의 첫째 단은 `s0`으로 0번과 1번, 2번과 3번에서 하나씩 고르고, 둘째 단은 `s1`로 고릅니다. 두 선택 입력의 순서를 바꾸면 1번과 2번이 서로 바뀝니다.",
      "`mux2`는 `return (1 - s) & d0 | s & d1`, `mux2_word`는 `return [mux2(a, b, s) for a, b in zip(w0, w1)]`입니다. `mux4_word`는 `low = mux2_word(words[0], words[1], s0)`, `high = mux2_word(words[2], words[3], s0)`, `return mux2_word(low, high, s1)`입니다.",
    ],
    solution: py`
calls = []

def mux2(d0, d1, s):
    calls.append((d0, d1, s))
    return (1 - s) & d0 | s & d1

def mux2_word(w0, w1, s):
    return [mux2(a, b, s) for a, b in zip(w0, w1)]

def mux4_word(words, s1, s0):
    low = mux2_word(words[0], words[1], s0)
    high = mux2_word(words[2], words[3], s0)
    return mux2_word(low, high, s1)

print(mux2(0, 1, 1))
print(mux2_word([0, 0, 1], [1, 1, 0], 1))
print(mux4_word([[0, 0], [0, 1], [1, 0], [1, 1]], 1, 0))
`,
  },
  {
    key: "ex2",
    title: "4:1 멀티플렉서로 세 변수 함수 만들기",
    prompt: md`
변수가 세 개인 진리표를 4:1 멀티플렉서 하나로 만들 때 데이터 입력에 무엇을 연결할지 구합니다. 선택 입력에는 $A$와 $B$를 연결합니다.

**1. \`data_inputs(outputs)\`**: 진리표의 출력 여덟 개를 전달받아 데이터 입력 네 개를 리스트로 반환합니다. 각 원소는 다음 문자열 가운데 하나입니다.

| $C = 0$일 때의 출력 | $C = 1$일 때의 출력 | 데이터 입력 |
| :---: | :---: | :---: |
| 0 | 0 | \`"0"\` |
| 0 | 1 | \`"C"\` |
| 1 | 0 | \`"C'"\` |
| 1 | 1 | \`"1"\` |

**2. \`evaluate(inputs, a, b, c)\`**: 위에서 구한 데이터 입력과 변수의 값을 전달받아 멀티플렉서의 출력(0 또는 1)을 반환합니다. $A$와 $B$로 데이터 입력 하나를 고른 뒤 그 값을 계산합니다.

| 호출 | 결과 |
| --- | --- |
| \`data_inputs([0, 0, 0, 1, 0, 1, 1, 1])\` | \`["0", "C", "C", "1"]\` |
| \`evaluate(["0", "C", "C", "1"], 1, 0, 1)\` | \`1\` |
`,
    starter: py`
def data_inputs(outputs):
    names = {(0, 0): "0", (0, 1): "C",
             (1, 0): "C'", (1, 1): "1"}
    result = []
    for i in range(4):
        # TODO: i는 A와 B로 만든 번호입니다. C = 0과 C = 1인 행의
        # 출력을 찾아 names에서 알맞은 이름을 고릅니다.
        result.append(names[(0, 0)])
    return result

def evaluate(inputs, a, b, c):
    # TODO: 선택된 데이터 입력의 값을 계산합니다.
    return 0

majority = [0, 0, 0, 1, 0, 1, 1, 1]
print(data_inputs(majority))
print(evaluate(["0", "C", "C", "1"], 1, 0, 1))
`,
    tests: py`
@test("data_inputs: 다수결 함수와 전가산기의 합")
def _():
    assert data_inputs([0, 0, 0, 1, 0, 1, 1, 1]) == ["0", "C", "C", "1"], f"결과: {data_inputs([0, 0, 0, 1, 0, 1, 1, 1])}"
    assert data_inputs([0, 1, 1, 0, 1, 0, 0, 1]) == ["C", "C'", "C'", "C"]

@test("evaluate: 선택된 데이터 입력의 값을 출력한다")
def _():
    inputs = ["0", "C", "C'", "1"]
    got = [evaluate(inputs, n >> 2, n >> 1 & 1, n & 1) for n in range(8)]
    assert got == [0, 0, 0, 1, 1, 0, 1, 1], f"결과: {got}"

@test("data_inputs와 evaluate: 256가지 함수를 모두 만들 수 있다")
def _():
    for code in range(256):
        outputs = [code >> i & 1 for i in range(8)]
        inputs = data_inputs(outputs)
        got = [evaluate(inputs, n >> 2, n >> 1 & 1, n & 1) for n in range(8)]
        assert got == outputs, f"진리표 {outputs}의 결과: {got}"
`,
    hints: [
      "진리표의 행 번호는 $4A + 2B + C$입니다. $A$와 $B$로 만든 번호가 `i`이면 두 행은 `2 * i`와 `2 * i + 1`입니다.",
      "`evaluate`에서는 먼저 `inputs`에서 하나를 고르고, 문자열에 따라 네 경우로 나눕니다. `\"0\"`과 `\"1\"`은 `c`와 관계없이 정해진 값입니다.",
      "`result.append(names[(outputs[2 * i], outputs[2 * i + 1])])`을 작성합니다. `evaluate`는 `return {\"0\": 0, \"1\": 1, \"C\": c, \"C'\": 1 - c}[inputs[2 * a + b]]`입니다.",
    ],
    solution: py`
def data_inputs(outputs):
    names = {(0, 0): "0", (0, 1): "C",
             (1, 0): "C'", (1, 1): "1"}
    result = []
    for i in range(4):
        result.append(names[(outputs[2 * i], outputs[2 * i + 1])])
    return result

def evaluate(inputs, a, b, c):
    values = {"0": 0, "1": 1, "C": c, "C'": 1 - c}
    return values[inputs[2 * a + b]]

majority = [0, 0, 0, 1, 0, 1, 1, 1]
print(data_inputs(majority))
print(evaluate(["0", "C", "C", "1"], 1, 0, 1))
`,
  },
]);
