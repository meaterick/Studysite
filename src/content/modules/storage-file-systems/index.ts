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
  summary: "파일이 저장 장치에 기록되는 방법과 전원이 갑자기 꺼져도 파일을 복구하는 방법을 배우고, 앞 모듈에서 배운 기능까지 연결한 작은 운영체제 시뮬레이터를 완성한다.",
  anchor: md`
디스크가 가득 찬 서버에서 40 GB 크기의 로그 파일(실행 기록을 저장한 파일)을 지웠지만, 디스크의 빈 공간이 늘지 않는다. 급히 서버의 전원을 껐다가 켜자, 조금 전에 고친 설정 파일의 내용이 모두 사라졌다.

이 모듈에서는 운영체제가 파일을 저장하고 찾는 데 쓰는 파일 시스템(file system)을 배운다. 파일의 이름이 저장된 데이터와 어떻게 연결되는지, 프로그램이 저장한 내용이 어떤 순서로 디스크에 기록되는지 확인한다. 이 내용을 근거로 두 문제의 원인을 찾고, 다시 발생하지 않도록 고친다.
`,
  objectives: [
    "하드 디스크에서 데이터를 읽는 데 걸리는 시간을 계산한다. 디스크 스케줄링(요청을 처리하는 순서를 정하는 일) 방법마다 헤드(데이터를 읽고 쓰는 부품)의 이동 거리를 구하고, 일부 요청만 오래 기다리는지 비교한다.",
    "경로(파일의 위치를 나타내는 문자열)로 파일을 찾는 과정, 링크 수(파일에 연결된 이름의 수), 접근 권한을 확인해 파일을 열거나 지울 때의 결과를 판단한다.",
    "inode(파일의 정보와 데이터의 위치를 기록한 자료구조)를 사용해, 파일 안의 위치가 어느 블록(저장 공간을 일정한 크기로 나눈 단위)에 저장되어 있는지 찾는다. 저장할 수 있는 가장 큰 파일의 크기를 계산한다.",
    "저널(변경할 내용을 미리 기록하는 저장 영역)을 사용해, 쓰는 도중 전원이 꺼져도 파일의 정보와 데이터를 서로 맞는 상태로 복구하는 과정을 구현한다. fsync(내용이 저장 장치에 기록될 때까지 기다리는 호출)가 필요한 곳을 판단한다.",
    "가상 머신(소프트웨어로 재현한 컴퓨터)과 컨테이너(다른 프로그램과 분리된 실행 환경)가 무엇을 공유하고 무엇을 분리하는지 비교한다. 스케줄러, 페이지 교체, 파일 시스템을 연결한 시뮬레이터에서 한 부분의 설정이 다른 부분의 결과에 주는 영향을 측정한다.",
  ],
  checkpoint: "블록 포인터로 데이터의 위치를 찾는 기능과, 비트맵(블록마다 사용 여부를 0과 1로 기록한 자료)으로 블록을 할당하는 기능을 구현했다. 저널로 복구하는 기능과, 전원이 꺼져도 파일이 손상되지 않게 저장하는 기능도 구현했다. 미니 운영체제 시뮬레이터의 자동 테스트를 모두 통과했다.",
  lessons: [storageIoDiskScheduling, filesDirectoriesInodes, fileAllocationBlocks, crashConsistencyJournaling, virtualizationContainers],
  assignment,
  recall: [
    { prompt: "하드 디스크의 접근 시간을 이루는 세 부분을 쓰라. 여러 위치에 흩어진 작은 데이터를 읽을 때 느린 이유를 세 부분과 연결해 설명하라." },
    { prompt: "하드 링크와 심볼릭 링크가 파일을 가리키는 방법의 차이를 inode로 설명하라. 원래 이름을 지운 뒤 각 링크로 파일을 열 때의 결과를 비교하라." },
    { prompt: "파일을 지워도 두 조건이 모두 성립해야 그 파일의 블록이 빈 공간으로 바뀐다. 두 조건을 쓰라." },
    { prompt: "블록의 크기가 4 KiB이고 포인터의 크기가 4바이트인 파일 시스템이 있다. 직접 포인터, 단일 간접 포인터, 이중 간접 포인터 하나로 찾을 수 있는 데이터의 크기를 각각 구하라." },
    { prompt: "저널링의 네 단계를 차례로 쓰라. 커밋 표시를 저널의 나머지 내용과 함께 쓰지 않고, 그 내용이 모두 기록된 뒤에 따로 쓰는 이유를 설명하라." },
  ],
});
