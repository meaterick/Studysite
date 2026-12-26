import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "일곱 가지 게이트 함수",
    prompt: md`
0 또는 1을 전달받아 게이트의 출력을 반환하는 함수 일곱 개를 완성합니다. 이 함수들은 뒤의 레슨에서 회로를 만들 때 계속 사용합니다.

- 전달받는 값: 0 또는 1인 정수 \`a\`, \`b\`. \`NOT\`은 \`a\`만 전달받습니다.
- 반환하는 값: 0 또는 1인 정수

| $A$ | $B$ | AND | OR | NAND | NOR | XOR | XNOR |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 0 | 0 | 0 | 0 | 1 | 1 | 0 | 1 |
| 0 | 1 | 0 | 1 | 1 | 0 | 1 | 0 |
| 1 | 0 | 0 | 1 | 1 | 0 | 1 | 0 |
| 1 | 1 | 1 | 1 | 0 | 0 | 0 | 1 |

\`NOT(0)\`은 1, \`NOT(1)\`은 0입니다. \`NAND\`, \`NOR\`, \`XNOR\`는 이미 완성한 함수의 결과를 \`NOT\`에 전달해 작성할 수 있습니다.
`,
    starter: py`
def NOT(a):
    # TODO: 입력을 반대로 바꿉니다.
    return a

def AND(a, b):
    return a & b

def OR(a, b):
    # TODO
    return 0

def XOR(a, b):
    # TODO
    return 0

def NAND(a, b):
    # TODO: AND의 결과를 반대로 바꿉니다.
    return 0

def NOR(a, b):
    # TODO
    return 0

def XNOR(a, b):
    # TODO
    return 0

for a in [0, 1]:
    for b in [0, 1]:
        print(a, b, "|", AND(a, b), OR(a, b), NAND(a, b),
              NOR(a, b), XOR(a, b), XNOR(a, b))
`,
    tests: py`
PAIRS = [(0, 0), (0, 1), (1, 0), (1, 1)]

def check(name, gate, want):
    got = [gate(a, b) for a, b in PAIRS]
    assert got == want, f"{name}의 출력(00, 01, 10, 11): {got}"
    assert all(type(v) is int for v in got), f"{name}은 0 또는 1인 정수를 반환해야 합니다"

@test("NOT: 0과 1을 서로 바꾼다")
def _():
    assert [NOT(0), NOT(1)] == [1, 0], f"결과: {[NOT(0), NOT(1)]}"

@test("AND와 OR의 출력")
def _():
    check("AND", AND, [0, 0, 0, 1])
    check("OR", OR, [0, 1, 1, 1])

@test("NAND와 NOR의 출력")
def _():
    check("NAND", NAND, [1, 1, 1, 0])
    check("NOR", NOR, [1, 0, 0, 0])

@test("XOR과 XNOR의 출력")
def _():
    check("XOR", XOR, [0, 1, 1, 0])
    check("XNOR", XNOR, [1, 0, 0, 1])
`,
    hints: [
      "`NOT`, `OR`, `XOR`을 먼저 완성합니다. 나머지 세 함수는 기본 게이트의 결과를 반대로 바꾸는 것이므로 새로운 계산이 필요하지 않습니다.",
      "`~a`를 사용하면 `~1`이 -2가 되어 0 또는 1이 아닌 값이 나옵니다. `not a`는 `True`나 `False`를 반환하므로 정수 대신 참거짓 값이 됩니다.",
      "`NOT`은 `return 1 - a`, `OR`은 `return a | b`, `XOR`은 `return a ^ b`입니다. `NAND`는 `return NOT(AND(a, b))`이고 `NOR`과 `XNOR`도 같은 방법으로 작성합니다.",
    ],
    solution: py`
def NOT(a):
    return 1 - a

def AND(a, b):
    return a & b

def OR(a, b):
    return a | b

def XOR(a, b):
    return a ^ b

def NAND(a, b):
    return NOT(AND(a, b))

def NOR(a, b):
    return NOT(OR(a, b))

def XNOR(a, b):
    return NOT(XOR(a, b))

for a in [0, 1]:
    for b in [0, 1]:
        print(a, b, "|", AND(a, b), OR(a, b), NAND(a, b),
              NOR(a, b), XOR(a, b), XNOR(a, b))
`,
  },
  {
    key: "ex2",
    title: "입력의 개수가 정해지지 않은 진리표",
    prompt: md`
입력이 몇 개이든 사용할 수 있는 게이트 함수와, 게이트의 진리표를 만드는 함수를 완성합니다.

**1. \`gate(kind, inputs)\`**: 입력이 여러 개인 게이트의 출력을 구합니다.

- 전달받는 값: 게이트 이름 \`kind\`(\`"AND"\`, \`"OR"\`, \`"XOR"\`, \`"NAND"\`, \`"NOR"\`), 0과 1을 담은 리스트 \`inputs\`
- 반환하는 값: 0 또는 1

| 게이트 | 1을 출력하는 조건 |
| --- | --- |
| \`AND\` | 모든 입력이 1이다 |
| \`OR\` | 1인 입력이 하나 이상 있다 |
| \`XOR\` | 1인 입력이 홀수 개 있다 |
| \`NAND\`, \`NOR\` | \`AND\`, \`OR\`의 결과를 반대로 바꾼다 |

**2. \`truth_table(kind, n)\`**: 입력이 \`n\`개인 게이트의 진리표를 만듭니다.

- 반환하는 값: 행마다 \`(입력 비트열, 출력)\`을 담은 리스트. 입력은 이진수 순서입니다.
- \`f"{row:0{n}b}"\`는 행 번호 \`row\`를 \`n\`자리 이진수 문자열로 바꿉니다.

| 호출 | 결과 |
| --- | --- |
| \`gate("XOR", [1, 0, 1])\` | \`0\` |
| \`truth_table("AND", 2)\` | \`[("00", 0), ("01", 0), ("10", 0), ("11", 1)]\` |
`,
    starter: py`
def gate(kind, inputs):
    ones = sum(inputs)  # 1인 입력의 개수
    # TODO: ones를 사용해 다섯 가지 게이트의 출력을 구합니다.
    return 0

def truth_table(kind, n):
    rows = []
    for row in range(2 ** n):
        text = f"{row:0{n}b}"
        # TODO: text의 문자를 정수로 바꾼 리스트를 gate에 전달하고,
        # (text, 출력)을 rows에 추가합니다.
    return rows

for text, output in truth_table("XOR", 3):
    print(text, output)
`,
    tests: py`
@test("gate: 입력이 세 개일 때 AND와 OR")
def _():
    assert gate("AND", [1, 1, 1]) == 1 and gate("AND", [1, 0, 1]) == 0
    assert gate("OR", [0, 0, 0]) == 0 and gate("OR", [0, 0, 1]) == 1

@test("gate: XOR은 1의 개수가 홀수일 때 1이다")
def _():
    assert gate("XOR", [1, 0, 1]) == 0, f"결과: {gate('XOR', [1, 0, 1])}"
    assert gate("XOR", [1, 1, 1]) == 1, f"결과: {gate('XOR', [1, 1, 1])}"
    assert gate("XOR", [1, 1, 0, 1, 1]) == 0

@test("gate: NAND와 NOR은 결과를 반대로 바꾼다")
def _():
    assert gate("NAND", [1, 1, 1]) == 0 and gate("NAND", [1, 1, 0]) == 1
    assert gate("NOR", [0, 0, 0, 0]) == 1 and gate("NOR", [0, 1, 0, 0]) == 0

@test("truth_table: 이진수 순서로 모든 조합을 담는다")
def _():
    want = [("00", 0), ("01", 0), ("10", 0), ("11", 1)]
    assert truth_table("AND", 2) == want, f"결과: {truth_table('AND', 2)}"
    rows = truth_table("NAND", 4)
    assert len(rows) == 16 and rows[0] == ("0000", 1) and rows[-1] == ("1111", 0)
`,
    hints: [
      "`gate`는 1의 개수 `ones`와 입력의 개수 `len(inputs)`만으로 다섯 가지 출력을 정할 수 있습니다. 먼저 AND, OR, XOR의 조건을 쓰고 NAND와 NOR을 추가합니다.",
      "비교 결과는 `True`나 `False`이므로 `int(...)`로 0 또는 1로 바꿉니다. `truth_table`에서 `text`의 문자는 `\"0\"`과 `\"1\"`이므로 `gate`에 전달하기 전에 정수로 바꾸어야 `sum`이 계산됩니다.",
      "`if kind == \"AND\": return int(ones == len(inputs))`처럼 게이트마다 조건을 작성합니다. XOR은 `return ones % 2`입니다. `truth_table`의 반복 안에는 `rows.append((text, gate(kind, [int(ch) for ch in text])))`를 작성합니다.",
    ],
    solution: py`
def gate(kind, inputs):
    ones = sum(inputs)
    if kind == "AND":
        return int(ones == len(inputs))
    if kind == "OR":
        return int(ones > 0)
    if kind == "XOR":
        return ones % 2
    if kind == "NAND":
        return int(ones != len(inputs))
    return int(ones == 0)

def truth_table(kind, n):
    rows = []
    for row in range(2 ** n):
        text = f"{row:0{n}b}"
        rows.append((text, gate(kind, [int(ch) for ch in text])))
    return rows

for text, output in truth_table("XOR", 3):
    print(text, output)
`,
  },
]);
