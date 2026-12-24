import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "RMS CPU 이용률과 Liu-Layland 스케줄링 판정기",
    prompt: md`
주기 태스크 목록 \`tasks\`(각 원소는 \`(name, period, wcet)\` 튜플)를 받아 RMS(Rate Monotonic Scheduling) 분석을 수행하는 두 함수를 완성합니다.

1. \`rms_priority_order(tasks)\`: 주기가 짧은 순서대로 태스크 이름(\`name\`) 리스트를 돌려줍니다(주기가 같으면 입력 순서를 유지합니다).
2. \`check_rms_ll(tasks)\`:
   - 총 CPU 이용률 \`u = sum(c / t for _, t, c in tasks)\`
   - Liu-Layland 상한 \`bound = n * (2 ** (1 / n) - 1)\`
   - 판정 문자열 \`status\`: \`u > 1.0\`이면 \`"unschedulable"\`, \`u <= bound\`이면 \`"guaranteed"\`, 그 사이(\`bound < u <= 1.0\`)이면 \`"needs_rta"\`
   - 딕셔너리 \`{"utilization": round(u, 4), "bound": round(bound, 4), "status": status}\`를 돌려줍니다.
`,
    starter: py`
def rms_priority_order(tasks):
    # TODO: 주기(period)가 짧은 순으로 태스크 이름 리스트를 반환합니다.
    return []

def check_rms_ll(tasks):
    # TODO: utilization, bound, status를 계산해 딕셔너리로 반환합니다.
    return {"utilization": 0.0, "bound": 0.0, "status": ""}

sample = [("log", 50, 10), ("sensor", 10, 2), ("ctrl", 20, 5)]
print(rms_priority_order(sample))
print(check_rms_ll(sample))
`,
    tests: py`
@test("rms_priority_order: 짧은 주기 우선 정렬")
def _():
    sample = [("log", 50, 10), ("sensor", 10, 2), ("ctrl", 20, 5)]
    assert rms_priority_order(sample) == ["sensor", "ctrl", "log"]
    assert rms_priority_order([("b", 20, 1), ("a", 20, 5), ("c", 10, 9)]) == ["c", "b", "a"], "주기가 같으면 입력 순서를 유지합니다."

@test("check_rms_ll: guaranteed (U <= bound)")
def _():
    sample = [("log", 50, 10), ("sensor", 10, 2), ("ctrl", 20, 5)]
    got = check_rms_ll(sample)
    assert approx(got["utilization"], 0.65, 1e-4)
    assert approx(got["bound"], 0.7798, 1e-3)
    assert got["status"] == "guaranteed"

@test("check_rms_ll: needs_rta 와 unschedulable 경계")
def _():
    mid = check_rms_ll([("a", 10, 5), ("b", 20, 8)])
    assert mid["status"] == "needs_rta", f"결과: {mid}"
    over = check_rms_ll([("a", 10, 6), ("b", 20, 9)])
    assert over["status"] == "unschedulable", f"결과: {over}"

@test("check_rms_ll: 이용률이 정확히 1.0인 경우와 소수 넷째 자리 반올림")
def _():
    assert check_rms_ll([("a", 10, 5), ("b", 20, 10)])["status"] == "needs_rta"
    assert check_rms_ll([("only", 8, 8)]) == {"utilization": 1.0, "bound": 1.0, "status": "guaranteed"}
    assert check_rms_ll([("a", 7, 2), ("b", 30, 7)]) == {"utilization": 0.519, "bound": 0.8284, "status": "guaranteed"}
`,
    hints: [
      "`sorted(tasks, key=lambda item: item[1])`은 Python의 안정 정렬을 쓰므로 주기가 같을 때 원래 순서를 유지합니다.",
      "태스크 수 `n = len(tasks)`에 대해 Liu-Layland 상한은 `n * (2 ** (1 / n) - 1)`입니다.",
      "`if u > 1.0 + 1e-12:` → `\"unschedulable\"`, `elif u <= bound + 1e-12:` → `\"guaranteed\"`, `else:` → `\"needs_rta\"`로 나눕니다.",
    ],
    solution: py`
def rms_priority_order(tasks):
    return [name for name, _, _ in sorted(tasks, key=lambda item: item[1])]

def check_rms_ll(tasks):
    n = len(tasks)
    u = sum(c / t for _, t, c in tasks)
    bound = n * (2 ** (1 / n) - 1)
    if u > 1.0 + 1e-12:
        status = "unschedulable"
    elif u <= bound + 1e-12:
        status = "guaranteed"
    else:
        status = "needs_rta"
    return {"utilization": round(u, 4), "bound": round(bound, 4), "status": status}

sample = [("log", 50, 10), ("sensor", 10, 2), ("ctrl", 20, 5)]
print(rms_priority_order(sample))
print(check_rms_ll(sample))
`,
  },
]);
