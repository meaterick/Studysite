import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "NVIC 우선순위 정렬과 안전한 ISR 이벤트 처리",
    prompt: md`
인터럽트 컨트롤러(NVIC)의 우선순위 규칙과 짧은 ISR 패턴을 함수 두 개로 구현합니다.

1. \`schedule_irqs(pending)\`: \`(name, priority)\` 튜플의 리스트를 받아 ARM Cortex-M NVIC 규칙(**우선순위 숫자가 작을수록 먼저 실행**, 동률이면 리스트의 원래 순서 유지)에 따라 실행할 인터럽트 이름 리스트를 돌려줍니다.
2. \`can_preempt(running_prio, incoming_prio)\`: 현재 실행 중인 ISR 우선순위 \`running_prio\`와 새로 도착한 IRQ 우선순위 \`incoming_prio\`를 비교해 새 요청이 현재 ISR을 **선점할 수 있으면 \`True\`**, 아니면 \`False\`를 돌려줍니다. (우선순위 숫자가 **엄격히 더 작을 때만** 선점합니다.)
`,
    starter: py`
def schedule_irqs(pending):
    # TODO: priority 오름차순(동률은 기존 순서 유지)으로 이름 리스트를 반환합니다.
    return []

def can_preempt(running_prio, incoming_prio):
    # TODO: incoming_prio가 running_prio보다 높은 우선순위(더 작은 숫자)인지 반환합니다.
    return False

print(schedule_irqs([("UART", 3), ("MOTOR", 1), ("LOG", 5), ("ADC", 1)]))
print(can_preempt(2, 0), can_preempt(2, 2))
`,
    tests: py`
@test("schedule_irqs: 낮은 숫자 우선 + 동률 시 입력 순서 유지")
def _():
    pending = [("UART", 3), ("MOTOR", 1), ("LOG", 5), ("ADC", 1)]
    assert schedule_irqs(pending) == ["MOTOR", "ADC", "UART", "LOG"]

@test("schedule_irqs: 우선순위 0이 최우선")
def _():
    pending = [("LOW", 7), ("HIGH", 0), ("MID", 3)]
    assert schedule_irqs(pending) == ["HIGH", "MID", "LOW"]

@test("can_preempt: 엄격히 작은 숫자만 선점 허용")
def _():
    assert can_preempt(2, 0) is True
    assert can_preempt(2, 1) is True
    assert can_preempt(2, 2) is False
    assert can_preempt(0, 3) is False
`,
    hints: [
      "파이썬의 `sorted(pending, key=lambda item: item[1])`은 안정 정렬(stable sort)이므로 우선순위가 같을 때 원래 순서를 그대로 유지합니다.",
      "ARM NVIC에서는 숫자가 작을수록 우선순위가 높으므로 선점 조건은 `incoming_prio < running_prio`입니다.",
    ],
    solution: py`
def schedule_irqs(pending):
    return [name for name, _ in sorted(pending, key=lambda item: item[1])]

def can_preempt(running_prio, incoming_prio):
    return incoming_prio < running_prio

print(schedule_irqs([("UART", 3), ("MOTOR", 1), ("LOG", 5), ("ADC", 1)]))
print(can_preempt(2, 0), can_preempt(2, 2))
`,
  },
]);
