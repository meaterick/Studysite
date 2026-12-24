import { defineModule, md } from "../../kit";
import osRoleResources from "./os-role-resources";
import kernelModeSystemCalls from "./kernel-mode-system-calls";
import interruptsTimerPreemption from "./interrupts-timer-preemption";

export default defineModule({
  slug: "os-foundations",
  track: "os",
  order: 1,
  title: "운영체제의 구조와 시스템 콜",
  summary: "운영체제의 역할에서 출발해 커널 모드와 시스템 콜, 인터럽트와 타이머로 커널이 CPU를 넘겨받는 과정을 익힌다.",
  anchor: md`
로그 파일을 한 글자씩 읽는 프로그램이 1 MiB를 읽는 데 0.3초가 걸린다. 그 옆에서는 무한 반복에 빠진 프로그램이 CPU를 쓰고 있는데도 다른 프로그램은 계속 움직인다. 읽는 속도를 천 배 넘게 높이는 방법을 시스템 콜 횟수로 설명하고, 컴퓨터가 멈추지 않는 이유를 타이머 인터럽트로 설명한다.
`,
  objectives: [
    "운영체제의 추상화와 자원 관리를 구분하고, 다중 프로그래밍의 CPU 이용률을 계산한다.",
    "사용자 모드와 커널 모드를 구분하고, 시스템 콜 한 번의 진행 순서와 반환값·오류 번호를 해석한다.",
    "버퍼 크기에 따른 시스템 콜 횟수와 비용을 계산해 느린 입출력 코드를 고친다.",
    "시스템 콜·예외·인터럽트를 구분하고, 타이머 인터럽트로 프로그램이 번갈아 실행되는 과정을 추적한다.",
  ],
  checkpoint: "시스템 콜 표를 가진 작은 커널과 타이머로 번갈아 실행하는 시뮬레이터를 구현해 자동 테스트를 모두 통과했다.",
  lessons: [osRoleResources, kernelModeSystemCalls, interruptsTimerPreemption],
  recall: [
    { prompt: "운영체제의 두 역할을 쓰고, 각각의 예를 CPU·메모리·저장 장치에서 하나씩 들라." },
    { prompt: "I/O 대기 비율이 $p$인 프로그램 $n$개의 CPU 이용률 식을 쓰고, $p = 0.8$, $n = 2$일 때의 값을 구하라." },
    { prompt: "사용자 프로그램이 파일을 읽을 때 사용자 모드와 커널 모드가 바뀌는 순서를 처음부터 끝까지 쓰라." },
    { prompt: "버퍼를 쓰면 시스템 콜 횟수가 줄어드는 까닭을 쓰고, 쓰기 버퍼 때문에 데이터를 잃을 수 있는 경우를 설명하라." },
    { prompt: "시스템 콜, 예외, 인터럽트를 구분하고, 무한 반복 프로그램에게서 CPU를 되찾는 과정을 쓰라." },
  ],
});
