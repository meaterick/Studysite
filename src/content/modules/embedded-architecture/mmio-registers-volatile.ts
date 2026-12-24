import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/mmio-registers-volatile";

export default defineLesson({
  id: "mmio-registers-volatile",
  title: "하드웨어 레지스터(MMIO)와 volatile",
  tier: "core",
  requires: ["embedded-c-pointers-structs"],
  goal: "MMIO 레지스터에 접근할 때 volatile이 컴파일러 최적화를 제어하는 원리를 설명하고, Read-Modify-Write 경쟁 상태를 진단한다.",
  why: "펌웨어에서 LED를 켜거나 센서 상태를 읽는 일은 모두 특정 주소의 하드웨어 레지스터를 읽고 쓰는 연산으로 이루어진다.",
  body: md`
### 하드웨어를 주소로 다루는 MMIO

**MMIO(Memory-Mapped I/O)**는 GPIO, 타이머, UART 같은 주변장치의 제어·상태 레지스터에 일반 메모리 주소를 할당하는 방식이다. CPU가 \`0x40020014\` 주소에 값을 쓰면 SRAM 셀이 아니라 GPIO 포트의 출력 플립플롭이 바뀌어 실제 핀 전압이 변한다.

C에서는 [[lesson:embedded-c-pointers-structs]]에서 해체한 포인터 캐스팅 매크로로 데이터시트의 고정 주소에 접근한다.

\`\`\`c
#include <stdint.h>

#define GPIOA_ODR  (*(volatile uint32_t *)0x40020014U)
#define GPIOA_BSRR (*(volatile uint32_t *)0x40020018U)
#define UART1_SR   (*(volatile const uint32_t *)0x40011000U)

// 5번 핀 출력 설정 (읽기-수정-쓰기)
GPIOA_ODR |= (1U << 5);

// 5번 핀 원자적 설정 (단일 쓰기, 하위 16비트=SET, 상위 16비트=RESET)
GPIOA_BSRR = (1U << 5);
\`\`\`

### \`volatile\`이 막는 컴파일러 최적화

C 컴파일러는 현재 실행 흐름 안에서 자신이 바꾸지 않은 메모리 값은 변하지 않는다고 가정한다. 그래서 상태 레지스터를 폴링하는 루프에 \`volatile\`이 없으면 치명적인 최적화가 일어난다.

\`\`\`c
// 잘못된 예: volatile 누락
uint32_t *status = (uint32_t *)0x40011000U;
while ((*status & 1U) == 0U) {
    // 컴파일러가 *status를 한 번만 읽고 무한 루프로 바꿀 수 있음
}
\`\`\`

\`volatile\` 한정자는 이 주소의 값이 **현재 코드 밖의 요인(하드웨어, ISR, DMA)**으로 언제든 바뀔 수 있음을 컴파일러에 알린다. 따라서 컴파일러는 다음 최적화를 금지한다.

- 메모리 읽기를 CPU 레지스터에 캐싱해 재사용하는 행위
- 중복된 것처럼 보이는 연속 쓰기(예: 통신 송신 레지스터에 바이트 연속 기록)를 제거하는 행위
- \`volatile\` 접근끼리의 순서를 임의로 뒤바꾸는 행위

:::warn 흔한 오해: volatile을 붙이면 인터럽트와 멀티스레드에서 안전하다
\`volatile\`은 컴파일러 최적화만 막을 뿐 연산의 **원자성(atomicity)**을 보장하지 않는다. \`GPIOA_ODR |= (1U << 5)\`는 여전히 읽기(Load) → 수정(OR) → 쓰기(Store) 3단계로 실행되므로 중간에 인터럽트가 끼어들면 변경이 유실된다.
:::

### Read-Modify-Write(RMW) 경쟁 상태와 BSRR

메인 루프가 5번 비트를 켜려고 \`ODR\`을 읽은 직후, 인터럽트(ISR)가 같은 포트의 2번 비트를 켜고 돌아오면 어떤 일이 벌어지는지 시뮬레이션으로 확인한다.

\`\`\`python
# 초기 ODR = 0b0000_0000
odr = 0x00

# 1) 메인 루프가 ODR을 읽어둠 (Load)
main_copy = odr

# 2) 이 순간 인터럽트가 발생해 2번 비트를 설정하고 복귀
odr |= (1 << 2)
print(f"ISR 종료 직후 ODR: 0x{odr:02X} ({odr:08b})")

# 3) 메인 루프가 예전 복사본에 5번 비트를 OR해 덮어씀 (Store)
odr = main_copy | (1 << 5)
print(f"메인 복귀 후 ODR:  0x{odr:02X} ({odr:08b}) -> 2번 비트 유실")
\`\`\`

\`\`\`output
ISR 종료 직후 ODR: 0x04 (00000100)
메인 복귀 후 ODR:  0x20 (00100000) -> 2번 비트 유실
\`\`\`

이 RMW 경쟁 상태를 막는 방법은 두 가지다. 첫째, STM32의 \`BSRR\`(Bit Set/Reset Register)처럼 하드웨어가 제공하는 **단일 쓰기(atomic write) 레지스터**를 사용한다. \`BSRR = (1U << 5)\`는 읽기 단계 없이 한 번의 쓰기로 5번 비트만 1로 바꾸고 0으로 쓴 비트는 무시한다. 둘째, 전용 레지스터가 없다면 RMW 구간 동안 짧게 인터럽트를 마스킹하는 **임계 구역(critical section)**으로 보호한다.

아래 인터랙티브 실험에서 비트 마스크 연산이 다른 비트를 보존하며 레지스터를 바꾸는 과정을 직접 검증한다. 이어지는 다음 모듈의 [[lesson:interrupts-nvic-concurrency]]에서는 주기 폴링 대신 이벤트에 즉시 반응하는 인터럽트 메커니즘을 학습한다.
`,
  experiment: {
    title: "8비트 MMIO 레지스터 비트 마스크 조작",
    diagram: "emb-register-bits",
    instructions: md`
1. 초기 레지스터 값을 \`0x25\`(\`0b00100101\`)로 두고 연산을 \`SET (|=)\`, 대상 비트를 \`bit 3\`으로 맞추십시오. 결과 16진수와 바뀐 비트를 기록하십시오.
2. 같은 초기값 \`0x25\`에서 연산을 \`CLEAR (&= ~)\`, 대상 비트를 \`bit 2\`로 바꾸십시오. 나머지 비트가 유지되는지 확인하십시오.
3. 초기값을 \`0xA0\`으로 바꾸고 \`TOGGLE (^=)\`로 \`bit 5\`와 \`bit 0\`을 각각 선택해 반전 결과를 예상값과 비교하십시오.
`,
    expected: md`
- \`0x25\`에서 \`bit 3\`을 SET하면 마스크 \`0x08\`이 OR되어 \`0x2D\`(\`0b00101101\`)가 된다.
- \`0x25\`에서 \`bit 2\`를 CLEAR하면 마스크 \`0x04\`의 반전이 AND되어 \`0x21\`(\`0b00100001\`)이 되며 다른 7개 비트는 그대로 유지된다.
- \`0xA0\`(\`0b10100000\`)에서 \`bit 5\`를 TOGGLE하면 \`0x80\`, \`bit 0\`을 TOGGLE하면 \`0xA1\`이 된다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      question: "BSRR 방식(단일 쓰기: 1을 쓴 비트만 하드웨어가 직접 SET)으로 메인과 ISR이 각각 비트 5와 비트 2를 켤 때의 최종 16진수 결과를 예측해 적으십시오.",
      code: py`
odr = 0x00
def write_bsrr_set(mask):
    global odr
    odr |= mask  # 하드웨어가 단일 클록에 원자적으로 해당 비트만 SET

write_bsrr_set(1 << 2)  # ISR: 2번 핀 ON
write_bsrr_set(1 << 5)  # 메인: 5번 핀 ON
print(f"0x{odr:02X}")
`,
      expected: "0x24",
      explanation: "BSRR은 기존 `ODR`을 읽어서 덮어쓰는 과정이 없으므로 두 쓰기가 서로를 지우지 않는다. 2번 비트(`0x04`)와 5번 비트(`0x20`)가 모두 남아 `0x24`가 된다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "UART 수신 준비 플래그를 기다리는 `while ((*sr & 1U) == 0U) {}` 루프가 최적화 옵션 `-O2`에서 무한 대기 상태에 빠졌다. 가장 먼저 의심할 원인은?",
      choices: [
        "`sr` 포인터 대상에 `volatile`이 빠져 루프 밖으로 읽기가 끌어올려졌다.",
        "UART 레지스터는 Flash 영역에 있어 쓰기가 차단되었다.",
        "`while` 문 안의 비트 연산자 `&`가 논리 연산자 `&&`로 변환되었다.",
        "32비트 포인터가 8비트 정렬 오류를 일으켰다.",
      ],
      answer: 0,
      explanation: "`volatile`이 없으면 컴파일러는 루프 안에서 `*sr`이 바뀌지 않는다고 판단해 한 번만 읽고 조건을 고정할 수 있다. UART 상태 레지스터는 Flash가 아닌 MMIO 영역이며, `&`가 `&&`로 자동 변환되지 않는다.",
    },
    {
      key: "c2",
      question: "공유 GPIO 출력 레지스터에 `volatile`을 선언하고 메인 루프와 ISR이 모두 `ODR |= mask;`를 실행한다. 이 코드의 안전성 판정은?",
      choices: [
        "`volatile`이 메모리 잠금을 걸어 주므로 안전하다.",
        "Read-Modify-Write 도중 선점이 일어나 비트가 유실될 수 있다.",
        "컴파일러가 `|=` 연산을 자동으로 `BSRR` 명령으로 치환하므로 안전하다.",
        "읽기와 쓰기가 같은 주소이므로 캐시 일관성만 맞추면 안전하다.",
      ],
      answer: 1,
      explanation: "`volatile`은 컴파일러 최적화만 막고 Read-Modify-Write를 단일 원자 연산으로 만들지 않는다. 컴파일러는 `ODR` 접근을 `BSRR`로 자동 치환하지 않으므로 전용 세트/리셋 레지스터나 임계 구역을 써야 한다.",
    },
    {
      key: "c3",
      question: "단일 쓰기 전용 레지스터 `BSRR`에서 `GPIOA_BSRR = (1U << 5);`가 `GPIOA_ODR |= (1U << 5);`보다 인터럽트 환경에서 유리한 이유는?",
      choices: [
        "`BSRR`은 `volatile` 키워드를 쓰지 않아도 최적화가 금지되기 때문이다.",
        "`BSRR`에 0을 쓴 비트가 다른 핀을 모두 자동으로 0으로 초기화하기 때문이다.",
        "기존 레지스터를 읽고 수정하는 단계 없이 단일 쓰기로 대상 비트만 바꾸기 때문이다.",
        "`BSRR`은 Flash 메모리에 매핑되어 전원 차단 후에도 핀 상태를 보존하기 때문이다.",
      ],
      answer: 2,
      explanation: "`BSRR`은 1이 쓰인 비트 위치만 하드웨어가 직접 설정·해제하고 0이 쓰인 비트는 무시한다. 따라서 Read-Modify-Write 과정이 없어 인터럽트 선점에 의한 비트 유실이 생기지 않는다. `BSRR` 접근에도 `volatile`은 필요하다.",
    },
    {
      key: "c4",
      question: "읽기 전용 하드웨어 상태 레지스터(예: 인터럽트 플래그·입력 포트 `IDR`)를 C 포인터로 정의할 때 가장 알맞은 타입 한정자 조합은?",
      choices: [
        "`uint32_t *`",
        "`const uint32_t *`",
        "`static uint32_t *`",
        "`const volatile uint32_t *`",
      ],
      answer: 3,
      explanation: "`volatile`은 하드웨어가 값을 바꿀 수 있으므로 매번 메모리에서 다시 읽도록 지시하고, `const`는 소프트웨어 실수로 읽기 전용 레지스터에 값을 쓰는 코드를 컴파일 시점에 막아 준다. `const`만 쓰면 컴파일러가 값을 상수로 캐싱할 수 있다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "MMIO 레지스터 제어에서 `volatile`이 필요한 이유와, 그럼에도 불구하고 `ODR |= mask` 형태의 코드에 별도의 동시성 보호(BSRR 또는 임계 구역)가 필요한 이유를 구분해 설명하라.",
      answer: md`
\`volatile\`은 컴파일러가 레지스터 읽기를 생략하거나 캐싱하고 연속 쓰기를 제거하는 최적화를 막아, 코드에 적힌 대로 실제 하드웨어 주소에 접근하게 만든다. 그러나 \`ODR |= mask\`는 기계어 수준에서 읽기(Load)·비트 OR·쓰기(Store) 세 단계로 실행되므로, 읽기와 쓰기 사이에 ISR이 실행되면 ISR이 변경한 다른 비트가 덮어씌워져 유실된다. 따라서 \`volatile\`만으로는 원자성이 보장되지 않으며 \`BSRR\` 같은 단일 쓰기 레지스터나 임계 구역 보호가 필요하다.
`,
      keyPoints: [
        "volatile이 컴파일러의 읽기 캐싱·쓰기 제거 최적화를 방지함을 설명했다.",
        "Read-Modify-Write 3단계 사이 선점으로 인한 비트 유실 때문에 별도 원자적 보호가 필요함을 설명했다.",
      ],
    },
  ],
  references: [
    {
      title: "Barr Group · How to Use C's volatile Keyword",
      url: "https://barrgroup.com/embedded-systems/how-to/c-volatile-keyword",
      note: "MMIO 레지스터, ISR 공유 변수와 volatile 한정자의 정확한 의미 (영문)",
    },
    {
      title: "Arm Developer · ARMv7-M Architecture Reference Manual",
      url: "https://developer.arm.com/documentation/ddi0403/latest/",
      note: "Device 메모리 속성과 주변장치 레지스터 접근 순서 규칙 (영문)",
    },
  ],
});
