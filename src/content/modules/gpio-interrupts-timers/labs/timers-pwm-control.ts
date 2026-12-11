import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "PWM 레지스터 계산기와 32비트 랩어라운드 타임아웃",
    prompt: md`
하드웨어 타이머 설정과 안전한 시간 경과 판별 함수 두 개를 완성합니다.

1. \`calc_pwm_regs(f_clk_hz, psc, target_pwm_hz, duty_ratio)\`: 시스템 클록 \`f_clk_hz\`, 프리스케일러 \`psc\`, 목표 PWM 주파수 \`target_pwm_hz\`, 듀티비 \`duty_ratio\`(\`0.0 ~ 1.0\`)를 받아 정수 튜플 \`(arr, ccr)\`을 돌려줍니다. \`arr = round(f_tick / target_pwm_hz) - 1\`, \`ccr = round((arr + 1) * duty_ratio)\`로 계산합니다.
2. \`has_elapsed_u32(start, now, timeout)\`: 부호 없는 32비트 카운터 값 \`start\`, \`now\`와 대기 시간 \`timeout\`이 주어졌을 때 랩어라운드를 고려한 경과 시간이 \`timeout\` 이상인지 \`bool\`로 돌려줍니다.
`,
    starter: py`
def calc_pwm_regs(f_clk_hz, psc, target_pwm_hz, duty_ratio):
    # TODO: f_tick = f_clk_hz / (psc + 1)을 구하고 arr, ccr 정수를 계산합니다.
    return 0, 0

def has_elapsed_u32(start, now, timeout):
    # TODO: ((now - start) & 0xFFFFFFFF) >= timeout을 반환합니다.
    return False

print(calc_pwm_regs(16_000_000, 15, 1000, 0.25))
print(has_elapsed_u32(0xFFFFFFFA, 0x00000004, 10))
`,
    tests: py`
@test("calc_pwm_regs: 16 MHz, PSC=15, 1 kHz, 25% -> (999, 250)")
def _():
    assert calc_pwm_regs(16_000_000, 15, 1000, 0.25) == (999, 250)

@test("calc_pwm_regs: 72 MHz, PSC=71, 50 Hz 서보, 7.5% -> (19999, 1500)")
def _():
    assert calc_pwm_regs(72_000_000, 71, 50, 0.075) == (19999, 1500)

@test("has_elapsed_u32: 일반 구간과 32비트 랩어라운드 경계")
def _():
    assert has_elapsed_u32(100, 110, 10) is True
    assert has_elapsed_u32(100, 109, 10) is False
    assert has_elapsed_u32(0xFFFFFFFA, 0x00000004, 10) is True
    assert has_elapsed_u32(0xFFFFFFFA, 0x00000003, 10) is False
`,
    hints: [
      "`f_tick = f_clk_hz / (psc + 1)`이고 1주기 틱 수는 `ticks = round(f_tick / target_pwm_hz)`입니다. `arr`은 여기서 1을 뺍니다.",
      "`ccr = round((arr + 1) * duty_ratio)`로 계산해 `(int(arr), int(ccr))`을 돌려줍니다.",
      "Python의 음수 비트 마스크 `((now - start) & 0xFFFFFFFF)`는 C의 32비트 부호 없는 뺄셈과 똑같이 동작합니다.",
    ],
    solution: py`
def calc_pwm_regs(f_clk_hz, psc, target_pwm_hz, duty_ratio):
    f_tick = f_clk_hz / (psc + 1)
    ticks = int(round(f_tick / target_pwm_hz))
    arr = ticks - 1
    ccr = int(round(ticks * duty_ratio))
    return arr, ccr

def has_elapsed_u32(start, now, timeout):
    return ((now - start) & 0xFFFFFFFF) >= timeout

print(calc_pwm_regs(16_000_000, 15, 1000, 0.25))
print(has_elapsed_u32(0xFFFFFFFA, 0x00000004, 10))
`,
  },
]);
