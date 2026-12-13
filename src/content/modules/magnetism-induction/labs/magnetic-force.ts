import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "도선 자기력과 로런츠 힘 계산",
    prompt: md`

자기장 속 도선과 이동 전하가 받는 힘의 크기를 계산하는 두 함수를 작성합니다.

1. \`wire_magnetic_force(b_tesla, current_a, length_m, angle_deg=90.0)\`: $F = B I L \sin\theta$ (N)를 돌려줍니다.
2. \`lorentz_force(q_coulomb, speed_ms, b_tesla, angle_deg=90.0)\`: $F = \lvert q \rvert v B \sin\theta$ (N)를 돌려줍니다.
`,
    starter: py`
import math

def wire_magnetic_force(b_tesla, current_a, length_m, angle_deg=90.0):
    """외부 자기장 속 전류 도선이 받는 자기력 크기(N)를 돌려준다."""
    # TODO: B * I * L * sin(theta)를 계산합니다.
    return 0.0

def lorentz_force(q_coulomb, speed_ms, b_tesla, angle_deg=90.0):
    """자기장 속 이동 전하가 받는 로런츠 힘의 크기(N)를 돌려준다."""
    # TODO: abs(q) * v * B * sin(theta)를 계산합니다.
    return 0.0

print(round(wire_magnetic_force(0.5, 4.0, 0.2, 90.0), 3))
print(round(wire_magnetic_force(0.5, 4.0, 0.2, 30.0), 3))
print(f"{lorentz_force(-1.602e-19, 2.0e6, 0.5, 90.0):.3e}")
`,
    tests: py`
@test("wire_magnetic_force: 90도 최대, 30도 절반, 0도 0")
def _():
    assert abs(wire_magnetic_force(0.5, 4.0, 0.2, 90.0) - 0.4) < 1e-9
    assert abs(wire_magnetic_force(0.5, 4.0, 0.2, 30.0) - 0.2) < 1e-9
    assert abs(wire_magnetic_force(0.5, 4.0, 0.2, 0.0)) < 1e-9

@test("lorentz_force: 음전하 크기 계산 및 평행 입사 시 0")
def _():
    f = lorentz_force(-1.602e-19, 2.0e6, 0.5, 90.0)
    assert abs(f - 1.602e-13) < 1e-18
    assert abs(lorentz_force(1.602e-19, 2.0e6, 0.5, 0.0)) < 1e-18
`,
    hints: [
      "`math.sin(math.radians(angle_deg))`을 사용해 각도(도)를 라디안으로 바꿉니다.",
      "`lorentz_force`는 힘의 크기를 구하므로 `abs(q_coulomb)`을 사용합니다.",
    ],
    solution: py`
import math

def wire_magnetic_force(b_tesla, current_a, length_m, angle_deg=90.0):
    """외부 자기장 속 전류 도선이 받는 자기력 크기(N)를 돌려준다."""
    return b_tesla * current_a * length_m * math.sin(math.radians(angle_deg))

def lorentz_force(q_coulomb, speed_ms, b_tesla, angle_deg=90.0):
    """자기장 속 이동 전하가 받는 로런츠 힘의 크기(N)를 돌려준다."""
    return abs(q_coulomb) * speed_ms * b_tesla * math.sin(math.radians(angle_deg))

print(round(wire_magnetic_force(0.5, 4.0, 0.2, 90.0), 3))
print(round(wire_magnetic_force(0.5, 4.0, 0.2, 30.0), 3))
print(f"{lorentz_force(-1.602e-19, 2.0e6, 0.5, 90.0):.3e}")
`,
  },
]);
