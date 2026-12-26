import { defineModule, md } from "../../kit";
import raceConditionsCriticalSection from "./race-conditions-critical-section";
import locksMutexSpinlock from "./locks-mutex-spinlock";
import semaphoresConditionVariables from "./semaphores-condition-variables";
import deadlockBankers from "./deadlock-bankers";
import readersWritersLock from "./readers-writers-lock";

export default defineModule({
  slug: "synchronization-deadlock",
  track: "os",
  order: 4,
  title: "동기화와 교착 상태",
  summary: "여러 스레드(프로그램 안에서 코드를 실행하는 단위)가 같은 데이터를 함께 고칠 때 결과가 틀리는 원인을 찾고, 결과가 항상 맞으면서 멈추지 않는 프로그램으로 고친다.",
  anchor: md`
공연 예매 서버가 두 사람의 요청을 동시에 처리하다가, 하나 남은 좌석의 표를 두 장 팔았다. 좌석 수를 고치는 코드를 한 번에 한 요청만 실행하도록 잠금(lock)을 추가하자 결과는 맞았지만, 1초에 처리하는 요청 수가 줄었다. 계좌 이체 기능을 추가한 뒤에는 서버가 오류 메시지도 없이 가끔 멈춘다.

이 모듈에서는 먼저 표가 두 장 팔리는 실행 순서를 찾는다. 그다음 잠금으로 보호할 코드의 범위를 정하고, 여러 잠금을 얻는 순서를 고쳐 세 문제를 모두 해결한다.
`,
  objectives: [
    "두 스레드의 명령이 섞여 실행되는 순서를 나열해 경쟁 상태(실행 순서에 따라 결과가 달라지는 문제)를 재현한다. 임계 구역(한 번에 스레드 하나만 실행해야 하는 코드)의 시작과 끝을 정한다.",
    "원자적 명령(실행 도중에 다른 스레드의 명령이 섞이지 않는 명령)으로 잠금을 구현한다. 임계 구역의 길이에 따라 스핀락(반복해서 확인하며 기다리는 잠금)과 뮤텍스(대기 상태로 기다리는 잠금) 가운데 하나를 선택한다. 읽는 스레드가 많으면 읽기-쓰기 잠금(읽기는 여러 스레드에, 쓰기는 한 스레드에만 허용하는 잠금)을 쓴다.",
    "세마포어(남은 자원의 수를 기록하고, 0이면 스레드를 대기시키는 도구)와 조건 변수(조건이 성립할 때까지 스레드를 대기시키는 도구)로 크기가 정해진 버퍼를 보호한다. 대기가 끝난 스레드가 조건을 다시 확인하도록 코드를 작성한다.",
    "교착 상태(스레드들이 서로가 보유한 잠금을 기다리며 모두 멈춘 상태)의 네 조건이 성립하는지 확인한다. 잠금을 얻는 순서를 통일하거나, 자원을 할당해도 안전한지 미리 계산하는 은행원 알고리즘으로 교착 상태를 막는다.",
  ],
  checkpoint: "가능한 실행 순서를 모두 확인해 경쟁 상태를 찾는 함수와 스핀락을 구현했다. CAS(값이 예상과 같을 때만 바꾸는 원자적 명령)를 사용한 덧셈, 크기가 정해진 버퍼, 은행원 알고리즘도 구현했다. 실습의 자동 테스트를 모두 통과했다.",
  lessons: [raceConditionsCriticalSection, locksMutexSpinlock, semaphoresConditionVariables, deadlockBankers, readersWritersLock],
  recall: [
    { prompt: "`counter++`를 실행할 때 거치는 세 단계를 쓰라. 두 스레드가 `counter++`를 한 번씩 실행했는데 값이 1만 늘어나는 실행 순서를 표로 작성하라." },
    { prompt: "다른 스레드가 잠금을 보유하고 있을 때 스핀락과 뮤텍스가 기다리는 방법의 차이를 쓰라. 스핀락이 유리한 조건과 뮤텍스가 유리한 조건을 하나씩 쓰라." },
    { prompt: "생산자와 소비자가 함께 쓰는, 크기가 정해진 버퍼를 세마포어 세 개로 보호한다. 세마포어마다 이름과 초깃값을 쓰고, 생산자가 값 하나를 추가할 때 세 세마포어의 연산을 호출하는 순서를 쓰라." },
    { prompt: "조건 변수의 `wait`를 `if`가 아니라 `while` 안에 두는 이유를 쓰라. `if`를 썼을 때 결과가 틀리는 실행 순서를 하나 들어 설명하라." },
    { prompt: "교착 상태가 생기는 네 조건을 쓰고, 조건마다 그 조건이 성립하지 않게 하는 방법을 하나씩 쓰라." },
  ],
});
