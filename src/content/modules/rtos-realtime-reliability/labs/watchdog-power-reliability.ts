import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "워치독 체크인 감시와 슬립 배터리 수명 계산",
    prompt: md`
무인 임베디드 장치의 신뢰성을 지키는 두 함수를 완성합니다.

1. \`should_kick_watchdog(checkin_mask, num_tasks)\`: 감시 대상 핵심 태스크가 \`num_tasks\`개(비트 \`0 .. num_tasks - 1\`)일 때, 모든 핵심 태스크 비트가 1로 모였으면 \`True\`, 하나라도 빠져 있으면 \`False\`를 돌려줍니다.
2. \`estimate_battery_days(period_ms, active_ms, i_active_ma, i_sleep_ma, battery_mah)\`: 주기 \`period_ms\` 중 \`active_ms\` 동안 \`i_active_ma\`(mA), 나머지 시간 동안 \`i_sleep_ma\`(mA)를 소비할 때 평균 소비 전류(mA)와 \`battery_mah\`(mAh) 배터리의 이론 수명(일 단위) 튜플 \`(i_avg_ma, life_days)\`를 돌려줍니다.
`,
    starter: py`
def should_kick_watchdog(checkin_mask, num_tasks):
    # TODO: required = (1 << num_tasks) - 1과 비교해 bool을 반환합니다.
    return False

def estimate_battery_days(period_ms, active_ms, i_active_ma, i_sleep_ma, battery_mah):
    # TODO: duty, i_avg_ma, life_days = (battery_mah / i_avg_ma) / 24.0 을 계산해 반환합니다.
    return 0.0, 0.0

print(should_kick_watchdog(0b111, 3), should_kick_watchdog(0b101, 3))
print(estimate_battery_days(10_000, 50, 20.0, 0.01, 1000.0))
`,
    tests: py`
@test("should_kick_watchdog: 모든 태스크 체크인 완료 여부 판별")
def _():
    assert should_kick_watchdog(0b111, 3) is True
    assert should_kick_watchdog(0b101, 3) is False
    assert should_kick_watchdog(0b1111, 4) is True
    assert should_kick_watchdog(0b0111, 4) is False

@test("estimate_battery_days: 0.5% 활성 듀티에서 평균 전류와 일수 계산")
def _():
    i_avg, days = estimate_battery_days(10_000, 50, 20.0, 0.01, 1000.0)
    assert approx(i_avg, 0.10995, 1e-5)
    assert approx(days, (1000.0 / 0.10995) / 24.0, 1e-3)

@test("estimate_battery_days: 100% 상시 활성 시 2.083일")
def _():
    i_avg, days = estimate_battery_days(1000, 1000, 20.0, 0.01, 1000.0)
    assert approx(i_avg, 20.0, 1e-6)
    assert approx(days, 1000.0 / 20.0 / 24.0, 1e-4)
`,
    hints: [
      "`required = (1 << num_tasks) - 1`은 하위 `num_tasks`개 비트가 모두 1인 마스크입니다. `(checkin_mask & required) == required`로 확인합니다.",
      "`duty = active_ms / period_ms`, `i_avg = duty * i_active_ma + (1.0 - duty) * i_sleep_ma`로 평균 전류를 구한 뒤 `battery_mah / i_avg / 24.0`으로 일수를 계산합니다.",
    ],
    solution: py`
def should_kick_watchdog(checkin_mask, num_tasks):
    required = (1 << num_tasks) - 1
    return (checkin_mask & required) == required

def estimate_battery_days(period_ms, active_ms, i_active_ma, i_sleep_ma, battery_mah):
    duty = active_ms / period_ms
    i_avg_ma = duty * i_active_ma + (1.0 - duty) * i_sleep_ma
    life_days = (battery_mah / i_avg_ma) / 24.0
    return i_avg_ma, life_days

print(should_kick_watchdog(0b111, 3), should_kick_watchdog(0b101, 3))
print(estimate_battery_days(10_000, 50, 20.0, 0.01, 1000.0))
`,
  },
]);
