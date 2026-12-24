import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "쿨롱 힘과 점전하 전기장 계산",
    prompt: md`

진공에서의 쿨롱 상수 $k = 8.99 \times 10^9\,\mathrm{N\cdot m^2/C^2}$를 써서 두 함수를 작성합니다.

1. \`coulomb_force(q1, q2, r)\`: 두 점전하 \`q1\`, \`q2\`(단위 C)와 거리 \`r\`(단위 m)를 받아 전기력의 **크기**(N, 항상 양수)와 상호작용 종류(\`"repel"\` 또는 \`"attract"\`)를 튜플 \`(크기, 종류)\`로 돌려줍니다.
2. \`electric_field_1d(q_source, x_source, x_point)\`: 1차원 수직선 위 \`x_source\`(m)에 놓인 점전하 \`q_source\`(C)가 위치 \`x_point\`(m)에 만드는 전기장의 부호 있는 값(N/C, 오른쪽이 \`+\`, 왼쪽이 \`-\`)을 돌려줍니다.
`,
    starter: py`
K = 8.99e9

def coulomb_force(q1, q2, r):
    """두 점전하 사이의 전기력 크기(N)와 'repel'/'attract'를 돌려준다."""
    # TODO: F = K * abs(q1 * q2) / (r ** 2)와 부호 판정을 작성합니다.
    return 0.0, "repel"

def electric_field_1d(q_source, x_source, x_point):
    """1차원 축에서 x_source의 전하 q_source가 x_point에 만드는 전기장(N/C)을 돌려준다."""
    # TODO: 거리 dx = x_point - x_source의 부호와 q_source의 부호를 함께 반영합니다.
    return 0.0

print(coulomb_force(10e-9, 10e-9, 0.01))
print(round(electric_field_1d(2e-6, 0.0, 0.3), 1))
print(round(electric_field_1d(-2e-6, 0.0, 0.3), 1))
`,
    tests: py`
@test("coulomb_force: 거리 2배 증가 시 1/4배와 인력·척력 판별")
def _():
    f1, kind1 = coulomb_force(10e-9, 10e-9, 0.01)
    f2, kind2 = coulomb_force(10e-9, -10e-9, 0.02)
    assert abs(f1 - 8.99e-3) < 1e-6 and kind1 == "repel"
    assert abs(f2 - f1 / 4) < 1e-9 and kind2 == "attract"
    f3, kind3 = coulomb_force(-3e-6, -2e-6, 0.3)
    assert abs(f3 - 0.59933) < 1e-4 and kind3 == "repel", f"음전하끼리: {(f3, kind3)}"

@test("electric_field_1d: 양전하·음전하 양쪽 위치의 부호와 크기")
def _():
    e_pos_r = electric_field_1d(2e-6, 0.0, 0.3)
    e_pos_l = electric_field_1d(2e-6, 0.0, -0.3)
    e_neg_r = electric_field_1d(-2e-6, 0.0, 0.3)
    expected = 8.99e9 * 2e-6 / 0.09
    assert abs(e_pos_r - expected) < 1e-3
    assert abs(e_pos_l + expected) < 1e-3
    assert abs(e_neg_r + expected) < 1e-3

@test("electric_field_1d: 전하가 원점이 아닌 곳에 있어도 거리로 계산한다")
def _():
    expected = 8.99e9 * 2e-6 / 0.09
    assert abs(electric_field_1d(2e-6, 0.5, 0.8) - expected) < 1e-3
    assert abs(electric_field_1d(2e-6, 0.5, 0.2) + expected) < 1e-3
`,
    hints: [
      "`coulomb_force`에서 같은 부호는 `q1 * q2 > 0`이면 `'repel'`, 반대 부호면 `'attract'`입니다.",
      "`electric_field_1d`에서 `dx = x_point - x_source`, `direction = 1 if dx > 0 else -1`로 두면 `K * q_source / (dx ** 2) * direction`이 양전하에서는 멀어지고 음전하에서는 향하는 부호를 정확히 줍니다.",
    ],
    solution: py`
K = 8.99e9

def coulomb_force(q1, q2, r):
    """두 점전하 사이의 전기력 크기(N)와 'repel'/'attract'를 돌려준다."""
    force = K * abs(q1 * q2) / (r ** 2)
    kind = "repel" if q1 * q2 > 0 else "attract"
    return force, kind

def electric_field_1d(q_source, x_source, x_point):
    """1차원 축에서 x_source의 전하 q_source가 x_point에 만드는 전기장(N/C)을 돌려준다."""
    dx = x_point - x_source
    direction = 1.0 if dx > 0 else -1.0
    return K * q_source / (dx ** 2) * direction

print(coulomb_force(10e-9, 10e-9, 0.01))
print(round(electric_field_1d(2e-6, 0.0, 0.3), 1))
print(round(electric_field_1d(-2e-6, 0.0, 0.3), 1))
`,
  },
]);
