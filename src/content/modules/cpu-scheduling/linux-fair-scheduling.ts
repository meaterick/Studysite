import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/linux-fair-scheduling";

export default defineLesson({
  id: "linux-fair-scheduling",
  title: "리눅스의 공정 스케줄링: vruntime, nice와 여러 코어",
  tier: "advanced",
  requires: ["mlfq-scheduler"],
  goal: "가중치와 가상 실행 시간으로 작업별 CPU 몫을 계산하고, nice 값과 코어 배치를 바꾸었을 때의 결과를 예측한다.",
  why: "서버에서 백업이나 빌드를 돌리면서 서비스를 느리게 하지 않으려면 `nice`와 `taskset`을 쓴다. 값을 얼마로 바꾸면 몫이 몇 %가 되는지 알아야 감으로 고르지 않는다.",
  body: md`
### 공정하다는 것의 정의

리눅스는 일반 작업에 우선순위 큐 대신 **공정 스케줄링(fair scheduling)**을 쓴다. 준비된 작업들이 정해진 비율대로 CPU 시간을 나누어 갖는 것이 목표다. 작업이 $n$개이고 비율이 모두 같으면 각자 $1/n$씩 받는다.

비율은 **가중치(weight)**로 정한다. 작업 $i$의 몫은 준비된 작업들의 가중치 합에서 자기 가중치가 차지하는 비율이다.

\`\`\`math
\text{몫}_i = \frac{w_i}{\sum_j w_j}
\`\`\`

가중치는 **nice 값**에서 나온다. nice는 -20부터 19까지이고, 클수록 남에게 CPU를 양보한다. 커널에 적혀 있는 표의 일부는 다음과 같다.

| nice | -5 | 0 | 1 | 5 | 10 | 19 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 가중치 | 3121 | 1024 | 820 | 335 | 110 | 15 |

한 단계마다 약 1.25배씩 차이 난다. nice 0과 nice 1인 작업이 다투면 $1024 : 820 \approx 55.5\% : 44.5\%$다.

### vruntime: 가중치로 나눈 실행 시간

작업마다 실행한 시간을 가중치로 나누어 적은 값을 **가상 실행 시간(vruntime)**이라 한다.

\`\`\`math
\text{vruntime} \mathrel{+}= \text{실행한 시간} \times \frac{1024}{w}
\`\`\`

가중치가 작은 작업은 같은 시간을 실행해도 vruntime이 빨리 는다. 스케줄러는 **vruntime이 가장 작은 작업**, 곧 자기 몫에 비해 가장 적게 받은 작업을 고른다. 이 규칙만으로 비율이 저절로 맞는다.

\`\`\`python
weight = {"A(nice 0)": 1024, "B(nice 5)": 335}
vruntime = dict.fromkeys(weight, 0.0)
ran = dict.fromkeys(weight, 0)

for _ in range(1000):                              # 3 ms씩 1,000번 고른다
    name = min(vruntime, key=vruntime.get)         # vruntime이 가장 작은 작업
    ran[name] += 3
    vruntime[name] += 3 * 1024 / weight[name]

for name in weight:
    print(f"{name}: {ran[name]:>5} ms ({ran[name] / 3000:.1%})")
\`\`\`

\`\`\`output
A(nice 0):  2259 ms (75.3%)
B(nice 5):   741 ms (24.7%)
\`\`\`

계산값은 $1024 / (1024 + 335) = 75.3\%$다. 실제 리눅스에서도 확인할 수 있다. 무한 반복 프로그램 두 개를 nice 0과 nice 5로 한 코어에 묶어 3.5초 동안 실행했더니, CPU 시간이 2.63초와 0.86초로 75.4%와 24.6%였다.

\`\`\`bash
taskset -c 0 python3 -c "while True: pass" &            # 0번 코어에서만 실행한다
nice -n 5 taskset -c 0 python3 -c "while True: pass" &
ps -o pid,ni,time,pcpu,comm -C python3
\`\`\`

:::warn 흔한 오해: nice 값을 낮추면 프로그램이 항상 빨라진다
nice는 CPU를 **두고 다툴 때의 비율**만 바꾼다. 혼자 실행되면 nice 19인 프로그램도 CPU를 100% 쓴다. 디스크나 네트워크를 기다리는 프로그램도 CPU가 모자란 것이 아니므로 달라지지 않는다. 몫은 절댓값이 아니라 함께 실행되는 작업에 따라 정해진다.
:::

### 자다 깬 작업의 vruntime

vruntime은 실행할 때만 늘어난다. 10초 동안 I/O를 기다린 작업은 계속 실행된 작업보다 10초만큼 뒤처져 있다. 그대로 두면 깨어난 뒤 10초 동안 CPU를 독차지한다. 그래서 커널은 깨어난 작업의 vruntime을 지금 실행 중인 작업들의 값 근처로 옮긴다. 오래 기다린 작업이 먼저 실행되는 이점은 남기되, 밀린 몫을 한꺼번에 받지는 못하게 한다.

### EEVDF: 언제 실행할지까지 정한다

리눅스 6.6부터는 고르는 방법이 **EEVDF(earliest eligible virtual deadline first)**로 바뀌었다. 몫을 나누는 원리는 같고, 고르는 단계가 둘이 되었다.

1. 자기 몫보다 많이 받은 작업은 후보에서 뺀다. 남은 작업을 자격이 있는(eligible) 작업이라 한다.
2. 후보 가운데 **가상 마감 시각(virtual deadline)**이 가장 이른 작업을 고른다. 마감 시각은 자격을 얻은 가상 시각에, 한 번에 요청한 시간을 가중치로 나눈 값을 더한 것이다.

한 번에 짧게 쓰겠다고 한 작업은 마감이 일찍 와서 먼저 실행된다. 대신 그만큼 짧게 쓰므로 전체 몫은 늘지 않는다. 소리를 재생하는 프로그램처럼 조금씩 자주 실행되어야 하는 작업의 지연을 줄이면서 공정함을 지킨다.

### 코어가 여러 개일 때

코어마다 준비 큐를 따로 둔다. 큐 하나를 모든 코어가 함께 쓰면 큐를 잠그느라 서로 기다리기 때문이다. 큐가 나뉘면 어떤 코어에는 작업이 몰리고 어떤 코어는 놀 수 있으므로, 커널은 주기적으로 작업을 옮긴다. 이를 **부하 균형(load balancing)**이라 한다.

옮기는 데에는 비용이 있다. 작업이 쓰던 데이터가 이전 코어의 캐시에 남아 있어, 새 코어에서는 메모리에서 다시 읽어야 한다. 그래서 스케줄러는 되도록 같은 코어에서 이어 실행한다. 이런 성질을 **캐시 친화성(cache affinity)**이라 한다.

| 하려는 일 | 명령 | 효과 |
| --- | --- | --- |
| 백업이 서비스에 양보하게 하기 | \`nice -n 19 ./backup.sh\` | CPU를 다툴 때 1~2%만 받는다 |
| 지연에 민감한 프로그램의 코어 고정 | \`taskset -c 2,3 ./server\` | 2번과 3번 코어에서만 실행된다 |
| 실행 중인 작업의 양보 정도 바꾸기 | \`renice -n 10 -p 4210\` | 가중치가 110으로 바뀐다 |

마감을 반드시 지켜야 하는 작업은 공정함과 다른 기준이 필요하다. 리눅스에는 일반 작업보다 먼저 실행되는 실시간 정책(\`SCHED_FIFO\`, \`SCHED_DEADLINE\`)이 있으며, 원리는 [[lesson:realtime-scheduling-sync]]에서 배운다.
`,
  exercises,
  checks: [
    {
      key: "c1",
      question: "한 코어에서 nice 0(가중치 1024)인 작업 두 개와 nice 5(가중치 335)인 작업 하나가 쉬지 않고 계산한다. nice 5인 작업의 몫은?",
      choices: ["약 25%", "약 33%", "약 14%", "약 5%"],
      answer: 2,
      explanation: "$335 / (1024 + 1024 + 335) \\approx 14.1\\%$다. 25%는 nice 0인 작업이 하나일 때의 값이고, 33%는 가중치가 모두 같을 때의 값이다. 몫은 함께 실행되는 작업에 따라 달라진다.",
    },
    {
      key: "c2",
      question: "아무 일도 없는 서버에서 `nice -n 19`로 압축 작업 하나를 실행했다. CPU를 얼마나 쓰는가?",
      choices: [
        "가중치가 15이므로 한 코어의 약 1.5%만 쓴다.",
        "다투는 작업이 없으므로 한 코어를 거의 다 쓴다.",
        "다른 작업이 시작될 때까지 전혀 실행되지 않는다.",
        "nice 0일 때의 절반인 50%만 쓴다.",
      ],
      answer: 1,
      explanation: "몫은 준비된 작업들의 가중치 합에 대한 비율이다. 혼자뿐이면 $15/15 = 100\\%$다. nice 값은 다른 작업이 함께 준비 상태일 때만 효과가 있다.",
    },
    {
      key: "c3",
      question: "EEVDF에서 가중치가 같은 두 작업 가운데 한 번에 요청하는 시간이 더 짧은 작업에 일어나는 일은?",
      choices: [
        "가상 마감이 일찍 와서 먼저 실행되지만 전체 몫은 그대로다.",
        "가상 마감이 일찍 와서 전체 몫이 두 배로 늘어난다.",
        "한 번에 쓰는 시간이 짧으므로 전체 몫도 그만큼 줄어든다.",
        "자격이 없는 작업으로 분류되어 후보에서 빠진다.",
      ],
      answer: 0,
      explanation: "마감 시각이 요청 시간을 가중치로 나눈 값에 따라 정해지므로 짧게 요청할수록 일찍 실행된다. 대신 짧게 쓰고 다시 기다리므로 몫은 가중치대로 유지된다. 자격은 자기 몫보다 많이 받았는지로 정한다.",
    },
  ],
  references: [
    {
      title: "Linux 커널 문서 · EEVDF Scheduler",
      url: "https://docs.kernel.org/scheduler/sched-eevdf.html",
      note: "자격, 가상 마감 시각과 뒤처진 양의 처리 (영문)",
    },
    {
      title: "Linux 커널 문서 · CFS Scheduler",
      url: "https://docs.kernel.org/scheduler/sched-design-CFS.html",
      note: "vruntime을 처음 도입한 스케줄러의 설계 (영문)",
    },
    {
      title: "OSTEP · Multiprocessor Scheduling",
      url: "https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched-multi.pdf",
      note: "캐시 친화성과 부하 균형 (영문)",
    },
  ],
});
