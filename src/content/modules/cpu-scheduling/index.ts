import { defineModule, md } from "../../kit";
import schedulingMetricsSjf from "./scheduling-metrics-sjf";
import roundRobinPriority from "./round-robin-priority";
import mlfqScheduler from "./mlfq-scheduler";
import linuxFairScheduling from "./linux-fair-scheduling";

export default defineModule({
  slug: "cpu-scheduling",
  track: "os",
  order: 3,
  title: "CPU 스케줄링",
  summary: "준비 상태의 작업 가운데 누구를 언제까지 실행할지 정하는 방법을 배우고, 반환·대기·응답 시간으로 비교한다.",
  anchor: md`
한 서버에서 3초면 끝나는 요청들과 24초짜리 보고서 작업이 함께 실행된다. 도착한 순서대로 처리하니 짧은 요청의 평균 대기가 17초까지 늘었고, 급한 요청을 먼저 처리하니 보고서가 끝나지 않는다. 실행 순서를 그려 평균 시간을 계산하고, 응답이 빠르면서 아무도 굶지 않는 방법을 고른다.
`,
  objectives: [
    "반환·대기·응답 시간을 실행 구간에서 계산하고 FCFS·SJF·SRTF를 비교한다.",
    "할당 시간과 문맥 교환 비용의 균형을 계산해 라운드 로빈의 할당 시간을 정한다.",
    "우선순위 스케줄링에서 기아가 생기는 조건을 찾고 에이징으로 해결한다.",
    "MLFQ의 다섯 규칙으로 큐 이동을 추적하고 규칙마다 막으려는 문제를 설명한다.",
  ],
  checkpoint: "SRTF, 도착 시각이 다른 라운드 로빈, MLFQ 시뮬레이터를 구현해 자동 테스트를 모두 통과했다.",
  lessons: [schedulingMetricsSjf, roundRobinPriority, mlfqScheduler, linuxFairScheduling],
  recall: [
    { prompt: "반환 시간, 대기 시간, 응답 시간의 계산식을 각각 쓰라." },
    { prompt: "실행 시간이 24, 3, 3초인 작업이 동시에 도착했을 때 FCFS와 SJF의 평균 대기 시간을 구하라." },
    { prompt: "라운드 로빈에서 할당 시간을 줄일 때 좋아지는 것과 나빠지는 것을 하나씩 쓰라." },
    { prompt: "기아가 무엇인지, 에이징이 이를 어떻게 막는지 쓰라." },
    { prompt: "MLFQ의 다섯 규칙을 쓰고, 규칙마다 막으려는 문제를 짝지으라." },
  ],
});
