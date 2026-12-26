import { defineModule, md } from "../../kit";
import memoryHierarchyLocality from "./memory-hierarchy-locality";
import cacheDirectMapped from "./cache-direct-mapped";
import cacheAssociativityReplacement from "./cache-associativity-replacement";
import cacheWritePolicyAmat from "./cache-write-policy-amat";
import virtualMemoryTlbCache from "./virtual-memory-tlb-cache";

export default defineModule({
  slug: "memory-hierarchy-cache",
  track: "architecture",
  order: 5,
  title: "메모리 계층과 캐시",
  summary: "지역성을 이용하는 메모리 계층의 원리를 배우고, 캐시의 구조와 정책이 실행 시간에 주는 영향을 시뮬레이터로 계산합니다.",
  anchor: md`
앞 모듈에서는 메모리를 200 ps 안에 읽을 수 있다고 가정하고 파이프라인을 설계했다. 실제 주기억장치는 이보다 수백 배 느리다. 이 모듈에서는 두 시간의 차이를 줄이는 캐시를 다룬다.

먼저 프로그램의 접근 기록에서 지역성을 찾는다. 이어서 주소의 비트로 데이터를 찾는 회로를 만들고, 저장할 위치와 버릴 블록을 정하는 방법을 비교한다. 마지막으로 실패율을 실행 시간으로 바꾸어 어떤 설계가 빠른지 계산한다.
`,
  objectives: [
    "접근 기록에서 시간 지역성과 공간 지역성을 찾고 블록의 크기에 따른 실패율을 계산한다.",
    "주소를 태그, 인덱스, 오프셋으로 나누어 적중과 실패를 판정한다.",
    "집합 연관 캐시에서 교체할 블록을 정하고 실패의 원인을 세 가지로 나눈다.",
    "두 쓰기 정책의 동작을 비교하고 평균 메모리 접근 시간과 CPI를 계산한다.",
  ],
  checkpoint: "접근 기록 하나를 정해 직접 사상과 2웨이 집합 연관 캐시의 상태를 표로 추적하고, 두 실패율에서 평균 메모리 접근 시간을 계산해 비교한다.",
  lessons: [
    memoryHierarchyLocality,
    cacheDirectMapped,
    cacheAssociativityReplacement,
    cacheWritePolicyAmat,
    virtualMemoryTlbCache,
  ],
  recall: [
    { prompt: "시간 지역성과 공간 지역성을 정의하고, 배열의 합을 구하는 반복문에서 각각이 나타나는 접근을 쓰라." },
    { prompt: "용량이 16 KiB이고 블록이 32바이트인 직접 사상 캐시에서 32비트 주소를 나누는 방법을 그리고, 적중을 판정하는 순서를 설명하라.", hint: "블록은 512개다." },
    { prompt: "2웨이 집합 하나에서 블록 0, 8, 0, 16, 0에 차례로 접근할 때 LRU와 FIFO가 저장하는 블록을 표로 쓰라." },
    { prompt: "강제·용량·충돌 실패를 구분하는 기준과, 각각을 줄이는 방법을 쓰라." },
    { prompt: "적중 시간 1클록, 실패율 4%, 실패 손실 100클록인 캐시에 적중 시간 10클록, 지역 실패율 30%인 2차 캐시를 추가했을 때의 평균 메모리 접근 시간을 계산하라." },
  ],
});
