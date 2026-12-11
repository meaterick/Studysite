import { defineLesson, md } from "../../kit";
import exercises from "./labs/realtime-scheduling-sync";

export default defineLesson({
  id: "realtime-scheduling-sync",
  title: "실시간 스케줄링, 동기화와 우선순위 역전",
  tier: "core",
  requires: ["superloop-fsm-rtos"],
  goal: "주기 태스크 집합의 CPU 이용률과 Liu-Layland RMS 조건을 계산하고, 우선순위 역전 원인과 뮤텍스 우선순위 상속을 진단한다.",
  why: "RTOS를 써도 우선순위 배정이나 공유 자원 잠금을 잘못 설계하면 고우선순위 제어 태스크가 마감 시한을 놓쳐 시스템이 실패한다.",
  body: md`
### 주기 태스크 모델과 Rate Monotonic Scheduling(RMS)

실시간 시스템의 각 주기 태스크 $\tau_i$는 주기 $T_i$, 최악 실행 시간(**WCET**, Worst-Case Execution Time) $C_i$, 마감 시한 $D_i$(보통 $D_i = T_i$)로 모델링한다. 전체 태스크 $n$개가 소비하는 **CPU 이용률** $U$는 다음과 같다.

\`\`\`math
U = \sum_{i=1}^{n} \frac{C_i}{T_i}
\`\`\`

고정 우선순위 선점 스케줄링에서 **주기가 짧은 태스크일수록 높은 우선순위**를 부여하는 정책을 **RMS(Rate Monotonic Scheduling)**라 한다. Liu와 Layland(1973)는 독립적인 주기 태스크 $n$개($D_i = T_i$)에 대해 다음 **충분조건**을 만족하면 RMS로 모든 마감 시한을 지킨다는 정리를 증명했다.

\`\`\`math
U = \sum_{i=1}^{n} \frac{C_i}{T_i} \le n\left(2^{1/n} - 1\right)
\`\`\`

| 태스크 수 $n$ | 1 | 2 | 3 | 4 | $\infty$ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Liu-Layland 상한 $n(2^{1/n}-1)$ | $1.000$ | $0.828$ | $0.780$ | $0.757$ | $\ln 2 \approx 0.693$ |

:::warn 흔한 오해: 이용률이 Liu-Layland 상한을 넘으면 RMS로 절대 스케줄링할 수 없다
$U \le n(2^{1/n}-1)$은 필요충분조건이 아니라 **충분조건**이다. 예를 들어 $T_1 = 10,\, C_1 = 5$와 $T_2 = 20,\, C_2 = 10$은 합산 이용률이 $U = 1.0 > 0.828$이지만 주기가 정수배(조화 주기)여서 마감 시한을 모두 지킨다. 상한을 넘고 $U \le 1$인 구간은 심화 레슨 [[lesson:response-time-analysis-edf]]의 응답 시간 분석(RTA)으로 정밀 판정한다.
:::

### 태스크 간 통신·동기화와 우선순위 역전

여러 태스크가 SPI 버스나 공유 구조체를 함께 쓸 때는 동기화 도구를 용도에 맞게 구분해 써야 한다.

- **큐(Queue)**: ISR이나 생산자 태스크에서 소비자 태스크로 데이터 복사본을 안전하게 전달한다.
- **이진 세마포어(Binary Semaphore)**: "ISR이 수신을 완료했다"처럼 이벤트 알림(신호)에 사용한다. 소유권 개념이 없다.
- **뮤텍스(Mutex)**: 공유 자원의 상호 배제(잠금)에 사용한다. 잠금을 잡은 태스크만 해제할 수 있으며 **우선순위 상속(Priority Inheritance)**을 지원한다.

뮤텍스 대신 일반 세마포어를 공유 자원 잠금에 쓰면 **우선순위 역전(Priority Inversion)**이 발생할 수 있다(1997년 화성 탐사선 Mars Pathfinder 리셋 사고의 원인).

1. 낮은 우선순위 태스크 **L**이 공유 버스 잠금을 획득한다.
2. 높은 우선순위 태스크 **H**가 도착해 L을 선점하고 같은 잠금을 요청했다가 Blocked 상태가 된다.
3. 잠금을 쓰지 않는 중간 우선순위 태스크 **M**이 도착하면 L보다 우선순위가 높으므로 L을 선점해 길게 실행된다.
4. 결과적으로 H가 자신과 무관한 M 때문에 무기한 지연되어 마감 시한을 놓친다.

**우선순위 상속**을 지원하는 뮤텍스를 쓰면 2단계에서 H가 대기하는 순간 커널이 **L의 우선순위를 임시로 H 수준까지 끌어올린다**. 덕분에 M이 L을 선점하지 못하고, L이 임계 구역을 빨리 마치고 뮤텍스를 반납하자마자 H가 실행된다.

아래 코드에서 세 주기 태스크의 CPU 이용률과 Liu-Layland 상한을 계산해 확인한다.

\`\`\`python
tasks = [("센서수집", 10, 2), ("제어연산", 20, 5), ("통신로깅", 50, 10)]  # (이름, T, C)
n = len(tasks)
u = sum(c / t for _, t, c in tasks)
ll_bound = n * (2 ** (1 / n) - 1)
print(f"태스크 수 n={n}, CPU 이용률 U={u:.3f}, Liu-Layland 상한={ll_bound:.3f}")
print("충분조건 판정:", "RMS 보장" if u <= ll_bound else "추가 응답 시간 분석 필요")
\`\`\`

\`\`\`output
태스크 수 n=3, CPU 이용률 U=0.650, Liu-Layland 상한=0.780
충분조건 판정: RMS 보장
\`\`\`

실습 탭의 브라우저 실험에서 우선순위 상속을 끄고 켤 때 High 태스크 완료 시각이 어떻게 바뀌는지 직접 확인한 뒤, [[lesson:watchdog-power-reliability]]에서 시스템 멈춤 복구와 저전력 설계를 학습한다.
`,
  experiment: {
    title: "우선순위 역전과 뮤텍스 우선순위 상속 타임라인",
    diagram: "emb-rtos-schedule",
    instructions: md`
1. 우선순위 상속 \`끄기\`, L 임계 구역 3 ms, M 실행 시간 4 ms, H 마감 시한 8 ms에서 우선순위 역전 지연(ms)과 H 완료 시각, 마감 시한 판정을 기록하십시오.
2. 다른 조건은 그대로 두고 우선순위 상속만 \`켜기\`로 바꾸십시오. M과 L의 실행 순서가 어떻게 바뀌고 H 완료 시각이 몇 ms 앞당겨지는지 비교하십시오.
3. 우선순위 상속을 켠 상태에서 M 실행 시간을 2 ms에서 6 ms로 늘려 보십시오. H의 완료 시각이 M의 길이에 영향을 받는지 확인하십시오.
`,
    expected: md`
- 우선순위 상속을 끄면 t=2~6 구간 4 ms 동안 M이 L을 선점해 우선순위 역전이 발생하고, H는 t=10 ms에 완료되어 마감 시한 8 ms를 초과한다.
- 우선순위 상속을 켜면 t=2~4 구간에 L이 H 우선순위를 상속받아 M보다 먼저 임계 구역을 마친다. 우선순위 역전 지연은 0 ms가 되고 H는 t=6 ms에 완료되어 마감 시한을 충족한다.
- 우선순위 상속이 켜져 있으면 M이 6 ms로 늘어나도 H가 끝난 뒤(t=6 이후)에 M이 실행되므로 H의 완료 시각은 6 ms로 일정하다.
`,
  },
  exercises,
  checks: [
    {
      key: "c1",
      question: "독립적인 주기 태스크 3개가 $(T, C) = (10, 2), (25, 5), (50, 10)$으로 주어졌다. 총 CPU 이용률 $U$와 Liu-Layland 상한($0.780$)에 따른 RMS 판정은?",
      choices: [
        "$U = 0.600 \\le 0.780$이므로 RMS로 모든 마감 시한이 보장된다.",
        "$U = 0.850 > 0.780$이므로 RMS로는 스케줄링이 불가능하다.",
        "$U = 0.400 \\le 0.780$이므로 유휴 시간이 전혀 남지 않는다.",
        "$U = 1.000$이므로 주기 50인 태스크에 가장 높은 우선순위를 주어야 한다.",
      ],
      answer: 0,
      explanation: "이용률은 $2/10 + 5/25 + 10/50 = 0.2 + 0.2 + 0.2 = 0.600$이며 3개 태스크의 Liu-Layland 상한 $0.780$ 이하이므로 RMS(주기가 짧은 순으로 높은 우선순위)로 스케줄링 가능성이 보장된다.",
    },
    {
      key: "c2",
      question: "공유 I2C 버스를 보호하기 위해 이진 세마포어 대신 뮤텍스(Mutex)를 선택해야 하는 가장 직접적인 이유는?",
      choices: [
        "뮤텍스는 인터럽트 서비스 루틴(ISR) 내부에서도 무한 블로킹 대기를 지원하기 때문이다.",
        "뮤텍스는 소유권과 우선순위 상속으로 역전 지연을 제한하기 때문이다.",
        "이진 세마포어는 단일 코어 Cortex-M MCU에서 커널이 컴파일을 허용하지 않기 때문이다.",
        "뮤텍스는 잠금 획득과 동시에 CPU 시스템 클록 주파수를 자동으로 2배 높여 주기 때문이다.",
      ],
      answer: 1,
      explanation: "FreeRTOS 등 RTOS의 뮤텍스는 잠금을 잡은 태스크가 더 높은 우선순위 태스크를 막을 때 임시로 우선순위를 상속해 중간 우선순위 태스크의 선점을 막는다. 이진 세마포어는 이벤트 알림용이며 우선순위 상속이 없고, ISR 안에서는 블로킹 대기를 쓰지 않는다.",
    },
    {
      key: "c3",
      question: "우선순위 $H > M > L$인 세 태스크에서 L이 뮤텍스를 점유 중이고 H가 그 뮤텍스를 기다리며 Blocked 상태에 있다. 우선순위 상속이 켜져 있을 때 M이 Ready 상태가 되면 커널이 선택하는 태스크는?",
      choices: [
        "원래 고정 우선순위가 L보다 높게 배정된 M이 L을 선점해 실행된다.",
        "뮤텍스 반납을 기다리던 H가 잠금 없이 임계 구역으로 즉시 진입해 실행된다.",
        "H의 우선순위를 임시 상속받은 L이 계속 실행된다.",
        "교착 상태를 막기 위해 세 태스크가 모두 정지되고 Idle 태스크가 실행된다.",
      ],
      answer: 2,
      explanation: "우선순위 상속에 의해 L의 유효 우선순위가 H 수준으로 올라가므로 M보다 높다. 따라서 M은 L을 선점하지 못하고, L이 임계 구역을 끝내고 뮤텍스를 반납하는 즉시 H가 실행된다.",
    },
    {
      key: "c4",
      question: "주기 태스크 2개의 이용률 합이 $U = 0.90$으로 2태스크 Liu-Layland 상한($0.828$)을 넘었다. 이 시스템에 대한 정확한 판단은?",
      choices: [
        "상한을 넘었으므로 어떤 주기 조합을 쓰더라도 RMS 마감 시한을 반드시 놓친다.",
        "이용률이 1보다 작으므로 어떤 주기 조합이든 RMS 마감 시한이 항상 지켜진다.",
        "뮤텍스 우선순위 상속을 활성화하면 전체 CPU 이용률이 0.828 이하로 자동 감소한다.",
        "충분조건을 넘었을 뿐이므로 응답 시간 분석(RTA)으로 가능성을 다시 확인한다.",
      ],
      answer: 3,
      explanation: "Liu-Layland 경계는 충분조건이므로 $0.828 < U \\le 1$ 구간에서는 주기 배수 관계에 따라 스케줄링 가능할 수도, 불가능할 수도 있다. 따라서 RTA로 정밀 판정해야 하며, 우선순위 상속은 CPU 이용률을 줄이지 않는다.",
    },
  ],
  references: [
    {
      title: "FreeRTOS · Mutexes and Priority Inheritance",
      url: "https://www.freertos.org/Documentation/02-Kernel/02-Kernel-features/02-Queues-mutexes-and-semaphores/04-Mutexes",
      note: "FreeRTOS 뮤텍스, 이진 세마포어와의 차이, 우선순위 상속 동작 문서 (영문)",
    },
    {
      title: "Lee & Seshia · Introduction to Embedded Systems (Ch. 12 Multitasking)",
      url: "https://ptolemy.berkeley.edu/books/leeseshia/",
      note: "RMS, Liu-Layland 경계, 우선순위 역전과 Mars Pathfinder 사례 분석 (영문)",
    },
  ],
});
