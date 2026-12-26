import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "대기 관계에서 교착 상태 찾기",
    prompt: md`
잠금의 상태를 전달받아 교착 상태인 스레드를 찾는 두 함수를 완성합니다. \`waits_for\`는 본문의 함수와 이름이 같지만 전달받는 값이 다릅니다.

**전달받는 값**

- \`owner\`: \`{잠금: 그 잠금을 가진 스레드}\`
- \`waiting\`: \`{스레드: 그 스레드가 기다리는 잠금}\`
- \`graph\`: \`{스레드: 그 스레드가 기다리는 상대 스레드}\`. \`waits_for\`가 반환한 딕셔너리입니다.

**반환하는 값과 규칙**

1. \`waits_for(owner, waiting)\`은 \`{스레드: 그 스레드가 기다리는 상대 스레드}\`를 반환합니다. 기다리는 잠금을 아무도 가지고 있지 않으면 그 스레드는 결과에 넣지 않습니다.
2. \`find_deadlock(graph)\`는 순환에 속한 스레드를 **정렬한 리스트**로 반환합니다. 순환이 없으면 빈 리스트를 반환합니다.
3. 순환에 속한 스레드를 기다리기만 하는 스레드는 \`find_deadlock\`의 결과에 넣지 않습니다. 순환은 많아야 하나라고 가정합니다.

**예**: 잠금 A는 T1이, B는 T2가 가지고 있습니다. T1은 B를, T2와 T3은 A를 기다립니다. \`waits_for\`의 결과는 \`{"T1": "T2", "T2": "T1", "T3": "T1"}\`입니다. T1과 T2가 서로를 기다리므로 \`find_deadlock\`의 결과는 \`["T1", "T2"]\`입니다. T3은 T1을 기다리기만 하므로 결과에 없습니다.
`,
    starter: py`
def waits_for(owner, waiting):
    # TODO: 스레드마다 기다리는 잠금을 읽고, 그 잠금을 가진
    # 스레드를 owner에서 찾습니다.
    return {}

def find_deadlock(graph):
    for start in graph:
        path, node = [], start
        # TODO: 기다리는 상대를 따라가다 path에 이미 있는
        # 스레드가 나오면 순환입니다.
        #       path에서 그 스레드의 위치부터 끝까지가
        #       순환에 속한 스레드입니다.
        pass
    return []

owner = {"A": "T1", "B": "T2"}
waiting = {"T1": "B", "T2": "A", "T3": "A"}
print(waits_for(owner, waiting))
print(find_deadlock(waits_for(owner, waiting)))
`,
    tests: py`
@test("waits_for: 기다리는 잠금을 가진 스레드를 찾는다")
def _():
    got = waits_for({"A": "T1", "B": "T2"}, {"T1": "B", "T2": "A", "T3": "A"})
    assert got == {"T1": "T2", "T2": "T1", "T3": "T1"}, f"결과: {got}"
    assert waits_for({}, {"T1": "A"}) == {}, "아무도 가지지 않은 잠금을 기다리는 스레드는 결과에 넣지 않습니다"

@test("find_deadlock: 순환에 속한 스레드만 반환한다")
def _():
    assert find_deadlock({"T1": "T2", "T2": "T1", "T3": "T1"}) == ["T1", "T2"]
    assert find_deadlock({"T3": "T1", "T1": "T2", "T2": "T1"}) == ["T1", "T2"], "T3은 기다리기만 하므로 순환에 속하지 않습니다"

@test("find_deadlock: 순환이 없으면 빈 리스트를 반환한다")
def _():
    assert find_deadlock({"T1": "T2", "T2": "T3"}) == []
    assert find_deadlock({}) == []

@test("find_deadlock: 스레드 세 개로 된 순환을 찾는다")
def _():
    assert find_deadlock({"T0": "T3", "T3": "T1", "T1": "T2", "T2": "T3"}) == ["T1", "T2", "T3"]
`,
    hints: [
      "`waits_for`부터 완성합니다. `waiting`의 항목을 하나씩 읽어, 기다리는 잠금 `lock`이 `owner`에 있으면 그 잠금을 가진 `owner[lock]`을 결과에 저장합니다. 한 줄로 쓰면 `{t: owner[lock] for t, lock in waiting.items() if lock in owner}`입니다.",
      "`find_deadlock`은 출발한 스레드에서 `graph[node]`를 따라갑니다. 지나온 스레드를 `path`에 추가하다가, 기다리는 상대가 없거나 이미 지나온 스레드가 나오면 멈춥니다. `while node in graph and node not in path:` 아래에서 `path.append(node)`와 `node = graph[node]`를 차례로 실행합니다.",
      "반복이 끝났을 때 `node in path`이면 순환입니다. 출발한 스레드가 순환에 속하지 않을 수도 있으므로 `path` 전체를 반환하면 틀립니다. `path.index(node)`는 `path`에서 `node`의 위치입니다. 그 위치부터 끝까지를 정렬한 `sorted(path[path.index(node):])`를 반환합니다.",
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
자원의 종류가 여러 가지일 때의 은행원 알고리즘을 완성합니다. 종류별 개수는 리스트로 나타냅니다. 예를 들어 \`[3, 3, 2]\`는 첫째 자원 3개, 둘째 자원 3개, 셋째 자원 2개입니다.

**전달받는 값**

- \`available\`: 종류별로 남은 개수
- \`allocation\`: \`{프로세스: 종류별로 지금 가진 개수}\`
- \`maximum\`: \`{프로세스: 종류별 최대 필요량}\`
- \`pid\`: 자원을 요청한 프로세스
- \`request\`: 종류별로 요청한 개수

시작 코드의 \`fits(need, free)\`는 모든 종류에서 \`need\`의 개수가 \`free\`의 개수 이하이면 \`True\`를 반환합니다. 이미 완성된 함수이므로 두 함수에서 호출해 사용합니다.

**반환하는 값과 규칙**

1. \`safe_order(available, allocation, maximum)\`은 안전 순서를 프로세스의 리스트로 반환합니다. 안전 순서가 없으면 \`None\`을 반환합니다.
2. \`safe_order\`의 각 단계에서 끝낼 수 있는 프로세스가 여럿이면 \`allocation\`에 **먼저 적힌** 프로세스를 선택합니다.
3. \`can_grant(available, allocation, maximum, pid, request)\`는 요청을 허용해도 되면 \`True\`, 아니면 \`False\`를 반환합니다.
4. 요청한 개수가 한 종류라도 더 필요한 양이나 남은 양을 넘으면 허용하지 않습니다. 더 필요한 양은 최대 필요량에서 지금 가진 양을 뺀 값입니다.
5. 허용한 뒤의 상태에 안전 순서가 없어도 허용하지 않습니다.
6. 전달받은 리스트와 딕셔너리는 바꾸지 않습니다.

**예**: 시작 코드의 값에서 P0은 \`[7, 4, 3]\`이 더 필요해 남은 \`[3, 3, 2]\`로 끝낼 수 없습니다. P1은 \`[1, 2, 2]\`가 더 필요하므로 끝낼 수 있습니다. 이 과정을 반복하면 안전 순서는 \`["P1", "P3", "P0", "P2", "P4"]\`입니다. P1이 \`[1, 0, 2]\`를 요청하면 \`True\`, P4가 \`[3, 3, 0]\`을 요청하면 \`False\`를 반환합니다.
`,
    starter: py`
AVAILABLE = [3, 3, 2]                # 종류별로 남은 개수
ALLOCATION = {"P0": [0, 1, 0], "P1": [2, 0, 0], "P2": [3, 0, 2], "P3": [2, 1, 1], "P4": [0, 0, 2]}
MAXIMUM = {"P0": [7, 5, 3], "P1": [3, 2, 2], "P2": [9, 0, 2], "P3": [2, 2, 2], "P4": [4, 3, 3]}

def fits(need, free):
    return all(n <= f for n, f in zip(need, free))

def safe_order(available, allocation, maximum):
    free, order = list(available), []
    while len(order) < len(allocation):
        # TODO: 더 필요한 양(maximum - allocation)이
        # free 이하인 프로세스를 찾습니다.

        # TODO: 없으면 None을 반환하고, 있으면 가진 자원을 free에 더한
        # 뒤 order에 추가합니다.
        return None
    return order

def can_grant(available, allocation, maximum, pid, request):
    # TODO: 더 필요한 양과 남은 양을 넘는지 확인하고, 허용한 뒤의 상태를
    # safe_order로 검사합니다.
    return False

print(safe_order(AVAILABLE, ALLOCATION, MAXIMUM))
print(can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P1", [1, 0, 2]))
print(can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P4", [3, 3, 0]))
`,
    tests: py`
import copy

@test("safe_order: 시작 코드에 있는 값의 안전 순서를 찾는다")
def _():
    got = safe_order(AVAILABLE, ALLOCATION, MAXIMUM)
    assert got == ["P1", "P3", "P0", "P2", "P4"], f"결과: {got}"

@test("safe_order: 안전 순서가 없으면 None을 반환한다")
def _():
    assert safe_order([2], {"A": [5], "B": [2], "C": [3]}, {"A": [10], "B": [4], "C": [9]}) is None
    assert safe_order([3], {"A": [5], "B": [2], "C": [2]}, {"A": [10], "B": [4], "C": [9]}) == ["B", "A", "C"]

@test("can_grant: 허용한 뒤의 상태가 안전할 때만 허용한다")
def _():
    assert can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P1", [1, 0, 2]) is True
    assert can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P4", [3, 3, 0]) is False, "자원은 남아 있지만 허용하면 안전하지 않습니다"

@test("can_grant: 더 필요한 양이나 남은 양을 넘으면 허용하지 않는다")
def _():
    assert can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P1", [2, 0, 0]) is False, "P1은 첫째 자원을 하나만 더 요청할 수 있습니다"
    assert can_grant(AVAILABLE, ALLOCATION, MAXIMUM, "P0", [4, 0, 0]) is False, "첫째 자원은 3개만 남아 있습니다"

@test("can_grant: 전달받은 값을 바꾸지 않는다")
def _():
    a, al, mx = copy.deepcopy((AVAILABLE, ALLOCATION, MAXIMUM))
    can_grant(a, al, mx, "P1", [1, 0, 2])
    assert (a, al, mx) == (AVAILABLE, ALLOCATION, MAXIMUM)
`,
    hints: [
      "`safe_order`의 한 단계부터 완성합니다. `order`에 없는 프로세스마다 더 필요한 양을 계산하고, `fits`로 `free` 이하인지 확인해 처음 찾은 프로세스를 선택합니다. 더 필요한 양은 `[m - a for m, a in zip(maximum[p], allocation[p])]`입니다. `zip`은 두 리스트에서 같은 위치의 값을 하나씩 묶습니다.",
      "선택한 프로세스가 끝나면 가진 자원을 모두 반납하므로 `free = [f + a for f, a in zip(free, allocation[p])]`로 늘립니다. 선택할 프로세스가 없으면 바로 `None`을 반환해야 반복이 끝납니다. `next((p for p in allocation if p not in order and fits(need(p), free)), None)`은 조건에 맞는 첫 프로세스를 반환하고, 없으면 `None`을 반환합니다. 여기서 `need(p)`는 첫 힌트의 식을 반환하도록 직접 만든 함수입니다.",
      "`can_grant`는 먼저 `fits(request, need)`와 `fits(request, available)`을 확인합니다. `allocation[pid]`의 값을 직접 바꾸면 전달받은 값이 바뀝니다. `after = dict(allocation)`으로 복사한 뒤 `after[pid]`에 요청한 개수를 더한 새 리스트를 저장합니다. 남은 양도 새 리스트로 만들어 `safe_order`에 전달하고, 결과가 `None`이 아니면 `True`를 반환합니다.",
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
