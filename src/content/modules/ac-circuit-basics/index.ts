import { defineModule, md } from "../../kit";
import acWaveforms from "./ac-waveforms";
import acReactance from "./ac-reactance";
import rcLowPass from "./rc-low-pass";
import seriesResonance from "./series-resonance";

export default defineModule({
  slug: "ac-circuit-basics",
  track: "electromagnetism",
  order: 4,
  title: "교류 회로와 주파수 응답",
  summary: "교류 파형의 실효값을 구하고, 주파수에 따라 축전기와 인덕터가 회로에 미치는 영향을 계산한다.",
  anchor: md`
센서 신호에 천천히 변하는 측정값과 빠른 진동이 함께 들어 있다. 저항과 축전기를 직렬로 연결하고 축전기 양단에서 출력을 읽는다. 같은 크기인 두 입력 신호가 각각 얼마나 남는지 계산하고, 어떤 차단 주파수가 필요한지 판단한다.
`,
  objectives: [
    "정현파의 주기·주파수·최댓값·실효값을 구별한다.",
    "저항·축전기·인덕터에서 전압과 전류의 위상 및 리액턴스를 비교한다.",
    "RC 저역 통과 필터의 차단 주파수와 전압 진폭비를 구한다.",
  ],
  checkpoint: "차단 주파수의 0.1배와 10배인 두 신호에 대해 RC 필터의 전압 진폭비를 구하고, 축전기 양단에 어느 신호가 더 크게 남는지 설명한다.",
  lessons: [acWaveforms, acReactance, rcLowPass, seriesResonance],
  recall: [
    { prompt: "한 주기가 20 ms인 정현파의 주파수를 구하고, 최댓값과 실효값의 관계를 쓰라." },
    { prompt: "주파수를 두 배로 올렸을 때 같은 축전기와 인덕터의 리액턴스가 어떻게 달라지는지 쓰라." },
    { prompt: "1 kΩ 저항과 0.1 µF 축전기를 직렬로 연결했다. 차단 주파수와 그때의 전압 진폭비를 구하라." },
    { prompt: "같은 RC 회로에서 저항 양단과 축전기 양단 중 저역 통과 출력을 얻는 위치를 쓰고, 높은 주파수에서 그 위치의 전압이 작아지는 이유를 설명하라." },
  ],
});
