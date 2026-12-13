import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/magnetic-force";

export default defineLesson({
  id: "magnetic-force",
  title: "자기력이 도선을 움직이는 원리",
  tier: "supplement",
  requires: ["magnetic-field"],
  goal: "전류 도선의 자기력($F = BIL\\sin\\theta$)과 이동 전하의 로런츠 힘($F = qvB\\sin\\theta$)을 계산하고 직류 전동기 회전 원리를 설명한다.",
  why: "전기 에너지를 기계적 회전으로 바꾸는 직류 전동기, 스피커 진동판, 자기장을 전압으로 감지하는 홀(Hall) 센서는 모두 자기력의 응용이다.",
  body: md`
### 전류 도선과 이동 전하가 받는 자기력

외부 자기장 $\vec{B}$ 안에 전류 $I$가 흐르는 길이 $L$의 직선 도선이 놓여 있고 전류와 자기장 사이의 각도가 $\theta$이면, 도선이 받는 **자기력**의 크기는 다음과 같다.

\`\`\`math
F = B I L \sin\theta
\`\`\`

개별 전하 $q$가 자기장 $\vec{B}$ 속에서 속력 $v$로 움직일 때 받는 힘인 **로런츠 힘(Lorentz force)**의 자기 성분도 같은 원리에서 나온다.

\`\`\`math
F = \lvert q \rvert v B \sin\theta
\`\`\`

- 전류(또는 속도)가 자기장에 **수직($\theta = 90^\circ$, $\sin 90^\circ = 1$)**이면 힘이 최대다.
- 전류(또는 속도)가 자기장과 **평행($\theta = 0^\circ$, $\sin 0^\circ = 0$)**이면 자기력은 $0$이다.
- 자기장 속으로 수직 입사한 하전 입자는 항상 운동 방향에 수직인 힘을 받으므로 속력은 변하지 않고 반지름 $r = \frac{mv}{\lvert q \rvert B}$인 원운동을 한다.

### 오른손 법칙과 직류 전동기 코일의 돌림힘

오른손의 검지를 전류($I$ 또는 양전하 속도 $q\vec{v}$), 중지를 외부 자기장($\vec{B}$)에 수직으로 두면 엄지가 힘($\vec{F}$)의 방향을 가리킨다. 사각형 코일의 마주 보는 두 변에는 전류가 반대 방향으로 흐르므로 크기가 같고 방향이 반대인 두 힘이 회전축 양쪽에 작용해 **돌림힘(torque)**을 만든다.

[[diagram:lorentz-motor-force]]

직류 전동기에서는 정류자가 반 바퀴마다 코일의 전류 방향을 반전시켜 코일이 같은 방향으로 계속 회전하도록 유지한다. 반도체 판에 전류를 흘릴 때 외부 자기장이 전하를 옆면으로 밀어 전압을 만드는 **홀 효과(Hall effect)**는 모터 회전 속도 센서와 전류 센서에 쓰인다.

\`\`\`python
import math

b, i, length = 0.2, 3.0, 0.5
for deg in (0, 30, 90):
    f = b * i * length * math.sin(math.radians(deg))
    print(f"각도 {deg:2d}도 -> 도선 자기력 F = {f:.2f} N")
\`\`\`

\`\`\`output
각도  0도 -> 도선 자기력 F = 0.00 N
각도 30도 -> 도선 자기력 F = 0.15 N
각도 90도 -> 도선 자기력 F = 0.30 N
\`\`\`

:::warn 흔한 실수
- **자기장 속에 정지해 있는 전하도 자기력을 받는다고 생각한다.** $F = \lvert q \rvert v B \sin\theta$에서 $v = 0$이면 힘도 $0$이다. 자기력은 **움직이는 전하(전류)**에만 작용한다.
- **전류 방향과 자기장 방향이 나란할 때 힘이 최대라고 착각한다.** 나란하면 $\sin 0^\circ = 0$이므로 자기력은 $0$이고, **수직($90^\circ$)**일 때 최대다.
- **음전하(전자)에 오른손 법칙을 그대로 적용하고 부호를 뒤집지 않는다.** 전자의 속도 방향에 오른손 법칙을 적용했다면 최종 힘 방향은 정반대로 뒤집어야 한다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "$0.5\\,\\mathrm{T}$의 자기장에 수직인 $0.2\\,\\mathrm{m}$ 도선에 $4\\,\\mathrm{A}$가 흐른다. 힘의 크기는?",
      choices: ["$0.4\\,\\mathrm{N}$", "$1\\,\\mathrm{N}$", "$2\\,\\mathrm{N}$", "$4\\,\\mathrm{N}$"],
      answer: 0,
      explanation: "수직이므로 $\\sin 90^\\circ = 1$이고 $F = BIL = 0.5 \\times 4 \\times 0.2 = 0.4\\,\\mathrm{N}$다. $2\\,\\mathrm{N}$은 길이 $0.2\\,\\mathrm{m}$를 곱하지 않은 값이다.",
    },
    {
      key: "c2",
      question: "곧은 도선의 전류 방향이 외부 자기장과 평행해지면 자기력의 크기는?",
      choices: ["두 배로 커진다.", "절반으로 줄어든다.", "변하지 않고 같다.", "0이 된다."],
      answer: 3,
      explanation: "$F = BIL\\sin\\theta$에서 전류와 자기장이 평행하면 $\\theta = 0^\\circ$이므로 $\\sin 0^\\circ = 0$이 되어 자기력은 0이다.",
    },
    {
      key: "c3",
      question: "도선에 작용하는 자기장의 방향은 그대로 두고 전류 방향만 반대로 바꿨다. 힘의 방향은?",
      choices: ["원래 방향과 같다.", "원래와 반대 방향이다.", "전류와 평행한 방향이다.", "자기장과 평행한 방향이다."],
      answer: 1,
      explanation: "오른손 법칙에서 전류 방향을 뒤집으면 힘 방향도 정반대가 되며, 힘은 여전히 전류와 자기장 모두에 수직이다.",
    },
    {
      key: "c4",
      question: "코일의 반대쪽 두 변이 크기가 같고 방향이 반대인 힘을 받는데도 회전하는 이유는?",
      choices: [
        "두 변의 전류 방향이 같기 때문이다.",
        "두 힘이 같은 작용점에 모이기 때문이다.",
        "두 힘이 축의 양쪽에 떨어져 작용하기 때문이다.",
        "코일 양쪽의 자기장이 0이기 때문이다.",
      ],
      answer: 2,
      explanation: "크기가 같고 방향이 반대인 두 힘이라도 회전축을 사이에 두고 서로 다른 위치에 작용하면 같은 방향의 돌림힘(회전 모멘트)을 만든다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
import math
# 전하가 자기장에 수직(90도) 입사 vs 평행(0도) 입사
q, v, b = 1e-6, 1e4, 0.5
print(round(q * v * b * math.sin(math.radians(90)), 3), round(q * v * b * math.sin(math.radians(0)), 3))
`,
      expected: "0.005 0.0",
      explanation: "수직 입사($90^\\circ$)에서는 $10^{-6} \\times 10^4 \\times 0.5 = 0.005\\,\\mathrm{N}$이고, 평행 입사($0^\\circ$)에서는 $\\sin 0^\\circ = 0$이므로 힘이 0.0 N이다.",
    },
  ],
  references: [
    { title: "OpenStax · Magnetic Force & Lorentz Force (11.2~11.5)", url: "https://openstax.org/books/university-physics-volume-2/pages/11-4-magnetic-force-on-a-current-carrying-conductor", note: "도선 자기력 $F = BIL\\sin\\theta$, 로런츠 힘, 직류 전동기 돌림힘 (영문)" },
  ],
});
