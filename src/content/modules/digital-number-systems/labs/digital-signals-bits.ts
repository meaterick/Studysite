import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "전압을 논리값으로 해석하고 잡음 여유 구하기",
    prompt: md`
입력 전압을 해석하는 함수와 잡음 여유를 계산하는 함수를 완성합니다.

**1. \`read_level(volt)\`**: 전압을 논리값으로 해석합니다.

- 전달받는 값: 입력 전압 \`volt\`(단위 V)
- 반환하는 값: \`1\`, \`0\`, \`None\` 가운데 하나

1. \`volt\`가 2.0 이상이면 \`1\`을 반환합니다.
2. \`volt\`가 0.8 이하이면 \`0\`을 반환합니다.
3. 두 조건을 모두 만족하지 않으면 \`None\`을 반환합니다. \`None\`은 값이 정해지지 않았음을 나타내는 Python의 값입니다.

**2. \`noise_margins(out_low, in_low, in_high, out_high)\`**: 두 잡음 여유를 계산합니다.

- 전달받는 값: 논리 0의 출력 기준, 논리 0의 입력 기준, 논리 1의 입력 기준, 논리 1의 출력 기준
- 반환하는 값: \`(논리 0의 잡음 여유, 논리 1의 잡음 여유)\`

| 호출 | 결과 |
| --- | --- |
| \`read_level(3.1)\` | \`1\` |
| \`read_level(0.8)\` | \`0\` |
| \`read_level(1.5)\` | \`None\` |
| \`noise_margins(0.5, 1.5, 3.5, 4.5)\` | \`(1.0, 1.0)\` |
`,
    starter: py`
def read_level(volt):
    # TODO: 2.0 이상, 0.8 이하, 나머지의 세 경우로 나누어 반환합니다.
    return 1

def noise_margins(out_low, in_low, in_high, out_high):
    # TODO: 논리 0은 입력 기준 - 출력 기준,
    # 논리 1은 출력 기준 - 입력 기준입니다.
    return 0.0, 0.0

for volt in [3.1, 0.8, 1.5]:
    print(volt, "V ->", read_level(volt))
print(noise_margins(0.5, 1.5, 3.5, 4.5))
`,
    tests: py`
@test("read_level: 2.0 V 이상이면 1")
def _():
    for volt in [2.0, 2.4, 3.3]:
        assert read_level(volt) == 1, f"{volt} V의 결과: {read_level(volt)}"

@test("read_level: 0.8 V 이하이면 0")
def _():
    for volt in [0.0, 0.4, 0.8]:
        got = read_level(volt)
        assert got == 0 and got is not None, f"{volt} V의 결과: {got}"

@test("read_level: 두 기준 사이의 전압이면 None")
def _():
    for volt in [0.81, 1.5, 1.99]:
        assert read_level(volt) is None, f"{volt} V의 결과: {read_level(volt)}"

@test("noise_margins: 논리 0과 논리 1의 순서로 반환한다")
def _():
    low, high = noise_margins(0.4, 0.8, 2.0, 2.4)
    assert approx(low, 0.4, 1e-9) and approx(high, 0.4, 1e-9), f"결과: {(low, high)}"
    low, high = noise_margins(0.5, 1.5, 3.5, 4.4)
    assert approx(low, 1.0, 1e-9), f"논리 0의 잡음 여유: {low}"
    assert approx(high, 0.9, 1e-9), f"논리 1의 잡음 여유: {high}"
`,
    hints: [
      "`read_level`은 결과가 세 가지입니다. 조건을 `if`로 하나씩 확인하고, 조건이 참이면 바로 `return`으로 값을 반환합니다. 모든 조건이 거짓일 때 실행되는 마지막 줄에서 `None`을 반환합니다.",
      "기준값과 같은 전압도 범위에 포함되므로 `>`가 아니라 `>=`를, `<`가 아니라 `<=`를 사용합니다. 잡음 여유는 두 값 모두 0보다 커야 하므로, 음수가 나오면 빼는 순서를 확인합니다.",
      "`if volt >= 2.0:` 아래에 `return 1`을, `if volt <= 0.8:` 아래에 `return 0`을 작성합니다. 잡음 여유는 `return in_low - out_low, out_high - in_high`로 반환합니다.",
    ],
    solution: py`
def read_level(volt):
    if volt >= 2.0:
        return 1
    if volt <= 0.8:
        return 0
    return None

def noise_margins(out_low, in_low, in_high, out_high):
    return in_low - out_low, out_high - in_high

for volt in [3.1, 0.8, 1.5]:
    print(volt, "V ->", read_level(volt))
print(noise_margins(0.5, 1.5, 3.5, 4.5))
`,
  },
  {
    key: "ex2",
    title: "비트 조합과 필요한 비트 수 구하기",
    prompt: md`
비트의 조합을 모두 만드는 함수와 필요한 비트 수를 구하는 함수를 완성합니다.

**1. \`combinations(n)\`**: $n$비트로 만들 수 있는 조합을 모두 만듭니다.

- 전달받는 값: 비트 수 \`n\`(1 이상)
- 반환하는 값: 길이가 \`n\`인 문자열의 리스트. \`"00"\`, \`"01"\`, \`"10"\`, \`"11"\`처럼 작은 이진수부터 차례로 담습니다.

조합은 다음 규칙으로 만듭니다. 처음 리스트 \`[""]\`에는 길이가 0인 문자열 하나가 있습니다. 리스트에 있는 모든 문자열 뒤에 \`"0"\`을 붙인 것과 \`"1"\`을 붙인 것을 만들면 길이가 1 늘어납니다. 이 과정을 \`n\`번 반복합니다.

| 반복 횟수 | 리스트 |
| ---: | --- |
| 0 | \`[""]\` |
| 1 | \`["0", "1"]\` |
| 2 | \`["00", "01", "10", "11"]\` |

**2. \`bits_needed(m)\`**: \`m\`가지를 구분하는 데 필요한 최소 비트 수를 반환합니다. \`m\`은 1 이상인 정수입니다. 한 가지뿐이면 구분할 필요가 없으므로 \`bits_needed(1)\`은 0입니다.

| 호출 | 결과 |
| --- | --- |
| \`combinations(1)\` | \`["0", "1"]\` |
| \`bits_needed(7)\` | \`3\` |
| \`bits_needed(8)\` | \`3\` |
| \`bits_needed(9)\` | \`4\` |
`,
    starter: py`
def combinations(n):
    result = [""]
    for _ in range(n):
        longer = []
        for text in result:
            # TODO: text 뒤에 "0"을 붙인 문자열과 "1"을 붙인 문자열을
            # 차례로 longer에 추가합니다.
            pass
        result = longer
    return result

def bits_needed(m):
    n = 0
    # TODO: 2 ** n이 m보다 작은 동안 n을 1씩 늘립니다.
    return n

print(combinations(2))
print(bits_needed(7), bits_needed(8), bits_needed(9))
`,
    tests: py`
@test("combinations: 1비트와 2비트의 조합")
def _():
    assert combinations(1) == ["0", "1"], f"결과: {combinations(1)}"
    assert combinations(2) == ["00", "01", "10", "11"], f"결과: {combinations(2)}"

@test("combinations: 비트를 하나 늘리면 개수가 두 배가 된다")
def _():
    for n in range(1, 7):
        got = combinations(n)
        assert len(got) == 2 ** n and len(set(got)) == 2 ** n, f"{n}비트의 개수: {len(got)}"
        assert all(len(text) == n for text in got)
    assert combinations(4)[10] == "1010", "작은 이진수부터 차례로 담아야 합니다"

@test("bits_needed: 2의 거듭제곱과 그다음 수를 구분한다")
def _():
    want = {1: 0, 2: 1, 3: 2, 4: 2, 7: 3, 8: 3, 9: 4, 256: 8, 257: 9}
    for m, n in want.items():
        assert bits_needed(m) == n, f"{m}가지의 결과: {bits_needed(m)}"
`,
    hints: [
      "`combinations`는 안쪽 반복에서 문자열 하나마다 새 문자열을 두 개 만들어 `longer`에 추가합니다. `bits_needed`는 본문의 코드와 같은 방법으로 `n`을 늘리며 확인합니다.",
      "`\"0\"`을 붙인 문자열을 먼저 추가해야 작은 이진수부터 차례로 담깁니다. `bits_needed`의 조건을 `2 ** n <= m`으로 쓰면 8가지일 때 4가 되므로, 등호가 없는 `<`를 사용합니다.",
      "안쪽 반복에는 `longer.append(text + \"0\")`과 `longer.append(text + \"1\")`을 작성합니다. `bits_needed`에는 `while 2 ** n < m:`을 쓰고 그 아래에 `n = n + 1`을 작성합니다.",
    ],
    solution: py`
def combinations(n):
    result = [""]
    for _ in range(n):
        longer = []
        for text in result:
            longer.append(text + "0")
            longer.append(text + "1")
        result = longer
    return result

def bits_needed(m):
    n = 0
    while 2 ** n < m:
        n = n + 1
    return n

print(combinations(2))
print(bits_needed(7), bits_needed(8), bits_needed(9))
`,
  },
]);
