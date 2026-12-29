import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/superloop-fsm-rtos";

export default defineLesson({
  id: "superloop-fsm-rtos",
  title: "슈퍼루프, 상태 머신과 RTOS 태스크",
  tier: "core",
  requires: ["i2c-open-drain-bus"],
  goal: "비블로킹 유한 상태 머신(FSM)의 동작을 추적하고, RTOS 태스크의 독립 스택·4가지 상태 전이와 주기 지연 함수의 차이를 구별한다.",
  why: "센서·통신·제어 작업이 늘어나면 단일 while 루프만으로는 마감 시한을 지키기 어렵고, 상태 머신과 RTOS 구조가 필요해진다.",
  body: md`
### 베어메탈 슈퍼루프와 비블로킹 상태 머신(FSM)

입문 펌웨어는 보통 초기화 뒤 \`while (1)\` 무한 루프 하나를 도는 **슈퍼루프(Superloop)**로 시작한다. 예를 들어 LED를 0.5초마다 깜빡이려고 루프 안에 \`delay_ms(500)\`을 넣으면, 그 500 ms 동안 CPU가 아무것도 하지 못하므로 버튼 입력이나 센서 통신 전체가 멈춰 버린다.

슈퍼루프에서 여러 작업을 막힘없이 함께 돌리려면 **비블로킹 유한 상태 머신(FSM, Finite State Machine)**으로 쪼개야 한다. 신호등이나 자판기가 현재 상태(대기·가열·유지 등)를 기억하고 조건이 맞을 때만 다음 상태로 넘어가는 구조와 같다. 각 호출은 현재 상태(\`state\`)와 경과 시간만 확인하고 필요한 전이만 수행한 뒤 즉시 반환한다.

| 구성 요소 | 베어메탈 슈퍼루프 + FSM | RTOS (예: FreeRTOS, Zephyr) |
| --- | --- | --- |
| 실행 단위 | 루프 안의 비블로킹 함수 + ISR | 독립 스택과 TCB를 가진 **태스크(Task)** |
| 메모리 오버헤드 | 매우 작음 (공유 스택 1개) | 태스크마다 전용 스택 + 커널 TCB 필요 |
| 긴 작업 격리 | 수동으로 단계를 쪼개야 함 | 높은 우선순위 태스크가 즉시 선점 |
| 적합한 규모 | 단순 센서 노드, 극소형 SRAM | 네트워크·UI·다중 주기 제어 복합 시스템 |

### RTOS의 본질과 태스크 4가지 상태

**RTOS(Real-Time Operating System)**는 평균 처리 속도를 높이기 위한 운영체제가 아니다. RTOS의 목적은 **정해진 마감 시한 안에 중요한 작업이 예측 가능하게 실행되도록 결정성(determinism)을 보장하는 것**이다. 오히려 컨텍스트 스위칭 비용 때문에 총 CPU 처리량은 베어메탈보다 약간 줄어든다.

각 RTOS 태스크는 자신만의 스택과 **TCB(Task Control Block)**(스택 포인터, 우선순위, 상태 정보)를 가지며 다음 네 상태 사이를 오간다.

[[diagram:emb-rtos-states]]

- **Running**: 현재 CPU를 점유해 실행 중인 상태(단일 코어에서는 최대 1개)
- **Ready**: 실행 준비가 되었으나 자신보다 높거나 같은 우선순위 태스크가 실행 중이라 대기하는 상태
- **Blocked**: 시간 지연(\`vTaskDelayUntil\`), 큐 데이터 도착, 뮤텍스 해제 같은 이벤트를 기다리는 상태(CPU를 전혀 소비하지 않음)
- **Suspended**: \`vTaskSuspend()\`로 명시적 정지되어 재개(\`vTaskResume()\`) 전까지 스케줄링 대상에서 빠진 상태

### \`vTaskDelay\`와 \`vTaskDelayUntil\`의 차이

FreeRTOS에서 10 ms 주기의 제어 태스크를 짤 때 두 지연 함수는 동작이 다르다.

\`\`\`c
// 상대 지연: 작업 실행 시간(예: 2 ms) + 10 ms = 실제 주기 12 ms (누적 드리프트)
for (;;) {
    read_sensor_and_control();
    vTaskDelay(pdMS_TO_TICKS(10));
}

// 절대 주기 지연: 이전 기상 시각 + 10 ms -> 작업이 2 ms 걸려도 정확히 10 ms 주기 유지
TickType_t last_wake = xTaskGetTickCount();
for (;;) {
    read_sensor_and_control();
    vTaskDelayUntil(&last_wake, pdMS_TO_TICKS(10));
}
\`\`\`

:::warn 흔한 실수: RTOS 태스크 안에서 \`for\` 루프로 바쁜 대기(busy-wait)를 쓴다
태스크가 \`vTaskDelayUntil\`로 Blocked 상태에 들어가지 않고 빈 반복문으로 시간을 끌면 CPU를 계속 점유한다. 그 결과 해당 태스크는 Running·Ready 상태에 머물며 낮은 우선순위 태스크의 기아(starvation)를 일으킨다.
:::

아래 코드는 비블로킹 FSM을 \`delay\` 없이 10 ms마다 한 번씩 실행해 상태를 바꾸는 동작을 시뮬레이션한다.

\`\`\`python
# 히터 제어 비블로킹 FSM: IDLE -> HEATING -> HOLD -> IDLE
state = "IDLE"
enter_ms = 0
log = []

for t in range(0, 60, 10):
    temp = 20 + t // 2  # 0ms:20도, 10ms:25도, 20ms:30도, 30ms:35도 ...
    if state == "IDLE" and temp < 30:
        state, enter_ms = "HEATING", t
    elif state == "HEATING" and temp >= 35:
        state, enter_ms = "HOLD", t
    elif state == "HOLD" and (t - enter_ms) >= 20:
        state, enter_ms = "IDLE", t
    log.append(f"{t}ms:{state}")

print(" | ".join(log))
\`\`\`

\`\`\`output
0ms:HEATING | 10ms:HEATING | 20ms:HEATING | 30ms:HOLD | 40ms:HOLD | 50ms:IDLE
\`\`\`

각 10 ms 스텝마다 함수가 즉시 반환되므로 같은 루프 안에서 통신 수신이나 버튼 검사도 막히지 않고 동시에 실행된다. 다음 레슨인 [[lesson:realtime-scheduling-sync]]에서는 RTOS가 여러 태스크의 마감 시한을 지키는 선점 스케줄링과 우선순위 역전 문제를 정량적으로 분석한다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "`case IDLE`에 `break`가 없다. 출력을 예측해 적으십시오.",
      code: c`
#include <stdio.h>

enum { IDLE, RUNNING, DONE };

int main(void) {
    int state = IDLE, steps = 0;
    switch (state) {
    case IDLE:
        steps++;
    case RUNNING:
        steps++;
        break;
    case DONE:
        steps++;
    }
    printf("%d\n", steps);
    return 0;
}
`,
      expected: "2",
      explanation: "`switch`는 맞는 `case`부터 `break`를 만날 때까지 이어서 실행한다. `case IDLE`에 `break`가 없어 `case RUNNING`의 문장까지 실행되므로 2가 된다. 상태 머신에서 `break`를 빠뜨리면 한 번의 호출에서 두 상태의 일을 하게 된다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "단일 코어 MCU에서 RTOS를 도입하는 가장 핵심적인 목적은?",
      choices: [
        "평균 CPU 처리량을 베어메탈보다 2배 이상 끌어올리기 위함이다.",
        "정해진 마감 시한 안에 우선순위가 높은 작업이 결정적으로 응답하도록 보장하기 위함이다.",
        "태스크 스택을 없애 SRAM 사용량을 0바이트로 줄이기 위함이다.",
        "인터럽트와 DMA 하드웨어 없이 모든 주변장치를 소프트웨어 폴링으로 대체하기 위함이다.",
      ],
      answer: 1,
      explanation: "RTOS는 컨텍스트 스위칭과 태스크별 스택 오버헤드가 추가되므로 평균 처리량이나 SRAM 절감이 목적이 아니다. 핵심 가치는 선점 스케줄링으로 마감 시한 내 결정적 응답을 보장하는 것이다.",
    },
    {
      key: "c2",
      question: "FreeRTOS 태스크가 큐(Queue)에 센서 데이터가 도착하기를 기다리며 `xQueueReceive(q, &val, portMAX_DELAY)`를 호출했다. 데이터가 없을 때 이 태스크의 상태는?",
      choices: [
        "Running",
        "Ready",
        "Blocked",
        "Suspended",
      ],
      answer: 2,
      explanation: "큐 데이터·뮤텍스·시간 지연을 기다리는 태스크는 `Blocked` 상태로 전환되어 CPU를 소비하지 않는다. `Suspended`는 `vTaskSuspend`로 명시적 정지했을 때만 진입하며, `Ready`는 실행 준비가 끝난 상태다.",
    },
    {
      key: "c3",
      question: "실행 시간이 매번 1 ms에서 4 ms 사이로 달라지는 제어 태스크를 정확히 20 ms 주기로 실행하려 한다. `vTaskDelay(pdMS_TO_TICKS(20))` 대신 `vTaskDelayUntil(&last, pdMS_TO_TICKS(20))`을 써야 하는 이유는?",
      choices: [
        "`vTaskDelay`는 태스크를 Blocked 대신 바쁜 대기(busy-wait) 상태로 두어 전력을 낭비하기 때문이다.",
        "`vTaskDelayUntil`은 호출 즉시 태스크 우선순위를 커널 최고 단계로 자동 승격시켜 주기 때문이다.",
        "`vTaskDelay`는 내부적으로 16비트 틱 카운터만 지원해 약 65초마다 주기가 멈추기 때문이다.",
        "`vTaskDelay(pdMS_TO_TICKS(20))`은 호출 시점 기준 상대 지연이라 실행 시간만큼 주기가 밀리기 때문이다.",
      ],
      answer: 3,
      explanation: "`vTaskDelay(pdMS_TO_TICKS(20))`은 작업이 끝난 시점 기준의 상대 지연이므로 작업 실행 시간(1~4 ms)이 매 주기마다 더해져 누적 드리프트가 발생한다. `vTaskDelayUntil`은 이전 기상 시각 기준 절대 주기를 유지하며, `pdMS_TO_TICKS`로 밀리초를 틱 주기에 독립적으로 변환한다. 두 함수 모두 태스크를 Blocked 상태로 보낸다.",
    },
    {
      key: "c4",
      question: "우선순위가 높은 RTOS 태스크가 `while (!sensor_ready) {}` 바쁜 대기로 50 ms를 기다릴 때 낮은 우선순위 태스크가 전혀 실행되지 않는 원인은?",
      choices: [
        "고우선순위 태스크가 Running 상태를 놓지 않아 선점 기아가 생긴다.",
        "스케줄러가 바쁜 대기를 자동 감지해 낮은 태스크를 Suspended로 옮긴다.",
        "같은 우선순위처럼 타임슬라이싱이 동작해 50 ms 동안 대기열을 비운다.",
        "고우선순위 태스크의 스택이 오버플로되어 커널 타이머 틱이 정지한다.",
      ],
      answer: 0,
      explanation: "고정 우선순위 선점 스케줄러는 높은 우선순위 태스크가 Ready/Running인 한 낮은 우선순위 태스크에 CPU를 주지 않는다. 타임슬라이싱은 같은 우선순위 태스크 사이에서만 동작하며, 커널이 자동으로 Suspended로 옮기지 않는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "베어메탈 슈퍼루프(FSM)와 RTOS를 비교할 때, 어떤 조건에서 슈퍼루프가 유리하고 어떤 조건에서 RTOS 도입이 유리한지 메모리·실시간 응답성·복잡도 관점에서 설명하라.",
      answer: md`
작업 수가 적고 실행 시간이 짧으며 SRAM이 몇 KB 수준으로 극도로 제한된 시스템에서는 태스크별 스택과 커널 오버헤드가 없는 베어메탈 슈퍼루프와 비블로킹 FSM이 유리하다. 반면 제어 루프처럼 짧은 마감 시한을 지켜야 하는 작업과 파일시스템·통신 프로토콜·암호화처럼 실행 시간이 길고 복잡한 작업이 공존하는 시스템에서는, 수동으로 모든 긴 작업을 미세하게 쪼개는 대신 RTOS의 선점 스케줄링으로 고우선순위 작업의 응답 시간을 독립적으로 보장하는 편이 유지보수와 실시간성 모두에서 유리하다.
`,
      keyPoints: [
        "SRAM 제약과 단순 작업에서 슈퍼루프+FSM이 메모리 오버헤드가 적어 유리함을 설명했다.",
        "긴 작업과 엄격한 마감 시한 작업이 공존할 때 RTOS의 선점 스케줄링이 실시간성과 모듈성을 보장함을 설명했다.",
      ],
    },
  ],
  references: [
    {
      title: "FreeRTOS · Official Documentation Index",
      url: "https://www.freertos.org/Documentation/00-index",
      note: "태스크 상태, vTaskDelayUntil, 컨텍스트 스위칭과 커널 구조 공식 안내 (영문)",
    },
    {
      title: "Lee & Seshia · Introduction to Embedded Systems (State Machines & Concurrency)",
      url: "https://ptolemy.berkeley.edu/books/leeseshia/",
      note: "유한 상태 머신(FSM) 모델링과 임베디드 동시성 아키텍처 (영문)",
    },
  ],
});
