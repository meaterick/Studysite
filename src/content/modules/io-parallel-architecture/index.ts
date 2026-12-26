import { defineModule, md } from "../../kit";
import ioBusMemoryMapped from "./io-bus-memory-mapped";
import pollingInterruptDma from "./polling-interrupt-dma";
import parallelismFlynnSimd from "./parallelism-flynn-simd";
import multicoreCacheCoherence from "./multicore-cache-coherence";
import raidStorageReliability from "./raid-storage-reliability";
import assignment from "./assignment";

export default defineModule({
  slug: "io-parallel-architecture",
  track: "architecture",
  order: 6,
  title: "입출력과 병렬 처리",
  summary: "장치와 데이터를 주고받는 방법의 비용을 계산하고, 여러 데이터와 여러 코어를 함께 사용하는 구조에서 성능이 정해지는 원리를 배웁니다.",
  anchor: md`
앞 모듈까지는 프로세서 하나와 메모리만 다루었다. 이 모듈에서는 장치와 데이터를 주고받는 방법과, 여러 계산을 동시에 실행하는 구조를 다룬다.

먼저 장치 레지스터를 주소로 읽고 쓰는 방법을 배우고, 장치를 기다리는 세 가지 방법의 비용을 비교한다. 이어서 벡터 명령어, 다중 스레딩, 멀티코어가 병렬성을 사용하는 방법을 구분하고, 코어마다 있는 캐시의 값을 같게 유지하는 규칙을 추적한다.

모듈 과제에서는 이 분야에서 배운 내용을 연결한다. 기계어를 해독해 실행하는 시뮬레이터를 만들고, 파이프라인의 정지와 캐시 실패를 더해 프로그램의 실행 시간을 계산한다.
`,
  objectives: [
    "버스의 전송 시간과 대역폭을 계산하고 메모리 맵 입출력으로 장치를 제어한다.",
    "폴링, 인터럽트, DMA의 프로세서 시간을 비교해 장치에 알맞은 방법을 선택한다.",
    "플린의 분류로 병렬 구조를 구분하고 벡터 명령어의 효과를 계산한다.",
    "MESI 프로토콜의 상태 변화를 추적하고 거짓 공유를 찾아 해결한다.",
  ],
  checkpoint: "장치 하나와 반복문 하나를 정해, 알맞은 입출력 방법을 비용 계산으로 고르고 반복문을 벡터 명령어나 여러 코어로 나누어 실행할 때의 효과와 한계를 설명한다.",
  lessons: [
    ioBusMemoryMapped,
    pollingInterruptDma,
    parallelismFlynnSimd,
    multicoreCacheCoherence,
    raidStorageReliability,
  ],
  recall: [
    { prompt: "메모리 맵 입출력에서 출력 장치에 글자 하나를 쓰는 명령어의 순서를 쓰고, 장치 레지스터의 주소를 캐시에 저장하지 않는 이유를 설명하라." },
    { prompt: "폴링, 인터럽트, DMA에서 프로세서가 하는 일을 비교하고, 1초에 하는 횟수로 비용을 계산하는 식을 쓰라.", hint: "비율은 횟수와 한 번의 클록 수를 곱해 클록 주파수로 나눈 값이다." },
    { prompt: "플린의 네 분류를 정의하고, 벡터 명령어와 멀티코어 프로세서가 어디에 해당하는지 쓰라." },
    { prompt: "두 코어가 같은 블록에 읽기, 읽기, 쓰기, 읽기를 번갈아 실행할 때의 MESI 상태와 버스 요청을 표로 쓰라." },
    { prompt: "거짓 공유가 생기는 조건과 해결 방법 두 가지를 쓰라." },
  ],
  assignment,
});
