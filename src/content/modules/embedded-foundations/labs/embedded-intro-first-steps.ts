import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "스마트 선풍기 제어 판단과 클록 주기 계산",
    prompt: md`
임베디드 시스템의 기본 제어 흐름(입력 → 처리 → 출력)을 함수 두 개로 구현합니다.

1. \`decide_fan_outputs(temp_c, button_pressed)\`: 현재 온도 \`temp_c\`(실수 또는 정수)와 강제 작동 버튼 상태 \`button_pressed\`(\`bool\`)를 입력받습니다. 아래 규칙에 따라 \`(fan_on, warn_led)\` 불리언 튜플을 돌려줍니다.
   - \`button_pressed\`가 \`True\`이거나 \`temp_c >= 28\`이면 \`fan_on\`은 \`True\`, 아니면 \`False\`입니다.
   - \`temp_c >= 35\`이면 \`warn_led\`는 \`True\`, 아니면 \`False\`입니다.
2. \`clock_period_ns(freq_mhz)\`: MCU 클록 주파수 \`freq_mhz\`(MHz 단위)가 주어졌을 때, 클록 1회 진동에 걸리는 시간(나노초, ns)을 실수로 돌려줍니다. (힌트: $1\\,\\mathrm{MHz}$의 1주기는 $1000\\,\\mathrm{ns}$입니다.)
`,
    starter: py`
def decide_fan_outputs(temp_c, button_pressed):
    # TODO: (fan_on, warn_led) 튜플을 반환합니다.
    return False, False

def clock_period_ns(freq_mhz):
    # TODO: 1000.0 / freq_mhz 를 반환합니다.
    return 0.0

print(decide_fan_outputs(26, False))
print(decide_fan_outputs(36, False))
print(clock_period_ns(16))
`,
    tests: py`
@test("decide_fan_outputs: 정상 온도·버튼 미입력 -> 모두 꺼짐")
def _():
    assert decide_fan_outputs(24, False) == (False, False)

@test("decide_fan_outputs: 28도 이상 또는 버튼 눌림 -> 선풍기 켜짐")
def _():
    assert decide_fan_outputs(28, False) == (True, False)
    assert decide_fan_outputs(22, True) == (True, False)

@test("decide_fan_outputs: 35도 이상 -> 선풍기와 경고 LED 모두 켜짐")
def _():
    assert decide_fan_outputs(35, False) == (True, True)
    assert decide_fan_outputs(38, True) == (True, True)

@test("clock_period_ns: 16 MHz -> 62.5 ns, 100 MHz -> 10.0 ns")
def _():
    assert approx(clock_period_ns(16), 62.5, 1e-6)
    assert approx(clock_period_ns(100), 10.0, 1e-6)
`,
    hints: [
      "`fan_on = button_pressed or (temp_c >= 28)`이고 `warn_led = temp_c >= 35`입니다.",
      "주파수 $f$와 주기 $T$의 관계는 $T = 1/f$입니다. $f$가 MHz($10^6\\,\\mathrm{Hz}$)이면 $T = 1000.0 / f$ (ns)가 됩니다.",
    ],
    solution: py`
def decide_fan_outputs(temp_c, button_pressed):
    fan_on = bool(button_pressed or temp_c >= 28)
    warn_led = bool(temp_c >= 35)
    return fan_on, warn_led

def clock_period_ns(freq_mhz):
    return 1000.0 / freq_mhz

print(decide_fan_outputs(26, False))
print(decide_fan_outputs(36, False))
print(clock_period_ns(16))
`,
  },
]);
