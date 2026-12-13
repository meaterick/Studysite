import { defineLesson, md, py } from "../../kit";

export default defineLesson({
  id: "electric-potential",
  title: "전위차와 전압",
  tier: "core",
  requires: ["electric-field"],
  goal: "기준 전위(GND)와 전압의 의미를 전하 1 C당 위치 에너지 변화로 설명하고, 균일 전기장 관계 $V = Ed$와 에너지 변화를 계산한다.",
  why: "건전지의 1.5 V, USB의 5 V, MCU의 3.3 V는 모두 기준점(GND) 대비 전위차다. 전압을 정확히 이해해야 회로 에너지 계산과 절연 한계를 판단할 수 있다.",
  body: md`
### 전기적 위치 에너지와 전압

**전기적 위치 에너지** $U$는 전하가 전기장 속 어느 위치에 놓여 있는지에 따라 가지는 에너지이며 단위는 **줄($\mathrm{J}$)**이다. 작은 시험 전하 $q$가 위치 A에서 B로 옮겨 갈 때 위치 에너지 변화 $\Delta U = U_B - U_A$를 전하량 $q$로 나눈 값이 A를 기준으로 본 B의 **전위차(전압)**다.

\`\`\`math
V_B - V_A = \frac{\Delta U}{q}, \qquad 1\,\mathrm{V} = 1\,\mathrm{J/C}
\`\`\`

전압은 항상 **두 지점 사이의 차이**로 정의된다. 전자 회로에서 "이 핀이 $3.3\,\mathrm{V}$다"라고 말할 때는 기준점인 **접지(GND, $0\,\mathrm{V}$)**를 암묵적으로 정해 두고, GND보다 $3.3\,\mathrm{V}$ 높다는 뜻으로 쓴다. 기준점이 다르면 전압 측정값도 달라지므로 두 회로가 신호를 주고받을 때는 반드시 GND를 공통으로 연결한다.

:::example 부호까지 계산하기
양전하 $2\,\mathrm{C}$를 A에서 B로 옮길 때 전기적 위치 에너지가 $6\,\mathrm{J}$ 늘었다.

1. 도착 에너지에서 출발 에너지를 빼면 $\Delta U = +6\,\mathrm{J}$이다.
2. 전하량으로 나누면 $V_B - V_A = 6 / 2 = +3\,\mathrm{V}$이다.
3. 같은 양전하가 B에서 A로 돌아오면 $\Delta U = -6\,\mathrm{J}$이고 전위차는 $-3\,\mathrm{V}$다.
:::

### 균일한 전기장과 전압의 관계: $V = Ed$

평행한 두 금속판 사이처럼 크기 $E$가 일정한 균일 전기장 안에서 전기장 방향으로 거리 $d$만큼 떨어져 있으면 두 지점의 전압 크기 $V$는 다음과 같다.

\`\`\`math
V = E d \quad \Longleftrightarrow \quad E = \frac{V}{d}
\`\`\`

그래서 전기장의 단위 $\mathrm{N/C}$는 **$\mathrm{V/m}$(미터당 볼트)**와 완전히 같다. 예를 들어 공기는 약 $3 \times 10^6\,\mathrm{V/m}$($3\,\mathrm{kV/mm}$)를 넘으면 절연이 깨져 불꽃 방전이 일어난다. 정전기로 $6\,\mathrm{kV}$가 쌓이면 손끝과 문고리 간격이 $2\,\mathrm{mm}$ 이내로 좁혀질 때 스파크가 튄다.

\`\`\`python
e_breakdown = 3.0e6  # 건조 공기 절연 파괴 전기장 (V/m)
for v_kv in (3, 6, 15):
    d_mm = (v_kv * 1e3 / e_breakdown) * 1e3
    print(f"전압 {v_kv:2d} kV -> 방전 시작 간격 약 {d_mm:.1f} mm")
\`\`\`

\`\`\`output
전압  3 kV -> 방전 시작 간격 약 1.0 mm
전압  6 kV -> 방전 시작 간격 약 2.0 mm
전압 15 kV -> 방전 시작 간격 약 5.0 mm
\`\`\`

### 전기장과 전압 구별하기

| 물리량 | 뜻 | 단위 |
| --- | --- | --- |
| 전기장($E$) | 한 위치에서 양전하 $1\,\mathrm{C}$가 받는 힘의 크기와 방향 | $\mathrm{N/C} = \mathrm{V/m}$ |
| 전압($V$) | 두 위치 사이에서 양전하 $1\,\mathrm{C}$당 달라지는 위치 에너지 | $\mathrm{V} = \mathrm{J/C}$ |

균일 전기장에서 전기장은 **전위가 높은 곳에서 낮은 곳으로** 향한다. 건전지는 아무것도 연결하지 않아도 화학 반응으로 두 단자 사이에 일정한 전압을 유지하며, 부품을 거쳐 닫힌 경로를 만들면 전하가 이동한다([[lesson:electric-current]]).

:::warn 흔한 실수
- **한 지점의 전압을 기준점 없이 절대값처럼 생각한다.** 전압은 두 점의 차이이므로 멀티미터 탐침도 항상 두 지점(기준 GND와 측정점)에 대야 한다.
- **전압이 높으면 무조건 전류가 흐른다고 생각한다.** 정전기 $6\,\mathrm{kV}$나 열린 건전지처럼 닫힌 경로가 없으면 지속적인 전류는 흐르지 않는다.
- **$V = Ed$를 점전하 주변에 그대로 적용한다.** $V = Ed$는 전기장이 균일할 때만 성립한다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "전압 $1\\,\\mathrm{V}$를 같은 뜻으로 표현한 단위는?",
      choices: ["$1\\,\\mathrm{C/J}$", "$1\\,\\mathrm{J/C}$", "$1\\,\\mathrm{N/C}$", "$1\\,\\mathrm{C/s}$"],
      answer: 1,
      explanation: "전압은 위치 에너지 변화(J)를 전하량(C)으로 나눈 값인 $1\\,\\mathrm{J/C}$다. $\\mathrm{C/J}$는 역수이고, $\\mathrm{N/C}$는 전기장, $\\mathrm{C/s}$는 전류(A)의 단위다.",
    },
    {
      key: "c2",
      question: "$+3\\,\\mathrm{C}$가 A에서 B로 이동하니 위치 에너지가 $12\\,\\mathrm{J}$ 감소했다. $V_B - V_A$는?",
      choices: ["$-4\\,\\mathrm{V}$", "$+4\\,\\mathrm{V}$", "$-36\\,\\mathrm{V}$", "$+36\\,\\mathrm{V}$"],
      answer: 0,
      explanation: "에너지가 감소했으므로 $\\Delta U = -12\\,\\mathrm{J}$이고 $V_B - V_A = (-12)/3 = -4\\,\\mathrm{V}$다. $+4\\,\\mathrm{V}$는 부호를 반대로 쓴 값이고, $\\pm 36\\,\\mathrm{V}$는 나누지 않고 곱한 오답이다.",
    },
    {
      key: "c3",
      question: "같은 두 지점 사이를 이동한 전하량이 $+1\\,\\mathrm{C}$에서 $+2\\,\\mathrm{C}$로 바뀌었다. 그 지점 사이의 전압이 일정하면 에너지 변화의 크기는?",
      choices: ["처음의 $1/2$이다.", "처음과 같다.", "처음의 4배다.", "처음의 2배다."],
      answer: 3,
      explanation: "$\\Delta U = q(V_B - V_A)$이므로 전압이 일정하면 에너지 변화는 이동한 전하량에 비례해 2배가 된다. 1배로 착각하는 것은 단위 전하당 에너지(전압)와 전체 에너지를 혼동한 경우다.",
    },
    {
      key: "c4",
      question: "아무것도 연결하지 않은 정상 건전지의 두 단자 사이에는 무엇이 있는가?",
      choices: ["전압과 지속적인 외부 회로 전류", "지속적인 외부 회로 전류만", "두 단자 사이의 전압", "단자를 연결한 뒤에 생기는 전압"],
      answer: 2,
      explanation: "건전지의 화학 작용은 열린 상태에서도 두 단자 사이의 전위차(전압)를 유지한다. 지속적인 외부 전류가 흐르려면 두 단자를 잇는 닫힌 회로가 필요하다.",
    },
    {
      key: "c5",
      question: "서로 $2\\,\\mathrm{mm}$ 떨어진 평행판 사이에 $12\\,\\mathrm{V}$를 걸었을 때 두 판 사이의 균일 전기장 크기는?",
      choices: ["$6\\,\\mathrm{V/m}$", "$24\\,\\mathrm{V/m}$", "$6000\\,\\mathrm{V/m}$", "$0.024\\,\\mathrm{V/m}$"],
      answer: 2,
      explanation: "$d = 2\\,\\mathrm{mm} = 0.002\\,\\mathrm{m}$이므로 $E = V/d = 12 / 0.002 = 6000\\,\\mathrm{V/m}$다. $6\\,\\mathrm{V/m}$는 $\\mathrm{mm}$를 $\\mathrm{m}$로 바꾸지 않은 실수이고, $24\\,\\mathrm{V/m}$는 나눗셈 대신 곱셈을 한 값이다.",
    },
  ],
  predicts: [
    {
      key: "p1",
      code: py`
v_a, v_b = 1.5, 5.0
q = 0.4
du = q * (v_b - v_a)
print(f"{du:.1f} J")
`,
      expected: "1.4 J",
      explanation: "전위차 $V_B - V_A = 5.0 - 1.5 = 3.5\\,\\mathrm{V}$에 전하량 $0.4\\,\\mathrm{C}$를 곱하면 위치 에너지 변화 $\\Delta U = 1.4\\,\\mathrm{J}$다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "B의 전위가 A보다 3 V 높다. A에서 B로 이동한 양전하 2 C의 위치 에너지 변화를 구하고, 회로에서 접지(GND)를 기준점으로 두는 이유를 설명하라.",
      answer: md`
$\Delta U = q(V_B - V_A) = 2 \times 3 = +6\,\mathrm{J}$이므로 위치 에너지가 $6\,\mathrm{J}$ 증가한다. 전압은 두 지점 사이의 상대적 차이로만 정의되므로, 회로에서는 기준점(GND, $0\,\mathrm{V}$)을 공통으로 정해야 각 지점의 전위를 하나의 숫자로 표현하고 서로 다른 부품이 같은 기준으로 신호 전압을 해석할 수 있다.
`,
      keyPoints: ["양전하의 에너지 변화가 $+6\\,\\mathrm{J}$임을 구했다.", "전압이 두 지점의 차이이므로 공통 기준점(GND, $0\\,\\mathrm{V}$)이 필요함을 설명했다."],
    },
  ],
  references: [
    { title: "OpenStax · Electric Potential (7.1~7.2)", url: "https://openstax.org/books/university-physics-volume-2/pages/7-2-electric-potential-and-potential-difference", note: "전위차, 균일 전기장 $V = Ed$, 기준 전위 (영문)" },
  ],
});
