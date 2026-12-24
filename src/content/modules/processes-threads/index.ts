import { defineModule, md } from "../../kit";
import processStatesContextSwitch from "./process-states-context-switch";
import processCreationForkExec from "./process-creation-fork-exec";
import threadsParallelSpeedup from "./threads-parallel-speedup";
import linuxProcessObservation from "./linux-process-observation";

export default defineModule({
  slug: "processes-threads",
  track: "os",
  order: 2,
  title: "프로세스와 스레드",
  summary: "실행 중인 프로그램인 프로세스의 상태와 문맥 교환, fork·exec·wait, 메모리를 함께 쓰는 스레드와 병렬 처리의 한계를 익힌다.",
  anchor: md`
이미지 1,000장을 내려받아 크기를 줄이는 서버가 있다. 코어가 8개인데 CPU는 한 코어 분량만 쓰이고, \`ps\`에는 좀비 프로세스가 수백 개 보인다. 프로세스의 상태를 읽어 느린 원인을 찾고, 좀비가 쌓이는 코드를 고치고, 스레드와 프로세스 가운데 무엇을 몇 개 쓸지 정한다.
`,
  objectives: [
    "프로세스의 메모리 구역과 PCB의 내용을 설명하고, 다섯 상태 사이의 전이를 추적한다.",
    "상태별로 보낸 시간으로 병목이 CPU인지 I/O인지 진단하고, 문맥 교환 비용의 비율을 계산한다.",
    "fork·exec·wait의 역할을 구분하고, 생기는 프로세스 수와 좀비·고아의 원인을 찾는다.",
    "스레드가 공유하는 것을 구분하고, 암달의 법칙과 GIL을 근거로 작업자의 종류와 수를 고른다.",
  ],
  checkpoint: "상태 기록으로 병목을 찾는 함수와 fork 프로그램 추적기, 일을 나누는 함수를 구현해 자동 테스트를 모두 통과했다.",
  lessons: [processStatesContextSwitch, processCreationForkExec, threadsParallelSpeedup, linuxProcessObservation],
  recall: [
    { prompt: "프로세스의 다섯 상태를 그림으로 그리고, 화살표마다 전이를 일으키는 사건을 쓰라." },
    { prompt: "문맥 교환에서 저장하는 것을 쓰고, 할당 시간 $q$와 교환 비용 $s$로 낭비되는 비율의 식을 쓰라." },
    { prompt: "셸이 명령 하나를 실행할 때 fork, exec, wait를 부르는 순서와 각각의 결과를 쓰라." },
    { prompt: "좀비와 고아가 생기는 원인의 차이를 쓰고, 좀비가 쌓일 때 고칠 곳을 쓰라." },
    { prompt: "나눌 수 있는 비율이 90%인 프로그램을 코어 4개로 실행할 때의 속도 향상과 상한을 구하라." },
  ],
});
