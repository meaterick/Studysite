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
  summary: "실행 중인 프로그램인 프로세스와 그 안에서 코드를 실행하는 단위인 스레드를 배워, 프로그램이 느린 원인을 찾고 CPU를 충분히 쓰도록 고친다.",
  anchor: md`
이미지 1,000장을 내려받아 크기를 줄이는 서버가 있다. 이 서버의 CPU에는 명령을 따로 실행하는 장치인 코어가 8개 있지만, 한 코어 분량만 쓰인다. 실행 중인 프로그램의 목록을 출력하는 명령 \`ps\`를 입력하면 좀비 프로세스가 수백 개 보인다. 좀비 프로세스는 실행이 끝났는데도 운영체제에 기록이 남아 있는 프로그램이다.

이 모듈에서는 프로그램이 계산하는 중인지 기다리는 중인지 확인해 느린 원인을 찾고, 좀비 프로세스가 쌓이는 코드를 고친다. 그다음 이미지를 처리하는 작업을 몇 개로 나누어 동시에 실행할지 정한다.
`,
  objectives: [
    "프로세스가 쓰는 메모리의 구역과 PCB(커널이 프로세스마다 정보를 기록하는 자료구조)의 내용을 설명한다. 프로세스의 다섯 상태가 어떤 사건으로 바뀌는지 추적한다.",
    "프로세스가 상태마다 보낸 시간과 리눅스 명령의 출력을 보고, 느린 원인이 CPU 부족인지 입출력 대기인지 판단한다. 문맥 교환(CPU가 실행하는 프로세스를 바꾸는 일)에 쓰이는 시간의 비율을 계산한다.",
    "fork(프로세스를 복제하는 호출), exec(실행할 프로그램을 바꾸는 호출), wait(자식 프로세스의 종료를 기다리는 호출)를 구분한다. fork로 생기는 프로세스의 수를 구하고, 좀비 프로세스와 고아 프로세스(부모가 먼저 종료된 프로세스)가 생기는 원인을 찾는다.",
    "한 프로세스의 스레드들이 공유하는 메모리와 따로 쓰는 메모리를 구분한다. 암달의 법칙(코어 수에 따른 속도 향상을 구하는 식)으로 코어를 늘릴 때의 한계를 계산한다. GIL(Python 코드를 한 번에 스레드 하나만 실행하게 하는 제한)을 근거로 스레드와 프로세스 가운데 하나를 선택하고 그 수를 정한다.",
  ],
  checkpoint: "상태 기록에서 병목(전체 속도를 떨어뜨리는 부분)을 찾는 함수, fork로 생기는 프로세스와 출력을 추적하는 프로그램, 작업을 여러 스레드나 프로세스에 나누는 함수를 구현했다. 실습의 자동 테스트를 모두 통과했다.",
  lessons: [processStatesContextSwitch, processCreationForkExec, threadsParallelSpeedup, linuxProcessObservation],
  recall: [
    { prompt: "프로세스의 다섯 상태를 그림으로 그리고, 바뀔 수 있는 상태 사이를 화살표로 이으라. 화살표마다 그 변화를 일으키는 사건을 쓰라." },
    { prompt: "문맥 교환을 할 때 커널이 저장하는 정보를 쓰라. 할당 시간이 $q$이고 문맥 교환 한 번에 걸리는 시간이 $s$일 때, 문맥 교환이 CPU 시간에서 차지하는 비율을 구하는 식을 쓰라." },
    { prompt: "셸이 명령 하나를 실행할 때 fork, exec, wait가 호출되는 순서를 쓰라. 각각을 부모와 자식 가운데 어느 프로세스가 호출하는지, 호출한 결과가 무엇인지 함께 쓰라." },
    { prompt: "좀비 프로세스와 고아 프로세스가 생기는 원인의 차이를 쓰라. 좀비 프로세스가 쌓일 때 부모와 자식 가운데 어느 쪽의 코드를 어떻게 고쳐야 하는지 쓰라." },
    { prompt: "전체 실행 시간의 90%를 여러 코어에 나누어 실행할 수 있는 프로그램이 있다. 암달의 법칙으로 코어 4개를 쓸 때의 속도 향상과, 코어를 계속 늘려도 넘을 수 없는 상한을 구하라." },
  ],
});
