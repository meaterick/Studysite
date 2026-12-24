import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/embedded-c-pointers-structs";

export default defineLesson({
  id: "embedded-c-pointers-structs",
  title: "임베디드 C 기초: 포인터, 구조체와 레지스터 매크로",
  tier: "core",
  requires: ["c-language-basics"],
  goal: "C의 고정 폭 타입, 주소·포인터 연산자(&, *), 구조체 오프셋(->)과 MMIO 캐스팅 매크로를 한 토큰씩 해석하고 W1C 레지스터 쓰기 규칙을 구분한다.",
  why: "파이썬만 다뤄 본 학습자가 임베디드 펌웨어 코드를 처음 열면 포인터 캐스팅과 화살표 연산자(->)가 가장 큰 장벽이 된다. 이 문법을 먼저 해체해 두면 이후 MMIO·GPIO·인터럽트·RTOS 코드를 막힘없이 읽을 수 있다.",
  body: md`
### 파이썬에서 임베디드 C로 넘어갈 때 달라지는 세 가지

파이썬은 변수의 크기와 메모리 주소를 숨겨 주지만, 임베디드 C는 하드웨어 주소와 바이트 수를 직접 다룬다.

| 개념 | Python | 임베디드 C |
| --- | --- | --- |
| 정수 크기 | 자동으로 무한 확장(\`int\`) | 선언 시 바이트 폭 고정(\`uint8_t\`, \`uint32_t\`) |
| 변수 대입 | 객체 이름표 연결 | 고정된 메모리 주소의 바이트를 직접 덮어씀 |
| 비트 상수 | \`1 << 31\` (안전) | \`1U << 31\` (\`U\` 접미사로 부호 없는 정수 명시) |

### 주소(\`&\`)와 포인터(\`*\`)를 바이트 표로 이해하기

MCU 메모리는 1바이트마다 번호가 붙은 거대한 배열과 같다. C에서 변수 \`x\`의 **메모리 주소**를 꺼내는 연산자가 \`&\`이고, 주소가 가리키는 칸의 **실제 값을 읽고 쓰는(역참조)** 연산자가 \`*\`다.

\`\`\`c-run
#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint32_t x = 10U;          // 예: 주소 0x20000000에 4바이트 정수 10 저장
    uint32_t *p = &x;          // p에는 값 10이 아니라 주소 0x20000000이 저장됨
    uint32_t v = *p;           // p가 가리키는 주소에서 10을 읽음
    *p = 25U;                  // 그 주소의 값을 25로 변경 -> x가 25가 됨

    printf("v=%u x=%u\n", v, x);
    printf("p == &x: %d\n", p == &x);
    return 0;
}
\`\`\`

\`\`\`output
v=10 x=25
p == &x: 1
\`\`\`

포인터 타입 \`uint32_t *\`는 "이 주소부터 **부호 없는 32비트(4바이트)** 단위로 읽고 쓰겠다"는 크기 약속이다.

### 펌웨어 핵심 구문 한 토큰씩 해체하기

데이터시트의 고정 주소 \`0x40020014\`(GPIOA 출력 레지스터)에 접근하는 C 매크로는 처음 보면 낯설지만, 안쪽에서 바깥쪽으로 4단계로 읽으면 단순하다.

\`\`\`c
#define GPIOA_ODR  (*(volatile uint32_t *)0x40020014U)
\`\`\`

| 단계 | 조각 | 뜻 |
| --- | --- | --- |
| 1 | \`0x40020014U\` | 데이터시트에 적힌 레지스터의 32비트 부호 없는 주소 숫자 |
| 2 | \`(uint32_t *)\` | 그 숫자를 "32비트 정수가 놓인 메모리 주소(포인터)"로 형변환 |
| 3 | \`volatile\` | 컴파일러가 읽기·쓰기를 생략하거나 캐싱하지 못하게 금지([[lesson:mmio-registers-volatile]]) |
| 4 | \`*( ... )\` | 그 주소가 가리키는 32비트 레지스터의 **내용물** 자체에 접근 |

\`#define\`은 컴파일 전에 텍스트를 그대로 치환하는 전처리기 지시문이다. 따라서 \`GPIOA_ODR |= (1U << 5);\`라고 쓰면 주소 \`0x40020014\`에서 32비트를 읽어 5번 비트를 1로 바꾼 뒤 다시 그 주소에 기록한다.

### 구조체(\`struct\`)와 화살표 연산자(\`->\`)

주변장치 하나에는 레지스터가 7~20개씩 연속된 주소(4바이트 간격)로 붙어 있다. 주소를 일일이 매크로로 적는 대신 C에서는 **구조체(\`struct\`)**로 묶어 두고 포인터에 **\`->\` 연산자**를 쓴다.

\`\`\`c
typedef struct {
    volatile uint32_t MODER;    // 기준 주소 + 0x00
    volatile uint32_t OTYPER;   // 기준 주소 + 0x04
    volatile uint32_t OSPEEDR;  // 기준 주소 + 0x08
    volatile uint32_t PUPDR;    // 기준 주소 + 0x0C
    volatile uint32_t IDR;      // 기준 주소 + 0x10
    volatile uint32_t ODR;      // 기준 주소 + 0x14
    volatile uint32_t BSRR;     // 기준 주소 + 0x18
} GPIO_TypeDef;

#define GPIOA  ((GPIO_TypeDef *)0x40020000U)

GPIOA->ODR |= (1U << 5);        // (*(GPIOA)).ODR, 즉 주소 0x40020014에 접근
\`\`\`

\`p->field\`는 \`(*p).field\`의 축약 표기다. 컴파일러가 \`GPIOA\`의 기준 주소 \`0x40020000\`에 \`ODR\`의 오프셋 \`0x14\`를 자동 덧셈하므로 \`GPIOA->ODR\`과 \`GPIOA_ODR\`은 완전히 같은 주소에 접근한다.

아래 셀은 평범한 메모리 28바이트를 같은 구조체로 바라본다. \`port->ODR\`에 쓴 값이 \`0x14\`바이트 떨어진 \`ram[5]\`에 나타난다.

\`\`\`c-run
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>

typedef struct {
    volatile uint32_t MODER, OTYPER, OSPEEDR, PUPDR, IDR, ODR, BSRR;
} GPIO_TypeDef;

int main(void) {
    uint32_t ram[7] = {0};
    GPIO_TypeDef *port = (GPIO_TypeDef *)ram;   // 같은 메모리를 구조체로 본다
    port->ODR |= (1U << 5);

    printf("ODR 오프셋: 0x%02X\n", (unsigned)offsetof(GPIO_TypeDef, ODR));
    printf("ram[5] = 0x%08X\n", ram[5]);
    return 0;
}
\`\`\`

\`\`\`output
ODR 오프셋: 0x14
ram[5] = 0x00000020
\`\`\`

### 읽기-수정-쓰기(\`|=\`) vs 쓰기-1-해제(W1C) 미리보기

일반 설정 레지스터는 다른 비트를 보존하려 \`reg |= (1U << k)\`를 쓴다. 반면 인터럽트 보류 플래그 레지스터 중에는 **1을 쓰면 그 비트가 0으로 지워지는 W1C(Write-1-to-Clear)** 방식이 많다. W1C 레지스터에 실수로 \`EXTI->PR |= (1U << 0)\`처럼 \`|=\`를 쓰면, 이미 1이던 다른 인터럽트 비트까지 다시 1로 써져서 다른 인터럽트가 사라진다. W1C는 반드시 \`EXTI->PR = (1U << 0);\`처럼 **단순 대입(\`=\`)**을 쓴다.

\`\`\`python
# 바이트 주소 지정 메모리에서 GPIOA->ODR(오프셋 0x14) 접근과 W1C 동작 시뮬레이션
BASE = 0x40020000
fields = ["MODER", "OTYPER", "OSPEEDR", "PUPDR", "IDR", "ODR", "BSRR"]
odr_addr = BASE + fields.index("ODR") * 4
print(f"GPIOA->ODR 주소: 0x{odr_addr:08X}")

# 리틀 엔디언 RAM(32바이트)의 오프셋 0x14에 값 0x00000020(5번 비트=1) 기록
ram = bytearray(0x20)
val = 1 << 5
for i in range(4):
    ram[0x14 + i] = (val >> (8 * i)) & 0xFF
print("RAM[0x14..0x17]:", [f"0x{b:02X}" for b in ram[0x14:0x18]])

# W1C 레지스터: 비트 0과 비트 3이 보류 중(0b1001)일 때 비트 0만 해제
pending = 0b1001
print(f"올바른 대입(= 1<<0) 후 남음: 0b{pending & ~(1 << 0):04b}")
print(f"잘못된 |= (1<<0) 후 남음:   0b{pending & ~(pending | (1 << 0)):04b}")
\`\`\`

\`\`\`output
GPIOA->ODR 주소: 0x40020014
RAM[0x14..0x17]: ['0x20', '0x00', '0x00', '0x00']
올바른 대입(= 1<<0) 후 남음: 0b1000
잘못된 |= (1<<0) 후 남음:   0b0000
\`\`\`

이제 다음 레슨([[lesson:mmio-registers-volatile]])에서 \`volatile\`이 컴파일러 최적화를 어떻게 제어하는지, 그리고 인터럽트 동시성 문제(RMW 경쟁 상태)를 깊게 확인한다.

:::warn 흔한 실수
- **\`#define\` 매크로에 바깥 괄호를 빠뜨린다.** \`#define BIT5 1U << 5\`처럼 괄호 없이 쓰면 연산자 우선순위 때문에 의도와 다르게 계산될 수 있으므로 \`(1U << 5)\`처럼 괄호로 감싸거나 \`static inline\` 함수를 쓴다.
- **포인터 연산에서 \`p + 1\`을 주소 \`+1\`바이트로 착각한다.** \`uint32_t *p\`에서 \`p + 1\`은 타입 크기인 **4바이트** 뒤의 주소를 가리킨다.
- **W1C 인터럽트 플래그 레지스터에 \`|=\`를 쓴다.** 동시에 떠 있던 다른 채널의 보류 플래그까지 1이 다시 쓰여 모두 지워져 버린다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      question: "다음 코드가 출력하는 16진수 주소와 1바이트 값을 예측해 적으십시오.",
      code: py`
base = 0x40020400
fields = ["MODER", "OTYPER", "OSPEEDR", "PUPDR", "IDR", "ODR"]
addr = base + fields.index("IDR") * 4
reg = 0x12345678
lowest_byte = reg & 0xFF
print(f"0x{addr:08X} 0x{lowest_byte:02X}")
`,
      expected: "0x40020410 0x78",
      explanation: "`IDR`은 4번 인덱스이므로 오프셋은 $4 \\times 4 = 16 = \\text{0x10}$이 되어 주소는 `0x40020410`이다. 리틀 엔디언에서 가장 낮은 주소에 놓이는 최하위 바이트는 `0x78`이다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "C 매크로 `(*(volatile uint32_t *)0x40020014U)`에서 맨 앞의 역참조 연산자 `*`의 역할은?",
      choices: [
        "주소 숫자에 4를 곱해 바이트 오프셋을 계산한다.",
        "형변환된 포인터가 가리키는 주소의 32비트 레지스터 값 자체에 접근한다.",
        "포인터 변수를 Flash 영역의 읽기 전용 상수로 고정한다.",
        "인터럽트가 끝날 때까지 CPU 클록을 자동으로 멈춘다.",
      ],
      answer: 1,
      explanation: "`(volatile uint32_t *)0x40020014U`는 주소(포인터)를 만들고, 맨 앞의 `*`가 그 주소가 가리키는 32비트 메모리 내용물을 읽거나 쓸 수 있게 역참조한다. 곱셈이나 Flash 고정, 클록 정지 기능이 아니다.",
    },
    {
      key: "c2",
      question: "구조체 포인터 `GPIOA`가 기준 주소 `0x40020000`을 가리키고, 구조체 멤버들이 모두 `volatile uint32_t`(4바이트)로 `MODER`, `OTYPER`, `OSPEEDR`, `PUPDR`, `IDR`, `ODR` 순서로 배치되어 있다. `GPIOA->ODR`이 접근하는 주소는?",
      choices: [
        "`0x40020005`",
        "`0x40020010`",
        "`0x40020014`",
        "`0x40020020`",
      ],
      answer: 2,
      explanation: "`ODR`은 0부터 세어 5번째 멤버이므로 오프셋은 $5 \\times 4 = 20 = \\text{0x14}$바이트다. 따라서 `0x40020000 + 0x14 = 0x40020014`다. `0x40020005`는 멤버 크기 4바이트를 곱하지 않은 실수다.",
    },
    {
      key: "c3",
      question: "W1C(Write-1-to-Clear) 인터럽트 보류 레지스터 `EXTI->PR`의 값이 현재 `0b1010`(1번·3번 인터럽트 동시 보류)이다. 1번 인터럽트만 해제하려 할 때 올바른 C 문장은?",
      choices: [
        "`EXTI->PR = (1U << 1);`",
        "`EXTI->PR |= (1U << 1);`",
        "`EXTI->PR &= ~(1U << 1);`",
        "`EXTI->PR = 0U;`",
      ],
      answer: 0,
      explanation: "W1C 레지스터는 1이 쓰인 비트만 0으로 해제하고 0이 쓰인 비트는 유지한다. 따라서 `= (1U << 1)`을 쓰면 1번만 해제되고 3번은 보존된다. `|=`를 쓰면 기존 3번 비트까지 1이 다시 쓰여 함께 지워지고, `&= ~(1U << 1)`은 3번만 1로 써서 오히려 3번을 지워 버린다.",
    },
    {
      key: "c4",
      question: "32비트 포인터 `uint32_t *p = (uint32_t *)0x20000000U;`에 대해 포인터 덧셈 `p + 1`이 가리키는 주소는?",
      choices: [
        "`0x20000001`",
        "`0x20000002`",
        "`0x20000004`",
        "`0x20000008`",
      ],
      answer: 2,
      explanation: "C의 포인터 산술은 가리키는 타입의 크기(`sizeof(uint32_t) == 4`바이트) 단위로 이동하므로 `p + 1`은 `0x20000004`다. 1바이트 이동은 `uint8_t *`일 때다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "C 코드 `GPIOA->ODR |= (1U << 5);`가 메모리 주소 수준에서 수행하는 동작을 `GPIOA` 기준 주소·멤버 오프셋·비트 마스크 관점에서 설명하고, 왜 W1C 레지스터에는 `|=` 대신 `=`를 써야 하는지 쓰라.",
      answer: md`
\`GPIOA->ODR\`은 기준 주소 \`GPIOA\`에 구조체 멤버 \`ODR\`의 바이트 오프셋(\`0x14\`)을 더한 32비트 MMIO 주소를 역참조한다. \`|= (1U << 5)\`는 그 주소의 현재 32비트 값을 읽어 5번 비트만 1로 OR한 뒤 다시 같은 주소에 써서 다른 핀의 상태를 보존한다. 반면 W1C(Write-1-to-Clear) 레지스터는 1이 쓰인 비트만 0으로 지우므로 \`|=\`를 쓰면 기존에 1이던 다른 보류 플래그까지 함께 1이 다시 쓰여 의도치 않게 지워진다. 따라서 W1C 레지스터에는 해제할 비트만 1로 둔 단순 대입(\`=\`)을 써야 한다.
`,
      keyPoints: [
        "구조체 포인터와 -> 연산자가 기준 주소 + 멤버 오프셋으로 MMIO 주소에 접근함을 설명했다.",
        "일반 레지스터의 |=는 다른 비트를 보존하지만, W1C 레지스터에 |=를 쓰면 다른 보류 플래그까지 함께 지워지므로 =를 써야 함을 설명했다.",
      ],
    },
  ],
  references: [
    {
      title: "Arm Developer · CMSIS-Core Peripheral Access",
      url: "https://arm-software.github.io/CMSIS_6/latest/Core/group__peripheral__gr.html",
      note: "구조체 포인터(GPIOA->ODR) 기반 주변장치 레지스터 매핑 표준 규약 (영문)",
    },
    {
      title: "cppreference · C Pointer & Structure Member Access",
      url: "https://en.cppreference.com/w/c/language/operator_member_access",
      note: "C 역참조(*), 주소(&), 구조체 포인터(->) 연산자 명세 (영문)",
    },
  ],
});
