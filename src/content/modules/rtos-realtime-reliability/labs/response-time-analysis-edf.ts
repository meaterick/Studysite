import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "블로킹 시간을 포함한 응답 시간 분석(RTA)과 EDF 비교",
    prompt: md`
고정 우선순위 선점 시스템의 정확한 응답 시간 분석(RTA)과 EDF 판정을 비교하는 함수 \`analyze_rta_and_edf(tasks)\`를 완성합니다.

- 입력 \`tasks\`는 **높은 우선순위부터** 정렬된 튜플 리스트 \`(name, period, wcet, deadline, blocking)\`입니다.
- 각 태스크 $i$에 대해 $R_i^{(0)} = C_i + B_i$에서 시작해 점화식
  \`nxt = c + b + sum(math.ceil(r / T_j) * C_j for j < i)\`를 반복합니다.
  - \`nxt == r\`이고 \`nxt <= deadline\`이면 \`(name, nxt, True)\`를 기록합니다.
  - \`nxt > deadline\`이면 즉시 중단하고 \`(name, nxt, False)\`를 기록합니다.
- 반환값은 딕셔너리입니다:
  - \`"responses"\`: 각 태스크의 \`(name, r, ok)\` 리스트
  - \`"rms_schedulable"\`: 모든 태스크가 \`ok == True\`인지 여부(\`bool\`)
  - \`"edf_schedulable"\`: \`sum(c / t) <= 1.0 + 1e-12\` 여부(\`bool\`, $D_i = T_i$ 가정)
`,
    starter: py`
import math

def analyze_rta_and_edf(tasks):
    # TODO: 각 태스크의 RTA 수렴값(또는 마감 초과 시 첫 초과값)을 계산하고
    # {"responses": ..., "rms_schedulable": ..., "edf_schedulable": ...}를 반환합니다.
    return {"responses": [], "rms_schedulable": False, "edf_schedulable": False}

print(analyze_rta_and_edf([("t1", 4, 1, 4, 0), ("t2", 5, 2, 5, 0), ("t3", 20, 4, 20, 0)]))
`,
    tests: py`
@test("고이용률(U=0.85) RMS 통과 사례: R = [1, 3, 14]")
def _():
    tasks = [("t1", 4, 1, 4, 0), ("t2", 5, 2, 5, 0), ("t3", 20, 4, 20, 0)]
    got = analyze_rta_and_edf(tasks)
    assert got["responses"] == [("t1", 1, True), ("t2", 3, True), ("t3", 14, True)], f"결과: {got}"
    assert got["rms_schedulable"] is True
    assert got["edf_schedulable"] is True

@test("블로킹 시간 B 반영 사례: t2(T=10, C=4, D=10, B=1) -> R=9")
def _():
    tasks = [("t1", 6, 2, 6, 0), ("t2", 10, 4, 10, 1)]
    got = analyze_rta_and_edf(tasks)
    assert got["responses"] == [("t1", 2, True), ("t2", 9, True)], f"결과: {got}"
    assert got["rms_schedulable"] is True

@test("RMS 실패·EDF 가능 경계 (U≈0.971: T1=5,C1=2 / T2=7,C2=4 -> R2=8 > 7)")
def _():
    tasks = [("t1", 5, 2, 5, 0), ("t2", 7, 4, 7, 0)]
    got = analyze_rta_and_edf(tasks)
    assert got["responses"][-1] == ("t2", 8, False), f"결과: {got}"
    assert got["rms_schedulable"] is False
    assert got["edf_schedulable"] is True

@test("경계: 응답 시간이 마감과 같으면 통과, 이용률이 정확히 1.0이면 EDF 가능")
def _():
    got = analyze_rta_and_edf([("t1", 4, 2, 4, 0), ("t2", 8, 4, 8, 0)])
    assert got == {"responses": [("t1", 2, True), ("t2", 8, True)], "rms_schedulable": True, "edf_schedulable": True}, f"결과: {got}"

@test("이용률이 1을 넘으면 EDF도 불가능하고, 블로킹만으로 마감을 넘을 수 있다")
def _():
    got = analyze_rta_and_edf([("t1", 4, 3, 4, 0), ("t2", 8, 3, 8, 0)])
    assert got["edf_schedulable"] is False, f"결과: {got}"
    got = analyze_rta_and_edf([("t1", 10, 3, 5, 4)])
    assert got["responses"] == [("t1", 7, False)] and got["rms_schedulable"] is False, f"결과: {got}"
`,
    hints: [
      "`for i, (name, t, c, d, b) in enumerate(tasks):` 안에서 `r = c + b`로 시작하고, `if r > d:`인 경우부터 먼저 검사하면 안전합니다.",
      "상위 우선순위 간섭은 `sum(math.ceil(r / tasks[j][1]) * tasks[j][2] for j in range(i))`로 구합니다.",
      "`rms_schedulable = all(ok for _, _, ok in responses)`이고 `edf_schedulable = sum(c / t for _, t, c, _, _ in tasks) <= 1.0 + 1e-12`입니다.",
    ],
    solution: py`
import math

def analyze_rta_and_edf(tasks):
    responses = []
    for i, (name, t, c, d, b) in enumerate(tasks):
        r = c + b
        if r > d:
            responses.append((name, r, False))
            continue
        while True:
            interference = sum(math.ceil(r / tasks[j][1]) * tasks[j][2] for j in range(i))
            nxt = c + b + interference
            if nxt > d:
                responses.append((name, nxt, False))
                break
            if nxt == r:
                responses.append((name, r, True))
                break
            r = nxt
    util = sum(c / t for _, t, c, _, _ in tasks)
    return {
        "responses": responses,
        "rms_schedulable": all(ok for _, _, ok in responses),
        "edf_schedulable": util <= 1.0 + 1e-12,
    }

print(analyze_rta_and_edf([("t1", 4, 1, 4, 0), ("t2", 5, 2, 5, 0), ("t3", 20, 4, 20, 0)]))
`,
  },
]);
