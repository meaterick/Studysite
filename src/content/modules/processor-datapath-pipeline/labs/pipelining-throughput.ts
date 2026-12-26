import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "단계의 지연으로 실행 시간 구하기",
    prompt: md`
파이프라인의 실행 시간과, 단계를 나누었을 때의 변화를 계산합니다. \`stages\`는 단계마다의 지연(ps)을 담은 리스트입니다.

**1. \`run_time(n, stages, register)\`**: 명령어 \`n\`개의 실행 시간(ps)을 반환합니다. 클록 주기는 가장 느린 단계의 지연에 파이프라인 레지스터의 지연 \`register\`를 더한 값입니다. 정지는 없습니다.

**2. \`split_slowest(stages)\`**: 가장 느린 단계 하나를 지연이 같은 두 단계로 나눈 새 리스트를 반환합니다. 가장 느린 단계가 여러 개이면 앞에 있는 것을 나눕니다. 전달받은 리스트는 바꾸지 않습니다.

**3. \`splits_needed(stages, target)\`**: 가장 느린 단계의 지연이 \`target\` ps 이하가 될 때까지 \`split_slowest\`를 반복해야 하는 횟수를 반환합니다.

| 호출 | 결과 |
| --- | --- |
| \`run_time(3, [200, 100, 200, 200, 100], 0)\` | 1400 |
| \`split_slowest([200, 100, 200])\` | \`[100, 100, 100, 200]\` |
| \`splits_needed([200, 100, 200, 200, 100], 100)\` | 3 |
`,
    starter: py`
def run_time(n, stages, register):
    # TODO: 클록 주기와 클록 수를 곱합니다.
    return 0

def split_slowest(stages):
    # TODO: 가장 느린 단계를 둘로 나눈 새 리스트를 만듭니다.
    return list(stages)

def splits_needed(stages, target):
    # TODO: 조건을 만족할 때까지 나눈 횟수를 셉니다.
    return 0

five = [200, 100, 200, 200, 100]
print(run_time(3, five, 0), run_time(3, five, 20))
print(split_slowest(five), splits_needed(five, 100))
`,
    tests: py`
FIVE = [200, 100, 200, 200, 100]

@test("run_time: 본문의 예")
def _():
    assert run_time(3, FIVE, 0) == 1400, f"결과: {run_time(3, FIVE, 0)}"
    assert run_time(1, FIVE, 0) == 1000, f"명령어 하나의 결과: {run_time(1, FIVE, 0)}"

@test("run_time: 레지스터의 지연을 클록마다 더한다")
def _():
    assert run_time(3, FIVE, 20) == 1540, f"결과: {run_time(3, FIVE, 20)}"
    assert run_time(20, [150, 120, 250, 200, 80], 20) == 6480, f"결과: {run_time(20, [150, 120, 250, 200, 80], 20)}"

@test("split_slowest: 앞에 있는 가장 느린 단계를 나눈다")
def _():
    assert split_slowest([200, 100, 200]) == [100, 100, 100, 200], f"결과: {split_slowest([200, 100, 200])}"
    assert split_slowest([80, 150, 120]) == [80, 75, 75, 120], f"결과: {split_slowest([80, 150, 120])}"

@test("split_slowest: 전달받은 리스트를 바꾸지 않는다")
def _():
    given = [300, 500]
    split_slowest(given)
    assert given == [300, 500], f"호출한 뒤의 리스트: {given}"

@test("splits_needed: 모든 단계가 목표 이하가 될 때까지 나눈다")
def _():
    got = [splits_needed(FIVE, 100), splits_needed(FIVE, 200), splits_needed([800], 100), splits_needed([800], 400)]
    assert got == [3, 0, 7, 1], f"결과: {got}"
`,
    hints: [
      "클록 수는 `n + len(stages) - 1`입니다. 레지스터의 지연은 전체에 한 번이 아니라 클록마다 더해집니다.",
      "`stages.index(max(stages))`는 가장 큰 값이 처음 나오는 위치입니다. 그 앞의 부분, 절반씩 나눈 두 값, 그 뒤의 부분을 이어 붙입니다.",
      "`i = stages.index(max(stages))`, `half = stages[i] / 2`로 두고 `return stages[:i] + [half, half] + stages[i + 1:]`을 반환합니다. `splits_needed`는 `while max(stages) > target:`에서 나누며 횟수를 셉니다.",
    ],
    solution: py`
def run_time(n, stages, register):
    clock = max(stages) + register
    return (n + len(stages) - 1) * clock

def split_slowest(stages):
    i = stages.index(max(stages))
    half = stages[i] / 2
    return stages[:i] + [half, half] + stages[i + 1:]

def splits_needed(stages, target):
    count = 0
    while max(stages) > target:
        stages = split_slowest(stages)
        count += 1
    return count

five = [200, 100, 200, 200, 100]
print(run_time(3, five, 0), run_time(3, five, 20))
print(split_slowest(five), splits_needed(five, 100))
`,
  },
  {
    key: "ex2",
    title: "클록마다 단계에 있는 명령어 찾기",
    prompt: md`
정지가 없는 5단계 파이프라인에서 명령어의 위치를 구합니다. 첫 명령어의 번호는 0이고, \`i\`번 명령어는 클록 \`i + 1\`에 IF를 시작합니다.

**1. \`stage_at(i, clock)\`**: \`i\`번 명령어가 클록 \`clock\`에 있는 단계의 이름을 반환합니다. 아직 시작하지 않았거나 이미 끝났으면 \`None\`을 반환합니다.

**2. \`occupancy(n, clock)\`**: 명령어 \`n\`개를 실행할 때, 클록 \`clock\`에 각 단계에 있는 명령어의 번호를 \`{"IF": 3, "ID": 2, …}\` 형태의 딕셔너리로 반환합니다. 명령어가 없는 단계는 넣지 않습니다.

**3. \`memory_conflicts(ops)\`**: 명령어 메모리와 데이터 메모리가 하나로 합쳐져 있고 한 클록에 한 번만 접근할 수 있다고 가정합니다. \`ops\`는 명령어의 이름을 순서대로 담은 리스트입니다. IF에 있는 명령어와 MEM에 있는 \`lw\` 또는 \`sw\`가 같은 클록에 메모리를 사용하는 클록의 번호를 작은 것부터 리스트로 반환합니다.

예를 들어 \`memory_conflicts(["lw", "add", "add", "add", "add"])\`는 \`[4]\`입니다. 클록 4에 \`lw\`가 MEM에 있고 3번 명령어가 IF에 있습니다.
`,
    starter: py`
STAGES = ["IF", "ID", "EX", "MEM", "WB"]

def stage_at(i, clock):
    # TODO: 시작한 뒤 지난 클록 수로 단계를 정합니다.
    return None

def occupancy(n, clock):
    # TODO: 명령어마다 단계를 구해 딕셔너리에 저장합니다.
    return {}

def memory_conflicts(ops):
    # TODO: IF와 MEM이 겹치는 클록을 찾습니다.
    return []

print(stage_at(0, 4), stage_at(3, 4), stage_at(5, 4))
print(occupancy(4, 4))
print(memory_conflicts(["lw", "add", "add", "add", "add"]))
`,
    tests: py`
@test("stage_at: 단계마다 한 클록씩 지난다")
def _():
    got = [stage_at(0, c) for c in range(1, 7)]
    assert got == ["IF", "ID", "EX", "MEM", "WB", None], f"0번 명령어의 단계: {got}"
    got = [stage_at(2, c) for c in range(1, 5)]
    assert got == [None, None, "IF", "ID"], f"2번 명령어의 단계: {got}"

@test("occupancy: 다섯 단계에 서로 다른 명령어가 있다")
def _():
    got = occupancy(10, 7)
    assert got == {"IF": 6, "ID": 5, "EX": 4, "MEM": 3, "WB": 2}, f"결과: {got}"

@test("occupancy: 시작할 때와 끝날 때는 빈 단계가 있다")
def _():
    assert occupancy(4, 1) == {"IF": 0}, f"클록 1의 결과: {occupancy(4, 1)}"
    assert occupancy(3, 6) == {"MEM": 2, "WB": 1}, f"클록 6의 결과: {occupancy(3, 6)}"
    assert occupancy(3, 9) == {}, f"클록 9의 결과: {occupancy(3, 9)}"

@test("memory_conflicts: 적재와 저장의 MEM이 인출과 겹친다")
def _():
    got = memory_conflicts(["lw", "add", "add", "add", "add"])
    assert got == [4], f"결과: {got}"
    got = memory_conflicts(["lw", "sw", "add", "lw", "add", "add", "add", "add"])
    assert got == [4, 5, 7], f"결과: {got}"

@test("memory_conflicts: 인출할 명령어가 없으면 겹치지 않는다")
def _():
    assert memory_conflicts(["add"] * 8) == [], f"결과: {memory_conflicts(['add'] * 8)}"
    assert memory_conflicts(["lw", "lw", "lw"]) == [], f"결과: {memory_conflicts(['lw', 'lw', 'lw'])}"
`,
    hints: [
      "`i`번 명령어는 클록 `i + 1`에 시작하므로 지난 클록 수는 `clock - (i + 1)`입니다. 이 값이 0부터 4까지일 때만 단계가 있습니다.",
      "음수를 인덱스로 사용하면 Python은 리스트의 뒤에서부터 읽습니다. 범위를 먼저 확인해야 합니다.",
      "`memory_conflicts`에서는 `range(1, len(ops) + 5)`의 클록마다 `now = occupancy(len(ops), clock)`을 구하고, `\"IF\" in now and \"MEM\" in now and ops[now[\"MEM\"]] in (\"lw\", \"sw\")`인지 확인합니다.",
    ],
    solution: py`
STAGES = ["IF", "ID", "EX", "MEM", "WB"]

def stage_at(i, clock):
    passed = clock - (i + 1)
    return STAGES[passed] if 0 <= passed < 5 else None

def occupancy(n, clock):
    found = {}
    for i in range(n):
        stage = stage_at(i, clock)
        if stage:
            found[stage] = i
    return found

def memory_conflicts(ops):
    clocks = []
    for clock in range(1, len(ops) + 5):
        now = occupancy(len(ops), clock)
        if "IF" in now and "MEM" in now and ops[now["MEM"]] in ("lw", "sw"):
            clocks.append(clock)
    return clocks

print(stage_at(0, 4), stage_at(3, 4), stage_at(5, 4))
print(occupancy(4, 4))
print(memory_conflicts(["lw", "add", "add", "add", "add"]))
`,
  },
]);
