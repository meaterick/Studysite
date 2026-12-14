import { defineModule, md } from "../../kit";
import superloopFsmRtos from "./superloop-fsm-rtos";
import realtimeSchedulingSync from "./realtime-scheduling-sync";
import watchdogPowerReliability from "./watchdog-power-reliability";
import responseTimeAnalysisEdf from "./response-time-analysis-edf";
import assignment from "./assignment";

export default defineModule({
  slug: "rtos-realtime-reliability",
  track: "embedded",
  order: 5,
  title: "멀티태스킹과 신뢰성: 상태 머신, RTOS와 저전력",
  summary: "슈퍼루프와 비블로킹 상태 머신에서 RTOS 선점 스케줄링·동기화로 확장하고, 실시간성 분석·워치독·저전력·디버깅으로 신뢰성을 확보한다.",
  anchor: md`
센서 수집(주기 10 ms), 모터 제어 연산(주기 20 ms), 통신 로깅(주기 100 ms)을 단일 MCU에서 동시에 수행한다. 로깅이 길어져도 제어 마감 시한을 지키고, 공유 버스 접근 시 우선순위 역전이나 무한 대기로 시스템이 멈추지 않도록 스케줄링·워치독·저전력 구조를 검증한다.
`,
  objectives: [
    "베어메탈 슈퍼루프와 비블로킹 유한 상태 머신(FSM)의 한계를 설명하고 RTOS 태스크의 4가지 상태 전이를 구분한다.",
    "고정 우선순위 선점 스케줄링(RMS)의 CPU 이용률과 Liu-Layland 조건을 계산하고, 우선순위 역전과 뮤텍스 우선순위 상속을 진단한다.",
    "워치독 타이머의 올바른 갱신 위치, SWD·HardFault 디버깅, 활성·슬립 듀티 사이클 기반 평균 전류·배터리 수명을 계산한다.",
    "응답 시간 분석(RTA) 점화식과 EDF 스케줄링 조건을 적용해 경성 실시간 시스템의 마감 시한 충족 여부를 판별한다.",
  ],
  checkpoint: "MMIO·SHT3x CRC-8·업스케일 EMA·RTA·워치독을 통합한 센서 노드 펌웨어 시뮬레이터를 구현하고 모든 자동 테스트를 통과했다.",
  lessons: [superloopFsmRtos, realtimeSchedulingSync, watchdogPowerReliability, responseTimeAnalysisEdf],
  assignment,
  recall: [
    { prompt: "RTOS를 도입하는 핵심 목적이 평균 처리량 향상이 아니라 결정적 실시간 응답인 이유를 설명하고, 태스크의 4가지 상태를 쓰라." },
    { prompt: "FreeRTOS에서 고정 주기로 센서 샘플링을 수행할 때 vTaskDelay 대신 vTaskDelayUntil을 써야 하는 이유를 설명하라." },
    { prompt: "낮은(L)·중간(M)·높은(H) 우선순위 태스크 세 개로 우선순위 역전이 발생하는 순서를 쓰고, 뮤텍스의 우선순위 상속이 이를 어떻게 줄이는지 설명하라." },
    { prompt: "워치독 타이머(WDT)를 주기적인 하드웨어 타이머 ISR 안에서 무조건 갱신하면 왜 복구 기능이 무력화되는지 쓰라." },
    { prompt: "활성 전류 20 mA(1% 시간), 슬립 전류 0.02 mA(99% 시간)로 동작하는 장치의 평균 전류를 구하고, 1000 mAh 배터리 예상 수명을 계산하라." },
  ],
});
