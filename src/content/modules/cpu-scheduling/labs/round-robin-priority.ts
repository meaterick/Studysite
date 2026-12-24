import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "도착 시각이 다른 라운드 로빈",
    prompt: md`
본문의 라운드 로빈을 도착 시각이 다른 작업에도 쓸 수 있게 고칩니다. \`round_robin(jobs, q)\`에서 \`jobs\`는 \`{이름: (도착, 실행 시간)}\`이고, 결과는 \`[(이름, 시작, 끝), ...]\`입니다.

- 준비 큐의 맨 앞 작업을 많아야 \`q\`초 실행합니다.
- 할당 시간을 다 쓴 작업은 **그 시각까지 도착한 작업들 뒤에** 줄을 섭니다.
- 준비 큐가 비어 있으면 다음 작업이 도착하는 시각으로 건너뜁니다.
- 같은 작업이 이어서 실행되면 구간을 합치지 않고 할당 시간마다 따로 기록합니다.
`,
    starter: py`
from collections import deque

def round_robin(jobs, q):
    incoming = deque(sorted(jobs, key=lambda n: jobs[n][0]))   # 도착 순서
    left = {name: burst for name, (_, burst) in jobs.items()}
    queue, slices, t = deque(), [], 0
    while incoming or queue:
        # TODO: t초까지 도착한 작업을 incoming에서 queue로 옮깁니다.

        # TODO: queue가 비어 있으면 다음 도착 시각으로 건너뛰고 continue 합니다.

        # TODO: 맨 앞 작업을 min(q, 남은 시간)만큼 실행하고 기록합니다.

        # TODO: 실행하는 동안 도착한 작업을 먼저 넣고, 남은 작업을 맨 뒤에 넣습니다.
        break
    return slices

print(round_robin({"P1": (0, 5), "P2": (1, 2), "P3": (2, 3)}, 2))
`,
    tests: py`
@test("round_robin: 동시에 도착한 작업")
def _():
    got = round_robin({"P1": (0, 6), "P2": (0, 3)}, 4)
    assert got == [("P1", 0, 4), ("P2", 4, 7), ("P1", 7, 9)], f"결과: {got}"

@test("round_robin: 실행하는 동안 도착한 작업이 먼저 줄을 선다")
def _():
    got = round_robin({"P1": (0, 5), "P2": (1, 2), "P3": (2, 3)}, 2)
    assert got == [("P1", 0, 2), ("P2", 2, 4), ("P3", 4, 6), ("P1", 6, 8), ("P3", 8, 9), ("P1", 9, 10)], (
        f"2초에 도착한 P3이 할당 시간을 다 쓴 P1보다 앞에 서야 합니다. 결과: {got}")

@test("round_robin: 할 일이 없으면 다음 도착 시각으로 건너뛴다")
def _():
    got = round_robin({"A": (3, 2), "B": (10, 1)}, 4)
    assert got == [("A", 3, 5), ("B", 10, 11)], f"결과: {got}"

@test("round_robin: 혼자 남은 작업은 할당 시간마다 기록한다")
def _():
    assert round_robin({"A": (0, 5)}, 2) == [("A", 0, 2), ("A", 2, 4), ("A", 4, 5)]
`,
    hints: [
      "도착한 작업을 옮기는 반복은 `while incoming and jobs[incoming[0]][0] <= t: queue.append(incoming.popleft())`입니다.",
      "이 반복은 두 곳에서 필요합니다. 반복문의 처음과, 작업을 실행해 `t`가 늘어난 다음입니다.",
      "`t`를 늘린 뒤 도착한 작업을 먼저 옮기고, 그다음 `if left[name] > 0: queue.append(name)`을 실행하면 순서가 맞습니다.",
    ],
    solution: py`
from collections import deque

def round_robin(jobs, q):
    incoming = deque(sorted(jobs, key=lambda n: jobs[n][0]))
    left = {name: burst for name, (_, burst) in jobs.items()}
    queue, slices, t = deque(), [], 0

    def admit():
        while incoming and jobs[incoming[0]][0] <= t:
            queue.append(incoming.popleft())

    while incoming or queue:
        admit()
        if not queue:
            t = jobs[incoming[0]][0]
            continue
        name = queue.popleft()
        run = min(q, left[name])
        slices.append((name, t, t + run))
        t += run
        left[name] -= run
        admit()
        if left[name] > 0:
            queue.append(name)
    return slices

print(round_robin({"P1": (0, 5), "P2": (1, 2), "P3": (2, 3)}, 2))
`,
  },
  {
    key: "ex2",
    title: "에이징으로 기아 막기",
    prompt: md`
비선점 우선순위 스케줄링에 에이징을 넣습니다. \`jobs\`는 \`[(이름, 우선순위, 도착, 실행 시간), ...]\`이고 **숫자가 작을수록 급합니다**.

1. \`effective(priority, arrival, now, aging)\`: 유효 우선순위 \`priority - aging * (now - arrival)\`을 돌려줍니다.
2. \`schedule(jobs, aging)\`: 실행되는 순서대로 이름 리스트를 돌려줍니다. CPU가 빌 때마다 도착한 작업 가운데 유효 우선순위가 가장 작은 작업을 골라 끝까지 실행합니다. 같으면 먼저 도착한 작업을 고릅니다. 도착한 작업이 없으면 가장 먼저 도착할 시각으로 건너뜁니다.
`,
    starter: py`
def effective(priority, arrival, now, aging):
    # TODO: 기다린 시간만큼 우선순위를 올립니다(숫자를 줄입니다).
    return priority

def schedule(jobs, aging):
    waiting = list(jobs)
    order, t = [], 0
    while waiting:
        # TODO: 도착한 작업을 모으고, 없으면 시각을 건너뜁니다.

        # TODO: 유효 우선순위 → 도착 시각 순으로 하나를 골라 실행합니다.
        break
    return order

jobs = [("L", 10, 0, 1)] + [(f"S{t}", 5, t, 1) for t in range(8)]
print(schedule(jobs, 0))
print(schedule(jobs, 1))
`,
    tests: py`
@test("effective: 기다린 만큼 숫자가 작아진다")
def _():
    assert effective(10, 0, 5, 1) == 5
    assert effective(10, 2, 6, 0.5) == 8
    assert effective(3, 4, 4, 2) == 3

@test("schedule: 에이징이 없으면 L이 마지막이다")
def _():
    jobs = [("L", 10, 0, 1)] + [(f"S{t}", 5, t, 1) for t in range(8)]
    assert schedule(jobs, 0) == [f"S{t}" for t in range(8)] + ["L"], f"결과: {schedule(jobs, 0)}"

@test("schedule: 에이징이 있으면 5초 뒤에 L이 뽑힌다")
def _():
    jobs = [("L", 10, 0, 1)] + [(f"S{t}", 5, t, 1) for t in range(8)]
    assert schedule(jobs, 1)[:6] == ["S0", "S1", "S2", "S3", "S4", "L"], f"결과: {schedule(jobs, 1)}"

@test("schedule: 실행 시간과 늦은 도착을 처리한다")
def _():
    jobs = [("A", 2, 0, 5), ("B", 1, 1, 2), ("C", 3, 20, 1)]
    assert schedule(jobs, 0) == ["A", "B", "C"], "비선점이므로 실행 중인 A를 멈추지 않습니다"
`,
    hints: [
      "도착한 작업은 `[j for j in waiting if j[2] <= t]`로 모읍니다. 비어 있으면 `t = min(j[2] for j in waiting)`으로 건너뜁니다.",
      "`min(ready, key=lambda j: (effective(j[1], j[2], t, aging), j[2]))`로 두 기준을 차례로 비교합니다.",
      "고른 작업을 `waiting.remove(job)`으로 빼고 `t += job[3]`으로 시각을 늘립니다.",
    ],
    solution: py`
def effective(priority, arrival, now, aging):
    return priority - aging * (now - arrival)

def schedule(jobs, aging):
    waiting = list(jobs)
    order, t = [], 0
    while waiting:
        ready = [j for j in waiting if j[2] <= t]
        if not ready:
            t = min(j[2] for j in waiting)
            continue
        job = min(ready, key=lambda j: (effective(j[1], j[2], t, aging), j[2]))
        waiting.remove(job)
        order.append(job[0])
        t += job[3]
    return order

jobs = [("L", 10, 0, 1)] + [(f"S{t}", 5, t, 1) for t in range(8)]
print(schedule(jobs, 0))
print(schedule(jobs, 1))
`,
  },
]);
