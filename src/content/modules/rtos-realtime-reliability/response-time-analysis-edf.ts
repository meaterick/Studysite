import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/response-time-analysis-edf";

export default defineLesson({
  id: "response-time-analysis-edf",
  title: "응답 시간 분석과 EDF 스케줄링",
  tier: "advanced",
  requires: ["realtime-scheduling-sync"],
  goal: "블로킹 시간을 포함한 응답 시간 분석(RTA) 점화식을 직접 반복 계산해 마감 시한 충족 여부를 판별하고, RMS와 EDF의 과부하 특성을 대조한다.",
  why: "Liu-Layland 상한(약 69.3%)을 넘기는 고이용률 시스템에서도 정확한 최악 응답 시간을 증명해야 하드웨어 원가와 실시간 안전성을 함께 확보할 수 있다.",
  body: md`
### Liu-Layland 상한의 한계와 정확한 응답 시간 분석(RTA)

[[lesson:realtime-scheduling-sync]]에서 본 Liu-Layland 조건 $U \le n(2^{1/n}-1)$은 보수적인 충분조건이다. 이용률이 $0.85$인 3태스크 시스템도 실제 최악 응답 시간이 마감 시한 이하라면 안전하게 동작할 수 있다.

Joseph과 Pandya(1986)의 **응답 시간 분석(RTA, Response Time Analysis)**은 모든 태스크가 동시에 도착하는 최악 상황(임계 순간, critical instant)을 가정한다. 이 조건에서 태스크 $\tau_i$의 정확한 최악 응답 시간 $R_i$를 고정점 반복으로 구한다. 자신보다 우선순위가 높은 태스크 집합을 $hp(i)$, 우선순위 상속으로 인해 낮은 우선순위 태스크의 임계 구역에 막히는 최대 블로킹 시간을 $B_i$라 하면 점화식은 다음과 같다.

\`\`\`math
R_i^{(0)} = C_i + B_i, \qquad R_i^{(k+1)} = C_i + B_i + \sum_{j \in hp(i)} \left\lceil \frac{R_i^{(k)}}{T_j} \right\rceil C_j
\`\`\`

반복은 두 조건 중 하나에서 끝난다.

- $R_i^{(k+1)} = R_i^{(k)} \le D_i$: 고정점에 수렴했으며 태스크 $\tau_i$는 마감 시한을 **충족**한다.
- $R_i^{(k+1)} > D_i$: 태스크 $\tau_i$가 마감 시한을 **초과**하므로 스케줄링이 불가능하다.

### 작은 숫자로 RTA 반복 계산 따라가기

우선순위 순서가 $\tau_1 > \tau_2 > \tau_3$이고 블로킹 시간 $B_i = 0$인 세 태스크가 주어졌다고 하자.
$\tau_1: (T=4, C=1)$, $\tau_2: (T=5, C=2)$, $\tau_3: (T=20, C=4)$. 총 이용률은 $U = 0.25 + 0.40 + 0.20 = 0.85 > 0.780$이다. 가장 낮은 우선순위 $\tau_3$의 응답 시간을 단계별로 구한다.

| 반복 $k$ | $R_3^{(k)}$ | $\lceil R_3^{(k)}/4 \rceil \cdot 1$ ($\tau_1$ 간섭) | $\lceil R_3^{(k)}/5 \rceil \cdot 2$ ($\tau_2$ 간섭) | 다음 값 $R_3^{(k+1)}$ |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 4 | $1 \times 1 = 1$ | $1 \times 2 = 2$ | $4 + 1 + 2 = 7$ |
| 1 | 7 | $2 \times 1 = 2$ | $2 \times 2 = 4$ | $4 + 2 + 4 = 10$ |
| 2 | 10 | $3 \times 1 = 3$ | $2 \times 2 = 4$ | $4 + 3 + 4 = 11$ |
| 3 | 11 | $3 \times 1 = 3$ | $3 \times 2 = 6$ | $4 + 3 + 6 = 13$ |
| 4 | 13 | $4 \times 1 = 4$ | $3 \times 2 = 6$ | $4 + 4 + 6 = 14$ |
| 5 | 14 | $4 \times 1 = 4$ | $3 \times 2 = 6$ | $4 + 4 + 6 = 14$ (수렴) |

$R_3 = 14 \le D_3 = 20$으로 수렴하므로, $U = 0.85$가 Liu-Layland 상한($0.780$)을 넘겼는데도 RMS로 모든 마감 시한을 지킨다.

### 동적 우선순위 EDF와 과부하 시 거동

**EDF(Earliest Deadline First)**는 고정 우선순위 대신 **남은 절대 마감 시한이 가장 가까운 작업**에 최고 우선순위를 주는 동적 스케줄러다. $D_i = T_i$인 독립 주기 태스크에서 EDF의 스케줄링 가능 필요충분조건은 $U \le 1.0$으로 이론상 최대 효율을 낸다.

:::warn 흔한 오해: EDF가 이용률 상한이 100%이므로 모든 임베디드 제품에서 RMS보다 우수하다
과부하($U > 1$)가 순간적으로 발생했을 때 RMS는 우선순위가 가장 낮은 태스크만 예측 가능하게 마감 시한을 놓치고 핵심 고우선순위 제어 태스크는 지킨다. 반면 EDF는 마감 시한이 임박한 작업들이 연쇄적으로 밀리는 **도미노 효과(domino effect)**로 핵심 작업까지 실패할 수 있다. 이 때문에 안전 필수 항공·자동차 제어에서는 예측성이 높은 고정 우선순위(RMS + RTA)를 선호한다.
:::

아래 코드에서 위 단계표의 RTA 수렴 과정을 검증한다. 이어서 서로 소인 주기 $\tau_1(T=5, C=2)$, $\tau_2(T=7, C=4)$를 비교해 $U = 34/35 \approx 0.971 \le 1$에서 EDF는 가능하지만 RMS는 마감 시한을 초과하는 경계 사례를 확인한다.

\`\`\`python
import math

def rta(tasks):
    # tasks: 우선순위 높은 순 [(name, T, C, D, B), ...]
    results = []
    for i, (name, t, c, d, b) in enumerate(tasks):
        r = c + b
        while True:
            interference = sum(math.ceil(r / tasks[j][1]) * tasks[j][2] for j in range(i))
            nxt = c + b + interference
            if nxt > d:
                results.append((name, nxt, False))
                break
            if nxt == r:
                results.append((name, r, True))
                break
            r = nxt
    return results

case_ok = [("t1", 4, 1, 4, 0), ("t2", 5, 2, 5, 0), ("t3", 20, 4, 20, 0)]
case_edf_only = [("t1", 5, 2, 5, 0), ("t2", 7, 4, 7, 0)]
print("3태스크 (U=0.85):", rta(case_ok))
print("2태스크 (U=0.97):", rta(case_edf_only))
\`\`\`

\`\`\`output
3태스크 (U=0.85): [('t1', 1, True), ('t2', 3, True), ('t3', 14, True)]
2태스크 (U=0.97): [('t1', 2, True), ('t2', 8, False)]
\`\`\`

두 번째 사례에서 $U = 2/5 + 4/7 \approx 0.971 \le 1$이므로 EDF로는 스케줄링이 가능하다. 그러나 고정 우선순위 RMS에서는 $R_2$가 $4 \to 6 \to 8$이 되어 마감 시한 7을 1 ms 초과한다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "응답 시간 식의 올림 $\\lceil R/T \\rceil$를 정수만으로 계산한다. 두 값을 예측해 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int r = 7, t = 4;
    printf("%d %d\n", r / t, (r + t - 1) / t);
    return 0;
}
`,
      expected: "1 2",
      explanation: "C의 정수 나눗셈은 소수점 아래를 버리므로 `7 / 4`는 1이다. 나누기 전에 `t - 1`을 더하면 올림한 값 2가 된다. 버린 값을 쓰면 상위 태스크가 끼어드는 횟수를 적게 세어 응답 시간이 실제보다 짧게 나온다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "우선순위 $\\tau_1 > \\tau_2$인 두 태스크 $\\tau_1(T=5, C=2)$, $\\tau_2(T=12, C=4, B=0)$에서 $\\tau_2$의 RTA 고정점 응답 시간 $R_2$는?",
      choices: [
        "$6$",
        "$8$",
        "$10$",
        "$12$",
      ],
      answer: 1,
      explanation: "$R_2^{(0)} = 4$, $R_2^{(1)} = 4 + \\lceil 4/5 \\rceil \\cdot 2 = 6$, $R_2^{(2)} = 4 + \\lceil 6/5 \\rceil \\cdot 2 = 8$, $R_2^{(3)} = 4 + \\lceil 8/5 \\rceil \\cdot 2 = 8$로 8에서 수렴한다. $6$은 1회 반복만 하고 멈춘 오답이고, $12$는 주기 자체를 적은 오답이다.",
    },
    {
      key: "c2",
      question: "고정 우선순위 RTA 점화식에 블로킹 시간 $B_i$가 포함되는 원인은?",
      choices: [
        "저우선순위 태스크의 공유 뮤텍스 점유로 최대 $B_i$만큼 대기한다.",
        "고우선순위 태스크의 주기 $T_j$를 늘려 선점 간섭 횟수를 줄이려 한다.",
        "동적 우선순위 EDF 스케줄러의 힙 정렬 오버헤드 시간을 반영하려 한다.",
        "스택 오버플로 시 워치독 하드웨어 리셋에 걸리는 시간을 합산하려 한다.",
      ],
      answer: 0,
      explanation: "우선순위 상속을 적용해도 $\\tau_i$는 저우선순위 태스크가 공유 자원의 임계 구역을 마칠 때까지 최대 $B_i$만큼 블로킹될 수 있으므로 최악 응답 시간에 더해야 한다. EDF 정렬이나 워치독 리셋 시간과는 다르다.",
    },
    {
      key: "c3",
      question: "단일 코어에서 $U = 1.05$의 일시적 과부하가 발생했을 때, 안전 필수 제어 시스템이 EDF보다 고정 우선순위(RMS)를 선호하는 이유는?",
      choices: [
        "RMS는 $U > 1.0$인 과부하 구간에서도 모든 태스크의 마감 시한을 100% 보장하기 때문이다.",
        "EDF는 과부하가 감지되면 모든 태스크의 주기 $T_i$를 2배로 자동 연장해 버리기 때문이다.",
        "RMS는 저우선순위만 마감 초과하고 핵심 제어를 보호하지만 EDF는 연쇄 실패할 수 있다.",
        "RMS는 고정 테이블만 조회해 컨텍스트 스위칭 오버헤드가 0 클록 사이클이기 때문이다.",
      ],
      answer: 2,
      explanation: "$U > 1$에서는 어떤 단일 코어 스케줄러도 모든 마감 시한을 지킬 수 없다. RMS는 고우선순위 태스크의 응답 시간이 저우선순위 과부하와 무관해 실패 범위가 예측 가능하지만, EDF는 도미노 효과로 핵심 작업도 실패할 수 있다.",
    },
    {
      key: "c4",
      question: "태스크 $\\tau_1(T=5, C=2)$, $\\tau_2(T=7, C=4)$ 집합($D_i = T_i$)의 이용률은 $U \\approx 0.971$이고 RMS RTA 결과 $R_2 = 8 > 7$이다. 이 집합의 판정은?",
      choices: [
        "이용률이 0.828을 넘었으므로 RMS와 EDF 모두 스케줄링이 불가능하다.",
        "이용률이 1.0 이하이므로 RMS와 EDF 모두 마감 시한을 충족한다.",
        "고정 우선순위 RMS는 마감 시한을 충족하지만 EDF는 스케줄링이 불가능하다.",
        "RMS로는 불가능하지만 동적 우선순위 EDF로는 이론상 스케줄링이 가능하다.",
      ],
      answer: 3,
      explanation: "RTA에서 $R_2 = 8 > D_2 = 7$이므로 고정 우선순위 RMS로는 마감 시한을 놓친다. 반면 독립 주기 태스크($D_i = T_i$)에서 EDF 필요충분조건은 $U \\le 1.0$이므로 $U \\approx 0.971$인 이 집합은 EDF로 스케줄링이 가능하다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "고정 우선순위 시스템에서 $\\tau_1(T=6, C=2, D=6, B=0)$과 $\\tau_2(T=10, C=4, D=10, B=1)$이 주어졌을 때, $\\tau_2$의 응답 시간 분석(RTA) 반복 단계를 모두 쓰고 마감 시한 충족 여부를 판정하라.",
      answer: md`
초기값은 $R_2^{(0)} = C_2 + B_2 = 4 + 1 = 5$다.
1. $R_2^{(1)} = 4 + 1 + \lceil 5/6 \rceil \cdot 2 = 5 + 1 \cdot 2 = 7$
2. $R_2^{(2)} = 4 + 1 + \lceil 7/6 \rceil \cdot 2 = 5 + 2 \cdot 2 = 9$
3. $R_2^{(3)} = 4 + 1 + \lceil 9/6 \rceil \cdot 2 = 5 + 2 \cdot 2 = 9$ (수렴)

고정점 응답 시간은 $R_2 = 9$이며 마감 시한 $D_2 = 10$ 이하이므로($9 \le 10$) $\tau_2$는 마감 시한을 충족한다.
`,
      keyPoints: [
        "초기값 R2(0) = C2 + B2 = 5에서 시작해 5 -> 7 -> 9 -> 9의 반복 수렴 단계를 정확히 계산했다.",
        "최종 응답 시간 9가 마감 시한 10 이하이므로 스케줄링 가능함을 판정했다.",
      ],
    },
  ],
  references: [
    {
      title: "Lee & Seshia · Introduction to Embedded Systems (Ch. 12 Real-Time Scheduling)",
      url: "https://ptolemy.berkeley.edu/books/leeseshia/",
      note: "RMS, EDF, 응답 시간 분석(RTA)과 우선순위 상속·상한 프로토콜 유도 (영문)",
    },
  ],
});
