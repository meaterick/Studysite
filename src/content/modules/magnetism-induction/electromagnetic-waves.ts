import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/electromagnetic-waves";

export default defineLesson({
  id: "electromagnetic-waves",
  title: "빛과 전자기파",
  tier: "core",
  requires: ["electromagnetic-induction"],
  goal: "전자기파의 횡파 구조와 스펙트럼 대역을 설명하고, 진공에서 주파수와 파장·광자 에너지의 관계를 계산한다.",
  why: "Wi-Fi·블루투스 안테나 설계, 광통신, 카메라 센서, 열화상 카메라는 모두 전자기파의 파장과 주파수 대역을 활용한다.",
  body: md`
### 전자기파의 구조와 $c = \lambda f$

안테나에서 전하가 진동하면 변화하는 전기장이 자기장을 유도하고, 변화하는 자기장이 다시 전기장을 유도하면서 매질 없는 진공 속에서도 에너지가 퍼져 나간다. 이것이 **전자기파(electromagnetic wave)**다. 평면 전자기파에서 전기장($\vec{E}$)과 자기장($\vec{B}$)은 서로 수직이며, 둘 다 진행 방향에도 수직인 **횡파**다.

진공에서 모든 전자기파는 파장이나 주파수에 관계없이 같은 속력 $c \approx 3.0 \times 10^8\,\mathrm{m/s}$로 진행한다.

\`\`\`math
c = \lambda f, \qquad \lambda = \frac{c}{f}, \qquad E_{\text{photon}} = h f
\`\`\`

- **파장 $\lambda$**($\mathrm{m}$): 한 순간에 이웃한 두 마루 사이의 공간 간격.
- **주파수 $f$**($\mathrm{Hz}$): 한 지점에서 $1$초에 진동하는 횟수. 주파수가 높을수록 파장은 짧아진다.
- **광자 에너지 $E = hf$**: 플랑크 상수 $h \approx 6.626 \times 10^{-34}\,\mathrm{J\cdot s}$에 주파수를 곱한 값으로, 주파수가 높을수록 광자 하나의 에너지가 크다.

\`\`\`image
src: /images/electromagnetism/wavelength.png
alt: 한 순간의 전기장을 위치별로 그린 물결 모양 그래프에서 이웃한 두 마루 사이가 한 파장이다.
caption: 파장은 공간 간격이고, 주파수는 한 위치에서 1초 동안 반복되는 횟수다.
credit: Studysite 도식
width: 1040
height: 520
\`\`\`

### 전자기파 스펙트럼과 실생활 예시

라디오 전파부터 가시광선, X선까지 모두 본질은 같은 전자기파이며 주파수와 파장만 다르다.

| 대역 | 대표 주파수 $f$ | 진공 파장 $\lambda$ | 실생활·공학 활용 |
| --- | --- | --- | --- |
| FM 라디오 | 약 $100\,\mathrm{MHz}$ | 약 $3\,\mathrm{m}$ | 방송 수신 안테나($\lambda/4 \approx 75\,\mathrm{cm}$) |
| Wi-Fi · BLE | $2.4\,\mathrm{GHz}$ | $12.5\,\mathrm{cm}$ | 공유기·IoT 안테나($\lambda/4 \approx 3.1\,\mathrm{cm}$) |
| 적외선(IR) | $300\,\mathrm{GHz} \sim 430\,\mathrm{THz}$ | $1\,\mathrm{mm} \sim 700\,\mathrm{nm}$ | 리모컨, 열화상 카메라, 광통신 |
| 가시광선 | $430 \sim 750\,\mathrm{THz}$ | $700 \sim 400\,\mathrm{nm}$ | 사람 눈(빨강 $\to$ 보라), 카메라 센서 |
| 자외선(UV) | $750\,\mathrm{THz} \sim 30\,\mathrm{PHz}$ | $400 \sim 10\,\mathrm{nm}$ | 반도체 노광(EUV), 살균 |
| X선 · 감마선 | $30\,\mathrm{PHz}$ 이상 | $10\,\mathrm{nm}$ 미만 | 의료 영상, 비파괴 검사(고에너지 전리 방사선) |

\`\`\`python
c = 3.0e8
examples = [("FM 100 MHz", 100e6), ("Wi-Fi 2.4 GHz", 2.4e9), ("녹색광 550 THz", 550e12)]
for name, f in examples:
    lam = c / f
    if lam >= 1e-2:
        print(f"{name:<14}: 파장 {lam*100:6.2f} cm (1/4 파장 {lam*25:5.2f} cm)")
    else:
        print(f"{name:<14}: 파장 {lam*1e9:6.1f} nm")
\`\`\`

\`\`\`output
FM 100 MHz    : 파장 300.00 cm (1/4 파장 75.00 cm)
Wi-Fi 2.4 GHz : 파장  12.50 cm (1/4 파장  3.12 cm)
녹색광 550 THz   : 파장  545.5 nm
\`\`\`

지금까지 배운 전하와 전기장, 전류와 자기장, 전자기 유도, 전자기파의 관계는 대학 전자기학에서 네 개의 **맥스웰 방정식**으로 통합된다.

:::warn 흔한 실수
- **주파수가 높은 빛(파란빛·X선)이 진공에서 더 빠르게 날아간다고 생각한다.** 진공 속에서는 라디오파든 감마선이든 모든 전자기파의 속력이 $c \approx 3.0 \times 10^8\,\mathrm{m/s}$로 같다.
- **소리와 전파(라디오파)를 같은 종류의 파동으로 혼동한다.** 소리는 공기의 압력 진동(매질 필수)이고, 전파는 진공에서도 진행하는 전자기파다.
- **$\mathrm{MHz}$($10^6$)와 $\mathrm{GHz}$($10^9$)를 환산하지 않고 식에 넣는다.** $2.4\,\mathrm{GHz} = 2.4 \times 10^9\,\mathrm{Hz}$로 변환해야 미터 단위 파장이 정확히 나온다.
:::
`,
  experiment: {
    title: "주파수를 바꾸고 파장 비교하기",
    diagram: "em-wave",
    instructions: md`
1. $100\,\mathrm{MHz}$에서 두 마루 사이의 간격(파장)을 읽으십시오.
2. 주파수를 $200\,\mathrm{MHz}$와 $300\,\mathrm{MHz}$로 올릴 때의 파장을 먼저 계산한 뒤 화면과 비교하십시오.
`,
    expected: md`
진공에서 $100, 200, 300\,\mathrm{MHz}$일 때 파장은 차례로 $3\,\mathrm{m}, 1.5\,\mathrm{m}, 1\,\mathrm{m}$다. 속력 $c$가 일정하므로 주파수가 커질수록 파장은 반비례해 짧아진다.
`,
  },
  checks: [
    {
      key: "c1",
      question: "진공을 지나는 단순한 평면 전자기파에서 전기장과 자기장의 진동 방향은 어떻게 놓이는가?",
      choices: [
        "두 장은 서로 수직이고 전기장은 진행 방향과 나란하다.",
        "두 장은 서로 수직이고 둘 다 진행 방향에 수직이다.",
        "두 장은 같은 방향이고 둘 다 진행 방향에 수직이다.",
        "두 장은 같은 방향이고 둘 다 진행 방향과 나란하다.",
      ],
      answer: 1,
      explanation: "평면 전자기파는 횡파여서 전기장과 자기장이 서로 수직이고 둘 다 진행 방향에도 수직이다.",
    },
    {
      key: "c2",
      question: "진공에서 주파수 $200\\,\\mathrm{MHz}$인 전파의 파장은 약 얼마인가?",
      choices: ["$0.67\\,\\mathrm{m}$", "$3\\,\\mathrm{m}$", "$1.5\\,\\mathrm{m}$", "$6\\,\\mathrm{m}$"],
      answer: 2,
      explanation: "$200\\,\\mathrm{MHz} = 2.0 \\times 10^8\\,\\mathrm{Hz}$이므로 $\\lambda = (3.0 \\times 10^8)/(2.0 \\times 10^8) = 1.5\\,\\mathrm{m}$다. $3\\,\\mathrm{m}$는 $100\\,\\mathrm{MHz}$의 파장이다.",
    },
    {
      key: "c3",
      question: "두 전자기파가 진공에서 진행한다. 두 번째 파동의 주파수가 첫 번째의 세 배이면 파장은?",
      choices: ["$1/3$배", "$1/9$배", "3배", "9배"],
      answer: 0,
      explanation: "진공에서 속력 $c = \\lambda f$가 일정하므로 주파수가 3배이면 파장은 $1/3$배다. 거리 제곱 반비례와 혼동해 $1/9$배로 쓰면 오답이다.",
    },
    {
      key: "c4",
      question: "멀리 떨어진 송신 안테나와 수신 안테나 사이를 전달되는 것은?",
      choices: [
        "송신 안테나에서 넘어온 전자의 연속적인 흐름",
        "송신 안테나에서 수신 안테나로 흐르는 직류",
        "공기 압력의 주기적인 변화로 전달되는 파동",
        "공간을 따라 퍼지는 전기장과 자기장의 변화",
      ],
      answer: 3,
      explanation: "전자기파는 공간을 따라 퍼지는 전기장과 자기장의 변화로 에너지를 전달한다. 전자가 공중을 날아가는 직류가 아니며, 공기 압력 변화는 음파(소리)다.",
    },
    {
      key: "c5",
      question: "진공에서 $2.4\\,\\mathrm{GHz}$ Wi-Fi 전파의 파장과 모노폴 안테나 기준 길이($\\lambda/4$)로 옳은 것은?",
      choices: [
        "파장 $1.25\\,\\mathrm{m}$, 안테나 $31.25\\,\\mathrm{cm}$",
        "파장 $12.5\\,\\mathrm{cm}$, 안테나 $3.125\\,\\mathrm{cm}$",
        "파장 $12.5\\,\\mathrm{mm}$, 안테나 $3.125\\,\\mathrm{mm}$",
        "파장 $24\\,\\mathrm{cm}$, 안테나 $6\\,\\mathrm{cm}$",
      ],
      answer: 1,
      explanation: "$\\lambda = (3.0 \\times 10^8) / (2.4 \\times 10^9) = 0.125\\,\\mathrm{m} = 12.5\\,\\mathrm{cm}$이고 $\\lambda/4 = 3.125\\,\\mathrm{cm}$다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
c = 3.0e8
lam_5g = c / 5.0e9
print(f"{lam_5g * 100:.1f} cm")
`,
      expected: "6.0 cm",
      explanation: "$5.0\\,\\mathrm{GHz} = 5.0 \\times 10^9\\,\\mathrm{Hz}$이므로 $\\lambda = 3.0 \\times 10^8 / 5.0 \\times 10^9 = 0.06\\,\\mathrm{m} = 6.0\\,\\mathrm{cm}$다.",
    },
  ],
  references: [
    { title: "OpenStax · The Electromagnetic Spectrum (16.5)", url: "https://openstax.org/books/university-physics-volume-2/pages/16-5-the-electromagnetic-spectrum", note: "전자기파 횡파 구조, $c = \\lambda f$, 스펙트럼 대역별 파장과 활용 (영문)" },
  ],
});
