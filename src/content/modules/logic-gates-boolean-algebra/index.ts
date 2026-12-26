import { defineModule, md } from "../../kit";
import logicGatesTruthTables from "./logic-gates-truth-tables";
import booleanExpressionsCircuits from "./boolean-expressions-circuits";
import booleanAlgebraLaws from "./boolean-algebra-laws";
import canonicalFormsMinterms from "./canonical-forms-minterms";
import cmosGateCircuits from "./cmos-gate-circuits";

export default defineModule({
  slug: "logic-gates-boolean-algebra",
  track: "logic",
  order: 2,
  title: "논리 게이트와 불 대수",
  summary: "0과 1을 계산하는 논리 게이트의 규칙을 진리표로 정리하고, 문장으로 된 조건을 논리식과 회로로 바꾼다. 불 대수의 법칙으로 식을 줄이고, 어떤 진리표든 논리식으로 만드는 절차를 배운다.",
  anchor: md`
"경비가 설정되어 있고, 문이나 창문이 열리면 경보를 울린다." 경보 장치의 조건은 한 문장이지만, 회로로 만들려면 어떤 게이트를 어떤 순서로 연결할지 정해야 한다. 괄호 하나를 잘못 놓으면 경비를 설정하지 않아도 창문이 열릴 때마다 경보가 울린다.

이 모듈에서는 조건을 진리표, 논리식, 회로로 나타내고 세 표현이 같은 기능인지 확인한다. 이어서 불 대수의 법칙으로 같은 기능을 더 적은 게이트로 만든다.
`,
  objectives: [
    "일곱 가지 논리 게이트의 출력을 진리표로 작성하고, 조건에 맞는 게이트를 고른다.",
    "문장으로 주어진 조건을 논리식과 회로로 바꾸고, 회로에서 논리식과 진리표를 구한다.",
    "불 대수의 법칙과 드모르간 법칙으로 논리식을 줄이고, 두 식이 같은지 모든 입력에서 확인한다.",
    "진리표의 최소항과 최대항으로 곱의 합과 합의 곱을 작성한다.",
  ],
  checkpoint: "게이트 연결 목록을 계산하는 함수와 두 논리식을 비교하는 함수를 완성하고, 제한된 게이트 수 안에서 같은 기능의 회로를 작성해 자동 테스트를 모두 통과했다.",
  lessons: [logicGatesTruthTables, booleanExpressionsCircuits, booleanAlgebraLaws, canonicalFormsMinterms, cmosGateCircuits],
  recall: [
    { prompt: "NAND, NOR, XOR의 진리표를 작성하고, 출력이 1이 되는 조건을 각각 한 문장으로 쓰라." },
    { prompt: "드모르간 법칙 두 가지를 식으로 쓰고, 줄을 나눌 때 연산도 바꾸어야 하는 이유를 반례로 설명하라." },
    { prompt: "$A + \\overline{A} \\cdot B = A + B$가 성립한다는 것을 진리표로 확인하라." },
    { prompt: "세 입력 가운데 정확히 하나만 1일 때 출력이 1인 함수를 곱의 합과 합의 곱으로 쓰라." },
  ],
});
