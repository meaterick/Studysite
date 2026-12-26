import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "진리표를 카르노 맵으로 옮기기",
    prompt: md`
진리표의 출력을 카르노 맵의 배치로 바꾸는 함수와, 두 칸이 이웃하는지 판정하는 함수를 완성합니다.

**1. \`karnaugh(outputs)\`**: 세 변수의 진리표를 카르노 맵으로 옮깁니다.

- 전달받는 값: 0번 행부터 7번 행까지의 출력을 담은 리스트 \`outputs\`
- 반환하는 값: 행 두 개를 담은 리스트. 첫째 행은 $A = 0$, 둘째 행은 $A = 1$입니다. 각 행에는 $BC$가 00, 01, 11, 10인 순서로 출력을 담습니다.
- $A$, $B$, $C$의 값으로 진리표의 행 번호를 구하면 $4A + 2B + C$입니다.

**2. \`adjacent(a, b)\`**: 두 칸의 행 번호를 전달받아 이웃하면 \`True\`를 반환합니다. 두 번호의 이진수에서 다른 비트가 정확히 하나일 때 이웃합니다.

| 호출 | 결과 |
| --- | --- |
| \`karnaugh([0, 0, 0, 1, 0, 1, 1, 1])\` | \`[[0, 0, 1, 0], [0, 1, 1, 1]]\` |
| \`adjacent(3, 7)\` | \`True\` |
| \`adjacent(1, 2)\` | \`False\` |
| \`adjacent(0, 2)\` | \`True\` |
`,
    starter: py`
def karnaugh(outputs):
    table = []
    for a in [0, 1]:
        cells = []
        for b, c in [(0, 0), (0, 1), (1, 0), (1, 1)]:
            # TODO: 열의 순서를 카르노 맵에 맞게 고칩니다.
            cells.append(outputs[4 * a + 2 * b + c])
        table.append(cells)
    return table

def adjacent(a, b):
    # TODO: a ^ b에서 1인 비트의 개수를 확인합니다.
    return abs(a - b) == 1

for row in karnaugh([0, 0, 0, 1, 0, 1, 1, 1]):
    print(row)
print(adjacent(3, 7), adjacent(1, 2), adjacent(0, 2))
`,
    tests: py`
@test("karnaugh: 행 번호가 0 1 3 2 / 4 5 7 6으로 놓인다")
def _():
    got = karnaugh([0, 1, 2, 3, 4, 5, 6, 7])
    assert got == [[0, 1, 3, 2], [4, 5, 7, 6]], f"행 번호를 그대로 넣은 결과: {got}"

@test("karnaugh: 다수결 함수의 맵")
def _():
    got = karnaugh([0, 0, 0, 1, 0, 1, 1, 1])
    assert got == [[0, 0, 1, 0], [0, 1, 1, 1]], f"결과: {got}"

@test("adjacent: 비트 하나만 다르면 이웃한다")
def _():
    assert adjacent(3, 7) is True and adjacent(5, 7) is True
    assert adjacent(0, 2) is True, "0번과 2번은 양쪽 가장자리에서 이웃합니다"
    assert adjacent(4, 6) is True

@test("adjacent: 두 비트 이상 다르거나 같은 칸이면 이웃하지 않는다")
def _():
    assert adjacent(1, 2) is False, "001과 010은 두 비트가 다릅니다"
    assert adjacent(3, 4) is False
    assert adjacent(6, 6) is False
`,
    hints: [
      "`karnaugh`는 반복의 구조를 그대로 두고 열의 순서만 고치면 됩니다. `adjacent`는 두 수의 차이가 아니라 서로 다른 비트의 개수로 판정합니다.",
      "번호의 차이가 1인 1번과 2번은 이웃하지 않고, 차이가 4인 3번과 7번은 이웃합니다. `a ^ b`는 다른 비트만 1로 만들므로, 이 값의 이진수에서 1의 개수를 셉니다.",
      "열의 순서는 `[(0, 0), (0, 1), (1, 1), (1, 0)]`입니다. `adjacent`는 `return bin(a ^ b).count(\"1\") == 1`입니다.",
    ],
    solution: py`
def karnaugh(outputs):
    table = []
    for a in [0, 1]:
        cells = []
        for b, c in [(0, 0), (0, 1), (1, 1), (1, 0)]:
            cells.append(outputs[4 * a + 2 * b + c])
        table.append(cells)
    return table

def adjacent(a, b):
    return bin(a ^ b).count("1") == 1

for row in karnaugh([0, 0, 0, 1, 0, 1, 1, 1]):
    print(row)
print(adjacent(3, 7), adjacent(1, 2), adjacent(0, 2))
`,
  },
  {
    key: "ex2",
    title: "묶음에서 곱항 구하기",
    prompt: md`
카르노 맵에서 묶은 칸의 번호를 전달받아 곱항을 구하는 함수 \`group_term(cells, names)\`를 완성합니다.

- 전달받는 값: 묶은 칸의 번호를 담은 리스트 \`cells\`, 변수 이름을 이어 쓴 문자열 \`names\`(예: \`"ABC"\`)
- 반환하는 값: 곱항 문자열. 부정은 \`A'\`처럼 작은따옴표로 적습니다. 올바른 묶음이 아니면 \`None\`을 반환합니다.

다음 순서로 계산합니다.

1. 변수마다 묶음 안의 모든 칸에서 값이 같은지 확인합니다.
2. 값이 같은 변수만 남깁니다. 값이 0이면 작은따옴표를 붙입니다.
3. 값이 바뀌는 변수가 $k$개이면 올바른 묶음은 정확히 $2^k$칸입니다. 칸의 수가 다르면 \`None\`을 반환합니다.
4. 남은 변수가 없으면 \`"1"\`을 반환합니다.

| 호출 | 결과 | 이유 |
| --- | --- | --- |
| \`group_term([3, 7], "ABC")\` | \`"BC"\` | $A$만 바뀝니다 |
| \`group_term([0, 2, 4, 6], "ABC")\` | \`"C'"\` | $A$와 $B$가 바뀝니다 |
| \`group_term([4, 5, 7], "ABC")\` | \`None\` | $B$와 $C$가 바뀌는데 네 칸이 아닙니다 |
| \`group_term([1, 2], "ABC")\` | \`None\` | $B$와 $C$가 바뀌는데 두 칸뿐입니다 |
`,
    starter: py`
def group_term(cells, names):
    n = len(names)
    rows = [f"{cell:0{n}b}" for cell in cells]
    text = ""
    changing = 0  # 값이 바뀌는 변수의 수
    for i, name in enumerate(names):
        values = set(row[i] for row in rows)
        # TODO: 값이 한 종류이면 변수를 남기고,
        # 두 종류이면 changing을 늘립니다.
    # TODO: 칸의 수가 2 ** changing이 아니면 None을 반환합니다.

    # TODO: 남은 변수가 없으면 "1"을 반환합니다.
    return text

print(group_term([3, 7], "ABC"))
print(group_term([0, 2, 4, 6], "ABC"))
print(group_term([4, 5, 7], "ABC"))
`,
    tests: py`
@test("group_term: 두 칸을 묶으면 변수 하나가 없어진다")
def _():
    want = {(3, 7): "BC", (5, 7): "AC", (6, 7): "AB", (1, 3): "A'C", (0, 2): "A'C'"}
    for cells, term in want.items():
        got = group_term(list(cells), "ABC")
        assert got == term, f"{cells}의 결과: {got}"

@test("group_term: 네 칸과 여덟 칸의 묶음")
def _():
    assert group_term([0, 2, 4, 6], "ABC") == "C'", f"결과: {group_term([0, 2, 4, 6], 'ABC')}"
    assert group_term([4, 5, 6, 7], "ABC") == "A"
    assert group_term(list(range(8)), "ABC") == "1", "남은 변수가 없으면 1입니다"

@test("group_term: 한 칸이면 최소항이 된다")
def _():
    assert group_term([5], "ABC") == "AB'C", f"결과: {group_term([5], 'ABC')}"

@test("group_term: 올바른 묶음이 아니면 None을 반환한다")
def _():
    assert group_term([4, 5, 7], "ABC") is None, "세 칸은 묶을 수 없습니다"
    assert group_term([1, 2], "ABC") is None, "두 비트가 다른 칸은 묶을 수 없습니다"
    assert group_term([0, 1, 2, 7], "ABC") is None

@test("group_term: 변수가 네 개여도 사용할 수 있다")
def _():
    assert group_term([0, 2, 8, 10], "ABCD") == "B'D'", f"결과: {group_term([0, 2, 8, 10], 'ABCD')}"
`,
    hints: [
      "변수마다 두 경우로 나눕니다. `values`의 원소가 하나이면 값이 같은 변수이고, 두 개이면 값이 바뀌는 변수입니다. 반복이 끝난 뒤 칸의 수를 확인합니다.",
      "칸의 수를 확인하는 조건이 없으면 `[4, 5, 7]`도 `A`로 계산되어 0인 칸을 포함하게 됩니다. `values`는 집합이므로 `\"1\" in values`로 값이 무엇인지 확인합니다.",
      "반복 안에는 `if len(values) == 2: changing += 1`과 `elif \"1\" in values: text += name`, `else: text += name + \"'\"`를 작성합니다. 그다음 `if len(cells) != 2 ** changing: return None`, 마지막에 `return text or \"1\"`을 작성합니다.",
    ],
    solution: py`
def group_term(cells, names):
    n = len(names)
    rows = [f"{cell:0{n}b}" for cell in cells]
    text = ""
    changing = 0
    for i, name in enumerate(names):
        values = set(row[i] for row in rows)
        if len(values) == 2:
            changing += 1
        elif "1" in values:
            text += name
        else:
            text += name + "'"
    if len(cells) != 2 ** changing:
        return None
    return text or "1"

print(group_term([3, 7], "ABC"))
print(group_term([0, 2, 4, 6], "ABC"))
print(group_term([4, 5, 7], "ABC"))
`,
  },
]);
