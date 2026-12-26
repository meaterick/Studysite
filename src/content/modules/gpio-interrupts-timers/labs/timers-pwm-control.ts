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
    title: "C로 LED 점멸 주기와 PWM의 CCR 값 계산하기",
    prompt: md`
시간이 지났는지 확인하는 함수, PWM의 CCR 값을 구하는 함수, LED를 일정한 간격으로 켜고 끄는 함수를 완성합니다. \`delay()\`는 지정한 시간이 지날 때까지 다음 문장을 실행하지 않으므로, 그동안 다른 작업을 할 수 없습니다. 여기서는 \`delay()\`를 쓰지 않습니다. 1 ms마다 1씩 늘어나는 카운터의 현재 값 \`now\`로 시간이 지났는지 판단합니다. 메인 루프는 반복할 때마다 \`blinker_update\`를 호출합니다.

| 함수 | 전달받는 값 | 반환하는 값 |
| --- | --- | --- |
| \`elapsed(now, start, period)\` | 현재 시각, 시작 시각, 기다릴 시간(ms) | \`period\` ms 이상 지났으면 \`true\`, 아니면 \`false\` |
| \`pwm_ccr(arr, percent)\` | ARR 값, 듀티비(%) | CCR 값 |
| \`blinker_update(b, now)\` | LED의 상태가 저장된 주소, 현재 시각 | LED가 켜져 있으면 \`true\`, 꺼져 있으면 \`false\` |

\`b\`가 가리키는 LED의 상태는 \`blinker_t\`라는 구조체입니다. **구조체(structure)**는 여러 변수를 하나로 묶은 자료형이고, 그 안의 변수를 **멤버(member)**라 합니다.

| 멤버 | 내용 |
| --- | --- |
| \`last_ms\` | 시간을 재는 기준 시각(ms) |
| \`period_ms\` | LED를 켜고 끄는 간격(ms) |
| \`on\` | LED가 켜져 있으면 \`true\` |

**규칙**

1. \`elapsed\`: 카운터가 \`0xFFFFFFFF\`에서 0으로 되돌아간 뒤에도 결과가 맞아야 합니다.
2. \`pwm_ccr\`: $(\text{ARR}+1) \times \text{percent} / 100$을 계산하고 소수점 아래를 버립니다. \`percent\`가 100보다 크면 100으로 계산합니다.
3. \`blinker_update\`: \`last_ms\`부터 \`period_ms\` 이상 지났으면 \`on\`을 반대 값으로 바꿉니다. 이때 \`last_ms\`에는 **\`period_ms\`를 더합니다**. 지나지 않았으면 아무것도 바꾸지 않습니다. 두 경우 모두 \`on\`을 반환합니다.

예를 들어 ARR이 999이고 듀티비가 25%이면 CCR은 $1000 \times 25 / 100 = 250$입니다.

규칙 3에서 \`last_ms\`에 \`now\`를 저장하면 함수가 늦게 호출된 시간만큼 다음 전환도 늦어지고, 늦은 시간이 계속 더해집니다. 간격이 500 ms인데 503 ms에 호출된 경우를 비교합니다.

| 방법 | 새 \`last_ms\` | 다음 전환 시각 |
| --- | ---: | ---: |
| \`period_ms\`를 더함 | 500 | 1000 ms |
| \`now\`를 저장 | 503 | 1003 ms |

세 함수를 작성할 때 쓰는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`if (조건) { … }\` | 조건이 참일 때만 중괄호 안의 문장을 실행합니다. |
| \`x >= y\` | \`x\`가 \`y\`보다 크거나 같으면 \`true\`입니다. |
| \`b->on\` | 주소 \`b\`에 저장된 구조체의 멤버 \`on\`입니다. |
| \`!b->on\` | \`b->on\`의 반대 값입니다. |
| \`b->last_ms += 500;\` | \`last_ms\`에 500을 더한 값을 \`last_ms\`에 저장합니다. |

\`main\`이 출력하는 괄호 안의 수는 올바른 결과입니다. \`true\`는 1, \`false\`는 0으로 출력됩니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t last_ms;      // 시간을 재는 기준 시각(ms)
    uint32_t period_ms;
    bool on;
} blinker_t;

bool elapsed(uint32_t now, uint32_t start, uint32_t period) {
    // TODO: start부터 now까지 지난 시간을 구해 period와 비교합니다.
    return false;
}

uint32_t pwm_ccr(uint32_t arr, uint32_t percent) {
    // TODO: percent를 100 이하로 제한하고, 곱셈을
    // 한 다음 나눗셈을 합니다.
    return 0;
}

bool blinker_update(blinker_t *b, uint32_t now) {
    // TODO: period_ms가 지났으면 on을 반대 값으로 바꾸고 last_ms에
    // period_ms를 더합니다.
    return b->on;
}

int main(void) {
    printf("경과: %d (1)\n", elapsed(0x00000004, 0xFFFFFFFA, 10));
    printf("CCR: %u (250)\n", pwm_ccr(999, 25));

    blinker_t led = {.period_ms = 500};
    uint32_t calls[] = {499, 503, 999, 1000, 1500};
    for (int i = 0; i < 5; i++) {
        // 차례로 0 1 1 0 1
        printf("%4u ms: %d\n", calls[i], blinker_update(&led, calls[i]));
    }
    return 0;
}
`,
    tests: c`
TEST("elapsed: 1000 ms에 시작해 10 ms를 기다리면 1010 ms부터 true") {
    CHECK(!elapsed(1009, 1000, 10), "1000 ms부터 1009 ms까지는 9 ms이므로 false를 반환해야 합니다.");
    CHECK(elapsed(1010, 1000, 10), "1000 ms부터 1010 ms까지는 10 ms이므로 true를 반환해야 합니다.");
}

TEST("elapsed: 카운터가 0으로 되돌아간 뒤에도 맞다") {
    CHECK(elapsed(0x00000004u, 0xFFFFFFFAu, 10), "0xFFFFFFFA에서 0x00000004까지는 10 ms이므로 true입니다.");
    CHECK(!elapsed(0x00000003u, 0xFFFFFFFAu, 10), "0xFFFFFFFA에서 0x00000003까지는 9 ms이므로 false입니다.");
}

TEST("elapsed: 카운터가 되돌아가기 직전에 시작해도 바로 true가 되지 않는다") {
    CHECK(!elapsed(0xFFFFFFFAu, 0xFFFFFFFAu, 10), "지난 시간이 0 ms이므로 false를 반환해야 합니다. start + period를 now와 비교하면 덧셈 결과가 32비트를 넘어 4가 되므로 잘못 판정합니다.");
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

TEST("blinker_update: period_ms가 지났을 때만 on이 바뀐다") {
    blinker_t b = {.period_ms = 500};
    CHECK_EQ(blinker_update(&b, 499), 0, "499 ms에 호출했을 때의 반환값");
    CHECK_EQ(blinker_update(&b, 500), 1, "500 ms에 호출했을 때의 반환값");
    CHECK_EQ(blinker_update(&b, 501), 1, "501 ms에 호출했을 때의 반환값");
    CHECK_EQ(blinker_update(&b, 1000), 0, "1000 ms에 호출했을 때의 반환값");
}

TEST("blinker_update: 늦게 호출되어도 다음 전환 시각이 늦어지지 않는다") {
    blinker_t b = {.period_ms = 500};
    blinker_update(&b, 503);
    CHECK_EQ(b.last_ms, 500, "503 ms에 호출한 뒤의 last_ms");
    CHECK_EQ(blinker_update(&b, 1000), 0, "503 ms 다음에 1000 ms에 호출했을 때의 반환값");
}
`,
    hints: [
      "`blinker_update`가 `elapsed`를 사용하므로 `elapsed`부터 완성합니다. 지난 시간은 현재 시각에서 시작 시각을 뺀 `now - start`입니다. `uint32_t`끼리 빼면 카운터가 0으로 되돌아간 뒤에도 지난 시간과 같습니다. 이 값을 `period`와 비교한 결과를 반환합니다.",
      "`now >= start + period`로 비교하면 덧셈 결과가 32비트를 넘을 때 잘못 판정합니다. `pwm_ccr`에서 `percent / 100`을 먼저 계산하면 소수점 아래를 버리므로, 100보다 작은 값은 모두 0이 됩니다. `arr + 1`에 `percent`를 곱한 뒤에 100으로 나눕니다.",
      "`elapsed`는 `return now - start >= period;`입니다. `pwm_ccr`은 `if (percent > 100) { percent = 100; }` 다음에 `return (arr + 1) * percent / 100;`을 실행합니다. `blinker_update`의 조건은 `if (elapsed(now, b->last_ms, b->period_ms))`입니다. 조건이 참이면 `b->on = !b->on;`과 `b->last_ms += b->period_ms;`를 실행합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    uint32_t last_ms;      // 시간을 재는 기준 시각(ms)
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
        // 차례로 0 1 1 0 1
        printf("%4u ms: %d\n", calls[i], blinker_update(&led, calls[i]));
    }
    return 0;
}
`,
  },
]);
