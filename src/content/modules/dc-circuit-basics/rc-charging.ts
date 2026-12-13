import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/rc-charging";

export default defineLesson({
  id: "rc-charging",
  title: "RC 회로와 축전기 충전",
  tier: "supplement",
  requires: ["dc-circuits", "capacitance"],
  goal: "RC 시정수로 축전기의 충전·방전 전압 곡선을 계산하고, RC 저역통과 필터의 차단 주파수를 구한다.",
  why: "저항과 축전기의 조합은 전원 안정화, 버튼 채터링 제거(디바운싱), ADC 입력 앞단의 고주파 노이즈 제거(안티에일리어싱 필터)에 널리 쓰인다.",
  body: md`
### 충전할수록 전류가 줄어드는 이유와 자연상수 $e$

방전된 축전기($V_C = 0\,\mathrm{V}$)와 저항 $R$을 직렬로 $V_s = 6\,\mathrm{V}$ 전원에 연결하면, 저항 양단 전압은 $V_s - V_C$이고 전류는 $I = (V_s - V_C)/R$이다. 축전기가 충전되어 $V_C$가 올라갈수록 전류 $I$는 줄어들고, 전류가 줄어드니 충전 속도도 점점 느려진다.

"현재 남은 양에 비례해 변화 속도가 줄어드는" 현상은 자연상수 $e \approx 2.718$을 밑으로 하는 지수함수로 기술된다. 저항과 전기용량의 곱을 **시정수(time constant)** $\tau = RC$ (단위 초, $\mathrm{s}$)라 한다.

\`\`\`math
\tau = R C, \qquad V_{\text{charge}}(t) = V_s\left(1 - e^{-t/\tau}\right), \qquad V_{\text{discharge}}(t) = V_0 e^{-t/\tau}
\`\`\`

- **충전($0 \to V_s$)**: $t = 1\tau$에서 $1 - e^{-1} \approx 63.2\%$, $t = 2\tau$에서 약 $86.5\%$, $t = 5\tau$에서 약 $99.3\%$에 도달해 실무에서는 $5\tau$를 사실상 완전 충전으로 본다.
- **방전($V_0 \to 0$)**: 전원을 떼고 저항을 통해 방전시키면 $t = 1\tau$에서 초기 전압의 $e^{-1} \approx 36.8\%$만 남고, $t = 5\tau$에서 $0.7\%$ 미만으로 떨어진다.

### RC 저역통과 필터와 차단 주파수 $f_c$

축전기 전압은 저항을 거쳐 서서히 바뀌므로, 천천히 변하는 저주파 신호는 그대로 통과시키고 빠르게 흔들리는 고주파 노이즈는 줄인다. 이를 **RC 저역통과 필터(low-pass filter)**라 하며, 신호 진폭이 $1/\sqrt{2} \approx 70.7\%$($-3\,\mathrm{dB}$)로 줄어드는 경계를 **차단 주파수(cutoff frequency)** $f_c$라 한다.

\`\`\`math
f_c = \frac{1}{2\pi R C}
\`\`\`

임베디드 시스템에서 센서 신호를 ADC로 읽기 전에 RC 저역통과 필터를 두면 고주파 잡음이 접혀 들어오는 에일리어싱을 막을 수 있다([[lesson:adc-sampling-sensors]]).

\`\`\`python
import math

r, c, vs = 10e3, 100e-6, 6.0  # 10 kOhm, 100 uF -> tau = 1.0 s
tau = r * c
for mult in (0, 1, 2, 5):
    t = mult * tau
    vc = vs * (1 - math.exp(-t / tau))
    vd = vs * math.exp(-t / tau)
    print(f"t = {mult}tau ({t:.1f}s): 충전 {vc:.2f} V | 방전 {vd:.2f} V")

fc = 1 / (2 * math.pi * 10e3 * 100e-9)  # 10 kOhm + 100 nF 센서 필터
print(f"10 kOhm + 100 nF 저역통과 차단 주파수 f_c = {fc:.1f} Hz")
\`\`\`

\`\`\`output
t = 0tau (0.0s): 충전 0.00 V | 방전 6.00 V
t = 1tau (1.0s): 충전 3.79 V | 방전 2.21 V
t = 2tau (2.0s): 충전 5.19 V | 방전 0.81 V
t = 5tau (5.0s): 충전 5.96 V | 방전 0.04 V
10 kOhm + 100 nF 저역통과 차단 주파수 f_c = 159.2 Hz
\`\`\`

:::warn 흔한 실수
- **$1\tau$가 지나면 충전이 100% 끝난다고 생각한다.** $1\tau$는 약 $63.2\%$ 지점이며, $99\%$ 이상 충전·방전되려면 약 $5\tau$가 걸린다.
- **시정수 $\tau = RC$ 계산 시 $\mathrm{k\Omega}$과 $\mu\mathrm{F}$의 지수를 빠뜨린다.** $\mathrm{k\Omega}(10^3) \times \mu\mathrm{F}(10^{-6}) = \mathrm{ms}(10^{-3}\,\mathrm{s})$로 단위 지수를 먼저 곱해 검산하면 실수가 줄어든다.
- **차단 주파수 $f_c$에서 $2\pi$를 빠뜨린다.** $1/(RC)$는 각주파수 $\omega_c$($\mathrm{rad/s}$)이고, 헤르츠($\mathrm{Hz}$) 단위의 $f_c$는 반드시 $2\pi$로 나눈다.
:::
`,
  experiment: {
    title: "저항과 전기용량이 충전 시간에 미치는 영향",
    diagram: "em-rc-charge",
    instructions: md`
1. $10\,\mathrm{k\Omega}$과 $100\,\mu\mathrm{F}$에서 $0$초와 $1$초의 축전기 전압과 회로 전류를 읽으십시오.
2. 저항을 $20\,\mathrm{k\Omega}$으로 올리고 $1$초에서의 전압을 비교하십시오. 시정수가 몇 초인지 확인한 뒤 그 시점으로 시간을 옮겨 보십시오.
3. 저항을 $10\,\mathrm{k\Omega}$으로 되돌리고 전기용량만 $200\,\mu\mathrm{F}$로 올리십시오. 바뀐 곡선과 $0$초의 초기 전류를 비교하십시오.
`,
    expected: md`
처음 조건에서 $0$초의 전압과 전류는 $0\,\mathrm{V}$와 $0.6\,\mathrm{mA}$이고, $1$초($1\tau$)에는 약 $3.79\,\mathrm{V}$와 $0.221\,\mathrm{mA}$다. 저항을 두 배로 하면 $\tau = 2\,\mathrm{s}$가 되어 $2$초에 약 $3.79\,\mathrm{V}$에 도달하고 초기 전류는 $0.3\,\mathrm{mA}$로 절반이 된다. 전기용량만 두 배로 해도 $\tau = 2\,\mathrm{s}$로 곡선 모양은 같지만 초기 전류는 $V_s/R = 0.6\,\mathrm{mA}$ 그대로다.
`,
  },
  checks: [
    {
      key: "c1",
      question: "$20\\,\\mathrm{k\\Omega}$ 저항과 $50\\,\\mu\\mathrm{F}$ 축전기를 쓰는 회로의 시정수는?",
      choices: ["$0.1\\,\\mathrm{s}$", "$1\\,\\mathrm{s}$", "$10\\,\\mathrm{s}$", "$1000\\,\\mathrm{s}$"],
      answer: 1,
      explanation: "$\\tau = RC = (20 \\times 10^3)(50 \\times 10^{-6}) = 1000 \\times 10^{-3} = 1\\,\\mathrm{s}$다. $1000\\,\\mathrm{s}$는 접두어 $10^3$과 $10^{-6}$을 빠뜨리고 $20 \\times 50$만 곱한 실수다.",
    },
    {
      key: "c2",
      question: "방전된 축전기를 $6\\,\\mathrm{V}$ 전원에 연결했다. 시정수가 한 번 지났을 때 축전기 전압은 약 얼마인가?",
      choices: ["$0\\,\\mathrm{V}$", "$2.21\\,\\mathrm{V}$", "$3.79\\,\\mathrm{V}$", "$6\\,\\mathrm{V}$"],
      answer: 2,
      explanation: "$6(1 - e^{-1}) \\approx 6 \\times 0.632 = 3.79\\,\\mathrm{V}$다. $2.21\\,\\mathrm{V}$는 그 순간 저항에 남은 전압(또는 방전 시 축전기 전압)이고 $6\\,\\mathrm{V}$는 무한 시간 극한값이다.",
    },
    {
      key: "c3",
      question: "같은 저항을 쓰고 전기용량만 두 배로 바꾼다. 최종 전압의 약 $63.2\\%$까지 충전하는 시간은?",
      choices: ["절반이다.", "같다.", "네 배다.", "두 배다."],
      answer: 3,
      explanation: "$63.2\\%$에 도달하는 시간은 시정수 $\\tau = RC$다. $R$이 같고 $C$가 2배가 되면 시정수와 충전 시간도 2배가 된다.",
    },
    {
      key: "c4",
      question: "$6\\,\\mathrm{V}$ 전원으로 충전하는 중에 축전기 전압이 $4\\,\\mathrm{V}$다. 저항의 전압은?",
      choices: ["$2\\,\\mathrm{V}$", "$4\\,\\mathrm{V}$", "$6\\,\\mathrm{V}$", "$10\\,\\mathrm{V}$"],
      answer: 0,
      explanation: "KVL에 따라 $V_R + V_C = 6\\,\\mathrm{V}$이므로 저항 양단 전압은 $6 - 4 = 2\\,\\mathrm{V}$다. $10\\,\\mathrm{V}$는 두 전압을 잘못 더한 값이다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
import math
# V0 = 10 V에서 방전, t = tau일 때 남은 전압
v_rem = 10.0 * math.exp(-1)
print(round(v_rem, 2))
`,
      expected: "3.68",
      explanation: "방전 곡선 $V_0 e^{-t/\\tau}$에서 $t = \\tau$이면 $10 \\times e^{-1} \\approx 3.68\\,\\mathrm{V}$(초기 전압의 약 $36.8\\%$)가 남는다.",
    },
  ],
  references: [
    { title: "OpenStax · RC Circuits (10.5)", url: "https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits", note: "충전과 방전 곡선, 시정수 정의 (영문)" },
    { title: "All About Circuits · Low-Pass RC Filters", url: "https://www.allaboutcircuits.com/textbook/alternating-current/chpt-8/low-pass-filters/", note: "RC 저역통과 필터와 $-3\\,\\mathrm{dB}$ 차단 주파수 $f_c = 1/(2\\pi RC)$ (영문)" },
  ],
});
