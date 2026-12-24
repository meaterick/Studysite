import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "LED 저항 계산과 Active-Low 스위치 디바운서",
    prompt: md`
GPIO 회로의 두 가지 핵심 계산을 함수로 완성합니다.

1. \`led_resistor_ohm(v_dd, v_f, i_ma)\`: 공급 전압 \`v_dd\`(V), LED 순방향 전압 \`v_f\`(V), 목표 전류 \`i_ma\`(mA)가 주어졌을 때 필요한 직렬 저항(Ω)을 실수로 돌려줍니다.
2. \`count_button_presses(samples, threshold=3)\`: 풀업(Active-Low) 버튼의 원시 샘플 리스트(\`1\`=열림, \`0\`=눌림)를 순서대로 읽습니다. 초기 안정 상태는 \`1\`(열림)이며, 현재 안정 상태와 다른 값이 \`threshold\`회 **연속**으로 들어오면 안정 상태를 전환합니다. 상태가 \`1 -> 0\`(눌림)으로 바뀐 총 횟수를 돌려줍니다.
`,
    starter: py`
def led_resistor_ohm(v_dd, v_f, i_ma):
    # TODO: (v_dd - v_f) / (i_ma / 1000.0)을 계산합니다.
    return 0.0

def count_button_presses(samples, threshold=3):
    # TODO: 초기 stable=1에서 시작해 threshold회 연속 변화 시 상태를 갱신하고,
    # stable이 0(눌림)으로 전환된 횟수를 셉니다.
    return 0

print(led_resistor_ohm(3.3, 2.0, 10.0))
print(count_button_presses([1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0], threshold=3))
`,
    tests: py`
@test("led_resistor_ohm 계산")
def _():
    assert approx(led_resistor_ohm(3.3, 2.0, 10.0), 130.0, 1e-6)
    assert approx(led_resistor_ohm(5.0, 2.0, 20.0), 150.0, 1e-6)

@test("count_button_presses: 바운싱 무시하고 실제 눌림 2회 카운트")
def _():
    seq = [1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0]
    assert count_button_presses(seq, threshold=3) == 2, f"결과: {count_button_presses(seq, 3)}"

@test("count_button_presses: 짧은 노이즈만 있으면 0회")
def _():
    noisy = [1, 0, 0, 1, 0, 1, 0, 0, 1]
    assert count_button_presses(noisy, threshold=3) == 0, f"결과: {count_button_presses(noisy, 3)}"

@test("count_button_presses: 처음부터 눌려 있어도 1회로 센다")
def _():
    assert count_button_presses([0, 0, 0], threshold=3) == 1, f"결과: {count_button_presses([0, 0, 0], 3)}"

@test("count_button_presses: threshold번 연속으로 바뀌지 않은 떼기는 떼기가 아니다")
def _():
    seq = [1, 0, 0, 0, 1, 1, 0, 0, 0]
    assert count_button_presses(seq, threshold=3) == 1, f"결과: {count_button_presses(seq, 3)}"
    assert count_button_presses(seq, threshold=2) == 2, f"threshold=2일 때: {count_button_presses(seq, 2)}"

@test("count_button_presses: 계속 누르고 있으면 1회만 카운트")
def _():
    held = [1, 0, 0, 0, 0, 0, 0]
    assert count_button_presses(held, threshold=3) == 1, f"결과: {count_button_presses(held, 3)}"
`,
    hints: [
      "`i_ma`는 밀리암페어 단위이므로 암페어로 바꾸려면 `1000.0`으로 나눕니다.",
      "안정 상태 `stable = 1`과 연속 불일치 횟수 `streak = 0`을 두고, `s != stable`이면 `streak += 1`, 같으면 `streak = 0`으로 초기화합니다.",
      "`streak >= threshold`가 되었을 때 `stable = s`, `streak = 0`으로 바꾸고, 새로 바뀐 `stable == 0`이면 `presses += 1`을 더합니다.",
    ],
    solution: py`
def led_resistor_ohm(v_dd, v_f, i_ma):
    return (v_dd - v_f) / (i_ma / 1000.0)

def count_button_presses(samples, threshold=3):
    stable = 1
    streak = 0
    presses = 0
    for s in samples:
        if s != stable:
            streak += 1
            if streak >= threshold:
                stable = s
                streak = 0
                if stable == 0:
                    presses += 1
        else:
            streak = 0
    return presses

print(led_resistor_ohm(3.3, 2.0, 10.0))
print(count_button_presses([1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0], threshold=3))
`,
  },
]);
