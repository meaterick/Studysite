import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/ohms-law";

export default defineLesson({
  id: "ohms-law",
  title: "옴의 법칙과 전력",
  tier: "core",
  requires: ["electrical-resistance"],
  goal: "옴의 법칙으로 전압·전류·저항을 계산하고, 소비 전력과 에너지·저항 정격 전력·단락 위험을 판단한다.",
  why: "전압과 저항만으로 회로의 전류와 발열량(와트)을 미리 계산해야 부품이 타거나 배선이 과열되는 사고를 막을 수 있다.",
  body: md`
### 옴의 법칙: $V = IR$

| 물리량 | 뜻 | 단위 |
| --- | --- | --- |
| 전압 $V$ | 두 지점 사이 전하 $1\,\mathrm{C}$당 위치 에너지 차이 | 볼트($\mathrm{V}$) |
| 전류 $I$ | $1$초에 단면을 통과하는 순전하량 | 암페어($\mathrm{A}$) |
| 저항 $R$ | 전압을 전류로 나눈 비율 | 옴($\Omega = \mathrm{V/A}$) |

온도가 일정한 일반 저항처럼 전압과 전류가 정비례하는 부품은 **옴의 법칙**을 따른다.

\`\`\`math
V = IR, \qquad I = \frac{V}{R}, \qquad R = \frac{V}{I}
\`\`\`

단위를 맞추는 것이 가장 중요하다. 전류가 $\mathrm{mA}$이면 $10^{-3}\,\mathrm{A}$로, 저항이 $\mathrm{k\Omega}$이면 $10^{3}\,\Omega$로 바꾼 뒤 계산한다. 반대로 다이오드·LED·뜨거워지는 필라멘트는 비선형 부품이어서 전압에 따라 $V/I$가 달라진다.

### 소비 전력, 에너지와 저항 정격

**전력(power)** $P$는 $1$초당 전달되거나 열로 바뀌는 에너지이며 단위는 **와트($\mathrm{W} = \mathrm{J/s}$)**다. $P = VI$에 옴의 법칙 $V = IR$을 대입하면 저항에서 쓰기 좋은 세 가지 등가 식이 나온다.

\`\`\`math
P = V I = I^2 R = \frac{V^2}{R}, \qquad E = P t
\`\`\`

- **에너지 $E = Pt$**: 전력($\mathrm{W}$)에 시간($\mathrm{s}$)을 곱하면 줄($\mathrm{J}$)이다. 배터리 용량이나 전기요금에서는 시간 단위를 시(hour)로 쓴 **와트시($1\,\mathrm{Wh} = 3600\,\mathrm{J}$)**와 **킬로와트시($1\,\mathrm{kWh} = 1000\,\mathrm{Wh}$)**를 사용한다.
- **저항 정격 전력(wattage rating)**: 브레드보드용 일반 탄소피막 저항은 대부분 **$0.25\,\mathrm{W}$(1/4 W)** 정격이다. 예를 들어 $12\,\mathrm{V}$에 $48\,\Omega$ 저항을 연결하면 $P = 12^2 / 48 = 3\,\mathrm{W}$가 걸려 정격의 $12$배를 초과하므로 순식간에 연기가 나며 탄다. 실무에서는 소비 전력의 **최소 $2$배 이상 정격**을 선택한다.
- **단락(short circuit) 위험**: 전원의 $+$와 $-$가 거의 $0\,\Omega$에 가까운 도선으로 직접 이어지면 $I = V/R$과 $P = V^2/R$이 급증해 배선 과열과 배터리 손상이 일어난다.

\`\`\`python
cases = [(5.0, 220.0), (6.0, 12.0), (12.0, 48.0)]
for v, r in cases:
    i = v / r
    p = v * i
    status = "안전(0.25W)" if p <= 0.125 else "과열 위험(0.25W 초과)"
    print(f"V={v:4.1f}V, R={r:5.1f} Ohm -> I={i*1e3:6.1f} mA, P={p:5.3f} W [{status}]")
\`\`\`

\`\`\`output
V= 5.0V, R=220.0 Ohm -> I=  22.7 mA, P=0.114 W [안전(0.25W)]
V= 6.0V, R= 12.0 Ohm -> I= 500.0 mA, P=3.000 W [과열 위험(0.25W 초과)]
V=12.0V, R= 48.0 Ohm -> I= 250.0 mA, P=3.000 W [과열 위험(0.25W 초과)]
\`\`\`

:::warn 흔한 실수
- **저항값($\Omega$)만 맞으면 아무 저항이나 써도 된다고 생각한다.** 같은 $48\,\Omega$이라도 $0.25\,\mathrm{W}$ 부품에 $3\,\mathrm{W}$를 흘리면 타 버린다. 반드시 $P = V^2/R$로 정격 전력을 확인한다.
- **전압을 두 배로 올리면 전력도 두 배라고 생각한다.** $P = V^2/R$이므로 저항이 같을 때 전압을 두 배로 올리면 전류가 두 배가 되어 전력은 **$4$배**가 된다.
- **$\mathrm{W}$(전력)와 $\mathrm{Wh}$(에너지)를 혼동한다.** $100\,\mathrm{W}$ 기기를 $2$시간 켜면 소비 에너지는 $200\,\mathrm{Wh}$다.
:::
`,
  experiment: {
    title: "전압·저항 변화에 따른 전류와 소비 전력(과열 경고)",
    diagram: "ohms-law-experiment",
    instructions: md`
1. 저항을 $12\,\Omega$에 두고 전압을 $6\,\mathrm{V}$에서 $12\,\mathrm{V}$로 올려 보십시오. 전류는 몇 배가 되고, 소비 전력 $P = V \cdot I$는 몇 배가 되는지 비교하십시오.
2. 전압을 $3\,\mathrm{V}$로 낮추고 저항을 $48\,\Omega$으로 올렸을 때 $0.25\,\mathrm{W}$ 정격 경고 배지가 어떻게 바뀌는지 확인하십시오.
`,
    expected: md`
저항 $12\,\Omega$에서 전압을 $6\,\mathrm{V}$에서 $12\,\mathrm{V}$로 두 배 올리면 전류는 $0.5\,\mathrm{A} \to 1\,\mathrm{A}$로 $2$배, 소비 전력은 $3\,\mathrm{W} \to 12\,\mathrm{W}$로 $4$배가 되며 $0.25\,\mathrm{W}$ 정격을 크게 초과한다. 반면 $3\,\mathrm{V}$, $48\,\Omega$에서는 $P = 0.188\,\mathrm{W}$로 $0.25\,\mathrm{W}$ 정격 이내다.
`,
  },
  checks: [
    {
      key: "c1",
      question: "$9\\,\\mathrm{V}$가 걸린 $3\\,\\Omega$ 저항의 전류는?",
      choices: ["$\\frac13\\,\\mathrm{A}$", "$3\\,\\mathrm{A}$", "$6\\,\\mathrm{A}$", "$27\\,\\mathrm{A}$"],
      answer: 1,
      explanation: "$I = V/R = 9/3 = 3\\,\\mathrm{A}$다. $\\frac13$은 $R/V$로 거꾸로 나눈 값이고, $6$은 뺄셈, $27$은 곱셈 오답이다.",
    },
    {
      key: "c2",
      question: "전압이 같을 때 $6\\,\\Omega$ 저항을 $12\\,\\Omega$ 저항으로 바꾸면 전류는?",
      choices: ["그대로다.", "두 배다.", "네 배다.", "절반이다."],
      answer: 3,
      explanation: "$I = V/R$에서 전압이 고정이면 전류는 저항에 반비례한다. 저항이 2배가 되면 전류는 절반으로 줄어든다. 전류가 두 배가 되는 경우는 저항을 절반으로 줄였을 때다.",
    },
    {
      key: "c3",
      question: "저항의 양 끝에 $4\\,\\mathrm{V}$가 걸리고 $0.25\\,\\mathrm{A}$가 흐른다. 저항에서 열로 전달되는 전력은?",
      choices: ["$1\\,\\mathrm{W}$", "$2\\,\\mathrm{W}$", "$4\\,\\mathrm{W}$", "$16\\,\\mathrm{W}$"],
      answer: 0,
      explanation: "$P = VI = 4 \\times 0.25 = 1\\,\\mathrm{W}$다. $16$은 $V/I$로 계산한 저항값($16\\,\\Omega$)이며 전력이 아니다.",
    },
    {
      key: "c4",
      question: "부품에 $6\\,\\mathrm{V}$를 걸면 $0.2\\,\\mathrm{A}$, $12\\,\\mathrm{V}$를 걸면 $0.3\\,\\mathrm{A}$가 측정되었다. 각 조건에서 $V/I$의 값은?",
      choices: [
        "첫째 $30\\,\\Omega$, 둘째 $30\\,\\Omega$",
        "첫째 $40\\,\\Omega$, 둘째 $40\\,\\Omega$",
        "첫째 $30\\,\\Omega$, 둘째 $40\\,\\Omega$",
        "첫째 $40\\,\\Omega$, 둘째 $30\\,\\Omega$",
      ],
      answer: 2,
      explanation: "첫 조건은 $6 / 0.2 = 30\\,\\Omega$, 둘째 조건은 $12 / 0.3 = 40\\,\\Omega$다. 전압이 두 배일 때 전류가 두 배 미만으로 늘었으므로 이 부품은 비선형(비옴) 특성을 보인다.",
    },
    {
      key: "c5",
      question: "$12\\,\\mathrm{V}$ 전원에 정격 $0.25\\,\\mathrm{W}$짜리 $48\\,\\Omega$ 저항을 직접 연결하면 어떤 일이 벌어지는가?",
      choices: [
        "소비 전력이 $0.25\\,\\mathrm{W}$라 정격에 딱 맞게 동작한다",
        "소비 전력이 $3\\,\\mathrm{W}$가 되어 정격의 $12$배를 초과하므로 과열·손상된다",
        "소비 전력이 $0.06\\,\\mathrm{W}$라 여유 있게 동작한다",
        "저항값이 크므로 전류가 거의 흐르지 않는다",
      ],
      answer: 1,
      explanation: "$P = V^2 / R = 12^2 / 48 = 144 / 48 = 3\\,\\mathrm{W}$다. $0.25\\,\\mathrm{W}$ 정격 저항은 $0.25\\,\\mathrm{W}$까지만 버티므로 $12$배 과부하로 즉시 과열된다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
r = 100.0
p1 = (5.0 ** 2) / r
p2 = (10.0 ** 2) / r
print(p1, p2, p2 / p1)
`,
      expected: "0.25 1.0 4.0",
      explanation: "$P = V^2/R$이므로 저항이 같을 때 전압이 5 V에서 10 V로 2배가 되면 소비 전력은 $0.25\\,\\mathrm{W}$에서 $1.0\\,\\mathrm{W}$로 4.0배가 된다.",
    },
  ],
  references: [
    { title: "OpenStax · Ohm's Law & Electrical Power (9.4~9.5)", url: "https://openstax.org/books/university-physics-volume-2/pages/9-5-electrical-energy-and-power", note: "옴의 법칙, $P = VI = I^2R = V^2/R$, 전력 정격 (영문)" },
  ],
});
