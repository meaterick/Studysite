import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "두 논리식이 같은지 판정하기",
    prompt: md`
함수로 작성한 두 논리식을 모든 입력에서 비교하는 함수 \`compare(f, g, n)\`를 완성합니다.

- 전달받는 값: 논리식을 계산하는 함수 \`f\`와 \`g\`, 입력의 개수 \`n\`. 두 함수는 0 또는 1을 \`n\`개 전달받아 0 또는 1을 반환합니다.
- 반환하는 값: 출력이 다른 입력을 담은 리스트. 입력은 \`"01"\`처럼 비트열로 적고 이진수 순서로 담습니다. 두 식이 같으면 빈 리스트 \`[]\`입니다.

\`f(*[0, 1])\`처럼 리스트 앞에 \`*\`를 붙이면 원소를 하나씩 나누어 전달합니다. \`f(0, 1)\`과 같습니다.

| 비교하는 식 | 결과 |
| --- | --- |
| $\overline{A \cdot B}$와 $\overline{A} + \overline{B}$ | \`[]\` |
| $\overline{A \cdot B}$와 $\overline{A} \cdot \overline{B}$ | \`["01", "10"]\` |

이어서 결과를 사용해 법칙이 맞는지 판정하는 \`is_law(f, g, n)\`를 작성합니다. 두 식이 모든 입력에서 같으면 \`True\`를 반환합니다.
`,
    starter: py`
def compare(f, g, n):
    different = []
    for row in range(2 ** n):
        text = f"{row:0{n}b}"
        bits = [int(ch) for ch in text]
        # TODO: 두 함수의 결과가 다르면
        # text를 different에 추가합니다.
    return different

def is_law(f, g, n):
    # TODO: 출력이 다른 입력이 없으면 True를 반환합니다.
    return True

def nand(a, b): return 1 - (a & b)
def right(a, b): return (1 - a) | (1 - b)
def wrong(a, b): return (1 - a) & (1 - b)

print(compare(nand, right, 2), is_law(nand, right, 2))
print(compare(nand, wrong, 2), is_law(nand, wrong, 2))
`,
    tests: py`
@test("compare: 같은 식이면 빈 리스트를 반환한다")
def _():
    got = compare(lambda a, b: 1 - (a & b), lambda a, b: (1 - a) | (1 - b), 2)
    assert got == [], f"결과: {got}"

@test("compare: 출력이 다른 입력을 이진수 순서로 담는다")
def _():
    got = compare(lambda a, b: 1 - (a & b), lambda a, b: (1 - a) & (1 - b), 2)
    assert got == ["01", "10"], f"결과: {got}"
    got = compare(lambda a, b, c: a & (b | c), lambda a, b, c: a & b | c, 3)
    assert got == ["001", "011"], f"괄호를 뺀 식과 비교한 결과: {got}"

@test("compare: 입력이 하나이거나 네 개여도 사용할 수 있다")
def _():
    assert compare(lambda a: a, lambda a: 1 - a, 1) == ["0", "1"]
    assert compare(lambda a, b, c, d: a & b & c & d, lambda a, b, c, d: 0, 4) == ["1111"]

@test("is_law: 분배 법칙과 흡수 법칙은 True, 틀린 식은 False다")
def _():
    assert is_law(lambda a, b, c: a | (b & c), lambda a, b, c: (a | b) & (a | c), 3) is True
    assert is_law(lambda a, b: a | (a & b), lambda a, b: a, 2) is True
    assert is_law(lambda a, b: a | (a & b), lambda a, b: b, 2) is False
`,
    hints: [
      "`compare`의 반복은 진리표의 한 행씩 처리합니다. 같은 `bits`를 두 함수에 전달하고 결과를 비교합니다. `is_law`는 진리표를 다시 만들지 않고 `compare`의 결과만 확인하면 됩니다.",
      "`f(bits)`로 호출하면 리스트 하나를 전달한 것이 되어 인자의 개수가 맞지 않습니다. `*`를 붙여 `f(*bits)`로 호출합니다. 추가하는 값은 정수가 아니라 비트열 `text`입니다.",
      "반복 안에는 `if f(*bits) != g(*bits): different.append(text)`를 작성합니다. `is_law`는 `return compare(f, g, n) == []`입니다.",
    ],
    solution: py`
def compare(f, g, n):
    different = []
    for row in range(2 ** n):
        text = f"{row:0{n}b}"
        bits = [int(ch) for ch in text]
        if f(*bits) != g(*bits):
            different.append(text)
    return different

def is_law(f, g, n):
    return compare(f, g, n) == []

def nand(a, b): return 1 - (a & b)
def right(a, b): return (1 - a) | (1 - b)
def wrong(a, b): return (1 - a) & (1 - b)

print(compare(nand, right, 2), is_law(nand, right, 2))
print(compare(nand, wrong, 2), is_law(nand, wrong, 2))
`,
  },
  {
    key: "ex2",
    title: "게이트의 수를 줄인 회로 작성하기",
    prompt: md`
기능이 정해진 회로 세 개를 제한된 게이트 수 안에서 다시 작성합니다. 시작 코드의 \`NOT\`, \`AND\`, \`OR\`는 호출될 때마다 리스트 \`used\`에 이름을 추가하므로, \`len(used)\`가 사용한 게이트의 수입니다. 채점할 때는 모든 입력의 출력이 처음 식과 같은지, 게이트의 수가 제한 이하인지 확인합니다.

| 함수 | 처음 식 | 게이트 수의 제한 |
| --- | --- | ---: |
| \`f1(a, b)\` | $A \cdot B + A \cdot \overline{B} + \overline{A} \cdot B$ | 1 |
| \`f2(a, b, c)\` | $A \cdot B \cdot \overline{C} + A \cdot B \cdot C + \overline{A} \cdot B \cdot C$ | 2 |
| \`f3(a, b, c)\` | $\overline{A} \cdot \overline{B} + \overline{A} \cdot \overline{C}$ | 3 |

- 전달받는 값: 0 또는 1인 정수
- 반환하는 값: 0 또는 1인 정수. \`NOT\`, \`AND\`, \`OR\`만 사용하며, 각 게이트의 입력은 \`NOT\`이 한 개, \`AND\`와 \`OR\`가 두 개입니다.

먼저 종이에서 불 대수의 법칙으로 식을 줄인 뒤 코드로 작성하십시오. 시작 코드의 \`f3\`은 처음 식을 그대로 작성한 것이며 게이트 여섯 개를 사용합니다.
`,
    starter: py`
used = []  # 사용한 게이트의 이름을 기록합니다.

def NOT(a):
    used.append("NOT")
    return 1 - a

def AND(a, b):
    used.append("AND")
    return a & b

def OR(a, b):
    used.append("OR")
    return a | b

def f1(a, b):
    # TODO: 게이트 1개로 작성합니다.
    return OR(OR(AND(a, b), AND(a, NOT(b))), AND(NOT(a), b))

def f2(a, b, c):
    # TODO: 게이트 2개로 작성합니다.
    return OR(OR(AND(AND(a, b), NOT(c)), AND(AND(a, b), c)),
              AND(AND(NOT(a), b), c))

def f3(a, b, c):
    # TODO: 게이트 3개로 작성합니다.
    return OR(AND(NOT(a), NOT(b)), AND(NOT(a), NOT(c)))

for f, inputs in [(f1, (1, 0)), (f2, (1, 1, 0)),
                  (f3, (0, 1, 0))]:
    used.clear()
    print(f.__name__, f(*inputs), "게이트", len(used), "개")
`,
    tests: py`
def gates(f, n):
    """입력마다 출력을 구하고, 가장 많이 사용한 게이트 수를 함께 반환한다"""
    outputs, most = [], 0
    for row in range(2 ** n):
        bits = [row >> (n - 1 - i) & 1 for i in range(n)]
        used.clear()
        outputs.append(f(*bits))
        assert used or outputs[-1] in bits, "NOT, AND, OR 함수로 계산해야 합니다"
        most = max(most, len(used))
    return outputs, most

@test("f1: 출력이 처음 식과 같고 게이트가 1개 이하이다")
def _():
    outputs, most = gates(f1, 2)
    assert outputs == [0, 1, 1, 1], f"00부터 11까지의 출력: {outputs}"
    assert most <= 1, f"사용한 게이트: {most}개"

@test("f2: 출력이 처음 식과 같고 게이트가 2개 이하이다")
def _():
    outputs, most = gates(f2, 3)
    assert outputs == [0, 0, 0, 1, 0, 0, 1, 1], f"000부터 111까지의 출력: {outputs}"
    assert most <= 2, f"사용한 게이트: {most}개"

@test("f3: 출력이 처음 식과 같고 게이트가 3개 이하이다")
def _():
    outputs, most = gates(f3, 3)
    assert outputs == [1, 1, 1, 0, 0, 0, 0, 0], f"000부터 111까지의 출력: {outputs}"
    assert most <= 3, f"사용한 게이트: {most}개"
`,
    hints: [
      "`f1`은 진리표를 먼저 작성합니다. 출력이 0인 행이 하나뿐인 게이트를 찾으면 됩니다. `f2`는 본문에서 줄인 식과 같습니다. `f3`은 두 항에 공통으로 있는 $\\overline{A}$를 분배 법칙으로 묶습니다.",
      "`f3`에서 묶은 식 $\\overline{A} \\cdot (\\overline{B} + \\overline{C})$를 그대로 작성하면 게이트가 다섯 개입니다. 괄호 안의 식에 드모르간 법칙을 거꾸로 적용하면 부정이 하나로 줄어듭니다. 부정 두 개를 AND로 연결한 부분에 드모르간 법칙을 한 번 더 적용합니다.",
      "`f1`은 `OR(a, b)`, `f2`는 `AND(b, OR(a, c))`입니다. `f3`은 $\\overline{A} \\cdot \\overline{B \\cdot C} = \\overline{A + B \\cdot C}$이므로 `NOT(OR(a, AND(b, c)))`입니다.",
    ],
    solution: py`
used = []  # 사용한 게이트의 이름을 기록합니다.

def NOT(a):
    used.append("NOT")
    return 1 - a

def AND(a, b):
    used.append("AND")
    return a & b

def OR(a, b):
    used.append("OR")
    return a | b

def f1(a, b):
    return OR(a, b)

def f2(a, b, c):
    return AND(b, OR(a, c))

def f3(a, b, c):
    return NOT(OR(a, AND(b, c)))

for f, inputs in [(f1, (1, 0)), (f2, (1, 1, 0)),
                  (f3, (0, 1, 0))]:
    used.clear()
    print(f.__name__, f(*inputs), "게이트", len(used), "개")
`,
  },
]);
