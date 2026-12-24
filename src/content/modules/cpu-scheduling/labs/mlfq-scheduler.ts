import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "MLFQ 스케줄러 완성하기",
    prompt: md`
1초 단위로 진행하는 MLFQ 시뮬레이터를 완성합니다. \`jobs\`는 \`{이름: (도착, 실행 시간)}\`, \`quanta\`는 큐별 할당 시간, \`boost\`는 모두 올리는 주기(없으면 \`None\`)입니다. 결과는 \`[(이름, 시작, 끝, 큐 번호), ...]\`이며 같은 큐에서 이어지면 합칩니다.

작업을 고르고 1초 실행하는 부분은 이미 있습니다. 두 규칙을 채웁니다.

1. **규칙 4**: 1초를 실행한 뒤 작업이 끝났으면 큐에서 뺍니다. 끝나지 않았고 이 큐에서 쓴 시간 \`used\`가 할당 시간이 되었으면, 큐에서 빼고 \`used\`를 0으로 되돌린 다음 한 단계 아래 큐의 맨 뒤에 넣습니다. 맨 아래 큐라면 같은 큐의 맨 뒤에 넣습니다.
2. **규칙 5**: \`boost\`가 있고 시각이 0보다 큰 주기의 배수이면, 큐 1부터 차례로 모든 작업을 꺼내 큐 0의 맨 뒤에 넣고 **모든 작업**의 \`used\`를 0으로 되돌립니다. 그 시각에 도착한 작업을 넣은 다음에 올립니다.
`,
    starter: py`
from collections import deque

def mlfq(jobs, quanta=(2, 4, 8), boost=None):
    incoming = deque(sorted(jobs, key=lambda n: jobs[n][0]))
    left = {name: burst for name, (_, burst) in jobs.items()}
    used = {name: 0 for name in jobs}            # 지금 큐에서 쓴 시간
    queues = [deque() for _ in quanta]
    slices, t = [], 0
    while any(left.values()):
        while incoming and jobs[incoming[0]][0] <= t:
            queues[0].append(incoming.popleft())  # 규칙 3
        # TODO: 규칙 5 - 주기가 되면 모든 작업을 큐 0으로 올립니다.

        level = next((i for i, q in enumerate(queues) if q), None)   # 규칙 1
        if level is None:
            t += 1
            continue
        name = queues[level][0]
        left[name] -= 1
        used[name] += 1
        if slices and slices[-1][0] == name and slices[-1][2] == t and slices[-1][3] == level:
            slices[-1] = (name, slices[-1][1], t + 1, level)
        else:
            slices.append((name, t, t + 1, level))
        t += 1
        # TODO: 규칙 4 - 끝났거나 할당 시간을 다 쓴 작업을 옮깁니다.
        if left[name] == 0:
            queues[level].popleft()
    return slices

print(mlfq({"A": (0, 12), "B": (5, 2), "C": (7, 5)}))
`,
    tests: py`
@test("규칙 4: 본문의 추적과 같다")
def _():
    got = mlfq({"A": (0, 12), "B": (5, 2), "C": (7, 5)})
    want = [("A", 0, 2, 0), ("A", 2, 5, 1), ("B", 5, 7, 0), ("C", 7, 9, 0), ("A", 9, 10, 1), ("C", 10, 13, 1), ("A", 13, 19, 2)]
    assert got == want, f"결과: {got}"

@test("규칙 4: 맨 아래 큐에서는 라운드 로빈으로 돈다")
def _():
    got = mlfq({"A": (0, 20), "B": (0, 20)})
    assert got[4:] == [("A", 12, 20, 2), ("B", 20, 28, 2), ("A", 28, 34, 2), ("B", 34, 40, 2)], f"결과: {got}"

def ran(slices, name, until):
    return sum(min(end, until) - start for who, start, end, _ in slices if who == name and start < until)

@test("규칙 5가 없으면 긴 작업이 굶는다")
def _():
    jobs = {"L": (0, 40), **{f"S{i}": (2 * i, 2) for i in range(1, 60)}}
    assert ran(mlfq(jobs), "L", 100) == 2

@test("규칙 5: 주기마다 올리면 긴 작업도 진행한다")
def _():
    jobs = {"L": (0, 40), **{f"S{i}": (2 * i, 2) for i in range(1, 60)}}
    assert ran(mlfq(jobs, boost=10), "L", 100) == 14, f"결과: {ran(mlfq(jobs, boost=10), 'L', 100)}초"
    assert ran(mlfq(jobs, boost=20), "L", 100) == 10, f"결과: {ran(mlfq(jobs, boost=20), 'L', 100)}초"
`,
    hints: [
      "규칙 4는 `elif used[name] == quanta[level]:`로 이어 씁니다. 다음 큐 번호는 `min(level + 1, len(quanta) - 1)`입니다.",
      "규칙 5의 조건은 `if boost and t > 0 and t % boost == 0:`입니다.",
      "올릴 때는 `for q in queues[1:]: queues[0].extend(q); q.clear()`로 옮긴 뒤, `for name in used: used[name] = 0`으로 되돌립니다.",
    ],
    solution: py`
from collections import deque

def mlfq(jobs, quanta=(2, 4, 8), boost=None):
    incoming = deque(sorted(jobs, key=lambda n: jobs[n][0]))
    left = {name: burst for name, (_, burst) in jobs.items()}
    used = {name: 0 for name in jobs}
    queues = [deque() for _ in quanta]
    slices, t = [], 0
    while any(left.values()):
        while incoming and jobs[incoming[0]][0] <= t:
            queues[0].append(incoming.popleft())
        if boost and t > 0 and t % boost == 0:
            for q in queues[1:]:
                queues[0].extend(q)
                q.clear()
            for name in used:
                used[name] = 0
        level = next((i for i, q in enumerate(queues) if q), None)
        if level is None:
            t += 1
            continue
        name = queues[level][0]
        left[name] -= 1
        used[name] += 1
        if slices and slices[-1][0] == name and slices[-1][2] == t and slices[-1][3] == level:
            slices[-1] = (name, slices[-1][1], t + 1, level)
        else:
            slices.append((name, t, t + 1, level))
        t += 1
        if left[name] == 0:
            queues[level].popleft()
        elif used[name] == quanta[level]:
            queues[level].popleft()
            used[name] = 0
            queues[min(level + 1, len(quanta) - 1)].append(name)
    return slices

print(mlfq({"A": (0, 12), "B": (5, 2), "C": (7, 5)}))
`,
  },
]);
