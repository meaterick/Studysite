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
  summary: "경쟁 상태를 재현해 잠금·세마포어·조건 변수로 막고, 잠금이 여러 개일 때 생기는 교착 상태를 예방한다.",
  anchor: md`
좌석이 하나 남은 공연의 예매 서버에서 표가 두 장 팔렸다. 잠금을 넣자 결과는 맞지만 처리량이 떨어졌고, 계좌 이체 기능을 더한 날부터는 서버가 가끔 오류도 없이 멈춘다. 경쟁이 생기는 실행 순서를 찾고, 임계 구역을 정하고, 잠금을 얻는 순서를 고쳐 세 문제를 모두 해결한다.
`,
  objectives: [
    "공유 변수의 갱신이 섞이는 순서를 열거해 경쟁 상태를 재현하고 임계 구역의 범위를 정한다.",
    "원자적 명령으로 잠금을 구현하고, 임계 구역의 길이에 따라 스핀락과 뮤텍스를 고른다.",
    "세마포어와 조건 변수로 크기가 정해진 버퍼를 보호하고, 깨어난 뒤 조건을 다시 확인한다.",
    "교착 상태의 네 조건을 진단하고, 잠금 순서와 은행원 알고리즘으로 막는다.",
  ],
  checkpoint: "모든 실행 순서로 경쟁 상태를 찾는 함수, 스핀락과 CAS 덧셈, 유한 버퍼, 은행원 알고리즘을 구현해 자동 테스트를 모두 통과했다.",
  lessons: [raceConditionsCriticalSection, locksMutexSpinlock, semaphoresConditionVariables, deadlockBankers, readersWritersLock],
  recall: [
    { prompt: "`counter++`가 나뉘는 세 단계를 쓰고, 갱신 하나가 사라지는 실행 순서를 표로 그리라." },
    { prompt: "스핀락과 뮤텍스가 기다리는 방법의 차이를 쓰고, 각각 유리한 조건을 하나씩 쓰라." },
    { prompt: "크기가 정해진 버퍼에 쓰는 세마포어 세 개의 이름과 초깃값, 생산자가 부르는 순서를 쓰라." },
    { prompt: "조건 변수의 `wait`를 `while` 안에 두는 까닭을 실행 순서로 설명하라." },
    { prompt: "교착 상태의 네 조건과, 조건마다 깨는 방법을 하나씩 쓰라." },
  ],
});
