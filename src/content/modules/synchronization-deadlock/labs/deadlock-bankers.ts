import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "대기 관계에서 교착 상태 찾기",
    prompt: md`
잠금의 상태에서 교착 상태를 찾는 두 함수를 완성합니다. \`owner\`는 \`{잠금: 가진 스레드}\`, \`waiting\`은 \`{스레드: 기다리는 잠금}\`입니다.

1. \`waits_for(owner, waiting)\`: \`{스레드: 그 스레드가 기다리는 스레드}\`를 돌려줍니다. 기다리는 잠금을 아무도 갖고 있지 않으면 넣지 않습니다.
2. \`find_deadlock(graph)\`: 대기 관계의 고리에 속한 스레드를 **정렬된 리스트**로 돌려줍니다. 고리가 없으면 빈 리스트입니다. 고리를 기다리기만 하는 스레드는 넣지 않습니다. 고리는 많아야 하나라고 가정합니다.
`,
    starter: py`
def waits_for(owner, waiting):
    # TODO: 스레드 → 기다리는 잠금 → 그 잠금을 가진 스레드로 이어 붙입니다.
    return {}

def find_deadlock(graph):
    for start in graph:
        path, node = [], start
        # TODO: 기다리는 스레드를 따라가다 이미 지난 스레드를 만나면 고리입니다.
        #       고리는 path에서 그 스레드가 처음 나온 위치부터입니다.
        pass
    return []

owner = {"A": "T1", "B": "T2"}
waiting = {"T1": "B", "T2": "A", "T3": "A"}
print(waits_for(owner, waiting))
print(find_deadlock(waits_for(owner, waiting)))
`,
    tests: py`
@test("waits_for: 잠금을 거쳐 스레드로 잇는다")
def _():
    got = waits_for({"A": "T1", "B": "T2"}, {"T1": "B", "T2": "A", "T3": "A"})
    assert got == {"T1": "T2", "T2": "T1", "T3": "T1"}, f"결과: {got}"
    assert waits_for({}, {"T1": "A"}) == {}, "아무도 갖지 않은 잠금은 기다리는 상대가 없습니다"

@test("find_deadlock: 고리에 속한 스레드만 돌려준다")
def _():
    assert find_deadlock({"T1": "T2", "T2": "T1", "T3": "T1"}) == ["T1", "T2"]
    assert find_deadlock({"T3": "T1", "T1": "T2", "T2": "T1"}) == ["T1", "T2"], "T3은 기다리기만 하므로 고리에 속하지 않습니다"

@test("find_deadlock: 고리가 없으면 빈 리스트")
def _():
    assert find_deadlock({"T1": "T2", "T2": "T3"}) == []
    assert find_deadlock({}) == []

@test("find_deadlock: 셋이 이룬 고리")
def _():
    assert find_deadlock({"T0": "T3", "T3": "T1", "T1": "T2", "T2": "T3"}) == ["T1", "T2", "T3"]
`,
    hints: [
      "`waits_for`는 `{t: owner[lock] for t, lock in waiting.items() if lock in owner}`로 만들 수 있습니다.",
      "`while node in graph and node not in path:` 동안 `path.append(node)`와 `node = graph[node]`를 되풀이합니다.",
      "반복이 끝난 뒤 `node in path`이면 고리입니다. `sorted(path[path.index(node):])`를 돌려줍니다.",
    ],
    solution: py`
def waits_for(owner, waiting):
    return {t: owner[lock] for t, lock in waiting.items() if lock in owner}

def find_deadlock(graph):
    for start in graph:
        path, node = [], start
        while node in graph and node not in path:
            path.append(node)
            node = graph[node]
        if node in path:
            return sorted(path[path.index(node):])
    return []

owner = {"A": "T1", "B": "T2"}
waiting = {"T1": "B", "T2": "A", "T3": "A"}
print(waits_for(owner, waiting))
print(find_deadlock(waits_for(owner, waiting)))
`,
  },
  {
    key: "ex2",
    title: "은행원 알고리즘",
    prompt: md`
자원이 여러 종류일 때의 은행원 알고리즘을 완성합니다. \`available\`은 종류별로 남은 수의 리스트이고, \`allocation\`과 \`maximum\`은 \`{프로세스: [종류별 수]}\`입니다.

1. \`safe_order(available, allocation, maximum)\`: 안전 순서를 리스트로 돌려줍니다. 단계마다 끝낼 수 있는 프로세스 가운데 \`allocation\`에 **먼저 적힌** 것을 고릅니다. 안전 순서가 없으면 \`None\`입니다.
2. \`can_grant(available, allocation, maximum, pid, request)\`: 요청을 허락해도 되면 \`True\`입니다. 요청이 더 필요한 양이나 남은 양을 넘으면 \`False\`이고, 허락한 뒤의 상태가 안전하지 않아도 \`False\`입니다. 입력으로 받은 리스트와 딕셔너리는 바꾸지 않습니다.
`,
    starter: py`
AVAILABLE = [3, 3, 2]
ALLOCATION = {"P0": [0, 1, 0], "P1": [2, 0, 0], "P2": [3, 0, 2], "P3": [2, 1, 1], "P4": [0, 0, 2]}
MAXIMUM = {"P0": [7, 5, 3], "P1": [3, 2, 2], "P2": [9, 0, 2], "P3": [2, 2, 2], "P4": [4, 3, 3]}

def fits(need, free):
    return all(n <= f for n, f in zip(need, free))

def safe_order(available, allocation, maximum):
    free, order = list(available), []
    while len(order) < len(allocation):
        # TODO: 더 필요한 양(maximum - allocation)이 free 안에 드는 프로세스를 찾습니다.

        # TODO: 없으면 None, 있으면 가진 자원을 free에 돌려주고 order에 넣습니다.
        return None
    return order

def can_grant(available, allocation, maximum, pid, request):
    # TODO: 두 한도를 확인하고, 허락한 상태를 새로 만들어 safe_order로 검사합니다.
    return False

print(safe_order(AVAILABLE, ALLOCATION, MAXIMUM))
print(can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P1", [1, 0, 2]))
print(can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P4", [3, 3, 0]))
`,
    tests: py`
import copy

@test("safe_order: 교과서 예제의 안전 순서")
def _():
    got = safe_order(AVAILABLE, ALLOCATION, MAXIMUM)
    assert got == ["P1", "P3", "P0", "P2", "P4"], f"결과: {got}"

@test("safe_order: 끝낼 수 없으면 None")
def _():
    assert safe_order([2], {"A": [5], "B": [2], "C": [3]}, {"A": [10], "B": [4], "C": [9]}) is None
    assert safe_order([3], {"A": [5], "B": [2], "C": [2]}, {"A": [10], "B": [4], "C": [9]}) == ["B", "A", "C"]

@test("can_grant: 안전하면 허락하고 아니면 미룬다")
def _():
    assert can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P1", [1, 0, 2]) is True
    assert can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P4", [3, 3, 0]) is False, "자원은 남아 있지만 허락하면 안전하지 않습니다"

@test("can_grant: 필요량이나 남은 양을 넘으면 거절한다")
def _():
    assert can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P1", [2, 0, 0]) is False, "P1은 A를 하나만 더 요청할 수 있습니다"
    assert can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P0", [4, 0, 0]) is False, "A는 3개만 남아 있습니다"

@test("can_grant: 입력을 바꾸지 않는다")
def _():
    a, al, mx = copy.deepcopy((AVAILABLE, ALLOCATION, MAXIMUM))
    can_grant(a, al, mx, "P1", [1, 0, 2])
    assert (a, al, mx) == (AVAILABLE, ALLOCATION, MAXIMUM)
`,
    hints: [
      "`next((p for p in allocation if p not in order and fits(need(p), free)), None)`으로 처음 찾은 프로세스를 고릅니다. 더 필요한 양은 `[m - a for m, a in zip(maximum[p], allocation[p])]`입니다.",
      "프로세스가 끝나면 가진 자원을 모두 돌려주므로 `free = [f + a for f, a in zip(free, allocation[p])]`입니다.",
      "`can_grant`에서는 `after = dict(allocation)`으로 복사한 뒤 `after[pid]`에 새 리스트를 넣으면 원래 리스트가 바뀌지 않습니다.",
    ],
    solution: py`
AVAILABLE = [3, 3, 2]
ALLOCATION = {"P0": [0, 1, 0], "P1": [2, 0, 0], "P2": [3, 0, 2], "P3": [2, 1, 1], "P4": [0, 0, 2]}
MAXIMUM = {"P0": [7, 5, 3], "P1": [3, 2, 2], "P2": [9, 0, 2], "P3": [2, 2, 2], "P4": [4, 3, 3]}

def fits(need, free):
    return all(n <= f for n, f in zip(need, free))

def safe_order(available, allocation, maximum):
    free, order = list(available), []
    while len(order) < len(allocation):
        def need(p):
            return [m - a for m, a in zip(maximum[p], allocation[p])]
        pick = next((p for p in allocation if p not in order and fits(need(p), free)), None)
        if pick is None:
            return None
        free = [f + a for f, a in zip(free, allocation[pick])]
        order.append(pick)
    return order

def can_grant(available, allocation, maximum, pid, request):
    need = [m - a for m, a in zip(maximum[pid], allocation[pid])]
    if not fits(request, need) or not fits(request, available):
        return False
    after = dict(allocation)
    after[pid] = [a + r for a, r in zip(allocation[pid], request)]
    left = [f - r for f, r in zip(available, request)]
    return safe_order(left, after, maximum) is not None

print(safe_order(AVAILABLE, ALLOCATION, MAXIMUM))
print(can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P1", [1, 0, 2]))
print(can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P4", [3, 3, 0]))
`,
  },
]);
