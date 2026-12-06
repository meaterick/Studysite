import { defineLesson, md } from "../../kit";

export default defineLesson({
  id: "ampere-maxwell",
  title: "앙페르 법칙과 변위전류",
  tier: "core",
  requires: ["gauss-law", "magnetic-field"],
  goal: "긴 직선 도선의 자기장 크기를 구하고, 충전 중인 축전기의 두 면에서 변위전류가 필요한 이유를 설명한다.",
  why: "직선 도선의 자기장을 계산하려면 전류를 둘러싼 경로를 고른다. 같은 계산을 축전기가 충전되는 상황까지 넓히면 변하는 전기장도 자기장에 관여함을 설명할 수 있다.",
  body: md`
### 닫힌 경로를 따라 자기장을 더한다

[[lesson:magnetic-field]]에서 오른손 법칙으로 도선 주위 자기장의 방향을 찾았다. 이제 크기를 구한다. 경로를 잘게 나눈 뒤 각 조각에서 경로 방향 자기장 성분에 그 조각의 길이를 곱해 더한다. 닫힌 경로에서 이 합을 자기장의 **순환**이라 한다.

일정한 전류가 흐르는 상황에서 **앙페르 법칙**은 자기장 순환이 $\mu_0 I_{\mathrm{in}}$과 같다고 알려 준다. $I_{\mathrm{in}}$은 그 경로를 테두리로 하는 면을 통과하는 알짜 전류다. 경로를 도는 방향과 양의 전류 방향은 오른손으로 연결한다.

### 긴 직선 도선에는 원형 경로를 고른다

직선 도선의 가운데 부분에서 도선이 충분히 길다고 가정한다. 도선을 중심으로 반지름 $r$인 원을 그리면 원 위의 자기장 크기 $B$가 같다. 방향은 원의 접선과 일치한다. 전류 방향에 맞게 경로를 돌면 순환은 자기장 크기와 원 둘레의 곱이다.

\`\`\`math
B(2\pi r)=\mu_0 I
\qquad\Longrightarrow\qquad
B=\frac{\mu_0 I}{2\pi r}
\`\`\`

$I=0.50$ A, $r=0.02$ m이고 $\mu_0\approx 4\pi\times10^{-7}\,\mathrm{T\,m/A}$이면 $B=5.0\,\mu\mathrm T$이다. 거리만 0.04 m로 늘리면 $2.5\,\mu\mathrm T$이다. 이 도선에서 $B$는 거리에 반비례한다. 구대칭 점전하 계산에서 나온 $1/r^2$는 면적 $4\pi r^2$를 사용한 결과다.

### 축전기가 충전될 때는 전기선속 변화도 센다

축전기에 연결된 도선을 둘러싸는 원형 경로를 생각한다. 하나의 경로를 테두리로 하는 면을 두 가지로 잡을 수 있다. 평평한 면은 도선을 자르고, 휘어진 면은 판 사이를 지난다. 면을 통과하는 전도전류만 사용하면 한 면에서는 전류가 잡히고 다른 면에서는 0이어서 같은 경로에서 계산 결과가 달라진다.

충전되는 동안 판 사이의 전기장이 변한다. 맥스웰은 면을 통과하는 전기선속의 변화율에 $\varepsilon_0$를 곱한 **변위전류** $I_{\mathrm d}$를 포함시켰다. 진공의 이상적인 평행판 축전기에서 가장자리 효과를 무시하면 $\Phi_E=Q/\varepsilon_0$이므로 $I_{\mathrm d}=dQ/dt$이다. 이 값은 도선이 판에 전하를 공급하는 전류와 같다.

\`\`\`math
I_{\mathrm d}=\varepsilon_0\frac{d\Phi_E}{dt}
\qquad
\oint\mathbf B\cdot d\boldsymbol{\ell}=\mu_0 (I_{\mathrm{in}}+I_{\mathrm d})
\`\`\`

:::example 전류 측정값으로 비교한다
도선이 축전기의 판에 2.0 mA를 공급하는 순간, 도선을 지나는 면에는 약 2.0 mA의 전도전류가 잡힌다. 판 사이로 잡은 면에는 전기선속이 변하며 같은 크기의 변위전류 항이 생긴다. 판 사이에 끼운 진공에서는 전하가 건너가지 않아도 장이 변한다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "매우 긴 직선 도선에서 거리 2 cm의 자기장이 5.0 µT다. 같은 전류에서 거리 4 cm의 자기장은?",
      choices: ["1.25 µT", "2.5 µT", "5.0 µT", "10.0 µT"],
      answer: 1,
      explanation: "$B=\\mu_0I/(2\\pi r)$이므로 거리가 두 배일 때 자기장은 절반인 2.5 µT다. 1.25 µT는 거리의 제곱에 반비례한다고 놓았을 때의 값이다.",
    },
    {
      key: "c2",
      question: "긴 직선 도선을 중심으로 잡은 원 위에서 자기장의 방향은?",
      choices: ["원의 중심을 향한다.", "원에서 바깥으로 향한다.", "도선과 나란하다.", "원의 접선을 따른다."],
      answer: 3,
      explanation: "오른손 엄지를 전류 방향으로 두면 나머지 손가락은 원을 감아 돈다. 반지름 방향은 원의 접선과 수직이다.",
    },
    {
      key: "c3",
      question: "이상적인 진공 평행판 축전기에 2.0 mA의 전류로 전하를 공급한다. 판 사이 면의 변위전류 크기는?",
      choices: ["0 mA", "1.0 mA", "2.0 mA", "4.0 mA"],
      answer: 2,
      explanation: "전기선속이 $Q/\\varepsilon_0$이므로 변위전류는 $dQ/dt$인 2.0 mA다. 그 순간 진공 사이를 직접 건너는 전도전류는 0이다.",
    },
    {
      key: "c4",
      question: "판 사이에 전기장이 남아 있는 이상적인 축전기에서 전하량이 일정하다. 이때 변위전류는?",
      choices: ["0이다.", "전기장 크기에 비례한다.", "전기장 세기의 역수다.", "면적만큼 계속 증가한다."],
      answer: 0,
      explanation: "축전기의 전하량과 전기선속이 일정하면 선속의 시간 변화율은 0이다. 변위전류는 전기장 세기 자체보다 전기선속이 변하는 속도로 정해진다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "축전기에 전류가 흐를 때 같은 닫힌 경로를 테두리로 하는 두 면이 자기장 순환을 같은 값으로 주는 이유를 설명하라.",
      answer: md`
도선을 통과시키는 면에서는 도선 전류를 센다. 이상적인 판 사이를 지나게 만든 면에서는 전기선속이 변한다. 변위전류는 $\varepsilon_0 d\Phi_E/dt=dQ/dt$와 같아 도선 전류와 같은 크기다. 앙페르–맥스웰 법칙은 전도전류와 변위전류 항을 함께 세므로 같은 경로의 순환을 같은 값으로 준다.
`,
      keyPoints: ["도선을 자르는 면과 판 사이를 지나는 면은 같은 경로를 테두리로 쓴다.", "판 사이의 변위전류가 도선의 전도전류와 같은 값을 보완한다."],
    },
  ],
  references: [
    { title: "OpenStax · Ampère’s Law", url: "https://openstax.org/books/university-physics-volume-2/pages/12-5-amperes-law", note: "긴 직선 도선을 둘러싼 경로에서 자기장 계산 (영문)" },
    { title: "OpenStax · Maxwell’s Equations and Electromagnetic Waves", url: "https://openstax.org/books/university-physics-volume-2/pages/16-1-maxwells-equations-and-electromagnetic-waves", note: "두 면을 비교하는 축전기 예제와 변위전류 (영문)" },
  ],
});
