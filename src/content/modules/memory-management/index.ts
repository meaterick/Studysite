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
  summary: "운영체제가 여러 프로그램에 메모리를 나누어 할당하는 방법을 배운다. 프로그램이 쓰는 주소를 실제 메모리의 주소로 바꾸는 과정과, 메모리가 부족할 때 일부 데이터를 디스크로 옮기는 과정을 계산하고 코드로 작성한다.",
  anchor: md`
메모리가 16 GiB(1 GiB는 1,024 MiB)인 서버에서 여러 작업을 실행하고 있다. 작업들이 할당받은 메모리를 모두 더하면 200 GiB인데도 문제없이 동작했다. 그런데 작업을 하나 더 실행하자 CPU 이용률이 떨어지고 모든 작업이 거의 멈추었다.

이 모듈에서는 실제 메모리보다 많은 메모리를 할당할 수 있는 이유와, 메모리에 없는 데이터를 디스크에서 읽을 때 걸리는 시간을 배운다. 작업마다 최근에 실제로 사용한 메모리의 크기를 구해 서버가 멈춘 원인을 찾고, 함께 실행할 수 있는 작업의 수를 정한다.
`,
  objectives: [
    "프로그램이 쓰는 가상 주소를 페이지 번호와 오프셋으로 나누어 실제 메모리의 물리 주소로 바꾸고, 접근 권한을 확인한다.",
    "빈 공간이 여러 곳에 나뉘어 생기는 외부 단편화와 할당한 공간이 남아 생기는 내부 단편화를 구분하고, 배치 방법에 따른 할당 결과를 계산한다.",
    "주소 변환 결과를 저장하는 TLB의 적중률과, 접근한 페이지가 메모리에 없을 때 일어나는 페이지 폴트의 비율로 유효 접근 시간(메모리에 접근하는 평균 시간)을 계산한다. 접근 순서가 이 시간에 주는 영향을 설명한다.",
    "페이지 교체 방법인 FIFO·OPT·LRU·Clock의 페이지 폴트 수를 비교한다. 최근에 사용한 페이지의 집합인 작업 집합의 크기로, 메모리가 모자라 처리 속도가 크게 떨어지는 스래싱을 진단한다.",
  ],
  checkpoint: "연속 할당, 권한을 확인하는 주소 변환, TLB 적중률 측정, 쓰기 시 복사, LRU와 OPT 페이지 교체를 구현해 자동 테스트를 모두 통과했다.",
  lessons: [addressTranslationFragmentation, pagingTlb, demandPagingFaults, pageReplacementThrashing, multilevelPageTables],
  recall: [
    { prompt: "외부 단편화와 내부 단편화의 차이를 설명하고, 페이징을 쓰면 둘 가운데 어느 것이 생기지 않는지 쓰라." },
    { prompt: "페이지 크기가 4 KiB이고 페이지 3이 프레임 9에 저장되어 있을 때, 가상 주소 `0x3C10`의 물리 주소를 구하는 과정을 쓰라." },
    { prompt: "TLB 확인에 1 ns, 메모리 접근 한 번에 100 ns가 걸리고 TLB 적중률이 95%일 때 유효 접근 시간을 계산하라." },
    { prompt: "접근한 페이지가 메모리에 없어 디스크에서 읽어야 할 때, 페이지 폴트가 처리되는 단계를 차례로 쓰라." },
    { prompt: "벨레이디의 모순이 무엇인지 쓰고, LRU에서는 일어나지 않는 이유를 설명하라." },
  ],
});
