import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "시간 조건을 지키지 못하는 경로 찾기",
    prompt: md`
회로의 경로마다 설정 시간과 유지 시간 조건을 검사하는 함수 \`check_timing(paths, period)\`를 완성합니다.

- 전달받는 값
  - \`paths\`: 경로 이름과 \`(최단 지연, 최장 지연)\`을 담은 딕셔너리. 단위는 ns입니다.
  - \`period\`: 클록 주기(ns)
- 반환하는 값: 조건을 위반한 경로를 \`(이름, 조건)\` 튜플로 담은 리스트
  - 설정 시간 위반은 \`"setup"\`, 유지 시간 위반은 \`"hold"\`로 적습니다.
  - \`paths\`의 순서대로 담고, 한 경로가 두 조건을 모두 위반하면 \`"setup"\`을 먼저 담습니다.

| 조건 | 식 |
| --- | --- |
| 설정 시간 | $T \ge t_{cq} + t_{max} + t_{su}$ |
| 유지 시간 | $t_{cq} + t_{min} \ge t_h$ |

플립플롭의 시간은 시작 코드의 상수를 사용합니다. 정확히 같은 값이면 조건을 만족한 것입니다. 소수 계산의 작은 오차를 없애기 위해 비교하기 전에 \`round(값, 6)\`으로 반올림합니다.
`,
    starter: py`
T_CQ, T_SU, T_H = 0.5, 0.6, 0.8

def check_timing(paths, period):
    problems = []
    for name, (shortest, longest) in paths.items():
        # TODO: 설정 시간 조건을 검사합니다.
        # TODO: 유지 시간 조건을 검사합니다.
        pass
    return problems

paths = {"덧셈": (1.0, 5.2), "이동": (0.1, 0.9),
         "비교": (0.3, 3.0)}
print(check_timing(paths, 6.0))
print(check_timing(paths, 10.0))
`,
    tests: py`
PATHS = {"덧셈": (1.0, 5.2), "이동": (0.1, 0.9), "비교": (0.3, 3.0)}

@test("check_timing: 두 조건의 위반을 구분한다")
def _():
    got = check_timing(PATHS, 6.0)
    assert got == [("덧셈", "setup"), ("이동", "hold")], f"결과: {got}"

@test("check_timing: 주기를 늘려도 유지 시간 위반은 남는다")
def _():
    got = check_timing(PATHS, 10.0)
    assert got == [("이동", "hold")], f"결과: {got}"

@test("check_timing: 조건과 정확히 같으면 만족한다")
def _():
    assert check_timing({"경로": (0.3, 4.9)}, 6.0) == [], f"결과: {check_timing({'경로': (0.3, 4.9)}, 6.0)}"

@test("check_timing: 한 경로가 두 조건을 모두 위반할 수 있다")
def _():
    got = check_timing({"경로": (0.0, 9.0)}, 5.0)
    assert got == [("경로", "setup"), ("경로", "hold")], f"결과: {got}"
`,
    hints: [
      "경로마다 `if`문 두 개를 따로 사용합니다. 한쪽을 위반해도 다른 쪽을 검사해야 하므로 `elif`를 사용하지 않습니다.",
      "설정 시간에는 최장 지연, 유지 시간에는 최단 지연을 사용합니다. 유지 시간 조건에는 `period`가 필요 없습니다.",
      "`if round(T_CQ + longest + T_SU, 6) > period: problems.append((name, \"setup\"))`과 `if round(T_CQ + shortest, 6) < T_H: problems.append((name, \"hold\"))`를 작성합니다.",
    ],
    solution: py`
T_CQ, T_SU, T_H = 0.5, 0.6, 0.8

def check_timing(paths, period):
    problems = []
    for name, (shortest, longest) in paths.items():
        if round(T_CQ + longest + T_SU, 6) > period:
            problems.append((name, "setup"))
        if round(T_CQ + shortest, 6) < T_H:
            problems.append((name, "hold"))
    return problems

paths = {"덧셈": (1.0, 5.2), "이동": (0.1, 0.9),
         "비교": (0.3, 3.0)}
print(check_timing(paths, 6.0))
print(check_timing(paths, 10.0))
`,
  },
  {
    key: "ex2",
    title: "회로를 나누어 주파수 높이기",
    prompt: md`
최장 경로의 중간에 레지스터를 넣으면 한 주기에 지나야 할 거리가 짧아져 클록 주파수를 높일 수 있습니다. 경로를 이루는 게이트의 지연이 차례로 주어질 때 나누는 위치에 따른 최대 주파수를 계산합니다.

**1. \`max_frequency(stages)\`**: 단계마다의 조합 논리회로 지연(ns)을 담은 리스트를 전달받아 최대 주파수를 MHz로 반환합니다. 가장 느린 단계가 주기를 정합니다. 소수점 아래 첫째 자리까지 반올림합니다.

**2. \`best_split(delays)\`**: 게이트의 지연을 차례로 담은 리스트 \`delays\`를 두 단계로 나누는 가장 좋은 위치를 찾습니다.

- 반환하는 값: \`(앞 단계의 게이트 수, 최대 주파수)\`
- 앞뒤 단계에 게이트가 하나 이상 있어야 합니다. 주파수가 같으면 앞 단계의 게이트 수가 적은 쪽을 고릅니다.

| 호출 | 결과 |
| --- | --- |
| \`max_frequency([5.9])\` | \`142.9\` |
| \`best_split([1.0, 2.0, 1.5, 1.4])\` | \`(2, 243.9)\` |

두 번째 예에서 앞의 두 게이트는 3.0 ns, 뒤의 두 게이트는 2.9 ns입니다.
`,
    starter: py`
T_CQ, T_SU = 0.5, 0.6

def max_frequency(stages):
    # TODO: 가장 느린 단계로 최소 주기를 구합니다.
    return 0.0

def best_split(delays):
    best = (1, 0.0)
    for k in range(1, len(delays)):
        # TODO: 앞의 k개와 나머지로 나눈 회로의 주파수를 비교합니다.
        pass
    return best

print(max_frequency([5.9]))
print(best_split([1.0, 2.0, 1.5, 1.4]))
`,
    tests: py`
@test("max_frequency: 단계가 하나인 회로")
def _():
    assert max_frequency([5.9]) == 142.9, f"결과: {max_frequency([5.9])}"

@test("max_frequency: 가장 느린 단계가 주파수를 정한다")
def _():
    assert max_frequency([3.0, 2.9]) == 243.9, f"결과: {max_frequency([3.0, 2.9])}"
    assert max_frequency([3.0, 0.1]) == 243.9, "빠른 단계를 더 빠르게 해도 주파수는 같습니다"

@test("best_split: 두 단계의 지연이 비슷한 위치를 찾는다")
def _():
    got = best_split([1.0, 2.0, 1.5, 1.4])
    assert got == (2, 243.9), f"결과: {got}"
    got = best_split([4.0, 0.5, 0.5, 0.5])
    assert got == (1, 196.1), f"결과: {got}"

@test("best_split: 주파수가 같으면 앞쪽 위치를 고른다")
def _():
    got = best_split([1.0, 3.0, 1.0])
    assert got == (1, 196.1), f"결과: {got}"
`,
    hints: [
      "주파수 함수를 먼저 완성하면 나누는 위치마다 같은 함수를 호출해 비교할 수 있습니다.",
      "주기는 가장 느린 단계의 지연에 클록-출력 지연과 설정 시간을 더한 값입니다. 주파수가 같을 때 앞쪽 위치를 유지하려면 `>`로 비교합니다.",
      "`return round(1000 / (T_CQ + max(stages) + T_SU), 1)`을 작성합니다. 반복 안에는 `f = max_frequency([sum(delays[:k]), sum(delays[k:])])`와 `if f > best[1]: best = (k, f)`를 작성합니다.",
    ],
    solution: py`
T_CQ, T_SU = 0.5, 0.6

def max_frequency(stages):
    return round(1000 / (T_CQ + max(stages) + T_SU), 1)

def best_split(delays):
    best = (1, 0.0)
    for k in range(1, len(delays)):
        f = max_frequency([sum(delays[:k]), sum(delays[k:])])
        if f > best[1]:
            best = (k, f)
    return best

print(max_frequency([5.9]))
print(best_split([1.0, 2.0, 1.5, 1.4]))
`,
  },
]);
