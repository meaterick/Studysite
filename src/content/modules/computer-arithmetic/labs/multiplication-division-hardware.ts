import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "덧셈과 이동으로 곱셈하기",
    prompt: md`
곱 레지스터의 값을 반복마다 기록하는 곱셈기를 작성합니다. Python의 곱셈 연산자 \`*\`는 사용하지 않습니다.

**\`multiply_steps(a, b, bits)\`**

- 전달받는 값: \`bits\`비트의 부호 없는 정수 \`a\`(피승수)와 \`b\`(승수)
- 반환하는 값: 반복이 끝날 때마다의 곱 레지스터 값을 담은 리스트. 길이는 \`bits\`이고, 마지막 값이 곱입니다.

**규칙**

1. 곱 레지스터를 \`b\`로 시작합니다.
2. 0번 비트가 1이면 상위 절반에 \`a\`를 더합니다. 상위 절반은 \`bits\`번 비트부터 시작합니다.
3. 오른쪽으로 1비트 이동하고 값을 기록합니다.

예를 들어 \`multiply_steps(13, 11, 4)\`는 이진수로 \`01101101\`, \`10011110\`, \`01001111\`, \`10001111\`인 네 수, 곧 \`[109, 158, 79, 143]\`입니다.
`,
    starter: py`
def multiply_steps(a, b, bits):
    p = b
    history = []
    # TODO: 덧셈과 이동을 bits번 반복하며 p를 기록합니다.
    return history

for p in multiply_steps(13, 11, 4):
    print(f"{p:08b}", p)
`,
    tests: py`
@test("multiply_steps: 본문의 13과 11")
def _():
    got = multiply_steps(13, 11, 4)
    assert got == [109, 158, 79, 143], f"결과: {got}"

@test("multiply_steps: 반복 횟수는 비트 수와 같다")
def _():
    assert len(multiply_steps(1, 1, 8)) == 8, f"기록한 수: {len(multiply_steps(1, 1, 8))}"

@test("multiply_steps: 4비트의 모든 곱이 맞다")
def _():
    for a in range(16):
        for b in range(16):
            got = multiply_steps(a, b, 4)[-1]
            assert got == a * b, f"{a}와 {b}의 결과: {got}"

@test("multiply_steps: 32비트의 가장 큰 수")
def _():
    big = 2 ** 32 - 1
    assert multiply_steps(big, big, 32)[-1] == big * big

@test("multiply_steps: 곱셈 연산자를 사용하지 않는다")
def _():
    import dis
    used = [i.argrepr for i in dis.get_instructions(multiply_steps)]
    assert "*" not in used and "*=" not in used, "함수 안에서 *를 사용했습니다"
`,
    hints: [
      "반복의 순서는 확인, 덧셈, 이동, 기록입니다. 확인하는 비트는 언제나 0번 비트입니다. 이동하면서 승수의 다음 비트가 그 자리에 오기 때문입니다.",
      "상위 절반에 더하려면 `a`를 왼쪽으로 `bits`비트 이동한 값을 더합니다. 덧셈의 자리올림은 Python 정수에 그대로 남으므로 따로 저장하지 않아도 됩니다.",
      "`for _ in range(bits):` 안에서 `if p & 1: p += a << bits`, `p >>= 1`, `history.append(p)`를 차례로 실행합니다.",
    ],
    solution: py`
def multiply_steps(a, b, bits):
    p = b
    history = []
    for _ in range(bits):
        if p & 1:
            p += a << bits
        p >>= 1
        history.append(p)
    return history

for p in multiply_steps(13, 11, 4):
    print(f"{p:08b}", p)
`,
  },
  {
    key: "ex2",
    title: "나눗셈기와 부호 있는 나눗셈",
    prompt: md`
뺄셈과 이동으로 나눗셈을 하는 함수를 작성하고, 이를 사용해 RISC-V의 \`div\`와 \`rem\`을 구현합니다. Python의 \`/\`, \`//\`, \`%\`, \`divmod\`는 사용하지 않습니다.

**1. \`divide(n, d, bits=32)\`**

- 전달받는 값: \`bits\`비트의 부호 없는 정수 \`n\`(나누어지는 수)과 \`d\`(나누는 수, 1 이상)
- 반환하는 값: \`(몫, 나머지)\`
- 본문의 나눗셈기처럼 비트 수만큼 반복합니다.

**2. \`div_rem(a, b)\`**

- 전달받는 값: 32비트 부호 있는 정수 두 개. \`b\`는 0일 수 있습니다.
- 반환하는 값: RISC-V \`div\`와 \`rem\`의 결과 \`(몫, 나머지)\`
- \`b\`가 0이면 \`(-1, a)\`입니다.
- \`b\`가 0이 아니면 절댓값으로 나눈 뒤 부호를 정합니다. 두 수의 부호가 다르면 몫이 음수이고, 나머지의 부호는 \`a\`와 같습니다.
- \`a\`가 $-2^{31}$이고 \`b\`가 $-1$이면 몫 $2^{31}$을 32비트로 나타낼 수 없습니다. 이때의 결과는 \`(-2147483648, 0)\`입니다.

| 호출 | 결과 |
| --- | --- |
| \`divide(7, 2, 4)\` | \`(3, 1)\` |
| \`div_rem(-7, 2)\` | \`(-3, -1)\` |
| \`div_rem(7, -2)\` | \`(-3, 1)\` |
`,
    starter: py`
def divide(n, d, bits=32):
    rest, quotient = 0, n
    for _ in range(bits):
        # TODO: 두 레지스터를 왼쪽으로 이동하고, 뺄 수 있으면
        # 나누는 수를 뺍니다.
        pass
    return quotient, rest

def div_rem(a, b):
    # TODO: 0으로 나누는 경우를 처리하고 부호를 정합니다.
    return 0, 0

print(divide(7, 2, 4), divide(1000, 7))
print(div_rem(-7, 2), div_rem(7, -2), div_rem(5, 0))
`,
    tests: py`
from riscv import run

@test("divide: 본문의 7과 2")
def _():
    assert divide(7, 2, 4) == (3, 1), f"결과: {divide(7, 2, 4)}"

@test("divide: 4비트의 모든 나눗셈이 맞다")
def _():
    for n in range(16):
        for d in range(1, 16):
            assert divide(n, d, 4) == divmod(n, d), f"{n}을 {d}로 나눈 결과: {divide(n, d, 4)}"

@test("divide: 32비트의 큰 수")
def _():
    assert divide(4294967295, 10) == (429496729, 5), f"결과: {divide(4294967295, 10)}"
    assert divide(1, 4294967295) == (0, 1)

@test("div_rem: 부호가 다른 네 경우")
def _():
    got = [div_rem(a, b) for a, b in ((7, 2), (-7, 2), (7, -2), (-7, -2))]
    assert got == [(3, 1), (-3, -1), (-3, 1), (3, -1)], f"결과: {got}"

@test("div_rem: 0으로 나누기와 표현할 수 없는 몫")
def _():
    assert div_rem(5, 0) == (-1, 5), f"0으로 나눈 결과: {div_rem(5, 0)}"
    assert div_rem(-2147483648, -1) == (-2147483648, 0), f"결과: {div_rem(-2147483648, -1)}"

@test("div_rem: RISC-V 명령어의 결과와 같다")
def _():
    for a in (100, -100, 2147483647, -2147483648, 0):
        for b in (7, -7, 1, -1, 1000, 0):
            m = run("div t0, a0, a1\nrem t1, a0, a1", a0=a, a1=b)
            assert div_rem(a, b) == (m["t0"], m["t1"]), f"a={a}, b={b}의 결과: {div_rem(a, b)}"
`,
    hints: [
      "왼쪽으로 이동할 때 몫의 가장 높은 비트가 나머지의 0번 비트로 들어갑니다. 이 비트를 먼저 읽은 뒤 두 레지스터를 이동합니다. 몫은 `bits`비트만 남깁니다.",
      "`div_rem`에서는 `b == 0`과 표현할 수 없는 몫을 먼저 처리합니다. 나머지는 `divide(abs(a), abs(b))`의 결과에 부호를 붙입니다. 나머지의 부호는 `b`와 관계가 없습니다.",
      "반복에서 `rest = rest << 1 | quotient >> (bits - 1)`, `quotient = quotient << 1 & (1 << bits) - 1`을 실행하고, `if rest >= d: rest -= d; quotient |= 1`을 실행합니다. 부호는 `if (a < 0) != (b < 0): q = -q`와 `if a < 0: r = -r`로 정합니다.",
    ],
    solution: py`
def divide(n, d, bits=32):
    rest, quotient = 0, n
    for _ in range(bits):
        rest = rest << 1 | quotient >> (bits - 1)
        quotient = quotient << 1 & (1 << bits) - 1
        if rest >= d:
            rest -= d
            quotient |= 1
    return quotient, rest

def div_rem(a, b):
    if b == 0:
        return -1, a
    if a == -2147483648 and b == -1:
        return a, 0
    q, r = divide(abs(a), abs(b))
    if (a < 0) != (b < 0):
        q = -q
    if a < 0:
        r = -r
    return q, r

print(divide(7, 2, 4), divide(1000, 7))
print(div_rem(-7, 2), div_rem(7, -2), div_rem(5, 0))
`,
  },
]);
