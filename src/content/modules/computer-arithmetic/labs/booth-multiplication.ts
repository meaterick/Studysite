import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "부스 알고리즘으로 부호 있는 곱셈하기",
    prompt: md`
부호 있는 정수를 곱하는 함수를 작성합니다. 자리마다 필요한 동작은 앞에서 배운 표로 정합니다.

**1. \`booth_digits(b, bits)\`**

- 전달받는 값: \`bits\`비트로 나타낼 수 있는 부호 있는 정수
- 반환하는 값: 0번 자리부터 자리마다의 동작을 나타내는 리스트. 피승수를 빼면 $-1$, 더하면 1, 계산하지 않으면 0입니다.

**2. \`booth_multiply(a, b, bits)\`**

- 전달받는 값: 부호 있는 정수 두 개
- 반환하는 값: \`(곱, 덧셈과 뺄셈의 횟수)\`
- 자리마다의 동작에 따라 \`a\`를 그 자리만큼 왼쪽으로 이동한 값을 더하거나 뺍니다. \`*\` 연산자는 사용하지 않습니다.

| 호출 | 결과 |
| --- | --- |
| \`booth_digits(6, 4)\` | \`[0, -1, 0, 1]\` |
| \`booth_digits(-3, 4)\` | \`[-1, 1, -1, 0]\` |
| \`booth_multiply(7, -3, 4)\` | \`(-21, 3)\` |
`,
    starter: py`
def booth_digits(b, bits):
    digits = []
    previous = 0
    for i in range(bits):
        bit = (b >> i) & 1
        # TODO: 두 비트로 이 자리의 동작을 정합니다.
        digits.append(0)
        previous = bit
    return digits

def booth_multiply(a, b, bits):
    # TODO: 동작에 따라 이동한 피승수를 더하거나 뺍니다.
    return 0, 0

print(booth_digits(6, 4), booth_digits(-3, 4))
print(booth_multiply(7, -3, 4))
`,
    tests: py`
@test("booth_digits: 1의 구간이 시작하면 빼고 끝나면 더한다")
def _():
    for b, bits, want in ((6, 4, [0, -1, 0, 1]), (-3, 4, [-1, 1, -1, 0]), (126, 8, [0, -1, 0, 0, 0, 0, 0, 1]), (0, 4, [0, 0, 0, 0])):
        got = booth_digits(b, bits)
        assert got == want, f"booth_digits({b}, {bits})의 결과: {got}"

@test("booth_digits: 가중치를 곱해 더하면 원래의 수가 된다")
def _():
    for b in range(-128, 128):
        got = sum(d << i if d > 0 else -(1 << i) if d < 0 else 0 for i, d in enumerate(booth_digits(b, 8)))
        assert got == b, f"b={b}에서 구한 값: {got}"

@test("booth_multiply: 8비트의 여러 곱이 맞다")
def _():
    for a in (0, 1, -1, 7, -128, 127, 100):
        for b in range(-128, 128, 5):
            got = booth_multiply(a, b, 8)[0]
            assert got == a * b, f"{a}와 {b}의 결과: {got}"

@test("booth_multiply: 덧셈과 뺄셈의 횟수")
def _():
    got = [booth_multiply(3, b, 8)[1] for b in (126, 0b01010101, -1, 0)]
    assert got == [2, 8, 1, 0], f"횟수: {got}"
`,
    hints: [
      "동작은 이전 비트에서 지금 비트를 뺀 값과 같습니다. 지금 1이고 이전이 0이면 $-1$, 지금 0이고 이전이 1이면 1입니다.",
      "곱셈에서는 `enumerate`로 자리 번호와 동작을 함께 읽습니다. 동작이 0이면 아무것도 하지 않고 횟수도 늘리지 않습니다.",
      "`digits.append(previous - bit)`를 작성합니다. `booth_multiply`에서는 `if d == 1: total += a << i`, `elif d == -1: total -= a << i`로 계산하고, 0이 아닌 동작의 수를 셉니다.",
    ],
    solution: py`
def booth_digits(b, bits):
    digits = []
    previous = 0
    for i in range(bits):
        bit = (b >> i) & 1
        digits.append(previous - bit)
        previous = bit
    return digits

def booth_multiply(a, b, bits):
    total = count = 0
    for i, d in enumerate(booth_digits(b, bits)):
        if d == 1:
            total += a << i
        elif d == -1:
            total -= a << i
        if d:
            count += 1
    return total, count

print(booth_digits(6, 4), booth_digits(-3, 4))
print(booth_multiply(7, -3, 4))
`,
  },
  {
    key: "ex2",
    title: "수정 부스 알고리즘의 부분곱 만들기",
    prompt: md`
승수를 두 비트씩 읽어 부분곱을 만듭니다.

**1. \`radix4_digits(b, bits)\`**

- 전달받는 값: \`bits\`비트로 나타낼 수 있는 부호 있는 정수. \`bits\`는 짝수입니다.
- 반환하는 값: 낮은 자리부터 두 비트마다 피승수에 곱할 값($-2$부터 2까지)을 담은 리스트. 길이는 \`bits // 2\`입니다.
- $i = 0, 2, 4, \dots$에서 $-2b_{i+1} + b_i + b_{i-1}$을 계산합니다. $b_{-1} = 0$입니다.

**2. \`partial_products(a, b, bits)\`**

- 반환하는 값: 부분곱의 리스트. $k$번째 부분곱은 피승수에 $k$번째 값을 곱하고 왼쪽으로 $2k$비트 이동한 수입니다. 모두 더하면 $a \times b$가 됩니다.

| 호출 | 결과 |
| --- | --- |
| \`radix4_digits(126, 8)\` | \`[-2, 0, 0, 2]\` |
| \`partial_products(5, 126, 8)\` | \`[-10, 0, 0, 640]\` |
`,
    starter: py`
def radix4_digits(b, bits):
    # TODO: 두 비트마다 곱할 값을 구합니다.
    return []

def partial_products(a, b, bits):
    # TODO: 값마다 부분곱을 만듭니다.
    return []

print(radix4_digits(126, 8), radix4_digits(-3, 8))
parts = partial_products(5, 126, 8)
print(parts, sum(parts))
`,
    tests: py`
@test("radix4_digits: 세 비트로 정한 값")
def _():
    for b, want in ((126, [-2, 0, 0, 2]), (-3, [1, -1, 0, 0]), (85, [1, 1, 1, 1]), (0, [0, 0, 0, 0])):
        got = radix4_digits(b, 8)
        assert got == want, f"radix4_digits({b}, 8)의 결과: {got}"

@test("radix4_digits: 값의 범위와 개수")
def _():
    for b in range(-128, 128):
        got = radix4_digits(b, 8)
        assert len(got) == 4 and all(-2 <= d <= 2 for d in got), f"b={b}의 결과: {got}"
    assert len(radix4_digits(12345, 32)) == 16, f"32비트의 개수: {len(radix4_digits(12345, 32))}"

@test("partial_products: 본문과 같은 예")
def _():
    got = partial_products(5, 126, 8)
    assert got == [-10, 0, 0, 640], f"결과: {got}"

@test("partial_products: 모두 더하면 곱이 된다")
def _():
    for a in (0, 1, -1, 99, -128):
        for b in range(-128, 128, 3):
            got = sum(partial_products(a, b, 8))
            assert got == a * b, f"{a}와 {b}의 합: {got}"
    a, b = -2147483648, 2147483647
    assert sum(partial_products(a, b, 32)) == a * b
`,
    hints: [
      "비트를 꺼내는 함수를 먼저 만듭니다. 자리 번호가 $-1$이면 0을, 아니면 `(b >> i) & 1`을 반환합니다. Python에서는 음수를 이동해도 2의 보수의 비트가 나옵니다.",
      "`range(0, bits, 2)`로 두 비트씩 이동합니다. 부분곱에서 $k$번째 값의 가중치는 $4^k$이므로 왼쪽으로 $2k$비트 이동합니다.",
      "`[-2 * bit(i + 1) + bit(i) + bit(i - 1) for i in range(0, bits, 2)]`와 `[(a * d) << (2 * k) for k, d in enumerate(radix4_digits(b, bits))]`를 반환합니다.",
    ],
    solution: py`
def radix4_digits(b, bits):
    def bit(i):
        return (b >> i) & 1 if i >= 0 else 0
    return [-2 * bit(i + 1) + bit(i) + bit(i - 1)
            for i in range(0, bits, 2)]

def partial_products(a, b, bits):
    return [(a * d) << (2 * k)
            for k, d in enumerate(radix4_digits(b, bits))]

print(radix4_digits(126, 8), radix4_digits(-3, 8))
parts = partial_products(5, 126, 8)
print(parts, sum(parts))
`,
  },
]);
