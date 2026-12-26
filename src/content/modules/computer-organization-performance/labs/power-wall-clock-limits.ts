import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "마감 시간을 지키는 가장 적은 에너지",
    prompt: md`
프로세서가 사용할 수 있는 전압과 주파수의 조합이 정해져 있습니다. 작업을 마감 시간 안에 끝내면서 에너지를 가장 적게 사용하는 조합을 고릅니다.

조합은 \`(전압 V, 주파수 GHz)\`의 튜플입니다. 전력은 $k V^2 f$로 계산하며 $k$는 시작 코드의 상수 \`K\`입니다. 단위는 W입니다.

**1. \`run(level, clocks)\`**

- 전달받는 값: 조합 하나와 작업에 필요한 클록 수
- 반환하는 값: \`(시간, 에너지)\`. 시간은 초, 에너지는 J이며 에너지는 전력에 시간을 곱한 값입니다. 1 GHz는 $10^9$ Hz입니다.

**2. \`choose(levels, clocks, deadline)\`**

- 반환하는 값: 시간이 \`deadline\`(초) 이하인 조합 가운데 에너지가 가장 작은 것. 없으면 \`None\`입니다.

| 호출 | 결과 |
| --- | --- |
| \`run((1.0, 2.0), 4e9)\` | \`(2.0, 40.0)\` |
| \`choose(LEVELS, 4e9, 3)\` | \`(0.9, 1.5)\` |
`,
    starter: py`
K = 10
LEVELS = [(0.7, 0.8), (0.9, 1.5), (1.0, 2.0), (1.2, 3.0)]

def run(level, clocks):
    v, ghz = level
    # TODO: 시간과 에너지를 계산합니다.
    return 0.0, 0.0

def choose(levels, clocks, deadline):
    # TODO: 마감 시간을 지키는 조합 가운데 에너지가 가장
    # 작은 것을 고릅니다.
    return None

for level in LEVELS:
    time, energy = run(level, 4e9)
    print(level, f"{time:.2f}초 {energy:.1f} J")
print("3초 안에:", choose(LEVELS, 4e9, 3))
`,
    tests: py`
L = [(0.7, 0.8), (0.9, 1.5), (1.0, 2.0), (1.2, 3.0)]

@test("run: 시간과 에너지를 계산한다")
def _():
    time, energy = run((1.0, 2.0), 4e9)
    assert approx(time, 2.0) and approx(energy, 40.0), f"시간 {time}, 에너지 {energy}"

@test("run: 에너지는 주파수가 아니라 전압으로 정해진다")
def _():
    slow, fast = run((1.0, 1.0), 6e9), run((1.0, 3.0), 6e9)
    assert approx(slow[1], fast[1]), f"에너지: {slow[1]}, {fast[1]}"
    assert approx(slow[0], 3 * fast[0])

@test("choose: 마감 시간을 지키는 조합 가운데 에너지가 가장 작다")
def _():
    assert choose(L, 4e9, 3) == (0.9, 1.5), f"3초의 결과: {choose(L, 4e9, 3)}"
    assert choose(L, 4e9, 10) == (0.7, 0.8)
    assert choose(L, 4e9, 2) == (1.0, 2.0), "마감 시간과 같은 조합도 사용할 수 있습니다"

@test("choose: 조합의 순서와 관계없이 고른다")
def _():
    assert choose(list(reversed(L)), 4e9, 3) == (0.9, 1.5)

@test("choose: 어떤 조합으로도 끝낼 수 없으면 None이다")
def _():
    assert choose(L, 4e9, 1) is None, f"결과: {choose(L, 4e9, 1)}"
`,
    hints: [
      "시간은 클록 수를 주파수로 나눈 값입니다. 전력을 먼저 구한 뒤 시간을 곱하면 에너지가 됩니다.",
      "주파수를 GHz 그대로 나누면 시간이 $10^9$배 커집니다. 전력의 식에서는 GHz 값을 그대로 사용합니다. 마감 시간과 같은 경우도 지킨 것으로 처리합니다.",
      "`time = clocks / (ghz * 1e9)`, `return time, K * v * v * ghz * time`을 작성합니다. `choose`는 `fits = [l for l in levels if run(l, clocks)[0] <= deadline]`을 구한 뒤 `min(fits, key=lambda l: run(l, clocks)[1], default=None)`을 반환합니다.",
    ],
    solution: py`
K = 10
LEVELS = [(0.7, 0.8), (0.9, 1.5), (1.0, 2.0), (1.2, 3.0)]

def run(level, clocks):
    v, ghz = level
    time = clocks / (ghz * 1e9)
    return time, K * v * v * ghz * time

def choose(levels, clocks, deadline):
    fits = [l for l in levels if run(l, clocks)[0] <= deadline]
    return min(fits, key=lambda l: run(l, clocks)[1], default=None)

for level in LEVELS:
    time, energy = run(level, 4e9)
    print(level, f"{time:.2f}초 {energy:.1f} J")
print("3초 안에:", choose(LEVELS, 4e9, 3))
`,
  },
  {
    key: "ex2",
    title: "정해진 전력 안에서 코어 수 정하기",
    prompt: md`
전력의 한계가 정해져 있을 때 코어를 몇 개 사용해야 가장 빠른지 구합니다. 전압은 주파수에 비례하고 전력은 주파수의 세제곱에 비례한다고 가정합니다. 코어 1개를 기준 주파수로 사용할 때의 전력과 성능을 모두 1로 둡니다.

**1. \`frequency(cores, power)\`**: 코어 \`cores\`개가 전체 전력 \`power\` 안에서 사용할 수 있는 주파수의 배수를 반환합니다.

- $\text{cores} \times f^3 = \text{power}$에서 $f$를 구합니다.
- 기준보다 높은 주파수는 사용할 수 없으므로 최댓값은 1입니다.

**2. \`performance(cores, power, p)\`**: 성능의 배수를 반환합니다.

- $p$는 코어에 나누어 실행할 수 있는 부분의 비율입니다.
- 주파수의 배수에 암달의 법칙으로 구한 속도 향상 $1 / ((1 - p) + p / \text{cores})$를 곱합니다.

**3. \`best_cores(options, power, p)\`**: \`options\` 리스트에서 성능이 가장 높은 코어 수를 반환합니다. 같으면 코어 수가 적은 것을 고릅니다.

| 호출 | 결과 |
| --- | --- |
| \`frequency(8, 1)\` | 0.5 |
| \`best_cores([1, 2, 4, 8, 16], 1, 0.5)\` | 2 |
| \`best_cores([1, 2, 4, 8, 16], 1, 0.9)\` | 16 |
`,
    starter: py`
def frequency(cores, power):
    # TODO: 전력 한계에서 사용할 수 있는 주파수를 구합니다.
    return 1.0

def performance(cores, power, p):
    # TODO: 주파수와 암달의 법칙의 속도 향상을 곱합니다.
    return 1.0

def best_cores(options, power, p):
    # TODO: 성능이 가장 높은 코어 수를 고릅니다.
    return options[0]

for p in [0, 0.5, 0.9, 0.99]:
    row = [round(performance(n, 1, p), 2)
           for n in [1, 2, 4, 8, 16]]
    print(p, row, best_cores([1, 2, 4, 8, 16], 1, p))
`,
    tests: py`
N = [1, 2, 4, 8, 16]

@test("frequency: 코어가 많을수록 주파수를 낮춘다")
def _():
    assert approx(frequency(8, 1), 0.5), f"결과: {frequency(8, 1)}"
    assert approx(frequency(2, 1), 0.5 ** (1 / 3))

@test("frequency: 기준 주파수를 넘지 않는다")
def _():
    assert approx(frequency(1, 1), 1.0) and approx(frequency(2, 16), 1.0), f"결과: {frequency(2, 16)}"

@test("performance: 나눌 수 있는 비율에 따라 달라진다")
def _():
    assert approx(performance(8, 1, 1), 4.0), f"p=1의 결과: {performance(8, 1, 1)}"
    assert approx(performance(8, 1, 0), 0.5), f"p=0의 결과: {performance(8, 1, 0)}"

@test("best_cores: 비율이 작으면 코어를 적게 사용한다")
def _():
    assert best_cores(N, 1, 0) == 1, f"p=0의 결과: {best_cores(N, 1, 0)}"
    assert best_cores(N, 1, 0.5) == 2, f"p=0.5의 결과: {best_cores(N, 1, 0.5)}"
    assert best_cores(N, 1, 0.9) == 16

@test("best_cores: 성능이 같으면 코어 수가 적은 것을 고른다")
def _():
    assert best_cores([2, 1], 2, 0) == 1, f"결과: {best_cores([2, 1], 2, 0)}"
`,
    hints: [
      "$f$는 `power / cores`의 세제곱근입니다. Python에서는 `** (1 / 3)`으로 구합니다. 1을 넘으면 1로 제한합니다.",
      "`p`가 0이면 코어를 늘려도 속도 향상이 1이므로 주파수를 낮춘 만큼 느려집니다. 같은 성능일 때 코어 수가 적은 것을 고르려면 비교 기준에 코어 수도 넣어야 합니다.",
      "`return min(1, (power / cores) ** (1 / 3))`, `return frequency(cores, power) / ((1 - p) + p / cores)`를 작성합니다. `best_cores`는 `min(options, key=lambda n: (-round(performance(n, power, p), 9), n))`을 반환합니다.",
    ],
    solution: py`
def frequency(cores, power):
    return min(1, (power / cores) ** (1 / 3))

def performance(cores, power, p):
    return frequency(cores, power) / ((1 - p) + p / cores)

def best_cores(options, power, p):
    return min(options, key=lambda n:
               (-round(performance(n, power, p), 9), n))

for p in [0, 0.5, 0.9, 0.99]:
    row = [round(performance(n, 1, p), 2)
           for n in [1, 2, 4, 8, 16]]
    print(p, row, best_cores([1, 2, 4, 8, 16], 1, p))
`,
  },
]);
