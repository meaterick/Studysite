import { defineModule, md } from "../../kit";
import digitalSignalsBits from "./digital-signals-bits";
import numberBaseConversion from "./number-base-conversion";
import twosComplement from "./twos-complement";
import binaryAdditionOverflow from "./binary-addition-overflow";
import digitalCodesParity from "./digital-codes-parity";

export default defineModule({
  slug: "digital-number-systems",
  track: "logic",
  order: 1,
  title: "디지털 신호와 수의 표현",
  summary: "전선의 전압을 0과 1로 해석하는 규칙과, 0과 1만으로 양수·음수·소수를 나타내는 방법을 배운다. 이진수의 덧셈과 뺄셈을 직접 계산하고, 결과가 범위를 벗어났는지 판정한다.",
  anchor: md`
여덟 비트로 계산하는 장치에서 온도를 측정해 보정값을 더한다. 측정값 100에 보정값 30을 더했더니 화면에 $-126$이 표시되었다. 회로는 고장 나지 않았고 덧셈도 규칙대로 수행했다.

이 모듈에서는 0과 1로 수를 나타내는 규칙을 배우고, 이 장치의 여덟 비트를 직접 계산해 $-126$이 나온 과정을 설명한다. 그리고 회로가 어떤 신호로 결과가 틀렸다는 것을 알리는지 확인한다.
`,
  objectives: [
    "전압을 논리 레벨에 따라 0과 1로 해석하고, 값이 잘못 해석되지 않는 잡음의 최대 크기인 잡음 여유를 계산한다.",
    "십진수와 이진수, 십육진수를 서로 변환하고, 소수점이 있는 이진수의 값을 구한다.",
    "음수를 2의 보수로 나타내고, 비트 수에 따른 값의 범위를 구하며, 부호 확장으로 비트 수를 늘린다.",
    "이진수의 덧셈과 뺄셈을 자리올림을 표시하며 계산하고, 캐리와 오버플로로 결과가 맞는지 판정한다.",
  ],
  checkpoint: "진법 변환, 2의 보수의 변환과 부호 확장, 자리올림을 계산하는 덧셈과 뺄셈을 함수로 작성해 자동 테스트를 모두 통과했다.",
  lessons: [digitalSignalsBits, numberBaseConversion, twosComplement, binaryAdditionOverflow, digitalCodesParity],
  recall: [
    { prompt: "출력 기준과 입력 기준이 다른 이유를 잡음 여유로 설명하고, 논리 1의 잡음 여유를 구하는 식을 쓰라." },
    { prompt: "십진수 77을 이진수와 십육진수로 변환하는 과정을 단계별로 쓰라." },
    { prompt: "$-9$를 여덟 비트 2의 보수로 나타내는 과정을 쓰고, 네 비트로는 나타낼 수 없는 이유를 설명하라." },
    { prompt: "캐리와 오버플로의 차이를 설명하고, 캐리는 1이지만 2의 보수로 읽은 결과는 맞는 네 비트 덧셈의 예를 하나 쓰라." },
  ],
});
