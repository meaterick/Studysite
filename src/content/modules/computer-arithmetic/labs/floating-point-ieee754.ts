import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "32비트를 읽어 값 구하기",
    prompt: md`
단정밀도의 32비트를 정수로 받아 저장된 값을 구합니다. \`struct\`, \`ctypes\`, \`numpy\`는 사용하지 않습니다.

**\`decode(bits)\`**

- 전달받는 값: 0부터 $2^{32} - 1$까지의 정수
- 반환하는 값: 저장된 값(\`float\`). 무한대는 \`float("inf")\`, NaN은 \`float("nan")\`으로 반환합니다.

**규칙**: 부호 $s$, 지수 필드 $e$, 가수를 정수로 읽은 값 $F$를 구한 뒤 $f = F \div 2^{23}$으로 계산합니다.

| 지수 필드 $e$ | 값 |
| --- | --- |
| 1부터 254까지 | $(-1)^s \times (1 + f) \times 2^{e - 127}$ |
| 0 | $(-1)^s \times f \times 2^{-126}$ |
| 255이고 $F = 0$ | $(-1)^s \times \infty$ |
| 255이고 $F \ne 0$ | NaN |

예를 들어 \`decode(0xC0D80000)\`은 \`-6.75\`입니다.
`,
    starter: py`
def decode(bits):
    # TODO: 세 필드를 꺼냅니다.
    # TODO: 지수 필드에 따라 값을 계산합니다.
    return 0.0

for bits in [0x3F800000, 0xC0D80000, 0x3DCCCCCD,
             0x00000001, 0x7F800000, 0x7FC00000]:
    print(f"{bits:#010x}", decode(bits))
`,
    tests: py`
import math, struct

def real(bits):
    return struct.unpack(">f", struct.pack(">I", bits))[0]

@test("decode: 정규수")
def _():
    for bits, want in ((0x3F800000, 1.0), (0xC0D80000, -6.75), (0x40A00000, 5.0), (0x3EC00000, 0.375)):
        assert decode(bits) == want, f"{bits:#010x}의 결과: {decode(bits)}"

@test("decode: 여러 비트에서 실제로 저장된 값과 같다")
def _():
    for bits in (0x3DCCCCCD, 0x4B800000, 0x7F7FFFFF, 0x00800000, 0x80800001, 0x12345678, 0xDEADBEEF):
        assert decode(bits) == real(bits), f"{bits:#010x}의 결과: {decode(bits)}, 저장된 값: {real(bits)}"

@test("decode: 0과 비정규수")
def _():
    assert decode(0) == 0.0
    assert math.copysign(1, decode(0x80000000)) == -1.0, "부호가 1인 0은 -0.0이어야 합니다"
    for bits in (0x00000001, 0x007FFFFF, 0x80400000):
        assert decode(bits) == real(bits), f"{bits:#010x}의 결과: {decode(bits)}"

@test("decode: 무한대와 NaN")
def _():
    assert decode(0x7F800000) == math.inf and decode(0xFF800000) == -math.inf, f"결과: {decode(0x7F800000)}, {decode(0xFF800000)}"
    assert math.isnan(decode(0x7FC00000)) and math.isnan(decode(0x7F800001)), "가수가 0이 아니면 NaN입니다"

@test("decode: struct와 numpy를 사용하지 않는다")
def _():
    names = decode.__code__.co_names
    assert not {"struct", "unpack", "pack", "numpy", "np", "ctypes"} & set(names), f"사용한 이름: {names}"
`,
    hints: [
      "부호는 `bits >> 31`, 지수 필드는 23비트를 이동한 뒤 하위 8비트, 가수는 하위 23비트입니다.",
      "특별한 값인 255와 0을 먼저 처리하고 나머지를 정규수로 계산합니다. 비정규수의 지수는 $0 - 127$이 아니라 $-126$입니다. 0은 비정규수의 식에서 $f = 0$인 경우이므로 따로 처리하지 않아도 됩니다.",
      "`sign = -1.0 if bits >> 31 else 1.0`, `e = (bits >> 23) & 0xFF`, `f = (bits & 0x7FFFFF) / 2 ** 23`을 구합니다. `sign`을 실수로 두면 `sign * f`에서 `-0.0`도 올바르게 나옵니다.",
    ],
    solution: py`
def decode(bits):
    sign = -1.0 if bits >> 31 else 1.0
    e = (bits >> 23) & 0xFF
    f = (bits & 0x7FFFFF) / 2 ** 23
    if e == 255:
        return float("nan") if f else sign * float("inf")
    if e == 0:
        return sign * f * 2.0 ** -126
    return sign * (1 + f) * 2.0 ** (e - 127)

for bits in [0x3F800000, 0xC0D80000, 0x3DCCCCCD,
             0x00000001, 0x7F800000, 0x7FC00000]:
    print(f"{bits:#010x}", decode(bits))
`,
  },
  {
    key: "ex2",
    title: "실수를 32비트로 바꾸기",
    prompt: md`
실수를 단정밀도의 32비트로 바꾸고, 저장한 값 근처의 간격을 구합니다. \`struct\`와 \`numpy\`는 사용하지 않습니다.

**1. \`encode(x)\`**

- 전달받는 값: 단정밀도의 정규수로 **정확히** 저장할 수 있는 실수 또는 0.0
- 반환하는 값: 32비트를 나타내는 정수
- 0.0이면 0을 반환합니다.
- 절댓값이 1 이상 2 미만이 될 때까지 2로 나누거나 2를 곱해 정규화하고, 횟수로 지수를 구합니다. 2로 나누거나 곱해도 값은 정확하게 유지됩니다.

**2. \`spacing(x)\`**

- 전달받는 값: 정규수인 실수
- 반환하는 값: \`x\`와 지수가 같은 단정밀도 수들의 간격 $2^{\text{지수} - 23}$

| 호출 | 결과 |
| --- | --- |
| \`encode(-6.75)\` | \`0xC0D80000\` |
| \`encode(1.0)\` | \`0x3F800000\` |
| \`spacing(16777216.0)\` | \`2.0\` |
`,
    starter: py`
def normalize(x):
    # 0보다 큰 x를 x = m * 2 ** e로 나타냅니다(1 <= m < 2).
    e = 0
    # TODO: x를 2로 나누거나 2를 곱하며 e를 바꿉니다.
    return x, e

def encode(x):
    # TODO: 부호, 지수 필드, 가수를 구해 이어 붙입니다.
    return 0

def spacing(x):
    # TODO: 지수로 간격을 계산합니다.
    return 0.0

print(normalize(6.75))
print(f"{encode(-6.75):#010x}", f"{encode(1.0):#010x}")
print(spacing(1.0), spacing(16777216.0))
`,
    tests: py`
import struct

def real(x):
    return struct.unpack(">I", struct.pack(">f", x))[0]

@test("normalize: 유효숫자는 1 이상 2 미만이다")
def _():
    for x, want in ((6.75, (1.6875, 2)), (1.0, (1.0, 0)), (0.375, (1.5, -2)), (2.0, (1.0, 1))):
        assert normalize(x) == want, f"normalize({x})의 결과: {normalize(x)}"

@test("encode: 본문의 예")
def _():
    for x, want in ((-6.75, 0xC0D80000), (1.0, 0x3F800000), (5.0, 0x40A00000), (0.0, 0)):
        assert encode(x) == want, f"encode({x})의 결과: {encode(x):#010x}"

@test("encode: 큰 수와 작은 수에서도 맞다")
def _():
    for x in (0.375, -0.5, 16777215.0, 2.0 ** 100, -(2.0 ** -126), 3.0 * 2.0 ** -40, 1 + 2.0 ** -23):
        assert encode(x) == real(x), f"encode({x})의 결과: {encode(x):#010x}, 저장된 비트: {real(x):#010x}"

@test("spacing: 지수가 커지면 간격도 커진다")
def _():
    assert spacing(1.0) == 2.0 ** -23, f"spacing(1.0)의 결과: {spacing(1.0)}"
    assert spacing(1.9) == 2.0 ** -23
    assert spacing(1024.0) == 2.0 ** -13, f"spacing(1024.0)의 결과: {spacing(1024.0)}"
    assert spacing(-16777216.0) == 2.0, f"음수의 결과: {spacing(-16777216.0)}"

@test("spacing: 다음 비트를 저장한 값과의 차이와 같다")
def _():
    for x in (3.0, 100.0, 0.375, 12345.0):
        following = struct.unpack(">f", struct.pack(">I", real(x) + 1))[0]
        assert spacing(x) == following - x, f"spacing({x})의 결과: {spacing(x)}, 실제 차이: {following - x}"
`,
    hints: [
      "`normalize`는 `x >= 2`인 동안 2로 나누며 지수를 1씩 늘리고, `x < 1`인 동안 2를 곱하며 지수를 1씩 줄입니다.",
      "`encode`에서는 부호를 먼저 기록하고 절댓값을 정규화합니다. 가수는 유효숫자에서 1을 뺀 뒤 $2^{23}$을 곱한 정수입니다. `spacing`에서도 음수가 전달될 수 있으므로 `abs`를 사용합니다.",
      "`m, e = normalize(abs(x))`를 구하고 `sign << 31 | (e + 127) << 23 | int((m - 1) * 2 ** 23)`을 반환합니다. `spacing`은 `2.0 ** (e - 23)`입니다.",
    ],
    solution: py`
def normalize(x):
    # 0보다 큰 x를 x = m * 2 ** e로 나타냅니다(1 <= m < 2).
    e = 0
    while x >= 2:
        x /= 2
        e += 1
    while x < 1:
        x *= 2
        e -= 1
    return x, e

def encode(x):
    if x == 0:
        return 0
    m, e = normalize(abs(x))
    return (int(x < 0) << 31 | (e + 127) << 23
            | int((m - 1) * 2 ** 23))

def spacing(x):
    _, e = normalize(abs(x))
    return 2.0 ** (e - 23)

print(normalize(6.75))
print(f"{encode(-6.75):#010x}", f"{encode(1.0):#010x}")
print(spacing(1.0), spacing(16777216.0))
`,
  },
]);
