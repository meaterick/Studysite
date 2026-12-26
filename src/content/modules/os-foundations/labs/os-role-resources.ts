import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "메모리 크기에 맞는 프로그램 수와 CPU 이용률",
    prompt: md`
다중 프로그래밍을 사용할 때의 CPU 이용률을 계산하는 함수 세 개를 완성합니다. \`p\`는 프로그램 하나가 전체 시간 가운데 입출력을 기다리는 비율이며, 0 이상 1 미만의 수입니다.

**코드를 읽는 데 필요한 표기**

- **함수(function)**는 작업을 하는 문장들을 묶어 이름을 붙인 것입니다. \`def cpu_utilization(p, n):\` 아래에 들여 쓴 줄이 이 함수가 하는 일입니다. \`p\`와 \`n\`에는 함수를 실행할 때 전달한 값이 저장됩니다.
- \`return\`은 뒤에 있는 값을 함수의 결과로 반환합니다. 시작 코드의 \`return\` 뒤에 있는 0을 알맞은 계산 결과로 바꿉니다.
- \`{"jobs": 3}\`처럼 이름과 값을 짝지어 저장한 것을 **딕셔너리(dictionary)**라 합니다.

**작성할 함수**

1. \`cpu_utilization(p, n)\`은 프로그램이 \`n\`개일 때의 CPU 이용률을 반환합니다. 본문의 식 $U = 1 - p^n$을 그대로 계산합니다. 예를 들어 \`cpu_utilization(0.8, 4)\`는 약 0.5904입니다.
2. \`min_jobs(p, target)\`은 이용률이 \`target\` 이상이 되는 **가장 작은** 프로그램 수를 반환합니다. 프로그램 수를 1개부터 하나씩 늘리면서 이용률을 확인합니다. 예를 들어 \`p\`가 0.8이면 10개일 때 0.893, 11개일 때 0.914이므로 \`min_jobs(0.8, 0.9)\`는 11입니다.
3. \`plan(memory_gib, kernel_gib, job_gib, p)\`는 메모리에 올릴 수 있는 프로그램 수와 그때의 이용률을 구합니다. 전체 메모리 \`memory_gib\`에서 커널이 사용하는 \`kernel_gib\`를 뺀 뒤, 프로그램 하나가 사용하는 \`job_gib\`로 나눈 몫이 프로그램 수입니다. 단위는 모두 GiB(약 10억 바이트)입니다. 결과는 \`{"jobs": 프로그램 수, "utilization": 이용률}\` 모양의 딕셔너리로 반환하고, 이용률은 소수점 아래 셋째 자리까지 반올림합니다. 예를 들어 \`plan(8, 2, 2, 0.8)\`은 프로그램이 3개이므로 \`{"jobs": 3, "utilization": 0.488}\`입니다.
`,
    starter: py`
def cpu_utilization(p, n):
    # TODO: 1에서 p의 n제곱을 뺀 값을 반환합니다.
    return 0.0

def min_jobs(p, target):
    # TODO: 이용률이 target 이상이 되는 가장 작은 n을 찾아 반환합니다.
    return 0

def plan(memory_gib, kernel_gib, job_gib, p):
    # TODO: 메모리에 올릴 수 있는 프로그램 수와 그때의 이용률을 구합니다.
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
    assert approx(cpu_utilization(0.0, 1), 1.0), "입출력을 하지 않는 프로그램은 하나만 실행해도 이용률이 1입니다"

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
      "`cpu_utilization`부터 작성합니다. `return` 뒤의 `0.0`을 본문의 식으로 바꾸며, `p`의 `n`제곱은 `p ** n`입니다. `min_jobs`에서는 `n = 1`로 시작해 이용률이 `target`보다 작은 동안 `n`을 1씩 늘립니다. 조건이 참인 동안 반복하는 문장은 `while cpu_utilization(p, n) < target:`이고, 그 아래에 `n += 1`을 들여 씁니다. 반복이 끝나면 `n`을 반환합니다.",
      "`plan`의 프로그램 수는 `(memory_gib - kernel_gib) // job_gib`입니다. `//`는 나눗셈의 몫만 구하고 나머지를 버리는 연산자입니다.",
      "`plan`의 이용률은 앞에서 만든 `cpu_utilization(p, jobs)`를 호출해 구하고, `round(값, 3)`으로 소수점 아래 셋째 자리까지 반올림합니다.",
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
