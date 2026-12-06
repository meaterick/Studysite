import { defineLesson, md } from "../../kit";
import exercises from "./labs/gauss-law";

export default defineLesson({
  id: "gauss-law",
  title: "가우스 법칙으로 점전하의 전기장 구하기",
  tier: "core",
  requires: ["electric-flux"],
  goal: "가우스 법칙과 구대칭을 이용해 점전하에서 떨어진 거리의 전기장과 구 전체의 총 선속을 계산한다.",
  why: "전하 분포에 대칭성이 있으면 여러 위치의 전기장을 하나씩 구하는 대신, 닫힌 면의 선속으로 전기장을 계산할 수 있다.",
  body: md`
### 폐곡면 안의 알짜전하가 총 선속을 정한다

**가우스 법칙**에 따르면 폐곡면 $S$를 바깥으로 지나는 전기선속의 합은 그 안에 있는 알짜전하 $Q_{\mathrm{in}}$를 진공의 유전율 $\varepsilon_0$으로 나눈 값이다. $\oint_S$는 닫힌 면의 작은 조각을 모두 더한다는 뜻이다.

\`\`\`math
\Phi_E=\oint_S \mathbf E\cdot d\mathbf A=\frac{Q_{\mathrm{in}}}{\varepsilon_0}
\`\`\`

폐곡면 바깥에 있는 전하도 표면에서의 전기장에 영향을 줄 수 있다. 그 전하가 만드는 장의 총 선속은 폐곡면으로 들어오는 부분과 나가는 부분을 합하면 0이다. 그래서 오른쪽에는 안쪽의 알짜전하만 들어간다.

### 구대칭이면 전기장을 면 전체에서 같은 값으로 쓸 수 있다

진공의 양의 점전하 $q$를 중심으로 반지름 $r$인 구를 정한다. 전하를 중심으로 회전해도 문제의 배치가 같다. 따라서 구 표면의 전기장 크기는 어디서나 같고, 방향은 바깥을 향해 법선과 일치한다. 총 선속은 일정한 전기장 크기 $E$에 구의 넓이 $4\pi r^2$를 곱한 값이다.

\`\`\`math
E(4\pi r^2)=\frac{q}{\varepsilon_0}
\qquad\Longrightarrow\qquad
E=\frac{q}{4\pi\varepsilon_0 r^2}
\`\`\`

음의 점전하에서는 구의 바깥 방향을 기준으로 한 전기장 성분이 음수다. 방향은 중심을 향하고, 크기를 구할 때는 전하량의 절댓값을 사용한다.

### 손계산 예제

$q=1$ nC와 $\varepsilon_0\approx 8.85\times10^{-12}\,\mathrm{C^2/(N\,m^2)}$를 쓴다. 두 구 안의 전하는 같으므로 둘 다 총 선속이 약 $113\,\mathrm{N\,m^2/C}$이다.

| 구의 반지름 | 면적 비교 | 표면 전기장 크기 |
| --- | --- | --- |
| 0.10 m | 기준 | 약 899 N/C |
| 0.20 m | 네 배 | 약 225 N/C |

\`\`\`python
from math import pi

charge = 1e-9
epsilon_0 = 8.85e-12
flux = charge / epsilon_0
for radius in (0.10, 0.20):
    field = flux / (4 * pi * radius ** 2)
    print(f"{radius:.2f} m: {field:.0f} N/C")
\`\`\`

\`\`\`output
0.10 m: 899 N/C
0.20 m: 225 N/C
\`\`\`

:::warn 법칙과 계산에 쓴 대칭을 구별한다
가우스 법칙은 어떤 폐곡면에서도 성립한다. 이 예제에서 $E$를 합 바깥으로 꺼낼 수 있는 이유는 중심 점전하의 구대칭으로 각 점의 전기장 크기와 법선에 대한 각도를 알기 때문이다.
:::
`,
  exercises,
  checks: [
    {
      key: "c1",
      question: "폐곡면 안에 $+3$ nC와 $-1$ nC, 바깥에 $+5$ nC의 점전하가 있다. 법칙에 들어가는 알짜전하는?",
      choices: ["$+2$ nC", "$+3$ nC", "$+4$ nC", "$+7$ nC"],
      answer: 0,
      explanation: "폐곡면 안의 전하를 부호까지 합하면 $3-1=2$ nC다. 7 nC는 폐곡면 밖의 5 nC까지 전부 더한 값이다.",
    },
    {
      key: "c2",
      question: "같은 점전하를 둘러싼 구의 반지름을 두 배로 늘렸다. 표면 전기장 크기와 총 선속은 각각 어떻게 되는가?",
      choices: ["전기장 절반, 선속 네 배", "전기장 두 배, 선속 그대로", "전기장 4분의 1, 선속 그대로", "전기장 그대로, 선속 4분의 1"],
      answer: 2,
      explanation: "구의 넓이가 네 배가 되고 총 선속은 내부 전하가 같아 유지된다. 따라서 전기장 크기는 4분의 1이다. 점전하의 거리 의존성은 거리의 제곱으로 정해진다.",
    },
    {
      key: "c3",
      question: "폐곡면의 총 전기선속이 0일 때 어떤 결론이 항상 성립하는가?",
      choices: ["표면 모든 곳의 전기장이 0이다.", "면 내부의 알짜전하가 0이다.", "면 바깥의 알짜전하가 0이다.", "면 위의 전기장 크기가 일정하다."],
      answer: 1,
      explanation: "가우스 법칙에서 $Q_{\\mathrm{in}}=\\varepsilon_0\\Phi_E$이므로 총 선속이 0이면 안쪽 알짜전하도 0이다. 균일한 장 속의 상자에는 장이 존재해도 반대쪽 면의 선속이 상쇄된다.",
    },
    {
      key: "c4",
      question: "중심 점전하 하나를 둘러싸는 구에서 $\\Phi_E=E(4\\pi r^2)$로 계산할 수 있는 근거는?",
      choices: ["구가 전도성 물질로 만들어졌다.", "구 바깥에 다른 구가 존재한다.", "각 점에서 장이 접선 방향이다.", "각 점에서 장의 크기가 같고 방사 방향이다."],
      answer: 3,
      explanation: "중심 점전하의 구대칭에 따라 장의 크기는 구 표면에서 같고 방향은 표면에 수직이다. 접선 방향 장의 성분은 면을 통과하는 선속에 기여하지 않는다.",
    },
  ],
  references: [
    { title: "OpenStax · Applying Gauss’s Law", url: "https://openstax.org/books/university-physics-volume-2/pages/6-3-applying-gausss-law", note: "구대칭에서 전기장 계산, 대칭 종류별 폐곡면 선택 (영문)" },
  ],
});
