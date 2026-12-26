import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "자리올림을 계산하는 덧셈 함수",
    prompt: md`
비트열 두 개를 최하위 비트부터 한 자리씩 더하는 함수 \`add_bits(a, b, carry_in=0)\`를 완성합니다. 정수로 바꾸어 한 번에 더하지 않고, 본문의 표처럼 자리마다 합과 자리올림을 계산합니다.

- 전달받는 값: 길이가 같은 비트열 \`a\`, \`b\`와 최하위 비트로 올라온 자리올림 \`carry_in\`. \`carry_in\`을 전달하지 않으면 0입니다.
- 반환하는 값: \`(결과 비트열, 캐리, 오버플로)\`. 캐리와 오버플로는 정수 0 또는 1입니다.

자리마다 다음 순서로 계산합니다.

1. 두 비트와 올라온 자리올림을 더해 \`total\`을 구합니다. \`total\`은 0부터 3까지입니다.
2. 그 자리의 비트는 \`total\`을 2로 나눈 나머지이고, 윗자리로 올리는 값은 몫입니다.
3. 최상위 비트를 계산할 때는 들어온 자리올림을 따로 저장합니다. 나간 자리올림과 다르면 오버플로는 1입니다.

| 호출 | 결과 |
| --- | --- |
| \`add_bits("0110", "0011")\` | \`("1001", 0, 1)\` |
| \`add_bits("1101", "0110")\` | \`("0011", 1, 0)\` |
| \`add_bits("0110", "1100", 1)\` | \`("0011", 1, 0)\` |

첫 번째 호출의 결과를 2의 보수로 읽으면 $6 + 3$이 $-7$이 되므로 오버플로가 1입니다. 마지막 호출은 $6 - 3$을 덧셈으로 바꾼 계산입니다.
`,
    starter: py`
def add_bits(a, b, carry_in=0):
    result = ""
    carry = carry_in
    into_top = 0  # 최상위 비트로 들어온 자리올림
    for i in range(len(a) - 1, -1, -1):
        if i == 0:
            into_top = carry
        total = int(a[i]) + int(b[i]) + carry
        # TODO: 그 자리의 비트를 result의 앞에 붙이고,
        # carry를 윗자리로 올리는 값으로 바꿉니다.
    # TODO: 두 자리올림을 비교해 오버플로를 구합니다.
    overflow = 0
    return result, carry, overflow

print(add_bits("0110", "0011"))
print(add_bits("1101", "0110"))
print(add_bits("0110", "1100", 1))
`,
    tests: py`
def signed(bits):
    u = int(bits, 2)
    return u - 2 ** len(bits) if bits[0] == "1" else u

@test("add_bits: 자리올림이 이어지는 덧셈의 결과")
def _():
    assert add_bits("0110", "0011")[0] == "1001", f"결과: {add_bits('0110', '0011')[0]}"
    assert add_bits("0111", "0001")[0] == "1000", f"결과: {add_bits('0111', '0001')[0]}"
    assert add_bits("00000001", "01111111")[0] == "10000000"

@test("add_bits: 캐리는 부호 없는 합이 범위를 넘을 때만 1이다")
def _():
    for a in range(16):
        for b in range(16):
            got = add_bits(f"{a:04b}", f"{b:04b}")
            assert got[1] == int(a + b > 15), f"{a:04b} + {b:04b}의 캐리: {got[1]}"

@test("add_bits: 오버플로는 2의 보수의 합이 범위를 벗어날 때만 1이다")
def _():
    for a in range(16):
        for b in range(16):
            x, y = f"{a:04b}", f"{b:04b}"
            got = add_bits(x, y)
            exact = signed(x) + signed(y)
            assert got[2] == int(not -8 <= exact <= 7), f"{x} + {y}의 오버플로: {got[2]}"

@test("add_bits: carry_in이 1이면 최하위 비트에 1을 더한다")
def _():
    assert add_bits("0110", "1100", 1) == ("0011", 1, 0), f"결과: {add_bits('0110', '1100', 1)}"
    assert add_bits("0000", "0000", 1) == ("0001", 0, 0)
`,
    hints: [
      "반복은 오른쪽 끝에서 시작해 왼쪽으로 이동합니다. 자리마다 비트와 자리올림을 함께 구해야 합니다. `into_top`은 시작 코드가 이미 저장하므로, 반복이 끝난 뒤 `carry`와 비교합니다.",
      "새로 구한 비트는 왼쪽 자리의 비트이므로 `result`의 앞에 붙입니다. `carry`를 바꾸는 줄은 `total`을 사용한 다음에 실행합니다. 최상위 비트를 계산하고 나면 `carry`가 나간 자리올림입니다.",
      "반복 안에 `result = str(total % 2) + result`와 `carry = total // 2`를 작성합니다. 오버플로는 `overflow = int(into_top != carry)`입니다. `int(True)`는 1, `int(False)`는 0입니다.",
    ],
    solution: py`
def add_bits(a, b, carry_in=0):
    result = ""
    carry = carry_in
    into_top = 0
    for i in range(len(a) - 1, -1, -1):
        if i == 0:
            into_top = carry
        total = int(a[i]) + int(b[i]) + carry
        result = str(total % 2) + result
        carry = total // 2
    overflow = int(into_top != carry)
    return result, carry, overflow

print(add_bits("0110", "0011"))
print(add_bits("1101", "0110"))
print(add_bits("0110", "1100", 1))
`,
  },
  {
    key: "ex2",
    title: "뺄셈 결과를 부호에 따라 판정하기",
    prompt: md`
여덟 비트 정수 두 개의 뺄셈을 덧셈으로 계산하고, 값을 읽는 방법에 따라 결과가 맞는지 판정합니다.

**1. \`subtract(a, b)\`**: 여덟 비트 뺄셈을 계산합니다.

- 전달받는 값: 0부터 255까지의 정수 \`a\`, \`b\`. 여덟 비트의 비트열을 부호 없는 수로 읽은 값입니다.
- 반환하는 값: \`(결과, 캐리)\`. 결과도 0부터 255까지의 정수입니다.

1. \`b\`의 여덟 비트를 모두 반전합니다. \`b ^ 255\`로 계산할 수 있습니다. \`^\`는 두 비트가 다르면 1이 되는 연산이므로, 모든 비트가 1인 255와 계산하면 비트가 반전됩니다.
2. \`a\`, 반전한 값, 1을 더합니다.
3. 합의 아래 여덟 비트가 결과이고, 그 위의 비트가 캐리입니다.

**2. \`is_correct(a, b, signed)\`**: 뺄셈의 결과가 맞으면 \`True\`를 반환합니다.

- \`signed\`가 \`False\`이면 부호 없는 수로 읽습니다. 캐리가 1일 때만 맞습니다.
- \`signed\`가 \`True\`이면 2의 보수로 읽습니다. \`a\`와 \`b\`를 2의 보수로 읽은 정확한 차가 $-128$부터 127까지이면 맞습니다.

| 호출 | 결과 | 이유 |
| --- | --- | --- |
| \`subtract(5, 3)\` | \`(2, 1)\` | 5가 3 이상이므로 캐리가 1입니다 |
| \`subtract(3, 5)\` | \`(254, 0)\` | 254는 2의 보수로 $-2$입니다 |
| \`is_correct(3, 5, signed=False)\` | \`False\` | 부호 없는 수로는 $-2$를 나타낼 수 없습니다 |
| \`is_correct(3, 5, signed=True)\` | \`True\` | $-2$는 2의 보수의 범위 안에 있습니다 |
`,
    starter: py`
def subtract(a, b):
    # TODO: a + (b를 반전한 값) + 1을 계산합니다.
    # 그 값을 결과와 캐리로 나눕니다.
    return a - b, 0

def to_signed(u):
    return u - 256 if u >= 128 else u

def is_correct(a, b, signed):
    # TODO: 부호 없는 수는 캐리로 판정하고,
    # 2의 보수는 정확한 차의 범위로 판정합니다.
    return True

print(subtract(5, 3), subtract(3, 5))
print(is_correct(3, 5, signed=False),
      is_correct(3, 5, signed=True))
`,
    tests: py`
@test("subtract: 큰 수에서 작은 수를 뺀다")
def _():
    assert subtract(5, 3) == (2, 1), f"결과: {subtract(5, 3)}"
    assert subtract(200, 200) == (0, 1), f"결과: {subtract(200, 200)}"

@test("subtract: 작은 수에서 큰 수를 빼면 캐리가 0이다")
def _():
    assert subtract(3, 5) == (254, 0), f"결과: {subtract(3, 5)}"
    assert subtract(0, 1) == (255, 0), f"결과: {subtract(0, 1)}"

@test("is_correct: 부호 없는 수는 a가 b 이상일 때 맞다")
def _():
    for a, b in [(5, 3), (7, 7), (255, 0)]:
        assert is_correct(a, b, signed=False), f"{a} - {b}"
    for a, b in [(3, 5), (0, 255)]:
        assert not is_correct(a, b, signed=False), f"{a} - {b}"

@test("is_correct: 2의 보수는 정확한 차가 범위 안일 때 맞다")
def _():
    assert is_correct(3, 5, signed=True)
    assert is_correct(0b11111011, 3, signed=True), "-5 - 3 = -8"
    assert not is_correct(100, 0b10011100, signed=True), "100 - (-100) = 200은 127보다 큽니다"
    assert not is_correct(0b10000000, 1, signed=True), "-128 - 1 = -129는 -128보다 작습니다"
`,
    hints: [
      "`subtract`에서는 먼저 세 값을 더한 합을 변수에 저장합니다. 합은 0부터 511까지이므로 아래 여덟 비트와 그 위의 한 비트로 나눌 수 있습니다. `is_correct`는 `signed`의 값에 따라 두 경우로 나누어 작성합니다.",
      "아래 여덟 비트는 `& 255`로, 그 위의 비트는 `>> 8`로 구합니다. `a - b`를 직접 계산하면 음수가 나와 0부터 255까지의 결과를 얻을 수 없습니다. 2의 보수의 정확한 차는 `to_signed`로 두 값을 각각 읽은 뒤 뺍니다.",
      "`total = a + (b ^ 255) + 1`을 구하고 `return total & 255, total >> 8`을 실행합니다. `is_correct`에는 `if not signed:` 아래에 `return subtract(a, b)[1] == 1`을 쓰고, 마지막 줄에 `return -128 <= to_signed(a) - to_signed(b) <= 127`을 작성합니다.",
    ],
    solution: py`
def subtract(a, b):
    total = a + (b ^ 255) + 1
    return total & 255, total >> 8

def to_signed(u):
    return u - 256 if u >= 128 else u

def is_correct(a, b, signed):
    if not signed:
        return subtract(a, b)[1] == 1
    return -128 <= to_signed(a) - to_signed(b) <= 127

print(subtract(5, 3), subtract(3, 5))
print(is_correct(3, 5, signed=False),
      is_correct(3, 5, signed=True))
`,
  },
]);
