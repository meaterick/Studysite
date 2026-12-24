import { defineModule, md } from "../../kit";
import addressTranslationFragmentation from "./address-translation-fragmentation";
import pagingTlb from "./paging-tlb";
import demandPagingFaults from "./demand-paging-faults";
import pageReplacementThrashing from "./page-replacement-thrashing";
import multilevelPageTables from "./multilevel-page-tables";

export default defineModule({
  slug: "memory-management",
  track: "os",
  order: 5,
  title: "메모리 관리",
  summary: "가상 주소를 물리 주소로 바꾸는 페이징과 TLB, 요구 페이징, 페이지 교체를 계산하고 구현한다.",
  anchor: md`
메모리 16 GiB인 서버가 있다. 프로세스들의 가상 메모리를 더하면 200 GiB인데도 잘 돌아가다가, 작업을 하나 더 실행한 순간 CPU 사용률이 떨어지며 거의 멈추었다. 주소가 바뀌는 과정과 페이지 폴트의 비용을 계산하고, 작업 집합의 크기로 원인을 찾아 함께 실행할 수 있는 작업 수를 정한다.
`,
  objectives: [
    "가상 주소를 페이지 번호와 오프셋으로 나누어 물리 주소로 바꾸고 권한을 확인한다.",
    "외부 단편화와 내부 단편화를 구분하고 배치 방법에 따른 할당 결과를 계산한다.",
    "TLB 적중률과 페이지 폴트 비율로 유효 접근 시간을 계산하고 접근 순서의 영향을 설명한다.",
    "FIFO·OPT·LRU·Clock의 폴트 수를 비교하고 작업 집합으로 스래싱을 진단한다.",
  ],
  checkpoint: "연속 할당기, 권한을 확인하는 주소 변환, TLB 적중률 측정, 쓰기 시 복사, LRU와 OPT를 구현해 자동 테스트를 모두 통과했다.",
  lessons: [addressTranslationFragmentation, pagingTlb, demandPagingFaults, pageReplacementThrashing, multilevelPageTables],
  recall: [
    { prompt: "외부 단편화와 내부 단편화의 차이를 쓰고, 페이징이 어느 쪽을 없애는지 쓰라." },
    { prompt: "페이지 크기가 4 KiB이고 페이지 3이 프레임 9에 있을 때 `0x3C10`의 물리 주소를 구하는 과정을 쓰라." },
    { prompt: "TLB 확인 1 ns, 메모리 접근 100 ns, 적중률 95%일 때의 유효 접근 시간을 구하라." },
    { prompt: "디스크에서 읽어야 하는 페이지 폴트가 처리되는 단계를 차례로 쓰라." },
    { prompt: "벨레이디의 모순이 무엇인지 쓰고, LRU에서 일어나지 않는 까닭을 설명하라." },
  ],
});
