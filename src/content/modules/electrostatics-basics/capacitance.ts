import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/capacitance";

export default defineLesson({
  id: "capacitance",
  title: "축전기의 전하와 에너지",
  tier: "supplement",
  requires: ["electric-potential"],
  goal: "평행판 축전기의 구조와 유전체가 전기용량에 주는 영향을 설명하고, 축전기에 모인 전하량과 저장 에너지를 계산한다.",
  why: "축전기는 전원 전압의 흔들림을 흡수하는 디커플링 부품이자 시간 상수와 신호 필터를 만드는 핵심 소자다.",
  body: md`
### 도체 두 개와 유전체로 전기용량이 정해진다

**축전기(capacitor)**는 얇은 절연층을 사이에 두고 도체 판 두 개를 마주 놓은 부품이다. 전원에 연결해 충전하면 한 판에 $+Q$, 다른 판에 $-Q$가 모여 두 판 사이에 전기장이 형성된다. 두 판을 합친 순전하는 $0$이며 $Q$는 한쪽 판에 모인 전하의 크기다.

\`\`\`image
src: /images/electromagnetism/capacitor-field.png
alt: 양전하가 모인 왼쪽 판과 음전하가 모인 오른쪽 판 사이에서 전기장이 왼쪽에서 오른쪽으로 향한다.
caption: 평행한 두 판의 중앙 부근에서는 전기장이 양전하가 모인 판에서 음전하가 모인 판 쪽으로 향한다.
credit: Studysite 도식
width: 1040
height: 520
\`\`\`

**전기용량(capacitance)** $C$는 전압 $1\,\mathrm{V}$당 얼마나 많은 전하를 저장할 수 있는지 나타내며 단위는 **패럿($\mathrm{F}$)**이다($1\,\mathrm{F} = 1\,\mathrm{C/V}$). 평행판 축전기의 전기용량은 전압이나 전하량이 아니라 **기하 구조와 사이 물질(유전체)**에 의해 결정된다.

\`\`\`math
Q = C V, \qquad C = \varepsilon_0 \varepsilon_r \frac{A}{d}
\`\`\`

- 판의 넓이 $A$가 클수록 같은 전압에서 전하가 퍼질 공간이 넓어 $C$가 커진다.
- 판 사이 간격 $d$가 좁을수록 반대 전하가 서로 더 강하게 끌어당겨 $C$가 커진다.
- 두 판 사이에 종이·세라믹·폴리머 같은 **유전체(비유전율 $\varepsilon_r > 1$)**를 채우면 유전체 내부 분자가 전기장에 정렬해 내부 전기장을 약화시키므로, 같은 전압에 더 많은 전하를 저장할 수 있어 $C$가 $\varepsilon_r$배 커진다.

### 전기장에 저장되는 에너지와 실무 용도

충전하는 동안 축전기 전압은 $0\,\mathrm{V}$에서 최종값 $V$까지 선형으로 올라가므로 평균 전압은 $V/2$다. 따라서 저장되는 전기 에너지는 다음과 같다.

\`\`\`math
U = \frac{1}{2} Q V = \frac{1}{2} C V^2 = \frac{Q^2}{2C}
\`\`\`

\`\`\`python
eps0 = 8.854e-12
c_pf = (eps0 * 4.5 * 0.01 / 0.0005) * 1e12  # A=100 cm^2, d=0.5 mm, 세라믹/유리 eps_r=4.5
c_uf = 100e-6
v = 6.0
print(f"평행판 축전기 C = {c_pf:.1f} pF")
print(f"100 uF @ 6 V -> Q = {c_uf * v * 1e6:.0f} uC, U = {0.5 * c_uf * v**2 * 1e3:.2f} mJ")
\`\`\`

\`\`\`output
평행판 축전기 C = 796.9 pF
100 uF @ 6 V -> Q = 600 uC, U = 1.80 mJ
\`\`\`

실제 전자 기판에서는 마이크로컨트롤러 전원 핀 바로 옆에 $0.1\,\mu\mathrm{F}$ 세라믹 축전기를 붙여 순간적인 전류 급증 때 전압이 출렁이지 않게 막는다(**디커플링/바이패스**). 축전기와 저항을 함께 연결했을 때 전압이 시간에 따라 어떻게 변하는지는 [[lesson:rc-charging]]에서 다룬다.

:::warn 흔한 실수
- **전압을 두 배로 올리면 전기용량 $C$도 바뀐다고 생각한다.** $C$는 판의 넓이 $A$, 간격 $d$, 유전체 $\varepsilon_r$로 고정된 부품 특성이다. 전압을 두 배로 올리면 $Q$가 $2$배, 저장 에너지 $U$가 $4$배가 된다.
- **저장 에너지를 $U = Q V$로 계산한다.** 충전 내내 전압이 $V$인 것이 아니라 $0$에서 $V$까지 커지므로 반드시 계수 $1/2$이 붙는다.
- **전해 축전기의 정격 전압이나 극성($+/-$)을 무시한다.** 정격 전압을 넘기거나 반대로 연결하면 절연층이 손상되어 파열할 수 있다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "처음 중성이던 축전기를 충전했더니 한쪽 판에 $+40\\,\\mu\\mathrm{C}$가 모였다. 다른 쪽 판의 전하는?",
      choices: ["$+40\\,\\mu\\mathrm{C}$", "$-40\\,\\mu\\mathrm{C}$", "$0\\,\\mu\\mathrm{C}$", "$-80\\,\\mu\\mathrm{C}$"],
      answer: 1,
      explanation: "한쪽 판에서 빠져나간 전자가 다른 판에 모이므로 두 판의 전하량 크기는 같고 부호가 반대다. 두 판을 합친 순전하는 0이므로 $+40\\,\\mu\\mathrm{C}$, $0$, $-80\\,\\mu\\mathrm{C}$는 전하 보존에 어긋난다.",
    },
    {
      key: "c2",
      question: "$50\\,\\mu\\mathrm{F}$인 축전기의 전압이 $4\\,\\mathrm{V}$다. 한쪽 판 전하의 크기는?",
      choices: ["$12.5\\,\\mu\\mathrm{C}$", "$46\\,\\mu\\mathrm{C}$", "$54\\,\\mu\\mathrm{C}$", "$200\\,\\mu\\mathrm{C}$"],
      answer: 3,
      explanation: "$Q = CV = 50\\,\\mu\\mathrm{F} \\times 4\\,\\mathrm{V} = 200\\,\\mu\\mathrm{C}$다. $12.5$는 나눗셈을, $46$과 $54$는 차와 합을 잘못 쓴 오답이다.",
    },
    {
      key: "c3",
      question: "같은 축전기에 걸린 전압을 두 배로 높였다. 저장된 에너지는 처음의 몇 배인가?",
      choices: ["1배", "2배", "4배", "8배"],
      answer: 2,
      explanation: "$U = \\frac{1}{2}CV^2$에서 $C$가 일정하므로 전압이 2배가 되면 저장 에너지는 $2^2 = 4$배가 된다. 2배는 전하량 $Q$의 변화 비율이다.",
    },
    {
      key: "c4",
      question: "두 축전기에 같은 전압을 걸었을 때 전기용량이 두 배인 쪽에 모이는 전하의 크기는?",
      choices: ["두 배다.", "절반이다.", "네 배다.", "그대로다."],
      answer: 0,
      explanation: "$Q = CV$에서 전압 $V$가 같으면 전하량 $Q$는 전기용량 $C$에 정비례해 두 배가 된다. 절반은 $C$가 반으로 줄었을 때이고, 네 배는 $C$가 아니라 $V$가 두 배일 때 에너지 변화 비율이다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
c = 100e-6
u1 = 0.5 * c * (5.0 ** 2)
u2 = 0.5 * c * (10.0 ** 2)
print(round(u2 / u1, 1))
`,
      expected: "4.0",
      explanation: "저장 에너지 $U = \\frac{1}{2}CV^2$는 전압의 제곱에 비례하므로 전압이 5 V에서 10 V로 2배가 되면 에너지는 4.0배가 된다.",
    },
  ],
  references: [
    { title: "OpenStax · Capacitors and Capacitance", url: "https://openstax.org/books/university-physics-volume-2/pages/8-1-capacitors-and-capacitance", note: "평행판 구조와 유전체, 전기용량 (영문)" },
    { title: "OpenStax · Energy Stored in a Capacitor", url: "https://openstax.org/books/university-physics-volume-2/pages/8-3-energy-stored-in-a-capacitor", note: "충전할 때 한 일과 저장된 에너지 (영문)" },
  ],
});
