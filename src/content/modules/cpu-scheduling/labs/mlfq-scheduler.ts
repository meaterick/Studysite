import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "MLFQ 스케줄러 완성하기",
    prompt: md`
작업의 실행 과정을 1초 단위로 계산하는 MLFQ 시뮬레이터 \`mlfq\`를 완성합니다. 작업을 선택해 1초 실행하는 부분은 이미 작성되어 있습니다. 시작 코드의 \`TODO\` 두 곳에 규칙 4와 규칙 5를 작성합니다.

**전달받는 값**

- \`jobs\`: \`{이름: (도착 시간, 실행 시간)}\` 형식의 딕셔너리입니다.
- \`quanta\`: 큐 0부터 차례로 지정한 할당 시간입니다. 지정하지 않으면 \`(2, 4, 8)\`입니다.
- \`boost\`: 모든 작업을 올리는 주기(초)입니다. \`None\`이면 올리지 않습니다.

**반환하는 값**: \`(이름, 시작 시각, 끝 시각, 큐 번호)\`를 실행된 순서대로 저장한 리스트입니다. 같은 작업이 같은 큐에서 이어서 실행되면 하나로 합칩니다. 이 부분도 이미 작성되어 있습니다.

**시작 코드에서 사용하는 이름**

| 이름 | 뜻 |
| --- | --- |
| \`t\` | 현재 시각(초) |
| \`name\`, \`level\` | 방금 실행한 작업의 이름과 그 작업이 있는 큐의 번호 |
| \`left[name]\` | 작업의 남은 실행 시간 |
| \`used[name]\` | 작업이 현재 큐에서 사용한 시간의 합 |
| \`queues[level]\` | 번호가 \`level\`인 큐 |

큐는 \`deque\`로 만듭니다. \`deque\`는 양 끝에서 값을 추가하거나 제거할 수 있는 Python의 자료 구조입니다. 큐 \`q\`에 다음 기능을 사용합니다.

- \`q.append(x)\`: \`x\`를 맨 뒤에 추가합니다.
- \`q.popleft()\`: 맨 앞의 값을 제거하고 반환합니다.
- \`q.extend(r)\`: 다른 큐 \`r\`의 값을 순서대로 모두 맨 뒤에 추가합니다.
- \`q.clear()\`: 모든 값을 제거합니다.

**규칙**

1. **규칙 4**는 작업을 1초 실행한 뒤에 적용합니다. 작업이 완료되었으면 큐에서 제거합니다(이미 작성되어 있습니다).
2. 완료되지 않았고 \`used[name]\`이 그 큐의 할당 시간과 같으면 큐에서 제거합니다. 그다음 \`used[name]\`을 0으로 바꾸고 한 단계 아래 큐의 맨 뒤에 추가합니다. 맨 아래 큐의 작업이면 같은 큐의 맨 뒤에 추가합니다.
3. **규칙 5**는 그 시각에 도착한 작업을 큐 0에 추가한 뒤에 적용합니다. \`boost\`가 \`None\`이 아니고, 시각 \`t\`가 0보다 크면서 \`boost\`의 배수일 때 모든 작업을 올립니다.
4. 올릴 때는 큐 1부터 번호 순서대로 모든 작업을 큐 0의 맨 뒤로 옮깁니다. 큐 0에 있던 작업까지 포함해 **모든 작업**의 \`used\`를 0으로 바꿉니다.

**예**: 본문에서 추적한 세 작업을 전달하면 다음 결과를 반환합니다.

\`\`\`text
mlfq({"A": (0, 12), "B": (5, 2), "C": (7, 5)})
→ [("A", 0, 2, 0), ("A", 2, 5, 1), ("B", 5, 7, 0), ("C", 7, 9, 0),
   ("A", 9, 10, 1), ("C", 10, 13, 1), ("A", 13, 19, 2)]
\`\`\`
`,
    starter: py`
from collections import deque

def mlfq(jobs, quanta=(2, 4, 8), boost=None):
    # 아직 도착하지 않은 작업(도착 순서)
    incoming = deque(sorted(jobs, key=lambda n: jobs[n][0]))
    # 남은 실행 시간
    left = {name: burst for name, (_, burst) in jobs.items()}
    used = {name: 0 for name in jobs}  # 현재 큐에서 사용한 시간의 합
    queues = [deque() for _ in quanta]
    slices, t = [], 0
    while any(left.values()):
        while incoming and jobs[incoming[0]][0] <= t:
            queues[0].append(incoming.popleft())  # 규칙 3
        # TODO: 규칙 5 - t가 0보다 큰 boost의 배수이면
        # 모든 작업을 큐 0으로 올립니다.

        # 규칙 1: 작업이 있는 가장 위의 큐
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
        # TODO: 규칙 4 - 완료되지 않았고 할당 시간을 모두 사용한
        # 작업을 아래 큐로 옮깁니다.
        if left[name] == 0:
            queues[level].popleft()
    return slices

print(mlfq({"A": (0, 12), "B": (5, 2), "C": (7, 5)}))
`,
    tests: py`
@test("규칙 4: 본문에서 추적한 결과와 같다")
def _():
    got = mlfq({"A": (0, 12), "B": (5, 2), "C": (7, 5)})
    want = [("A", 0, 2, 0), ("A", 2, 5, 1), ("B", 5, 7, 0), ("C", 7, 9, 0), ("A", 9, 10, 1), ("C", 10, 13, 1), ("A", 13, 19, 2)]
    assert got == want, f"결과: {got}"

@test("규칙 4: 맨 아래 큐의 작업은 번갈아 실행된다")
def _():
    got = mlfq({"A": (0, 20), "B": (0, 20)})
    assert got[4:] == [("A", 12, 20, 2), ("B", 20, 28, 2), ("A", 28, 34, 2), ("B", 34, 40, 2)], f"결과: {got}"

def ran(slices, name, until):
    return sum(min(end, until) - start for who, start, end, _ in slices if who == name and start < until)

@test("규칙 5가 없으면 긴 작업이 기아 상태가 된다")
def _():
    jobs = {"L": (0, 40), **{f"S{i}": (2 * i, 2) for i in range(1, 60)}}
    assert ran(mlfq(jobs), "L", 100) == 2

@test("규칙 5: 주기마다 올리면 긴 작업도 실행된다")
def _():
    jobs = {"L": (0, 40), **{f"S{i}": (2 * i, 2) for i in range(1, 60)}}
    assert ran(mlfq(jobs, boost=10), "L", 100) == 14, f"결과: {ran(mlfq(jobs, boost=10), 'L', 100)}초"
    assert ran(mlfq(jobs, boost=20), "L", 100) == 10, f"결과: {ran(mlfq(jobs, boost=20), 'L', 100)}초"
`,
    hints: [
      "규칙 4부터 작성합니다. 작업이 완료된 경우를 처리하는 `if`가 이미 있으므로, 그 아래에 `elif`를 추가해 할당 시간을 모두 사용한 경우를 처리합니다. `elif`는 앞의 `if` 조건이 거짓일 때만 확인하는 조건입니다. 이때 할 일은 세 가지입니다. 현재 큐에서 제거하고, `used[name]`을 0으로 바꾸고, 다음 큐의 맨 뒤에 추가합니다.",
      "맨 아래 큐에는 다음 큐가 없습니다. 큐 번호가 맨 아래 큐의 번호를 넘지 않도록 `min(level + 1, len(quanta) - 1)`로 구합니다. 규칙 5에서 `t`가 `boost`의 배수인지는 `t % boost == 0`으로 확인합니다. `%`는 나눗셈의 나머지를 구합니다. 시각 0에 올리지 않도록 `t > 0`도 확인합니다. `used`는 옮긴 작업뿐 아니라 큐 0에 있던 작업의 값도 0으로 바꿔야 합니다.",
      "규칙 4는 `elif used[name] == quanta[level]:` 아래에 세 줄을 작성합니다. `queues[level].popleft()`, `used[name] = 0`, `queues[min(level + 1, len(quanta) - 1)].append(name)`입니다.\n\n규칙 5는 `if boost and t > 0 and t % boost == 0:` 아래에 작성합니다. `boost`가 `None`이면 이 조건은 거짓입니다. `queues[1:]`은 큐 1부터 맨 아래 큐까지입니다. `for q in queues[1:]:`로 반복하며 `queues[0].extend(q)`와 `q.clear()`를 실행합니다. 이어서 `for name in used:`로 반복하며 `used[name] = 0`을 실행합니다.",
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
        # 규칙 5: 주기마다 모두 올립니다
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
        # 규칙 4: 할당 시간을 모두 사용했습니다
        elif used[name] == quanta[level]:
            queues[level].popleft()
            used[name] = 0
            queues[min(level + 1, len(quanta) - 1)].append(name)
    return slices

print(mlfq({"A": (0, 12), "B": (5, 2), "C": (7, 5)}))
`,
  },
]);
