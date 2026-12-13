import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "패러데이 유도 기전력과 변압기 전압 계산",
    prompt: md`

전자기 유도의 두 핵심 공식을 Python 함수로 작성합니다.

1. \`induced_emf(turns, b_start, b_end, area_m2, dt_s, angle_deg=0.0)\`: 균일 자기장이 시간 \`dt_s\`(초) 동안 \`b_start\`에서 \`b_end\`(T)로 변할 때, 면적 \`area_m2\`($\mathrm{m}^2$), 감은 횟수 \`turns\`, 코일 법선과 자기장 사이 각도 \`angle_deg\`(도)인 코일의 평균 유도 기전력 $\mathcal{E} = -N \frac{\Delta\Phi}{\Delta t}$ ($\Phi = B A \cos\theta$)를 돌려줍니다.
2. \`transformer_secondary(v_primary, n_primary, n_secondary)\`: 이상적 변압기에서 2차측 전압 $V_2 = V_1 \frac{N_2}{N_1}$을 돌려줍니다.
`,
    starter: py`
import math

def induced_emf(turns, b_start, b_end, area_m2, dt_s, angle_deg=0.0):
    """패러데이 법칙으로 평균 유도 기전력(V)을 계산한다."""
    # TODO: cos(radians(angle_deg))를 반영해 d_phi와 -turns * d_phi / dt_s를 계산합니다.
    return 0.0

def transformer_secondary(v_primary, n_primary, n_secondary):
    """이상적 변압기의 2차측 전압(V)을 계산한다."""
    # TODO: v_primary * (n_secondary / n_primary)를 돌려줍니다.
    return 0.0

print(round(induced_emf(10, 0.1, 0.3, 0.01, 0.1, 0.0), 3))
print(round(transformer_secondary(220.0, 1100, 55), 2))
`,
    tests: py`
@test("induced_emf: 수직 통과 및 60도 기울어진 코일")
def _():
    e0 = induced_emf(10, 0.1, 0.3, 0.01, 0.1, 0.0)
    e60 = induced_emf(10, 0.1, 0.3, 0.01, 0.1, 60.0)
    e90 = induced_emf(10, 0.1, 0.3, 0.01, 0.1, 90.0)
    assert abs(e0 - (-0.2)) < 1e-9
    assert abs(e60 - (-0.1)) < 1e-9
    assert abs(e90) < 1e-9

@test("transformer_secondary: 강압(220 V -> 11 V) 및 승압 계산")
def _():
    assert abs(transformer_secondary(220.0, 1100, 55) - 11.0) < 1e-9
    assert abs(transformer_secondary(12.0, 100, 500) - 60.0) < 1e-9
`,
    hints: [
      "`d_phi = (b_end - b_start) * area_m2 * math.cos(math.radians(angle_deg))`로 자기선속 변화량을 구합니다.",
      "유도 기전력은 `-turns * d_phi / dt_s`이고, 변압기 2차 전압은 `v_primary * (n_secondary / n_primary)`입니다.",
    ],
    solution: py`
import math

def induced_emf(turns, b_start, b_end, area_m2, dt_s, angle_deg=0.0):
    """패러데이 법칙으로 평균 유도 기전력(V)을 계산한다."""
    d_phi = (b_end - b_start) * area_m2 * math.cos(math.radians(angle_deg))
    return -turns * d_phi / dt_s

def transformer_secondary(v_primary, n_primary, n_secondary):
    """이상적 변압기의 2차측 전압(V)을 계산한다."""
    return v_primary * (n_secondary / n_primary)

print(round(induced_emf(10, 0.1, 0.3, 0.01, 0.1, 0.0), 3))
print(round(transformer_secondary(220.0, 1100, 55), 2))
`,
  },
]);
