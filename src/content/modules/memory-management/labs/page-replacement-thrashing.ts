import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "LRU와 OPT의 폴트 수 세기",
    prompt: md`
참조열 \`refs\`와 프레임 수 \`frames\`를 받아 페이지 폴트 수를 돌려주는 두 함수를 완성합니다. 메모리는 처음에 비어 있습니다.

1. \`lru(refs, frames)\`: 가장 오래전에 쓴 페이지를 내보냅니다.
2. \`opt(refs, frames)\`: 앞으로 가장 늦게 쓰일 페이지를 내보냅니다. 다시 쓰이지 않는 페이지가 있으면 그 페이지를 먼저 내보냅니다.
`,
    starter: py`
def lru(refs, frames):
    memory, faults = [], 0              # 뒤에 있을수록 최근에 쓴 페이지
    for page in refs:
        # TODO: 있으면 순서만 고치고, 없으면 폴트로 세고 필요할 때 하나를 내보냅니다.
        pass
    return faults

def next_use(refs, i, page):
    """refs[i] 다음에 page가 처음 나오는 위치. 없으면 아주 큰 값"""
    # TODO: i + 1번부터 찾습니다.
    return len(refs)

def opt(refs, frames):
    memory, faults = [], 0
    for i, page in enumerate(refs):
        # TODO: 없으면 폴트로 세고, 자리가 없으면 next_use가 가장 큰 페이지를 내보냅니다.
        pass
    return faults

refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]
print("LRU", lru(refs, 3), "OPT", opt(refs, 3))
`,
    tests: py`
LOCAL = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]
BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]

@test("lru: 교과서 참조열의 폴트 수")
def _():
    assert lru(LOCAL, 3) == 12, f"결과: {lru(LOCAL, 3)}"
    assert [lru(BELADY, n) for n in (3, 4, 5)] == [10, 8, 5]

@test("lru: 작업 집합이 한 칸 모자라면 모두 폴트다")
def _():
    loop = [1, 2, 3, 4, 5] * 3
    assert (lru(loop, 5), lru(loop, 4)) == (5, 15)

@test("opt: 교과서 참조열의 폴트 수")
def _():
    assert opt(LOCAL, 3) == 9, f"결과: {opt(LOCAL, 3)}"
    assert [opt(BELADY, n) for n in (3, 4, 5)] == [7, 6, 5]

@test("opt: 다시 쓰이지 않는 페이지를 먼저 내보낸다")
def _():
    assert opt([1, 2, 3, 1, 2], 2) == 4, f"결과: {opt([1, 2, 3, 1, 2], 2)}"
    assert opt([1, 9, 2, 1, 2, 1], 2) == 3, "9는 다시 쓰이지 않으므로 2를 들일 때 내보냅니다"
`,
    hints: [
      "`lru`에서 `if page in memory: memory.remove(page)`로 뺀 뒤, 마지막에 언제나 `memory.append(page)`를 하면 순서가 맞습니다. 내보낼 페이지는 `memory.pop(0)`입니다.",
      "`next_use`는 `refs.index(page, i + 1)`을 쓰되, `page in refs[i + 1:]`일 때만 부릅니다. 없으면 `len(refs)`를 돌려줍니다.",
      "`opt`에서는 `memory.remove(max(memory, key=lambda p: next_use(refs, i, p)))`로 내보냅니다.",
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
    """refs[i] 다음에 page가 처음 나오는 위치. 없으면 아주 큰 값"""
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
1. \`working_set(refs, t, window)\`: \`t\`번째 참조(0부터 셈)까지 포함해 **최근 \`window\`번의 참조**에 나온 서로 다른 페이지의 집합을 돌려줍니다. 참조가 \`window\`번보다 적으면 있는 만큼만 봅니다.
2. \`admit(demands, frames)\`: \`demands\`는 \`[(프로세스 이름, 작업 집합의 크기), ...]\`입니다. 앞에서부터 차례로, 지금까지 받아들인 작업 집합의 합에 더해도 \`frames\`를 넘지 않는 프로세스만 받아들입니다. \`(받아들인 이름 리스트, 미룬 이름 리스트)\`를 돌려줍니다.
`,
    starter: py`
def working_set(refs, t, window):
    # TODO: refs에서 최근 window개를 잘라 집합으로 만듭니다.
    return set()

def admit(demands, frames):
    running, waiting = [], []
    # TODO: 합이 frames를 넘지 않을 때만 running에 넣습니다.
    return running, waiting

refs = [1, 2, 1, 3, 4, 4, 4, 3, 4]
print([sorted(working_set(refs, t, 4)) for t in range(len(refs))])
print(admit([("web", 40), ("db", 50), ("batch", 30), ("log", 10)], 100))
`,
    tests: py`
@test("working_set: 최근 참조만 본다")
def _():
    refs = [1, 2, 1, 3, 4, 4, 4, 3, 4]
    assert working_set(refs, 3, 4) == {1, 2, 3}
    assert working_set(refs, 8, 4) == {3, 4}, f"결과: {working_set(refs, 8, 4)}"

@test("working_set: 참조가 적으면 있는 만큼만 본다")
def _():
    assert working_set([5, 6, 7], 0, 10) == {5}
    assert working_set([5, 6, 7], 2, 10) == {5, 6, 7}

@test("admit: 합이 프레임 수를 넘지 않게 받아들인다")
def _():
    got = admit([("web", 40), ("db", 50), ("batch", 30), ("log", 10)], 100)
    assert got == (["web", "db", "log"], ["batch"]), f"결과: {got}"
    assert admit([("big", 200)], 100) == ([], ["big"])
    assert admit([("a", 60), ("b", 40)], 100) == (["a", "b"], []), "합이 정확히 같으면 들어갑니다"
`,
    hints: [
      "`refs[max(0, t + 1 - window): t + 1]`이 최근 `window`번의 참조입니다.",
      "`used = 0`을 두고, `if used + size <= frames:`일 때 `used += size`와 함께 받아들입니다.",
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
