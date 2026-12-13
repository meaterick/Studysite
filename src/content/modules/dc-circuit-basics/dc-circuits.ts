import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/dc-circuits";

export default defineLesson({
  id: "dc-circuits",
  title: "직렬과 병렬 회로",
  tier: "core",
  requires: ["ohms-law"],
  goal: "키르히호프 법칙(KVL·KCL)으로 직렬·병렬 등가 저항과 전압 분배기를 계산하고, 기본 회로도 기호와 계측기 연결법을 적용한다.",
  why: "LED 전류 제한 저항부터 5 V 센서를 3.3 V MCU에 연결하는 전압 분배기까지 거의 모든 직류 회로는 직렬·병렬 규칙으로 해석한다.",
  body: md`
### 회로도 기본 기호 읽기

회로 해석에 앞서 부품 기호의 의미를 익혀 둔다.

| 부품 | 회로도 표기 | 역할 |
| --- | --- | --- |
| 직류 전원(배터리) | 긴 선($+$)과 짧은 굵은 선($-$) 쌍 | 일정한 전압 $V$ 공급 |
| 접지(GND) | 아래로 좁아지는 세 가로선 | 회로의 $0\,\mathrm{V}$ 기준점 |
| 저항($R$) | 직사각형(IEC) 또는 지그재그(IEEE) | 전류 제한·전압 분배 |
| 축전기($C$) | 같은 길이의 평행선 두 개 | 전하 저장·노이즈 필터 |
| 스위치 | 끊어졌다 이어지는 선분 | 회로 경로 개폐 |
| 다이오드 / LED | 삼각형 화살표 + 막대(빛 화살표) | 한 방향 전류 통과 / 발광 |

### 직렬 연결과 키르히호프 전압 법칙(KVL)

**직렬(series)** 연결은 전류가 지나는 경로가 하나뿐이라 모든 부품에 **같은 전류 $I$**가 흐른다. 닫힌 고리를 한 바퀴 돌 때 공급 전압의 합과 각 부품의 전압 강하 합이 같다는 원리가 **키르히호프 전압 법칙(KVL)**이다.

\`\`\`math
V = V_1 + V_2 = I R_1 + I R_2 = I (R_1 + R_2), \qquad R_{\text{eq,series}} = R_1 + R_2
\`\`\`

\`\`\`image
src: /images/electromagnetism/series-parallel.png
alt: 9 V 전원과 두 저항의 직렬 연결은 한 경로이고, 병렬 연결은 두 연결점 사이가 두 경로로 나뉜다.
caption: 직렬은 단일 경로여서 전류가 같고, 병렬은 두 연결점을 공유해 전압이 같다.
credit: Studysite 도식
width: 1040
height: 520
\`\`\`

### 병렬 연결과 키르히호프 전류 법칙(KCL)

**병렬(parallel)** 연결에서는 두 저항이 같은 두 연결점 사이에 놓이므로 양단 **전압 $V$가 같다**. 분기점으로 들어오는 전류의 합과 나가는 전류의 합이 같다는 원리가 **키르히호프 전류 법칙(KCL)**이다.

\`\`\`math
I = I_1 + I_2 = \frac{V}{R_1} + \frac{V}{R_2}, \qquad \frac{1}{R_{\text{eq,parallel}}} = \frac{1}{R_1} + \frac{1}{R_2} \implies R_{\text{eq,parallel}} = \frac{R_1 R_2}{R_1 + R_2}
\`\`\`

병렬 연결에 저항을 추가할수록 전류가 지나갈 길이 늘어나므로 **병렬 등가 저항은 항상 가장 작은 개별 저항보다 작다**. 예컨대 $6\,\Omega$과 $3\,\Omega$을 병렬로 이으면 $R_{\text{eq}} = \frac{6 \times 3}{6 + 3} = 2\,\Omega$다.

### 실무 핵심 응용: 전압 분배기와 LED 저항

직렬 저항 두 개로 원하는 낮은 전압을 만드는 회로를 **전압 분배기(voltage divider)**라 한다. 무부하 상태에서 $R_2$ 양단의 출력 전압은 전체 저항 중 $R_2$의 비율로 정해진다.

\`\`\`math
V_{\text{out}} = V_{\text{in}} \frac{R_2}{R_1 + R_2}
\`\`\`

[[diagram:voltage-divider-circuit]]

LED를 $5\,\mathrm{V}$ 전원에 연결할 때도 직렬 보호 저항이 필수다. 적색 LED의 순방향 전압이 $V_f = 2\,\mathrm{V}$이고 목표 전류가 $I = 20\,\mathrm{mA} = 0.02\,\mathrm{A}$라면 KVL에 따라 저항에 $5 - 2 = 3\,\mathrm{V}$가 걸리므로 $R = 3 / 0.02 = 150\,\Omega$를 직렬 연결한다.

\`\`\`python
# 1) 9 V에 6 Ohm, 3 Ohm 직렬 vs 병렬 비교
v = 9.0
r1, r2 = 6.0, 3.0
r_ser = r1 + r2
r_par = (r1 * r2) / (r1 + r2)
print(f"직렬: Req={r_ser:.1f} Ohm, I={v/r_ser:.2f} A")
print(f"병렬: Req={r_par:.1f} Ohm, I={v/r_par:.2f} A")

# 2) 전압 분배기: 5 V -> 3.3 V 근사 (R1=1 kOhm, R2=2 kOhm)
v_out = 5.0 * 2000 / (1000 + 2000)
print(f"전압 분배기 V_out = {v_out:.2f} V")
\`\`\`

\`\`\`output
직렬: Req=9.0 Ohm, I=1.00 A
병렬: Req=2.0 Ohm, I=4.50 A
전압 분배기 V_out = 3.33 V
\`\`\`

### 전압계·전류계 연결 위치

전압은 두 점 사이의 차이이므로 **전압계는 부품에 병렬**로, 전류는 경로를 지나는 양이므로 **전류계는 부품에 직렬**로 연결한다. 아래 인터랙티브 실험의 표는 이 방식으로 각 저항을 측정한 이상적인 결과를 보여 준다.

:::warn 흔한 실수
- **병렬 등가 저항을 구할 때 역수를 마지막에 뒤집지 않는다.** $\frac{1}{6} + \frac{1}{3} = \frac{1}{2}$는 $1/R_{\text{eq}}$이므로 한 번 더 뒤집어 $R_{\text{eq}} = 2\,\Omega$를 구해야 한다.
- **전압 분배기에 큰 전류가 필요한 모터·LED를 직접 연결한다.** 부하 저항이 $R_2$와 병렬로 묶여 출력 전압이 크게 떨어지므로 전압 분배기는 고입력임피던스 센서 신호(ADC 입력 등)에만 쓴다.
- **전류계를 전원이나 저항에 병렬로 연결한다.** 전류계 내부 저항은 매우 작아 병렬로 대면 단락(쇼트)이 일어나 퓨즈가 끊어진다.
:::
`,
  experiment: {
    title: "같은 저항으로 직렬과 병렬 비교하기",
    diagram: "em-circuit",
    instructions: md`
1. $9\,\mathrm{V}$ 전원에 $6\,\Omega$과 $3\,\Omega$을 직렬로 연결했을 때의 각 전류와 전압을 계산하고 아래 표와 비교하십시오.
2. 저항값은 그대로 두고 병렬로 바꾸십시오. 어느 저항에 전류가 더 많이 흐르는지, 전원 전류와 등가 저항은 얼마인지 확인하십시오.
3. 병렬에서 둘째 저항을 $6\,\Omega$으로 올리고 전체 전류를 다시 구하십시오.
`,
    expected: md`
- 직렬은 두 저항에 각각 $1\,\mathrm{A}$가 흐르고 전압은 $6\,\mathrm{V}$와 $3\,\mathrm{V}$다. 등가 저항은 $9\,\Omega$이다.
- 병렬은 두 저항에 각각 $9\,\mathrm{V}$가 걸린다. 전원 전류는 $1.5 + 3 = 4.5\,\mathrm{A}$이고 등가 저항은 $2\,\Omega$이다.
- 두 저항이 모두 $6\,\Omega$인 병렬 회로의 전원 전류는 $3\,\mathrm{A}$(가지당 $1.5\,\mathrm{A}$)이다.
`,
  },
  checks: [
    {
      key: "c1",
      question: "직렬로 연결한 두 저항의 값이 서로 다를 때도 항상 같은 물리량은?",
      choices: ["각 저항의 전압", "각 저항의 전력", "각 저항의 전류", "각 저항의 저항값"],
      answer: 2,
      explanation: "직렬 회로는 경로가 하나뿐이므로 정상 상태에서 모든 저항에 같은 전류가 흐른다. 전압($IR$)과 전력($I^2R$)은 저항값에 비례해 달라진다.",
    },
    {
      key: "c2",
      question: "$12\\,\\mathrm{V}$ 전원에 $2\\,\\Omega$와 $4\\,\\Omega$ 저항을 직렬로 연결했다. 각 저항에 흐르는 전류는?",
      choices: ["두 저항에 각각 $2\\,\\mathrm{A}$", "두 저항에 각각 $6\\,\\mathrm{A}$", "첫째 $6\\,\\mathrm{A}$, 둘째 $3\\,\\mathrm{A}$", "첫째 $2\\,\\mathrm{A}$, 둘째 $4\\,\\mathrm{A}$"],
      answer: 0,
      explanation: "직렬 등가 저항은 $2 + 4 = 6\\,\\Omega$이므로 두 저항에 똑같이 $12 / 6 = 2\\,\\mathrm{A}$가 흐른다. $6\\,\\mathrm{A}$와 $3\\,\\mathrm{A}$는 두 저항을 병렬로 계산한 값이다.",
    },
    {
      key: "c3",
      question: "두 저항을 같은 두 연결점 사이에 병렬로 연결했다. 저항값이 서로 달라도 두 저항에서 같은 것은?",
      choices: ["각 가지의 전류", "각 가지의 전력", "각 저항의 저항값", "각 저항 양 끝의 전압"],
      answer: 3,
      explanation: "병렬 연결은 두 저항의 양 끝이 같은 두 노드에 묶여 있으므로 전압이 같다. 가지 전류($V/R$)와 전력($V^2/R$)은 저항이 작은 쪽이 더 크다.",
    },
    {
      key: "c4",
      question: "두 병렬 가지로 각각 $1\\,\\mathrm{A}$와 $2\\,\\mathrm{A}$가 흐른다. 분기되기 전 전류는?",
      choices: ["$1\\,\\mathrm{A}$", "$3\\,\\mathrm{A}$", "$2\\,\\mathrm{A}$", "$1.5\\,\\mathrm{A}$"],
      answer: 1,
      explanation: "키르히호프 전류 법칙(KCL)에 따라 분기점으로 들어오는 전류는 나가는 가지 전류의 합인 $1 + 2 = 3\\,\\mathrm{A}$다. 평균($1.5\\,\\mathrm{A}$)이나 한 가지 값으로 구하지 않는다.",
    },
    {
      key: "c5",
      question: "$10\\,\\mathrm{V}$ 입력에 $R_1 = 3\\,\\mathrm{k\\Omega}$, $R_2 = 1\\,\\mathrm{k\\Omega}$을 직렬로 연결한 전압 분배기에서 $R_2$ 양단의 무부하 출력 전압 $V_{\\text{out}}$은?",
      choices: ["$2.5\\,\\mathrm{V}$", "$3.3\\,\\mathrm{V}$", "$5.0\\,\\mathrm{V}$", "$7.5\\,\\mathrm{V}$"],
      answer: 0,
      explanation: "$V_{\\text{out}} = V_{\\text{in}} \\frac{R_2}{R_1 + R_2} = 10 \\times \\frac{1}{3 + 1} = 2.5\\,\\mathrm{V}$다. $7.5\\,\\mathrm{V}$는 위쪽 저항 $R_1$에 걸리는 전압 강하다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
r_eq = 1 / (1/6 + 1/3)
print(round(r_eq, 2))
`,
      expected: "2.0",
      explanation: "$\\frac{1}{6} + \\frac{1}{3} = \\frac{1}{2}$이고 역수를 취하면 병렬 등가 저항은 $2.0\\,\\Omega$다.",
    },
  ],
  references: [
    { title: "OpenStax · Resistors in Series and Parallel & Kirchhoff's Rules (10.2~10.3)", url: "https://openstax.org/books/university-physics-volume-2/pages/10-2-resistors-in-series-and-parallel", note: "직렬·병렬 등가 저항, KVL, KCL, 계측기 연결 (영문)" },
  ],
});
