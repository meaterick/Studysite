import { c, defineExercises, md, py } from "../../../kit";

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
  {
    key: "ex2",
    lang: "c",
    title: "C로 주기 작업과 PWM 듀티 만들기",
    prompt: md`
\`delay()\`로 기다리지 않고, 1 ms마다 늘어나는 카운터 값 \`now\`만 보고 LED를 깜빡이는 코드를 만듭니다. 세 함수를 완성합니다.

1. \`elapsed(now, start, period)\`: \`start\`부터 \`period\` ms 이상 지났으면 \`true\`를 돌려줍니다. 카운터가 \`0xFFFFFFFF\`에서 0으로 되돌아간 직후에도 맞아야 합니다.
2. \`pwm_ccr(arr, percent)\`: 듀티비가 \`percent\`%가 되는 CCR 값 $(\text{ARR}+1) \times \text{percent} / 100$을 소수점 아래를 버리고 돌려줍니다. 100을 넘는 \`percent\`는 100으로 봅니다.
3. \`blinker_update(b, now)\`: 주기가 지났으면 \`on\`을 뒤집고, 기준 시각 \`last_ms\`를 **\`period_ms\`만큼** 옮깁니다. 그다음 \`on\`을 돌려줍니다.

기준 시각을 \`now\`로 바꾸면 함수가 몇 ms 늦게 불릴 때마다 그만큼 주기가 밀리고, 늦은 시간이 계속 쌓입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t last_ms;      // 마지막으로 뒤집은 기준 시각
    uint32_t period_ms;
    bool on;
} blinker_t;

bool elapsed(uint32_t now, uint32_t start, uint32_t period) {
    // TODO: 카운터가 0으로 되돌아가도 맞는 방법으로 비교합니다.
    return false;
}

uint32_t pwm_ccr(uint32_t arr, uint32_t percent) {
    // TODO: 정수 나눗셈의 순서에 주의합니다.
    return 0;
}

bool blinker_update(blinker_t *b, uint32_t now) {
    // TODO: 주기가 지났으면 on을 뒤집고 last_ms를 옮깁니다.
    return b->on;
}

int main(void) {
    printf("경과: %d (1)\n", elapsed(0x00000004, 0xFFFFFFFA, 10));
    printf("CCR: %u (250)\n", pwm_ccr(999, 25));

    blinker_t led = {.period_ms = 500};
    uint32_t calls[] = {499, 503, 999, 1000, 1500};
    for (int i = 0; i < 5; i++) {
        printf("%4u ms: %d\n", calls[i], blinker_update(&led, calls[i]));   // 0 1 1 0 1
    }
    return 0;
}
`,
    tests: c`
TEST("elapsed: 1000에서 시작한 10 ms는 1010부터 true") {
    CHECK(!elapsed(1009, 1000, 10), "9 ms가 지났으면 false입니다.");
    CHECK(elapsed(1010, 1000, 10), "10 ms가 지났으면 true입니다.");
}

TEST("elapsed: 카운터가 0으로 되돌아간 뒤에도 맞다") {
    CHECK(elapsed(0x00000004u, 0xFFFFFFFAu, 10), "0xFFFFFFFA에서 0x00000004까지는 10 ms이므로 true입니다.");
    CHECK(!elapsed(0x00000003u, 0xFFFFFFFAu, 10), "0xFFFFFFFA에서 0x00000003까지는 9 ms이므로 false입니다.");
}

TEST("elapsed: 되돌아가기 직전에 시작해도 바로 true가 되지 않는다") {
    CHECK(!elapsed(0xFFFFFFFAu, 0xFFFFFFFAu, 10), "아직 0 ms가 지났으므로 false입니다. start + period를 비교하면 덧셈 결과가 되돌아가 작은 수가 됩니다.");
}

TEST("pwm_ccr: ARR 999에서 25%는 250, 100%는 1000") {
    CHECK_EQ(pwm_ccr(999, 25), 250, "pwm_ccr(999, 25)");
    CHECK_EQ(pwm_ccr(999, 0), 0, "pwm_ccr(999, 0)");
    CHECK_EQ(pwm_ccr(999, 100), 1000, "pwm_ccr(999, 100)");
    CHECK_EQ(pwm_ccr(65535, 50), 32768, "pwm_ccr(65535, 50)");
}

TEST("pwm_ccr: 100%를 넘으면 100%로 제한한다") {
    CHECK_EQ(pwm_ccr(999, 101), 1000, "pwm_ccr(999, 101)");
    CHECK_EQ(pwm_ccr(999, 150), 1000, "pwm_ccr(999, 150)");
}

TEST("blinker_update: 주기가 지날 때만 on이 뒤집힌다") {
    blinker_t b = {.period_ms = 500};
    CHECK_EQ(blinker_update(&b, 499), 0, "499 ms의 on");
    CHECK_EQ(blinker_update(&b, 500), 1, "500 ms의 on");
    CHECK_EQ(blinker_update(&b, 501), 1, "501 ms의 on");
    CHECK_EQ(blinker_update(&b, 1000), 0, "1000 ms의 on");
}

TEST("blinker_update: 늦게 불려도 주기가 밀리지 않는다") {
    blinker_t b = {.period_ms = 500};
    blinker_update(&b, 503);
    CHECK_EQ(b.last_ms, 500, "503 ms에 불린 뒤의 last_ms");
    CHECK_EQ(blinker_update(&b, 1000), 0, "1000 ms의 on");
}
`,
    hints: [
      "`uint32_t`끼리 뺀 `now - start`는 카운터가 되돌아간 뒤에도 지난 시간과 같습니다. `start + period`를 먼저 계산하면 그 덧셈이 넘칠 수 있습니다.",
      "`percent / 100`을 먼저 계산하면 정수 나눗셈이라 100보다 작은 값은 모두 0이 됩니다. 곱한 뒤에 나눕니다.",
      "`blinker_update`는 `if (elapsed(now, b->last_ms, b->period_ms))`일 때 `b->on = !b->on;`과 `b->last_ms += b->period_ms;`를 실행합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t last_ms;      // 마지막으로 뒤집은 기준 시각
    uint32_t period_ms;
    bool on;
} blinker_t;

bool elapsed(uint32_t now, uint32_t start, uint32_t period) {
    return now - start >= period;
}

uint32_t pwm_ccr(uint32_t arr, uint32_t percent) {
    if (percent > 100) {
        percent = 100;
    }
    return (arr + 1) * percent / 100;
}

bool blinker_update(blinker_t *b, uint32_t now) {
    if (elapsed(now, b->last_ms, b->period_ms)) {
        b->on = !b->on;
        b->last_ms += b->period_ms;
    }
    return b->on;
}

int main(void) {
    printf("경과: %d (1)\n", elapsed(0x00000004, 0xFFFFFFFA, 10));
    printf("CCR: %u (250)\n", pwm_ccr(999, 25));

    blinker_t led = {.period_ms = 500};
    uint32_t calls[] = {499, 503, 999, 1000, 1500};
    for (int i = 0; i < 5; i++) {
        printf("%4u ms: %d\n", calls[i], blinker_update(&led, calls[i]));   // 0 1 1 0 1
    }
    return 0;
}
`,
  },
]);
