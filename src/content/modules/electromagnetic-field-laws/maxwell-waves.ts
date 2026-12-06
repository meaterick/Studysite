import { defineLesson, md } from "../../kit";

export default defineLesson({
  id: "maxwell-waves",
  title: "맥스웰 방정식으로 읽는 평면 전자기파",
  tier: "core",
  requires: ["ampere-maxwell", "electromagnetic-waves"],
  goal: "맥스웰 방정식의 네 관계를 구별하고, 진공 평면파의 전기장과 자기장의 방향과 진폭비를 계산한다.",
  why: "전자기파는 전기장과 자기장이 함께 변하며 공간을 이동하는 현상이다. 진공 평면파의 두 장을 연결하면 측정한 전기장으로 자기장 진폭과 에너지 전달률을 구할 수 있다.",
  body: md`
### 닫힌 면과 닫힌 경로에서 읽는 네 관계

맥스웰 방정식은 전기장과 자기장에 관한 네 법칙으로 이루어진다. 여기에서는 앞에서 쓴 면과 경로를 이용한 적분형의 의미를 정리한다.

| 무엇을 합하는가 | 법칙 | 결과를 정하는 양 |
| --- | --- | --- |
| 폐곡면의 전기선속 | 전기장에 대한 가우스 법칙 | 내부 알짜전하를 $\varepsilon_0$으로 나눈 값 |
| 폐곡면의 자기선속 | 자기장에 대한 가우스 법칙 | 들어오는 선속과 나가는 선속을 합한 0 |
| 닫힌 경로의 전기장 순환 | 패러데이 법칙 | 경로를 채운 면을 지나는 자기선속의 변화율에 음의 부호를 붙인 값 |
| 닫힌 경로의 자기장 순환 | 앙페르–맥스웰 법칙 | 그 면의 전도전류와 전기선속 변화에 따른 변위전류 |

폐곡면을 $S$, 닫힌 경로를 $L$로 쓰면 위 네 관계를 다음과 같이 나타낼 수 있다. 마지막 두 식에서 $\Phi_B$와 $\Phi_E$는 $L$을 테두리로 하는 면을 지나는 자기선속과 전기선속이다.

\`\`\`math
\begin{aligned}
\oint_S \mathbf E\cdot d\mathbf A &= \frac{Q_{\mathrm{in}}}{\varepsilon_0} \\
\oint_S \mathbf B\cdot d\mathbf A &= 0 \\
\oint_L \mathbf E\cdot d\boldsymbol{\ell} &= -\frac{d\Phi_B}{dt} \\
\oint_L \mathbf B\cdot d\boldsymbol{\ell} &= \mu_0\left(I_{\mathrm{in}}+\varepsilon_0\frac{d\Phi_E}{dt}\right)
\end{aligned}
\`\`\`

[[lesson:electromagnetic-induction]]에서 계산한 코일 한 바퀴의 유도 기전력은 패러데이 법칙의 전기장 순환에 해당한다. 이 표에서는 고정된 경로를 사용한다. 코일이 움직이는 경우에는 움직이는 도체가 자기장에서 받는 힘도 기전력에 기여할 수 있다.

### 진공에서도 전기장과 자기장의 변화가 함께 전달된다

전하와 전류가 없는 진공에서도 시간에 따라 변하는 자기장은 전기장 순환을, 변하는 전기장은 자기장 순환을 나타내는 두 식으로 연결된다. 이 결합으로 장의 변화가 $c=1/\sqrt{\mu_0\varepsilon_0}$의 속력으로 전달되는 파동 해가 나온다. [[lesson:electromagnetic-waves]]에서 사용한 진공의 빛의 속력 $c$가 이 값이다.

**평면파**에서는 같은 위상인 위치들이 진행 방향에 수직인 평면을 이룬다. 선형 편광 평면파의 전기장 방향은 한 축을 따라 왕복한다. 자기장은 전기장에 수직이며 두 장 모두 진행 방향에 수직이다. 오른손으로 전기장 방향에서 자기장 방향으로 돌리면 엄지의 방향이 파동의 진행 방향이다.

[[diagram:em-plane-wave-directions]]

진공 평면파의 두 장은 같은 위치에서 동시에 최댓값에 이른다. 전기장 진폭 $E_0$과 자기장 진폭 $B_0$은 $E_0=cB_0$을 만족한다. 예를 들어 $E_0=120$ V/m이면 $B_0=120/(3.0\times10^8)=4.0\times10^{-7}$ T, 즉 $0.40\,\mu\mathrm T$다.

### 파동이 전달하는 에너지

파동 진행 방향에 수직인 면을 통과하는 평균 전력을 그 면의 넓이로 나눈 값을 **평균 세기**라고 한다. 진공의 정현 평면파에서는 $I_{\mathrm{avg}}=\varepsilon_0 cE_0^2/2$이며 단위는 $\mathrm{W/m^2}$이다. 예제의 120 V/m를 대입하면 약 $19.1\,\mathrm{W/m^2}$이다. 나머지 조건을 고정하고 전기장 진폭만 두 배로 바꾸면 평균 세기는 네 배가 된다.

:::warn 총 선속과 장의 크기를 구별한다
전하가 없는 진공 영역을 감싼 폐곡면에서는 전기선속과 자기선속을 각각 합하면 0이다. 그래도 이 영역을 통과하는 평면파는 각 지점에서 전기장과 자기장을 갖는다. 같은 폐곡면의 들어오는 선속과 나가는 선속이 상쇄될 수 있다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "고정된 닫힌 경로의 전기장 순환과 직접 연결되는 양은?",
      choices: ["면의 전기선속 자체", "내부 알짜전하의 크기", "면의 자기선속의 시간 변화율", "전기장이 가장 큰 점의 위치"],
      answer: 2,
      explanation: "패러데이 법칙은 전기장 순환을 자기선속의 시간 변화율에 음의 부호를 붙인 값에 연결한다. 닫힌 면의 전기선속을 내부 알짜전하와 연결하는 법칙은 전기장에 대한 가우스 법칙이다.",
    },
    {
      key: "c2",
      question: "오른손 좌표계에서 전기장의 방향이 $+y$, 자기장의 방향이 $+z$인 진공 평면파의 진행 방향은?",
      choices: ["$+x$", "$+y$", "$-x$", "$+z$"],
      answer: 0,
      explanation: "오른손을 $+y$에서 $+z$ 방향으로 돌리면 엄지는 $+x$를 가리킨다. $-x$는 두 장의 순서를 반대로 계산하면 얻는 방향이다.",
    },
    {
      key: "c3",
      question: "진공 평면파의 전기장 진폭이 60 V/m다. 자기장 진폭은 얼마인가? $c=3.0\\times10^8$ m/s로 계산한다.",
      choices: ["$0.02\\,\\mu\\mathrm T$", "$0.40\\,\\mu\\mathrm T$", "$2.0\\,\\mu\\mathrm T$", "$0.20\\,\\mu\\mathrm T$"],
      answer: 3,
      explanation: "$B_0=E_0/c=2.0\\times10^{-7}$ T이며, 이는 0.20 µT이다. 0.40 µT는 전기장 진폭이 두 배인 120 V/m일 때의 값이다.",
    },
    {
      key: "c4",
      question: "진공의 같은 정현 평면파에서 전기장 진폭을 세 배로 높였다. 평균 세기는?",
      choices: ["세 배다.", "아홉 배다.", "그대로다.", "3분의 1이다."],
      answer: 1,
      explanation: "평균 세기는 $E_0^2$에 비례하므로 아홉 배다. 전기장 진폭에 선형으로 비례해 세 배가 되는 값은 자기장 진폭이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "전하와 전도전류가 없는 진공 영역을 평면파가 지날 때, 폐곡면의 총 선속과 닫힌 경로의 장 순환을 비교하라.",
      answer: md`
폐곡면이 감싼 전하가 0이므로 총 전기선속은 0이고, 총 자기선속도 0이다. 닫힌 경로의 순환을 계산할 때 사용하는 것은 경로를 테두리로 하는 면의 선속 변화다. 자기선속이 변하면 전기장 순환이 생길 수 있고, 전도전류가 0이어도 전기선속이 변하면 자기장 순환이 생길 수 있다.
`,
      keyPoints: ["진공의 폐곡면에서 총 전기선속과 총 자기선속은 각각 0이다.", "같은 진공에서 전기선속과 자기선속의 시간 변화가 닫힌 경로의 장 순환을 정할 수 있다."],
    },
  ],
  references: [
    { title: "OpenStax · Maxwell’s Equations and Electromagnetic Waves", url: "https://openstax.org/books/university-physics-volume-2/pages/16-1-maxwells-equations-and-electromagnetic-waves", note: "네 법칙의 적분형과 파동의 관계 (영문)" },
    { title: "OpenStax · Plane Electromagnetic Waves", url: "https://openstax.org/books/university-physics-volume-2/pages/16-2-plane-electromagnetic-waves", note: "진공 평면파의 진행 방향과 전기장·자기장 관계 (영문)" },
    { title: "OpenStax · Energy Carried by Electromagnetic Waves", url: "https://openstax.org/books/university-physics-volume-2/pages/16-3-energy-carried-by-electromagnetic-waves", note: "전기장 진폭으로 평균 세기 계산 (영문)" },
  ],
});
