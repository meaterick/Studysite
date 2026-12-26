import { defineModule, md } from "../../kit";
import aluDesignFlags from "./alu-design-flags";
import multiplicationDivisionHardware from "./multiplication-division-hardware";
import floatingPointIeee754 from "./floating-point-ieee754";
import floatingPointAdditionRounding from "./floating-point-addition-rounding";
import boothMultiplication from "./booth-multiplication";

export default defineModule({
  slug: "computer-arithmetic",
  track: "architecture",
  order: 3,
  title: "컴퓨터의 산술 연산",
  summary: "ALU와 곱셈기·나눗셈기의 구조, IEEE 754 부동소수점의 비트 구성과 반올림 오차를 배웁니다.",
  anchor: md`
앞 모듈에서는 산술 명령어를 사용해 프로그램을 작성했다. 이 모듈에서는 그 명령어를 실행하는 회로와, 소수를 저장하고 계산하는 방법을 다룬다.

논리회로에서 만든 가산기와 멀티플렉서를 연결해 ALU를 구성하고, 덧셈과 이동으로 곱셈과 나눗셈을 한다. 부동소수점에서는 비트의 구성과 덧셈의 단계를 따라가며 오차가 생기는 원인을 찾는다.
`,
  objectives: [
    "연산 회로와 멀티플렉서로 ALU를 구성하고, 명령어마다 필요한 제어 신호를 정한다.",
    "곱셈기와 나눗셈기의 레지스터가 바뀌는 과정을 추적하고 두 연산의 속도가 다른 이유를 설명한다.",
    "실수와 IEEE 754 단정밀도의 32비트를 서로 바꾸고 이웃한 수와의 간격을 계산한다.",
    "부동소수점 덧셈의 네 단계를 계산하고, 오차가 큰 식을 더 정확한 식으로 바꾼다.",
  ],
  checkpoint: "0.1을 단정밀도로 저장한 32비트를 구하고, 0.1을 여러 번 더한 결과가 정확하지 않은 이유를 덧셈의 단계로 설명한다.",
  lessons: [
    aluDesignFlags,
    multiplicationDivisionHardware,
    floatingPointIeee754,
    floatingPointAdditionRounding,
    boothMultiplication,
  ],
  recall: [
    { prompt: "ALU의 내부 구조를 그리고, `add`, `sub`, `slt`를 실행할 때의 제어 신호와 선택되는 결과를 쓰라.", hint: "제어 신호는 $M$과 $S$ 두 가지다." },
    { prompt: "4비트 곱셈기에서 $6 \\times 5$를 계산할 때 곱 레지스터가 바뀌는 과정을 쓰고, 나눗셈이 곱셈보다 느린 이유를 설명하라." },
    { prompt: "단정밀도의 세 필드와 비트 수를 쓰고, $-6.75$를 32비트로 바꾸는 과정을 설명하라." },
    { prompt: "부동소수점 덧셈의 네 단계를 쓰고, 큰 수에 작은 수를 더하면 결과가 바뀌지 않는 경우를 예로 들라." },
  ],
});
