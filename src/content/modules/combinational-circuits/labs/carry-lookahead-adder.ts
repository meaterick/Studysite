import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "생성 신호와 전파 신호로 자리올림 계산하기",
    prompt: md`
비트 수와 관계없이 사용할 수 있는 자리올림 예측 함수 \`lookahead(a, b, c0)\`를 완성합니다.

- 전달받는 값: 낮은 자리가 앞에 오는 비트 리스트 \`a\`, \`b\`와 처음 자리올림 \`c0\`
- 반환하는 값: $C_1$부터 $C_n$까지를 담은 리스트

자리올림 $C_{i+1}$은 다음 항들을 OR로 연결한 값입니다.

- $j = i, i-1, …, 0$마다 $G_j$에 $P_{j+1}$부터 $P_i$까지를 모두 AND로 연결한 항
- $C_0$에 $P_0$부터 $P_i$까지를 모두 AND로 연결한 항

앞에서 구한 자리올림을 다음 자리에서 다시 사용하지 않습니다. 시작 코드의 \`and_all(bits)\`는 리스트의 모든 비트를 AND로 연결하며, 빈 리스트이면 1을 반환합니다. \`p[j + 1:i + 1]\`은 $P_{j+1}$부터 $P_i$까지의 리스트입니다.

| 호출 | 결과 |
| --- | --- |
| \`lookahead([1, 1, 0, 1], [0, 1, 1, 0], 0)\` | \`[0, 1, 1, 1]\` |
| \`lookahead([1, 1, 1, 1], [0, 0, 0, 0], 1)\` | \`[1, 1, 1, 1]\` |
`,
    starter: py`
def and_all(bits):
    result = 1
    for bit in bits:
        result &= bit
    return result

def lookahead(a, b, c0):
    g = [x & y for x, y in zip(a, b)]
    p = [x ^ y for x, y in zip(a, b)]
    carries = []
    for i in range(len(a)):
        carry = 0
        # TODO: 생성된 자리올림이 i번 자리까지 전파되는 항을
        # 모두 더합니다.
        # TODO: c0이 i번 자리까지 전파되는 항을 더합니다.
        carries.append(carry)
    return carries

print(lookahead([1, 1, 0, 1], [0, 1, 1, 0], 0))
print(lookahead([1, 1, 1, 1], [0, 0, 0, 0], 1))
`,
    tests: py`
def ripple(a, b, c):
    out = []
    for x, y in zip(a, b):
        c = x & y | (x ^ y) & c
        out.append(c)
    return out

@test("lookahead: 생성된 자리올림이 위로 전파된다")
def _():
    got = lookahead([1, 1, 0, 1], [0, 1, 1, 0], 0)
    assert got == [0, 1, 1, 1], f"결과: {got}"

@test("lookahead: 처음 자리올림이 모든 자리에서 전파된다")
def _():
    got = lookahead([1, 1, 1, 1], [0, 0, 0, 0], 1)
    assert got == [1, 1, 1, 1], f"결과: {got}"
    assert lookahead([1, 1, 1, 1], [0, 0, 0, 0], 0) == [0, 0, 0, 0]

@test("lookahead: 모든 4비트 입력에서 리플 캐리와 같다")
def _():
    for n in range(512):
        a = [n >> i & 1 for i in range(4)]
        b = [n >> i + 4 & 1 for i in range(4)]
        assert lookahead(a, b, n >> 8) == ripple(a, b, n >> 8), f"a={a}, b={b}, c0={n >> 8}"

@test("lookahead: 8비트 입력에서도 맞는다")
def _():
    a, b = [1, 0, 1, 1, 0, 1, 1, 0], [1, 1, 0, 0, 1, 0, 0, 1]
    assert lookahead(a, b, 0) == ripple(a, b, 0), f"결과: {lookahead(a, b, 0)}"
`,
    hints: [
      "$C_3$의 식을 예로 보면 $j = 2$일 때 $G_2$, $j = 1$일 때 $P_2 G_1$, $j = 0$일 때 $P_2 P_1 G_0$입니다. `j`를 0부터 `i`까지 반복하면 모든 항이 만들어집니다.",
      "`j`가 `i`와 같으면 전파 신호가 필요 없습니다. 이때 `p[i + 1:i + 1]`은 빈 리스트이고 `and_all`이 1을 반환하므로 따로 처리하지 않아도 됩니다.",
      "`for j in range(i + 1): carry |= g[j] & and_all(p[j + 1:i + 1])`과 `carry |= c0 & and_all(p[:i + 1])`을 작성합니다.",
    ],
    solution: py`
def and_all(bits):
    result = 1
    for bit in bits:
        result &= bit
    return result

def lookahead(a, b, c0):
    g = [x & y for x, y in zip(a, b)]
    p = [x ^ y for x, y in zip(a, b)]
    carries = []
    for i in range(len(a)):
        carry = 0
        for j in range(i + 1):
            carry |= g[j] & and_all(p[j + 1:i + 1])
        carry |= c0 & and_all(p[:i + 1])
        carries.append(carry)
    return carries

print(lookahead([1, 1, 0, 1], [0, 1, 1, 0], 0))
print(lookahead([1, 1, 1, 1], [0, 0, 0, 0], 1))
`,
  },
  {
    key: "ex2",
    title: "비트 수에 따른 지연 비교하기",
    prompt: md`
두 덧셈기에서 마지막 자리올림이 확정되는 시각을 계산합니다. XOR은 3 ns, AND와 OR은 2 ns입니다.

**1. \`ripple_delay(n)\`**: $n$비트 리플 캐리 가산기의 지연을 반환합니다. 첫 자리는 7 ns이고, 자리가 하나 늘 때마다 4 ns씩 늘어납니다.

**2. \`grouped_delay(n)\`**: 4비트씩 묶는 자리올림 예측 가산기의 지연을 반환합니다. 다음과 같이 계산합니다.

1. 생성 신호와 전파 신호를 만드는 데 3 ns가 걸립니다.
2. 묶음을 한 단계 구성할 때마다 처리할 수 있는 비트 수가 4배가 되고 AND와 OR의 지연 4 ns가 더해집니다. 1단계는 4비트, 2단계는 16비트, 3단계는 64비트까지 처리합니다.
3. \`n\`비트를 처리하는 데 필요한 가장 적은 단계 수를 사용합니다.

| 비트 수 | 리플 캐리 | 묶음 예측 |
| ---: | ---: | ---: |
| 4 | 19 | 7 |
| 16 | 67 | 11 |
| 64 | 259 | 15 |

이 계산은 비교를 위한 단순한 모형입니다. 실제 회로에서는 낮은 단계의 자리올림을 다시 계산하는 시간과 배선의 지연이 추가됩니다.
`,
    starter: py`
def ripple_delay(n):
    # TODO: 첫 자리의 지연에 나머지 자리의 지연을 더합니다.
    return 7

def grouped_delay(n):
    delay, covered = 3, 1
    # TODO: 처리할 수 있는 비트 수가 n 이상이 될 때까지
    # 단계를 늘립니다.
    return delay

for n in [4, 16, 32, 64]:
    print(f"{n:3}비트: 리플 {ripple_delay(n)} ns,",
          f"묶음 예측 {grouped_delay(n)} ns")
`,
    tests: py`
@test("ripple_delay: 비트 수에 비례해 늘어난다")
def _():
    got = [ripple_delay(n) for n in [1, 4, 16, 64]]
    assert got == [7, 19, 67, 259], f"결과: {got}"

@test("grouped_delay: 비트 수가 4배가 될 때마다 4 ns씩 늘어난다")
def _():
    got = [grouped_delay(n) for n in [4, 16, 64, 256]]
    assert got == [7, 11, 15, 19], f"결과: {got}"

@test("grouped_delay: 4의 거듭제곱이 아니면 단계를 올림한다")
def _():
    assert grouped_delay(5) == 11 and grouped_delay(32) == 15, f"5비트 {grouped_delay(5)}, 32비트 {grouped_delay(32)}"
    assert grouped_delay(2) == 7
`,
    hints: [
      "첫 함수는 식 하나로 끝납니다. 둘째 함수는 단계마다 두 변수를 함께 바꾸는 반복문입니다.",
      "`covered`는 지금까지의 단계로 처리할 수 있는 비트 수입니다. 32비트는 2단계의 16비트로 부족하므로 3단계가 필요합니다.",
      "`return 7 + 4 * (n - 1)`과 `while covered < n:` 아래에 `covered *= 4`, `delay += 4`를 작성합니다.",
    ],
    solution: py`
def ripple_delay(n):
    return 7 + 4 * (n - 1)

def grouped_delay(n):
    delay, covered = 3, 1
    while covered < n:
        covered *= 4
        delay += 4
    return delay

for n in [4, 16, 32, 64]:
    print(f"{n:3}비트: 리플 {ripple_delay(n)} ns,",
          f"묶음 예측 {grouped_delay(n)} ns")
`,
  },
]);
