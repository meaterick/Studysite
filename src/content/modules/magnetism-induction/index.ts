import { defineModule, md } from "../../kit";
import magneticField from "./magnetic-field";
import electromagneticInduction from "./electromagnetic-induction";
import electromagneticWaves from "./electromagnetic-waves";
import magneticForce from "./magnetic-force";

export default defineModule({
  slug: "magnetism-induction",
  track: "electromagnetism",
  order: 3,
  title: "자기장·전자기 유도·전자기파",
  summary: "전류가 자기장을 만드는 원리부터 발전기의 유도 전압과 전자기파까지 살펴본다.",
  anchor: md`
도선에 전류를 흘리면 그 근처의 나침반 바늘이 돌아간다. 반대로 코일 가까이에서 자석을 움직이면 코일에 전압이 생긴다. 전류가 만드는 자기장의 방향을 먼저 정하고, 자기장이 변할 때 코일에 생기는 전압을 계산한다. 마지막으로 공간을 따라 전달되는 전기장과 자기장의 변화가 전자기파임을 알아본다.
`,
  objectives: [
    "자석과 전류 주위에서 자기장의 방향을 판단한다.",
    "코일을 지나는 자기선속이 변할 때 유도 전압의 크기와 자기장의 방향을 구한다.",
    "전자기파의 파장과 주파수의 관계를 사용해 진공에서의 파장을 계산한다.",
  ],
  checkpoint: "자석이 코일에 다가올 때와 멈췄을 때의 기전력을 비교하고, 진공에서 주파수가 두 배일 때 파장이 어떻게 변하는지 설명한다.",
  lessons: [magneticField, electromagneticInduction, electromagneticWaves, magneticForce],
  recall: [
    { prompt: "직선 도선에 흐르는 전류의 방향을 반대로 바꾸면 도선 주변 자기장의 방향이 어떻게 바뀌는지 오른손 법칙으로 설명하라." },
    { prompt: "코일 가까이에 있는 자석을 멈췄을 때와 움직일 때 코일의 유도 전압이 언제 생기는지 설명하라.", hint: "코일을 지나는 자기선속의 변화를 확인한다." },
    { prompt: "진공에서 전자기파의 주파수가 네 배가 되면 파장은 어떻게 변하는가? 사용한 식과 함께 쓰라." },
    { prompt: "10회 감은 코일에서 각 바퀴의 자기선속이 0.002 Wb만큼 변했다. 0.1초와 0.2초에 이 변화가 각각 일어날 때 유도 기전력의 크기를 계산하라." },
  ],
});
