import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "그레이 코드 변환",
    prompt: md`
이진수 비트열을 그레이 코드로 바꾸는 함수와, 그레이 코드를 다시 이진수로 바꾸는 함수를 완성합니다.

**1. \`to_gray(bits)\`**: 이진수 비트열을 그레이 코드 비트열로 바꿉니다. 길이는 같습니다.

1. 최상위 비트를 그대로 적습니다.
2. 나머지 자리에는 이진수에서 그 자리의 비트와 바로 왼쪽 비트가 다르면 \`"1"\`, 같으면 \`"0"\`을 적습니다.

**2. \`from_gray(gray)\`**: 그레이 코드 비트열을 이진수 비트열로 바꿉니다.

1. 최상위 비트를 그대로 적습니다.
2. 나머지 자리에는 **이미 구한 이진수의 바로 왼쪽 비트**와 그레이 코드의 그 자리 비트가 다르면 \`"1"\`, 같으면 \`"0"\`을 적습니다.

\`from_gray("110")\`은 다음과 같이 계산합니다.

| 자리 | 그레이 코드의 비트 | 이미 구한 왼쪽 비트 | 결과 비트 |
| :---: | :---: | :---: | :---: |
| 첫째 | 1 | 없음 | 1 |
| 둘째 | 1 | 1 | 0 |
| 셋째 | 0 | 0 | 0 |

| 호출 | 결과 |
| --- | --- |
| \`to_gray("100")\` | \`"110"\` |
| \`from_gray("110")\` | \`"100"\` |
`,
    starter: py`
def to_gray(bits):
    gray = bits[0]
    for i in range(1, len(bits)):
        # TODO: bits[i]와 bits[i - 1]이 다르면 "1"을,
        # 같으면 "0"을 붙입니다.
        gray += bits[i]
    return gray

def from_gray(gray):
    bits = gray[0]
    for i in range(1, len(gray)):
        # TODO: gray[i]와 이미 구한 bits[i - 1]을 비교해
        # 비트를 붙입니다.
        bits += gray[i]
    return bits

for n in range(8):
    binary = f"{n:03b}"
    code = to_gray(binary)
    print(n, binary, code, from_gray(code))
`,
    tests: py`
@test("to_gray: 세 비트의 순서")
def _():
    got = [to_gray(f"{n:03b}") for n in range(8)]
    assert got == ["000", "001", "011", "010", "110", "111", "101", "100"], f"결과: {got}"

@test("to_gray: 이웃한 값은 한 비트만 다르다")
def _():
    codes = [to_gray(f"{n:05b}") for n in range(32)]
    for a, b in zip(codes, codes[1:] + codes[:1]):
        assert sum(x != y for x, y in zip(a, b)) == 1, f"{a}와 {b}"

@test("from_gray: 변환한 결과를 다시 변환하면 처음 값이 된다")
def _():
    assert from_gray("110") == "100", f"결과: {from_gray('110')}"
    for n in range(64):
        bits = f"{n:06b}"
        assert from_gray(to_gray(bits)) == bits, f"{bits}의 결과: {from_gray(to_gray(bits))}"
`,
    hints: [
      "두 함수 모두 두 비트가 다른지 비교합니다. 비교하는 왼쪽 비트가 다릅니다. `to_gray`는 입력한 이진수의 왼쪽 비트를, `from_gray`는 지금까지 만든 결과의 왼쪽 비트를 사용합니다.",
      "`from_gray`에서 `gray[i - 1]`과 비교하면 그레이 코드로 한 번 더 변환한 결과가 됩니다. 반드시 `bits[i - 1]`과 비교합니다.",
      "`to_gray`에는 `gray += \"1\" if bits[i] != bits[i - 1] else \"0\"`을, `from_gray`에는 `bits += \"1\" if gray[i] != bits[i - 1] else \"0\"`을 작성합니다.",
    ],
    solution: py`
def to_gray(bits):
    gray = bits[0]
    for i in range(1, len(bits)):
        gray += "1" if bits[i] != bits[i - 1] else "0"
    return gray

def from_gray(gray):
    bits = gray[0]
    for i in range(1, len(gray)):
        bits += "1" if gray[i] != bits[i - 1] else "0"
    return bits

for n in range(8):
    binary = f"{n:03b}"
    code = to_gray(binary)
    print(n, binary, code, from_gray(code))
`,
  },
  {
    key: "ex2",
    title: "패리티 비트로 오류가 있는 문자 찾기",
    prompt: md`
문자를 짝수 패리티가 있는 여덟 비트로 보내고, 받은 비트열에서 오류를 찾습니다.

**1. \`send(ch)\`**: 문자 하나를 여덟 비트로 바꿉니다.

- 전달받는 값: ASCII 문자 \`ch\`
- 반환하는 값: 맨 앞이 패리티 비트이고 그 뒤에 일곱 비트 코드가 있는 문자열. 1의 개수가 짝수가 되도록 패리티 비트를 정합니다.

**2. \`receive(codes)\`**: 받은 비트열의 리스트를 문자열로 바꿉니다.

- 전달받는 값: 여덟 비트 문자열의 리스트 \`codes\`
- 반환하는 값: 문자를 이어 붙인 문자열. 1의 개수가 홀수인 비트열은 문자 대신 \`"?"\`를 넣습니다.

| 호출 | 결과 |
| --- | --- |
| \`send("A")\` | \`"01000001"\` |
| \`send("C")\` | \`"11000011"\` |
| \`receive(["01000001", "11000011"])\` | \`"AC"\` |
| \`receive(["01000001", "11000111"])\` | \`"A?"\` |
`,
    starter: py`
def send(ch):
    data = f"{ord(ch):07b}"
    # TODO: 1의 개수가 홀수이면 "1", 짝수이면 "0"을 앞에 붙입니다.
    return "0" + data

def receive(codes):
    text = ""
    for code in codes:
        # TODO: 1의 개수가 홀수이면 "?"를,
        # 짝수이면 뒤의 일곱 비트를 문자로 바꾸어 붙입니다.
        text += "?"
    return text

codes = [send(ch) for ch in "CAT"]
print(codes, receive(codes))
codes[1] = "01001001"  # 전송 중에 한 비트가 바뀌었다고 가정합니다.
print(codes, receive(codes))
`,
    tests: py`
@test("send: 1의 개수가 짝수가 되도록 패리티 비트를 정한다")
def _():
    assert send("A") == "01000001", f"A의 결과: {send('A')}"
    assert send("C") == "11000011", f"C의 결과: {send('C')}"
    for n in range(32, 127):
        code = send(chr(n))
        assert len(code) == 8 and code.count("1") % 2 == 0, f"{chr(n)}의 결과: {code}"
        assert int(code[1:], 2) == n, "뒤의 일곱 비트는 문자의 코드입니다"

@test("receive: 오류가 없으면 보낸 문자가 된다")
def _():
    assert receive([send(ch) for ch in "Logic 101"]) == "Logic 101"

@test("receive: 한 비트가 바뀐 위치마다 물음표를 넣는다")
def _():
    for i in range(8):
        codes = [send(ch) for ch in "CPU"]
        bad = codes[1]
        codes[1] = bad[:i] + ("1" if bad[i] == "0" else "0") + bad[i + 1:]
        assert receive(codes) == "C?U", f"{i}번 비트가 바뀐 결과: {receive(codes)}"

@test("receive: 두 비트가 바뀌면 오류를 찾지 못한다")
def _():
    assert receive(["01000010", "01000001"]) == "BA"
    assert receive(["01000111"]) == "G", "1이 네 개이므로 오류가 없는 것으로 판정합니다"
`,
    hints: [
      "`문자열.count(\"1\")`로 1의 개수를 세고 2로 나눈 나머지를 구합니다. 나머지가 1이면 홀수입니다. `receive`는 비트열마다 먼저 오류가 있는지 확인합니다.",
      "문자로 바꿀 때는 패리티 비트를 제외합니다. 여덟 비트를 모두 사용하면 패리티 비트가 1인 문자의 값이 128만큼 커집니다. `code[1:]`은 맨 앞의 문자를 제외한 나머지입니다.",
      "`send`에는 `return str(data.count(\"1\") % 2) + data`를 작성합니다. `receive`에서는 `if code.count(\"1\") % 2:`이면 `text += \"?\"`를, `else:`이면 `text += chr(int(code[1:], 2))`를 실행합니다.",
    ],
    solution: py`
def send(ch):
    data = f"{ord(ch):07b}"
    return str(data.count("1") % 2) + data

def receive(codes):
    text = ""
    for code in codes:
        if code.count("1") % 2:
            text += "?"
        else:
            text += chr(int(code[1:], 2))
    return text

codes = [send(ch) for ch in "CAT"]
print(codes, receive(codes))
codes[1] = "01001001"
print(codes, receive(codes))
`,
  },
]);
