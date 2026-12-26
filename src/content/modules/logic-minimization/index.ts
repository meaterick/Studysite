import { defineModule, md } from "../../kit";
import karnaughMapBasics from "./karnaugh-map-basics";
import karnaughMapFourVariables from "./karnaugh-map-four-variables";
import nandNorImplementation from "./nand-nor-implementation";
import quineMccluskey from "./quine-mccluskey";

export default defineModule({
  slug: "logic-minimization",
  track: "logic",
  order: 3,
  title: "논리식의 간소화",
  summary: "진리표를 카르노 맵으로 옮겨 합칠 수 있는 항을 눈으로 찾고, 입력되지 않는 조합을 활용해 식을 더 줄인다. 줄인 식을 실제 칩에서 많이 사용하는 NAND와 NOR 회로로 바꾼다.",
  anchor: md`
숫자 표시 장치의 맨 위 선분은 숫자 0, 2, 3, 5, 6, 7, 8, 9에서 켜진다. 진리표의 1을 그대로 식으로 만들면 변수가 네 개인 항을 여덟 개 더해야 한다. 같은 기능을 $A + C + B \cdot D + \overline{B} \cdot \overline{D}$로도 만들 수 있다.

이 모듈에서는 긴 식을 짧은 식으로 바꾸는 절차를 배운다. 어떤 항을 합칠 수 있는지 찾는 방법, 더 줄일 수 없다는 것을 판단하는 기준, 줄인 식을 한 종류의 게이트로 구성하는 방법을 차례로 다룬다.
`,
  objectives: [
    "진리표를 세 변수 카르노 맵으로 옮기고, 이웃한 1을 묶어 곱항을 구한다.",
    "네 변수 카르노 맵에서 필수 주내포항을 찾고, 무관항을 사용해 식을 더 줄인다.",
    "곱의 합을 NAND 회로로, 합의 곱을 NOR 회로로 바꾸고 필요한 게이트의 수를 비교한다.",
  ],
  checkpoint: "카르노 맵으로 7세그먼트 표시 장치의 선분 식을 줄이고, 곱의 합을 NAND 두 단으로 계산하는 함수를 완성해 자동 테스트를 모두 통과했다.",
  lessons: [karnaughMapBasics, karnaughMapFourVariables, nandNorImplementation, quineMccluskey],
  recall: [
    { prompt: "네 변수 카르노 맵의 행과 열 이름, 열여섯 칸의 번호를 기억해서 쓰고, 순서를 00, 01, 11, 10으로 정한 이유를 설명하라." },
    { prompt: "$\\sum m(1, 3, 9, 11)$을 묶어 얻는 곱항을 구하고, 없어진 변수와 남은 변수를 구분하는 방법을 설명하라." },
    { prompt: "무관항을 1로 볼지 0으로 볼지 정하는 기준과, 무관항으로 처리하면 안 되는 경우를 쓰라." },
    { prompt: "$A \\cdot B + \\overline{C}$를 NAND만으로 구성하는 과정을 식으로 쓰고 필요한 NAND의 수를 구하라." },
  ],
});
