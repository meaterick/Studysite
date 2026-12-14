import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/interrupts-nvic-concurrency";

export default defineLesson({
  id: "interrupts-nvic-concurrency",
  title: "인터럽트, NVIC와 동시성 기초",
  tier: "core",
  requires: ["mmio-registers-volatile"],
  goal: "폴링과 인터럽트의 동작 차이를 비교하고, NVIC 우선순위 규칙과 ISR 동시성 오류의 원인을 진단한다.",
  why: "외부 버튼·센서·통신 수신을 놓치지 않으면서 CPU 전력과 응답 지연을 줄이려면 인터럽트 기반 이벤트 처리가 필수다.",
  body: md`
### 폴링과 인터럽트: 계속 확인하기 vs 신호 올 때만 반응하기

버튼이 눌렸는지 확인하는 가장 단순한 방법은 \`while (1)\` 반복문 안에서 입력 핀 레지스터를 끝없이 읽는 **폴링(Polling)**이다. 구현은 단순하지만 버튼이 눌리지 않은 99.9%의 시간 동안에도 CPU가 전력을 쓰며 계속 핀만 확인해야 하고, 화면을 그리거나 계산하는 긴 작업을 하는 사이에 일어난 짧은 버튼 입력을 놓칠 수 있다.

**인터럽트(Interrupt)**는 이 한계를 해결한다. 버튼이나 타이머 같은 주변장치가 이벤트 발생 순간 CPU에 전기 신호(IRQ)를 보내면, CPU는 하던 작업의 위치를 스택에 잠시 저장해 두고 전용 처리 함수인 **ISR(Interrupt Service Routine)**을 즉시 실행한 뒤 원래 위치로 돌아온다.

[[diagram:emb-interrupt-flow]]

ARM Cortex-M의 **NVIC(Nested Vectored Interrupt Controller)**는 인터럽트 요청을 받아 우선순위를 판정하고 벡터 테이블에서 해당 ISR 주소를 바로 가져온다.

- Cortex-M3/M4에서 0 대기 상태 메모리 기준 진입 지연(자동 스태킹 + 벡터 조회)은 **12 클록 사이클**이다.
- ISR 종료 직후 대기 중인 다른 인터럽트가 있으면 스택 복원·저장을 생략하는 **Tail-Chaining**으로 **6 클록 사이클** 만에 다음 ISR로 전환한다.
- ARM Cortex-M NVIC에서는 **우선순위 숫자가 작을수록 높은 우선순위**다(예: 우선순위 0이 우선순위 3을 선점한다).

### ISR 작성 원칙과 공유 데이터 보호

ISR이 길어지면 같은 우선순위 이하의 다른 인터럽트가 대기하게 되어 실시간 응답성이 무너진다. 따라서 실무 펌웨어에서는 다음 네 원칙을 따른다.

1. **ISR은 짧고 결정적으로 유지한다**: 하드웨어 플래그를 해제하고 플래그나 버퍼에 원시 데이터만 기록한 뒤 즉시 복귀한다.
2. **블로킹 호출을 금지한다**: \`delay()\`, \`printf()\` 같은 느린 입출력, 동적 메모리 할당(\`malloc\`)은 ISR 안에서 호출하지 않는다.
3. **공유 변수는 \`volatile\`로 선언한다**: 메인 루프가 플래그 변화를 매번 메모리에서 다시 읽도록 한다.
4. **비원자적 공유 갱신은 임계 구역으로 보호한다**: 64비트 타임스탬프나 구조체처럼 여러 명령어로 읽고 쓰는 데이터는 읽는 동안 짧게 인터럽트를 마스킹한다.

\`\`\`c
static volatile uint32_t button_flag = 0U;

void EXTI0_IRQHandler(void) {
    EXTI_PR = (1U << 0);     // 1) W1C(Write-1-to-Clear): 0번 보류 비트만 해제('= ' 사용, '|=' 금지)
    button_flag = 1U;        // 2) 플래그만 기록하고 즉시 복귀
}

void main_loop_step(void) {
    if (button_flag != 0U) {
        button_flag = 0U;    // 3) 무거운 처리는 메인 루프에서 수행
        handle_button_event();
    }
}
\`\`\`

:::warn 흔한 실수: 보류(Pending) 플래그를 지우지 않거나 W1C에 \`|=\`를 쓴다
주변장치의 인터럽트 요청 비트를 ISR 안에서 해제하지 않으면, ISR이 복귀하자마자 NVIC가 같은 요청이 여전히 활성 상태라고 판단해 즉시 다시 ISR로 진입해 메인 루프가 멈춘다(인터럽트 폭주). 또한 \`EXTI_PR\` 같은 **Write-1-to-Clear(W1C)** 레지스터에 실수로 \`EXTI_PR |= (1U << 0)\`을 쓰면 동시에 보류 중이던 다른 라인의 1 비트까지 함께 다시 1로 쓰여 지워지므로 반드시 단순 대입(\`=\`)을 사용한다([[lesson:embedded-c-pointers-structs]]).
:::

### 비원자적 공유 카운터의 경쟁 상태 확인하기

메인 루프가 \`count = count + 1\`을 수행하는 도중에 ISR이 끼어들어 \`count\`를 1 증가시키면 갱신이 유실된다. 아래 시뮬레이션에서 보호 없는 경우와 임계 구역으로 보호한 경우의 차이를 확인한다.

\`\`\`python
# 1) 보호 없음: 메인 루프가 값을 읽은 뒤 ISR이 끼어듦
count_unsafe = 10
main_loaded = count_unsafe        # 메인: 10을 레지스터로 로드
count_unsafe = count_unsafe + 1   # ISR 선점: 10 -> 11 저장
count_unsafe = main_loaded + 1    # 메인 복귀: 10 + 1 = 11 덮어씀

# 2) 임계 구역 보호: 메인이 마스킹 후 읽기-수정-쓰기 완료 -> 그 뒤 ISR 실행
count_safe = 10
count_safe = count_safe + 1       # 임계 구역 내 완료: 10 -> 11
count_safe = count_safe + 1       # 마스킹 해제 직후 ISR 실행: 11 -> 12

print(f"보호 없음: {count_unsafe} (1회 유실)")
print(f"임계 구역: {count_safe} (정상)")
\`\`\`

\`\`\`output
보호 없음: 11 (1회 유실)
임계 구역: 12 (정상)
\`\`\`

다음 레슨인 [[lesson:timers-pwm-control]]에서는 하드웨어 타이머가 만드는 정밀한 주기 인터럽트와 PWM 출력 제어 원리를 다룬다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      question: "다음 코드가 출력하는 값을 예측해 적으십시오. (ARM NVIC 규약: 우선순위 숫자가 작을수록 높음)",
      code: py`
pending = [("UART", 3), ("MOTOR", 1), ("LOG", 5), ("ADC", 1)]
# 우선순위 숫자가 가장 작은 항목이 먼저 선택되며 동률은 번호(먼저 등록) 순
order = [name for name, _ in sorted(pending, key=lambda x: x[1])]
print(" -> ".join(order))
`,
      expected: "MOTOR -> ADC -> UART -> LOG",
      explanation: "ARM Cortex-M NVIC는 우선순위 번호가 작을수록 높은 우선순위를 가진다. 숫자 1인 MOTOR와 ADC가 먼저, 그다음 3인 UART, 마지막으로 5인 LOG 순으로 처리된다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "ARM Cortex-M NVIC에서 타이머 인터럽트의 우선순위가 `2`, UART 인터럽트의 우선순위가 `0`으로 설정되어 있다. 타이머 ISR 실행 중 UART 요청이 도착하면 어떻게 동작하는가?",
      choices: [
        "UART(0)가 타이머(2)를 선점해 먼저 실행한다.",
        "숫자가 큰 타이머(2)가 끝날 때까지 UART(0)가 대기한다.",
        "두 인터럽트 요청이 모두 취소되고 하드 폴트 예외가 발생한다.",
        "UART 요청은 버려지고 다음 바이트 수신 시 다시 시도한다.",
      ],
      answer: 0,
      explanation: "ARM Cortex-M NVIC에서는 우선순위 번호가 작을수록 높은 우선순위이므로 0이 2를 선점(preempt)한다. 숫자가 클수록 우선순위가 높다고 반대로 기억하는 오답이 흔하다.",
    },
    {
      key: "c2",
      question: "외부 핀 인터럽트 ISR을 작성한 뒤 버튼을 한 번 눌렀더니 메인 루프가 완전히 멈추고 ISR만 무한 반복 호출된다. 가장 유력한 원인은?",
      choices: [
        "NVIC 우선순위를 최고 단계인 0 대신 1로 낮추어 설정했기 때문이다.",
        "ISR 안에서 주변장치의 보류(pending) 플래그를 해제하지 않았기 때문이다.",
        "공유 플래그 변수에 `volatile`을 선언해 메모리 읽기 속도가 느려졌기 때문이다.",
        "하드웨어 Tail-Chaining 기능이 비활성화되어 스택 포인터가 비었기 때문이다.",
      ],
      answer: 1,
      explanation: "하드웨어 보류 플래그를 지우지 않으면 ISR 종료 직후에도 요청 신호가 유지되어 NVIC가 즉시 같은 ISR을 재호출한다. 우선순위 값이나 `volatile` 선언은 무한 재진입의 원인이 아니다.",
    },
    {
      key: "c3",
      question: "72 MHz로 동작하는 Cortex-M4 MCU에서 12 클록 사이클의 진입 지연과 6 클록 사이클의 Tail-Chaining 지연을 시간으로 환산하면 각각 얼마인가?",
      choices: [
        "약 $12\\,\\mu\\mathrm{s}$와 $6\\,\\mu\\mathrm{s}$",
        "약 $1.67\\,\\mu\\mathrm{s}$와 $0.83\\,\\mu\\mathrm{s}$",
        "약 $167\\,\\mathrm{ns}$와 $83\\,\\mathrm{ns}$",
        "약 $12\\,\\mathrm{ns}$와 $6\\,\\mathrm{ns}$",
      ],
      answer: 2,
      explanation: "1클록 주기는 $1 / (72 \\times 10^6) \\approx 13.89\\,\\mathrm{ns}$이다. 따라서 12사이클은 약 $167\\,\\mathrm{ns}$, 6사이클은 약 $83\\,\\mathrm{ns}$다. $12\\,\\mu\\mathrm{s}$는 1 MHz로 착각한 오답이고, $1.67\\,\\mu\\mathrm{s}$는 자릿수를 10배 잘못 계산한 오답이다.",
    },
    {
      key: "c4",
      question: "115200 bps 문자열 출력(`printf`)을 버튼 ISR 안에 직접 넣었을 때 생기는 문제와 가장 알맞은 조치는?",
      choices: [
        "C 컴파일러가 ISR 내부의 함수 호출을 금지하므로 컴파일 오류가 발생한다.",
        "ISR에서 바로 출력하면 스택 사용량이 크게 줄어들어 그대로 유지하는 편이 낫다.",
        "UART 인터럽트 우선순위를 가장 높게 바꿔 문자열 출력을 더 빠르게 끝낸다.",
        "ISR 점유 시간이 길어져 실시간 응답이 밀리므로 메인 루프에서 출력한다.",
      ],
      answer: 3,
      explanation: "느린 통신 출력을 ISR 안에 넣으면 동급 이하 인터럽트가 막혀 실시간 응답이 깨진다. 컴파일 오류가 나지 않아도 설계 결함이므로, ISR은 플래그만 기록하고 실제 출력은 메인 루프로 넘긴다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "메인 루프와 ISR이 64비트 타임스탬프 전역 변수를 32비트 MCU에서 공유할 때, `volatile`만으로는 왜 데이터 찢어짐(tearing)을 막지 못하는지 설명하고 해결 방법을 쓰라.",
      answer: md`
32비트 MCU는 64비트 변수를 한 번의 메모리 명령으로 읽지 못하고 하위 32비트와 상위 32비트 두 번으로 나누어 읽는다. \`volatile\`을 붙여도 메인 루프가 하위 32비트를 읽은 직후 ISR이 선점해 64비트 전체를 갱신(예: \`0x00000000_FFFFFFFF\` → \`0x00000001_00000000\`)하고 돌아오면, 메인 루프는 예전 하위 값과 새 상위 값이 섞인 잘못된 값(\`0x00000001_FFFFFFFF\`)을 조합하게 된다. 이를 막으려면 메인 루프가 64비트 값을 복사하는 짧은 구간 동안 인터럽트를 마스킹(임계 구역)하거나, 상위 워드가 바뀌지 않았는지 다시 확인하는 재시도 루프를 사용해야 한다.
`,
      keyPoints: [
        "32비트 버스에서 64비트 읽기가 두 번으로 나뉘어 중간 선점 시 상·하위 워드가 섞이는 원인을 설명했다.",
        "임계 구역(짧은 인터럽트 마스킹) 또는 일관성 재확인 루프로 원자적 스냅샷을 확보하는 해결책을 제시했다.",
      ],
    },
  ],
  references: [
    {
      title: "Arm Developer · Cortex-M4 Generic User Guide (NVIC)",
      url: "https://developer.arm.com/documentation/dui0553/latest/",
      note: "NVIC 레지스터 구조(ISER, ICER, ISPR, IPR)와 예외 모델 공식 문서 (영문)",
    },
    {
      title: "Lee & Seshia · Introduction to Embedded Systems (Ch. 10 Interrupts)",
      url: "https://ptolemy.berkeley.edu/books/leeseshia/",
      note: "인터럽트 기반 동시성, 임계 구역과 경쟁 상태 분석 (영문)",
    },
  ],
});
