import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "도착 시간이 서로 다른 작업의 라운드 로빈",
    prompt: md`
본문의 \`round_robin\`은 모든 작업이 0초에 도착할 때만 사용할 수 있습니다. 도착 시간이 서로 다른 작업도 실행할 수 있도록 함수 \`round_robin(jobs, q)\`를 완성합니다.

**전달받는 값**

- \`jobs\`: 작업의 이름마다 도착 시간과 실행 시간을 저장한 딕셔너리 \`{이름: (도착 시간, 실행 시간)}\`입니다. \`jobs["P2"]\`가 \`(1, 2)\`이면 P2는 1초에 도착하고 실행 시간이 2초입니다. 이때 \`jobs["P2"][0]\`은 도착 시간 1입니다.
- \`q\`: 할당 시간(초)입니다.

**반환하는 값**

- 실행 기록을 순서대로 저장한 리스트 \`[(이름, 시작 시각, 끝 시각), ...]\`입니다.

**규칙**

1. 준비 큐의 맨 앞 작업을 최대 \`q\`초 실행합니다. 남은 시간이 \`q\`초보다 짧으면 남은 시간만큼만 실행합니다.
2. 실행을 마친 시각까지 도착한 작업을 준비 큐에 먼저 추가합니다. 방금 실행한 작업이 끝나지 않았으면 **그 뒤에** 추가합니다.
3. 준비 큐가 비어 있으면 현재 시각을 다음 작업의 도착 시간으로 바꿉니다.
4. 같은 작업이 이어서 실행되어도 기록을 합치지 않고 할당 시간마다 따로 저장합니다.

**예**: \`round_robin({"P1": (0, 5), "P2": (1, 2), "P3": (2, 3)}, 2)\`

| 시각 | 실행 | 실행한 뒤의 준비 큐 |
| --- | --- | --- |
| 0~2초 | P1을 2초 실행. 3초 남음 | P2, P3, P1 |
| 2~4초 | P2를 2초 실행. 끝남 | P3, P1 |
| 4~6초 | P3을 2초 실행. 1초 남음 | P1, P3 |
| 6~8초 | P1을 2초 실행. 1초 남음 | P3, P1 |
| 8~9초 | P3을 1초 실행. 끝남 | P1 |
| 9~10초 | P1을 1초 실행. 끝남 | 비어 있음 |

2초에는 P1의 할당 시간이 끝나고 P3이 도착합니다. 규칙 2에 따라 P3을 먼저 추가하므로 P1은 맨 뒤에 있습니다.
`,
    starter: py`
from collections import deque

def round_robin(jobs, q):
    # 아직 도착하지 않은 작업의 이름(도착 순서)
    incoming = deque(sorted(jobs, key=lambda n: jobs[n][0]))
    # 작업마다 남은 실행 시간
    left = {name: burst for name, (_, burst) in jobs.items()}
    queue, slices, t = deque(), [], 0  # 준비 큐, 실행 기록, 현재 시각
    while incoming or queue:
        # TODO 1: t초까지 도착한 작업을 incoming에서 제거해
        # queue의 맨 뒤에 추가합니다.

        # TODO 2: queue가 비어 있으면 t를 다음 작업의 도착 시간으로
        # 바꾸고, continue로 다음 반복을 시작합니다.

        # TODO 3: 맨 앞 작업을 min(q, 남은 시간)만큼 실행하고,
        # slices에 (이름, 시작 시각, 끝 시각)을 추가합니다.

        # TODO 4: 실행하는 동안 도착한 작업을 먼저 추가하고, 끝나지 않은
        # 작업을 그 뒤에 추가합니다.
        # 끝없이 반복하지 않게 하는 임시 코드입니다.
        # TODO를 모두 작성한 뒤 지웁니다.
        break
    return slices

print(round_robin({"P1": (0, 5), "P2": (1, 2), "P3": (2, 3)}, 2))
`,
    tests: py`
@test("round_robin: 동시에 도착한 작업")
def _():
    got = round_robin({"P1": (0, 6), "P2": (0, 3)}, 4)
    assert got == [("P1", 0, 4), ("P2", 4, 7), ("P1", 7, 9)], f"P1 4초, P2 3초, P1 2초 순서로 실행해야 합니다. 결과: {got}"

@test("round_robin: 실행하는 동안 도착한 작업을 준비 큐에 먼저 추가한다")
def _():
    got = round_robin({"P1": (0, 5), "P2": (1, 2), "P3": (2, 3)}, 2)
    assert got == [("P1", 0, 2), ("P2", 2, 4), ("P3", 4, 6), ("P1", 6, 8), ("P3", 8, 9), ("P1", 9, 10)], (
        f"2초에 도착한 P3을 할당 시간을 모두 쓴 P1보다 먼저 준비 큐에 추가해야 합니다. 결과: {got}")

@test("round_robin: 준비 큐가 비어 있으면 다음 작업의 도착 시간부터 실행한다")
def _():
    got = round_robin({"A": (3, 2), "B": (10, 1)}, 4)
    assert got == [("A", 3, 5), ("B", 10, 11)], f"A는 3초, B는 10초에 실행을 시작해야 합니다. 결과: {got}"

@test("round_robin: 작업이 하나뿐이어도 할당 시간마다 따로 기록한다")
def _():
    got = round_robin({"A": (0, 5)}, 2)
    assert got == [("A", 0, 2), ("A", 2, 4), ("A", 4, 5)], f"0~2초, 2~4초, 4~5초를 따로 기록해야 합니다. 결과: {got}"
`,
    hints: [
      "시작 코드의 TODO 1부터 차례로 작성합니다. 다음에 도착할 작업의 이름은 `incoming[0]`이고, 그 작업의 도착 시간은 `jobs[incoming[0]][0]`입니다. 이 시각이 `t`보다 작거나 같은 동안, `incoming`의 맨 앞 이름을 제거해 `queue`의 맨 뒤에 추가하는 일을 반복합니다.",
      "도착한 작업을 옮기는 반복은 두 곳에 필요합니다. 하나는 TODO 1이고, 다른 하나는 작업을 실행해 `t`가 늘어난 뒤인 TODO 4입니다. TODO 4에서 방금 실행한 작업을 먼저 추가하면 2초에 도착한 P3이 P1의 뒤에 놓여 순서가 틀립니다. 모두 작성한 뒤에는 `break`를 지웁니다.",
      "도착한 작업은 `while incoming and jobs[incoming[0]][0] <= t: queue.append(incoming.popleft())`로 옮깁니다. `queue`가 비어 있으면 `t = jobs[incoming[0]][0]`을 실행하고 `continue`를 작성합니다. 맨 앞 작업은 `name = queue.popleft()`로, 실행할 시간은 `run = min(q, left[name])`으로 구합니다. 끝나지 않은 작업은 도착한 작업을 옮긴 뒤 `if left[name] > 0: queue.append(name)`으로 추가합니다.",
    ],
    solution: py`
from collections import deque

def round_robin(jobs, q):
    incoming = deque(sorted(jobs, key=lambda n: jobs[n][0]))
    left = {name: burst for name, (_, burst) in jobs.items()}
    queue, slices, t = deque(), [], 0

    # t초까지 도착한 작업을 준비 큐로 옮깁니다. 두 곳에서 호출합니다.
    def admit():
        while incoming and jobs[incoming[0]][0] <= t:
            queue.append(incoming.popleft())

    while incoming or queue:
        admit()
        if not queue:  # 준비 큐가 비어 있으면 다음 도착 시간으로 바꿉니다.
            t = jobs[incoming[0]][0]
            continue
        name = queue.popleft()
        run = min(q, left[name])
        slices.append((name, t, t + run))
        t += run
        left[name] -= run
        admit()        # 실행하는 동안 도착한 작업을 먼저 추가합니다.
        if left[name] > 0:
            queue.append(name)
    return slices

print(round_robin({"P1": (0, 5), "P2": (1, 2), "P3": (2, 3)}, 2))
`,
  },
  {
    key: "ex2",
    title: "에이징으로 기아 상태 방지하기",
    prompt: md`
비선점 우선순위 스케줄링에 에이징을 적용해 작업의 실행 순서를 구합니다. 함수 두 개를 완성합니다. 우선순위는 **숫자가 작을수록 높습니다**.

**1. \`effective(priority, arrival, now, aging)\`**

- 전달받는 값: \`priority\`는 원래 우선순위, \`arrival\`은 도착 시간, \`now\`는 현재 시각, \`aging\`은 에이징 속도입니다.
- 반환하는 값: 유효 우선순위 \`priority - aging * (now - arrival)\`입니다.
- 예: \`effective(10, 0, 5, 1)\`은 \`10 - 1 * (5 - 0)\`이므로 5를 반환합니다.

**2. \`schedule(jobs, aging)\`**

- 전달받는 값: \`jobs\`는 작업의 리스트 \`[(이름, 우선순위, 도착 시간, 실행 시간), ...]\`이고, \`aging\`은 에이징 속도입니다.
- 반환하는 값: 작업의 이름을 실행한 순서대로 저장한 리스트입니다.

\`schedule\`은 0초부터 시작해 모든 작업을 실행할 때까지 다음 규칙을 반복합니다.

1. 현재 시각까지 도착한 작업 가운데 유효 우선순위의 숫자가 가장 작은 작업을 선택합니다.
2. 유효 우선순위가 같으면 먼저 도착한 작업을 선택합니다.
3. 선택한 작업은 끝까지 실행합니다. 실행하는 동안 우선순위가 더 높은 작업이 도착해도 바꾸지 않습니다.
4. 도착한 작업이 하나도 없으면 현재 시각을 가장 먼저 도착할 작업의 도착 시간으로 바꿉니다.

예: \`schedule([("A", 2, 0, 5), ("B", 1, 1, 2), ("C", 3, 20, 1)], 0)\`은 \`["A", "B", "C"]\`를 반환합니다. 0초에는 A만 도착해 있으므로 A를 5초까지 실행하고, 이어서 B를 7초까지 실행합니다. C는 20초에 도착하므로 현재 시각을 20초로 바꾼 뒤 실행합니다.
`,
    starter: py`
def effective(priority, arrival, now, aging):
    # TODO: 기다린 시간과 에이징 속도를
    # 곱해 priority에서 뺀 값을 반환합니다.
    return priority

def schedule(jobs, aging):
    waiting = list(jobs)       # 아직 실행하지 않은 작업(jobs의 사본)
    order, t = [], 0           # 실행한 작업의 이름, 현재 시각
    while waiting:
        # TODO 1: t초까지 도착한 작업을 모읍니다. 없으면 t를 가장 이른 도착
        # 시간으로 바꾸고 continue로 다음 반복을 시작합니다.

        # TODO 2: 유효 우선순위가 가장 작은 작업을 선택합니다.
        # 같으면 먼저 도착한 작업을 선택합니다.
        # TODO 3: 선택한 작업을 waiting에서 제거하고, order에 이름을
        # 추가하고, t에 실행 시간을 더합니다.
        # 끝없이 반복하지 않게 하는 임시 코드입니다.
        # TODO를 모두 작성한 뒤 지웁니다.
        break
    return order

jobs = [("L", 10, 0, 1)] + [(f"S{t}", 5, t, 1) for t in range(8)]
print(schedule(jobs, 0))
print(schedule(jobs, 1))
`,
    tests: py`
@test("effective: 기다린 시간에 비례해 숫자가 작아진다")
def _():
    assert effective(10, 0, 5, 1) == 5, f"10 - 1 * (5 - 0) = 5여야 합니다. 결과: {effective(10, 0, 5, 1)}"
    assert effective(10, 2, 6, 0.5) == 8, f"10 - 0.5 * (6 - 2) = 8이어야 합니다. 결과: {effective(10, 2, 6, 0.5)}"
    assert effective(3, 4, 4, 2) == 3, f"기다린 시간이 0이면 원래 우선순위 3이어야 합니다. 결과: {effective(3, 4, 4, 2)}"

@test("schedule: 에이징이 없으면 L이 마지막에 실행된다")
def _():
    jobs = [("L", 10, 0, 1)] + [(f"S{t}", 5, t, 1) for t in range(8)]
    assert schedule(jobs, 0) == [f"S{t}" for t in range(8)] + ["L"], f"결과: {schedule(jobs, 0)}"

@test("schedule: 에이징 속도가 1이면 5초에 L이 선택된다")
def _():
    jobs = [("L", 10, 0, 1)] + [(f"S{t}", 5, t, 1) for t in range(8)]
    assert schedule(jobs, 1)[:6] == ["S0", "S1", "S2", "S3", "S4", "L"], f"결과: {schedule(jobs, 1)}"

@test("schedule: 실행 중인 작업을 바꾸지 않고, 늦게 도착하는 작업도 실행한다")
def _():
    jobs = [("A", 2, 0, 5), ("B", 1, 1, 2), ("C", 3, 20, 1)]
    assert schedule(jobs, 0) == ["A", "B", "C"], f"비선점이므로 A를 끝까지 실행한 뒤 B를 실행하고, C는 도착하는 20초에 실행해야 합니다. 결과: {schedule(jobs, 0)}"
`,
    hints: [
      "`effective`는 기다린 시간 `now - arrival`에 `aging`을 곱해 `priority`에서 뺍니다. `schedule`은 시작 코드의 TODO 1부터 차례로 작성합니다. `waiting`의 작업 하나를 `j`라 하면 `j[1]`은 우선순위, `j[2]`는 도착 시간, `j[3]`은 실행 시간입니다. 먼저 `j[2]`가 `t`보다 작거나 같은 작업만 모읍니다.",
      "유효 우선순위만 비교하면 값이 같을 때의 순서를 정할 수 없습니다. `(유효 우선순위, 도착 시간)`처럼 두 값을 묶어 비교합니다. 선택한 작업을 `waiting`에서 제거하지 않으면 같은 작업이 계속 선택되어 반복이 끝나지 않습니다. 모두 작성한 뒤에는 `break`를 지웁니다.",
      "도착한 작업은 `ready = [j for j in waiting if j[2] <= t]`로 모읍니다. `ready`가 비어 있으면 `t = min(j[2] for j in waiting)`을 실행하고 `continue`를 작성합니다. 작업은 `job = min(ready, key=lambda j: (effective(j[1], j[2], t, aging), j[2]))`로 선택합니다. 이어서 `waiting.remove(job)`, `order.append(job[0])`, `t += job[3]`을 차례로 실행합니다.",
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
  {
    key: "ex3",
    lang: "c",
    optional: true,
    title: "C의 연결 리스트로 준비 큐 만들기",
    prompt: md`
커널은 준비 큐에 프로세스를 추가할 때 프로세스 제어 블록(PCB)의 내용을 복사하지 않습니다. PCB마다 바로 뒤에 있는 PCB의 메모리 주소를 저장해 순서를 나타냅니다. 이렇게 원소마다 다음 원소의 주소를 저장해 연결한 구조를 **연결 리스트(linked list)**라 합니다.

이 실습에서는 연결 리스트로 준비 큐를 만들고, 그 큐로 라운드 로빈을 실행하는 C 함수 세 개를 완성합니다. C를 처음 배운다면 [[lesson:c-language-basics]]와 [[lesson:embedded-c-pointers-structs]]를 먼저 학습하십시오.

**시작 코드의 자료형**

- \`pcb_t\`: PCB 하나입니다. \`name\`은 이름, \`left\`는 남은 실행 시간, \`finish\`는 완료 시각, \`next\`는 바로 뒤에 있는 PCB의 주소입니다.
- \`queue_t\`: 준비 큐입니다. \`head\`는 맨 앞 PCB의 주소, \`tail\`은 맨 뒤 PCB의 주소입니다.
- 맨 뒤 PCB의 \`next\`는 \`NULL\`입니다. \`NULL\`은 가리키는 대상이 없다는 뜻입니다. 큐가 비어 있으면 \`head\`와 \`tail\`이 모두 \`NULL\`입니다.
- \`q->head\`는 주소 \`q\`에 있는 큐의 \`head\`를 뜻합니다.

**작성할 함수**

1. \`enqueue(q, p)\`: PCB \`p\`를 큐 \`q\`의 맨 뒤에 추가합니다. 큐가 비어 있었으면 \`head\`와 \`tail\`이 모두 \`p\`를 가리킵니다. 반환하는 값은 없습니다.
2. \`dequeue(q)\`: 맨 앞의 PCB를 큐에서 제거하고 그 주소를 반환합니다. 큐가 비어 있으면 \`NULL\`을 반환합니다. 마지막 PCB를 제거했으면 \`tail\`도 \`NULL\`로 바꿉니다.
3. \`run_rr(q, quantum)\`: 시각 0부터 큐가 빌 때까지 라운드 로빈으로 실행합니다. 맨 앞 PCB를 최대 \`quantum\`초 실행하고, 남은 시간이 있으면 맨 뒤에 다시 추가합니다. 끝났으면 \`finish\`에 완료 시각을 저장합니다.

**예**: P1(24초), P2(3초), P3(3초)을 차례로 추가하고 \`quantum\`을 4로 정하면 본문의 표와 같은 순서로 실행됩니다. 완료 시각은 P1 30초, P2 7초, P3 10초입니다.
`,
    starter: c`
#include <stdio.h>

typedef struct pcb {
    const char *name;
    int left;               // 남은 실행 시간
    int finish;             // 완료 시각
    struct pcb *next;       // 바로 뒤에 있는 PCB의 주소, 없으면 NULL
} pcb_t;

typedef struct {
    // 맨 앞과 맨 뒤 PCB의 주소, 비어 있으면 둘 다 NULL
    pcb_t *head, *tail;
} queue_t;

void enqueue(queue_t *q, pcb_t *p) {
    // TODO: p를 맨 뒤에 연결하고 tail이 p를 가리키게 합니다.
    // 큐가 비어 있었으면 head도 바꿉니다.
}

pcb_t *dequeue(queue_t *q) {
    // TODO: 맨 앞 PCB를 제거해 반환하고, head가 그다음
    // PCB를 가리키게 합니다.
    return NULL;
}

void run_rr(queue_t *q, int quantum) {
    // TODO: 맨 앞 PCB를 제거해 최대 quantum초 실행하고, 남은 시간이
    // 있으면 맨 뒤에 다시 추가합니다.
}

int main(void) {
    pcb_t p[] = {{"P1", 24}, {"P2", 3}, {"P3", 3}};
    queue_t ready = {0};    // head와 tail이 모두 NULL인 빈 큐
    for (int i = 0; i < 3; i++) enqueue(&ready, &p[i]);
    run_rr(&ready, 4);
    // 완료 시각은 차례로 30, 7, 10
    for (int i = 0; i < 3; i++) printf("%s %d\n", p[i].name, p[i].finish);
    return 0;
}
`,
    tests: c`
TEST("enqueue, dequeue: 추가한 순서대로 제거된다") {
    pcb_t a = {"A"}, b = {"B"}, c = {"C"};
    queue_t q = {0};
    enqueue(&q, &a);
    enqueue(&q, &b);
    enqueue(&q, &c);
    CHECK(dequeue(&q) == &a, "A, B, C 순서로 추가했으므로 첫 번째 호출은 A를 반환해야 합니다.");
    CHECK(dequeue(&q) == &b, "두 번째 호출은 B를 반환해야 합니다.");
    CHECK(dequeue(&q) == &c, "세 번째 호출은 C를 반환해야 합니다.");
}

TEST("dequeue: 큐가 비어 있으면 NULL을 반환하고, 그 뒤에도 다시 추가할 수 있다") {
    pcb_t a = {"A"}, b = {"B"};
    queue_t q = {0};
    CHECK(dequeue(&q) == NULL, "큐가 비어 있으면 NULL을 반환해야 합니다.");
    enqueue(&q, &a);
    CHECK(dequeue(&q) == &a, "큐에 하나뿐인 A를 반환해야 합니다.");
    CHECK(q.head == NULL && q.tail == NULL, "마지막 PCB를 제거한 뒤에는 head와 tail이 모두 NULL이어야 합니다.");
    enqueue(&q, &b);
    CHECK(q.head == &b && q.tail == &b, "빈 큐에 B를 추가하면 head와 tail이 모두 B를 가리켜야 합니다.");
}

TEST("enqueue: 제거한 PCB를 다시 추가하면 next가 NULL이 된다") {
    pcb_t a = {"A"}, b = {"B"};
    queue_t q = {0};
    enqueue(&q, &a);
    enqueue(&q, &b);
    enqueue(&q, dequeue(&q));
    CHECK(q.tail == &a && a.next == NULL, "맨 뒤에 추가한 A의 next는 NULL이어야 합니다. 이전에 저장한 B의 주소가 남아 있으면 A와 B가 서로를 가리켜 큐의 끝이 없어집니다.");
    CHECK(dequeue(&q) == &b, "A를 맨 뒤에 다시 추가했으므로 B를 먼저 반환해야 합니다.");
    CHECK(dequeue(&q) == &a, "B 다음에는 A를 반환해야 합니다.");
}

TEST("run_rr: 24, 3, 3초를 4초씩 실행하면 30, 7, 10초에 끝난다") {
    pcb_t p[] = {{"P1", 24}, {"P2", 3}, {"P3", 3}};
    queue_t q = {0};
    for (int i = 0; i < 3; i++) enqueue(&q, &p[i]);
    run_rr(&q, 4);
    CHECK_EQ(p[0].finish, 30, "P1(24초)의 finish");
    CHECK_EQ(p[1].finish, 7, "P2(3초)의 finish");
    CHECK_EQ(p[2].finish, 10, "P3(3초)의 finish");
    CHECK(q.head == NULL, "모두 끝났으므로 큐가 비어 있어야 합니다.");
}

TEST("run_rr: 남은 시간이 할당 시간과 같으면 한 번에 끝나고 다시 추가되지 않는다") {
    pcb_t p[] = {{"P1", 4}, {"P2", 5}};
    queue_t q = {0};
    enqueue(&q, &p[0]);
    enqueue(&q, &p[1]);
    run_rr(&q, 4);
    CHECK_EQ(p[0].finish, 4, "P1(4초)의 finish");
    CHECK_EQ(p[1].finish, 9, "P2(5초)의 finish");
    CHECK_EQ(p[1].left, 0, "P2가 끝난 뒤의 left");
}
`,
    hints: [
      "`enqueue`부터 작성합니다. `p`는 맨 뒤에 놓이므로 먼저 `p->next`에 `NULL`을 저장합니다. 그다음 큐가 비어 있는 경우와 아닌 경우를 나눕니다. 비어 있으면 `head`에 `p`를 저장하고, 아니면 지금 맨 뒤에 있는 PCB의 `next`에 `p`를 저장합니다. 두 경우 모두 마지막에 `tail`을 `p`로 바꿉니다.",
      "`dequeue`에서 `head`를 먼저 바꾸면 반환할 PCB의 주소를 잃어버립니다. 그 주소를 지역 변수에 저장한 다음 `head`를 바꿉니다. 바꾼 `head`가 `NULL`이면 큐가 비었다는 뜻이므로 `tail`에도 `NULL`을 저장합니다. 큐가 처음부터 비어 있는지도 가장 먼저 확인합니다.",
      "`run_rr`에서는 현재 시각을 `int now = 0;`으로 시작합니다. `for (pcb_t *p = dequeue(q); p != NULL; p = dequeue(q))`는 큐가 빌 때까지 맨 앞 PCB를 제거해 `p`에 저장합니다. 실행할 시간은 `int slice = p->left < quantum ? p->left : quantum;`입니다. `조건 ? 값1 : 값2`는 조건이 참이면 값1, 거짓이면 값2입니다. `now`에는 `slice`를 더하고 `p->left`에서는 뺍니다. 남은 시간이 있으면 `enqueue(q, p)`를, 없으면 `p->finish = now`를 실행합니다.",
    ],
    solution: c`
#include <stdio.h>

typedef struct pcb {
    const char *name;
    int left;               // 남은 실행 시간
    int finish;             // 완료 시각
    struct pcb *next;       // 바로 뒤에 있는 PCB의 주소, 없으면 NULL
} pcb_t;

typedef struct {
    // 맨 앞과 맨 뒤 PCB의 주소, 비어 있으면 둘 다 NULL
    pcb_t *head, *tail;
} queue_t;

void enqueue(queue_t *q, pcb_t *p) {
    p->next = NULL;             // 맨 뒤에 놓이므로 다음 PCB가 없습니다.
    if (q->head == NULL) {
        q->head = p;
    } else {
        q->tail->next = p;
    }
    q->tail = p;
}

pcb_t *dequeue(queue_t *q) {
    pcb_t *p = q->head;
    if (p == NULL) {
        return NULL;
    }
    q->head = p->next;
    if (q->head == NULL) {
        q->tail = NULL;
    }
    return p;
}

void run_rr(queue_t *q, int quantum) {
    int now = 0;
    for (pcb_t *p = dequeue(q); p != NULL; p = dequeue(q)) {
        // 둘 가운데 작은 값
        int slice = p->left < quantum ? p->left : quantum;
        now += slice;
        p->left -= slice;
        if (p->left > 0) {
            enqueue(q, p);
        } else {
            p->finish = now;
        }
    }
}

int main(void) {
    pcb_t p[] = {{"P1", 24}, {"P2", 3}, {"P3", 3}};
    queue_t ready = {0};
    for (int i = 0; i < 3; i++) enqueue(&ready, &p[i]);
    run_rr(&ready, 4);
    // 완료 시각은 차례로 30, 7, 10
    for (int i = 0; i < 3; i++) printf("%s %d\n", p[i].name, p[i].finish);
    return 0;
}
`,
  },
]);
