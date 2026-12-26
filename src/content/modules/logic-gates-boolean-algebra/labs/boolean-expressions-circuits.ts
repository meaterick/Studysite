import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "논리식을 함수로 작성하기",
    prompt: md`
논리식 세 개를 함수로 작성합니다. 시작 코드에 있는 \`NOT\`, \`AND\`, \`OR\` 함수만 사용합니다.

| 함수 | 논리식 | 기능 |
| --- | --- | --- |
| \`alarm(a, b, c)\` | $A \cdot (B + C)$ | 경비가 설정되고 문이나 창문이 열리면 1 |
| \`select(s, a, b)\` | $A \cdot \overline{S} + S \cdot B$ | \`s\`가 0이면 \`a\`, 1이면 \`b\` |
| \`exactly_one(a, b)\` | $A \cdot \overline{B} + \overline{A} \cdot B$ | 둘 가운데 하나만 1이면 1 |

- 전달받는 값: 0 또는 1인 정수
- 반환하는 값: 0 또는 1인 정수

| 호출 | 결과 |
| --- | --- |
| \`alarm(1, 0, 1)\` | \`1\` |
| \`select(0, 1, 0)\` | \`1\` |
| \`select(1, 1, 0)\` | \`0\` |
| \`exactly_one(1, 1)\` | \`0\` |
`,
    starter: py`
def NOT(a): return 1 - a
def AND(a, b): return a & b
def OR(a, b): return a | b

def alarm(a, b, c):
    opened = OR(b, c)
    # TODO: a와 opened를 모두 만족할 때 1을 반환합니다.
    return opened

def select(s, a, b):
    # TODO: 중간 신호를 변수에 저장하며 식을 계산합니다.
    return a

def exactly_one(a, b):
    # TODO
    return OR(a, b)

print(alarm(1, 0, 1), alarm(0, 1, 1))
print(select(0, 1, 0), select(1, 1, 0))
print(exactly_one(1, 0), exactly_one(1, 1))
`,
    tests: py`
def rows(n):
    return [[r >> (n - 1 - i) & 1 for i in range(n)] for r in range(2 ** n)]

@test("alarm: 경비가 설정된 행에서만 1이 된다")
def _():
    got = [alarm(*r) for r in rows(3)]
    assert got == [0, 0, 0, 0, 0, 1, 1, 1], f"000부터 111까지의 출력: {got}"

@test("select: s의 값에 따라 a 또는 b를 반환한다")
def _():
    for s, a, b in rows(3):
        want = b if s else a
        assert select(s, a, b) == want, f"select({s}, {a}, {b})의 결과: {select(s, a, b)}"

@test("exactly_one: 두 입력이 다를 때만 1이다")
def _():
    got = [exactly_one(*r) for r in rows(2)]
    assert got == [0, 1, 1, 0], f"00부터 11까지의 출력: {got}"
`,
    hints: [
      "식에서 먼저 계산하는 부분부터 변수에 저장합니다. `select`는 부정, 두 개의 AND, OR의 순서로 네 단계입니다.",
      "`select`의 매개변수 순서는 `s, a, b`입니다. `s`가 0일 때 1이 되는 신호는 `NOT(s)`이고, 이 신호를 `a`와 AND로 연결합니다. 두 AND의 결과를 마지막에 OR로 합칩니다.",
      "`alarm`은 `return AND(a, opened)`입니다. `select`는 `return OR(AND(a, NOT(s)), AND(s, b))`, `exactly_one`은 `return OR(AND(a, NOT(b)), AND(NOT(a), b))`입니다.",
    ],
    solution: py`
def NOT(a): return 1 - a
def AND(a, b): return a & b
def OR(a, b): return a | b

def alarm(a, b, c):
    opened = OR(b, c)
    return AND(a, opened)

def select(s, a, b):
    use_a = AND(a, NOT(s))
    use_b = AND(s, b)
    return OR(use_a, use_b)

def exactly_one(a, b):
    return OR(AND(a, NOT(b)), AND(NOT(a), b))

print(alarm(1, 0, 1), alarm(0, 1, 1))
print(select(0, 1, 0), select(1, 1, 0))
print(exactly_one(1, 0), exactly_one(1, 1))
`,
  },
  {
    key: "ex2",
    title: "게이트 연결 목록으로 회로 계산하기",
    prompt: md`
회로를 게이트의 목록으로 적고, 목록만 바꾸면 어떤 회로든 계산하는 함수를 완성합니다. 실제 회로 설계 프로그램도 회로를 이런 목록으로 저장합니다.

게이트 하나는 \`(출력 이름, 종류, 입력 이름의 리스트)\`로 적습니다. 목록에는 입력에 가까운 게이트부터 적혀 있으므로 앞에서부터 차례로 계산하면 됩니다.

\`\`\`text
ALARM = [
    ("opened", "OR", ["B", "C"]),
    ("Y", "AND", ["A", "opened"]),
]
\`\`\`

시작 코드의 \`GATES\`는 게이트의 종류와 계산 함수를 짝지은 딕셔너리입니다. \`lambda v: 1 - v[0]\`은 리스트 \`v\`를 전달받아 \`1 - v[0]\`을 반환하는 함수를 이름 없이 만드는 표기입니다. \`GATES["OR"]([0, 1])\`은 1입니다.

**1. \`simulate(circuit, inputs)\`**: 모든 신호의 값을 구합니다.

- 전달받는 값: 게이트의 목록 \`circuit\`, 입력 이름과 값을 담은 딕셔너리 \`inputs\`
- 반환하는 값: 입력과 모든 게이트의 출력을 담은 새 딕셔너리. 전달받은 \`inputs\`는 바꾸지 않습니다.

**2. \`levels(circuit)\`**: 회로의 단수를 구합니다. 게이트의 단은 입력으로 연결된 신호의 단 가운데 가장 큰 값에 1을 더한 것입니다. 회로의 입력은 0단입니다.

| 호출 | 결과 |
| --- | --- |
| \`simulate(ALARM, {"A": 1, "B": 0, "C": 1})\` | \`{"A": 1, "B": 0, "C": 1, "opened": 1, "Y": 1}\` |
| \`levels(ALARM)\` | \`2\` |
`,
    starter: py`
GATES = {
    "NOT": lambda v: 1 - v[0],
    "AND": lambda v: int(all(v)),
    "OR": lambda v: int(any(v)),
    "XOR": lambda v: sum(v) % 2,
}

def simulate(circuit, inputs):
    values = dict(inputs)  # 전달받은 딕셔너리를 복사합니다.
    for name, kind, sources in circuit:
        # TODO: sources에 적힌 신호의 값을 리스트로 모아
        # GATES[kind]에 전달합니다.
        # 결과를 values[name]에 저장합니다.
        pass
    return values

def levels(circuit):
    level = {}  # 게이트 이름 -> 단
    for name, kind, sources in circuit:
        # TODO: level에 없는 신호는 회로의 입력이므로 0단입니다.
        level[name] = 1
    return max(level.values())

ALARM = [("opened", "OR", ["B", "C"]),
         ("Y", "AND", ["A", "opened"])]
print(simulate(ALARM, {"A": 1, "B": 0, "C": 1}))
print(levels(ALARM))
`,
    tests: py`
SELECT = [
    ("n", "NOT", ["S"]),
    ("g1", "AND", ["A", "n"]),
    ("g2", "AND", ["S", "B"]),
    ("Y", "OR", ["g1", "g2"]),
]

@test("simulate: 중간 신호와 출력을 모두 구한다")
def _():
    got = simulate([("m", "OR", ["B", "C"]), ("Y", "AND", ["A", "m"])], {"A": 1, "B": 0, "C": 1})
    assert got == {"A": 1, "B": 0, "C": 1, "m": 1, "Y": 1}, f"결과: {got}"

@test("simulate: 선택 회로의 모든 입력")
def _():
    for r in range(8):
        s, a, b = r >> 2 & 1, r >> 1 & 1, r & 1
        got = simulate(SELECT, {"S": s, "A": a, "B": b})
        assert got["Y"] == (b if s else a), f"S={s}, A={a}, B={b}의 출력: {got.get('Y')}"

@test("simulate: 전달받은 입력을 바꾸지 않는다")
def _():
    inputs = {"A": 1, "B": 1}
    simulate([("Y", "XOR", ["A", "B"])], inputs)
    assert inputs == {"A": 1, "B": 1}, f"호출한 뒤의 입력: {inputs}"

@test("levels: 가장 긴 경로의 게이트 수를 구한다")
def _():
    assert levels([("Y", "AND", ["A", "B"])]) == 1
    assert levels(SELECT) == 3, f"선택 회로의 단수: {levels(SELECT)}"
    chain = [("g1", "NOT", ["A"]), ("g2", "NOT", ["g1"]), ("g3", "OR", ["g2", "A"]), ("g4", "AND", ["A", "B"])]
    assert levels(chain) == 3, "마지막 게이트가 아니라 가장 긴 경로를 구해야 합니다"
`,
    hints: [
      "목록의 순서대로 처리하면 게이트를 계산할 때 필요한 값이 이미 `values`에 있습니다. 입력으로 연결된 이름마다 값을 찾아 리스트로 만드는 것이 핵심입니다.",
      "게이트의 입력에는 회로의 입력과 앞 게이트의 출력이 모두 올 수 있습니다. `values`에는 두 종류가 모두 있으므로 구분할 필요가 없습니다. `levels`에서는 `level.get(이름, 0)`을 사용하면 딕셔너리에 없는 이름이 0으로 계산됩니다.",
      "`simulate`에는 `values[name] = GATES[kind]([values[s] for s in sources])`를 작성합니다. `levels`에는 `level[name] = 1 + max(level.get(s, 0) for s in sources)`를 작성합니다.",
    ],
    solution: py`
GATES = {
    "NOT": lambda v: 1 - v[0],
    "AND": lambda v: int(all(v)),
    "OR": lambda v: int(any(v)),
    "XOR": lambda v: sum(v) % 2,
}

def simulate(circuit, inputs):
    values = dict(inputs)
    for name, kind, sources in circuit:
        values[name] = GATES[kind]([values[s] for s in sources])
    return values

def levels(circuit):
    level = {}
    for name, kind, sources in circuit:
        level[name] = 1 + max(level.get(s, 0) for s in sources)
    return max(level.values())

ALARM = [("opened", "OR", ["B", "C"]),
         ("Y", "AND", ["A", "opened"])]
print(simulate(ALARM, {"A": 1, "B": 0, "C": 1}))
print(levels(ALARM))
`,
  },
]);
