import { defineModule, md } from "../../kit";
import edgeTriggeredFlipFlops from "./edge-triggered-flip-flops";
import jkTFlipFlops from "./jk-t-flip-flops";
import registersShiftRegisters from "./registers-shift-registers";
import setupHoldClockFrequency from "./setup-hold-clock-frequency";
import srDLatches from "./sr-d-latches";
import synchronousCounters from "./synchronous-counters";

export default defineModule({
  slug: "sequential-circuits",
  track: "logic",
  order: 5,
  title: "순차 논리회로",
  summary: "값을 저장하는 회로를 만든다. 되먹임으로 1비트를 저장하는 래치에서 시작해 클록에 맞추어 동작하는 플립플롭, 레지스터, 시프트 레지스터, 카운터를 설계하고 클록 주파수의 한계를 계산한다.",
  anchor: md`
조합 논리회로는 입력이 바뀌면 이전 입력을 전혀 알 수 없다. 단추를 몇 번 눌렀는지 세거나, 앞에서 계산한 값을 다음 계산에 사용하려면 값을 저장하는 회로가 필요하다.

이 모듈에서는 게이트 두 개로 1비트를 저장하는 것부터 시작한다. 그다음 모든 저장 회로가 같은 순간에 값을 바꾸도록 클록을 사용하고, 여러 비트를 저장하고 옮기고 세는 회로를 만든다. 뒤에서 배우는 프로세서의 레지스터와 프로그램 카운터가 이 회로들이다.
`,
  objectives: [
    "SR 래치와 D 래치가 값을 저장하는 과정을 게이트의 출력으로 설명한다.",
    "래치와 플립플롭의 파형을 구분하고, 상승 에지에서 저장되는 값을 구한다.",
    "T와 JK 플립플롭의 특성표와 여기표를 작성하고 D 플립플롭으로 구성한다.",
    "저장 활성화 입력이 있는 레지스터, 시프트 레지스터, mod-N 카운터를 설계한다.",
  ],
  checkpoint: "플립플롭의 파형을 직접 구할 수 있고, 레지스터와 시프트 레지스터, 여러 자리 카운터의 코드가 자동 테스트를 모두 통과했다.",
  lessons: [srDLatches, edgeTriggeredFlipFlops, jkTFlipFlops, registersShiftRegisters, synchronousCounters, setupHoldClockFrequency],
  recall: [
    { prompt: "NOR 두 개로 만든 SR 래치의 회로를 기억해서 그리고, $S$를 1로 했다가 0으로 되돌려도 값이 유지되는 과정을 설명하라." },
    { prompt: "D 래치와 D 플립플롭의 차이를 저장 시점, 출력이 바뀌는 횟수, 이어 연결했을 때의 동작으로 비교하라." },
    { prompt: "JK 플립플롭의 특성표를 쓰고, 이 표에서 여기표를 만드는 방법을 설명하라." },
    { prompt: "저장 활성화 입력이 있는 레지스터의 구조를 그리고, 클록을 AND로 막지 않는 이유를 설명하라." },
    { prompt: "mod-6 카운터의 다음 값을 정하는 방법을 쓰고, 6이 아니라 5를 확인해야 하는 이유를 설명하라." },
  ],
});
