import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex0",
    title: "준비 실습: 실행 구간에서 세 가지 시간 구하기",
    prompt: md`
작업이 실행된 구간의 기록으로 작업마다 반환 시간, 대기 시간, 응답 시간을 계산하는 함수 두 개를 완성합니다.

**전달받는 값**(두 함수가 같습니다)

- \`jobs\`: 작업의 정보를 저장한 딕셔너리입니다. 형식은 \`{이름: (도착 시간, 실행 시간)}\`입니다.
- \`slices\`: 실행 구간의 리스트입니다. 형식은 \`[(이름, 시작, 끝), ...]\`이고 시각 순서로 저장되어 있습니다. 작업마다 구간이 하나 이상 있습니다.

**반환하는 값**

1. \`metrics(jobs, slices)\`: \`{이름: (반환 시간, 대기 시간, 응답 시간)}\` 형식의 딕셔너리를 반환합니다.
2. \`average_waiting(jobs, slices)\`: 모든 작업의 대기 시간을 더해 작업 수로 나눈 평균을 반환합니다.

**계산 규칙**

1. 반환 시간은 마지막 구간의 끝에서 도착 시간을 뺀 값입니다.
2. 대기 시간은 반환 시간에서 실행 시간을 뺀 값입니다.
3. 응답 시간은 첫 구간의 시작에서 도착 시간을 뺀 값입니다.

**예**: P1은 0초에 도착했고 실행 시간은 5초입니다. 실행 구간이 0~1초와 3~7초이면 반환 시간은 7초, 대기 시간은 2초, 응답 시간은 0초이므로 P1의 값은 \`(7, 2, 0)\`입니다.
`,
    starter: py`
def metrics(jobs, slices):
    result = {}
    for name, (arrival, burst) in jobs.items():
        mine = [(start, end) for who, start, end in slices if who == name]
        # TODO: mine(이 작업의 구간)의 첫 구간과 마지막 구간으로 세 가지
        # 시간을 계산해 아래의 0 대신 저장합니다.
        result[name] = (0, 0, 0)
    return result

def average_waiting(jobs, slices):
    # TODO: metrics의 결과에서 대기 시간만 모아 평균을 계산합니다.
    return 0.0

jobs = {"P1": (0, 5), "P2": (1, 2)}
slices = [("P1", 0, 1), ("P2", 1, 3), ("P1", 3, 7)]
print(metrics(jobs, slices))
print(average_waiting(jobs, slices))
`,
    tests: py`
@test("metrics: 실행 구간이 둘로 나뉜 작업도 계산한다")
def _():
    jobs = {"P1": (0, 5), "P2": (1, 2)}
    slices = [("P1", 0, 1), ("P2", 1, 3), ("P1", 3, 7)]
    assert metrics(jobs, slices) == {"P1": (7, 2, 0), "P2": (2, 0, 0)}, f"결과: {metrics(jobs, slices)}"

@test("metrics: 응답 시간은 첫 구간의 시작까지만 계산한다")
def _():
    assert metrics({"A": (3, 4)}, [("A", 5, 7), ("A", 10, 12)]) == {"A": (9, 5, 2)}

@test("average_waiting: 본문의 FCFS 예는 평균 17초다")
def _():
    jobs = {"P1": (0, 24), "P2": (0, 3), "P3": (0, 3)}
    assert approx(average_waiting(jobs, [("P1", 0, 24), ("P2", 24, 27), ("P3", 27, 30)]), 17)
`,
    hints: [
      "`mine`에는 이 작업의 실행 구간이 시각 순서로 들어 있습니다. 먼저 마지막 구간의 끝에서 도착 시간을 빼 반환 시간을 구합니다. 그다음 반환 시간에서 실행 시간을 빼면 대기 시간이고, 첫 구간의 시작에서 도착 시간을 빼면 응답 시간입니다.",
      "구간이 여러 개일 수 있으므로 첫 구간과 마지막 구간을 구분해야 합니다. 마지막 구간의 끝은 `mine[-1][1]`, 첫 구간의 시작은 `mine[0][0]`입니다. `average_waiting`에서는 `metrics` 결과의 둘째 값인 대기 시간만 모읍니다. 코드는 `waits = [m[1] for m in metrics(jobs, slices).values()]`입니다. 그다음 `sum(waits) / len(waits)`를 반환합니다.",
    ],
    solution: py`
def metrics(jobs, slices):
    result = {}
    for name, (arrival, burst) in jobs.items():
        mine = [(start, end) for who, start, end in slices if who == name]
        turnaround = mine[-1][1] - arrival
        result[name] = (turnaround, turnaround - burst, mine[0][0] - arrival)
    return result

def average_waiting(jobs, slices):
    waits = [waiting for _, waiting, _ in metrics(jobs, slices).values()]
    return sum(waits) / len(waits)

jobs = {"P1": (0, 5), "P2": (1, 2)}
slices = [("P1", 0, 1), ("P2", 1, 3), ("P1", 3, 7)]
print(metrics(jobs, slices))
print(average_waiting(jobs, slices))
`,
  },
  {
    key: "ex1",
    title: "SRTF 스케줄러 만들기",
    prompt: md`
남은 시간이 가장 짧은 작업을 먼저 실행하는 SRTF 스케줄러를 1초 단위로 모의 실행하는 함수 \`srtf(jobs)\`를 완성합니다.

**전달받는 값**: \`jobs\`는 \`{이름: (도착 시간, 실행 시간)}\` 형식의 딕셔너리입니다. 시간은 모두 정수이고 단위는 초입니다.

**반환하는 값**: 실행 구간을 시각 순서로 저장한 리스트 \`[(이름, 시작, 끝), ...]\`입니다.

**규칙**: 시각 0부터 시작해 모든 작업이 끝날 때까지 다음을 반복합니다.

1. 이미 도착했고 아직 끝나지 않은 작업을 후보로 모읍니다. 후보가 없으면 시각만 1초 늘립니다.
2. 후보 가운데 **남은 시간이 가장 짧은** 작업을 선택합니다.
3. 남은 시간이 같으면 직전에 실행하던 작업을 계속 실행합니다. 그런 작업이 없으면 먼저 도착한 작업을, 도착 시간도 같으면 \`jobs\`에 먼저 적힌 작업을 선택합니다.
4. 선택한 작업을 1초 실행하고 구간을 기록합니다. 바로 앞 구간과 같은 작업이 이어지면 새 구간을 추가하지 않고 앞 구간의 끝만 늘립니다.

**시작 코드의 변수**: \`left\`는 작업마다 남은 시간, \`slices\`는 지금까지 기록한 구간, \`current\`는 직전에 실행한 작업의 이름, \`t\`는 현재 시각입니다. \`while any(left.values()):\`는 남은 시간이 0이 아닌 작업이 하나라도 있는 동안 반복하라는 뜻입니다. 코드를 완성한 뒤에는 반복을 끝내는 \`break\`를 지웁니다.

**예**: \`srtf({"A": (0, 5), "B": (2, 1)})\`의 결과는 \`[("A", 0, 2), ("B", 2, 3), ("A", 3, 6)]\`입니다. 시각 2에 A는 3초, B는 1초가 남아 있으므로 B로 바꾸어 실행합니다.
`,
    starter: py`
def srtf(jobs):
    left = {name: burst for name, (_, burst) in jobs.items()}
    slices = []
    current = None
    t = 0
    while any(left.values()):
        # TODO: 이미 도착했고 끝나지 않은 작업을 모읍니다.
        # 없으면 t만 1 늘리고 continue 합니다.

        # TODO: 남은 시간, 직전에 실행하던 작업인지, 도착 시간을 차례로
        # 비교해 하나를 선택합니다.

        # TODO: 1초 실행하고 구간을 기록합니다. 앞 구간과 같은 작업이
        # 이어지면 끝만 늘립니다.
        break
    return slices

print(srtf({"P1": (0, 8), "P2": (1, 4), "P3": (2, 9), "P4": (3, 5)}))
`,
    tests: py`
@test("srtf: 남은 시간이 더 짧은 작업이 도착하면 바꾼다")
def _():
    got = srtf({"P1": (0, 8), "P2": (1, 4), "P3": (2, 9), "P4": (3, 5)})
    assert got == [("P1", 0, 1), ("P2", 1, 5), ("P4", 5, 10), ("P1", 10, 17), ("P3", 17, 26)], f"결과: {got}"

@test("srtf: 남은 시간이 같으면 실행하던 작업을 계속한다")
def _():
    got = srtf({"A": (0, 5), "B": (2, 3)})
    assert got == [("A", 0, 5), ("B", 5, 8)], f"시각 2에 둘 다 3초 남았으므로 A를 계속 실행합니다. 결과: {got}"

@test("srtf: 실행할 작업이 없는 시간에는 구간을 기록하지 않는다")
def _():
    got = srtf({"A": (2, 1), "B": (6, 2)})
    assert got == [("A", 2, 3), ("B", 6, 8)], f"결과: {got}"

@test("srtf: 동시에 도착하면 SJF와 같다")
def _():
    got = srtf({"P1": (0, 24), "P2": (0, 3), "P3": (0, 3)})
    assert got == [("P2", 0, 3), ("P3", 3, 6), ("P1", 6, 30)], f"결과: {got}"
`,
    hints: [
      "반복 한 번이 1초입니다. 먼저 시각 `t`까지 도착했고 남은 시간이 0보다 큰 작업의 이름을 `ready`에 모읍니다. `ready`가 비어 있으면 `t`만 1 늘리고 `continue`로 다음 반복을 시작합니다. 비어 있지 않으면 하나를 선택해 1초 실행하고 구간을 기록합니다. 이름을 모으는 코드는 `ready = [n for n in jobs if jobs[n][0] <= t and left[n] > 0]`입니다.",
      "남은 시간만 비교하면 남은 시간이 같을 때 실행하던 작업이 바뀔 수 있습니다. `min(ready, key=lambda n: (left[n], n != current, jobs[n][0]))`을 사용하면 세 기준을 차례로 비교합니다. `lambda n:`은 `n`을 전달받아 뒤의 값을 반환하는 함수이고, `min`은 그 값이 가장 작은 원소를 반환합니다. `n != current`는 실행하던 작업이면 `False`입니다. `False`는 `True`보다 작으므로 실행하던 작업이 먼저 선택됩니다.",
      "마지막 구간 `slices[-1]`의 이름이 `name`이고 끝이 `t`이면 같은 작업이 이어진 것입니다. 조건은 `if slices and slices[-1][0] == name and slices[-1][2] == t:`입니다. 이때는 `slices[-1] = (name, slices[-1][1], t + 1)`로 끝만 늘립니다. 아니면 `slices.append((name, t, t + 1))`로 새 구간을 추가합니다. 마지막으로 `left[name]`을 1 줄이고, `current`에 `name`을 저장하고, `t`를 1 늘립니다.",
    ],
    solution: py`
def srtf(jobs):
    left = {name: burst for name, (_, burst) in jobs.items()}
    slices = []
    current = None
    t = 0
    while any(left.values()):
        ready = [n for n in jobs if jobs[n][0] <= t and left[n] > 0]
        if not ready:
            t += 1
            continue
        name = min(ready, key=lambda n: (left[n], n != current, jobs[n][0]))
        left[name] -= 1
        if slices and slices[-1][0] == name and slices[-1][2] == t:
            slices[-1] = (name, slices[-1][1], t + 1)
        else:
            slices.append((name, t, t + 1))
        current = name
        t += 1
    return slices

print(srtf({"P1": (0, 8), "P2": (1, 4), "P3": (2, 9), "P4": (3, 5)}))
`,
  },
]);
