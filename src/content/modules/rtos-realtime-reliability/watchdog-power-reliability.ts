import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/watchdog-power-reliability";

export default defineLesson({
  id: "watchdog-power-reliability",
  title: "워치독, 저전력 모드와 펌웨어 신뢰성",
  tier: "core",
  requires: ["realtime-scheduling-sync"],
  goal: "워치독 타이머의 올바른 갱신 위치를 판별하고, 듀티 사이클 기반 평균 소비 전류와 배터리 수명을 계산한다.",
  why: "현장에 설치된 임베디드 장치는 사람이 재부팅 버튼을 누를 수 없으므로 스스로 오류에서 복구하고 배터리로 수개월 이상 버텨야 한다.",
  body: md`
### 워치독 타이머(WDT)로 시스템 멈춤 자동 복구하기

현장 펌웨어는 예기치 않은 통신 무한 대기, 데드락, 스택 오버플로, 전자기 간섭(EMI)으로 멈출 수 있다. **워치독 타이머(Watchdog Timer, WDT)**는 펌웨어가 일정 시간 안에 카운터를 리셋(갱신, kick/feed)하지 않으면 **하드웨어 리셋**을 강제로 일으켜 시스템을 정상 상태로 복구하는 독립 타이머다.

- **독립 워치독(IWDG)**: 주 클록과 분리된 저속 내부 RC 발진기로 동작해 주 클록이 고장 나도 리셋을 보장한다.
- **윈도 워치독(WWDG)**: 너무 늦게 갱신할 때뿐 아니라 **지나치게 빨리 갱신**할 때도 리셋을 일으켜 코드가 정상 경로를 건너뛰고 폭주하는 오류까지 잡아낸다.

:::warn 흔한 실수: 주기적인 하드웨어 타이머 ISR 안에서 워치독을 무조건 갱신한다
메인 루프나 핵심 RTOS 태스크가 데드락에 빠져 완전히 멈추더라도, 타이머 인터럽트는 계속 정상 실행된다. ISR 안에서 무조건 워치독을 갱신하면 시스템이 죽어 있는데도 리셋이 영원히 일어나지 않아 워치독이 무력화된다. 반드시 **모든 핵심 태스크가 정상 진행(체크인 비트 설정)했는지 확인한 뒤** 갱신해야 한다.
:::

### 저전력 모드와 배터리 수명 계산

배터리로 동작하는 IoT 센서 노드는 대부분의 시간을 저전력 슬립 모드에서 보내고, 타이머나 외부 인터럽트로 잠깐 깨어나(\`WFI\`, Wait For Interrupt) 측정·전송한 뒤 다시 잠든다.

| 전력 모드 (Cortex-M 계열 예) | CPU·클록 상태 | 대표 소비 전류 | 웨이크업 시간 |
| --- | --- | ---: | --- |
| **Run (활성)** | CPU 및 주변장치 동작 | $5\sim 30\,\mathrm{mA}$ | — |
| **Sleep** | CPU만 정지, 주변장치·SRAM 유지 | $1\sim 5\,\mathrm{mA}$ | 수 클록 |
| **Stop** | 고속 클록 정지, SRAM·레지스터 보존 | $1\sim 20\,\mu\mathrm{A}$ | 수~수십 $\mu\mathrm{s}$ |
| **Standby** | 대부분 전원 차단, 리셋으로 복귀 | $< 1\,\mu\mathrm{A}$ | 수 ms |

전체 주기 $T$ 중 활성 시간이 $t_{\text{on}}$(듀티 $d = t_{\text{on}} / T$)일 때 평균 소비 전류 $I_{\text{avg}}$와 용량 $Q_{\text{bat}}$(mAh) 배터리의 이론 수명 $L$(시간)은 다음과 같다.

\`\`\`math
I_{\text{avg}} = d \cdot I_{\text{active}} + (1 - d) \cdot I_{\text{sleep}}, \qquad L = \frac{Q_{\text{bat}}}{I_{\text{avg}}}
\`\`\`

### 정적 메모리 할당과 브라운아웃 리셋(BOR)

장기간 무인 가동되는 임베디드 펌웨어에서는 두 가지 신뢰성 장치를 함께 둔다.

1. **동적 할당(\`malloc\`/\`free\`) 회피**: 작은 SRAM에서 크기가 다른 블록을 반복 할당·해제하면 **힙 단편화(fragmentation)**로 여유 합계는 남아도 할당이 실패한다. 고정 크기 배열이나 정적 풀(memory pool)을 사용한다.
2. **브라운아웃 리셋(BOR, Brown-Out Reset)**: 배터리가 닳아 전원 전압이 MCU 최소 동작 전압 아래로 떨어질 때 CPU가 오동작해 Flash를 덮어쓰기 전에 하드웨어가 안전하게 리셋 상태를 유지한다.

아래 코드에서 10초마다 50 ms만 깨어나 측정·전송하는 센서의 평균 전류와 배터리 수명을 계산한다.

\`\`\`python
# 10초(10,000 ms) 주기 중 50 ms 활성(20 mA), 나머지 Stop 슬립(0.01 mA = 10 uA)
period_ms = 10_000
active_ms = 50
i_active_ma = 20.0
i_sleep_ma = 0.01
battery_mah = 1000.0

duty = active_ms / period_ms
i_avg_ma = duty * i_active_ma + (1 - duty) * i_sleep_ma
life_days = (battery_mah / i_avg_ma) / 24.0

print(f"활성 비율: {duty:.2%}, 평균 전류: {i_avg_ma:.4f} mA")
print(f"상시 활성 수명: {battery_mah / i_active_ma / 24:.1f}일 -> 슬립 적용 수명: {life_days:.1f}일")
\`\`\`

\`\`\`output
활성 비율: 0.50%, 평균 전류: 0.1100 mA
상시 활성 수명: 2.1일 -> 슬립 적용 수명: 379.0일
\`\`\`

활성 시간을 0.5%로 줄이고 Stop 모드를 활용하자 같은 1000 mAh 배터리로 수명이 2.1일에서 약 379일로 180배 가까이 늘어났다.

### 펌웨어 디버깅 기초: SWD/JTAG, 로직 애널라이저, HardFault

임베디드 보드는 화면과 키보드가 없어 코드가 멈춰도 오류 메시지를 직접 띄워 주지 않는다. 실무에서는 세 가지 도구를 조합해 원인을 추적한다.

- **SWD / JTAG 디버거**: SWD는 신호선 2개(\`SWDIO\`, \`SWCLK\`), JTAG는 신호선 4개(\`TCK\`, \`TMS\`, \`TDI\`, \`TDO\`)를 기본으로 쓴다. 두 방식 모두 실행 중인 MCU를 중단(Breakpoint)시키고 CPU 레지스터·MMIO 레지스터·콜 스택·SRAM 변수를 실시간으로 들여다본다.
- **로직 애널라이저 / 오실로스코프**: UART·SPI·I2C·PWM 핀의 실제 디지털·아날로그 파형을 포착해 보드레이트 오차, SPI 모드 불일치, I2C NACK, 풀업 상승 시간 불량을 눈으로 검증한다.
- **HardFault 예외 추적**: 널 포인터 역참조, 정렬되지 않은 메모리 접근, 스택 오버플로가 일어나면 ARM Cortex-M은 \`HardFault_Handler\`로 진입한다. 이때 **\`CFSR\`(Configurable Fault Status Register)**과 스택에 자동 저장된 **\`PC\`(오류 명령 주소)**를 SWD로 읽으면 정확히 어느 줄에서 죽었는지 찾아낼 수 있다.

심화 레슨 [[lesson:response-time-analysis-edf]]에서는 경성 실시간 시스템을 수학적으로 완전히 검증하는 응답 시간 분석(RTA)과 EDF 스케줄링을 다룬다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      question: "세 태스크의 체크인 비트 마스크를 모아 워치독을 갱신할지 판정하는 다음 코드의 출력을 예측해 적으십시오.",
      code: py`
ALL_TASKS = (1 << 0) | (1 << 1) | (1 << 2)
for mask in (0b111, 0b101):
    action = "KICK" if (mask & ALL_TASKS) == ALL_TASKS else "WAIT_RESET"
    print(f"{mask:03b}:{action}")
`,
      expected: "111:KICK\n101:WAIT_RESET",
      explanation: "세 태스크(비트 0, 1, 2)가 모두 정상 체크인해 `0b111`이 모일 때만 `KICK`으로 워치독을 갱신한다. 1번 태스크가 멈춰 `0b101`만 모이면 갱신을 중단해 워치독 리셋으로 시스템을 복구한다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "RTOS 기반 제어 보드에서 워치독 타이머(WDT)를 갱신하는 가장 신뢰할 수 있는 설계는?",
      choices: [
        "1 ms SysTick 인터럽트 안에서 다른 태스크 상태와 무관하게 매 틱마다 워치독을 갱신한다.",
        "핵심 태스크의 체크인 비트가 모두 모였을 때만 감시 태스크가 갱신한다.",
        "통신 타임아웃이나 센서 오류가 발생할 때마다 워치독 타이머를 일시 비활성화한다.",
        "가장 우선순위가 높은 전용 빈 루프 태스크를 두고 10 ms 주기로 계속 워치독을 갱신한다.",
      ],
      answer: 1,
      explanation: "ISR이나 독립된 단순 태스크가 무조건 워치독을 갱신하면 실제 업무 태스크가 데드락에 빠져도 리셋이 일어나지 않는다. 모든 핵심 태스크의 정상 진행 비트가 모였을 때만 갱신해야 진짜 장애를 감지한다.",
    },
    {
      key: "c2",
      question: "센서 노드가 1분(60 s) 주기 중 0.6 s 동안 $30\\,\\mathrm{mA}$로 동작하고 나머지 시간은 $0.05\\,\\mathrm{mA}$ 슬립 모드를 유지한다. 평균 소비 전류에 가장 가까운 값은?",
      choices: [
        "$0.05\\,\\mathrm{mA}$",
        "$3.05\\,\\mathrm{mA}$",
        "$0.35\\,\\mathrm{mA}$",
        "$15.0\\,\\mathrm{mA}$",
      ],
      answer: 2,
      explanation: "활성 비율은 $d = 0.6 / 60 = 0.01$(1%)이므로 $I_{\\text{avg}} = 0.01 \\times 30 + 0.99 \\times 0.05 = 0.3495 \\approx 0.35\\,\\mathrm{mA}$다. `3.05 mA`는 10%로 착각한 오답이고, `15.0 mA`는 듀티비를 무시하고 단순 평균한 오답이다.",
    },
    {
      key: "c3",
      question: "수년간 재부팅 없이 동작해야 하는 펌웨어에서 `malloc`과 `free`를 반복 호출하는 방식을 피하고 정적 메모리 풀을 쓰는 주된 이유는?",
      choices: [
        "임베디드용 C 컴파일러 표준이 `malloc`과 `free` 동적 할당 문법을 아예 지원하지 않기 때문이다.",
        "`malloc`은 SRAM 대신 비휘발성 Flash 메모리에 블록을 할당해 쓰기 수명을 빠르게 소모하기 때문이다.",
        "정적 배열을 사용하면 MCU의 시스템 클록과 버스 동작 주파수가 자동으로 2배 빨라지기 때문이다.",
        "힙 단편화가 누적되면 여유 메모리가 있어도 할당 실패와 비결정적 지연이 생기기 때문이다.",
      ],
      answer: 3,
      explanation: "크기가 다른 동적 할당과 해제가 장시간 누적되면 빈 공간이 잘게 쪼개지는 힙 단편화가 발생해 연속 블록을 확보하지 못하고 탐색 시간도 비결정적이 된다. `malloc`은 Flash가 아니라 SRAM Heap을 사용한다.",
    },
    {
      key: "c4",
      question: "배터리 전압이 MCU 최소 동작 전압 이하로 서서히 떨어질 때 브라운아웃 리셋(BOR) 회로가 수행하는 역할은?",
      choices: [
        "전압이 임계치 아래로 내려가면 리셋 상태를 유지해 오동작과 Flash 손상을 막는다.",
        "내부 승압 컨버터를 작동시켜 방전된 배터리 전압을 5 V로 영구히 끌어올려 유지한다.",
        "워치독 타이머와 인터럽트 컨트롤러를 영구 정지시켜 리셋이 발생하지 않도록 차단한다.",
        "전압 강하 직전에 SRAM 전체와 CPU 레지스터를 외부 SD 카드 파일로 자동 백업한다.",
      ],
      answer: 0,
      explanation: "전압이 동작 범위 아래로 내려가면 CPU와 Flash 쓰기 회로가 오동작해 펌웨어·설정 데이터를 망가뜨릴 수 있다. BOR은 임계 전압 미만에서 즉시 리셋을 걸어 칩을 보호한다. 승압 컨버터나 SD 카드 백업 기능은 아니다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "주기 10 ms 타이머 ISR 안에서 워치독을 갱신하는 펌웨어가 현장에서 통신 데드락에 빠졌을 때 왜 자동 복구되지 않는지 설명하고, 이를 개선하는 감시 구조를 제안하라.",
      answer: md`
통신 태스크나 메인 루프가 데드락으로 멈추더라도 하드웨어 타이머 인터럽트는 CPU가 인터럽트를 전역 차단하지 않은 한 계속 발생한다. 따라서 타이머 ISR 안에서 무조건 워치독을 갱신하면 워치독 카운터가 매 10 ms마다 초기화되어 장애를 전혀 감지하지 못한다. 이를 개선하려면 각 핵심 태스크가 주기를 한 번 정상 완료할 때마다 고유 체크인 비트를 세우게 하고, 별도 감시 루틴이 모든 핵심 태스크의 비트가 설정된 것을 확인한 경우에만 비트를 지우고 워치독을 갱신하도록 설계해야 한다.
`,
      keyPoints: [
        "업무 태스크가 멈춰도 타이머 ISR이 계속 실행되어 워치독이 무력화되는 원인을 설명했다.",
        "모든 핵심 태스크의 정상 체크인을 확인한 뒤 갱신하는 감시 구조를 제시했다.",
      ],
    },
  ],
  references: [
    {
      title: "Barr Group · Introduction to Watchdog Timers",
      url: "https://barrgroup.com/embedded-systems/how-to/advanced-watchdog-timer-tips",
      note: "멀티태스킹 환경에서의 워치독 체크인 패턴과 잘못된 ISR 갱신 반례 (영문)",
    },
    {
      title: "Arm Developer · Cortex-M Power Management (WFI / Sleep Modes)",
      url: "https://developer.arm.com/documentation/dui0552/latest/the-cortex-m3-processor/power-management",
      note: "WFI·WFE 명령어와 Sleep/DeepSleep 저전력 진입 규약 (영문)",
    },
  ],
});
