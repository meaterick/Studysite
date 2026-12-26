import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "vruntime 스케줄러와 대기 상태에서 돌아온 작업",
    prompt: md`
공정 스케줄러의 핵심 계산을 함수 세 개로 작성합니다. nice 값마다 정해진 가중치는 시작 코드의 \`WEIGHT\`에 있습니다. 예를 들어 \`WEIGHT[5]\`는 335입니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`shares(nices)\` | nice 값의 리스트 | 작업별 CPU 몫(0부터 1까지의 수)을 같은 순서로 저장한 리스트 |
| \`fair_run(tasks, slice_ms, count)\` | \`{이름: nice 값}\`, 한 번에 실행할 시간(ms), 선택할 횟수 | \`{이름: 실행한 시간(ms)}\` |
| \`wake(vruntimes, name, bonus)\` | \`{이름: vruntime}\`, 준비 상태로 바뀐 작업의 이름, 뺄 값 | 그 작업의 새 vruntime |

**규칙**

1. \`shares\`: 몫은 자기 가중치를 \`nices\`에 있는 모든 작업의 가중치 합으로 나눈 값입니다.
2. \`fair_run\`: 모든 작업의 vruntime은 0에서 시작합니다. vruntime이 가장 작은 작업을 선택해 \`slice_ms\`만큼 실행하는 일을 \`count\`번 반복합니다. 값이 같으면 \`tasks\`에 먼저 저장된 작업을 선택합니다.
3. \`fair_run\`: 선택한 작업의 실행한 시간에는 \`slice_ms\`를 더하고, vruntime에는 \`slice_ms × 1024 ÷ 가중치\`를 더합니다.
4. \`wake\`: \`name\`을 제외한 작업의 vruntime 가운데 가장 작은 값에서 \`bonus\`를 뺍니다. 이 값과 \`name\`의 현재 vruntime 가운데 **큰 값**을 반환합니다.
5. \`wake\`: 전달받은 딕셔너리 \`vruntimes\`의 내용은 바꾸지 않습니다.

**예**: 아래에서 \`shares\`의 결과는 소수 셋째 자리까지 반올림해 나타냈습니다. 함수에서는 반올림하지 않은 값을 반환합니다.

\`\`\`text
shares([0, 0, 5])                                 → [0.43, 0.43, 0.141]
fair_run({"A": 0, "B": 0}, 4, 5)                  → {"A": 12, "B": 8}
wake({"batch": 10000, "editor": 20}, "editor", 6) → 9994
\`\`\`

시작 코드의 \`10_000\`은 10000과 같은 수입니다. Python에서는 수를 읽기 쉽게 하려고 숫자 사이에 밑줄을 넣을 수 있습니다.
`,
    starter: py`
# nice 값: 가중치
WEIGHT = {-5: 3121, 0: 1024, 1: 820, 5: 335, 10: 110, 19: 15}

def shares(nices):
    # TODO: 각 작업의 가중치를 모든 작업의 가중치 합으로 나눕니다.
    return [0.0 for _ in nices]

def fair_run(tasks, slice_ms, count):
    vruntime = {name: 0.0 for name in tasks}
    ran = {name: 0 for name in tasks}
    # TODO: vruntime이 가장 작은 작업을 선택해 실행하는
    # 일을 count번 반복합니다.
    return ran

def wake(vruntimes, name, bonus):
    # TODO: 나머지 작업의 가장 작은 vruntime에서 bonus를 뺀 값과
    # 비교해 큰 값을 반환합니다.
    return vruntimes[name]

print([round(s, 3) for s in shares([0, 0, 5])])
print(fair_run({"web": 0, "backup": 19}, 3, 1000))
print(wake({"batch": 10_000, "editor": 20}, "editor", 6))
`,
    tests: py`
@test("shares: 몫이 가중치에 비례한다")
def _():
    got = shares([0, 5])
    assert approx(got[0], 1024 / 1359) and approx(got[1], 335 / 1359)
    assert approx(sum(shares([0, 1, 5, 19])), 1.0)
    assert shares([19]) == [1.0], "작업이 하나뿐이면 nice 값과 관계없이 몫은 1.0이어야 합니다"

@test("fair_run: 실행한 시간의 비율이 몫에 가깝다")
def _():
    ran = fair_run({"A": 0, "B": 5}, 3, 1000)
    assert sum(ran.values()) == 3000
    assert abs(ran["A"] / 3000 - 1024 / 1359) < 0.01, f"A의 몫: {ran['A'] / 3000:.3f}"

@test("fair_run: nice 값이 같으면 번갈아 실행한다")
def _():
    assert fair_run({"A": 0, "B": 0}, 4, 5) == {"A": 12, "B": 8}

@test("wake: 오래 대기한 작업의 vruntime을 높인다")
def _():
    v = {"batch": 10_000, "editor": 20}
    assert wake(v, "editor", 6) == 9_994, f"결과: {wake(v, 'editor', 6)}"
    assert v == {"batch": 10_000, "editor": 20}, "전달받은 딕셔너리의 내용을 바꾸면 안 됩니다"

@test("wake: 잠깐 대기한 작업의 vruntime은 그대로 반환한다")
def _():
    assert wake({"a": 100, "b": 103, "c": 99}, "c", 6) == 99
`,
    hints: [
      "함수를 하나씩 작성합니다. `shares`에서는 모든 작업의 가중치 합을 먼저 구한 뒤, 각 작업의 가중치를 그 합으로 나눕니다. `fair_run`에서는 작업 선택, 실행한 시간 더하기, vruntime 더하기를 차례로 `count`번 반복합니다. `wake`에서는 `name`을 제외한 작업의 가장 작은 vruntime부터 구합니다.",
      "`tasks[name]`은 가중치가 아니라 nice 값입니다. 가중치는 `WEIGHT[tasks[name]]`으로 구합니다. `min(vruntime, key=vruntime.get)`은 값이 같을 때 먼저 저장된 이름을 반환하므로 따로 비교하지 않아도 됩니다. `wake`에서 `name`을 제외하지 않으면 자기 값이 가장 작은 값이 되어 vruntime이 높아지지 않습니다.",
      "`shares`는 `total = sum(WEIGHT[n] for n in nices)`를 구하고 `[WEIGHT[n] / total for n in nices]`를 반환합니다.\n\n`fair_run`은 `for _ in range(count):` 아래에서 `name = min(vruntime, key=vruntime.get)`으로 작업을 선택합니다. 이어서 `ran[name] += slice_ms`를 실행합니다. 마지막으로 `vruntime[name] += slice_ms * 1024 / WEIGHT[tasks[name]]`을 실행합니다.\n\n`wake`는 `floor = min(v for n, v in vruntimes.items() if n != name) - bonus`를 구합니다. 그다음 `max(vruntimes[name], floor)`를 반환합니다.",
    ],
    solution: py`
WEIGHT = {-5: 3121, 0: 1024, 1: 820, 5: 335, 10: 110, 19: 15}

def shares(nices):
    total = sum(WEIGHT[n] for n in nices)
    return [WEIGHT[n] / total for n in nices]

def fair_run(tasks, slice_ms, count):
    vruntime = {name: 0.0 for name in tasks}
    ran = {name: 0 for name in tasks}
    for _ in range(count):
        name = min(vruntime, key=vruntime.get)
        ran[name] += slice_ms
        vruntime[name] += slice_ms * 1024 / WEIGHT[tasks[name]]
    return ran

def wake(vruntimes, name, bonus):
    floor = min(v for n, v in vruntimes.items() if n != name) - bonus
    return max(vruntimes[name], floor)

print([round(s, 3) for s in shares([0, 0, 5])])
print(fair_run({"web": 0, "backup": 19}, 3, 1000))
print(wake({"batch": 10_000, "editor": 20}, "editor", 6))
`,
  },
]);
