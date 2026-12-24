import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "메모리 크기에 맞는 프로그램 수와 CPU 이용률",
    prompt: md`
다중 프로그래밍의 효과를 계산하는 세 함수를 완성합니다. \`p\`는 프로그램 하나의 I/O 대기 비율(0 이상 1 미만)입니다.

1. \`cpu_utilization(p, n)\`: 프로그램이 \`n\`개일 때의 CPU 이용률 \`1 - p ** n\`을 돌려줍니다.
2. \`min_jobs(p, target)\`: 이용률이 \`target\` 이상이 되는 **가장 작은** 프로그램 수를 돌려줍니다. 1개부터 하나씩 늘려 가며 확인합니다.
3. \`plan(memory_gib, kernel_gib, job_gib, p)\`: 커널이 쓰는 메모리를 뺀 나머지에 프로그램이 몇 개 들어가는지 구해 딕셔너리 \`{"jobs": 개수, "utilization": 이용률}\`을 돌려줍니다. 이용률은 소수 셋째 자리로 반올림합니다.
`,
    starter: py`
def cpu_utilization(p, n):
    # TODO: 1 - p의 n제곱을 돌려줍니다.
    return 0.0

def min_jobs(p, target):
    # TODO: 이용률이 target 이상이 되는 가장 작은 n을 찾습니다.
    return 0

def plan(memory_gib, kernel_gib, job_gib, p):
    # TODO: 들어갈 수 있는 프로그램 수와 그때의 이용률을 구합니다.
    return {"jobs": 0, "utilization": 0.0}

print(cpu_utilization(0.8, 4))
print(min_jobs(0.8, 0.9))
print(plan(8, 2, 2, 0.8))
`,
    tests: py`
@test("cpu_utilization: 1 - p**n")
def _():
    assert approx(cpu_utilization(0.8, 1), 0.2)
    assert approx(cpu_utilization(0.8, 4), 0.5904)
    assert approx(cpu_utilization(0.0, 1), 1.0), "I/O를 하지 않는 프로그램은 하나만 있어도 이용률이 1입니다"

@test("min_jobs: 목표를 처음 넘는 프로그램 수")
def _():
    assert min_jobs(0.8, 0.9) == 11, f"1 - 0.8**10 = 0.893, 1 - 0.8**11 = 0.914입니다. 결과: {min_jobs(0.8, 0.9)}"
    assert min_jobs(0.5, 0.75) == 2, "이용률이 목표와 같아도 조건을 만족합니다"
    assert min_jobs(0.0, 0.99) == 1

@test("plan: 커널 메모리를 빼고 프로그램 수를 구한다")
def _():
    got = plan(8, 2, 2, 0.8)
    assert got["jobs"] == 3, f"(8 - 2) // 2 = 3입니다. 결과: {got}"
    assert approx(got["utilization"], 0.488, 1e-9), f"결과: {got}"

@test("plan: 메모리를 늘릴 때의 이용률")
def _():
    assert plan(16, 2, 2, 0.8) == {"jobs": 7, "utilization": 0.79}
    assert plan(24, 2, 2, 0.8) == {"jobs": 11, "utilization": 0.914}
`,
    hints: [
      "`min_jobs`는 `n = 1`에서 시작해 `while cpu_utilization(p, n) < target:` 동안 `n += 1`을 반복하면 됩니다.",
      "프로그램 수는 `(memory_gib - kernel_gib) // job_gib`입니다. `//`는 나눈 몫만 남깁니다.",
      "`plan`에서는 앞에서 만든 `cpu_utilization`을 다시 부르고 `round(값, 3)`으로 반올림합니다.",
    ],
    solution: py`
def cpu_utilization(p, n):
    return 1 - p ** n

def min_jobs(p, target):
    n = 1
    while cpu_utilization(p, n) < target:
        n += 1
    return n

def plan(memory_gib, kernel_gib, job_gib, p):
    jobs = (memory_gib - kernel_gib) // job_gib
    return {"jobs": jobs, "utilization": round(cpu_utilization(p, jobs), 3)}

print(cpu_utilization(0.8, 4))
print(min_jobs(0.8, 0.9))
print(plan(8, 2, 2, 0.8))
`,
  },
]);
