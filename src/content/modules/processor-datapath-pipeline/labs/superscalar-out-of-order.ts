import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "의존 찾기와 레지스터 이름 바꾸기",
    prompt: md`
명령어 사이의 의존을 찾고, 이름을 바꾸어 RAW만 남기는 함수를 작성합니다. 명령어는 \`(이름, 쓰는 레지스터, 읽는 레지스터의 리스트)\`입니다.

**1. \`kinds(first, second)\`**: 뒤의 명령어 \`second\`가 앞의 명령어 \`first\`에 갖는 의존을 \`"RAW"\`, \`"WAR"\`, \`"WAW"\`의 순서로 담은 리스트를 반환합니다. 의존이 없으면 빈 리스트입니다.

**2. \`rename(program)\`**: 레지스터의 이름을 바꾼 새 프로그램을 반환합니다.

- \`i\`번 명령어(0부터)가 쓰는 레지스터의 새 이름은 \`"p0"\`, \`"p1"\`처럼 \`p\`와 번호를 붙인 것입니다.
- 읽는 레지스터는 그 레지스터에 마지막으로 쓴 앞 명령어의 새 이름으로 바꿉니다. 앞에서 쓴 명령어가 없으면 이름을 그대로 둡니다.
- 한 명령어 안에서는 읽는 레지스터를 먼저 바꾸고, 그다음 새 이름을 배정합니다.

예를 들어 \`[("add", "t0", ["t0", "a0"]), ("add", "t0", ["t0", "a1"])]\`은 \`[("add", "p0", ["t0", "a0"]), ("add", "p1", ["p0", "a1"])]\`이 됩니다.
`,
    starter: py`
def kinds(first, second):
    _, w1, r1 = first
    _, w2, r2 = second
    # TODO: 세 의존을 차례로 확인합니다.
    return []

def rename(program):
    latest = {}  # 레지스터의 이름 -> 마지막으로 배정한 새 이름
    result = []
    for i, (op, rd, sources) in enumerate(program):
        # TODO: 읽는 레지스터를 바꾸고 새 이름을 배정합니다.
        result.append((op, rd, sources))
    return result

program = [
    ("lw", "t0", ["a0"]),
    ("add", "t1", ["t0", "a1"]),
    ("sub", "t2", ["a2", "a3"]),
    ("mul", "t3", ["t2", "a4"]),
    ("add", "t4", ["t1", "t3"]),
    ("lw", "t0", ["a0"]),
    ("add", "t5", ["t0", "a1"]),
]
for name, p in [("바꾸기 전", program),
                ("바꾼 뒤", rename(program))]:
    found = [(i + 1, j + 1, k) for j in range(len(p))
             for i in range(j) for k in kinds(p[i], p[j])]
    print(name, found)
`,
    tests: py`
PROGRAM = [
    ("lw", "t0", ["a0"]),
    ("add", "t1", ["t0", "a1"]),
    ("sub", "t2", ["a2", "a3"]),
    ("mul", "t3", ["t2", "a4"]),
    ("add", "t4", ["t1", "t3"]),
    ("lw", "t0", ["a0"]),
    ("add", "t5", ["t0", "a1"]),
]

@test("kinds: 의존을 하나씩 구분한다")
def _():
    got = [
        kinds(("add", "t0", ["a0", "a1"]), ("sub", "t1", ["t0", "a2"])),
        kinds(("add", "t1", ["t0", "a1"]), ("sub", "t0", ["a2", "a3"])),
        kinds(("add", "t0", ["a0", "a1"]), ("sub", "t0", ["a2", "a3"])),
        kinds(("add", "t0", ["a0", "a1"]), ("sub", "t1", ["a0", "a1"])),
    ]
    assert got == [["RAW"], ["WAR"], ["WAW"], []], f"결과: {got}"

@test("kinds: 여러 의존을 정해진 순서로 담는다")
def _():
    got = kinds(("add", "t0", ["t0", "a0"]), ("add", "t0", ["t0", "a1"]))
    assert got == ["RAW", "WAR", "WAW"], f"결과: {got}"

@test("rename: 읽는 레지스터를 먼저 바꾼다")
def _():
    got = rename([("add", "t0", ["t0", "a0"]), ("add", "t0", ["t0", "a1"])])
    assert [tuple(g) for g in got] == [("add", "p0", ["t0", "a0"]), ("add", "p1", ["p0", "a1"])], f"결과: {got}"

@test("rename: 본문의 프로그램에서 RAW만 남는다")
def _():
    new = rename(PROGRAM)
    found = [(i + 1, j + 1, k) for j in range(7) for i in range(j) for k in kinds(new[i], new[j])]
    assert found == [(1, 2, "RAW"), (3, 4, "RAW"), (2, 5, "RAW"), (4, 5, "RAW"), (6, 7, "RAW")], f"남은 의존: {found}"

@test("rename: 전달받은 프로그램을 바꾸지 않는다")
def _():
    rename(PROGRAM)
    assert PROGRAM[1] == ("add", "t1", ["t0", "a1"]), f"호출한 뒤의 명령어: {PROGRAM[1]}"
`,
    hints: [
      "의존의 이름은 뒤의 명령어가 하는 일부터 읽습니다. RAW는 뒤의 명령어가 읽고(R) 앞의 명령어가 쓴(W) 경우입니다.",
      "`rename`에서 `latest`를 먼저 바꾸면 `add t0, t0, a0`이 자기 자신의 결과를 읽게 됩니다. 읽는 레지스터를 바꾼 뒤에 `latest[rd]`를 고칩니다.",
      "`kinds`는 `(w1 in r2, \"RAW\")`, `(w2 in r1, \"WAR\")`, `(w1 == w2, \"WAW\")`를 차례로 확인합니다. `rename`에서는 `new = [latest.get(r, r) for r in sources]`를 구하고 `latest[rd] = f\"p{i}\"`로 배정합니다.",
    ],
    solution: py`
def kinds(first, second):
    _, w1, r1 = first
    _, w2, r2 = second
    checks = [(w1 in r2, "RAW"), (w2 in r1, "WAR"), (w1 == w2, "WAW")]
    return [name for found, name in checks if found]

def rename(program):
    latest = {}  # 레지스터의 이름 -> 마지막으로 배정한 새 이름
    result = []
    for i, (op, rd, sources) in enumerate(program):
        new = [latest.get(r, r) for r in sources]
        latest[rd] = f"p{i}"
        result.append((op, latest[rd], new))
    return result

program = [
    ("lw", "t0", ["a0"]),
    ("add", "t1", ["t0", "a1"]),
    ("sub", "t2", ["a2", "a3"]),
    ("mul", "t3", ["t2", "a4"]),
    ("add", "t4", ["t1", "t3"]),
    ("lw", "t0", ["a0"]),
    ("add", "t5", ["t0", "a1"]),
]
for name, p in [("바꾸기 전", program),
                ("바꾼 뒤", rename(program))]:
    found = [(i + 1, j + 1, k) for j in range(len(p))
             for i in range(j) for k in kinds(p[i], p[j])]
    print(name, found)
`,
  },
  {
    key: "ex2",
    title: "발행 시간표 만들기",
    prompt: md`
이름 바꾸기가 끝난 프로그램에서 명령어마다 실행을 시작하는 클록을 구합니다. RAW 의존만 남아 있으므로 입력이 준비되는 시각과 발행 폭만 확인하면 됩니다.

**1. \`schedule(program, width, out_of_order)\`**

- 전달받는 값: 명령어 리스트, 발행 폭, 비순차 실행이면 \`True\`
- 반환하는 값: 명령어마다의 시작 클록을 담은 리스트. 첫 클록은 1입니다.

프로그램의 앞에 있는 명령어부터 다음 조건을 모두 만족하는 가장 이른 클록을 정합니다.

1. 읽는 레지스터의 값이 모두 준비되어 있어야 합니다. 앞 명령어가 클록 \`c\`에 시작했고 걸리는 시간이 \`latency\`이면 클록 \`c + latency\`부터 사용할 수 있습니다.
2. 비순차 실행이 아니면 바로 앞 명령어의 시작 클록보다 빠를 수 없습니다. 같은 클록에는 시작할 수 있습니다.
3. 그 클록에 이미 시작한 명령어가 \`width\`개보다 적어야 합니다.

**2. \`ipc(program, width, out_of_order)\`**: 명령어의 수를 전체 클록 수로 나눈 값을 반환합니다. 전체 클록 수는 결과가 가장 늦게 나오는 명령어가 끝나는 클록입니다. 클록 \`c\`에 시작한 명령어는 클록 \`c + latency - 1\`에 끝납니다.

걸리는 시간은 시작 코드의 \`latency_of\`로 구합니다.
`,
    starter: py`
def latency_of(op):
    return {"lw": 3, "mul": 3}.get(op, 1)

def schedule(program, width, out_of_order):
    ready = {}  # 레지스터 -> 값을 사용할 수 있는 첫 클록
    starts = []
    for op, rd, sources in program:
        clock = 1
        # TODO: 세 조건을 만족하는 클록을 찾습니다.
        starts.append(clock)
    return starts

def ipc(program, width, out_of_order):
    # TODO: 전체 클록 수를 구해 나눕니다.
    return 0.0

program = [
    ("lw", "p0", ["a0"]),
    ("add", "p1", ["p0", "a1"]),
    ("sub", "p2", ["a2", "a3"]),
    ("mul", "p3", ["p2", "a4"]),
    ("add", "p4", ["p1", "p3"]),
    ("lw", "p5", ["a0"]),
    ("add", "p6", ["p5", "a1"]),
]
for width in [1, 2]:
    for out_of_order in [False, True]:
        print(width, out_of_order,
              schedule(program, width, out_of_order),
              ipc(program, width, out_of_order))
`,
    tests: py`
P = [
    ("lw", "p0", ["a0"]),
    ("add", "p1", ["p0", "a1"]),
    ("sub", "p2", ["a2", "a3"]),
    ("mul", "p3", ["p2", "a4"]),
    ("add", "p4", ["p1", "p3"]),
    ("lw", "p5", ["a0"]),
    ("add", "p6", ["p5", "a1"]),
]

@test("schedule: 프로그램 순서")
def _():
    assert schedule(P, 1, False) == [1, 4, 5, 6, 9, 10, 13], f"폭 1의 결과: {schedule(P, 1, False)}"
    assert schedule(P, 2, False) == [1, 4, 4, 5, 8, 8, 11], f"폭 2의 결과: {schedule(P, 2, False)}"

@test("schedule: 비순차 실행")
def _():
    assert schedule(P, 1, True) == [1, 4, 2, 3, 6, 5, 8], f"폭 1의 결과: {schedule(P, 1, True)}"
    assert schedule(P, 2, True) == [1, 4, 1, 2, 5, 2, 5], f"폭 2의 결과: {schedule(P, 2, True)}"
    assert schedule(P, 4, True) == [1, 4, 1, 2, 5, 1, 4], f"폭 4의 결과: {schedule(P, 4, True)}"

@test("schedule: 차례로 이어진 의존은 발행 폭을 늘려도 줄지 않는다")
def _():
    chain = [("mul", f"p{i}", [f"p{i - 1}"]) for i in range(4)]
    assert schedule(chain, 8, True) == [1, 4, 7, 10], f"결과: {schedule(chain, 8, True)}"

@test("schedule: 관계없는 명령어는 발행 폭만큼 동시에 시작한다")
def _():
    free = [("add", f"p{i}", ["a0"]) for i in range(6)]
    assert schedule(free, 2, True) == [1, 1, 2, 2, 3, 3], f"결과: {schedule(free, 2, True)}"
    assert schedule(free, 4, False) == [1, 1, 1, 1, 2, 2], f"결과: {schedule(free, 4, False)}"

@test("ipc: 가장 늦게 끝나는 명령어를 기준으로 한다")
def _():
    assert approx(ipc(P, 1, False), 7 / 13, 1e-9), f"결과: {ipc(P, 1, False)}"
    assert approx(ipc(P, 2, True), 1.4, 1e-9), f"결과: {ipc(P, 2, True)}"
    early = [("mul", "p0", ["a0"]), ("add", "p1", ["a1"])]
    assert approx(ipc(early, 2, True), 2 / 3, 1e-9), f"곱셈이 나중에 끝나는 경우의 결과: {ipc(early, 2, True)}"
`,
    hints: [
      "앞에서부터 한 명령어씩 정합니다. 먼저 1번과 2번 조건으로 가능한 가장 이른 클록을 구하고, 그 클록이 가득 찼으면 다음 클록으로 넘어갑니다.",
      "앞에서 쓴 명령어가 없는 레지스터는 처음부터 사용할 수 있으므로 `ready.get(r, 1)`로 읽습니다. 한 클록에 시작한 명령어의 수는 `starts.count(clock)`입니다.",
      "`clock = max(ready.get(r, 1) for r in sources)` 다음에 `if not out_of_order and starts: clock = max(clock, starts[-1])`과 `while starts.count(clock) >= width: clock += 1`을 작성합니다. 정한 뒤에는 `ready[rd] = clock + latency_of(op)`입니다.",
    ],
    solution: py`
def latency_of(op):
    return {"lw": 3, "mul": 3}.get(op, 1)

def schedule(program, width, out_of_order):
    ready = {}  # 레지스터 -> 값을 사용할 수 있는 첫 클록
    starts = []
    for op, rd, sources in program:
        clock = max(ready.get(r, 1) for r in sources)
        if not out_of_order and starts:
            clock = max(clock, starts[-1])
        while starts.count(clock) >= width:
            clock += 1
        starts.append(clock)
        ready[rd] = clock + latency_of(op)
    return starts

def ipc(program, width, out_of_order):
    starts = schedule(program, width, out_of_order)
    clocks = max(s + latency_of(ins[0]) - 1
                 for s, ins in zip(starts, program))
    return len(program) / clocks

program = [
    ("lw", "p0", ["a0"]),
    ("add", "p1", ["p0", "a1"]),
    ("sub", "p2", ["a2", "a3"]),
    ("mul", "p3", ["p2", "a4"]),
    ("add", "p4", ["p1", "p3"]),
    ("lw", "p5", ["a0"]),
    ("add", "p6", ["p5", "a1"]),
]
for width in [1, 2]:
    for out_of_order in [False, True]:
        print(width, out_of_order,
              schedule(program, width, out_of_order),
              ipc(program, width, out_of_order))
`,
  },
]);
