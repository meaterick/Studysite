import { defineLesson, md } from "../../kit";

export default defineLesson({
  id: "capacitance",
  title: "축전기의 전하와 에너지",
  tier: "supplement",
  requires: ["electric-potential"],
  goal: "전기용량과 전압이 주어졌을 때 축전기의 한쪽 판에 모인 전하의 크기와 저장 에너지를 계산한다.",
  why: "축전기는 전압이 변할 때 전하를 받아들이거나 내보낸다. 이 성질은 전원 전압을 안정시키거나 시간을 재는 회로에 쓰인다.",
  body: md`
### 도체 두 개에 전하를 나누어 둔다

**축전기**는 얇은 절연층이나 공간을 사이에 두고 도체 두 개를 마주 놓은 부품이다. 전원에 연결하여 충전하면 전자는 도선과 전원을 거쳐 한쪽 도체에서 다른 쪽으로 옮겨 간다. 한 판에 $+Q$, 다른 판에 $-Q$가 모여 그 사이에 전기장이 형성된다. 두 판의 순전하를 더하면 0이고, $Q$는 한쪽 판에 모인 전하의 크기다.

\`\`\`image
src: /images/electromagnetism/capacitor-field.png
alt: 양전하가 모인 왼쪽 판과 음전하가 모인 오른쪽 판 사이에서 전기장이 왼쪽에서 오른쪽으로 향한다.
caption: 평행한 두 판의 중앙 부근에서는 전기장이 양전하가 모인 판에서 음전하가 모인 판 쪽으로 향한다.
credit: Studysite 도식
width: 1040
height: 520
\`\`\`

### 전기용량은 전압 1 V당 모이는 전하량이다

**전기용량** $C$는 축전기의 전압에 비례해 판에 얼마나 많은 전하가 모이는지 나타낸다. 단위는 **패럿(F)**이다. $1\,\mathrm{F}=1\,\mathrm{C/V}$이며, 식의 변수 $C$는 전기용량, 단위 $\mathrm{C}$는 쿨롬이다.

\`\`\`math
Q = CV
\`\`\`

마이크로 기호 $\mu$는 100만분의 1을 뜻한다. 전기용량에 마이크로패럿을 쓰면 전압(V)을 곱해서 전하량을 마이크로쿨롬으로 구할 수 있다. 예를 들어 $100\,\mu\mathrm F$에 6 V를 가하면 한쪽 판의 전하량 크기는 $100 \cdot 6 = 600\,\mu\mathrm C$다.

### 전기장에 저장되는 에너지

전하를 더 옮길수록 전압이 0 V부터 최종값 $V$까지 올라간다. 일정한 전기용량을 가진 축전기에서 전압은 옮긴 전하량에 비례하므로, 충전 과정에서 전하 1 C당 평균적으로 필요한 에너지는 $V/2$이다. 그래서 저장되는 에너지는 $U=QV/2=CV^2/2$이다.

:::example 100 µF 축전기를 6 V로 충전
전하량은 $Q=600\,\mu\mathrm C$이다. 여기에 평균 전압 3 V를 곱하면 $U=1\,800\,\mu\mathrm J=1.8\,\mathrm{mJ}$이다. 1 mJ는 1000 µJ다.
:::

충전되지 않은 축전기를 저항과 함께 전원에 연결하면 축전기의 전압은 시간에 따라 올라간다. [[lesson:rc-charging]]에서 변화 속도를 계산한다.
`,
  checks: [
    {
      key: "c1",
      question: "처음 중성이던 축전기를 충전했더니 한쪽 판에 $+40\\,\\mu\\mathrm C$가 모였다. 다른 쪽 판의 전하는?",
      choices: ["$+40\\,\\mu\\mathrm C$", "$-40\\,\\mu\\mathrm C$", "$0\\,\\mu\\mathrm C$", "$-80\\,\\mu\\mathrm C$"],
      answer: 1,
      explanation: "모델에서 한쪽 판이 잃은 전하만큼 다른 판이 얻으므로 두 판의 전하량 크기가 같고 부호가 반대다. 두 판을 더한 순전하가 0이다.",
    },
    {
      key: "c2",
      question: "$50\\,\\mu\\mathrm F$인 축전기의 전압이 4 V다. 한쪽 판 전하의 크기는?",
      choices: ["$12.5\\,\\mu\\mathrm C$", "$46\\,\\mu\\mathrm C$", "$54\\,\\mu\\mathrm C$", "$200\\,\\mu\\mathrm C$"],
      answer: 3,
      explanation: "전하량은 전기용량에 전압을 곱한 값이다. $50 \\cdot 4=200\\,\\mu\\mathrm C$이고, 전기용량을 전압으로 나누면 쿨롬 단위가 되지 않는다.",
    },
    {
      key: "c3",
      question: "같은 축전기에 걸린 전압을 두 배로 높였다. 저장된 에너지는 처음의 몇 배인가?",
      choices: ["1배", "2배", "4배", "8배"],
      answer: 2,
      explanation: "저장 에너지는 전압의 제곱에 비례해 네 배가 된다. 전하량은 전압에 비례해 두 배가 된다.",
    },
    {
      key: "c4",
      question: "두 축전기에 같은 전압을 걸었을 때 전기용량이 두 배인 쪽에 모이는 전하의 크기는?",
      choices: ["두 배다.", "절반이다.", "네 배다.", "그대로다."],
      answer: 0,
      explanation: "$V$가 일정하면 $Q=CV$에서 전기용량을 두 배로 했을 때 $Q$도 두 배다. 전하량이 절반이 되는 경우는 같은 전압에서 전기용량을 절반으로 줄인 경우다.",
    },
  ],
  references: [
    { title: "OpenStax · Capacitors and Capacitance", url: "https://openstax.org/books/university-physics-volume-2/pages/8-1-capacitors-and-capacitance", note: "평행판 구조와 전기용량을 설명한다 (영문)" },
    { title: "OpenStax · Energy Stored in a Capacitor", url: "https://openstax.org/books/university-physics-volume-2/pages/8-3-energy-stored-in-a-capacitor", note: "충전할 때 한 일과 저장된 에너지를 계산한다 (영문)" },
  ],
});
