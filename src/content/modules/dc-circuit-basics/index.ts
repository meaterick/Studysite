import { defineModule, md } from "../../kit";
import electricCurrent from "./electric-current";
import electricalResistance from "./electrical-resistance";
import ohmsLaw from "./ohms-law";
import dcCircuits from "./dc-circuits";
import rcCharging from "./rc-charging";

export default defineModule({
  slug: "dc-circuit-basics",
  track: "electromagnetism",
  order: 2,
  title: "전류·저항·직류 회로",
  summary: "금속 안에서 전하가 이동하는 원리를 익히고, 옴의 법칙으로 직렬·병렬 회로를 계산한다.",
  anchor: md`
전압이 같은 전원에 저항을 하나씩 연결한다. 전류가 저항값에 따라 얼마나 달라지는지 계산하고, 화면에서 전압과 저항을 바꿔 결과를 확인한다. 저항을 두 개 연결했을 때는 전류가 지날 수 있는 경로를 먼저 찾은 뒤 각 저항의 전류와 전압을 구한다.
`,
  objectives: [
    "전압, 전류, 저항을 측정하는 양과 단위로 구별하고, 금속 안의 전자 이동으로 저항을 설명한다.",
    "옴의 법칙으로 전압·전류·저항 중 주어지지 않은 값을 구한다.",
    "직렬에서는 같은 전류, 병렬에서는 같은 전압을 이용해 두 저항의 회로를 계산한다.",
  ],
  checkpoint: "같은 9 V 전원에서 두 저항의 직렬과 병렬 연결에 대해 각 부품의 전류와 전압을 계산하고, 두 경우의 전원 전류를 비교한다.",
  lessons: [electricCurrent, electricalResistance, ohmsLaw, dcCircuits, rcCharging],
  recall: [
    { prompt: "전하량 6 C가 3초 동안 도선의 단면을 지나갔다. 전류를 구하고 금속에서 전자 이동 방향과 전류 방향의 관계를 쓰라." },
    { prompt: "같은 재료와 굵기의 도선을 두 배 길게 만들면 저항이 어떻게 변하는지 설명하라.", hint: "비저항, 길이, 단면적 중 어떤 양이 달라지는지 확인한다." },
    { prompt: "6 V 전원에 12 Ω 저항 하나를 연결했다. 옴의 법칙으로 전류를 구하고, 전압만 두 배로 만들면 어떻게 되는지 쓰라." },
    { prompt: "저항 두 개를 직렬로 연결할 때와 병렬로 연결할 때 두 저항에서 각각 같은 물리량을 쓰라." },
    { prompt: "6 V 전원에 12 Ω 저항을 하나 연결했다. 전류와 소비 전력을 계산하고 각각의 단위를 쓰라." },
  ],
});
