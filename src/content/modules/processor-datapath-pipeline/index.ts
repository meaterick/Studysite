import { defineModule, md } from "../../kit";
import singleCycleDatapath from "./single-cycle-datapath";
import controlUnitDesign from "./control-unit-design";
import pipeliningThroughput from "./pipelining-throughput";
import dataHazardsForwarding from "./data-hazards-forwarding";
import controlHazardsBranchPrediction from "./control-hazards-branch-prediction";
import superscalarOutOfOrder from "./superscalar-out-of-order";

export default defineModule({
  slug: "processor-datapath-pipeline",
  track: "architecture",
  order: 4,
  title: "프로세서의 구조와 파이프라인",
  summary: "명령어를 실행하는 데이터패스와 제어 장치를 설계하고, 파이프라인의 해저드와 분기 예측이 성능에 주는 영향을 분석합니다.",
  anchor: md`
지금까지 명령어의 형식과 ALU, 레지스터 파일을 따로 배웠다. 이 모듈에서는 이 부품을 연결해 RISC-V 명령어를 실행하는 프로세서를 설계한다.

먼저 명령어를 한 클록에 하나씩 실행하는 회로를 완성하고, 가장 느린 명령어 때문에 낭비되는 시간을 확인한다. 이어서 실행을 다섯 단계로 나누어 겹쳐 실행하고, 이때 생기는 문제를 전달과 분기 예측으로 해결한다.
`,
  objectives: [
    "명령어마다 값이 지나는 경로를 표시하고, 부품의 지연에서 클록 주기를 구한다.",
    "명령어의 비트에서 제어 신호를 구하는 진리표와 논리식을 작성한다.",
    "파이프라인의 클록 주기와 전체 실행 시간을 계산하고, 응답 시간과 처리량의 변화를 구분한다.",
    "데이터 해저드를 찾아 정지와 전달, 재배치를 사용했을 때의 클록 수를 비교한다.",
    "분기 예측기의 상태를 추적하고 예측 오류가 CPI에 주는 영향을 계산한다.",
  ],
  checkpoint: "`lw` 다음에 그 값을 사용하는 `add`가 있는 프로그램의 시간표를 전달을 사용해 작성하고, 정지가 남는 이유와 재배치로 없애는 방법을 설명한다.",
  lessons: [
    singleCycleDatapath,
    controlUnitDesign,
    pipeliningThroughput,
    dataHazardsForwarding,
    controlHazardsBranchPrediction,
    superscalarOutOfOrder,
  ],
  recall: [
    { prompt: "단일 사이클 데이터패스를 그리고, `lw`를 실행할 때 값이 지나는 부품을 순서대로 쓰라.", hint: "멀티플렉서는 세 개다." },
    { prompt: "R 형식, `addi`, `lw`, `sw`, `beq`의 제어 신호를 표로 쓰고, 무관항으로 둘 수 있는 신호와 반드시 0이어야 하는 신호를 구분하라." },
    { prompt: "단계의 지연이 200, 100, 200, 200, 100 ps일 때 단일 사이클과 파이프라인의 클록 주기, 명령어 100만 개의 실행 시간을 계산하라." },
    { prompt: "`add` 다음에 그 결과를 읽는 `sub`가 있을 때의 시간표를 정지와 전달의 두 방법으로 그리고, `lw` 다음에 바로 사용하는 경우와 비교하라." },
    { prompt: "2비트 예측기의 상태 전이도를 그리고, 다섯 번 반복하는 반복문에서 1비트 예측기보다 오류가 적은 이유를 설명하라." },
  ],
});
