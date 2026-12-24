import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "연속 할당기 만들기",
    prompt: md`
빈 구역의 목록 \`holes\`로 메모리를 나누어 주고 돌려받는 할당기를 완성합니다. 빈 구역은 \`(시작, 크기)\` 튜플이고 시작 주소 순서로 정렬되어 있습니다. 모든 함수는 입력 리스트를 바꾸지 않습니다.

1. \`translate(va, base, limit)\`: 물리 주소를 돌려줍니다. 가상 주소가 0보다 작거나 한계 이상이면 \`ValueError\`를 일으킵니다.
2. \`allocate(holes, size, how)\`: \`how\`는 \`"first"\`, \`"best"\`, \`"worst"\`입니다. \`(할당한 시작 주소, 새 빈 구역 목록)\`을 돌려줍니다. 고른 구역의 앞부분을 쓰고, 남은 크기가 0이면 목록에서 뺍니다. 넣을 곳이 없으면 \`(None, 원래 목록의 복사본)\`입니다. 크기가 같은 구역은 앞의 것을 고릅니다.
3. \`release(holes, start, size)\`: 돌려받은 구역을 넣은 새 목록을 돌려줍니다. **맞닿은 빈 구역은 하나로 합칩니다.**
`,
    starter: py`
def translate(va, base, limit):
    # TODO: 한계를 확인한 뒤 베이스를 더합니다.
    return va

def allocate(holes, size, how):
    fit = [h for h in holes if h[1] >= size]
    # TODO: 넣을 곳이 없으면 (None, 복사본), 있으면 how에 따라 하나를 고릅니다.

    # TODO: 고른 구역을 줄이거나 뺀 새 목록을 만듭니다.
    return None, list(holes)

def release(holes, start, size):
    merged = []
    for s, n in sorted([*holes, (start, size)]):
        # TODO: 앞 구역의 끝이 s와 같으면 합치고, 아니면 덧붙입니다.
        merged.append((s, n))
    return merged

holes = [(0, 100), (200, 500), (800, 200), (1100, 300), (1500, 600)]
print(translate(100, 32768, 16384))
print(allocate(holes, 212, "best"))
print(release([(0, 100), (300, 50)], 100, 200))
`,
    tests: py`
HOLES = [(0, 100), (200, 500), (800, 200), (1100, 300), (1500, 600)]

@test("translate: 한계 안이면 베이스를 더한다")
def _():
    assert translate(100, 32768, 16384) == 32868
    assert translate(16383, 32768, 16384) == 49151

@test("translate: 한계를 벗어나면 ValueError")
def _():
    for bad in (16384, 20000, -1):
        try:
            translate(bad, 32768, 16384)
        except ValueError:
            continue
        raise AssertionError(f"가상 주소 {bad}는 ValueError를 일으켜야 합니다")

@test("allocate: 배치 방법마다 다른 구역을 고른다")
def _():
    assert allocate(HOLES, 212, "first")[0] == 200
    assert allocate(HOLES, 212, "best")[0] == 1100
    assert allocate(HOLES, 212, "worst")[0] == 1500

@test("allocate: 최적 적합만 네 요청을 모두 넣는다")
def _():
    def run(how):
        holes, starts = HOLES, []
        for size in (212, 417, 112, 426):
            start, holes = allocate(holes, size, how)
            starts.append(start)
        return starts, holes
    starts, holes = run("first")
    assert starts == [200, 1500, 412, None], f"최초 적합 결과: {starts}"
    assert sum(n for _, n in holes) == 959
    assert run("best")[0] == [1100, 200, 800, 1500], f"최적 적합 결과: {run('best')[0]}"
    assert run("worst")[0][-1] is None

@test("allocate: 꼭 맞으면 구역을 빼고 입력은 바꾸지 않는다")
def _():
    holes = [(0, 10), (20, 5)]
    assert allocate(holes, 5, "best") == (20, [(0, 10)])
    assert holes == [(0, 10), (20, 5)]

@test("release: 앞뒤로 맞닿은 구역을 합친다")
def _():
    assert release([(0, 100), (300, 50)], 100, 200) == [(0, 350)]
    assert release([(0, 10)], 20, 5) == [(0, 10), (20, 5)], "맞닿지 않으면 따로 둡니다"
    assert release([], 7, 3) == [(7, 3)]
`,
    hints: [
      "`fit[0]`, `min(fit, key=lambda h: h[1])`, `max(fit, key=lambda h: h[1])`이 각각 최초, 최적, 최악 적합입니다. `min`과 `max`는 같은 값이면 앞의 것을 돌려줍니다.",
      "고른 구역이 `(s, n)`이면 남은 구역은 `(s + size, n - size)`입니다. `n - size`가 0이면 넣지 않습니다. 다른 구역은 그대로 옮깁니다.",
      "`release`에서는 `if merged and merged[-1][0] + merged[-1][1] == s:`이면 `merged[-1] = (merged[-1][0], merged[-1][1] + n)`으로 합칩니다.",
    ],
    solution: py`
def translate(va, base, limit):
    if not 0 <= va < limit:
        raise ValueError(f"가상 주소 {va}가 한계 {limit}을 벗어났습니다")
    return base + va

def allocate(holes, size, how):
    fit = [h for h in holes if h[1] >= size]
    if not fit:
        return None, list(holes)
    if how == "first":
        chosen = fit[0]
    elif how == "best":
        chosen = min(fit, key=lambda h: h[1])
    else:
        chosen = max(fit, key=lambda h: h[1])
    after = []
    for s, n in holes:
        if (s, n) != chosen:
            after.append((s, n))
        elif n > size:
            after.append((s + size, n - size))
    return chosen[0], after

def release(holes, start, size):
    merged = []
    for s, n in sorted([*holes, (start, size)]):
        if merged and merged[-1][0] + merged[-1][1] == s:
            merged[-1] = (merged[-1][0], merged[-1][1] + n)
        else:
            merged.append((s, n))
    return merged

holes = [(0, 100), (200, 500), (800, 200), (1100, 300), (1500, 600)]
print(translate(100, 32768, 16384))
print(allocate(holes, 212, "best"))
print(release([(0, 100), (300, 50)], 100, 200))
`,
  },
]);
