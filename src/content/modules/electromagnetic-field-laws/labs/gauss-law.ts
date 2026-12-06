import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "반지름에 따른 전기장 계산하기",
    prompt: md`
점전하의 전하량(C)과 구의 반지름(m)을 받는 \`radial_field\` 함수를 완성하십시오. 반지름은 0보다 큽니다. 구 표면의 전기장 중 법선 바깥 방향 성분을 N/C로 반환하십시오. 음전하에 대해 반환값이 음수가 되는지도 확인합니다.
`,
    starter: py`
from math import pi

EPSILON_0 = 8.85e-12

def radial_field(charge_c, radius_m):
    # TODO: 점전하의 총 선속을 구의 넓이로 나눕니다.
    return 0.0
`,
    tests: py`
@test("1 nC 점전하에서 10 cm 떨어진 곳")
def _test_value():
    assert approx(radial_field(1e-9, 0.10), 899.18, 0.1)

@test("반지름을 두 배로 하면 장 성분이 4분의 1입니다")
def _test_radius():
    first = radial_field(2e-9, 0.15)
    assert first > 0
    assert approx(radial_field(2e-9, 0.30), first / 4, 1e-6)

@test("음전하에서 바깥 방향 성분은 음수입니다")
def _test_direction():
    positive = radial_field(3e-9, 0.40)
    assert positive > 0
    assert approx(radial_field(-3e-9, 0.40), -positive, 1e-6)
`,
    hints: [
      "총 선속은 전하량을 유전율 $\\varepsilon_0$으로 나눈 값입니다. 방향까지 필요하므로 전하량의 부호를 유지하십시오.",
      "총 선속을 $4\\pi r^2$로 나누어 구 표면의 바깥 방향 전기장 성분을 얻으십시오.",
    ],
    solution: py`
from math import pi

EPSILON_0 = 8.85e-12

def radial_field(charge_c, radius_m):
    flux = charge_c / EPSILON_0
    area = 4 * pi * radius_m ** 2
    return flux / area
`,
  },
]);
