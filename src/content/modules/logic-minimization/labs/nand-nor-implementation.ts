import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "NAND만으로 기본 게이트 만들기",
    prompt: md`
시작 코드의 \`NAND\` 함수만 사용해 네 가지 게이트를 만듭니다. \`NAND\`는 호출될 때마다 리스트 \`used\`에 기록을 남기므로 채점할 때 사용한 개수를 확인합니다. \`&\`, \`|\`, \`^\`, \`1 - a\` 같은 연산은 사용하지 않습니다.

| 함수 | 기능 | NAND 수의 제한 |
| --- | --- | ---: |
| \`NOT(a)\` | $\overline{A}$ | 1 |
| \`AND(a, b)\` | $A \cdot B$ | 2 |
| \`OR(a, b)\` | $A + B$ | 3 |
| \`XOR(a, b)\` | $A \oplus B$ | 4 |

- 전달받는 값과 반환하는 값: 0 또는 1인 정수

본문의 표와 같이 \`XOR\`은 중간 신호 $N_1 = \overline{A \cdot B}$를 변수에 저장해 두 번 사용하면 네 개로 만들 수 있습니다. 같은 계산을 두 번 호출하면 게이트도 두 개로 셉니다.
`,
    starter: py`
used = []

def NAND(a, b):
    used.append((a, b))
    return 1 - (a & b)

def NOT(a):
    # TODO: 두 입력에 같은 신호를 연결합니다.
    return NAND(a, 1)

def AND(a, b):
    # TODO
    return NAND(a, b)

def OR(a, b):
    # TODO
    return NAND(a, b)

def XOR(a, b):
    # TODO
    return NAND(a, b)

for a in [0, 1]:
    for b in [0, 1]:
        print(a, b, "|", AND(a, b), OR(a, b), XOR(a, b))
`,
    tests: py`
PAIRS = [(0, 0), (0, 1), (1, 0), (1, 1)]

def run(gate, inputs, want, limit):
    got, most = [], 0
    for v in inputs:
        used.clear()
        got.append(gate(*v))
        most = max(most, len(used))
    assert got == want, f"출력: {got}"
    assert 1 <= most <= limit, f"사용한 NAND: {most}개(제한 {limit}개)"

@test("NOT: NAND 1개로 만든다")
def _():
    run(NOT, [(0,), (1,)], [1, 0], 1)
    used.clear()
    NOT(1)
    assert used == [(1, 1)], "두 입력에 같은 신호를 연결합니다"
    used.clear()
    NOT(0)
    assert used == [(0, 0)], f"두 입력에 연결한 값: {used}"

@test("AND: NAND 2개로 만든다")
def _():
    run(AND, PAIRS, [0, 0, 0, 1], 2)

@test("OR: NAND 3개로 만든다")
def _():
    run(OR, PAIRS, [0, 1, 1, 1], 3)

@test("XOR: NAND 4개로 만든다")
def _():
    run(XOR, PAIRS, [0, 1, 1, 0], 4)
`,
    hints: [
      "`NOT`을 먼저 완성하면 `AND`와 `OR`에서 사용할 수 있습니다. `NOT`도 NAND 하나를 사용하므로 개수에 포함됩니다.",
      "`AND`는 NAND의 결과를 부정합니다. `OR`는 입력을 각각 부정한 뒤 NAND에 연결합니다. `XOR`에서 `NAND(a, b)`를 두 번 호출하면 다섯 개가 되므로 결과를 변수에 저장합니다.",
      "`NOT`은 `return NAND(a, a)`, `AND`는 `return NOT(NAND(a, b))`, `OR`는 `return NAND(NOT(a), NOT(b))`입니다. `XOR`은 `n1 = NAND(a, b)`를 구하고 `return NAND(NAND(a, n1), NAND(b, n1))`을 작성합니다.",
    ],
    solution: py`
used = []

def NAND(a, b):
    used.append((a, b))
    return 1 - (a & b)

def NOT(a):
    return NAND(a, a)

def AND(a, b):
    return NOT(NAND(a, b))

def OR(a, b):
    return NAND(NOT(a), NOT(b))

def XOR(a, b):
    n1 = NAND(a, b)
    return NAND(NAND(a, n1), NAND(b, n1))

for a in [0, 1]:
    for b in [0, 1]:
        print(a, b, "|", AND(a, b), OR(a, b), XOR(a, b))
`,
  },
  {
    key: "ex2",
    title: "곱의 합을 NAND 두 단으로 계산하기",
    prompt: md`
곱의 합으로 된 식을 NAND 두 단으로 계산하는 함수 \`nand_nand(terms, values)\`를 완성합니다.

- 전달받는 값
  - \`terms\`: 곱항의 리스트. 곱항은 변수의 리스트이고, 부정한 변수는 이름 뒤에 작은따옴표를 붙입니다. $\overline{A} \cdot B + C$는 \`[["A'", "B"], ["C"]]\`입니다.
  - \`values\`: 변수의 값을 담은 딕셔너리. 예: \`{"A": 0, "B": 1, "C": 0}\`
- 반환하는 값: \`(첫째 단의 출력 리스트, 마지막 출력)\`

시작 코드의 \`nand(inputs)\`는 입력이 몇 개이든 계산하는 NAND입니다. 입력이 하나이면 그 값을 부정합니다. 따라서 변수가 하나뿐인 항도 첫째 단의 NAND를 지나면 자동으로 부정됩니다.

1. 곱항마다 변수의 값을 구합니다. 작은따옴표가 있으면 값을 부정합니다.
2. 곱항마다 값을 \`nand\`에 전달해 첫째 단의 출력을 구합니다.
3. 첫째 단의 출력을 모두 \`nand\`에 전달해 마지막 출력을 구합니다.

| 호출 | 결과 |
| --- | --- |
| \`nand_nand([["A", "B"], ["C", "D"]], {"A": 1, "B": 1, "C": 0, "D": 1})\` | \`([0, 1], 1)\` |
| \`nand_nand([["A'", "B"], ["C"]], {"A": 1, "B": 1, "C": 0})\` | \`([1, 1], 0)\` |
`,
    starter: py`
def nand(inputs):
    return 0 if all(inputs) else 1

def value_of(name, values):
    # TODO: 이름이 작은따옴표로 끝나면 부정한 값을 반환합니다.
    return values[name[0]]

def nand_nand(terms, values):
    first = []
    for term in terms:
        # TODO: 곱항의 모든 변수의 값을 구해 nand에 전달합니다.
        first.append(0)
    # TODO: 첫째 단의 출력을 nand에 전달해 마지막 출력을 구합니다.
    return first, 0

print(nand_nand([["A", "B"], ["C", "D"]],
                {"A": 1, "B": 1, "C": 0, "D": 1}))
print(nand_nand([["A'", "B"], ["C"]],
                {"A": 1, "B": 1, "C": 0}))
`,
    tests: py`
@test("value_of: 부정한 변수는 반대 값을 반환한다")
def _():
    assert value_of("A", {"A": 1}) == 1 and value_of("A'", {"A": 1}) == 0
    assert value_of("B'", {"B": 0}) == 1

@test("nand_nand: 첫째 단의 출력은 곱항을 부정한 값이다")
def _():
    got = nand_nand([["A", "B"], ["C", "D"]], {"A": 1, "B": 1, "C": 0, "D": 1})
    assert got == ([0, 1], 1), f"결과: {got}"
    got = nand_nand([["A'", "B"], ["C"]], {"A": 1, "B": 1, "C": 0})
    assert got == ([1, 1], 0), f"변수가 하나인 항도 부정됩니다. 결과: {got}"

@test("nand_nand: 모든 입력에서 곱의 합과 같다")
def _():
    terms = [["A'", "B"], ["B'", "C", "D"], ["A"]]
    for r in range(16):
        a, b, c, d = r >> 3 & 1, r >> 2 & 1, r >> 1 & 1, r & 1
        want = (1 - a) & b | (1 - b) & c & d | a
        got = nand_nand(terms, {"A": a, "B": b, "C": c, "D": d})[1]
        assert got == want, f"{r:04b}의 결과: {got}"
`,
    hints: [
      "먼저 `value_of`를 완성합니다. 그다음 `nand_nand`의 반복에서 곱항 하나의 변수들을 모두 값으로 바꾸어 리스트로 만들고 `nand`에 전달합니다.",
      "작은따옴표가 있는지는 `name.endswith(\"'\")`로 확인합니다. 마지막 출력에 전달하는 것은 처음 변수가 아니라 첫째 단의 출력 리스트입니다.",
      "`value_of`에는 `v = values[name[0]]`과 `return 1 - v if name.endswith(\"'\") else v`를 작성합니다. 반복 안은 `first.append(nand([value_of(n, values) for n in term]))`, 반환은 `return first, nand(first)`입니다.",
    ],
    solution: py`
def nand(inputs):
    return 0 if all(inputs) else 1

def value_of(name, values):
    v = values[name[0]]
    return 1 - v if name.endswith("'") else v

def nand_nand(terms, values):
    first = []
    for term in terms:
        first.append(nand([value_of(name, values) for name in term]))
    return first, nand(first)

print(nand_nand([["A", "B"], ["C", "D"]],
                {"A": 1, "B": 1, "C": 0, "D": 1}))
print(nand_nand([["A'", "B"], ["C"]],
                {"A": 1, "B": 1, "C": 0}))
`,
  },
]);
