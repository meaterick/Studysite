import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "병렬 등가 저항과 전압 분배기 계산",
    prompt: md`

직류 회로 설계에서 자주 쓰는 두 함수를 작성합니다.

1. \`parallel_resistance(resistors)\`: 양수 저항값 리스트 \`resistors\`($\Omega$)의 병렬 등가 저항 $R_{\mathrm{eq}} = \left(\sum \frac{1}{R_i}\right)^{-1}$을 돌려줍니다.
2. \`voltage_divider(v_in, r1, r2)\`: 입력 전압 \`v_in\`(V)에 직렬 연결된 위쪽 저항 \`r1\`과 아래쪽 저항 \`r2\`에서 \`r2\` 양단의 무부하 출력 전압 $V_{\mathrm{out}} = V_{\mathrm{in}} \frac{R_2}{R_1 + R_2}$를 돌려줍니다.
`,
    starter: py`
def parallel_resistance(resistors):
    """저항 리스트의 병렬 등가 저항(Ω)을 돌려준다."""
    # TODO: 역수의 합을 구한 뒤 다시 역수를 취합니다.
    return 0.0

def voltage_divider(v_in, r1, r2):
    """직렬 전압 분배기의 출력 전압 V_out(V)을 돌려준다."""
    # TODO: V_in * R2 / (R1 + R2)를 계산합니다.
    return 0.0

print(round(parallel_resistance([6.0, 3.0]), 3))
print(round(voltage_divider(5.0, 1000.0, 2000.0), 3))
`,
    tests: py`
@test("parallel_resistance: 2개 및 3개 저항의 병렬 등가 저항")
def _():
    assert abs(parallel_resistance([6.0, 3.0]) - 2.0) < 1e-9
    assert abs(parallel_resistance([12.0, 12.0, 12.0]) - 4.0) < 1e-9

@test("voltage_divider: 5 V -> 3.33 V 분배 및 동일 저항 절반 분배")
def _():
    assert abs(voltage_divider(5.0, 1000.0, 2000.0) - (10.0 / 3.0)) < 1e-9
    assert abs(voltage_divider(9.0, 10000.0, 10000.0) - 4.5) < 1e-9
`,
    hints: [
      "`parallel_resistance`는 `1.0 / sum(1.0 / r for r in resistors)` 한 줄로 구할 수 있습니다.",
      "`voltage_divider`는 `v_in * r2 / (r1 + r2)`를 돌려줍니다.",
    ],
    solution: py`
def parallel_resistance(resistors):
    """저항 리스트의 병렬 등가 저항(Ω)을 돌려준다."""
    return 1.0 / sum(1.0 / r for r in resistors)

def voltage_divider(v_in, r1, r2):
    """직렬 전압 분배기의 출력 전압 V_out(V)을 돌려준다."""
    return v_in * r2 / (r1 + r2)

print(round(parallel_resistance([6.0, 3.0]), 3))
print(round(voltage_divider(5.0, 1000.0, 2000.0), 3))
`,
  },
]);
