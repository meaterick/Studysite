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
    title: "ISR과 메인 루프가 함께 쓰는 변수 보호하기",
    prompt: md`
버튼이 눌린 횟수를 빠짐없이 세는 두 함수를 완성합니다. **함수(function)**는 이름을 붙인 문장의 묶음입니다. 이름 뒤에 괄호를 붙여 함수를 실행하는 것을 **호출(call)**이라 합니다. 함수가 끝나면서 호출한 곳에 결과를 전달하는 것을 **반환(return)**이라 합니다.

두 함수는 변수 \`presses\`를 함께 씁니다. \`presses\`에는 메인 루프가 아직 읽지 않은 횟수가 저장됩니다. 두 함수 모두 전달받는 값은 없습니다.

| 함수 | 실행되는 때 | 하는 일 | 반환하는 값 |
| --- | --- | --- | --- |
| \`EXTI0_IRQHandler()\` | 버튼이 눌려 인터럽트가 발생했을 때 | \`presses\`를 1 늘리는 ISR | 없음 |
| \`take_presses()\` | 메인 루프가 횟수를 확인할 때 | 횟수를 읽고 \`presses\`를 0으로 되돌림 | 읽은 횟수 |

\`presses\`를 읽는 문장과 0을 저장하는 문장 **사이에** 인터럽트가 발생하면 그 입력은 횟수에서 빠집니다. 아래 표에서는 버튼이 세 번 눌렸지만 2만 반환됩니다.

| 순서 | 동작 | \`presses\` | 읽은 값 |
| ---: | --- | ---: | ---: |
| 1 | 두 번 눌린 뒤 \`take_presses()\`가 읽음 | 2 | 2 |
| 2 | 버튼이 다시 눌려 ISR이 1 늘림 | 3 | 2 |
| 3 | \`take_presses()\`가 0을 저장 | 0 | 2 |

따라서 읽기와 0 저장을 임계 구역 안에서 실행해야 합니다. 임계 구역의 시작과 끝에는 시작 코드에 있는 다음 함수를 호출합니다.

| 함수 | 동작 |
| --- | --- |
| \`irq_save()\` | 인터럽트를 차단하고, 차단하기 전의 상태를 반환합니다. |
| \`irq_restore(saved)\` | \`saved\`에 저장된 상태로 되돌립니다. 인터럽트가 다시 허용되면, 차단된 동안 발생한 인터럽트의 ISR이 이때 실행됩니다. |

**규칙**

1. \`EXTI0_IRQHandler()\`: \`EXTI_PR\`에서 0번 보류 비트만 지우고 \`presses\`를 1 늘립니다. \`EXTI_PR\`은 1을 쓴 비트가 지워지는 W1C 레지스터입니다.
2. \`take_presses()\`: 인터럽트를 차단한 상태에서 \`presses\`를 읽고 0을 저장합니다. 차단하기 전의 상태로 되돌린 다음 읽은 값을 반환합니다.
3. \`take_presses()\`가 끝날 때 인터럽트를 무조건 허용하지 않습니다. 이 함수를 호출한 코드가 이미 인터럽트를 차단했을 수 있기 때문입니다.

예를 들어 \`presses\`가 4일 때 \`take_presses()\`를 호출하면 4를 반환하고 \`presses\`는 0이 됩니다.

두 함수를 작성할 때 쓰는 C 표기는 다음과 같습니다.

| 표기 | 뜻 |
| --- | --- |
| \`uint32_t count = presses;\` | 부호 없는 32비트 정수 변수 \`count\`를 만들고 \`presses\`의 값을 저장합니다. |
| \`presses = 0;\` | \`presses\`에 0을 저장합니다. |
| \`presses++;\` | \`presses\`의 값을 1 늘립니다. |
| \`1u << 0\` | 0번 비트만 1인 값입니다. \`u\`는 부호 없는 정수라는 표시입니다. |
| \`return count;\` | 함수를 끝내고 \`count\`의 값을 반환합니다. |

시작 코드의 "가상 하드웨어"는 버튼과 인터럽트의 동작을 재현하는 부분이므로 읽거나 고치지 않아도 됩니다. \`main\`은 완성한 함수를 실행해 결과를 출력하며, 괄호 안의 수는 올바른 결과입니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

// ── 가상 하드웨어: 고치지 않습니다 ──────────────────────────
uint32_t EXTI_PR;                              // 보류 레지스터(1을 쓴 비트가 지워지는 W1C)
bool irq_masked;                               // true이면 인터럽트가 차단된 상태
int edges_before_mask, edges_while_masked;     // 차단하기 직전과 차단된 동안 발생할 버튼 입력 수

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

static volatile uint32_t presses;              // 메인 루프가 아직 읽지 않은 눌림 횟수

void EXTI0_IRQHandler(void) {
    // TODO: EXTI_PR에서 0번 보류 비트만 지우고, presses를 1 늘립니다.
}

uint32_t take_presses(void) {
    // TODO: 인터럽트를 차단하고 presses를 읽은 뒤 0을 저장합니다.
    //       차단하기 전의 상태로 되돌리고 읽은 값을 반환합니다.
    return 0;
}

int main(void) {
    edges_before_mask = 3;                     // 버튼이 세 번 눌린 상황을 만듭니다.
    irq_restore(irq_save());
    printf("눌린 횟수: %u (3)\n", take_presses());
    printf("눌린 횟수: %u (0)\n", take_presses());
    return 0;
}
`,
    tests: c`
TEST("ISR: 호출될 때마다 presses가 1씩 늘어난다") {
    for (int i = 0; i < 3; i++) EXTI0_IRQHandler();
    CHECK_EQ(presses, 3, "ISR을 세 번 호출한 뒤의 presses");
}

TEST("ISR: EXTI_PR에 0번 비트만 1인 값을 쓴다") {
    EXTI_PR = 0x09;
    EXTI0_IRQHandler();
    CHECK_HEX(EXTI_PR, 0x01, "EXTI_PR이 0x09(0번과 3번 비트가 보류 상태)일 때 ISR이 EXTI_PR에 쓴 값");
}

TEST("take_presses: 횟수를 반환하고 presses를 0으로 되돌린다") {
    presses = 4;
    CHECK_EQ(take_presses(), 4, "presses가 4일 때 take_presses()의 반환값");
    CHECK_EQ(presses, 0, "take_presses()를 호출한 뒤의 presses");
}

TEST("take_presses: 인터럽트를 차단하기 직전의 입력도 횟수에 포함한다") {
    presses = 2;
    edges_before_mask = 1;
    uint32_t first = take_presses();
    CHECK(edges_before_mask == 0, "irq_save()를 호출하지 않았습니다. presses를 읽기 전에 인터럽트를 차단해야 합니다.");
    CHECK_EQ(first + take_presses(), 3, "버튼이 모두 3번 눌렸을 때 take_presses()를 두 번 호출해 얻은 반환값의 합");
}

TEST("take_presses: 인터럽트가 차단된 동안의 입력은 다음 호출에서 반환한다") {
    presses = 2;
    edges_while_masked = 1;
    uint32_t first = take_presses();
    CHECK(edges_while_masked == 0, "irq_restore()를 호출하지 않아, 차단된 동안 발생한 인터럽트의 ISR이 실행되지 않았습니다.");
    CHECK_EQ(first, 2, "첫 번째 take_presses()의 반환값");
    CHECK_EQ(take_presses(), 1, "두 번째 take_presses()의 반환값");
}

TEST("take_presses: 호출하기 전에 차단되어 있었으면 차단된 상태로 끝낸다") {
    uint32_t outer = irq_save();
    take_presses();
    CHECK(irq_masked, "take_presses()를 호출하기 전에 인터럽트가 차단되어 있었으므로, 끝난 뒤에도 차단된 상태여야 합니다.");
    irq_restore(outer);
    CHECK(!irq_masked, "take_presses()를 호출한 코드가 irq_restore()까지 호출한 뒤에는 인터럽트가 허용된 상태여야 합니다.");
}
`,
    hints: [
      "`EXTI0_IRQHandler`부터 완성합니다. 필요한 문장은 두 개입니다. `EXTI_PR`에 0번 비트만 1인 값을 대입하고, `presses`를 1 늘립니다. `take_presses`는 인터럽트 차단, 읽기, 0 저장, 이전 상태로 되돌리기, 반환 순서로 작성합니다.",
      "`presses`를 읽는 문장과 0을 저장하는 문장이 모두 `irq_save()`와 `irq_restore()` 사이에 있어야 합니다. 하나라도 밖에 있으면 두 문장 사이에 발생한 입력이 사라집니다. `return` 뒤의 문장은 실행되지 않으므로, 읽은 값을 변수에 저장하고 이전 상태로 되돌린 다음 반환합니다. ISR에서 `EXTI_PR |= 1u;`를 쓰면 이미 1인 다른 비트에도 1을 써서 그 보류까지 지웁니다.",
      "ISR의 두 문장은 `EXTI_PR = 1u << 0;`과 `presses++;`입니다. `take_presses`는 `uint32_t saved = irq_save();`로 시작합니다. 이어서 `uint32_t count = presses;`와 `presses = 0;`을 작성합니다. 마지막 두 문장은 `irq_restore(saved);`와 `return count;`입니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

// ── 가상 하드웨어: 고치지 않습니다 ──────────────────────────
uint32_t EXTI_PR;                              // 보류 레지스터(1을 쓴 비트가 지워지는 W1C)
bool irq_masked;                               // true이면 인터럽트가 차단된 상태
int edges_before_mask, edges_while_masked;     // 차단하기 직전과 차단된 동안 발생할 버튼 입력 수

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

static volatile uint32_t presses;              // 메인 루프가 아직 읽지 않은 눌림 횟수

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
    edges_before_mask = 3;                     // 버튼이 세 번 눌린 상황을 만듭니다.
    irq_restore(irq_save());
    printf("눌린 횟수: %u (3)\n", take_presses());
    printf("눌린 횟수: %u (0)\n", take_presses());
    return 0;
}
`,
  },
]);
