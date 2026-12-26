import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "속도 향상과 필요한 배수 계산하기",
    prompt: md`
암달의 법칙으로 전체 속도 향상을 계산하고, 목표를 이루려면 한 부분을 몇 배 빠르게 해야 하는지 구합니다. $p$는 개선할 부분이 전체 시간에서 차지하는 비율입니다.

**1. \`speedup(p, s)\`**: 전체 속도 향상을 반환합니다.

**2. \`limit(p)\`**: 전체 속도 향상의 상한을 반환합니다. $p = 1$이면 상한이 없으므로 \`float("inf")\`를 반환합니다.

**3. \`required(p, target)\`**: 전체를 \`target\`배 빠르게 하는 데 필요한 $s$를 반환합니다.

- 어떤 배수로도 이룰 수 없으면 \`None\`을 반환합니다. \`target\`이 상한과 같은 경우도 이룰 수 없습니다.
- 실수 계산에는 작은 오차가 있습니다. $p = 0.8$의 상한은 5지만 Python에서는 5.000000000000001로 계산됩니다. 그래서 \`target\`이 \`limit(p) - 1e-9\` 이상이면 이룰 수 없는 것으로 판정합니다.
- 식 $S = 1 / ((1 - p) + p / s)$를 $s$에 대해 풀면 다음과 같습니다.

\`\`\`math
s = \frac{p}{\frac{1}{S} - (1 - p)}
\`\`\`

| 호출 | 결과 |
| --- | --- |
| \`speedup(0.8, 5)\` | 약 2.78 |
| \`required(0.8, 4)\` | 약 16 |
| \`required(0.8, 5)\` | \`None\` |
`,
    starter: py`
def speedup(p, s):
    # TODO: 암달의 법칙으로 전체 속도 향상을 계산합니다.
    return 1.0

def limit(p):
    # TODO: s가 매우 클 때의 속도 향상을 반환합니다.
    return 1.0

def required(p, target):
    # TODO: 목표를 이룰 수 없는 경우를 먼저 확인합니다.
    return None

print(round(speedup(0.8, 5), 2), limit(0.5))
for target in [2, 4, 5]:
    print(target, "배:", required(0.8, target))
`,
    tests: py`
@test("speedup: 80%를 5배 빠르게 한 경우")
def _():
    assert approx(speedup(0.8, 5), 100 / 36), f"결과: {speedup(0.8, 5)}"
    assert approx(speedup(0.5, 10), 1 / 0.55)

@test("speedup: 비율이나 배수가 극단인 경우")
def _():
    assert approx(speedup(0, 100), 1.0) and approx(speedup(1, 8), 8.0) and approx(speedup(0.7, 1), 1.0)

@test("limit: 나머지 부분의 비율로 정해진다")
def _():
    assert approx(limit(0.75), 4.0), f"결과: {limit(0.75)}"
    assert limit(1) == float("inf")

@test("required: 필요한 배수를 구한다")
def _():
    got = required(0.8, 4)
    assert got is not None and abs(got - 16) < 1e-6, f"결과: {got}"
    for p, target in [(0.5, 1.5), (0.9, 5), (0.3, 1.2)]:
        s = required(p, target)
        assert s is not None and abs(speedup(p, s) - target) < 1e-9, f"p={p}, 목표 {target}배의 결과: {s}"

@test("required: 이룰 수 없는 목표는 None이다")
def _():
    assert required(0.5, 3) is None, f"결과: {required(0.5, 3)}"
    assert required(0.5, 2) is None, "상한과 같은 목표도 이룰 수 없습니다"
    assert required(0.8, 5) is None, f"상한을 계산할 때 생기는 오차를 고려해야 합니다. 결과: {required(0.8, 5)}"
    assert required(0.8, 4.99) is not None, "상한보다 작은 목표는 이룰 수 있습니다"
`,
    hints: [
      "`speedup`은 본문의 식을 그대로 작성합니다. `limit`에서는 `p == 1`인 경우를 먼저 처리해야 0으로 나누는 오류가 생기지 않습니다.",
      "`required`에서는 `target >= limit(p) - 1e-9`이면 바로 `None`을 반환합니다. 이 확인이 없으면 분모가 0이나 음수, 또는 0에 매우 가까운 값이 되어 잘못된 배수가 나옵니다.",
      "`return 1 / ((1 - p) + p / s)`, `return p / (1 / target - (1 - p))`를 작성합니다.",
    ],
    solution: py`
def speedup(p, s):
    return 1 / ((1 - p) + p / s)

def limit(p):
    return float("inf") if p == 1 else 1 / (1 - p)

def required(p, target):
    if target >= limit(p) - 1e-9:
        return None
    return p / (1 / target - (1 - p))

print(round(speedup(0.8, 5), 2), limit(0.5))
for target in [2, 4, 5]:
    print(target, "배:", required(0.8, target))
`,
  },
  {
    key: "ex2",
    title: "개선할 순서 정하기",
    prompt: md`
부분마다 실행 시간과 적용할 수 있는 개선 방법이 주어집니다. 한 번에 하나씩, 전체 시간이 가장 많이 줄어드는 방법을 골라 적용합니다.

**1. \`apply(times, name, factor)\`**

- 전달받는 값: 부분별 시간(초)의 딕셔너리 \`times\`, 개선할 부분의 이름, 빨라지는 배수
- 반환하는 값: 그 부분의 시간만 줄어든 **새 딕셔너리**. 전달받은 \`times\`는 바꾸지 않습니다.

**2. \`plan(times, options, count)\`**

- 전달받는 값: \`options\`는 \`(부분의 이름, 배수)\`의 리스트이고, \`count\`는 적용할 수 있는 방법의 수입니다.
- 반환하는 값: \`(적용한 방법의 리스트, 마지막 전체 시간)\`
- 규칙: 남은 방법마다 적용한 뒤의 전체 시간을 계산해 가장 짧은 것을 고릅니다. 같으면 \`options\`에서 앞에 있는 것을 고릅니다. 한 번 적용한 방법은 다시 사용하지 않습니다. 남은 방법이 없으면 끝냅니다.

예를 들어 \`times\`가 \`{"읽기": 30, "계산": 60, "출력": 10}\`이고 \`options\`가 \`[("출력", 10), ("계산", 3), ("읽기", 2)]\`, \`count\`가 2이면 결과는 \`([("계산", 3), ("읽기", 2)], 45.0)\`입니다. 출력을 10배 빠르게 하는 방법은 배수가 가장 크지만 9초만 줄어듭니다.
`,
    starter: py`
def apply(times, name, factor):
    # TODO: 한 부분의 시간만 줄인 새 딕셔너리를 반환합니다.
    return times

def plan(times, options, count):
    remaining = list(options)
    chosen = []
    # TODO: 가장 많이 줄어드는 방법을 count번 고릅니다.
    return chosen, sum(times.values())

times = {"읽기": 30, "계산": 60, "출력": 10}
options = [("출력", 10), ("계산", 3), ("읽기", 2)]
for count in range(4):
    print(count, plan(times, options, count))
`,
    tests: py`
T = {"읽기": 30, "계산": 60, "출력": 10}

@test("apply: 한 부분의 시간만 줄어든다")
def _():
    got = apply(T, "계산", 3)
    assert got == {"읽기": 30, "계산": 20, "출력": 10}, f"결과: {got}"

@test("apply: 전달받은 딕셔너리를 바꾸지 않는다")
def _():
    times = {"a": 10, "b": 5}
    apply(times, "a", 2)
    assert times == {"a": 10, "b": 5}, f"원래 딕셔너리: {times}"

@test("plan: 전체 시간이 가장 많이 줄어드는 순서로 고른다")
def _():
    got = plan(T, [("출력", 10), ("계산", 3), ("읽기", 2)], 2)
    assert got[0] == [("계산", 3), ("읽기", 2)] and approx(got[1], 45), f"결과: {got}"

@test("plan: 같은 부분에 방법이 여러 개일 때 줄어든 시간으로 다시 판단한다")
def _():
    # 계산을 10배 빠르게 한 뒤에는 읽기를 고르는 쪽이 유리하다
    got = plan(T, [("계산", 10), ("계산", 4), ("읽기", 1.5)], 2)
    assert got[0] == [("계산", 10), ("읽기", 1.5)] and approx(got[1], 36), f"결과: {got}"

@test("plan: 방법이 부족하거나 0개인 경우")
def _():
    assert plan(T, [], 3) == ([], 100)
    got = plan(T, [("읽기", 3)], 5)
    assert got[0] == [("읽기", 3)] and approx(got[1], 80), f"결과: {got}"
    assert plan(T, [("읽기", 3)], 0)[0] == []
`,
    hints: [
      "`apply`는 딕셔너리를 복사한 뒤 한 값만 바꿉니다. `{**times, name: 새 값}`으로 작성하면 원래 딕셔너리는 바뀌지 않습니다.",
      "방법을 하나 적용할 때마다 `times`를 새 딕셔너리로 바꾸어야 다음 선택이 줄어든 시간으로 계산됩니다. `min`은 같은 값이 여러 개이면 앞에 있는 것을 고릅니다.",
      "`while remaining and len(chosen) < count:` 안에서 `best = min(remaining, key=lambda o: sum(apply(times, *o).values()))`로 고르고, `times = apply(times, *best)`를 실행한 뒤 `remaining`에서 제거하고 `chosen`에 추가합니다.",
    ],
    solution: py`
def apply(times, name, factor):
    return {**times, name: times[name] / factor}

def plan(times, options, count):
    remaining = list(options)
    chosen = []
    while remaining and len(chosen) < count:
        best = min(remaining,
                   key=lambda o: sum(apply(times, *o).values()))
        times = apply(times, *best)
        remaining.remove(best)
        chosen.append(best)
    return chosen, sum(times.values())

times = {"읽기": 30, "계산": 60, "출력": 10}
options = [("출력", 10), ("계산", 3), ("읽기", 2)]
for count in range(4):
    print(count, plan(times, options, count))
`,
  },
]);
