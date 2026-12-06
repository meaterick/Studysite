import { defineModule, md } from "../../kit";
import electricFlux from "./electric-flux";
import gaussLaw from "./gauss-law";
import ampereMaxwell from "./ampere-maxwell";
import maxwellWaves from "./maxwell-waves";

export default defineModule({
  slug: "electromagnetic-field-laws",
  track: "electromagnetism",
  order: 5,
  title: "전기선속과 맥스웰 방정식",
  summary: "면을 통과하는 장과 경로를 따라 더한 장을 구별하고, 대칭을 이용해 전기장과 자기장을 계산한다.",
  anchor: md`
점전하를 중심으로 만든 구의 반지름을 두 배로 늘리면 표면의 전기장과 총 전기선속은 각각 어떻게 달라지는가? 이 차이를 설명한 뒤, 전류가 흐르는 도선과 충전 중인 축전기 주변에서는 자기장을 어떤 식으로 계산하는지 비교한다.
`,
  objectives: [
    "면을 지나는 전기선속의 값과 부호를 계산한다.",
    "구대칭과 원통대칭을 이용해 점전하의 전기장과 긴 직선 도선 주위의 자기장을 구한다.",
    "축전기의 변위전류가 어떤 양을 뜻하는지 설명하고 평면 전자기파의 전기장과 자기장을 연결한다.",
  ],
  checkpoint: "구의 반지름을 두 배로 바꿀 때 전기장과 총 선속을 비교하고, 충전 중인 축전기에서 같은 경로를 채우는 두 면이 자기장 순환을 같은 값으로 주는 이유를 설명한다.",
  lessons: [electricFlux, gaussLaw, ampereMaxwell, maxwellWaves],
  recall: [
    { prompt: "일정한 전기장이 면에 평행할 때와 면의 법선과 같은 방향일 때 전기선속을 비교하라." },
    { prompt: "점전하를 중심으로 구의 반지름을 두 배로 늘렸다. 구 표면의 전기장 크기와 구 전체의 전기선속이 각각 어떻게 변하는지 쓰라." },
    { prompt: "매우 긴 직선 도선에서 같은 전류가 흐를 때 거리 2 cm와 4 cm의 자기장 크기를 비교하고, 방향을 찾는 방법을 설명하라." },
    { prompt: "축전기가 충전되는 동안 도선 쪽 면의 전도전류와 판 사이 면의 변위전류를 비교하라." },
    { prompt: "진공의 평면파에서 전기장과 자기장의 방향, 진폭의 비, 전기장 진폭을 두 배로 바꿨을 때의 평균 세기를 쓰라." },
  ],
});
