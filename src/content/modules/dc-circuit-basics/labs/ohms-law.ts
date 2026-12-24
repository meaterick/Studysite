import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "저항 전류·소비 전력과 정격 안전 판정",
    prompt: md`

전압 \`voltage\`(V), 저항 \`resistance\`($\Omega$), 저항의 정격 전력 \`rated_w\`(W)를 받아 전류, 소비 전력, 안전 여부를 계산하는 \`check_resistor(voltage, resistance, rated_w=0.25)\`를 작성합니다.

- 전류 $I = V / R$ (A), 소비 전력 $P = V^2 / R$ (W)
- \`"safe"\`: 소비 전력 $P$가 정격 전력의 절반(\`rated_w * 0.5\`, 2배 안전 여유) 이하이면 \`True\`, 아니면 \`False\`입니다.
- \`{"current_a": I, "power_w": P, "safe": safe}\` 딕셔너리를 돌려줍니다.
`,
    starter: py`
def check_resistor(voltage, resistance, rated_w=0.25):
    """전류(A), 소비 전력(W), 2배 안전 여유 기준 통과 여부를 반환한다."""
    # TODO: I, P, safe를 계산해 딕셔너리로 돌려줍니다.
    return {"current_a": 0.0, "power_w": 0.0, "safe": False}

print(check_resistor(5.0, 220.0, 0.25))
print(check_resistor(12.0, 48.0, 0.25))
`,
    tests: py`
@test("5 V, 220 Ω는 0.25 W 저항에서 안전 여유 충족")
def _():
    r = check_resistor(5.0, 220.0, 0.25)
    assert abs(r["current_a"] - 5.0 / 220.0) < 1e-9
    assert abs(r["power_w"] - 25.0 / 220.0) < 1e-9
    assert r["safe"] is True

@test("12 V, 48 Ω는 3 W가 되어 0.25 W 저항 정격 초과")
def _():
    r = check_resistor(12.0, 48.0, 0.25)
    assert abs(r["current_a"] - 0.25) < 1e-9
    assert abs(r["power_w"] - 3.0) < 1e-9
    assert r["safe"] is False

@test("정격의 정확히 절반은 안전, 넘으면 위험")
def _():
    assert check_resistor(5.0, 200.0, 0.25)["safe"] is True   # 0.125 W == 0.25 * 0.5
    assert check_resistor(5.0, 100.0, 0.25)["safe"] is False  # 0.25 W > 0.125 W

@test("정격이 1 W이면 0.5 W까지 안전하고, 정격을 생략하면 0.25 W로 본다")
def _():
    assert check_resistor(10.0, 200.0, 1.0)["safe"] is True    # 0.5 W
    assert check_resistor(10.0, 180.0, 1.0)["safe"] is False   # 약 0.556 W
    assert check_resistor(10.0, 1000.0)["safe"] is True        # 0.1 W
    assert check_resistor(10.0, 500.0)["safe"] is False        # 0.2 W
`,
    hints: [
      "`current = voltage / resistance`, `power = voltage * current`로 전류와 소비 전력을 구합니다.",
      "안전 여부는 `power <= rated_w * 0.5 + 1e-12`로 부동소수점 오차를 고려해 판정하면 정확합니다.",
    ],
    solution: py`
def check_resistor(voltage, resistance, rated_w=0.25):
    """전류(A), 소비 전력(W), 2배 안전 여유 기준 통과 여부를 반환한다."""
    current = voltage / resistance
    power = voltage * current
    safe = power <= rated_w * 0.5 + 1e-12
    return {"current_a": current, "power_w": power, "safe": safe}

print(check_resistor(5.0, 220.0, 0.25))
print(check_resistor(12.0, 48.0, 0.25))
`,
  },
]);
