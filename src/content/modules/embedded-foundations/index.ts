import { defineModule, md } from "../../kit";
import embeddedIntroFirstSteps from "./embedded-intro-first-steps";
import digitalVoltageBinaryBasics from "./digital-voltage-binary-basics";
import gpioElectricalIo from "./gpio-electrical-io";

export default defineModule({
  slug: "embedded-foundations",
  track: "embedded",
  order: 1,
  title: "임베디드 입문: 디지털 신호와 LED·버튼",
  summary: "임베디드 시스템의 입력·처리·출력 구조에서 출발해 전압이 0과 1이 되는 원리, 2진수·16진수 읽기, 그리고 LED와 버튼(GPIO) 회로를 익힌다.",
  anchor: md`
전기밥솥이나 스마트 선풍기 같은 기기 안에서 버튼 입력을 읽고 LED를 켜는 가장 단순한 회로를 처음부터 설계한다. 전자회로와 2진수를 처음 접하는 상태에서 출발해 $0\,\mathrm{V}$와 $3.3\,\mathrm{V}$가 어떻게 0과 1, 16진수, 그리고 안전한 LED·버튼 회로로 이어지는지 확인한다.
`,
  objectives: [
    "임베디드 기기의 입력(센서)·처리(MCU)·출력(구동기) 3단계 흐름과 전원·접지·클록·펌웨어의 역할을 설명한다.",
    "핀 전압(0 V·3.3 V)과 논리 0·1의 대응을 이해하고 8비트 2진수를 10진수와 16진수(0x)로 서로 변환한다.",
    "LED 직렬 저항 계산, 풀업 입력(Active-Low), Push-Pull과 Open-Drain 출력, 스위치 디바운싱을 적용한다.",
  ],
  checkpoint: "임베디드 제어 루프 3단계를 설명하고, 8비트 2진수를 16진수로 변환하며, LED 직렬 저항과 풀업 버튼의 논리 상태를 계산한다.",
  lessons: [embeddedIntroFirstSteps, digitalVoltageBinaryBasics, gpioElectricalIo],
  recall: [
    { prompt: "임베디드 시스템의 3단계 기본 동작 흐름(입력·처리·출력)을 일상 기기 한 가지 예와 함께 쓰라." },
    { prompt: "2진수 0b0010_1101을 10진수와 16진수로 각각 바꾸는 과정을 4비트 묶음 규칙과 함께 설명하라.", hint: "상위 4비트 0010과 하위 4비트 1101을 따로 읽는다." },
    { prompt: "3.3 V 핀에 적색 LED(순방향 전압 2.0 V)를 10 mA로 켤 때 직렬 저항이 필요한 이유와 저항값을 계산하라." },
    { prompt: "입력 핀이 플로팅 상태일 때 생기는 문제와, 내부 풀업 저항을 켰을 때 스위치 열림·눌림의 논리 값을 쓰라." },
  ],
});
