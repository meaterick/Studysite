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
  summary: "실행을 기다리는 작업이 여러 개일 때 CPU가 어떤 작업을 얼마 동안 실행할지 정하는 방법을 배우고, 작업마다 기다린 시간과 끝나기까지 걸린 시간을 계산해 비교한다.",
  anchor: md`
한 서버에 실행하는 데 24초가 걸리는 보고서 작업 하나와 3초가 걸리는 요청 두 개가 함께 도착했다. 보고서부터 차례로 처리하자 세 작업이 실행을 기다린 시간은 평균 17초였다. 급한 요청을 항상 먼저 처리하도록 바꾸자, 요청이 계속 도착하는 동안 보고서 작업은 한 번도 실행되지 않았다.

이 모듈에서는 작업의 실행 순서를 표로 작성해 평균 시간을 계산한다. 그 결과를 비교해, 짧은 요청에 빨리 응답하면서 오래 걸리는 작업도 끝낼 수 있는 방법을 선택한다.
`,
  objectives: [
    "반환 시간(도착부터 완료까지), 대기 시간(실행을 기다린 시간의 합), 응답 시간(도착부터 첫 실행까지)을 계산한다. 이 값으로 FCFS(도착한 순서대로), SJF(실행 시간이 짧은 작업부터), SRTF(남은 시간이 짧은 작업부터)를 비교한다.",
    "라운드 로빈(작업들을 번갈아 실행하는 방법)에서 할당 시간(한 번에 실행되는 최대 시간)에 따라 달라지는 응답 시간과 문맥 교환 횟수를 계산하고, 알맞은 할당 시간을 정한다.",
    "우선순위 스케줄링에서 기아 상태(우선순위가 낮은 작업이 계속 실행되지 못하는 상태)가 생기는 조건을 찾고, 에이징(오래 기다린 작업의 우선순위를 높이는 방법)으로 해결한다.",
    "MLFQ(우선순위가 다른 큐 여러 개로 작업을 관리하는 방법)의 다섯 규칙에 따라 작업이 이동하는 큐를 구하고, 규칙마다 해결하는 문제를 설명한다. 리눅스에서 nice 값(작업이 CPU 시간을 얼마나 받을지 정하는 수)에 따라 작업이 받는 CPU 시간의 비율을 계산한다.",
  ],
  checkpoint: "작업의 실행 순서를 계산하는 시뮬레이터를 SRTF, 작업마다 도착 시간이 다른 라운드 로빈, MLFQ로 하나씩 구현했다. 실습의 자동 테스트를 모두 통과했다.",
  lessons: [schedulingMetricsSjf, roundRobinPriority, mlfqScheduler, linuxFairScheduling],
  recall: [
    { prompt: "작업의 도착 시간, 첫 실행 시각, 완료 시각, 실행 시간을 사용해 반환 시간, 대기 시간, 응답 시간을 구하는 식을 각각 쓰라." },
    { prompt: "실행 시간이 24초, 3초, 3초인 세 작업이 모두 시각 0에 도착했다. FCFS는 여기에 쓴 순서대로 실행한다. FCFS와 SJF의 평균 대기 시간을 각각 구하라." },
    { prompt: "라운드 로빈에서 할당 시간을 줄일 때 좋아지는 점과 나빠지는 점을 하나씩 쓰라." },
    { prompt: "우선순위 스케줄링에서 기아 상태가 무엇인지 쓰고, 에이징을 적용하면 기아 상태가 생기지 않는 이유를 설명하라." },
    { prompt: "MLFQ의 다섯 규칙을 차례로 쓰고, 규칙마다 해결하는 문제를 하나씩 쓰라." },
  ],
});
