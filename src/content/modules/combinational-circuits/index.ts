import { defineModule, md } from "../../kit";
import adderSubtractorComparator from "./adder-subtractor-comparator";
import carryLookaheadAdder from "./carry-lookahead-adder";
import decodersEncoders from "./decoders-encoders";
import halfFullAdders from "./half-full-adders";
import multiplexersDemultiplexers from "./multiplexers-demultiplexers";
import propagationDelayHazards from "./propagation-delay-hazards";

export default defineModule({
  slug: "combinational-circuits",
  track: "logic",
  order: 4,
  title: "조합 논리회로",
  summary: "출력이 현재 입력만으로 정해지는 회로를 설계한다. 가산기와 감산기, 비교기, 디코더와 인코더, 멀티플렉서를 게이트로 구성하고, 게이트의 지연이 회로의 속도와 출력에 주는 영향을 계산한다.",
  anchor: md`
프로세서가 두 수를 더하고, 결과가 0인지 확인하고, 메모리의 한 칸을 고르고, 두 값 가운데 하나를 다음 장치로 보내는 일은 모두 조합 논리회로가 처리한다.

앞 모듈까지는 진리표가 주어진 작은 함수를 다루었다. 이 모듈에서는 해야 할 일을 진리표로 바꾸는 것부터 시작해, 작은 회로를 연결해 큰 회로를 만드는 방법까지 다룬다. 마지막에는 진리표에 나타나지 않는 시간의 문제를 살펴본다.
`,
  objectives: [
    "전가산기를 연결해 여러 자리 가감산기를 만들고 상태 플래그로 두 수를 비교한다.",
    "디코더와 우선순위 인코더의 식을 구하고, 디코더로 원하는 논리 함수를 구성한다.",
    "멀티플렉서로 여러 비트의 값을 선택하고, 데이터 입력에 진리표를 넣어 논리 함수를 만든다.",
    "최장 경로의 지연을 계산하고, 정적 해저드를 찾아 항을 추가해 없앤다.",
  ],
  checkpoint: "가감산기와 비교 함수가 모든 4비트 입력에서 맞게 동작하고, 최장 경로를 구하는 함수가 자동 테스트를 모두 통과했다.",
  lessons: [halfFullAdders, adderSubtractorComparator, decodersEncoders, multiplexersDemultiplexers, propagationDelayHazards, carryLookaheadAdder],
  recall: [
    { prompt: "전가산기의 진리표를 기억해서 쓰고 합과 자리올림의 식을 구하라. 반가산기 두 개로 만드는 방법도 설명하라." },
    { prompt: "가감산기에서 제어 신호 $M$이 연결되는 두 곳을 그림으로 나타내고, $M = 1$일 때 뺄셈이 되는 이유를 설명하라." },
    { prompt: "디코더, 인코더, 멀티플렉서, 디멀티플렉서의 입력과 출력을 표로 비교하라." },
    { prompt: "4:1 멀티플렉서로 NOR 함수를 만들 때 데이터 입력에 넣을 값을 구하고, 같은 회로로 다른 함수를 만드는 방법을 설명하라." },
    { prompt: "$Y = A \\cdot \\overline{B} + B \\cdot C$에서 글리치가 생기는 입력 변화를 찾고, 없애는 항과 그 항을 더해도 진리표가 같은 이유를 쓰라." },
  ],
});
