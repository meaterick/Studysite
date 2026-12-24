import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "비블로킹 랩어라운드 안전 주기 실행기와 디바운스 FSM",
    prompt: md`

베어메탈 슈퍼루프에서 \`delay()\` 없이 동작하는 두 함수를 작성합니다.

1. \`is_period_elapsed(now_ms, last_ms, period_ms)\`: 32비트 부호 없는 밀리초 카운터(\`0 ~ 0xFFFFFFFF\`)에서 \`last_ms\` 이후 경과 시간이 \`period_ms\` 이상이면 \`True\`, 아니면 \`False\`를 돌려줍니다. 반드시 \`(now_ms - last_ms) & 0xFFFFFFFF\`를 사용해 랩어라운드 경계에서도 정확히 동작해야 합니다.
2. \`debounce_step(state, raw_pressed, now_ms, enter_ms, debounce_ms=20)\`: 버튼 디바운스 유한 상태 머신의 1스텝 전이를 구현합니다. 상태는 \`"RELEASED"\`, \`"DEBOUNCE_PRESS"\`, \`"PRESSED"\` 세 가지이며 튜플 \`(next_state, next_enter_ms, triggered_event)\`를 돌려줍니다.
   - \`"RELEASED"\`에서 \`raw_pressed\`가 \`True\`이면 \`("DEBOUNCE_PRESS", now_ms, False)\`로 전이합니다.
   - \`"DEBOUNCE_PRESS"\`에서 \`raw_pressed\`가 \`False\`로 풀리면 노이즈이므로 \`("RELEASED", now_ms, False)\`로 돌아갑니다. \`raw_pressed\`가 \`True\`이고 경과 시간이 \`debounce_ms\` 이상이면 \`("PRESSED", now_ms, True)\`(눌림 이벤트 1회 발생)로 전이합니다.
   - \`"PRESSED"\`에서 \`raw_pressed\`가 \`False\`이면 \`("RELEASED", now_ms, False)\`로 돌아갑니다.
   - 그 밖의 경우 현재 \`(state, enter_ms, False)\`를 유지합니다.
`,
    starter: py`
MASK32 = 0xFFFFFFFF

def is_period_elapsed(now_ms, last_ms, period_ms):
    """32비트 랩어라운드에 안전한 경과 시간 비교."""
    # TODO: 부호 없는 32비트 뺄셈으로 경과 시간이 period_ms 이상인지 판정합니다.
    return False

def debounce_step(state, raw_pressed, now_ms, enter_ms, debounce_ms=20):
    """버튼 디바운스 FSM 한 스텝 전이 -> (next_state, next_enter_ms, triggered)."""
    # TODO: RELEASED -> DEBOUNCE_PRESS -> PRESSED 상태 전이를 구현합니다.
    return state, enter_ms, False

print(is_period_elapsed(5, 0xFFFFFFFC, 9))
s, t0, ev = debounce_step("RELEASED", True, 100, 0)
print(s, t0, ev)
print(debounce_step(s, True, 120, t0))
`,
    tests: py`
@test("is_period_elapsed: 일반 구간과 0xFFFFFFFF 랩어라운드 경계")
def _():
    assert is_period_elapsed(100, 80, 20) is True
    assert is_period_elapsed(99, 80, 20) is False
    assert is_period_elapsed(5, 0xFFFFFFFC, 9) is True
    assert is_period_elapsed(4, 0xFFFFFFFC, 9) is False

@test("debounce_step: 짧은 채터링 무시 후 안정 눌림 시 1회 이벤트 발생")
def _():
    s, t0, ev = debounce_step("RELEASED", True, 10, 0, 20)
    assert (s, t0, ev) == ("DEBOUNCE_PRESS", 10, False)
    # 15 ms 만에 풀림 -> 채터링 노이즈로 무시
    s, t0, ev = debounce_step(s, False, 25, t0, 20)
    assert (s, t0, ev) == ("RELEASED", 25, False)
    # 다시 눌려 20 ms 이상 유지
    s, t0, ev = debounce_step(s, True, 50, t0, 20)
    assert (s, t0, ev) == ("DEBOUNCE_PRESS", 50, False)
    s, t0, ev = debounce_step(s, True, 65, t0, 20)
    assert (s, t0, ev) == ("DEBOUNCE_PRESS", 50, False)
    s, t0, ev = debounce_step(s, True, 70, t0, 20)
    assert (s, t0, ev) == ("PRESSED", 70, True)
    # 계속 누르고 있어도 이벤트 재발생 안 함
    s, t0, ev = debounce_step(s, True, 90, t0, 20)
    assert (s, t0, ev) == ("PRESSED", 70, False)

@test("debounce_step: 손을 떼면 RELEASED로 돌아가고 다시 누를 수 있다")
def _():
    assert debounce_step("PRESSED", False, 100, 70, 20) == ("RELEASED", 100, False)
    assert debounce_step("RELEASED", False, 120, 100, 20) == ("RELEASED", 100, False)
    assert debounce_step("RELEASED", True, 130, 100, 20) == ("DEBOUNCE_PRESS", 130, False)
`,
    hints: [
      "`is_period_elapsed`는 `((now_ms - last_ms) & MASK32) >= period_ms` 한 줄입니다.",
      "`debounce_step`의 `DEBOUNCE_PRESS` 분기에서 `if not raw_pressed:`를 먼저 확인하고, 이어서 `if is_period_elapsed(now_ms, enter_ms, debounce_ms):`로 확정 전이합니다.",
    ],
    solution: py`
MASK32 = 0xFFFFFFFF

def is_period_elapsed(now_ms, last_ms, period_ms):
    """32비트 랩어라운드에 안전한 경과 시간 비교."""
    return ((now_ms - last_ms) & MASK32) >= period_ms

def debounce_step(state, raw_pressed, now_ms, enter_ms, debounce_ms=20):
    """버튼 디바운스 FSM 한 스텝 전이 -> (next_state, next_enter_ms, triggered)."""
    if state == "RELEASED":
        if raw_pressed:
            return "DEBOUNCE_PRESS", now_ms, False
    elif state == "DEBOUNCE_PRESS":
        if not raw_pressed:
            return "RELEASED", now_ms, False
        if is_period_elapsed(now_ms, enter_ms, debounce_ms):
            return "PRESSED", now_ms, True
    elif state == "PRESSED":
        if not raw_pressed:
            return "RELEASED", now_ms, False
    return state, enter_ms, False

print(is_period_elapsed(5, 0xFFFFFFFC, 9))
s, t0, ev = debounce_step("RELEASED", True, 100, 0)
print(s, t0, ev)
print(debounce_step(s, True, 120, t0))
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "switch로 만드는 버튼 디바운스 상태 머신",
    prompt: md`
기계식 버튼은 누르거나 뗄 때 몇 ms 동안 접점이 떨려 값이 여러 번 바뀝니다. 같은 값이 20 ms 이상 이어질 때만 믿는 상태 머신을 만듭니다. \`button_update(b, down, now)\`는 메인 루프가 돌 때마다 불리며, **눌림이 확정된 순간에만** \`true\`를 돌려줍니다.

| 지금 상태 | 조건 | 다음 상태 | 반환값 |
| --- | --- | --- | --- |
| \`RELEASED\` | 눌림 | \`PRESSING\`, 시각 기록 | \`false\` |
| \`PRESSING\` | 뗌 | \`RELEASED\` | \`false\` |
| \`PRESSING\` | 눌린 채 20 ms 이상 지남 | \`PRESSED\` | \`true\` |
| \`PRESSED\` | 뗌 | \`RELEASING\`, 시각 기록 | \`false\` |
| \`RELEASING\` | 눌림 | \`PRESSED\` | \`false\` |
| \`RELEASING\` | 뗀 채 20 ms 이상 지남 | \`RELEASED\` | \`false\` |

표에 없는 조건에서는 상태를 바꾸지 않고 \`false\`를 돌려줍니다. \`RELEASED\`는 채워 두었으니 나머지 세 상태를 완성합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define DEBOUNCE_MS 20

typedef enum { RELEASED, PRESSING, PRESSED, RELEASING } button_state_t;

typedef struct {
    button_state_t state;
    uint32_t since_ms;                 // PRESSING이나 RELEASING이 시작된 시각
} button_t;

bool button_update(button_t *b, bool down, uint32_t now) {
    switch (b->state) {
    case RELEASED:
        if (down) {
            b->state = PRESSING;
            b->since_ms = now;
        }
        break;
    case PRESSING:
        // TODO: 떼면 RELEASED로, 눌린 채 DEBOUNCE_MS가 지나면 PRESSED로 바꾸고 true를 돌려줍니다.
        break;
    case PRESSED:
        // TODO: 떼면 RELEASING으로 바꾸고 시각을 기록합니다.
        break;
    case RELEASING:
        // TODO: 다시 눌리면 PRESSED로, 뗀 채 DEBOUNCE_MS가 지나면 RELEASED로 바꿉니다.
        break;
    }
    return false;
}

int main(void) {
    // 5 ms마다 읽은 버튼 값: 누를 때와 뗄 때 접점이 떨립니다.
    const char *samples = "0101111111010000001111110000";
    button_t button = {0};
    int presses = 0;
    for (int i = 0; samples[i] != '\0'; i++) {
        if (button_update(&button, samples[i] == '1', i * 5)) {
            printf("%d ms: 눌림 확정\n", i * 5);   // 35 ms, 110 ms
            presses++;
        }
    }
    printf("눌린 횟수: %d (2)\n", presses);
    return 0;
}
`,
    tests: c`
TEST("20 ms 동안 눌려 있으면 그 순간 true") {
    button_t b = {0};
    CHECK(!button_update(&b, true, 100), "막 눌린 100 ms에는 아직 확정되지 않았으므로 false입니다.");
    CHECK(!button_update(&b, true, 119), "19 ms가 지난 119 ms에는 false입니다.");
    CHECK(button_update(&b, true, 120), "20 ms가 지난 120 ms에는 true입니다.");
    CHECK_EQ(b.state, PRESSED, "눌림이 확정된 뒤의 state(PRESSED는 2)");
}

TEST("20 ms보다 짧게 눌리면 무시한다") {
    button_t b = {0};
    button_update(&b, true, 100);
    button_update(&b, false, 110);
    CHECK_EQ(b.state, RELEASED, "10 ms 만에 뗀 뒤의 state(RELEASED는 0)");
    CHECK(!button_update(&b, false, 130), "떼어져 있으므로 false입니다.");
}

TEST("떨리면 마지막으로 눌린 때부터 20 ms를 잰다") {
    button_t b = {0};
    button_update(&b, true, 100);
    button_update(&b, false, 105);
    button_update(&b, true, 110);
    CHECK(!button_update(&b, true, 125), "110 ms에 다시 눌렸으므로 125 ms에는 15 ms만 지났습니다.");
    CHECK(button_update(&b, true, 130), "110 ms부터 20 ms가 지난 130 ms에는 true입니다.");
}

TEST("누르고 있는 동안에는 다시 true가 되지 않는다") {
    button_t b = {0};
    int count = 0;
    for (uint32_t now = 0; now <= 500; now += 5) count += button_update(&b, true, now);
    CHECK_EQ(count, 1, "500 ms 동안 누르고 있을 때 true가 나온 횟수");
}

TEST("뗄 때 떨려도 새로 눌린 것으로 세지 않는다") {
    button_t b = {.state = PRESSED};
    button_update(&b, false, 100);
    CHECK_EQ(b.state, RELEASING, "뗀 직후의 state(RELEASING은 3)");
    CHECK(!button_update(&b, true, 105), "떼는 중의 떨림이므로 false입니다.");
    CHECK_EQ(b.state, PRESSED, "떨려서 다시 눌린 뒤의 state(PRESSED는 2)");
}

TEST("뗀 채 20 ms가 지나야 RELEASED가 되고, 다시 누르면 또 true") {
    button_t b = {.state = PRESSED};
    button_update(&b, false, 100);
    button_update(&b, false, 119);
    CHECK_EQ(b.state, RELEASING, "뗀 지 19 ms 뒤의 state(RELEASING은 3)");
    CHECK(!button_update(&b, false, 120), "떼는 동안에는 true를 돌려주지 않습니다.");
    CHECK_EQ(b.state, RELEASED, "뗀 지 20 ms 뒤의 state(RELEASED는 0)");
    button_update(&b, true, 130);
    CHECK(button_update(&b, true, 150), "130 ms에 다시 눌러 20 ms가 지났으므로 true입니다.");
}

TEST("밀리초 카운터가 0으로 되돌아가도 20 ms를 잰다") {
    button_t b = {0};
    button_update(&b, true, 0xFFFFFFF6u);
    CHECK(!button_update(&b, true, 0x00000005u), "15 ms가 지났으므로 false입니다.");
    CHECK(button_update(&b, true, 0x0000000Au), "20 ms가 지났으므로 true입니다.");
}
`,
    hints: [
      "표의 한 줄이 `if` 하나입니다. 상태마다 먼저 값이 바뀌었는지 보고, 그다음에 시간이 지났는지 봅니다.",
      "지난 시간은 `now - b->since_ms`로 구합니다. 둘 다 `uint32_t`라 카운터가 되돌아가도 맞습니다. `now >= b->since_ms + DEBOUNCE_MS`로 비교하면 덧셈이 넘칠 때 틀립니다.",
      "`PRESSING`은 `if (!down) b->state = RELEASED;`와 `else if (now - b->since_ms >= DEBOUNCE_MS)`로 나누고, 뒤쪽에서 상태를 바꾼 다음 `return true;`를 실행합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define DEBOUNCE_MS 20

typedef enum { RELEASED, PRESSING, PRESSED, RELEASING } button_state_t;

typedef struct {
    button_state_t state;
    uint32_t since_ms;                 // PRESSING이나 RELEASING이 시작된 시각
} button_t;

bool button_update(button_t *b, bool down, uint32_t now) {
    switch (b->state) {
    case RELEASED:
        if (down) {
            b->state = PRESSING;
            b->since_ms = now;
        }
        break;
    case PRESSING:
        if (!down) {
            b->state = RELEASED;
        } else if (now - b->since_ms >= DEBOUNCE_MS) {
            b->state = PRESSED;
            return true;
        }
        break;
    case PRESSED:
        if (!down) {
            b->state = RELEASING;
            b->since_ms = now;
        }
        break;
    case RELEASING:
        if (down) {
            b->state = PRESSED;
        } else if (now - b->since_ms >= DEBOUNCE_MS) {
            b->state = RELEASED;
        }
        break;
    }
    return false;
}

int main(void) {
    // 5 ms마다 읽은 버튼 값: 누를 때와 뗄 때 접점이 떨립니다.
    const char *samples = "0101111111010000001111110000";
    button_t button = {0};
    int presses = 0;
    for (int i = 0; samples[i] != '\0'; i++) {
        if (button_update(&button, samples[i] == '1', i * 5)) {
            printf("%d ms: 눌림 확정\n", i * 5);   // 35 ms, 110 ms
            presses++;
        }
    }
    printf("눌린 횟수: %d (2)\n", presses);
    return 0;
}
`,
  },
]);
