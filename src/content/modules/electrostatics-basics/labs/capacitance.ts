import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "평행판 축전기 전기용량과 저장 에너지",
    prompt: md`

진공 유전율 $\varepsilon_0 = 8.854 \times 10^{-12}\,\mathrm{F/m}$를 써서 평행판 축전기의 물리량을 계산하는 \`capacitor_metrics(area_m2, dist_m, eps_r, voltage)\`를 작성합니다.

- 전기용량 $C = \varepsilon_0 \varepsilon_r \frac{A}{d}$ (단위 F)
- 한쪽 판의 전하량 $Q = C V$ (단위 C)
- 저장 에너지 $U = \frac{1}{2} C V^2$ (단위 J)
- 딕셔너리 \`{"C": C, "Q": Q, "U": U}\`를 돌려줍니다.
`,
    starter: py`
EPS0 = 8.854e-12

def capacitor_metrics(area_m2, dist_m, eps_r, voltage):
    """평행판 축전기의 전기용량(F), 전하량(C), 저장 에너지(J)를 계산한다."""
    # TODO: C, Q, U를 계산해 딕셔너리로 돌려줍니다.
    return {"C": 0.0, "Q": 0.0, "U": 0.0}

res = capacitor_metrics(0.01, 1e-3, 4.0, 12.0)
print({k: f"{v:.3e}" for k, v in res.items()})
`,
    tests: py`
@test("유전체 삽입과 전압 2배 변화 시 에너지 4배 검증")
def _():
    r1 = capacitor_metrics(0.01, 1e-3, 1.0, 10.0)
    r2 = capacitor_metrics(0.01, 1e-3, 4.0, 10.0)
    r3 = capacitor_metrics(0.01, 1e-3, 4.0, 20.0)
    assert abs(r1["C"] - 8.854e-11) < 1e-15
    assert abs(r2["C"] - 4 * r1["C"]) < 1e-15
    assert abs(r2["Q"] - r2["C"] * 10.0) < 1e-15
    assert abs(r3["U"] - 4 * r2["U"]) < 1e-15
`,
    hints: [
      "`c = EPS0 * eps_r * area_m2 / dist_m`으로 전기용량을 구합니다.",
      "`q = c * voltage`, `u = 0.5 * c * (voltage ** 2)`로 전하량과 에너지를 계산합니다.",
    ],
    solution: py`
EPS0 = 8.854e-12

def capacitor_metrics(area_m2, dist_m, eps_r, voltage):
    """평행판 축전기의 전기용량(F), 전하량(C), 저장 에너지(J)를 계산한다."""
    c = EPS0 * eps_r * area_m2 / dist_m
    q = c * voltage
    u = 0.5 * c * (voltage ** 2)
    return {"C": c, "Q": q, "U": u}

res = capacitor_metrics(0.01, 1e-3, 4.0, 12.0)
print({k: f"{v:.3e}" for k, v in res.items()})
`,
  },
]);
