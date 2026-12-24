import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "vruntime 스케줄러와 자다 깬 작업",
    prompt: md`
가중치 표 \`WEIGHT\`를 써서 공정 스케줄러의 핵심을 구현합니다.

1. \`shares(nices)\`: nice 값 리스트를 받아 작업별 CPU 몫(0~1)을 리스트로 돌려줍니다.
2. \`fair_run(tasks, slice_ms, count)\`: \`tasks\`는 \`{이름: nice}\`입니다. vruntime이 가장 작은 작업을 \`slice_ms\`만큼 실행하기를 \`count\`번 되풀이하고 \`{이름: 실행한 ms}\`를 돌려줍니다. vruntime이 같으면 \`tasks\`에 먼저 적힌 작업을 고릅니다.
3. \`wake(vruntimes, name, bonus)\`: 자고 있던 \`name\`이 깨어날 때의 새 vruntime을 돌려줍니다. 나머지 작업의 가장 작은 vruntime에서 \`bonus\`를 뺀 값과 자기 값 가운데 **큰 쪽**입니다. \`vruntimes\`는 \`{이름: vruntime}\`이고 바꾸지 않습니다.
`,
    starter: py`
WEIGHT = {-5: 3121, 0: 1024, 1: 820, 5: 335, 10: 110, 19: 15}

def shares(nices):
    # TODO: 가중치의 합에 대한 비율을 구합니다.
    return [0.0 for _ in nices]

def fair_run(tasks, slice_ms, count):
    vruntime = {name: 0.0 for name in tasks}
    ran = {name: 0 for name in tasks}
    # TODO: count번 동안 vruntime이 가장 작은 작업을 골라 실행합니다.
    return ran

def wake(vruntimes, name, bonus):
    # TODO: 오래 잔 작업이 밀린 몫을 한꺼번에 받지 못하게 합니다.
    return vruntimes[name]

print([round(s, 3) for s in shares([0, 0, 5])])
print(fair_run({"web": 0, "backup": 19}, 3, 1000))
print(wake({"batch": 10_000, "editor": 20}, "editor", 6))
`,
    tests: py`
@test("shares: 가중치에 비례한다")
def _():
    got = shares([0, 5])
    assert approx(got[0], 1024 / 1359) and approx(got[1], 335 / 1359)
    assert approx(sum(shares([0, 1, 5, 19])), 1.0)
    assert shares([19]) == [1.0], "혼자라면 nice 19도 전부 받습니다"

@test("fair_run: 실행 시간이 몫에 가까워진다")
def _():
    ran = fair_run({"A": 0, "B": 5}, 3, 1000)
    assert sum(ran.values()) == 3000
    assert abs(ran["A"] / 3000 - 1024 / 1359) < 0.01, f"A의 몫: {ran['A'] / 3000:.3f}"

@test("fair_run: 같은 nice면 번갈아 실행한다")
def _():
    assert fair_run({"A": 0, "B": 0}, 4, 5) == {"A": 12, "B": 8}

@test("wake: 오래 잔 작업의 값을 끌어올린다")
def _():
    v = {"batch": 10_000, "editor": 20}
    assert wake(v, "editor", 6) == 9_994, f"결과: {wake(v, 'editor', 6)}"
    assert v == {"batch": 10_000, "editor": 20}, "입력 딕셔너리를 바꾸면 안 됩니다"

@test("wake: 잠깐 잔 작업의 값은 그대로 둔다")
def _():
    assert wake({"a": 100, "b": 103, "c": 99}, "c", 6) == 99
`,
    hints: [
      "`shares`는 `total = sum(WEIGHT[n] for n in nices)`를 먼저 구합니다.",
      "`min(vruntime, key=vruntime.get)`은 값이 같을 때 먼저 적힌 이름을 돌려줍니다. 늘어나는 양은 `slice_ms * 1024 / WEIGHT[tasks[name]]`입니다.",
      "`wake`에서는 `floor = min(v for n, v in vruntimes.items() if n != name) - bonus`를 구해 `max(vruntimes[name], floor)`를 돌려줍니다.",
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
