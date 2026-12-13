import { defineExercises, md, py } from "../../../kit";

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
]);
