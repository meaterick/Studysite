import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "2의 보수로 저장하고 다시 읽기",
    prompt: md`
정수를 정해진 비트 수의 2의 보수 비트열로 바꾸는 함수와, 비트열을 다시 정수로 읽는 함수를 완성합니다.

**1. \`encode(value, n)\`**: 정수를 $n$비트 비트열로 바꿉니다.

- 전달받는 값: 정수 \`value\`, 비트 수 \`n\`
- 반환하는 값: 길이가 \`n\`인 문자열
- \`value\`가 $n$비트 2의 보수의 범위를 벗어나면 \`OverflowError\`를 발생시킵니다. \`raise OverflowError("설명")\`을 실행하면 함수가 끝나고 오류가 전달됩니다.

범위는 $-2^{n-1}$부터 $2^{n-1} - 1$까지입니다. 음수이면 $2^n$을 더한 값을 이진수로 바꿉니다. \`f"{u:0{n}b}"\`는 \`u\`를 \`n\`자리 이진수 문자열로 바꾸며, 모자라는 앞자리를 0으로 채웁니다.

**2. \`decode(bits)\`**: 비트열을 2의 보수로 읽습니다.

- 전달받는 값: 비트열 \`bits\`
- 반환하는 값: 비트열이 나타내는 정수

| 호출 | 결과 |
| --- | --- |
| \`encode(5, 4)\` | \`"0101"\` |
| \`encode(-5, 8)\` | \`"11111011"\` |
| \`encode(8, 4)\` | \`OverflowError\` 발생 |
| \`decode("1011")\` | \`-5\` |
| \`decode("0101")\` | \`5\` |
`,
    starter: py`
def encode(value, n):
    # TODO: 범위를 벗어나면 OverflowError를 발생시킵니다.

    # TODO: 음수이면 2 ** n을 더한 뒤 이진수 문자열로 바꿉니다.
    return f"{value:0{n}b}"

def decode(bits):
    value = int(bits, 2)  # 부호 없는 수로 읽은 값
    # TODO: 최상위 비트가 "1"이면 2 ** 비트 수를 뺍니다.
    return value

print(encode(5, 4), encode(-5, 8))
print(decode("1011"), decode("0101"))
`,
    tests: py`
def overflows(value, n):
    try:
        encode(value, n)
    except OverflowError:
        return True
    return False

@test("encode: 양수와 음수를 변환한다")
def _():
    want = {(5, 4): "0101", (-5, 4): "1011", (-5, 8): "11111011", (-1, 6): "111111", (0, 4): "0000"}
    for (value, n), bits in want.items():
        assert encode(value, n) == bits, f"encode({value}, {n})의 결과: {encode(value, n)}"

@test("encode: 범위의 양 끝은 변환하고 벗어나면 오류를 발생시킨다")
def _():
    assert encode(-8, 4) == "1000" and encode(7, 4) == "0111"
    assert overflows(8, 4), "8은 네 비트로 나타낼 수 없습니다"
    assert overflows(-9, 4), "-9는 네 비트로 나타낼 수 없습니다"
    assert overflows(200, 8), "200은 여덟 비트 2의 보수로 나타낼 수 없습니다"

@test("decode: 최상위 비트가 1이면 음수로 읽는다")
def _():
    want = {"1011": -5, "0101": 5, "1000": -8, "11111111": -1, "10000000": -128}
    for bits, value in want.items():
        assert decode(bits) == value, f"decode({bits})의 결과: {decode(bits)}"

@test("변환한 결과를 다시 읽으면 처음 값이 된다")
def _():
    for value in range(-32, 32):
        assert decode(encode(value, 6)) == value, f"값 {value}"
`,
    hints: [
      "`encode`는 범위를 먼저 확인한 뒤 변환합니다. 음수에 `2 ** n`을 더하면 부호 없는 수로 바뀌므로 이진수 문자열로 만들 수 있습니다. `decode`는 반대로 `2 ** n`을 뺍니다.",
      "음수와 양수의 범위가 다릅니다. 가장 작은 값은 `-(2 ** (n - 1))`이고 가장 큰 값은 `2 ** (n - 1) - 1`입니다. `decode`에서 비트 수는 `len(bits)`로 구합니다.",
      "범위는 `if not -(2 ** (n - 1)) <= value <= 2 ** (n - 1) - 1:`로 확인하고 `raise OverflowError(\"범위를 벗어났습니다\")`를 실행합니다. 변환은 `if value < 0:` 아래에 `value += 2 ** n`을 작성합니다. `decode`에는 `if bits[0] == \"1\":` 아래에 `value -= 2 ** len(bits)`를 작성합니다.",
    ],
    solution: py`
def encode(value, n):
    if not -(2 ** (n - 1)) <= value <= 2 ** (n - 1) - 1:
        raise OverflowError(f"{value}는 {n}비트로 나타낼 수 없습니다")
    if value < 0:
        value += 2 ** n
    return f"{value:0{n}b}"

def decode(bits):
    value = int(bits, 2)
    if bits[0] == "1":
        value -= 2 ** len(bits)
    return value

print(encode(5, 4), encode(-5, 8))
print(decode("1011"), decode("0101"))
`,
  },
  {
    key: "ex2",
    title: "비트 반전으로 부호를 바꾸고 비트 수 늘리기",
    prompt: md`
비트열만 다루어 부호를 바꾸는 함수와 비트 수를 늘리는 함수를 완성합니다. 정수로 바꾸지 않고 비트를 하나씩 처리합니다. 논리회로가 계산하는 순서와 같습니다.

**1. \`negate(bits)\`**: 부호를 바꾼 비트열을 반환합니다. 길이는 \`bits\`와 같습니다.

1. 모든 비트를 반전합니다. \`"0"\`은 \`"1"\`로, \`"1"\`은 \`"0"\`으로 바꿉니다.
2. 1을 더합니다. 오른쪽 끝에서 시작해, 비트가 \`"1"\`이면 \`"0"\`으로 바꾸고 왼쪽 비트로 이동합니다. 비트가 \`"0"\`이면 \`"1"\`로 바꾸고 끝냅니다.
3. 왼쪽 끝까지 모두 \`"1"\`이었다면 모든 비트가 \`"0"\`이 됩니다.

\`negate("0100")\`은 다음과 같이 계산합니다.

| 단계 | 비트열 |
| --- | :---: |
| 반전 | 1011 |
| 오른쪽 끝의 1을 0으로 바꾸고 이동 | 1010 |
| 다음 비트 1을 0으로 바꾸고 이동 | 1000 |
| 다음 비트 0을 1로 바꾸고 끝 | 1100 |

**2. \`sign_extend(bits, n)\`**: 값을 유지하면서 비트 수를 \`n\`으로 늘린 비트열을 반환합니다. \`n\`은 \`len(bits)\` 이상입니다.

| 호출 | 결과 |
| --- | --- |
| \`negate("0101")\` | \`"1011"\` |
| \`negate("0000")\` | \`"0000"\` |
| \`sign_extend("1011", 8)\` | \`"11111011"\` |
| \`sign_extend("0101", 8)\` | \`"00000101"\` |
`,
    starter: py`
def negate(bits):
    flipped = []
    for bit in bits:
        # TODO: 반전한 비트를 flipped에 추가합니다.
        flipped.append(bit)
    # 오른쪽 끝의 위치에서 시작해 왼쪽으로 이동하며 1을 더합니다.
    for i in range(len(flipped) - 1, -1, -1):
        # TODO: "1"이면 "0"으로 바꾸고 계속합니다.
        # "0"이면 "1"로 바꾸고 break로 반복을 끝냅니다.
        pass
    return "".join(flipped)

def sign_extend(bits, n):
    # TODO: 모자라는 자리를 최상위 비트와 같은 값으로 채웁니다.
    return bits

print(negate("0101"), negate("0100"), negate("0000"))
print(sign_extend("1011", 8), sign_extend("0101", 8))
`,
    tests: py`
def value(bits):
    u = int(bits, 2)
    return u - 2 ** len(bits) if bits[0] == "1" else u

@test("negate: 자리올림이 없는 경우와 이어지는 경우")
def _():
    want = {"0101": "1011", "1011": "0101", "0100": "1100", "0001": "1111"}
    for bits, result in want.items():
        assert negate(bits) == result, f"negate({bits})의 결과: {negate(bits)}"

@test("negate: 0은 그대로 0이다")
def _():
    assert negate("0000") == "0000", f"결과: {negate('0000')}"

@test("negate: 여섯 비트에서 최솟값을 제외한 모든 값의 부호를 바꾼다")
def _():
    for u in range(64):
        bits = f"{u:06b}"
        if bits != "100000":
            assert value(negate(bits)) == -value(bits), f"{bits}의 결과: {negate(bits)}"

@test("sign_extend: 최상위 비트로 채워 값을 유지한다")
def _():
    assert sign_extend("1011", 8) == "11111011", f"결과: {sign_extend('1011', 8)}"
    assert sign_extend("0101", 8) == "00000101", f"결과: {sign_extend('0101', 8)}"
    assert sign_extend("101", 3) == "101", "비트 수가 같으면 그대로 반환합니다"
    assert value(sign_extend("1000", 16)) == -8
`,
    hints: [
      "`negate`는 반복문 두 개로 나누어 작성합니다. 첫 반복은 비트를 반전하고, 둘째 반복은 문제의 표처럼 오른쪽에서 왼쪽으로 이동하며 1을 더합니다. `sign_extend`는 앞에 붙일 문자열을 만들어 `bits`와 이어 붙입니다.",
      "1을 더하는 반복에서 `\"0\"`을 `\"1\"`로 바꾼 뒤 `break`로 끝내지 않으면 왼쪽 비트까지 모두 바뀝니다. 채울 자리의 수는 `n - len(bits)`입니다. 언제나 `\"0\"`으로 채우면 음수의 값이 달라집니다.",
      "반전은 `flipped.append(\"1\" if bit == \"0\" else \"0\")`입니다. 더하기는 `if flipped[i] == \"1\":` 아래에 `flipped[i] = \"0\"`을, `else:` 아래에 `flipped[i] = \"1\"`과 `break`를 작성합니다. 확장은 `return bits[0] * (n - len(bits)) + bits`입니다. 문자열에 정수를 곱하면 그 횟수만큼 이어 붙인 문자열이 됩니다.",
    ],
    solution: py`
def negate(bits):
    flipped = []
    for bit in bits:
        flipped.append("1" if bit == "0" else "0")
    for i in range(len(flipped) - 1, -1, -1):
        if flipped[i] == "1":
            flipped[i] = "0"
        else:
            flipped[i] = "1"
            break
    return "".join(flipped)

def sign_extend(bits, n):
    return bits[0] * (n - len(bits)) + bits

print(negate("0101"), negate("0100"), negate("0000"))
print(sign_extend("1011", 8), sign_extend("0101", 8))
`,
  },
]);
