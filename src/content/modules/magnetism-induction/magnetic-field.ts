import { defineLesson, md, py } from "../../kit";

export default defineLesson({
  id: "magnetic-field",
  title: "자석과 전류가 만드는 자기장",
  tier: "core",
  requires: ["dc-circuits"],
  goal: "오른손 법칙으로 막대자석과 직선 도선 주변의 자기장 방향을 판단하고, 직선 도선의 자기장 크기를 계산한다.",
  why: "전류가 자기장을 만든다는 원리는 전자석, 릴레이, 스피커, 전동기, 전류 센서의 출발점이다.",
  body: md`
### 자석과 자기장의 크기 감각(테슬라)

막대자석에는 N극과 S극이 있고 같은 극끼리는 밀어내며 다른 극끼리는 끌어당긴다. 자석이나 전류 주변 공간에서 나침반 바늘의 **N극이 가리키는 방향**을 **자기장($\vec{B}$)**의 방향으로 정한다. 자석 밖에서는 자기력선이 N극에서 나와 S극으로 들어가고, 자석 내부에서는 S극에서 N극으로 이어져 항상 닫힌 고리를 이룬다.

자기장 크기의 단위는 **테슬라($\mathrm{T}$)**다. $1\,\mathrm{T}$는 매우 큰 자기장이므로 일상과 기기별 크기를 표로 익혀 둔다.

| 대상 | 대표 자기장 크기 $B$ |
| --- | --- |
| 지구 자기장(지표면) | 약 $30 \sim 60\,\mu\mathrm{T}$ ($5 \times 10^{-5}\,\mathrm{T}$) |
| 냉장고 자석 표면 | 약 $5\,\mathrm{mT}$ ($5 \times 10^{-3}\,\mathrm{T}$) |
| 네오디뮴 영구자석 표면 | 약 $0.3 \sim 1.0\,\mathrm{T}$ |
| 병원용 MRI 장비 | $1.5 \sim 3.0\,\mathrm{T}$ |

### 직선 도선 전류가 만드는 자기장: 방향과 크기

곧은 도선에 전류 $I$가 흐르면 도선을 중심으로 동심원 모양의 자기장이 생긴다.

- **방향(오른손 나사 법칙)**: 오른손 엄지를 **관습적 전류 방향**([[lesson:electric-current]])으로 펴면, 감아쥔 네 손가락의 방향이 자기장 방향이다. 전류가 관찰자 쪽으로 나오면 반시계, 멀어지면 시계 방향이다.
- **크기(암페어 법칙 결과)**: 매우 긴 직선 도선에서 수직 거리 $r$만큼 떨어진 지점의 자기장 크기는 다음과 같다.

\`\`\`math
B = \frac{\mu_0 I}{2\pi r}, \qquad \mu_0 = 4\pi \times 10^{-7}\,\mathrm{T\cdot m/A}
\`\`\`

여기서 $\mu_0$는 진공 투자율이다. 전류 $I$가 $2$배면 자기장도 $2$배, 거리 $r$이 $2$배 멀어지면 자기장은 $1/2$배가 된다(쿨롱 법칙의 $1/r^2$와 달리 직선 도선은 $1/r$에 반비례한다).

\`\`\`image
src: /images/electromagnetism/wire-magnetic-field.png
alt: 직선 도선의 단면에서 전류가 관찰자 쪽이면 자기장이 반시계 방향이고, 전류가 관찰자에게서 멀어지면 시계 방향이다.
caption: 점은 화면 밖으로 나오는 전류, 십자 표시는 화면 안으로 들어가는 전류다. 바깥 원의 화살표는 도선 주위의 자기장 방향이다.
credit: Studysite 도식
width: 1040
height: 520
\`\`\`

\`\`\`python
import math

mu0 = 4 * math.pi * 1e-7
current = 5.0  # 5 A
for r_cm in (1, 2, 5):
    b_ut = (mu0 * current / (2 * math.pi * (r_cm / 100))) * 1e6
    print(f"I = {current:.0f} A, r = {r_cm} cm -> B = {b_ut:.1f} uT")
\`\`\`

\`\`\`output
I = 5 A, r = 1 cm -> B = 100.0 uT
I = 5 A, r = 2 cm -> B = 50.0 uT
I = 5 A, r = 5 cm -> B = 20.0 uT
\`\`\`

:::warn 흔한 실수
- **전자 이동 방향으로 오른손 엄지를 맞춘다.** 오른손 법칙은 항상 **관습적 전류($+ \to -$)** 방향을 기준으로 쓴다.
- **직선 도선의 자기장도 거리 제곱($1/r^2$)에 반비례한다고 착각한다.** 긴 직선 도선은 $B = \frac{\mu_0 I}{2\pi r}$로 거리의 **1제곱($1/r$)**에 반비례한다.
- **자석의 자기력선이 N극에서 시작해 S극에서 끝난다고 생각한다.** 자기 홀극은 존재하지 않으므로 자기력선은 자석 내부를 거쳐 항상 끊어지지 않는 닫힌 고리를 만든다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "작은 나침반 바늘이 자석의 자기장 방향으로 자유롭게 정렬할 때, 자기장 방향을 나타내는 쪽은?",
      choices: ["바늘의 S극 방향", "바늘의 N극 방향", "바늘 축에 수직인 방향", "N극과 S극 사이의 가운데 방향"],
      answer: 1,
      explanation: "자기장의 방향은 작은 나침반 바늘의 N극이 가리키는 쪽으로 정의한다. S극은 자기장과 반대 방향을 가리킨다.",
    },
    {
      key: "c2",
      question: "막대자석 바깥쪽에서 자기력선의 방향은?",
      choices: ["S극에서 N극으로", "자석 가운데에서 양쪽 극으로", "두 극에서 자석 가운데로", "N극에서 S극으로"],
      answer: 3,
      explanation: "막대자석 바깥에서는 N극에서 나와 S극으로 향하고, 자석 내부에서는 S극에서 N극으로 이어져 닫힌 고리를 이룬다.",
    },
    {
      key: "c3",
      question: "직선 도선의 끝을 보고 있다. 관습적 전류가 나를 향해 나올 때 그 도선이 만드는 자기장 방향은?",
      choices: ["반시계 방향", "시계 방향", "나에게 곧장 다가오는 방향", "나에게서 곧장 멀어지는 방향"],
      answer: 0,
      explanation: "오른손 엄지를 자신 쪽으로 향하게 하면 나머지 네 손가락은 반시계 방향으로 감긴다. 시계 방향은 전류가 멀어질 때다.",
    },
    {
      key: "c4",
      question: "같은 직선 도선의 전류 방향만 반대로 바꾼다. 그 도선 때문에 생기는 자기장은?",
      choices: ["도선과 평행해진다.", "도선에서 바깥으로 곧게 향한다.", "같은 원을 따라 반대 방향을 향한다.", "같은 원을 따라 같은 방향을 향한다."],
      answer: 2,
      explanation: "오른손 엄지 방향이 반대가 되면 손가락이 감기는 방향도 정반대가 된다. 자기력선은 여전히 도선을 중심으로 한 동심원이다.",
    },
    {
      key: "c5",
      question: "긴 직선 도선에 $5\\,\\mathrm{A}$가 흐를 때 도선에서 $2\\,\\mathrm{cm}$ 떨어진 지점의 자기장 크기는 약 얼마인가? ($\\mu_0 = 4\\pi \\times 10^{-7}\\,\\mathrm{T\\cdot m/A}$)",
      choices: ["$25\\,\\mu\\mathrm{T}$", "$50\\,\\mu\\mathrm{T}$", "$100\\,\\mu\\mathrm{T}$", "$200\\,\\mu\\mathrm{T}$"],
      answer: 1,
      explanation: "$B = \\frac{\\mu_0 I}{2\\pi r} = \\frac{(4\\pi \\times 10^{-7}) \\times 5}{2\\pi \\times 0.02} = \\frac{2 \\times 10^{-7} \\times 5}{0.02} = 50\\,\\mu\\mathrm{T}$다. $100\\,\\mu\\mathrm{T}$는 $1\\,\\mathrm{cm}$에서의 값이다.",
    },
  ],
  predicts: [
    {
      key: "p1",
      code: py`
import math
mu0 = 4 * math.pi * 1e-7
b1 = mu0 * 10.0 / (2 * math.pi * 0.05)
b2 = mu0 * 10.0 / (2 * math.pi * 0.10)
print(round(b1 / b2, 1))
`,
      expected: "2.0",
      explanation: "긴 직선 도선의 자기장은 거리 $r$에 반비례하므로 거리가 $5\\,\\mathrm{cm}$에서 $10\\,\\mathrm{cm}$로 2배 멀어지면 자기장은 절반이 되어 비율은 2.0이다.",
    },
  ],
  references: [
    { title: "OpenStax · Magnetic Fields and Their Sources (11.1, 12.1~12.2)", url: "https://openstax.org/books/university-physics-volume-2/pages/12-2-magnetic-field-due-to-a-thin-straight-wire", note: "직선 도선 자기장 $B = \\mu_0 I / (2\\pi r)$와 오른손 법칙 (영문)" },
  ],
});
