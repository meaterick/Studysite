import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "RC 충·방전 전압과 저역통과 필터 차단 주파수",
    prompt: md`

저항 \`r_ohm\`($\Omega$)과 전기용량 \`c_farad\`(F)로 이루어진 RC 회로의 세 함수를 작성합니다.

1. \`rc_charge_voltage(v_supply, r_ohm, c_farad, t_sec)\`: 초기 전압 $0\,\mathrm{V}$에서 시각 \`t_sec\`의 충전 전압 $V_s(1 - e^{-t/(RC)})$를 돌려줍니다.
2. \`rc_discharge_voltage(v_init, r_ohm, c_farad, t_sec)\`: 초기 전압 \`v_init\`에서 시각 \`t_sec\`의 방전 전압 $V_0 e^{-t/(RC)}$를 돌려줍니다.
3. \`rc_cutoff_hz(r_ohm, c_farad)\`: RC 저역통과 필터의 $-3\,\mathrm{dB}$ 차단 주파수 $f_c = \frac{1}{2\pi RC}$ (Hz)를 돌려줍니다.
`,
    starter: py`
import math

def rc_charge_voltage(v_supply, r_ohm, c_farad, t_sec):
    """시각 t_sec에서의 RC 충전 전압(V)을 계산한다."""
    # TODO: tau = r_ohm * c_farad를 써서 충전 전압을 반환합니다.
    return 0.0

def rc_discharge_voltage(v_init, r_ohm, c_farad, t_sec):
    """시각 t_sec에서의 RC 방전 전압(V)을 계산한다."""
    # TODO: 방전 전압을 반환합니다.
    return 0.0

def rc_cutoff_hz(r_ohm, c_farad):
    """RC 저역통과 필터의 차단 주파수 f_c(Hz)를 계산한다."""
    # TODO: 1 / (2 * math.pi * r_ohm * c_farad)를 반환합니다.
    return 0.0

print(round(rc_charge_voltage(6.0, 10e3, 100e-6, 1.0), 3))
print(round(rc_discharge_voltage(6.0, 10e3, 100e-6, 1.0), 3))
print(round(rc_cutoff_hz(10e3, 100e-9), 2))
`,
    tests: py`
@test("1 시정수에서 충전 63.2%, 방전 36.8% 및 합 = V_supply")
def _():
    vc = rc_charge_voltage(6.0, 10e3, 100e-6, 1.0)
    vd = rc_discharge_voltage(6.0, 10e3, 100e-6, 1.0)
    assert abs(vc - 6.0 * (1 - math.exp(-1))) < 1e-9
    assert abs(vd - 6.0 * math.exp(-1)) < 1e-9
    assert abs((vc + vd) - 6.0) < 1e-9

@test("시정수 2 ms인 회로: 1 ms 뒤 충전 39.3%, 방전 60.7%")
def _():
    # τ = 1 kΩ · 2 µF = 2 ms, t/τ = 0.5
    assert abs(rc_charge_voltage(5.0, 1e3, 2e-6, 1e-3) - 5.0 * (1 - math.exp(-0.5))) < 1e-9
    assert abs(rc_discharge_voltage(5.0, 1e3, 2e-6, 1e-3) - 5.0 * math.exp(-0.5)) < 1e-9

@test("t = 0에서 충전은 0 V, 방전은 처음 전압에서 시작한다")
def _():
    assert abs(rc_charge_voltage(5.0, 1e3, 2e-6, 0.0)) < 1e-12
    assert abs(rc_discharge_voltage(5.0, 1e3, 2e-6, 0.0) - 5.0) < 1e-12

@test("10 kΩ, 100 nF 저역통과 필터 차단 주파수는 약 159.15 Hz")
def _():
    fc = rc_cutoff_hz(10e3, 100e-9)
    assert abs(fc - (1.0 / (2.0 * math.pi * 1e-3))) < 1e-9
    assert abs(rc_cutoff_hz(1e3, 2e-6) - 79.577) < 1e-3, "1 kΩ, 2 µF이면 약 79.58 Hz입니다."
`,
    hints: [
      "`tau = r_ohm * c_farad`로 시정수를 먼저 구하면 충전은 `v_supply * (1.0 - math.exp(-t_sec / tau))`, 방전은 `v_init * math.exp(-t_sec / tau)`입니다.",
      "`rc_cutoff_hz`는 `1.0 / (2.0 * math.pi * r_ohm * c_farad)`입니다.",
    ],
    solution: py`
import math

def rc_charge_voltage(v_supply, r_ohm, c_farad, t_sec):
    """시각 t_sec에서의 RC 충전 전압(V)을 계산한다."""
    tau = r_ohm * c_farad
    return v_supply * (1.0 - math.exp(-t_sec / tau))

def rc_discharge_voltage(v_init, r_ohm, c_farad, t_sec):
    """시각 t_sec에서의 RC 방전 전압(V)을 계산한다."""
    tau = r_ohm * c_farad
    return v_init * math.exp(-t_sec / tau)

def rc_cutoff_hz(r_ohm, c_farad):
    """RC 저역통과 필터의 차단 주파수 f_c(Hz)를 계산한다."""
    return 1.0 / (2.0 * math.pi * r_ohm * c_farad)

print(round(rc_charge_voltage(6.0, 10e3, 100e-6, 1.0), 3))
print(round(rc_discharge_voltage(6.0, 10e3, 100e-6, 1.0), 3))
print(round(rc_cutoff_hz(10e3, 100e-9), 2))
`,
  },
]);
