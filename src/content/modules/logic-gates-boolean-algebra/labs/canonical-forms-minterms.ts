import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "진리표에서 곱의 합과 합의 곱 만들기",
    prompt: md`
진리표의 출력을 전달받아 논리식을 문자열로 만드는 함수 두 개를 완성합니다. 부정은 변수 뒤에 작은따옴표를 붙여 \`A'\`로 적습니다.

- 전달받는 값: 0번 행부터 차례로 적은 출력의 리스트 \`outputs\`, 변수 이름을 이어 쓴 문자열 \`names\`. \`names\`가 \`"ABC"\`이면 \`outputs\`의 길이는 8입니다.

**1. \`sop(outputs, names)\`**: 곱의 합을 반환합니다. 출력이 1인 행마다 최소항을 만들어 \`" + "\`로 연결합니다. 1인 행이 없으면 \`"0"\`을 반환합니다.

**2. \`pos(outputs, names)\`**: 합의 곱을 반환합니다. 출력이 0인 행마다 최대항을 \`(A+B')\`처럼 괄호로 묶어 공백 없이 이어 씁니다. 0인 행이 없으면 \`"1"\`을 반환합니다.

| 호출 | 결과 |
| --- | --- |
| \`sop([0, 1, 1, 0], "AB")\` | \`"A'B + AB'"\` |
| \`pos([0, 1, 1, 0], "AB")\` | \`"(A+B)(A'+B')"\` |
| \`sop([0, 0, 0, 0], "AB")\` | \`"0"\` |
`,
    starter: py`
def sop(outputs, names):
    terms = []
    for row, output in enumerate(outputs):
        bits = f"{row:0{len(names)}b}"
        # TODO: output이 1이면 최소항을 만들어 terms에 추가합니다.
    return " + ".join(terms)

def pos(outputs, names):
    terms = []
    for row, output in enumerate(outputs):
        bits = f"{row:0{len(names)}b}"
        # TODO: output이 0이면 괄호로 묶은 최대항을
        # terms에 추가합니다.
    return "".join(terms)

print(sop([0, 1, 1, 0], "AB"))
print(pos([0, 1, 1, 0], "AB"))
print(sop([0, 0, 0, 1, 0, 1, 1, 1], "ABC"))
`,
    tests: py`
@test("sop: 출력이 1인 행의 최소항을 더한다")
def _():
    assert sop([0, 1, 1, 0], "AB") == "A'B + AB'", f"결과: {sop([0, 1, 1, 0], 'AB')}"
    got = sop([0, 0, 0, 1, 0, 1, 1, 1], "ABC")
    assert got == "A'BC + AB'C + ABC' + ABC", f"결과: {got}"

@test("pos: 출력이 0인 행의 최대항을 곱한다")
def _():
    assert pos([0, 1, 1, 0], "AB") == "(A+B)(A'+B')", f"결과: {pos([0, 1, 1, 0], 'AB')}"
    got = pos([1, 1, 1, 1, 0, 1, 1, 1], "ABC")
    assert got == "(A'+B+C)", f"결과: {got}"

@test("항이 없으면 sop은 0, pos는 1을 반환한다")
def _():
    assert sop([0, 0], "A") == "0", f"결과: {sop([0, 0], 'A')!r}"
    assert pos([1, 1], "A") == "1", f"결과: {pos([1, 1], 'A')!r}"

@test("변수가 네 개여도 사용할 수 있다")
def _():
    outputs = [0] * 16
    outputs[10] = 1
    assert sop(outputs, "ABCD") == "AB'CD'", f"결과: {sop(outputs, 'ABCD')}"
`,
    hints: [
      "행마다 변수 이름과 비트를 `zip(names, bits)`로 짝지어 항을 만듭니다. `sop`과 `pos`는 사용하는 행, 부정하는 조건, 연결하는 방법이 서로 반대입니다.",
      "최소항은 값이 `\"0\"`인 변수를, 최대항은 값이 `\"1\"`인 변수를 부정합니다. 항이 없을 때 `join`의 결과는 빈 문자열이므로 `\"0\"`과 `\"1\"`을 따로 반환해야 합니다.",
      "최소항은 `\"\".join(n if b == \"1\" else n + \"'\" for n, b in zip(names, bits))`입니다. 최대항은 `\"(\" + \"+\".join(n + \"'\" if b == \"1\" else n for n, b in zip(names, bits)) + \")\"`입니다. 반환은 `return \" + \".join(terms) or \"0\"`처럼 쓰면 빈 문자열일 때 뒤의 값이 반환됩니다.",
    ],
    solution: py`
def sop(outputs, names):
    terms = []
    for row, output in enumerate(outputs):
        bits = f"{row:0{len(names)}b}"
        if output == 1:
            terms.append("".join(n if b == "1" else n + "'"
                                 for n, b in zip(names, bits)))
    return " + ".join(terms) or "0"

def pos(outputs, names):
    terms = []
    for row, output in enumerate(outputs):
        bits = f"{row:0{len(names)}b}"
        if output == 0:
            terms.append("(" + "+".join(n + "'" if b == "1" else n
                                        for n, b in zip(names, bits)) + ")")
    return "".join(terms) or "1"

print(sop([0, 1, 1, 0], "AB"))
print(pos([0, 1, 1, 0], "AB"))
print(sop([0, 0, 0, 1, 0, 1, 1, 1], "ABC"))
`,
  },
  {
    key: "ex2",
    title: "최소항 번호로 회로 계산하기",
    prompt: md`
최소항의 번호만 전달받아 출력을 계산하는 함수와, 두 표현 사이를 변환하는 함수를 완성합니다.

**1. \`minterm(row, bits)\`**: \`row\`번 최소항의 값을 게이트 연산으로 구합니다.

- 전달받는 값: 행 번호 \`row\`, 현재 입력을 담은 리스트 \`bits\`(예: \`[1, 0, 1]\`)
- 반환하는 값: 입력이 \`row\`번 행과 같으면 1, 다르면 0
- 변수마다 \`row\`의 비트가 1이면 입력을 그대로, 0이면 부정한 값을 사용하고, 모든 값을 AND로 연결합니다.

**2. \`evaluate(rows, bits)\`**: 최소항 번호의 리스트 \`rows\`로 정의된 함수의 출력을 구합니다. 각 최소항의 값을 OR로 연결합니다.

**3. \`maxterm_rows(rows, n)\`**: 변수가 \`n\`개인 함수의 최소항 번호를 전달받아 최대항 번호의 리스트를 작은 수부터 반환합니다.

| 호출 | 결과 |
| --- | --- |
| \`minterm(5, [1, 0, 1])\` | \`1\` |
| \`minterm(5, [1, 1, 1])\` | \`0\` |
| \`evaluate([3, 5, 6, 7], [1, 1, 0])\` | \`1\` |
| \`maxterm_rows([3, 5, 6, 7], 3)\` | \`[0, 1, 2, 4]\` |
`,
    starter: py`
def minterm(row, bits):
    n = len(bits)
    result = 1
    for i, bit in enumerate(bits):
        want = row >> (n - 1 - i) & 1  # row의 i번째 비트
        # TODO: want가 1이면 bit를, 0이면 부정한 값을
        # result와 AND로 연결합니다.
    return result

def evaluate(rows, bits):
    result = 0
    # TODO: rows의 모든 최소항을 OR로 연결합니다.
    return result

def maxterm_rows(rows, n):
    # TODO: 0부터 2 ** n - 1까지에서 rows에 없는 번호를 모읍니다.
    return []

print(minterm(5, [1, 0, 1]), minterm(5, [1, 1, 1]))
print(evaluate([3, 5, 6, 7], [1, 1, 0]))
print(maxterm_rows([3, 5, 6, 7], 3))
`,
    tests: py`
def bits_of(row, n):
    return [row >> (n - 1 - i) & 1 for i in range(n)]

@test("minterm: 자기 행에서만 1이 된다")
def _():
    for row in range(8):
        got = [minterm(row, bits_of(k, 3)) for k in range(8)]
        assert got == [int(k == row) for k in range(8)], f"{row}번 최소항의 출력: {got}"

@test("evaluate: 최소항 번호에 있는 행만 1이다")
def _():
    got = [evaluate([3, 5, 6, 7], bits_of(k, 3)) for k in range(8)]
    assert got == [0, 0, 0, 1, 0, 1, 1, 1], f"000부터 111까지의 출력: {got}"
    assert evaluate([], [1, 1]) == 0, "최소항이 없으면 항상 0입니다"

@test("evaluate: 변수가 네 개인 함수")
def _():
    rows = [0, 9, 15]
    got = [k for k in range(16) if evaluate(rows, bits_of(k, 4))]
    assert got == rows, f"출력이 1인 행: {got}"

@test("maxterm_rows: 최소항에 없는 번호를 모은다")
def _():
    assert maxterm_rows([3, 5, 6, 7], 3) == [0, 1, 2, 4], f"결과: {maxterm_rows([3, 5, 6, 7], 3)}"
    assert maxterm_rows([0, 1, 2, 3], 2) == []
    assert len(maxterm_rows([1], 4)) == 15
`,
    hints: [
      "`minterm`은 변수마다 값을 하나씩 만들어 `result`와 AND로 연결합니다. 하나라도 0이면 끝까지 0입니다. `evaluate`는 `result`를 0에서 시작해 OR로 연결합니다.",
      "`want`와 `bit`가 같을 때 1이 되어야 합니다. `want`가 0이면 `1 - bit`를 사용하지 않으면 입력이 모두 1인 행에서만 1이 됩니다.",
      "`result &= bit if want else 1 - bit`로 연결합니다. `evaluate`는 `for row in rows: result |= minterm(row, bits)`입니다. `maxterm_rows`는 `return [r for r in range(2 ** n) if r not in rows]`입니다.",
    ],
    solution: py`
def minterm(row, bits):
    n = len(bits)
    result = 1
    for i, bit in enumerate(bits):
        want = row >> (n - 1 - i) & 1
        result &= bit if want else 1 - bit
    return result

def evaluate(rows, bits):
    result = 0
    for row in rows:
        result |= minterm(row, bits)
    return result

def maxterm_rows(rows, n):
    return [r for r in range(2 ** n) if r not in rows]

print(minterm(5, [1, 0, 1]), minterm(5, [1, 1, 1]))
print(evaluate([3, 5, 6, 7], [1, 1, 0]))
print(maxterm_rows([3, 5, 6, 7], 3))
`,
  },
]);
