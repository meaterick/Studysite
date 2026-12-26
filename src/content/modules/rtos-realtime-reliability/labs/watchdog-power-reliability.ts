import { c, defineExercises, md, py } from "../../../kit";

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
    assert should_kick_watchdog(0b1011, 2) is True, "감시 대상이 아닌 비트는 켜져 있어도 상관없습니다."
    assert should_kick_watchdog(0b1101, 2) is False, "감시 대상이 아닌 비트가 빠진 태스크를 대신할 수 없습니다."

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
  {
    key: "ex2",
    lang: "c",
    title: "모든 태스크가 정상 실행될 때만 워치독 갱신하기",
    prompt: md`
태스크 세 개가 모두 정상으로 실행될 때만 워치독을 갱신하는 세 함수를 완성합니다. 각 태스크는 맡은 작업을 한 번 마칠 때마다 변수 \`checkins\`에서 자기 비트를 1로 만듭니다. 이 기록을 **체크인(check-in)**이라 합니다. 태스크가 하나라도 멈추면 체크인이 빠져 워치독을 갱신하지 않고, 하드웨어가 시스템을 리셋합니다.

| 태스크 | 비트의 이름 | 비트 번호 | 값 |
| --- | --- | ---: | --- |
| 센서 | \`TASK_SENSOR\` | 0 | \`0x01\` |
| 통신 | \`TASK_COMM\` | 1 | \`0x02\` |
| 제어 | \`TASK_CONTROL\` | 2 | \`0x04\` |

\`ALL_TASKS\`는 세 비트가 모두 1인 값 \`0x07\`입니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`task_checkin(task)\` | 체크인하는 태스크의 비트 | 없음 |
| \`missing_tasks()\` | 없음 | 체크인하지 않은 태스크의 비트만 1인 값 |
| \`watchdog_service()\` | 없음 | 워치독을 갱신했으면 \`true\`, 아니면 \`false\` |

**규칙**

1. \`task_checkin(task)\`: \`checkins\`에서 전달받은 비트를 1로 만듭니다. 다른 태스크의 비트는 바꾸지 않습니다.
2. \`missing_tasks()\`: \`ALL_TASKS\`의 비트 가운데 \`checkins\`에서 0인 비트를 구합니다. 이 값으로 어느 태스크가 멈췄는지 확인할 수 있습니다.
3. \`watchdog_service()\`: 세 태스크가 모두 체크인했으면 \`IWDG_KR\`에 \`0xAAAA\`를 쓰고 \`checkins\`에 0을 저장한 뒤 \`true\`를 반환합니다. 아니면 아무것도 바꾸지 않고 \`false\`를 반환합니다. 갱신한 뒤 \`checkins\`를 0으로 지워야, 다음에 갱신할 때 세 태스크가 다시 체크인했는지 확인할 수 있습니다.

\`IWDG_KR\`은 STM32의 독립 워치독(IWDG)을 제어하는 레지스터입니다. 여기에 \`0xAAAA\`를 쓰면 워치독의 카운터가 시작 값으로 되돌아갑니다.

예를 들어 센서와 제어 태스크만 체크인하면 \`checkins\`는 \`0x05\`입니다. 이때 \`missing_tasks()\`는 통신 태스크의 비트인 \`0x02\`를 반환하고, \`watchdog_service()\`는 \`false\`를 반환합니다.

세 함수를 작성할 때 쓰는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`checkins \|= task;\` | \`checkins\`와 \`task\`를 OR한 값을 \`checkins\`에 저장합니다. |
| \`~checkins\` | \`checkins\`의 모든 비트를 0은 1로, 1은 0으로 바꾼 값입니다. |
| \`x & y\` | 두 값에서 모두 1인 비트만 1로 남긴 값입니다. |
| \`if (x != 0) { … }\` | \`x\`가 0이 아니면 중괄호 안의 문장을 실행합니다. |

\`main\`이 출력하는 괄호 안의 값은 올바른 결과입니다. 실제 RTOS에서는 여러 태스크가 \`checkins\`를 함께 바꾸므로 임계 구역으로 보호해야 합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define TASK_SENSOR  (1u << 0)
#define TASK_COMM    (1u << 1)
#define TASK_CONTROL (1u << 2)
#define ALL_TASKS    (TASK_SENSOR | TASK_COMM | TASK_CONTROL)

volatile uint32_t IWDG_KR;             // 0xAAAA를 쓰면 워치독의 카운터가 시작 값으로 되돌아갑니다.
static volatile uint32_t checkins;     // 체크인한 태스크의 비트가 1입니다.

void task_checkin(uint32_t task) {
    // TODO: checkins에서 이 태스크의 비트를 1로 만듭니다.
}

uint32_t missing_tasks(void) {
    // TODO: ALL_TASKS의 비트 가운데 체크인하지 않은 비트만 1인 값을 반환합니다.
    return 0;
}

bool watchdog_service(void) {
    // TODO: 모두 체크인했을 때만 워치독을 갱신하고, checkins에 0을 저장합니다.
    return false;
}

int main(void) {
    task_checkin(TASK_SENSOR);
    task_checkin(TASK_CONTROL);
    printf("갱신 %d (0), 빠진 태스크 0x%02X (02)\n", watchdog_service(), missing_tasks());
    task_checkin(TASK_COMM);
    printf("갱신 %d (1), ", watchdog_service());
    printf("IWDG_KR = 0x%04X (AAAA)\n", IWDG_KR);
    return 0;
}
`,
    tests: c`
TEST("watchdog_service: 모두 체크인하면 0xAAAA를 쓰고 true를 반환한다") {
    task_checkin(TASK_SENSOR);
    task_checkin(TASK_COMM);
    task_checkin(TASK_CONTROL);
    CHECK(watchdog_service(), "세 태스크가 모두 체크인했으므로 true를 반환해야 합니다.");
    CHECK_HEX(IWDG_KR, 0xAAAA, "모두 체크인했을 때 IWDG_KR에 쓴 값");
}

TEST("watchdog_service: 체크인하지 않은 태스크가 있으면 갱신하지 않는다") {
    task_checkin(TASK_SENSOR);
    task_checkin(TASK_CONTROL);
    CHECK(!watchdog_service(), "통신 태스크가 체크인하지 않았으므로 false를 반환해야 합니다.");
    CHECK_HEX(IWDG_KR, 0, "갱신하지 않았을 때의 IWDG_KR");
    task_checkin(TASK_COMM);
    CHECK(watchdog_service(), "앞에서 체크인한 기록이 유지되므로, 통신 태스크까지 체크인하면 true를 반환해야 합니다.");
}

TEST("task_checkin: 한 태스크가 세 번 체크인해도 그 태스크의 비트만 1이다") {
    for (int i = 0; i < 3; i++) task_checkin(TASK_SENSOR);
    CHECK_HEX(checkins, TASK_SENSOR, "센서 태스크가 세 번 체크인한 뒤의 checkins");
    CHECK(!watchdog_service(), "나머지 두 태스크가 체크인하지 않았으므로 false를 반환해야 합니다.");
}

TEST("watchdog_service: 갱신한 뒤에는 모두 다시 체크인해야 한다") {
    task_checkin(TASK_SENSOR);
    task_checkin(TASK_COMM);
    task_checkin(TASK_CONTROL);
    CHECK(watchdog_service(), "세 태스크가 모두 체크인했으므로 첫 번째 호출은 true를 반환해야 합니다.");
    CHECK_HEX(checkins, 0, "갱신한 뒤의 checkins");
    IWDG_KR = 0;
    task_checkin(TASK_SENSOR);
    CHECK(!watchdog_service(), "갱신한 뒤 센서 태스크만 다시 체크인했으므로 false를 반환해야 합니다.");
    CHECK_HEX(IWDG_KR, 0, "두 번째 호출에서 갱신하지 않았을 때의 IWDG_KR");
}

TEST("missing_tasks: 체크인하지 않은 태스크의 비트만 1인 값을 반환한다") {
    CHECK_HEX(missing_tasks(), 0x07, "체크인한 태스크가 없을 때 missing_tasks()의 반환값");
    task_checkin(TASK_SENSOR);
    task_checkin(TASK_CONTROL);
    CHECK_HEX(missing_tasks(), 0x02, "센서와 제어 태스크만 체크인했을 때 missing_tasks()의 반환값");
}
`,
    hints: [
      "`task_checkin`, `missing_tasks`, `watchdog_service` 순서로 완성합니다. `task_checkin`에서는 `checkins`와 `task`를 OR해 저장합니다. `checkins = task;`로 대입하면 다른 태스크의 기록이 사라집니다. 횟수가 아니라 비트로 기록하므로 같은 태스크가 여러 번 체크인해도 결과가 같습니다.",
      "체크인하지 않은 태스크는 `ALL_TASKS`에서는 1이고 `checkins`에서는 0인 비트입니다. `checkins`의 모든 비트를 반대로 바꾼 `~checkins`와 `ALL_TASKS`를 AND하면 이 비트만 남습니다. `~checkins`만 반환하면 태스크에 해당하지 않는 위쪽 비트까지 1이 됩니다. 결과가 0이면 모두 체크인한 것이므로 워치독을 갱신합니다.",
      "`task_checkin`은 `checkins |= task;`, `missing_tasks`는 `return ALL_TASKS & ~checkins;`입니다. `watchdog_service`는 `if (missing_tasks() != 0) { return false; }`로 시작합니다. 이어서 `IWDG_KR = 0xAAAA;`, `checkins = 0;`, `return true;`를 차례로 실행합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define TASK_SENSOR  (1u << 0)
#define TASK_COMM    (1u << 1)
#define TASK_CONTROL (1u << 2)
#define ALL_TASKS    (TASK_SENSOR | TASK_COMM | TASK_CONTROL)

volatile uint32_t IWDG_KR;             // 0xAAAA를 쓰면 워치독의 카운터가 시작 값으로 되돌아갑니다.
static volatile uint32_t checkins;     // 체크인한 태스크의 비트가 1입니다.

void task_checkin(uint32_t task) {
    checkins |= task;
}

uint32_t missing_tasks(void) {
    return ALL_TASKS & ~checkins;
}

bool watchdog_service(void) {
    if (missing_tasks() != 0) {
        return false;
    }
    IWDG_KR = 0xAAAA;
    checkins = 0;
    return true;
}

int main(void) {
    task_checkin(TASK_SENSOR);
    task_checkin(TASK_CONTROL);
    printf("갱신 %d (0), 빠진 태스크 0x%02X (02)\n", watchdog_service(), missing_tasks());
    task_checkin(TASK_COMM);
    printf("갱신 %d (1), ", watchdog_service());
    printf("IWDG_KR = 0x%04X (AAAA)\n", IWDG_KR);
    return 0;
}
`,
  },
]);
