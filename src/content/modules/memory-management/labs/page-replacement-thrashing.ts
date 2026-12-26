import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "LRU와 OPT의 폴트 수 세기",
    prompt: md`
참조열을 LRU와 OPT로 처리할 때 일어나는 페이지 폴트의 수를 세는 함수를 완성합니다. 폴트가 가장 적은 OPT와 비교하면 LRU가 얼마나 좋은 방법인지 알 수 있습니다.

**전달받는 값**

- \`refs\`: 접근하는 페이지 번호를 순서대로 저장한 리스트입니다.
- \`frames\`: 프레임의 수입니다. 처음에는 모든 프레임이 비어 있습니다.

**반환하는 값**

1. \`lru(refs, frames)\`: 빈 프레임이 없을 때 마지막으로 접근한 때가 가장 오래된 페이지를 내보냅니다. 폴트의 수를 반환합니다.
2. \`next_use(refs, i, page)\`: \`opt\`에서 사용할 함수입니다. \`refs[i]\` 뒤에서 \`page\`가 처음 나오는 위치를 반환합니다. 다시 나오지 않으면 \`len(refs)\`를 반환합니다.
3. \`opt(refs, frames)\`: 빈 프레임이 없을 때 앞으로 가장 늦게 접근할 페이지를 내보냅니다. 다시 접근하지 않는 페이지가 있으면 그 페이지를 먼저 내보냅니다. 폴트의 수를 반환합니다.

**입력과 결과의 예**

- \`lru([1, 2, 1, 3, 2], 2)\`는 4입니다. 세 번째 참조만 적중입니다.
- \`next_use([1, 2, 3, 1, 2], 2, 1)\`은 3입니다. 위치는 0부터 셉니다.
- \`opt([1, 2, 3, 1, 2], 2)\`는 4입니다. 페이지 3을 저장할 때 1보다 늦게 접근할 2를 내보냅니다.
`,
    starter: py`
def lru(refs, frames):
    memory, faults = [], 0  # 뒤에 있을수록 최근에 접근한 페이지
    for page in refs:
        # TODO: 메모리에 있으면 맨 뒤로 옮깁니다. 없으면 폴트를 세고,
        # 빈 프레임이 없을 때 하나를 내보낸 뒤 추가합니다.
        pass
    return faults

def next_use(refs, i, page):
    """refs[i] 뒤에서 page가 처음 나오는 위치를 반환합니다. 없으면 len(refs)를 반환합니다."""
    # TODO: 위치 i + 1부터 page를 찾습니다.
    return len(refs)

def opt(refs, frames):
    memory, faults = [], 0
    # i는 0부터 세는 위치, page는 그 위치의 페이지 번호
    for i, page in enumerate(refs):
        # TODO: 메모리에 없으면 폴트를 세고, 빈 프레임이 없을 때
        # next_use가 가장 큰 페이지를 내보낸 뒤 추가합니다.
        pass
    return faults

refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]
print("LRU", lru(refs, 3), "OPT", opt(refs, 3))
`,
    tests: py`
LOCAL = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]
BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]

@test("lru: 본문에 나온 참조열의 폴트 수가 맞는다")
def _():
    assert lru(LOCAL, 3) == 12, f"결과: {lru(LOCAL, 3)}"
    assert [lru(BELADY, n) for n in (3, 4, 5)] == [10, 8, 5]

@test("lru: 프레임이 작업 집합보다 하나 적으면 모든 참조가 폴트다")
def _():
    loop = [1, 2, 3, 4, 5] * 3
    assert (lru(loop, 5), lru(loop, 4)) == (5, 15)

@test("opt: 본문에 나온 참조열의 폴트 수가 맞는다")
def _():
    assert opt(LOCAL, 3) == 9, f"결과: {opt(LOCAL, 3)}"
    assert [opt(BELADY, n) for n in (3, 4, 5)] == [7, 6, 5]

@test("opt: 다시 접근하지 않는 페이지를 먼저 내보낸다")
def _():
    assert opt([1, 2, 3, 1, 2], 2) == 4, f"결과: {opt([1, 2, 3, 1, 2], 2)}"
    assert opt([1, 9, 2, 1, 2, 1], 2) == 3, "9에는 다시 접근하지 않으므로 2를 저장할 때 9를 내보내야 합니다"
`,
    hints: [
      "참조를 하나씩 처리하면서 페이지가 `memory`에 있는지부터 확인합니다. 있으면 적중이고, 없으면 폴트를 1 늘립니다. 폴트일 때 `len(memory) == frames`이면 빈 프레임이 없으므로 한 페이지를 내보냅니다. 그다음 새 페이지를 추가합니다. `lru`에서는 접근한 페이지를 언제나 맨 뒤에 두면, 맨 앞이 가장 오래전에 접근한 페이지가 됩니다.",
      "`lru`에서는 적중한 페이지도 `memory.remove(page)`로 제거한 뒤 `memory.append(page)`로 다시 추가해야 순서가 바뀝니다. 내보낼 때는 `memory.pop(0)`을 사용합니다. `refs.index(page, i + 1)`은 위치 `i + 1`부터 `page`를 찾지만, 없으면 오류가 납니다. `page in refs[i + 1:]`이 참일 때만 사용하고, 아니면 `len(refs)`를 반환합니다.",
      "`opt`에서는 `memory.remove(max(memory, key=lambda p: next_use(refs, i, p)))`로 내보냅니다. `lambda p: next_use(refs, i, p)`는 페이지 `p`를 받아 다음에 접근할 위치를 반환하는 함수입니다. `max(memory, key=함수)`는 그 결과가 가장 큰 페이지를 찾습니다. 이어서 `memory.append(page)`로 새 페이지를 추가합니다.",
    ],
    solution: py`
def lru(refs, frames):
    memory, faults = [], 0
    for page in refs:
        if page in memory:
            memory.remove(page)
        else:
            faults += 1
            if len(memory) == frames:
                memory.pop(0)
        memory.append(page)
    return faults

def next_use(refs, i, page):
    """refs[i] 뒤에서 page가 처음 나오는 위치를 반환합니다. 없으면 len(refs)를 반환합니다."""
    if page in refs[i + 1:]:
        return refs.index(page, i + 1)
    return len(refs)

def opt(refs, frames):
    memory, faults = [], 0
    for i, page in enumerate(refs):
        if page not in memory:
            faults += 1
            if len(memory) == frames:
                memory.remove(max(memory, key=lambda p: next_use(refs, i, p)))
            memory.append(page)
    return faults

refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]
print("LRU", lru(refs, 3), "OPT", opt(refs, 3))
`,
  },
  {
    key: "ex2",
    title: "작업 집합으로 스래싱 예측하기",
    prompt: md`
작업 집합을 더한 크기가 프레임의 수를 넘으면 스래싱이 일어납니다. 작업 집합을 구하는 함수와, 스래싱이 일어나지 않도록 실행할 프로세스를 선택하는 함수를 완성합니다.

**\`working_set(refs, t, window)\`**

- \`refs\`는 페이지 번호를 접근한 순서대로 저장한 리스트입니다. \`t\`는 현재 참조의 위치이며 0부터 셉니다. \`window\`는 확인할 참조의 횟수입니다.
- 현재 참조를 포함한 **최근 \`window\`번의 참조**에 나온 서로 다른 페이지를 집합으로 반환합니다.
- 지금까지의 참조가 \`window\`번보다 적으면 있는 참조만 사용합니다.

**\`admit(demands, frames)\`**

- \`demands\`는 \`[(프로세스 이름, 작업 집합의 크기), ...]\`인 리스트이고, \`frames\`는 프레임의 수입니다.
- \`(실행할 프로세스 이름의 리스트, 미룬 프로세스 이름의 리스트)\`를 반환합니다.

\`admit\`은 다음 규칙으로 프로세스를 선택합니다.

1. \`demands\`의 앞에서부터 하나씩 확인합니다.
2. 이미 선택한 프로세스들의 작업 집합을 더한 값에 이번 크기를 더합니다. 결과가 \`frames\` 이하이면 실행할 프로세스로 선택합니다.
3. \`frames\`를 넘으면 그 프로세스를 미루고 다음 프로세스를 계속 확인합니다.

**입력과 결과의 예**

- \`working_set([1, 2, 1, 3, 4, 4], 3, 4)\`는 \`{1, 2, 3}\`입니다. 위치 0부터 3까지의 참조 1, 2, 1, 3을 사용합니다.
- \`admit([("web", 40), ("db", 50), ("batch", 30), ("log", 10)], 100)\`은 \`(["web", "db", "log"], ["batch"])\`입니다. \`web\`과 \`db\`의 합 90에 \`batch\`의 30을 더하면 100을 넘고, \`log\`의 10을 더하면 정확히 100입니다.
`,
    starter: py`
def working_set(refs, t, window):
    # TODO: refs에서 위치 t까지의 최근 참조 window개를
    # 잘라 집합으로 반환합니다.
    return set()

def admit(demands, frames):
    running, waiting = [], []
    # TODO: 작업 집합의 합이 frames 이하이면 running에, 넘으면
    # waiting에 이름을 추가합니다.
    return running, waiting

refs = [1, 2, 1, 3, 4, 4, 4, 3, 4]
print([sorted(working_set(refs, t, 4)) for t in range(len(refs))])
print(admit([("web", 40), ("db", 50), ("batch", 30), ("log", 10)], 100))
`,
    tests: py`
@test("working_set: 최근 window번의 참조만 사용한다")
def _():
    refs = [1, 2, 1, 3, 4, 4, 4, 3, 4]
    assert working_set(refs, 3, 4) == {1, 2, 3}
    assert working_set(refs, 8, 4) == {3, 4}, f"결과: {working_set(refs, 8, 4)}"

@test("working_set: 참조가 window번보다 적으면 있는 참조만 사용한다")
def _():
    assert working_set([5, 6, 7], 0, 10) == {5}
    assert working_set([5, 6, 7], 2, 10) == {5, 6, 7}

@test("admit: 작업 집합의 합이 프레임 수를 넘지 않게 선택한다")
def _():
    got = admit([("web", 40), ("db", 50), ("batch", 30), ("log", 10)], 100)
    assert got == (["web", "db", "log"], ["batch"]), f"결과: {got}"
    assert admit([("big", 200)], 100) == ([], ["big"])
    assert admit([("a", 60), ("b", 40)], 100) == (["a", "b"], []), "합이 frames와 정확히 같으면 실행할 수 있습니다"
`,
    hints: [
      "`working_set`에서는 `refs`에서 잘라 낼 첫 위치부터 정합니다. 마지막 위치가 `t`이고 `window`개가 필요하므로 첫 위치는 `t + 1 - window`입니다. 참조가 적으면 이 값이 음수가 되므로 0으로 바꾸어야 합니다. `admit`에서는 선택한 작업 집합의 합을 변수에 저장합니다. 미룬 프로세스가 있어도 반복을 끝내지 않고 다음 프로세스를 확인합니다.",
      "`working_set`은 `set(refs[max(0, t + 1 - window): t + 1])`을 반환합니다. `refs[a: b]`는 위치 `b`를 포함하지 않으므로 끝을 `t + 1`로 지정합니다. `admit`은 `used = 0`으로 시작해 `for name, size in demands:`로 하나씩 확인합니다. `if used + size <= frames:`이면 `used += size`와 `running.append(name)`을 실행하고, 아니면 `waiting.append(name)`을 실행합니다.",
    ],
    solution: py`
def working_set(refs, t, window):
    return set(refs[max(0, t + 1 - window): t + 1])

def admit(demands, frames):
    running, waiting = [], []
    used = 0
    for name, size in demands:
        if used + size <= frames:
            used += size
            running.append(name)
        else:
            waiting.append(name)
    return running, waiting

refs = [1, 2, 1, 3, 4, 4, 4, 3, 4]
print([sorted(working_set(refs, t, 4)) for t in range(len(refs))])
print(admit([("web", 40), ("db", 50), ("batch", 30), ("log", 10)], 100))
`,
  },
]);
