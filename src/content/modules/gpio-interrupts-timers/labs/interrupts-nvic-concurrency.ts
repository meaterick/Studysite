import { c, defineExercises, md, py } from "../../../kit";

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
  {
    key: "ex2",
    lang: "c",
    title: "ISR과 메인 루프가 함께 쓰는 변수 지키기",
    prompt: md`
버튼이 눌릴 때마다 ISR이 \`presses\`를 1 늘리고, 메인 루프는 \`take_presses()\`로 지금까지 눌린 횟수를 가져가며 0으로 되돌립니다. 읽는 문장과 0을 넣는 문장 **사이에** 인터럽트가 끼어들면 그 입력은 사라집니다.

1. \`EXTI0_IRQHandler()\`: \`EXTI_PR\`에서 0번 보류만 지우고 \`presses\`를 1 늘립니다. \`EXTI_PR\`은 1을 쓴 비트가 지워지는 W1C 레지스터입니다.
2. \`take_presses()\`: 인터럽트를 막은 상태에서 \`presses\`를 읽고 0으로 만든 뒤, 막기 전 상태로 되돌리고 읽은 값을 돌려줍니다.

| 함수 | 하는 일 |
| --- | --- |
| \`irq_save()\` | 인터럽트를 막고, 막기 전 상태를 돌려줍니다. |
| \`irq_restore(saved)\` | \`irq_save()\`가 돌려준 상태로 되돌립니다. 막힌 동안 들어온 인터럽트는 이때 실행됩니다. |

끝날 때 무조건 인터럽트를 켜지 않고 **이전 상태로 되돌리는** 까닭은, 이미 인터럽트를 막고 있던 코드가 이 함수를 부를 수도 있기 때문입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

// ── 가상 하드웨어: 고치지 않습니다 ──────────────────────────
uint32_t EXTI_PR;                              // 보류 레지스터(W1C)
bool irq_masked;                               // 인터럽트가 막혀 있는가
int edges_before_mask, edges_while_masked;     // 막기 직전, 막힌 동안 들어올 입력 수

void EXTI0_IRQHandler(void);

static void deliver(int *edges) {
    for (; *edges > 0; --*edges) {
        EXTI_PR = 1u;
        EXTI0_IRQHandler();
    }
}

uint32_t irq_save(void) {
    if (!irq_masked) deliver(&edges_before_mask);
    uint32_t saved = irq_masked;
    irq_masked = true;
    return saved;
}

void irq_restore(uint32_t saved) {
    irq_masked = saved;
    if (!irq_masked) deliver(&edges_while_masked);
}
// ────────────────────────────────────────────────────────────

static volatile uint32_t presses;              // ISR과 메인 루프가 함께 쓰는 변수

void EXTI0_IRQHandler(void) {
    // TODO: 0번 보류를 지우고 presses를 1 늘립니다.
}

uint32_t take_presses(void) {
    // TODO: 인터럽트를 막은 채로 presses를 읽고 0으로 만듭니다.
    return 0;
}

int main(void) {
    edges_before_mask = 3;                     // 버튼이 세 번 눌린 상황
    irq_restore(irq_save());
    printf("눌린 횟수: %u (3)\n", take_presses());
    printf("눌린 횟수: %u (0)\n", take_presses());
    return 0;
}
`,
    tests: c`
TEST("ISR: 불릴 때마다 presses가 1씩 늘어난다") {
    for (int i = 0; i < 3; i++) EXTI0_IRQHandler();
    CHECK_EQ(presses, 3, "ISR을 세 번 부른 뒤의 presses");
}

TEST("ISR: EXTI_PR에 0번 비트만 1인 값을 쓴다") {
    EXTI_PR = 0x09;
    EXTI0_IRQHandler();
    CHECK_HEX(EXTI_PR, 0x01, "EXTI_PR이 0x09(0번과 3번 보류)일 때 ISR이 EXTI_PR에 쓴 값");
}

TEST("take_presses: 횟수를 돌려주고 0으로 되돌린다") {
    presses = 4;
    CHECK_EQ(take_presses(), 4, "presses가 4일 때 take_presses()");
    CHECK_EQ(presses, 0, "take_presses() 뒤의 presses");
}

TEST("take_presses: 막기 직전에 들어온 입력을 잃지 않는다") {
    presses = 2;
    edges_before_mask = 1;
    uint32_t first = take_presses();
    CHECK(edges_before_mask == 0, "irq_save()를 부르지 않았습니다.");
    CHECK_EQ(first + take_presses(), 3, "눌린 횟수는 모두 3번인데 take_presses()를 두 번 불러 얻은 합");
}

TEST("take_presses: 막힌 동안 들어온 입력은 다음 호출에서 나온다") {
    presses = 2;
    edges_while_masked = 1;
    uint32_t first = take_presses();
    CHECK(edges_while_masked == 0, "irq_restore()를 부르지 않아 밀린 인터럽트가 실행되지 않았습니다.");
    CHECK_EQ(first, 2, "첫 번째 take_presses()");
    CHECK_EQ(take_presses(), 1, "두 번째 take_presses()");
}

TEST("take_presses: 이미 막혀 있었으면 막힌 채로 돌려놓는다") {
    uint32_t outer = irq_save();
    take_presses();
    CHECK(irq_masked, "take_presses()를 부르기 전에 인터럽트가 막혀 있었는데, 돌아온 뒤에는 켜져 있습니다.");
    irq_restore(outer);
    CHECK(!irq_masked, "바깥에서 irq_restore()를 부른 뒤에는 인터럽트가 켜져 있어야 합니다.");
}
`,
    hints: [
      "`presses`를 읽는 문장과 0을 넣는 문장이 모두 `irq_save()`와 `irq_restore()` 사이에 있어야 합니다. 둘 중 하나라도 밖에 있으면 그 틈에 들어온 입력이 사라집니다.",
      "`return` 뒤의 문장은 실행되지 않습니다. 읽은 값을 지역 변수에 담아 두고, 인터럽트 상태를 되돌린 다음에 돌려줍니다.",
      "`uint32_t saved = irq_save();`로 막고, `uint32_t count = presses;`와 `presses = 0;` 다음에 `irq_restore(saved);`를 부릅니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

// ── 가상 하드웨어: 고치지 않습니다 ──────────────────────────
uint32_t EXTI_PR;                              // 보류 레지스터(W1C)
bool irq_masked;                               // 인터럽트가 막혀 있는가
int edges_before_mask, edges_while_masked;     // 막기 직전, 막힌 동안 들어올 입력 수

void EXTI0_IRQHandler(void);

static void deliver(int *edges) {
    for (; *edges > 0; --*edges) {
        EXTI_PR = 1u;
        EXTI0_IRQHandler();
    }
}

uint32_t irq_save(void) {
    if (!irq_masked) deliver(&edges_before_mask);
    uint32_t saved = irq_masked;
    irq_masked = true;
    return saved;
}

void irq_restore(uint32_t saved) {
    irq_masked = saved;
    if (!irq_masked) deliver(&edges_while_masked);
}
// ────────────────────────────────────────────────────────────

static volatile uint32_t presses;              // ISR과 메인 루프가 함께 쓰는 변수

void EXTI0_IRQHandler(void) {
    EXTI_PR = 1u << 0;
    presses++;
}

uint32_t take_presses(void) {
    uint32_t saved = irq_save();
    uint32_t count = presses;
    presses = 0;
    irq_restore(saved);
    return count;
}

int main(void) {
    edges_before_mask = 3;                     // 버튼이 세 번 눌린 상황
    irq_restore(irq_save());
    printf("눌린 횟수: %u (3)\n", take_presses());
    printf("눌린 횟수: %u (0)\n", take_presses());
    return 0;
}
`,
  },
]);
