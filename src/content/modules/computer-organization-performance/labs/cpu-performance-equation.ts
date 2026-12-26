import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "명령어 구성으로 CPU 시간 구하기",
    prompt: md`
프로그램이 실행한 명령어의 종류별 개수와 프로세서의 정보로 CPU 시간을 계산하고, 두 컴퓨터를 비교합니다.

**1. \`average_cpi(counts, clocks)\`**

- 전달받는 값: \`counts\`는 종류별 명령어 수의 딕셔너리이고, \`clocks\`는 종류별 클록 수의 딕셔너리입니다. 두 딕셔너리의 키는 같습니다.
- 반환하는 값: 평균 CPI. 전체 클록 수를 전체 명령어 수로 나눈 값입니다.

**2. \`cpu_time(counts, clocks, ghz)\`**

- 반환하는 값: CPU 시간(초). \`ghz\`는 GHz 단위의 클록 주파수이며 1 GHz는 $10^9$ Hz입니다.

**3. \`compare(time_a, time_b)\`**

- 반환하는 값: \`(빠른 컴퓨터, 몇 배 빠른지)\`. 빠른 컴퓨터는 \`"A"\`나 \`"B"\`이고, 배수는 소수점 아래 둘째 자리까지 반올림합니다. 두 시간이 같으면 \`("같음", 1.0)\`입니다.

| 호출 | 결과 |
| --- | --- |
| \`average_cpi({"산술": 4, "분기": 1}, {"산술": 1, "분기": 3})\` | 1.4 |
| \`compare(6, 9)\` | \`("A", 1.5)\` |
`,
    starter: py`
def average_cpi(counts, clocks):
    # TODO: 전체 클록 수를 전체 명령어 수로 나눕니다.
    return 1.0

def cpu_time(counts, clocks, ghz):
    # TODO: 명령어 수 x CPI / 클록 주파수를 계산합니다.
    return 0.0

def compare(time_a, time_b):
    # TODO: 시간이 짧은 쪽과 배수를 반환합니다.
    return "같음", 1.0

clocks = {"산술": 1, "메모리": 2, "분기": 3}
code1 = {"산술": 2e8, "메모리": 1e8, "분기": 2e8}
code2 = {"산술": 4e8, "메모리": 1e8, "분기": 1e8}
t1 = cpu_time(code1, clocks, 4)
t2 = cpu_time(code2, clocks, 4)
print(average_cpi(code1, clocks), average_cpi(code2, clocks))
print(t1, t2, compare(t1, t2))
`,
    tests: py`
@test("average_cpi: 개수에 따라 평균을 구한다")
def _():
    got = average_cpi({"산술": 4, "분기": 1}, {"산술": 1, "분기": 3})
    assert approx(got, 1.4), f"결과: {got}"
    assert approx(average_cpi({"a": 50, "b": 30, "c": 20}, {"a": 1, "b": 3, "c": 2}), 1.8)

@test("average_cpi: 실행하지 않은 종류는 영향을 주지 않는다")
def _():
    assert approx(average_cpi({"a": 5, "b": 0}, {"a": 2, "b": 100}), 2.0)

@test("cpu_time: 초 단위로 계산한다")
def _():
    got = cpu_time({"산술": 6e9}, {"산술": 1.5}, 3)
    assert approx(got, 3.0), f"결과: {got}"
    two = cpu_time({"산술": 2e8, "메모리": 1e8, "분기": 2e8}, {"산술": 1, "메모리": 2, "분기": 3}, 4)
    assert approx(two, 0.25), f"결과: {two}"

@test("compare: 시간이 짧은 쪽이 빠르다")
def _():
    assert compare(6, 9) == ("A", 1.5), f"결과: {compare(6, 9)}"
    assert compare(5, 4) == ("B", 1.25), f"결과: {compare(5, 4)}"
    assert compare(0.25, 0.225) == ("B", 1.11)

@test("compare: 시간이 같은 경우")
def _():
    assert compare(2, 2) == ("같음", 1.0), f"결과: {compare(2, 2)}"
`,
    hints: [
      "전체 클록 수를 먼저 구합니다. 종류마다 명령어 수와 클록 수를 곱해 더한 값입니다.",
      "`cpu_time`에서는 GHz를 Hz로 바꾸어야 합니다. `ghz * 1e9`를 사용합니다. `compare`의 배수는 언제나 1 이상이어야 하므로 긴 시간을 짧은 시간으로 나눕니다.",
      "평균 CPI는 `total = sum(counts[k] * clocks[k] for k in counts)`를 구한 뒤 `return total / sum(counts.values())`로 계산합니다. CPU 시간은 `instructions = sum(counts.values())`를 구한 뒤 `return instructions * average_cpi(counts, clocks) / (ghz * 1e9)`로 계산합니다. 배수는 `round(max(time_a, time_b) / min(time_a, time_b), 2)`입니다.",
    ],
    solution: py`
def average_cpi(counts, clocks):
    total = sum(counts[k] * clocks[k] for k in counts)
    return total / sum(counts.values())

def cpu_time(counts, clocks, ghz):
    instructions = sum(counts.values())
    return instructions * average_cpi(counts, clocks) / (ghz * 1e9)

def compare(time_a, time_b):
    if time_a == time_b:
        return "같음", 1.0
    ratio = round(max(time_a, time_b) / min(time_a, time_b), 2)
    return ("A" if time_a < time_b else "B"), ratio

clocks = {"산술": 1, "메모리": 2, "분기": 3}
code1 = {"산술": 2e8, "메모리": 1e8, "분기": 2e8}
code2 = {"산술": 4e8, "메모리": 1e8, "분기": 1e8}
t1 = cpu_time(code1, clocks, 4)
t2 = cpu_time(code2, clocks, 4)
print(average_cpi(code1, clocks), average_cpi(code2, clocks))
print(t1, t2, compare(t1, t2))
`,
  },
  {
    key: "ex2",
    title: "벤치마크 결과를 기하평균으로 요약하기",
    prompt: md`
여러 프로그램의 실행 시간을 기준 컴퓨터와 비교해 점수 하나로 요약합니다.

**1. \`ratios(reference, target)\`**

- 전달받는 값: 프로그램 이름을 키로, 실행 시간(초)을 값으로 저장한 딕셔너리 두 개. \`reference\`는 기준 컴퓨터, \`target\`은 평가할 컴퓨터입니다.
- 반환하는 값: 프로그램마다 기준 시간을 평가할 컴퓨터의 시간으로 나눈 값을 저장한 딕셔너리. 1보다 크면 기준보다 빠릅니다.

**2. \`geometric_mean(values)\`**

- 반환하는 값: 값을 모두 곱한 뒤 $n$제곱근을 구한 값. \`values\`는 양수의 리스트입니다.
- 값이 많으면 곱이 표현할 수 있는 범위를 넘을 수 있습니다. 로그의 평균을 구한 뒤 \`exp\`를 적용해 계산합니다.

**3. \`score(reference, target)\`**

- 반환하는 값: 모든 프로그램에 대한 비의 기하평균

| 호출 | 결과 |
| --- | --- |
| \`ratios({"p1": 2, "p2": 100}, {"p1": 4, "p2": 50})\` | \`{"p1": 0.5, "p2": 2.0}\` |
| \`geometric_mean([0.5, 2.0])\` | 1.0 |
`,
    starter: py`
from math import exp, log

def ratios(reference, target):
    # TODO: 프로그램마다 기준 시간을 평가할 컴퓨터의 시간으로
    # 나눕니다.
    return {}

def geometric_mean(values):
    # TODO: 로그의 평균을 구한 뒤 exp를 적용합니다.
    return 0.0

def score(reference, target):
    # TODO: 비의 기하평균을 반환합니다.
    return 0.0

a = {"압축": 2, "검색": 100, "행렬": 30}
b = {"압축": 4, "검색": 50, "행렬": 10}
print("A 기준 B의 점수:", round(score(a, b), 3))
print("B 기준 A의 점수:", round(score(b, a), 3))
`,
    tests: py`
A = {"압축": 2, "검색": 100, "행렬": 30}
B = {"압축": 4, "검색": 50, "행렬": 10}

@test("ratios: 기준 시간을 평가할 컴퓨터의 시간으로 나눈다")
def _():
    got = ratios({"p1": 2, "p2": 100}, {"p1": 4, "p2": 50})
    assert got == {"p1": 0.5, "p2": 2.0}, f"결과: {got}"

@test("geometric_mean: 곱의 n제곱근")
def _():
    assert approx(geometric_mean([0.5, 2.0]), 1.0), f"결과: {geometric_mean([0.5, 2.0])}"
    assert approx(geometric_mean([1, 2, 4]), 2.0)
    assert approx(geometric_mean([3]), 3.0)

@test("geometric_mean: 값이 많아도 계산한다")
def _():
    got = geometric_mean([1e200] * 5)
    assert abs(got / 1e200 - 1) < 1e-9, f"결과: {got}"

@test("score: 기준을 바꾸면 역수가 된다")
def _():
    x, y = score(A, B), score(B, A)
    assert approx(x, 3 ** (1 / 3)), f"A 기준 B의 점수: {x}"
    assert approx(x * y, 1.0), f"두 점수의 곱: {x * y}"

@test("score: 기준 컴퓨터를 바꾸어도 두 컴퓨터의 비교는 같다")
def _():
    old = {"압축": 7, "검색": 300, "행렬": 45}
    direct = score(A, B)
    through = score(old, B) / score(old, A)
    assert approx(direct, through), f"직접 비교: {direct}, 다른 기준으로 비교: {through}"
`,
    hints: [
      "`ratios`의 결과는 딕셔너리 컴프리헨션으로 만들 수 있습니다. 어느 쪽을 어느 쪽으로 나누는지 확인합니다. 시간이 짧을수록 비가 커져야 합니다.",
      "모두 곱한 값의 $n$제곱근은 로그의 평균에 `exp`를 적용한 값과 같습니다. 값을 직접 곱하면 큰 수에서 무한대(`inf`)가 됩니다.",
      "`return {name: reference[name] / target[name] for name in reference}`와 `return exp(sum(log(v) for v in values) / len(values))`를 작성합니다. `score`는 `geometric_mean(list(ratios(reference, target).values()))`입니다.",
    ],
    solution: py`
from math import exp, log

def ratios(reference, target):
    return {name: reference[name] / target[name] for name in reference}

def geometric_mean(values):
    return exp(sum(log(v) for v in values) / len(values))

def score(reference, target):
    return geometric_mean(list(ratios(reference, target).values()))

a = {"압축": 2, "검색": 100, "행렬": 30}
b = {"압축": 4, "검색": 50, "행렬": 10}
print("A 기준 B의 점수:", round(score(a, b), 3))
print("B 기준 A의 점수:", round(score(b, a), 3))
`,
  },
]);
