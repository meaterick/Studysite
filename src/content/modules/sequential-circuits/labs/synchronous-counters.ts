import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "늘어나고 줄어드는 카운터",
    prompt: md`
입력에 따라 1씩 늘어나거나 줄어드는 동기식 카운터를 T 플립플롭의 규칙으로 만듭니다. 상태는 **낮은 자리가 앞에** 오는 비트 리스트입니다.

**1. \`toggles(q, up)\`**: 자리마다의 $T$ 입력을 리스트로 반환합니다.

- \`up\`이 1이면 자기보다 낮은 자리가 모두 1일 때 바뀝니다.
- \`up\`이 0이면 자기보다 낮은 자리가 모두 0일 때 바뀝니다. 이진수에서 1을 뺄 때 낮은 자리가 모두 0이면 받아내림이 전달되기 때문입니다.
- 0번 자리의 $T$는 언제나 1입니다.

**2. \`count(q, up)\`**: 다음 상태를 반환합니다. 비트마다 $T \oplus Q$를 계산합니다.

| 호출 | 결과 | 값의 변화 |
| --- | --- | --- |
| \`count([1, 1, 0], 1)\` | \`[0, 0, 1]\` | 3 → 4 |
| \`count([0, 0, 1], 0)\` | \`[1, 1, 0]\` | 4 → 3 |
| \`count([0, 0, 0], 0)\` | \`[1, 1, 1]\` | 0 → 7 |

전체 값을 정수로 바꾸어 더하지 않고 비트의 규칙만 사용합니다.
`,
    starter: py`
def toggles(q, up):
    result = []
    for i in range(len(q)):
        lower = q[:i]  # 자기보다 낮은 자리의 비트
        # TODO: up에 따라 바뀌는 조건을 확인합니다.
        result.append(1)
    return result

def count(q, up):
    # TODO: 비트마다 T와 Q를 XOR로 계산합니다.
    return q

print(count([1, 1, 0], 1))
print(count([0, 0, 1], 0))
print(count([0, 0, 0], 0))
`,
    tests: py`
def bits(n, w):
    return [n >> i & 1 for i in range(w)]

@test("toggles: 늘어날 때는 낮은 자리가 모두 1이어야 바뀐다")
def _():
    assert toggles([1, 1, 0, 0], 1) == [1, 1, 1, 0], f"결과: {toggles([1, 1, 0, 0], 1)}"
    assert toggles([0, 1, 1, 0], 1) == [1, 0, 0, 0]

@test("toggles: 줄어들 때는 낮은 자리가 모두 0이어야 바뀐다")
def _():
    assert toggles([0, 0, 1, 0], 0) == [1, 1, 1, 0], f"결과: {toggles([0, 0, 1, 0], 0)}"
    assert toggles([1, 0, 0, 0], 0) == [1, 0, 0, 0]

@test("count: 4비트의 모든 값에서 1씩 늘어난다")
def _():
    for n in range(16):
        got = count(bits(n, 4), 1)
        assert got == bits((n + 1) % 16, 4), f"{n} 다음의 상태: {got}"

@test("count: 4비트의 모든 값에서 1씩 줄어든다")
def _():
    for n in range(16):
        got = count(bits(n, 4), 0)
        assert got == bits((n - 1) % 16, 4), f"{n} 다음의 상태: {got}"
`,
    hints: [
      "조건은 `lower`의 모든 비트가 `up`과 같은지로 한 번에 나타낼 수 있습니다. `lower`가 비어 있으면 조건이 참이어야 합니다.",
      "`all(조건 for bit in lower)`는 `lower`가 빈 리스트이면 참입니다. 바로 아래 자리 하나만 확인하면 010 다음이 011이 아니라 111이 됩니다.",
      "`result.append(int(all(bit == up for bit in lower)))`와 `return [t ^ b for t, b in zip(toggles(q, up), q)]`를 작성합니다.",
    ],
    solution: py`
def toggles(q, up):
    result = []
    for i in range(len(q)):
        lower = q[:i]
        result.append(int(all(bit == up for bit in lower)))
    return result

def count(q, up):
    return [t ^ b for t, b in zip(toggles(q, up), q)]

print(count([1, 1, 0], 1))
print(count([0, 0, 1], 0))
print(count([0, 0, 0], 0))
`,
  },
  {
    key: "ex2",
    title: "초와 분을 세는 카운터 연결하기",
    prompt: md`
세기 활성화 입력이 있는 mod-$N$ 카운터를 만들고, 네 개를 연결해 59:59까지 세는 시계를 만듭니다.

**1. \`Counter\` 클래스**

- \`__init__(self, modulus)\`: 상태 수와 현재 값 0을 저장합니다.
- \`carry(self, enable)\`: 활성화되어 있고 현재 값이 마지막 값(\`modulus - 1\`)이면 1, 아니면 0을 반환합니다. 다음 자리의 활성화 입력으로 사용합니다.
- \`tick(self, enable)\`: 상승 에지 한 번을 처리합니다. 활성화되어 있을 때만 다음 값으로 바뀝니다.

**2. \`clock_text(seconds)\`**: 00:00에서 시작해 상승 에지를 \`seconds\`번 처리한 뒤의 시각을 \`"MM:SS"\` 문자열로 반환합니다.

- 일의 자리 초(mod-10), 십의 자리 초(mod-6), 일의 자리 분(mod-10), 십의 자리 분(mod-6)을 차례로 연결합니다.
- 첫째 카운터의 활성화 입력은 항상 1입니다.
- 같은 클록을 사용하므로, 상승 에지마다 **모든 활성화 입력을 먼저 계산한 뒤** 카운터를 바꿉니다.

| 호출 | 결과 |
| --- | --- |
| \`clock_text(9)\` | \`"00:09"\` |
| \`clock_text(75)\` | \`"01:15"\` |
| \`clock_text(3600)\` | \`"00:00"\` |
`,
    starter: py`
class Counter:
    def __init__(self, modulus):
        self.modulus = modulus
        self.value = 0

    def carry(self, enable):
        # TODO: 다음 자리를 활성화할지 정합니다.
        return 0

    def tick(self, enable):
        # TODO: 활성화되어 있을 때만 다음 값으로 바꿉니다.
        self.value += 1

def clock_text(seconds):
    digits = [Counter(10), Counter(6), Counter(10), Counter(6)]
    for _ in range(seconds):
        enables = [1]
        # TODO: 앞자리의 carry로 나머지 활성화 입력을 구합니다.
        for digit, enable in zip(digits, enables):
            digit.tick(enable)
    s0, s1, m0, m1 = [digit.value for digit in digits]
    return f"{m1}{m0}:{s1}{s0}"

for s in [9, 10, 75, 3599, 3600]:
    print(s, clock_text(s))
`,
    tests: py`
@test("Counter: 마지막 값 다음에 0으로 돌아간다")
def _():
    c = Counter(6)
    seen = []
    for _ in range(8):
        seen.append(c.value)
        c.tick(1)
    assert seen == [0, 1, 2, 3, 4, 5, 0, 1], f"세는 순서: {seen}"

@test("Counter: 활성화 입력이 0이면 값을 유지한다")
def _():
    c = Counter(10)
    c.tick(1)
    c.tick(0)
    c.tick(0)
    assert c.value == 1, f"값: {c.value}"

@test("Counter.carry: 활성화되어 있고 마지막 값일 때만 1이다")
def _():
    c = Counter(3)
    c.tick(1)
    assert c.carry(1) == 0
    c.tick(1)
    assert c.carry(1) == 1 and c.carry(0) == 0, "활성화 입력이 0이면 carry도 0입니다"

@test("clock_text: 자리가 넘어가는 시각")
def _():
    want = {0: "00:00", 9: "00:09", 10: "00:10", 59: "00:59", 60: "01:00", 75: "01:15", 599: "09:59", 600: "10:00"}
    for s, text in want.items():
        assert clock_text(s) == text, f"{s}초의 결과: {clock_text(s)}"

@test("clock_text: 59:59 다음은 00:00이다")
def _():
    assert clock_text(3599) == "59:59" and clock_text(3600) == "00:00"
`,
    hints: [
      "`Counter`를 먼저 완성하고 mod-6 하나로 확인합니다. 시계에서는 앞자리의 활성화 입력과 현재 값이 다음 자리의 활성화 입력을 정합니다.",
      "`carry`에서 활성화 입력을 확인하지 않으면 십의 자리가 5인 동안 분이 계속 늘어납니다. 카운터를 바꾸면서 활성화 입력을 계산하면 이미 바뀐 값을 사용하게 되므로, 네 값을 모두 구한 뒤 바꿉니다.",
      "`return int(enable and self.value == self.modulus - 1)`, `if enable: self.value = 0 if self.value == self.modulus - 1 else self.value + 1`, `for digit in digits[:-1]: enables.append(digit.carry(enables[-1]))`을 작성합니다.",
    ],
    solution: py`
class Counter:
    def __init__(self, modulus):
        self.modulus = modulus
        self.value = 0

    def carry(self, enable):
        return int(enable and self.value == self.modulus - 1)

    def tick(self, enable):
        if enable:
            self.value = 0 if self.value == self.modulus - 1 else self.value + 1

def clock_text(seconds):
    digits = [Counter(10), Counter(6), Counter(10), Counter(6)]
    for _ in range(seconds):
        enables = [1]
        for digit in digits[:-1]:
            enables.append(digit.carry(enables[-1]))
        for digit, enable in zip(digits, enables):
            digit.tick(enable)
    s0, s1, m0, m1 = [digit.value for digit in digits]
    return f"{m1}{m0}:{s1}{s0}"

for s in [9, 10, 75, 3599, 3600]:
    print(s, clock_text(s))
`,
  },
]);
