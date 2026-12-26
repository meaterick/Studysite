import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "유효숫자의 비트 수를 정한 덧셈",
    prompt: md`
유효숫자가 \`p\`비트인 부동소수점 형식의 반올림과 덧셈을 구현합니다. 정확한 값은 분수를 나타내는 \`Fraction\`으로 계산합니다. \`Fraction\`끼리의 덧셈과 곱셈에는 오차가 없습니다.

**1. \`round_to(x, p)\`**

- 전달받는 값: \`Fraction\` \`x\`와 유효숫자의 비트 수 \`p\`
- 반환하는 값: 유효숫자가 \`p\`비트인 수 가운데 \`x\`와 가장 가까운 \`Fraction\`. 정확히 가운데이면 유효숫자의 마지막 비트가 0인 쪽을 고릅니다. \`x\`가 0이면 0입니다. 지수의 범위에는 제한이 없습니다.

**2. \`add(a, b, p)\`**: 두 수를 정확히 더한 뒤 \`p\`비트로 반올림한 값을 반환합니다.

**계산 방법**: 시작 코드의 \`exponent(x)\`는 $2^e \le |x| < 2^{e+1}$인 정수 $e$를 반환합니다. $x$와 지수가 같은 수들의 간격은 $u = 2^{e - p + 1}$입니다. $x \div u$를 정수로 반올림한 뒤 $u$를 곱하면 됩니다.

| 호출 | 결과 |
| --- | ---: |
| \`round_to(Fraction(63, 4), 4)\` | 16 |
| \`round_to(Fraction(17), 4)\` | 16 |
| \`round_to(Fraction(19), 4)\` | 20 |
| \`add(Fraction(13), Fraction(11, 4), 4)\` | 16 |
`,
    starter: py`
from fractions import Fraction

def exponent(x):
    """2 ** e <= |x| < 2 ** (e + 1)인 e를 반환합니다."""
    x, e = abs(x), 0
    while x >= 2:
        x, e = x / 2, e + 1
    while x < 1:
        x, e = x * 2, e - 1
    return e

def round_to(x, p):
    if x == 0:
        return Fraction(0)
    u = Fraction(2) ** (exponent(x) - p + 1)
    # TODO: x가 간격의 몇 배인지 구해 가까운 정수로 반올림합니다.
    return x

def add(a, b, p):
    # TODO: 정확한 합을 반올림합니다.
    return a + b

print(round_to(Fraction(63, 4), 4), round_to(Fraction(17), 4),
      round_to(Fraction(19), 4))
print(add(Fraction(13), Fraction(11, 4), 4))
`,
    tests: py`
from fractions import Fraction as F
import struct

@test("round_to: 4비트로 반올림한다")
def _():
    for x, want in ((F(63, 4), 16), (F(41, 4), 10), (F(43, 4), 11), (F(5, 32), F(5, 32))):
        assert round_to(x, 4) == want, f"round_to({x}, 4)의 결과: {round_to(x, 4)}"

@test("round_to: 가운데 값은 마지막 비트가 0인 쪽으로 간다")
def _():
    for x, want in ((F(17), 16), (F(19), 20), (F(21), 20), (F(23), 24)):
        assert round_to(x, 4) == want, f"round_to({x}, 4)의 결과: {round_to(x, 4)}"

@test("round_to: 0과 음수")
def _():
    assert round_to(F(0), 4) == 0
    assert round_to(F(-19), 4) == -20, f"결과: {round_to(F(-19), 4)}"

@test("round_to: 24비트이면 단정밀도와 같다")
def _():
    for x in (0.1, 1 / 3, 16777217.0, 16777219.0, 123456.789, -2.0 ** -30 * 1.1):
        single = struct.unpack(">f", struct.pack(">f", x))[0]
        assert round_to(F(x), 24) == F(single), f"{x}의 결과: {float(round_to(F(x), 24))}, 단정밀도: {single}"

@test("add: 정확한 합을 한 번 반올림한다")
def _():
    assert add(F(13), F(11, 4), 4) == 16, f"결과: {add(F(13), F(11, 4), 4)}"
    assert add(F(16), F(1), 4) == 16, f"16 + 1의 결과: {add(F(16), F(1), 4)}"
    left = add(add(F(16), F(1), 4), F(1), 4)
    right = add(F(16), add(F(1), F(1), 4), 4)
    assert (left, right) == (16, 18), f"순서를 바꾼 두 결과: {left}, {right}"
`,
    hints: [
      "`x / u`는 `p`비트 정수에 소수 부분이 붙은 값입니다. 이 값을 정수로 반올림한 뒤 `u`를 곱합니다.",
      "Python의 `round`는 정확히 가운데인 값을 짝수로 보냅니다. 짝수는 마지막 비트가 0인 정수이므로 IEEE 754의 기본 방식과 같습니다. `Fraction`에도 사용할 수 있습니다.",
      "`round_to`에서 `return round(x / u) * u`를, `add`에서 `return round_to(a + b, p)`를 작성합니다. 반올림한 결과가 $2^p$가 되어도 값은 올바르므로 따로 정규화하지 않아도 됩니다.",
    ],
    solution: py`
from fractions import Fraction

def exponent(x):
    """2 ** e <= |x| < 2 ** (e + 1)인 e를 반환합니다."""
    x, e = abs(x), 0
    while x >= 2:
        x, e = x / 2, e + 1
    while x < 1:
        x, e = x * 2, e - 1
    return e

def round_to(x, p):
    if x == 0:
        return Fraction(0)
    u = Fraction(2) ** (exponent(x) - p + 1)
    return round(x / u) * u

def add(a, b, p):
    return round_to(a + b, p)

print(round_to(Fraction(63, 4), 4), round_to(Fraction(17), 4),
      round_to(Fraction(19), 4))
print(add(Fraction(13), Fraction(11, 4), 4))
`,
  },
  {
    key: "ex2",
    title: "정확도를 잃지 않는 식으로 바꾸기",
    prompt: md`
시작 코드의 두 함수는 수학적으로 옳지만 특정한 입력에서 정확도를 잃습니다. 가까운 두 수를 빼는 부분을 찾아 식을 바꾸십시오.

**1. \`sqrt_gap(x)\`**: $\sqrt{x + 1} - \sqrt{x}$를 구합니다. $x$는 0 이상입니다. 본문의 식을 사용합니다.

**2. \`roots(a, b, c)\`**: 이차방정식 $ax^2 + bx + c = 0$의 두 실근을 작은 값부터 튜플로 반환합니다. $a \ne 0$, $c \ne 0$이고 $b^2 - 4ac > 0$입니다.

$b^2$이 $4ac$보다 훨씬 크면 $\sqrt{b^2 - 4ac}$와 $|b|$가 거의 같습니다. 근의 공식에서 두 부호 가운데 하나는 가까운 두 수의 뺄셈이 됩니다. 다음 방법으로 피할 수 있습니다.

- $b \ge 0$이면 $q = -(b + \sqrt{D}) \div 2$, $b < 0$이면 $q = -(b - \sqrt{D}) \div 2$로 둡니다. $D = b^2 - 4ac$입니다. 어느 경우에도 부호가 같은 두 수를 더합니다.
- 두 근은 $q \div a$와 $c \div q$입니다. 두 근의 곱이 $c \div a$라는 성질을 사용한 것입니다.

| 호출 | 결과 |
| --- | --- |
| \`sqrt_gap(1e15)\` | 약 \`1.5811e-08\` |
| \`roots(1, -1e8, 1)\` | \`(1e-08, 100000000.0)\` |
`,
    starter: py`
import math

def sqrt_gap(x):
    # TODO: 뺄셈이 없는 식으로 바꿉니다.
    return math.sqrt(x + 1) - math.sqrt(x)

def roots(a, b, c):
    d = math.sqrt(b * b - 4 * a * c)
    # TODO: 부호가 같은 두 수를 더해 q를 구하고 두 근을 만듭니다.
    return tuple(sorted([(-b + d) / (2 * a),
                         (-b - d) / (2 * a)]))

print(sqrt_gap(1e15))
print(roots(1, -1e8, 1), roots(1, -3, 2))
`,
    tests: py`
from decimal import Decimal, getcontext

getcontext().prec = 60

def close(got, want):
    return abs(Decimal(got) - want) <= abs(want) * Decimal("1e-14")

@test("sqrt_gap: 작은 x에서도 맞다")
def _():
    assert sqrt_gap(0) == 1.0
    assert approx(sqrt_gap(3), 2 - 3 ** 0.5, 1e-12), f"sqrt_gap(3)의 결과: {sqrt_gap(3)}"

@test("sqrt_gap: 큰 x에서 정확도를 잃지 않는다")
def _():
    for x in (10 ** 10, 10 ** 15, 10 ** 18):
        want = (Decimal(x) + 1).sqrt() - Decimal(x).sqrt()
        got = sqrt_gap(float(x))
        assert close(got, want), f"x={x}의 결과: {got}, 정확한 값: {want:.10E}"

@test("roots: 간단한 이차방정식")
def _():
    for args, want in (((1, -3, 2), (1, 2)), ((2, 2, -4), (-2, 1)), ((-1, 0, 4), (-2, 2)), ((1, 5, 6), (-3, -2))):
        got = roots(*args)
        assert all(approx(g, w, 1e-12) for g, w in zip(got, want)), f"roots{args}의 결과: {got}"

@test("roots: 두 근의 크기가 크게 달라도 정확하다")
def _():
    for a, b, c in ((1, -10 ** 8, 1), (1, 10 ** 8, 1), (1, 10 ** 7, -3), (2, -10 ** 9, 5)):
        d = (Decimal(b) ** 2 - 4 * Decimal(a) * Decimal(c)).sqrt()
        want = sorted([(-b + d) / (2 * a), (-b - d) / (2 * a)])
        got = roots(float(a), float(b), float(c))
        assert all(close(g, w) for g, w in zip(got, want)), f"a={a}, b={b}, c={c}의 결과: {got}"
`,
    hints: [
      "`sqrt_gap`은 $1 \\div (\\sqrt{x + 1} + \\sqrt{x})$로 계산합니다. 분모는 양수 두 개의 합이므로 앞자리가 사라지지 않습니다.",
      "`roots`에서 `b`가 음수이면 `-b + d`가 양수끼리의 합이고, `-b - d`가 가까운 두 수의 뺄셈입니다. `b`의 부호에 따라 안전한 쪽만 계산합니다.",
      "`q = -(b + d) / 2 if b >= 0 else -(b - d) / 2`를 구하고 `return tuple(sorted([q / a, c / q]))`를 반환합니다.",
    ],
    solution: py`
import math

def sqrt_gap(x):
    return 1 / (math.sqrt(x + 1) + math.sqrt(x))

def roots(a, b, c):
    d = math.sqrt(b * b - 4 * a * c)
    q = -(b + d) / 2 if b >= 0 else -(b - d) / 2
    return tuple(sorted([q / a, c / q]))

print(sqrt_gap(1e15))
print(roots(1, -1e8, 1), roots(1, -3, 2))
`,
  },
]);
