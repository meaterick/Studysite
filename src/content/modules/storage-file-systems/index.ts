import { defineModule, md } from "../../kit";
import assignment from "./assignment";
import storageIoDiskScheduling from "./storage-io-disk-scheduling";
import filesDirectoriesInodes from "./files-directories-inodes";
import fileAllocationBlocks from "./file-allocation-blocks";
import crashConsistencyJournaling from "./crash-consistency-journaling";
import virtualizationContainers from "./virtualization-containers";

export default defineModule({
  slug: "storage-file-systems",
  track: "os",
  order: 6,
  title: "파일 시스템과 저장 장치",
  summary: "디스크 스케줄링, inode와 블록 할당, 저널링을 구현하고, 마지막 프로젝트에서 앞의 내용을 하나로 묶는다.",
  anchor: md`
디스크가 가득 찬 서버에서 40 GB짜리 로그를 지웠지만 빈 공간이 늘지 않는다. 급히 서버를 다시 켜자 설정 파일 하나가 비어 있다. 파일의 이름, inode, 블록이 어떻게 이어지는지와 쓰기가 디스크에 닿는 순서를 따라가 두 문제의 원인을 찾고 되풀이되지 않게 고친다.
`,
  objectives: [
    "하드 디스크의 접근 시간을 계산하고 디스크 스케줄링 방법의 이동 거리와 공평함을 비교한다.",
    "경로 해석, 링크 수, 권한으로 파일을 열고 지울 때의 결과를 판단한다.",
    "inode의 블록 포인터를 따라가 파일의 위치를 블록으로 바꾸고 파일 크기의 한계를 계산한다.",
    "저널로 크래시 일관성을 지키는 과정을 구현하고 fsync가 필요한 곳을 판단한다.",
    "스케줄러, 페이지 교체, 파일 시스템을 묶어 서로 주는 영향을 측정한다.",
  ],
  checkpoint: "블록 포인터 추적, 비트맵 할당, 저널 복구, 전원이 꺼져도 안전한 저장을 구현하고, 미니 운영체제 시뮬레이터의 자동 테스트를 모두 통과했다.",
  lessons: [storageIoDiskScheduling, filesDirectoriesInodes, fileAllocationBlocks, crashConsistencyJournaling, virtualizationContainers],
  assignment,
  recall: [
    { prompt: "하드 디스크의 접근 시간을 이루는 세 부분을 쓰고, 흩어진 작은 읽기가 느린 까닭을 설명하라." },
    { prompt: "하드 링크와 심볼릭 링크의 차이를 inode로 설명하고, 원래 이름을 지웠을 때의 결과를 비교하라." },
    { prompt: "지운 파일의 공간이 반납되는 두 가지 조건을 쓰라." },
    { prompt: "블록 4 KiB, 포인터 4바이트에서 직접, 단일, 이중 간접 포인터가 각각 닿는 데이터의 크기를 구하라." },
    { prompt: "저널링의 네 단계를 차례로 쓰고, 커밋 표시를 따로 쓰는 까닭을 설명하라." },
  ],
});
