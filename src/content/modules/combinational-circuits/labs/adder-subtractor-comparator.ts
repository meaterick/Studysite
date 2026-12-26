import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "가감산기 구성하기",
    prompt: md`
전가산기를 자리마다 하나씩 사용해 가감산기 \`add_sub(a_bits, b_bits, m)\`를 완성합니다.

- 전달받는 값: 길이가 같은 비트 리스트 \`a_bits\`와 \`b_bits\`, 제어 신호 \`m\`(0이면 덧셈, 1이면 뺄셈)
- 비트 리스트는 **낮은 자리가 앞에** 옵니다. 6(0110)은 \`[0, 1, 1, 0]\`입니다.
- 반환하는 값: \`(결과 비트 리스트, 자리올림 리스트)\`

자리올림 리스트의 0번 원소는 가장 낮은 자리의 자리올림 입력이고, 그 뒤에는 각 전가산기의 자리올림 출력을 차례로 담습니다. $n$비트이면 길이는 $n + 1$입니다.

| 호출 | 결과 비트 | 자리올림 |
| --- | --- | --- |
| \`add_sub([0, 1, 1, 0], [1, 1, 0, 0], 0)\` | \`[1, 0, 0, 1]\` | \`[0, 0, 1, 1, 0]\` |
| \`add_sub([0, 1, 1, 0], [1, 1, 0, 0], 1)\` | \`[1, 1, 0, 0]\` | \`[1, 0, 0, 1, 1]\` |

\`+\`와 \`-\`로 전체 수를 계산하지 않고 \`full_adder\`만 사용합니다.
`,
    starter: py`
calls = []

def full_adder(a, b, c):
    calls.append((a, b, c))
    p = a ^ b
    return p ^ c, a & b | p & c

def add_sub(a_bits, b_bits, m):
    carries = [0]  # TODO: 뺄셈이면 1로 시작해야 합니다.
    result = []
    for a, b in zip(a_bits, b_bits):
        # TODO: m에 따라 b를 바꾸고 바로 앞의 자리올림을 연결합니다.
        s, carry = full_adder(a, b, 0)
        result.append(s)
        carries.append(carry)
    return result, carries

print(add_sub([0, 1, 1, 0], [1, 1, 0, 0], 0))
print(add_sub([0, 1, 1, 0], [1, 1, 0, 0], 1))
`,
    tests: py`
def bits(n, w):
    return [n >> i & 1 for i in range(w)]

def value(b):
    return sum(v << i for i, v in enumerate(b))

@test("add_sub: 4비트 덧셈의 합과 자리올림")
def _():
    got = add_sub([0, 1, 1, 0], [1, 1, 0, 0], 0)
    assert got == ([1, 0, 0, 1], [0, 0, 1, 1, 0]), f"6 + 3의 결과: {got}"

@test("add_sub: 4비트 뺄셈의 결과와 자리올림")
def _():
    got = add_sub([0, 1, 1, 0], [1, 1, 0, 0], 1)
    assert got == ([1, 1, 0, 0], [1, 0, 0, 1, 1]), f"6 - 3의 결과: {got}"

@test("add_sub: 모든 4비트 입력에서 16으로 나눈 나머지와 같다")
def _():
    for a in range(16):
        for b in range(16):
            for m in [0, 1]:
                r, c = add_sub(bits(a, 4), bits(b, 4), m)
                want = (a - b if m else a + b) % 16
                assert value(r) == want, f"{a} {'-' if m else '+'} {b}의 결과: {value(r)}"

@test("add_sub: 8비트에서도 자리마다 전가산기 하나를 사용한다")
def _():
    calls.clear()
    r, c = add_sub(bits(200, 8), bits(100, 8), 0)
    assert value(r) == 44 and c[-1] == 1, f"200 + 100의 결과: {value(r)}, 자리올림 {c[-1]}"
    assert len(calls) == 8, f"전가산기 호출 횟수: {len(calls)}"
`,
    hints: [
      "덧셈부터 맞춥니다. 각 자리의 자리올림 입력은 자리올림 리스트의 마지막 원소입니다. 그다음 `m`이 1일 때 바꿀 두 곳을 고칩니다.",
      "뺄셈에는 비트를 반대로 바꾸는 것과 1을 더하는 것이 모두 필요합니다. 1을 더하지 않으면 결과가 1만큼 작습니다. `b ^ m`은 `m`이 1일 때만 비트를 반대로 바꿉니다.",
      "`carries = [m]`으로 시작하고, 반복 안에는 `s, carry = full_adder(a, b ^ m, carries[-1])`를 작성합니다.",
    ],
    solution: py`
calls = []

def full_adder(a, b, c):
    calls.append((a, b, c))
    p = a ^ b
    return p ^ c, a & b | p & c

def add_sub(a_bits, b_bits, m):
    carries = [m]
    result = []
    for a, b in zip(a_bits, b_bits):
        s, carry = full_adder(a, b ^ m, carries[-1])
        result.append(s)
        carries.append(carry)
    return result, carries

print(add_sub([0, 1, 1, 0], [1, 1, 0, 0], 0))
print(add_sub([0, 1, 1, 0], [1, 1, 0, 0], 1))
`,
  },
  {
    key: "ex2",
    title: "플래그로 두 수 비교하기",
    prompt: md`
뺄셈의 결과에서 플래그를 구하고, 플래그만으로 두 수의 크기를 비교합니다. 시작 코드의 \`add_sub\`는 앞 실습과 같습니다.

**1. \`flags(result, carries)\`**: 플래그를 담은 딕셔너리 \`{"Z": …, "N": …, "C": …, "V": …}\`를 반환합니다. 값은 0 또는 1입니다.

| 플래그 | 구하는 방법 |
| --- | --- |
| Z | 결과의 모든 비트가 0이면 1 |
| N | 결과의 가장 높은 비트 |
| C | 마지막 자리올림 |
| V | 마지막 두 자리올림의 XOR |

**2. \`less_than(a_bits, b_bits, signed)\`**: 뺄셈을 한 뒤 플래그로 $A < B$인지 판정해 \`True\` 또는 \`False\`를 반환합니다. \`signed\`가 \`True\`이면 부호 있는 수, \`False\`이면 부호 없는 수로 비교합니다.

| $A$ | $B$ | 부호 없는 수 | 부호 있는 수 |
| --- | --- | --- | --- |
| 0101 | 1010 | 5 < 10: \`True\` | 5 < $-6$: \`False\` |
| 1101 | 0010 | 13 < 2: \`False\` | $-3$ < 2: \`True\` |

표의 $A$와 $B$는 높은 자리부터 적은 이진수입니다. 함수에 전달하는 비트 리스트는 낮은 자리가 앞에 옵니다.
`,
    starter: py`
def add_sub(a_bits, b_bits, m):
    carries, result = [m], []
    for a, b in zip(a_bits, b_bits):
        b, c = b ^ m, carries[-1]
        result.append(a ^ b ^ c)
        carries.append(a & b | (a ^ b) & c)
    return result, carries

def flags(result, carries):
    # TODO: 네 플래그를 구합니다.
    return {"Z": 0, "N": 0, "C": 0, "V": 0}

def less_than(a_bits, b_bits, signed):
    f = flags(*add_sub(a_bits, b_bits, 1))
    # TODO: 부호 있는 수와 부호 없는 수의 조건을 구분합니다.
    return f["N"] == 1

five, ten = [1, 0, 1, 0], [0, 1, 0, 1]
print(flags(*add_sub(five, ten, 1)))
print(less_than(five, ten, False), less_than(five, ten, True))
`,
    tests: py`
def bits(n):
    return [n >> i & 1 for i in range(4)]

@test("flags: 오버플로가 없는 뺄셈")
def _():
    got = flags(*add_sub(bits(6), bits(3), 1))
    assert got == {"Z": 0, "N": 0, "C": 1, "V": 0}, f"6 - 3의 플래그: {got}"
    got = flags(*add_sub(bits(7), bits(7), 1))
    assert got == {"Z": 1, "N": 0, "C": 1, "V": 0}, f"7 - 7의 플래그: {got}"

@test("flags: 부호 있는 수의 범위를 벗어난 계산")
def _():
    got = flags(*add_sub(bits(7), bits(1), 0))
    assert got == {"Z": 0, "N": 1, "C": 0, "V": 1}, f"7 + 1의 플래그: {got}"
    got = flags(*add_sub(bits(8), bits(8), 0))
    assert got == {"Z": 1, "N": 0, "C": 1, "V": 1}, f"-8 + -8의 플래그: {got}"

@test("less_than: 부호 없는 수의 모든 조합")
def _():
    for a in range(16):
        for b in range(16):
            assert less_than(bits(a), bits(b), False) is (a < b), f"{a} < {b}의 결과가 틀립니다"

@test("less_than: 부호 있는 수의 모든 조합")
def _():
    for a in range(-8, 8):
        for b in range(-8, 8):
            assert less_than(bits(a & 15), bits(b & 15), True) is (a < b), f"{a} < {b}의 결과가 틀립니다"
`,
    hints: [
      "먼저 플래그를 완성하고 6 - 3의 결과로 확인합니다. 비교 함수는 플래그의 조건 하나를 `True` 또는 `False`로 바꾸어 반환합니다.",
      "비트 리스트는 낮은 자리가 앞에 있으므로 가장 높은 비트는 `result[-1]`입니다. 부호 없는 수는 `C`, 부호 있는 수는 `N`과 `V`를 함께 사용합니다.",
      "플래그는 `\"Z\": 0 if any(result) else 1`, `\"N\": result[-1]`, `\"C\": carries[-1]`, `\"V\": carries[-1] ^ carries[-2]`입니다. 비교는 `return (f[\"N\"] ^ f[\"V\"]) == 1 if signed else f[\"C\"] == 0`입니다.",
    ],
    solution: py`
def add_sub(a_bits, b_bits, m):
    carries, result = [m], []
    for a, b in zip(a_bits, b_bits):
        b, c = b ^ m, carries[-1]
        result.append(a ^ b ^ c)
        carries.append(a & b | (a ^ b) & c)
    return result, carries

def flags(result, carries):
    return {
        "Z": 0 if any(result) else 1,
        "N": result[-1],
        "C": carries[-1],
        "V": carries[-1] ^ carries[-2],
    }

def less_than(a_bits, b_bits, signed):
    f = flags(*add_sub(a_bits, b_bits, 1))
    if signed:
        return (f["N"] ^ f["V"]) == 1
    return f["C"] == 0

five, ten = [1, 0, 1, 0], [0, 1, 0, 1]
print(flags(*add_sub(five, ten, 1)))
print(less_than(five, ten, False), less_than(five, ten, True))
`,
  },
]);
