import { defineModule, md } from "../../kit";
import electricCharge from "./electric-charge";
import electricField from "./electric-field";
import electricPotential from "./electric-potential";
import capacitance from "./capacitance";

export default defineModule({
  slug: "electrostatics-basics",
  track: "electromagnetism",
  order: 1,
  title: "전하·전기장·전압",
  summary: "원자 속 전하를 시작으로 전기력이 작용하는 방향과 두 지점 사이 전압의 의미를 익힌다.",
  anchor: md`
옷을 벗을 때 정전기가 생기고, 서로 연결하지 않은 건전지의 두 단자 사이에서도 전압을 측정할 수 있다. 첫 레슨에서는 원자 속의 전하를 알아보고, 이어서 전기력과 전기장이 어떻게 다른지, 전압이 어떤 에너지 차이를 나타내는지 계산한다. 처음 나오는 기호와 단위는 각 레슨에서 설명한다.
`,
  objectives: [
    "전자가 이동할 때 물체가 띠는 전하의 부호와 두 전하 사이의 힘 방향을 판단한다.",
    "전기장의 방향을 판단하고, 점전하와의 거리가 바뀔 때 전기장의 크기가 어떻게 변하는지 계산한다.",
    "전압을 전하 한 단위당 전기적 위치 에너지의 차이로 설명한다.",
  ],
  checkpoint: "두 전하의 부호로 힘의 방향을 정하고, 거리를 두 배로 바꿨을 때 힘의 크기가 어떻게 달라지는지 계산한다. 3 V가 전하 1 C당 뜻하는 에너지를 설명한다.",
  lessons: [electricCharge, electricField, electricPotential, capacitance],
  recall: [
    { prompt: "중성이던 물체에서 전자가 다른 물체로 옮겨 갔다. 두 물체가 띠는 전하의 부호와 두 물체 사이에 작용하는 힘의 방향을 쓰라.", hint: "이동한 전자의 부호를 먼저 쓴다." },
    { prompt: "전기장의 방향을 어떤 전하를 기준으로 정하는지 쓰고, 같은 위치에 음전하가 놓이면 힘이 어느 방향인지 설명하라." },
    { prompt: "양전하 2 C가 두 점 사이를 이동하며 전기적 위치 에너지가 8 J 증가했다. 도착점에서 출발점 전위를 뺀 값을 구하고 단위를 쓰라." },
    { prompt: "전하를 그대로 두고 거리를 세 배로 늘릴 때 전기력이 처음의 얼마가 되는지 쓰라.", hint: "거리의 제곱을 이전 값과 비교한다." },
  ],
});
