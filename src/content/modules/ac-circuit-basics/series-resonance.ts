import { defineLesson, md } from "../../kit";

export default defineLesson({
  id: "series-resonance",
  title: "직렬 RLC 회로와 공진",
  tier: "supplement",
  requires: ["rc-low-pass"],
  goal: "직렬 RLC 회로에서 두 리액턴스가 같아지는 주파수를 구하고 그때 전원 전류가 최대인 이유를 설명한다.",
  why: "특정 주파수 부근의 신호를 골라내는 회로에는 주파수에 따라 반대 방향으로 변하는 두 리액턴스를 이용할 수 있다.",
  body: md`
### 같은 전류에 대한 세 전압

저항 $R$, 인덕터 $L$, 축전기 $C$를 이상적인 정현파 전원에 직렬로 연결한다. [[lesson:ac-reactance]]에서 확인했듯이 인덕터 전압은 전류보다 90° 앞서고 축전기 전압은 전류보다 90° 뒤진다. 두 전압은 위상이 180° 달라 같은 시각에 반대 부호를 갖는다. 저항 전압과 합산할 때 리액턴스 쪽의 크기는 $X_L-X_C$의 절댓값이다.

이 회로에서 전원 전압 진폭을 전류 진폭으로 나눈 값은 **임피던스의 크기** $Z$이다.

\`\`\`math
Z=\sqrt{R^2+(X_L-X_C)^2}
\`\`\`

### 두 리액턴스가 같아지는 주파수

주파수가 낮으면 $X_C$가 크고, 높으면 $X_L$이 크다. $X_L=X_C$가 되는 주파수에서는 위 식에서 $Z=R$이 된다. 저항이 양수이고 입력 전압 진폭이 일정할 때 이 주파수에서 전류 진폭이 최대다. 이 조건을 **직렬 공진**이라고 한다.

\`\`\`math
2\pi f_0L=\frac{1}{2\pi f_0 C}
\qquad\Longrightarrow\qquad
f_0=\frac{1}{2\pi\sqrt{LC}}
\`\`\`

### 손계산 예제

$L=10$ mH, $C=100\,\mu\mathrm F$, $R=20\,\Omega$이고 입력 진폭은 2 V다. SI 단위로 $LC=0.010\times0.0001=10^{-6}\,\mathrm{s^2}$이다. $\sqrt{LC}=0.001$ s이므로 $f_0\approx159$ Hz이다. 이때 $X_L=X_C=10\,\Omega$이고, 최대 전류 진폭은 $2/20=0.10$ A다.

:::warn 전류가 흐르는 공진 상태
위 예제에서 인덕터와 축전기의 전압 진폭은 각각 $0.10\times10=1$ V이다. 두 전압이 반대 위상이라 합이 0이지만, 부품마다 전압과 저장 에너지가 있다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "입력 전압 진폭이 일정한 직렬 RLC 회로에서 전류 진폭이 최대가 되는 조건은?",
      choices: ["$X_L=2X_C$", "$X_L=X_C$", "$R=X_L+X_C$", "$R=2X_C$"],
      answer: 1,
      explanation: "두 리액턴스가 같을 때 $X_L-X_C$가 0이라 $Z=R$로 가장 작다. $X_L$이 $X_C$의 두 배일 때는 리액턴스 항의 크기가 $X_C$로 남는다.",
    },
    {
      key: "c2",
      question: "인덕턴스를 네 배로 바꾸고 전기용량은 고정한다. 공진 주파수는?",
      choices: ["네 배다.", "두 배다.", "4분의 1이다.", "절반이다."],
      answer: 3,
      explanation: "$f_0$는 $LC$의 제곱근에 반비례한다. $LC$가 네 배면 제곱근은 두 배가 되므로 공진 주파수는 절반이다. 4분의 1은 제곱근을 생략했을 때의 값이다.",
    },
    {
      key: "c3",
      question: "위상 차이가 180°이고 진폭이 서로 같은 두 부품 전압의 합은?",
      choices: ["모든 시각에 0 V다.", "진폭이 두 배인 정현파다.", "반 주기에서만 0 V다.", "진폭이 같은 정현파다."],
      answer: 0,
      explanation: "한 전압이 양수인 순간 다른 전압은 같은 크기의 음수라 어느 때나 합이 0이다. 진폭이 두 배인 경우는 두 전압의 위상이 같을 때다.",
    },
  ],
  references: [
    { title: "OpenStax · RLC Series Circuits with AC", url: "https://openstax.org/books/university-physics-volume-2/pages/15-3-rlc-series-circuits-with-ac", note: "직렬 RLC 회로의 임피던스와 공진 (영문)" },
  ],
});
