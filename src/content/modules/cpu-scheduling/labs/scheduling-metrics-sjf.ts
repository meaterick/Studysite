import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex0",
    title: "준비 실습: 실행 구간에서 세 가지 시간 구하기",
    prompt: md`
실행 구간 목록에서 프로세스별 시간을 계산합니다. \`jobs\`는 \`{이름: (도착, 실행 시간)}\`, \`slices\`는 시각 순서로 적힌 \`[(이름, 시작, 끝), ...]\`입니다.

1. \`metrics(jobs, slices)\`: \`{이름: (반환 시간, 대기 시간, 응답 시간)}\`을 돌려줍니다.
2. \`average_waiting(jobs, slices)\`: 대기 시간의 평균을 돌려줍니다.
`,
    starter: py`
def metrics(jobs, slices):
    result = {}
    for name, (arrival, burst) in jobs.items():
        mine = [(start, end) for who, start, end in slices if who == name]
        # TODO: 첫 구간의 시작과 마지막 구간의 끝으로 세 가지 시간을 구합니다.
        result[name] = (0, 0, 0)
    return result

def average_waiting(jobs, slices):
    # TODO: metrics의 결과에서 대기 시간의 평균을 구합니다.
    return 0.0

jobs = {"P1": (0, 5), "P2": (1, 2)}
slices = [("P1", 0, 1), ("P2", 1, 3), ("P1", 3, 7)]
print(metrics(jobs, slices))
print(average_waiting(jobs, slices))
`,
    tests: py`
@test("metrics: 선점되어 나뉜 구간도 계산한다")
def _():
    jobs = {"P1": (0, 5), "P2": (1, 2)}
    slices = [("P1", 0, 1), ("P2", 1, 3), ("P1", 3, 7)]
    assert metrics(jobs, slices) == {"P1": (7, 2, 0), "P2": (2, 0, 0)}, f"결과: {metrics(jobs, slices)}"

@test("metrics: 응답 시간은 첫 실행까지다")
def _():
    assert metrics({"A": (3, 4)}, [("A", 5, 7), ("A", 10, 12)]) == {"A": (9, 5, 2)}

@test("average_waiting: FCFS 예제는 17")
def _():
    jobs = {"P1": (0, 24), "P2": (0, 3), "P3": (0, 3)}
    assert approx(average_waiting(jobs, [("P1", 0, 24), ("P2", 24, 27), ("P3", 27, 30)]), 17)
`,
    hints: [
      "마지막 구간의 끝은 `mine[-1][1]`, 첫 구간의 시작은 `mine[0][0]`입니다.",
      "반환 시간을 먼저 구한 뒤 거기서 `burst`를 빼면 대기 시간입니다.",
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
선점형 SJF인 SRTF를 1초 단위로 시뮬레이션하는 \`srtf(jobs)\`를 완성합니다. \`jobs\`는 \`{이름: (도착, 실행 시간)}\`이며 모두 정수입니다.

- 매초 이미 도착했고 아직 끝나지 않은 작업 가운데 **남은 시간이 가장 짧은** 작업을 1초 실행합니다.
- 남은 시간이 같으면 방금 실행하던 작업을 계속 실행합니다. 그런 작업이 없으면 먼저 도착한 작업을 고릅니다.
- 실행할 작업이 없으면 시각만 1초 늘립니다.
- 결과는 \`[(이름, 시작, 끝), ...]\`입니다. 같은 작업이 이어지면 한 구간으로 합칩니다.
`,
    starter: py`
def srtf(jobs):
    left = {name: burst for name, (_, burst) in jobs.items()}
    slices = []
    current = None
    t = 0
    while any(left.values()):
        # TODO: 실행할 수 있는 작업을 모읍니다. 없으면 t만 늘리고 continue 합니다.

        # TODO: 남은 시간 → 실행 중인 작업 → 먼저 도착한 작업 순으로 하나를 고릅니다.

        # TODO: 1초 실행하고 구간을 기록합니다(앞 구간과 이어지면 끝만 늘립니다).
        break
    return slices

print(srtf({"P1": (0, 8), "P2": (1, 4), "P3": (2, 9), "P4": (3, 5)}))
`,
    tests: py`
@test("srtf: 더 짧은 작업이 오면 바꾼다")
def _():
    got = srtf({"P1": (0, 8), "P2": (1, 4), "P3": (2, 9), "P4": (3, 5)})
    assert got == [("P1", 0, 1), ("P2", 1, 5), ("P4", 5, 10), ("P1", 10, 17), ("P3", 17, 26)], f"결과: {got}"

@test("srtf: 남은 시간이 같으면 실행하던 작업을 계속한다")
def _():
    got = srtf({"A": (0, 5), "B": (2, 3)})
    assert got == [("A", 0, 5), ("B", 5, 8)], f"시각 2에 둘 다 3초 남았으므로 A를 계속 실행합니다. 결과: {got}"

@test("srtf: 할 일이 없는 시간은 건너뛴다")
def _():
    got = srtf({"A": (2, 1), "B": (6, 2)})
    assert got == [("A", 2, 3), ("B", 6, 8)], f"결과: {got}"

@test("srtf: 동시에 도착하면 SJF와 같다")
def _():
    got = srtf({"P1": (0, 24), "P2": (0, 3), "P3": (0, 3)})
    assert got == [("P2", 0, 3), ("P3", 3, 6), ("P1", 6, 30)], f"결과: {got}"
`,
    hints: [
      "후보는 `ready = [n for n in jobs if jobs[n][0] <= t and left[n] > 0]`입니다.",
      "`min(ready, key=lambda n: (left[n], n != current, jobs[n][0]))`을 쓰면 세 기준을 차례로 비교합니다. `False`가 `True`보다 작으므로 실행하던 작업이 먼저 뽑힙니다.",
      "`if slices and slices[-1][0] == name and slices[-1][2] == t:`이면 마지막 구간을 `(name, 시작, t + 1)`로 바꾸고, 아니면 새 구간 `(name, t, t + 1)`을 덧붙입니다.",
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
