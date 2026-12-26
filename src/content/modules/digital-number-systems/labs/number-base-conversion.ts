import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "진법 변환 함수 만들기",
    prompt: md`
정수를 이진수나 십육진수 문자열로 바꾸는 함수와, 반대로 문자열을 정수로 바꾸는 함수를 완성합니다. Python의 \`bin\`, \`hex\`, \`int(문자열, 기수)\`를 사용하지 않고 본문의 계산 과정을 직접 작성합니다.

**1. \`to_base(n, base)\`**: 정수를 문자열로 바꿉니다.

- 전달받는 값: 0 이상인 정수 \`n\`, 기수 \`base\`(2부터 16까지)
- 반환하는 값: \`n\`을 기수 \`base\`로 나타낸 문자열. 10 이상인 숫자는 대문자 A~F로 적습니다.
- \`n\`이 0이면 \`"0"\`을 반환합니다.

**2. \`from_base(text, base)\`**: 문자열을 정수로 바꿉니다.

- 전달받는 값: 숫자와 대문자 A~F로 이루어진 문자열 \`text\`, 기수 \`base\`
- 반환하는 값: 문자열이 나타내는 정수

시작 코드의 \`DIGITS\`는 숫자로 사용할 문자를 차례로 담은 문자열입니다. \`DIGITS[13]\`은 \`"D"\`이고, \`DIGITS.index("D")\`는 13입니다.

\`from_base\`는 왼쪽 문자부터 하나씩 읽으며 \`지금까지의 값 × 기수 + 새 숫자\`를 계산합니다. \`from_base("2D", 16)\`은 다음과 같이 계산합니다.

| 읽은 문자 | 계산 | 값 |
| :---: | --- | ---: |
| 없음 | 시작 | 0 |
| \`2\` | $0 \times 16 + 2$ | 2 |
| \`D\` | $2 \times 16 + 13$ | 45 |

| 호출 | 결과 |
| --- | --- |
| \`to_base(45, 2)\` | \`"101101"\` |
| \`to_base(45, 16)\` | \`"2D"\` |
| \`from_base("101101", 2)\` | \`45\` |
`,
    starter: py`
DIGITS = "0123456789ABCDEF"

def to_base(n, base):
    if n == 0:
        return "0"
    text = ""
    # TODO: n이 0보다 큰 동안 나머지에 해당하는 문자를 text의 앞에
    # 붙이고, n을 몫으로 바꿉니다.
    return text

def from_base(text, base):
    value = 0
    for ch in text:
        # TODO: value에 base를 곱하고 ch가 나타내는 수를 더합니다.
        pass
    return value

print(to_base(45, 2), to_base(45, 16))
print(from_base("101101", 2), from_base("2D", 16))
`,
    tests: py`
@test("to_base: 이진수로 변환한다")
def _():
    want = {0: "0", 1: "1", 2: "10", 13: "1101", 45: "101101", 256: "100000000"}
    for n, text in want.items():
        assert to_base(n, 2) == text, f"{n}의 결과: {to_base(n, 2)}"

@test("to_base: 십육진수에서 10 이상은 문자로 적는다")
def _():
    want = {10: "A", 45: "2D", 255: "FF", 4096: "1000", 51966: "CAFE"}
    for n, text in want.items():
        assert to_base(n, 16) == text, f"{n}의 결과: {to_base(n, 16)}"

@test("from_base: 문자열을 정수로 변환한다")
def _():
    assert from_base("1101", 2) == 13, f"결과: {from_base('1101', 2)}"
    assert from_base("C8", 16) == 200, f"결과: {from_base('C8', 16)}"
    assert from_base("0", 2) == 0
    assert from_base("253", 10) == 253

@test("변환한 결과를 다시 변환하면 처음 값이 된다")
def _():
    for base in (2, 8, 10, 16):
        for n in range(300):
            assert from_base(to_base(n, base), base) == n, f"기수 {base}, 값 {n}"
`,
    hints: [
      "`to_base`는 본문의 나눗셈 표와 같은 과정입니다. 나머지는 낮은 자리부터 정해지므로 새 문자를 문자열의 앞에 붙입니다. `from_base`는 문제에 있는 표를 그대로 코드로 옮깁니다.",
      "`text = text + 새 문자`로 뒤에 붙이면 순서가 거꾸로 됩니다. `n`을 몫으로 바꾸는 줄이 없으면 반복이 끝나지 않습니다. 나머지는 `DIGITS`에서 문자로 바꾸어 붙입니다.",
      "`while n > 0:` 아래에 `text = DIGITS[n % base] + text`와 `n = n // base`를 작성합니다. `from_base`에는 `value = value * base + DIGITS.index(ch)`를 작성합니다.",
    ],
    solution: py`
DIGITS = "0123456789ABCDEF"

def to_base(n, base):
    if n == 0:
        return "0"
    text = ""
    while n > 0:
        text = DIGITS[n % base] + text
        n = n // base
    return text

def from_base(text, base):
    value = 0
    for ch in text:
        value = value * base + DIGITS.index(ch)
    return value

print(to_base(45, 2), to_base(45, 16))
print(from_base("101101", 2), from_base("2D", 16))
`,
  },
  {
    key: "ex2",
    title: "소수를 이진수로 변환하고 오차 확인하기",
    prompt: md`
소수를 정해진 자릿수의 이진수로 바꾸고, 그 이진수가 실제로 나타내는 값을 구합니다.

**1. \`fraction_bits(x, places)\`**: 소수를 이진수로 바꿉니다.

- 전달받는 값: 0 이상 1 미만인 소수 \`x\`, 구할 비트 수 \`places\`
- 반환하는 값: 소수점 아래 비트를 이어 쓴 문자열. 길이는 항상 \`places\`입니다.

1. \`x\`에 2를 곱합니다.
2. 결과가 1 이상이면 비트는 \`"1"\`이고, 결과에서 1을 뺍니다. 1보다 작으면 비트는 \`"0"\`입니다.
3. 두 단계를 \`places\`번 반복합니다. 남은 비트는 버립니다.

**2. \`fraction_value(bits)\`**: 비트열이 나타내는 소수를 구합니다.

- 전달받는 값: 소수점 아래 비트를 이어 쓴 문자열 \`bits\`
- 반환하는 값: 가중치 $0.5, 0.25, 0.125, \dots$ 가운데 비트가 \`"1"\`인 자리의 합

| 호출 | 결과 |
| --- | --- |
| \`fraction_bits(0.625, 4)\` | \`"1010"\` |
| \`fraction_bits(0.1, 8)\` | \`"00011001"\` |
| \`fraction_value("101")\` | \`0.625\` |
| \`fraction_value("00011001")\` | \`0.09765625\` |

마지막 결과는 0.1보다 0.00234375 작습니다. 여덟 비트에서 남은 비트를 버렸기 때문입니다.
`,
    starter: py`
def fraction_bits(x, places):
    bits = ""
    for _ in range(places):
        x = x * 2
        # TODO: x가 1 이상이면 "1"을 붙이고 x에서 1을 뺍니다.
        # 아니면 "0"을 붙입니다.
    return bits

def fraction_value(bits):
    value, weight = 0.0, 0.5
    for bit in bits:
        # TODO: bit가 "1"이면 weight를 더하고,
        # 다음 자리를 위해 weight를 절반으로 줄입니다.
        pass
    return value

for places in [4, 8, 16]:
    bits = fraction_bits(0.1, places)
    print(places, bits, fraction_value(bits))
`,
    tests: py`
@test("fraction_bits: 정확하게 나타낼 수 있는 소수")
def _():
    assert fraction_bits(0.625, 3) == "101", f"결과: {fraction_bits(0.625, 3)}"
    assert fraction_bits(0.625, 5) == "10100", "남은 자리는 0으로 채워집니다"
    assert fraction_bits(0.5, 1) == "1"

@test("fraction_bits: 0.1은 같은 비트가 반복된다")
def _():
    assert fraction_bits(0.1, 8) == "00011001", f"결과: {fraction_bits(0.1, 8)}"
    assert fraction_bits(0.1, 16) == "0001100110011001", f"결과: {fraction_bits(0.1, 16)}"

@test("fraction_value: 비트가 1인 자리의 가중치를 더한다")
def _():
    assert approx(fraction_value("101"), 0.625, 1e-12)
    assert approx(fraction_value("011"), 0.375, 1e-12), f"결과: {fraction_value('011')}"
    assert approx(fraction_value("00011001"), 0.09765625, 1e-12)

@test("비트를 늘릴수록 0.1과의 차이가 줄어든다")
def _():
    gaps = [0.1 - fraction_value(fraction_bits(0.1, n)) for n in (4, 8, 16)]
    assert gaps[0] > gaps[1] > gaps[2] > 0, f"차이: {gaps}"
`,
    hints: [
      "`fraction_bits`는 곱한 결과의 정수 부분을 비트로 기록하고 소수 부분만 남기는 과정을 반복합니다. `fraction_value`는 첫 자리의 가중치 0.5에서 시작해 한 자리 옮길 때마다 절반으로 줄입니다.",
      "비트를 `\"1\"`로 기록한 뒤 `x`에서 1을 빼지 않으면 다음 결과가 계속 1 이상이 됩니다. `weight`를 줄이는 줄은 비트가 `\"0\"`인 자리에서도 실행해야 하므로 `if`의 바깥에 둡니다.",
      "`if x >= 1:` 아래에 `bits += \"1\"`과 `x -= 1`을, `else:` 아래에 `bits += \"0\"`을 작성합니다. `fraction_value`에는 `if bit == \"1\":` 아래에 `value += weight`를 쓰고, 그다음 줄에 `weight /= 2`를 작성합니다.",
    ],
    solution: py`
def fraction_bits(x, places):
    bits = ""
    for _ in range(places):
        x = x * 2
        if x >= 1:
            bits += "1"
            x -= 1
        else:
            bits += "0"
    return bits

def fraction_value(bits):
    value, weight = 0.0, 0.5
    for bit in bits:
        if bit == "1":
            value += weight
        weight /= 2
    return value

for places in [4, 8, 16]:
    bits = fraction_bits(0.1, places)
    print(places, bits, fraction_value(bits))
`,
  },
]);
