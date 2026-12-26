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
    title: "switch 문으로 버튼 디바운스 상태 머신 만들기",
    prompt: md`
버튼을 한 번 누르면 눌림을 한 번만 알리는 상태 머신을 완성합니다. 기계식 버튼은 누르거나 뗄 때 몇 ms 동안 접점이 붙었다 떨어지기를 반복해 값이 여러 번 바뀝니다. 이 현상을 **바운스(bounce)**라 합니다. 값이 일정한 시간 동안 유지될 때만 입력으로 처리하는 방법을 **디바운스(debounce)**라 합니다.

함수 \`button_update(b, down, now)\`는 메인 루프가 한 번 반복될 때마다 호출됩니다.

**전달받는 값**

- \`b\`: 버튼의 상태를 저장한 구조체의 주소입니다. 멤버 \`state\`는 지금 상태이고, \`since_ms\`는 버튼 값이 바뀐 시각(ms)입니다.
- \`down\`: 버튼이 눌려 있으면 \`true\`, 떼어져 있으면 \`false\`입니다.
- \`now\`: 현재 시각(ms)입니다.

**반환하는 값**: 눌림이 확정된 순간에만 \`true\`이고, 그 밖에는 \`false\`입니다.

상태는 네 가지입니다. 값이 바뀌면 바로 확정하지 않고, 같은 값이 20 ms 이상 유지되면 확정합니다.

| 상태 | 뜻 |
| --- | --- |
| \`RELEASED\` | 뗌이 확정된 상태 |
| \`PRESSING\` | 눌렸지만 아직 20 ms가 지나지 않은 상태 |
| \`PRESSED\` | 눌림이 확정된 상태 |
| \`RELEASING\` | 떼었지만 아직 20 ms가 지나지 않은 상태 |

**규칙**

1. 다음 표에 따라 상태를 바꾸고 값을 반환합니다. "시각 기록"은 \`since_ms\`에 \`now\`를 저장한다는 뜻입니다.
2. 표에 없는 조건에서는 상태를 바꾸지 않고 \`false\`를 반환합니다.

| 지금 상태 | 조건 | 다음 상태 | 반환값 |
| --- | --- | --- | --- |
| \`RELEASED\` | 눌림 | \`PRESSING\`, 시각 기록 | \`false\` |
| \`PRESSING\` | 뗌 | \`RELEASED\` | \`false\` |
| \`PRESSING\` | 눌린 채 20 ms 이상 지남 | \`PRESSED\` | \`true\` |
| \`PRESSED\` | 뗌 | \`RELEASING\`, 시각 기록 | \`false\` |
| \`RELEASING\` | 눌림 | \`PRESSED\` | \`false\` |
| \`RELEASING\` | 뗀 채 20 ms 이상 지남 | \`RELEASED\` | \`false\` |

\`RELEASED\`의 처리는 이미 작성되어 있으므로 나머지 세 상태를 완성합니다. 버튼 값을 5 ms마다 읽을 때의 예는 다음과 같습니다.

| \`now\` | \`down\` | 호출한 뒤의 상태 | 반환값 |
| ---: | --- | --- | --- |
| 5 | \`true\` | \`PRESSING\`, 5를 기록 | \`false\` |
| 10 | \`false\` | \`RELEASED\` | \`false\` |
| 15 | \`true\` | \`PRESSING\`, 15를 기록 | \`false\` |
| 20, 25, 30 | \`true\` | \`PRESSING\` | \`false\` |
| 35 | \`true\` | \`PRESSED\` | \`true\` |

시작 코드에 나오는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`enum { RELEASED, PRESSING, … }\` | 이름마다 0부터 차례로 정수를 붙입니다. \`RELEASED\`는 0, \`PRESSED\`는 2입니다. |
| \`switch (b->state) { … }\` | \`b->state\`의 값과 같은 \`case\`로 이동해 그 아래 문장을 실행합니다. |
| \`break;\` | \`switch\` 문을 끝내고 닫는 중괄호 다음으로 이동합니다. \`break;\`가 없으면 다음 \`case\`의 문장도 이어서 실행합니다. |
| \`if (!down) { … } else if (조건) { … }\` | 버튼이 떼어져 있으면 앞의 중괄호를 실행합니다. 눌려 있고 조건이 참이면 뒤의 중괄호를 실행합니다. |
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define DEBOUNCE_MS 20

typedef enum { RELEASED, PRESSING, PRESSED, RELEASING } button_state_t;

typedef struct {
    button_state_t state;
    uint32_t since_ms;  // PRESSING이나 RELEASING으로 바뀐 시각(ms)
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
        // TODO: 떼면 RELEASED로 바꿉니다. 눌린 채 DEBOUNCE_MS가 지나면
        // PRESSED로 바꾸고 true를 반환합니다.
        break;
    case PRESSED:
        // TODO: 떼면 RELEASING으로 바꾸고 since_ms에 now를 저장합니다.
        break;
    case RELEASING:
        // TODO: 다시 눌리면 PRESSED로 바꿉니다. 뗀 채 DEBOUNCE_MS가
        // 지나면 RELEASED로 바꿉니다.
        break;
    }
    return false;
}

int main(void) {
    // 5 ms마다 읽은 버튼 값(1은 눌림, 0은 뗌). 누를 때와
    // 뗄 때 바운스가 있습니다.
    const char *samples = "0101111111010000001111110000";
    button_t button = {0};
    int presses = 0;
    for (int i = 0; samples[i] != '\0'; i++) {
        if (button_update(&button, samples[i] == '1', i * 5)) {
            // 35 ms와 110 ms에 출력
            printf("%d ms: 눌림 확정\n", i * 5);
            presses++;
        }
    }
    printf("눌린 횟수: %d (2)\n", presses);
    return 0;
}
`,
    tests: c`
TEST("눌린 상태가 20 ms 유지되면 그 순간 true를 반환한다") {
    button_t b = {0};
    CHECK(!button_update(&b, true, 100), "100 ms에 처음 눌려 아직 확정되지 않았으므로 false여야 합니다.");
    CHECK(!button_update(&b, true, 119), "눌린 지 19 ms가 지난 119 ms에는 false여야 합니다.");
    CHECK(button_update(&b, true, 120), "눌린 지 20 ms가 지난 120 ms에는 true여야 합니다.");
    CHECK_EQ(b.state, PRESSED, "눌림이 확정된 뒤의 state(PRESSED는 2)");
}

TEST("20 ms보다 짧게 눌리면 무시한다") {
    button_t b = {0};
    button_update(&b, true, 100);
    button_update(&b, false, 110);
    CHECK_EQ(b.state, RELEASED, "10 ms 만에 뗀 뒤의 state(RELEASED는 0)");
    CHECK(!button_update(&b, false, 130), "버튼이 떼어져 있으므로 false여야 합니다.");
}

TEST("바운스가 있으면 마지막으로 눌린 시각부터 20 ms를 계산한다") {
    button_t b = {0};
    button_update(&b, true, 100);
    button_update(&b, false, 105);
    button_update(&b, true, 110);
    CHECK(!button_update(&b, true, 125), "110 ms에 다시 눌렸으므로 125 ms에는 15 ms만 지나 false여야 합니다.");
    CHECK(button_update(&b, true, 130), "110 ms부터 20 ms가 지난 130 ms에는 true여야 합니다.");
}

TEST("계속 누르고 있어도 true는 한 번만 반환한다") {
    button_t b = {0};
    int count = 0;
    for (uint32_t now = 0; now <= 500; now += 5) count += button_update(&b, true, now);
    CHECK_EQ(count, 1, "500 ms 동안 누르고 있을 때 true를 반환한 횟수");
}

TEST("뗄 때의 바운스는 새로 누른 것으로 처리하지 않는다") {
    button_t b = {.state = PRESSED};
    button_update(&b, false, 100);
    CHECK_EQ(b.state, RELEASING, "뗀 직후의 state(RELEASING은 3)");
    CHECK(!button_update(&b, true, 105), "뗄 때 생긴 바운스이므로 false여야 합니다.");
    CHECK_EQ(b.state, PRESSED, "바운스로 값이 다시 눌림으로 바뀐 뒤의 state(PRESSED는 2)");
}

TEST("뗀 상태가 20 ms 유지되면 RELEASED가 되고, 다시 누르면 true를 반환한다") {
    button_t b = {.state = PRESSED};
    button_update(&b, false, 100);
    button_update(&b, false, 119);
    CHECK_EQ(b.state, RELEASING, "뗀 지 19 ms 뒤의 state(RELEASING은 3)");
    CHECK(!button_update(&b, false, 120), "뗌이 확정되는 순간에는 false를 반환해야 합니다.");
    CHECK_EQ(b.state, RELEASED, "뗀 지 20 ms 뒤의 state(RELEASED는 0)");
    button_update(&b, true, 130);
    CHECK(button_update(&b, true, 150), "130 ms에 다시 눌러 20 ms가 지났으므로 true여야 합니다.");
}

TEST("밀리초 카운터가 0으로 되돌아가도 지난 시간을 바르게 계산한다") {
    button_t b = {0};
    button_update(&b, true, 0xFFFFFFF6u);
    CHECK(!button_update(&b, true, 0x00000005u), "눌린 지 15 ms가 지났으므로 false여야 합니다.");
    CHECK(button_update(&b, true, 0x0000000Au), "눌린 지 20 ms가 지났으므로 true여야 합니다.");
}
`,
    hints: [
      "규칙 표의 한 줄을 `if` 하나로 작성합니다. 가장 짧은 `PRESSED`부터 시작합니다. 작성되어 있는 `RELEASED`와 구조가 같고, 조건은 `!down`, 다음 상태는 `RELEASING`으로 바뀝니다. 줄이 두 개인 `PRESSING`과 `RELEASING`은 버튼 값이 바뀌었는지 먼저 확인하고, 바뀌지 않았으면 20 ms가 지났는지 확인합니다.",
      "지난 시간은 `now - b->since_ms`로 구합니다. 두 값이 모두 `uint32_t`이므로 카운터가 0으로 되돌아간 뒤에도 결과가 맞습니다. `now >= b->since_ms + DEBOUNCE_MS`로 비교하면 덧셈 결과가 32비트를 넘을 때 잘못 판정합니다. `true`는 `PRESSING`에서 `PRESSED`로 바꿀 때만 반환합니다.",
      "`PRESSING`의 첫 조건은 `if (!down)`이고 `b->state = RELEASED;`를 실행합니다. 다음 조건은 `else if (now - b->since_ms >= DEBOUNCE_MS)`입니다. 여기서 `b->state = PRESSED;`와 `return true;`를 실행합니다. `RELEASING`은 `if (down)`이면 `PRESSED`로, 20 ms가 지났으면 `RELEASED`로 바꿉니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

#define DEBOUNCE_MS 20

typedef enum { RELEASED, PRESSING, PRESSED, RELEASING } button_state_t;

typedef struct {
    button_state_t state;
    uint32_t since_ms;  // PRESSING이나 RELEASING으로 바뀐 시각(ms)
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
    // 5 ms마다 읽은 버튼 값(1은 눌림, 0은 뗌). 누를 때와
    // 뗄 때 바운스가 있습니다.
    const char *samples = "0101111111010000001111110000";
    button_t button = {0};
    int presses = 0;
    for (int i = 0; samples[i] != '\0'; i++) {
        if (button_update(&button, samples[i] == '1', i * 5)) {
            // 35 ms와 110 ms에 출력
            printf("%d ms: 눌림 확정\n", i * 5);
            presses++;
        }
    }
    printf("눌린 횟수: %d (2)\n", presses);
    return 0;
}
`,
  },
]);
