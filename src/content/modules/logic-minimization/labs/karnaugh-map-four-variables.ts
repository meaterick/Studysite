import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "곱항 묶음이 진리표를 만족하는지 검사하기",
    prompt: md`
줄인 식이 맞는지 검사하는 프로그램을 작성합니다. 곱항은 변수마다 한 글자씩 적은 문자열로 나타냅니다. \`"1"\`은 변수를 그대로, \`"0"\`은 부정해서, \`"-"\`는 항에서 없어졌다는 뜻입니다. 변수가 $ABCD$이면 다음과 같습니다.

| 곱항 | 문자열 |
| --- | :---: |
| $A$ | \`"1---"\` |
| $B \cdot \overline{D}$ | \`"-1-0"\` |
| $\overline{A} \cdot \overline{C} \cdot D$ | \`"0-01"\` |

**1. \`covers(term, row)\`**: 곱항이 진리표의 \`row\`번 행에서 1이면 \`True\`를 반환합니다. \`"-"\`가 아닌 모든 자리에서 \`row\`의 비트가 곱항의 글자와 같아야 합니다.

**2. \`check(terms, ones, dont_cares)\`**: 곱항의 리스트가 진리표를 만족하는지 검사합니다.

- 전달받는 값: 곱항의 리스트 \`terms\`, 출력이 1이어야 하는 행 번호 \`ones\`, 무관항의 행 번호 \`dont_cares\`
- 반환하는 값: \`(missing, wrong)\`
  - \`missing\`: 1이어야 하는데 어느 곱항에도 포함되지 않은 행 번호의 리스트
  - \`wrong\`: 0이어야 하는데 1이 된 행 번호의 리스트. 무관항은 넣지 않습니다.

| 호출 | 결과 |
| --- | --- |
| \`covers("-1-0", 6)\` | \`True\` |
| \`covers("-1-0", 7)\` | \`False\` |
| \`check(["1---", "-1-1", "-11-"], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15])\` | \`([], [])\` |
`,
    starter: py`
def covers(term, row):
    bits = f"{row:0{len(term)}b}"
    # TODO: "-"가 아닌 자리의 글자가 모두 같으면 True를 반환합니다.
    return term == bits

def check(terms, ones, dont_cares):
    missing, wrong = [], []
    n = len(terms[0])
    for row in range(2 ** n):
        output = any(covers(term, row) for term in terms)
        # TODO: 1이어야 하는 행에서 output이 거짓이면 missing에,
        # 0이어야 하는 행에서 output이 참이면 wrong에 추가합니다.
    return missing, wrong

print(covers("-1-0", 6), covers("-1-0", 7))
print(check(["1---", "-1-1", "-11-"],
            [5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15]))
`,
    tests: py`
@test("covers: 없어진 변수는 비교하지 않는다")
def _():
    assert covers("-1-0", 6) is True and covers("-1-0", 12) is True
    assert covers("-1-0", 7) is False and covers("-1-0", 2) is False
    assert covers("----", 11) is True, "남은 변수가 없으면 모든 행에서 1입니다"

@test("covers: 네 모서리를 묶은 항")
def _():
    got = [row for row in range(16) if covers("-0-0", row)]
    assert got == [0, 2, 8, 10], f"1이 되는 행: {got}"

@test("check: 맞는 식이면 두 리스트가 모두 비어 있다")
def _():
    got = check(["1---", "-1-1", "-11-"], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15])
    assert got == ([], []), f"결과: {got}"
    assert check(["-0-0", "-00-", "0-01"], [0, 1, 2, 5, 8, 9, 10], []) == ([], [])

@test("check: 빠진 행과 잘못 포함된 행을 찾는다")
def _():
    got = check(["-0-0"], [0, 2, 5, 8], [])
    assert got == ([5], [10]), f"결과: {got}"
    got = check(["1---"], [8, 9], [10, 11])
    assert got == ([], [12, 13, 14, 15]), f"무관항은 잘못된 행이 아닙니다. 결과: {got}"
`,
    hints: [
      "`covers`는 곱항의 글자와 행의 비트를 `zip(term, bits)`로 짝지어 비교합니다. `check`는 행마다 1이어야 하는지, 0이어야 하는지, 무관한지를 구분합니다.",
      "0이어야 하는 행은 `ones`에도 없고 `dont_cares`에도 없는 행입니다. `dont_cares`를 확인하지 않으면 무관항이 잘못된 행으로 기록됩니다.",
      "`covers`는 `return all(t == \"-\" or t == b for t, b in zip(term, bits))`입니다. `check`에는 `if row in ones and not output: missing.append(row)`와 `if output and row not in ones and row not in dont_cares: wrong.append(row)`를 작성합니다.",
    ],
    solution: py`
def covers(term, row):
    bits = f"{row:0{len(term)}b}"
    return all(t == "-" or t == b for t, b in zip(term, bits))

def check(terms, ones, dont_cares):
    missing, wrong = [], []
    n = len(terms[0])
    for row in range(2 ** n):
        output = any(covers(term, row) for term in terms)
        if row in ones and not output:
            missing.append(row)
        if output and row not in ones and row not in dont_cares:
            wrong.append(row)
    return missing, wrong

print(covers("-1-0", 6), covers("-1-0", 7))
print(check(["1---", "-1-1", "-11-"],
            [5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15]))
`,
  },
  {
    key: "ex2",
    title: "7세그먼트 표시 장치의 선분 하나 설계하기",
    prompt: md`
숫자를 표시하는 7세그먼트 표시 장치에는 가로와 세로 선분 일곱 개가 있습니다. 맨 위의 가로 선분을 a라 합니다. 네 비트 입력 $ABCD$가 나타내는 숫자에 따라 선분 a를 켜야 하는지는 다음과 같습니다.

| 숫자 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| a | 1 | 0 | 1 | 1 | 0 | 1 | 1 | 1 | 1 | 1 |

10부터 15까지는 입력되지 않으므로 무관항입니다.

카르노 맵을 종이에 그려 가장 간단한 식을 구한 뒤 두 가지를 작성합니다.

**1. \`SEGMENT_A\`**: 줄인 식의 곱항을 담은 리스트. 앞 실습과 같이 \`"1"\`, \`"0"\`, \`"-"\`로 적습니다. 곱항은 네 개 이하, \`"-"\`가 아닌 글자는 모두 합해 여섯 개 이하여야 합니다.

**2. \`segment_a(a, b, c, d)\`**: 같은 식을 \`&\`, \`|\`, \`1 - x\`로 계산해 0 또는 1을 반환하는 함수입니다.

| 호출 | 결과 |
| --- | --- |
| \`segment_a(0, 0, 0, 0)\` | \`1\` |
| \`segment_a(0, 1, 0, 0)\` | \`0\` |
`,
    starter: py`
# TODO: 카르노 맵에서 구한 곱항으로 바꿉니다.
SEGMENT_A = ["0000", "0010", "0011", "0101",
             "0110", "0111", "1000", "1001"]

def segment_a(a, b, c, d):
    # TODO: SEGMENT_A와 같은 식을 계산합니다.
    return 1

for n in range(10):
    print(n, segment_a(n >> 3 & 1, n >> 2 & 1,
                       n >> 1 & 1, n & 1))
`,
    tests: py`
ON = [0, 2, 3, 5, 6, 7, 8, 9]

def matched(term, row):
    return all(t == "-" or t == b for t, b in zip(term, f"{row:04b}"))

@test("SEGMENT_A: 0부터 9까지 켜야 할 숫자에서만 켜진다")
def _():
    got = [n for n in range(10) if any(matched(t, n) for t in SEGMENT_A)]
    assert got == ON, f"켜지는 숫자: {got}"

@test("SEGMENT_A: 곱항 4개, 변수 6개 이하로 줄인다")
def _():
    used = sum(len(t) - t.count("-") for t in SEGMENT_A)
    assert len(SEGMENT_A) <= 4, f"곱항의 수: {len(SEGMENT_A)}"
    assert used <= 6, f"사용한 변수의 수: {used}"

@test("segment_a: 0부터 9까지의 출력")
def _():
    got = [n for n in range(10) if segment_a(n >> 3 & 1, n >> 2 & 1, n >> 1 & 1, n & 1) == 1]
    assert got == ON, f"1을 반환한 숫자: {got}"

@test("segment_a: 곱항의 리스트와 같은 식이다")
def _():
    for n in range(16):
        want = int(any(matched(t, n) for t in SEGMENT_A))
        got = segment_a(n >> 3 & 1, n >> 2 & 1, n >> 1 & 1, n & 1)
        assert got == want, f"{n:04b}의 결과: 함수 {got}, 곱항 {want}"
`,
    hints: [
      "맵에 1을 여덟 개, X를 여섯 개 적습니다. 아래쪽 두 행($A = 1$)은 1과 X로만 이루어져 있으므로 여덟 칸을 한 묶음으로 만들 수 있습니다. 열 $C = 1$도 같은 방법으로 확인합니다.",
      "여덟 칸 묶음 두 개를 만들면 0번과 5번 칸이 남습니다. 0번은 네 모서리와, 5번은 $B = 1$이고 $D = 1$인 네 칸과 묶습니다. 무관항을 포함해야 네 칸이 됩니다.",
      "식은 $A + C + B \\cdot D + \\overline{B} \\cdot \\overline{D}$입니다. 리스트는 `[\"1---\", \"--1-\", \"-1-1\", \"-0-0\"]`이고, 함수는 `return a | c | (b & d) | ((1 - b) & (1 - d))`입니다.",
    ],
    solution: py`
SEGMENT_A = ["1---", "--1-", "-1-1", "-0-0"]

def segment_a(a, b, c, d):
    return a | c | (b & d) | ((1 - b) & (1 - d))

for n in range(10):
    print(n, segment_a(n >> 3 & 1, n >> 2 & 1,
                       n >> 1 & 1, n & 1))
`,
  },
]);
