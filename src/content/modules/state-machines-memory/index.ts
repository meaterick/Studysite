import { defineModule, md } from "../../kit";
import assignment from "./assignment";
import finiteStateMachines from "./finite-state-machines";
import fsmCircuitDesign from "./fsm-circuit-design";
import fsmStateMinimization from "./fsm-state-minimization";
import memoryCircuitsRomRam from "./memory-circuits-rom-ram";
import programmableLogicHdl from "./programmable-logic-hdl";

export default defineModule({
  slug: "state-machines-memory",
  track: "logic",
  order: 6,
  title: "유한 상태 기계와 메모리",
  summary: "입력의 순서에 따라 동작하는 상태 기계를 상태표에서 회로까지 설계하고, 주소로 워드를 고르는 메모리의 구조를 배운다. 마지막에는 지금까지 만든 회로를 연결해 8비트 곱셈 장치를 완성한다.",
  anchor: md`
레지스터와 카운터는 정해진 순서로만 바뀐다. 실제 회로는 입력에 따라 다음에 할 일을 정해야 한다. 상태 기계는 이런 동작을 표로 정리하고, 정해진 절차로 회로를 만드는 방법이다.

값을 많이 저장할 때는 레지스터마다 전선을 연결할 수 없으므로 주소로 위치를 고르는 메모리를 사용한다. 상태 기계가 순서를 정하고, 덧셈 회로와 레지스터가 계산하고, 메모리가 값을 저장하면 프로세서의 기본 구성이 갖추어진다.
`,
  objectives: [
    "상태 전이도와 상태표를 작성하고 무어 기계와 밀리 기계의 출력을 구한다.",
    "상태 할당을 정하고 다음 상태와 출력의 논리식을 구해 상태 기계를 회로로 만든다.",
    "디코더로 워드를 고르는 ROM과 RAM의 구조를 설명하고 용량을 계산한다.",
    "상태 기계로 가산기와 레지스터를 제어해 여러 클록에 걸친 곱셈을 수행한다.",
  ],
  checkpoint: "상태표를 논리식으로 바꾸어 모든 조합에서 확인할 수 있고, 곱셈 장치 프로젝트의 자동 테스트를 모두 통과했다.",
  lessons: [finiteStateMachines, fsmCircuitDesign, memoryCircuitsRomRam, programmableLogicHdl, fsmStateMinimization],
  recall: [
    { prompt: "비트열 101을 찾는 무어 기계의 상태 전이도를 기억해서 그리고, 완성된 상태에서 0과 1이 들어올 때의 다음 상태를 설명하라." },
    { prompt: "무어 기계와 밀리 기계의 차이를 출력을 정하는 값, 상태의 수, 출력이 나타나는 클록으로 비교하라." },
    { prompt: "상태표에서 회로를 만드는 여섯 단계를 순서대로 쓰고, 사용하지 않는 상태 번호를 확인하는 방법을 설명하라." },
    { prompt: "RAM의 네 부분을 쓰고, 주소 비트와 워드의 비트 수에서 용량을 구하는 식과 예를 하나 쓰라." },
    { prompt: "SRAM 셀과 DRAM 셀의 구조를 그리고, 속도와 용량이 다른 이유를 설명하라." },
  ],
  assignment,
});
