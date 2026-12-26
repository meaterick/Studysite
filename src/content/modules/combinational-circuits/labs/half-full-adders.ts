import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "반가산기 두 개로 전가산기 만들기",
    prompt: md`
시작 코드의 게이트 함수만 사용해 반가산기와 전가산기를 만듭니다. 게이트 함수는 호출될 때마다 종류를 리스트 \`used\`에 기록합니다. \`+\`, \`%\`, \`^\` 같은 연산은 직접 사용하지 않습니다.

**1. \`half_adder(a, b)\`**: 두 비트를 전달받아 \`(합, 자리올림)\`을 반환합니다. 게이트를 두 개 사용합니다.

**2. \`full_adder(a, b, carry_in)\`**: 세 비트를 전달받아 \`(합, 자리올림)\`을 반환합니다. \`half_adder\`를 두 번 호출하고 OR 게이트 하나를 사용합니다. 게이트는 모두 다섯 개입니다.

| 호출 | 결과 |
| --- | --- |
| \`half_adder(1, 1)\` | \`(0, 1)\` |
| \`full_adder(1, 0, 1)\` | \`(0, 1)\` |
| \`full_adder(1, 1, 1)\` | \`(1, 1)\` |
`,
    starter: py`
used = []

def AND(a, b):
    used.append("AND")
    return a & b

def OR(a, b):
    used.append("OR")
    return a | b

def XOR(a, b):
    used.append("XOR")
    return a ^ b

def half_adder(a, b):
    # TODO: (합, 자리올림)을 게이트로 계산합니다.
    return OR(a, b), 0

def full_adder(a, b, carry_in):
    # TODO: half_adder를 두 번 호출하고 자리올림을 OR로 연결합니다.
    return half_adder(a, b)

for n in range(8):
    a, b, c = n >> 2 & 1, n >> 1 & 1, n & 1
    print(a, b, c, "→", full_adder(a, b, c))
`,
    tests: py`
@test("half_adder: 네 가지 입력의 합과 자리올림")
def _():
    got = [half_adder(a, b) for a, b in [(0, 0), (0, 1), (1, 0), (1, 1)]]
    assert got == [(0, 0), (1, 0), (1, 0), (0, 1)], f"결과: {got}"

@test("full_adder: 여덟 가지 입력에서 1의 개수와 같다")
def _():
    for n in range(8):
        a, b, c = n >> 2 & 1, n >> 1 & 1, n & 1
        s, out = full_adder(a, b, c)
        assert 2 * out + s == a + b + c, f"{a}{b}{c}의 결과: 합 {s}, 자리올림 {out}"

@test("half_adder: XOR 1개와 AND 1개를 사용한다")
def _():
    used.clear()
    half_adder(1, 0)
    assert sorted(used) == ["AND", "XOR"], f"사용한 게이트: {used}"

@test("full_adder: 게이트 5개로 만든다")
def _():
    used.clear()
    full_adder(1, 0, 1)
    assert sorted(used) == ["AND", "AND", "OR", "XOR", "XOR"], f"사용한 게이트: {used}"
`,
    hints: [
      "반가산기를 먼저 완성합니다. 전가산기에서는 첫째 반가산기의 합을 둘째 반가산기의 입력으로 사용합니다.",
      "반환하는 순서는 (합, 자리올림)입니다. 두 반가산기의 자리올림을 서로 다른 변수에 저장한 뒤 OR로 연결합니다. 하나만 반환하면 일부 입력에서 자리올림이 사라집니다.",
      "`half_adder`는 `return XOR(a, b), AND(a, b)`입니다. `full_adder`는 `p, c1 = half_adder(a, b)`, `s, c2 = half_adder(p, carry_in)`, `return s, OR(c1, c2)`입니다.",
    ],
    solution: py`
used = []

def AND(a, b):
    used.append("AND")
    return a & b

def OR(a, b):
    used.append("OR")
    return a | b

def XOR(a, b):
    used.append("XOR")
    return a ^ b

def half_adder(a, b):
    return XOR(a, b), AND(a, b)

def full_adder(a, b, carry_in):
    p, c1 = half_adder(a, b)
    s, c2 = half_adder(p, carry_in)
    return s, OR(c1, c2)

for n in range(8):
    a, b, c = n >> 2 & 1, n >> 1 & 1, n & 1
    print(a, b, c, "→", full_adder(a, b, c))
`,
  },
  {
    key: "ex2",
    title: "네 비트에서 1의 개수 세기",
    prompt: md`
전가산기는 세 비트에 있는 1의 개수를 두 비트로 출력합니다. 이 성질을 이용해 네 비트에 있는 1의 개수를 세는 회로 \`count_ones(a, b, c, d)\`를 만듭니다. 여러 센서 가운데 몇 개가 동작했는지 셀 때 이런 회로를 사용합니다.

- 전달받는 값: 0 또는 1인 비트 네 개
- 반환하는 값: \`(n2, n1, n0)\`. 1의 개수를 세 자리 이진수로 나타낸 값이며 \`n2\`의 가중치는 4입니다.

전가산기 하나와 반가산기 두 개를 다음과 같이 연결합니다.

1. 전가산기로 \`a\`, \`b\`, \`c\`를 더해 합 \`s1\`과 자리올림 \`c1\`을 구합니다.
2. \`s1\`과 \`d\`는 가중치가 모두 1입니다. 반가산기로 두 값을 더해 합 \`n0\`과 자리올림 \`c2\`를 구합니다.
3. \`c1\`과 \`c2\`는 가중치가 모두 2입니다. 반가산기로 두 값을 더하면 합이 \`n1\`, 자리올림이 \`n2\`입니다.

| 호출 | 1의 개수 | 결과 |
| --- | ---: | --- |
| \`count_ones(0, 1, 0, 1)\` | 2 | \`(0, 1, 0)\` |
| \`count_ones(1, 1, 1, 0)\` | 3 | \`(0, 1, 1)\` |
| \`count_ones(1, 1, 1, 1)\` | 4 | \`(1, 0, 0)\` |

산술 연산이나 \`sum\`을 사용하지 않고 두 가산기 함수만 호출합니다.
`,
    starter: py`
calls = []

def half_adder(a, b):
    calls.append("HA")
    return a ^ b, a & b

def full_adder(a, b, carry_in):
    calls.append("FA")
    p = a ^ b
    return p ^ carry_in, a & b | p & carry_in

def count_ones(a, b, c, d):
    s1, c1 = full_adder(a, b, c)
    # TODO: 반가산기 두 개로 나머지를 계산합니다.
    return 0, c1, s1

for bits in [(0, 1, 0, 1), (1, 1, 1, 0), (1, 1, 1, 1)]:
    print(bits, "→", count_ones(*bits))
`,
    tests: py`
@test("count_ones: 열여섯 가지 입력에서 1의 개수와 같다")
def _():
    for n in range(16):
        bits = [n >> 3 & 1, n >> 2 & 1, n >> 1 & 1, n & 1]
        n2, n1, n0 = count_ones(*bits)
        assert 4 * n2 + 2 * n1 + n0 == bits.count(1), f"{bits}의 결과: {(n2, n1, n0)}"

@test("count_ones: 네 비트가 모두 1이면 100이다")
def _():
    assert count_ones(1, 1, 1, 1) == (1, 0, 0), f"결과: {count_ones(1, 1, 1, 1)}"

@test("count_ones: 전가산기 1개와 반가산기 2개를 사용한다")
def _():
    calls.clear()
    count_ones(1, 0, 1, 1)
    assert sorted(calls) == ["FA", "HA", "HA"], f"사용한 가산기: {calls}"
`,
    hints: [
      "가중치가 같은 비트끼리만 더할 수 있습니다. 합은 가중치가 그대로이고 자리올림은 가중치가 두 배가 됩니다.",
      "`c1`과 `c2`는 가중치가 모두 2이므로 서로 더합니다. `c1`과 `s1`을 더하면 가중치가 달라 잘못된 값이 됩니다.",
      "`n0, c2 = half_adder(s1, d)`와 `n1, n2 = half_adder(c1, c2)`를 작성하고 `return n2, n1, n0`으로 바꿉니다.",
    ],
    solution: py`
calls = []

def half_adder(a, b):
    calls.append("HA")
    return a ^ b, a & b

def full_adder(a, b, carry_in):
    calls.append("FA")
    p = a ^ b
    return p ^ carry_in, a & b | p & carry_in

def count_ones(a, b, c, d):
    s1, c1 = full_adder(a, b, c)
    n0, c2 = half_adder(s1, d)
    n1, n2 = half_adder(c1, c2)
    return n2, n1, n0

for bits in [(0, 1, 0, 1), (1, 1, 1, 0), (1, 1, 1, 1)]:
    print(bits, "→", count_ones(*bits))
`,
  },
]);
