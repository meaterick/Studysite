import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/timers-pwm-control";

export default defineLesson({
  id: "timers-pwm-control",
  title: "하드웨어 타이머와 PWM 제어",
  tier: "core",
  requires: ["interrupts-nvic-concurrency"],
  goal: "프리스케일러(PSC)와 자동 재적재(ARR)로 타이머·PWM 주파수와 듀티비를 계산하고, 32비트 카운터 오버플로에 안전한 경과 시간을 구현한다.",
  why: "정확한 주기 샘플링, LED 밝기 조절, DC·서보 모터 제어는 모두 소프트웨어 지연 루프가 아니라 하드웨어 타이머로 만든다.",
  body: md`
### 하드웨어 타이머의 3대 핵심 레지스터

LED를 0.5초마다 깜빡이거나 센서를 10 ms마다 읽을 때, 빈 \`for\` 반복문으로 시간을 끌면 CPU가 다른 일을 전혀 못 하고 컴파일러 최적화나 인터럽트에 따라 시간도 크게 흔들린다. **하드웨어 타이머(Timer)**는 CPU와 독립적으로 시스템 클록 박자를 세는 전용 카운터 주변장치다. 시스템 클록을 적당한 속도로 늦추고(\`PSC\`), 목표 숫자까지 세면 1주기를 완성하며(\`ARR\`), 중간 기준값(\`CCR\`)을 기준으로 출력 핀을 켜고 끄는 세 레지스터로 동작한다.

| 레지스터 | 역할 | 실제 나눗셈·주기 값 |
| --- | --- | --- |
| **PSC** (Prescaler) | 시스템 클록을 나누어 카운터 1틱 속도를 낮춤 | 분주비 $= \text{PSC} + 1$ |
| **ARR** (Auto-Reload) | 카운터가 0부터 도달한 뒤 다시 0으로 돌아가는 상한 | 1주기 틱 수 $= \text{ARR} + 1$ |
| **CCR** (Capture/Compare) | 카운터 값과 비교해 PWM 출력이 HIGH인 구간을 결정 | 듀티비 $= \text{CCR} / (\text{ARR} + 1)$ |

시스템 클록 주파수가 $f_{\text{clk}}$일 때 타이머 카운터 틱 주파수 $f_{\text{tick}}$과 오버플로(PWM) 주파수 $f_{\text{PWM}}$은 다음과 같다.

\`\`\`math
f_{\text{tick}} = \frac{f_{\text{clk}}}{\text{PSC} + 1}, \qquad f_{\text{PWM}} = \frac{f_{\text{clk}}}{(\text{PSC} + 1)(\text{ARR} + 1)}
\`\`\`

:::warn 흔한 실수: 분모에서 +1을 빠뜨린다
카운터는 1부터가 아니라 **0부터 ARR까지** 센다. 예를 들어 \`ARR = 999\`이면 상태는 $0, 1, \dots, 999$로 총 **1000틱**이다. \`PSC = 16\`, \`ARR = 1000\`을 넣으면 분모가 $17 \times 1001$이 되어 목표 주파수에서 오차가 생긴다.
:::

### PWM(펄스 폭 변조)과 평균 전압

**PWM(Pulse Width Modulation)**은 고정된 주파수에서 디지털 신호가 HIGH로 유지되는 시간 비율인 **듀티비(Duty Cycle)** $D$를 조절해 평균 전력을 제어하는 방식이다.

\`\`\`math
D = \frac{\text{CCR}}{\text{ARR} + 1}, \qquad V_{\text{avg}} = D \cdot V_{DD}
\`\`\`

예를 들어 $f_{\text{clk}} = 16\,\mathrm{MHz}$, $\text{PSC} = 15$, $\text{ARR} = 999$이면 $f_{\text{tick}} = 1\,\mathrm{MHz}$(1틱 = $1\,\mu\mathrm{s}$), $f_{\text{PWM}} = 1\,\mathrm{kHz}$(1주기 = $1\,\mathrm{ms}$)다. 여기에 $\text{CCR} = 250$을 넣으면 듀티비는 $250 / 1000 = 25\%$, $3.3\,\mathrm{V}$ 기준 평균 전압은 $0.825\,\mathrm{V}$가 된다.

### 32비트 밀리초 카운터 랩어라운드와 안전한 타임아웃

\`uint32_t\` 1 ms 틱 카운터(\`millis()\`)는 $2^{32}\,\mathrm{ms} \approx 49.7$일마다 \`0xFFFFFFFF\`에서 \`0\`으로 되돌아간다(랩어라운드). 이때 절대 시각 비교 \`now >= start + timeout\`을 쓰면 49.7일째에 \`start + timeout\`이 오버플로로 작은 수가 되어 타임아웃이 즉시 발동하는 버그가 생긴다.

대신 **부호 없는 뺄셈** \`(uint32_t)(now - start) >= timeout\`을 사용하면 랩어라운드 경계를 넘어도 경과 시간이 정확하다.

\`\`\`python
MASK32 = 0xFFFFFFFF

f_clk = 16_000_000
psc, arr, ccr = 15, 999, 250
f_tick = f_clk / (psc + 1)
f_pwm = f_tick / (arr + 1)
duty = ccr / (arr + 1)
print(f"f_tick={f_tick/1e6:.1f} MHz, f_pwm={f_pwm:.1f} Hz, duty={duty:.1%}")

# 32비트 카운터가 0xFFFFFFFA에서 시작해 10 ms 뒤 0x00000004로 랩어라운드한 상황
start = 0xFFFFFFFA
now = (start + 10) & MASK32
elapsed = (now - start) & MASK32
bad_deadline = (start + 10) & MASK32
print(f"now=0x{now:08X}, 안전한 경과={elapsed} ms, 잘못된 비교(start 시점 now>=deadline)={start >= bad_deadline}")
\`\`\`

\`\`\`output
f_tick=1.0 MHz, f_pwm=1000.0 Hz, duty=25.0%
now=0x00000004, 안전한 경과=10 ms, 잘못된 비교(start 시점 now>=deadline)=True
\`\`\`

### 주변장치 클록(RCC)과 고전류 부하 구동 주의

실제 MCU(STM32 등)에서는 전력을 아끼기 위해 전원이 켜진 직후 타이머·GPIO·ADC 주변장치의 **클록(Clock Tree / RCC)**이 기본적으로 꺼져 있다. 주변장치 레지스터에 값을 쓰기 전에 반드시 RCC 레지스터에서 해당 모듈의 클록을 먼저 켜야 설정이 반영된다.

또한 MCU GPIO 핀 하나가 직접 흘릴 수 있는 전류는 보통 $8 \sim 25\,\mathrm{mA}$ 수준이다. PWM 신호로 DC 모터나 릴레이 같은 **고전류 유도성 부하**를 구동할 때는 핀에 직접 연결하지 말고 **MOSFET(또는 모터 드라이버 IC)**로 전력을 스위칭해야 하며, 코일 전류를 끊을 때 생기는 역기전력($V = L \frac{dI}{dt}$, [[lesson:electromagnetic-induction]])으로부터 회로를 보호하는 **플라이백(환류) 다이오드**를 부하에 병렬(역방향)로 연결한다.

\`start\` 시점에서 아직 0 ms밖에 지나지 않았는데도 잘못된 덧셈 비교는 \`True\`를 반환해 오동작한다. 반면 부호 없는 뺄셈은 모듈로 $2^{32}$ 산술 덕분에 랩어라운드 직후에도 정확히 \`10 ms\`를 구한다. 아래 인터랙티브 실험에서 PSC·ARR·CCR을 직접 바꿔 PWM 파형 변화를 확인한 뒤, [[lesson:adc-sampling-sensors]]으로 넘어간다.
`,
  experiment: {
    title: "타이머 분주비(PSC)·ARR·CCR에 따른 PWM 파형 변화",
    diagram: "emb-timer-pwm",
    instructions: md`
1. 시스템 클록 16 MHz, PSC 15, ARR 999, 듀티비 25% 상태에서 타이머 틱 주파수, PWM 주파수, CCR 값, 평균 전압을 기록하십시오.
2. 다른 값은 그대로 두고 시스템 클록만 48 MHz로 바꾸십시오. PWM 주파수가 몇 배가 되는지 확인하고, 다시 1 kHz를 만들려면 PSC를 얼마로 맞춰야 하는지 계산해 적용하십시오.
3. 16 MHz·PSC 15·ARR 999로 되돌린 뒤 듀티비를 25%에서 75%로 올리고 파형의 HIGH 폭과 평균 출력 전압을 비교하십시오.
`,
    expected: md`
- 16 MHz, PSC 15(16분주), ARR 999(1000틱), 듀티 25%에서는 틱 주파수 1 MHz, PWM 주파수 1 kHz, 주기 1 ms, CCR 250, 평균 전압 0.825 V가 된다.
- 클록을 48 MHz로 올리면 PWM 주파수는 3배인 3 kHz가 된다. 다시 1 kHz를 만들려면 분주비를 48로 맞춰야 하므로 PSC를 47로 설정한다.
- 듀티비를 75%로 올리면 CCR은 750, 평균 출력 전압은 $0.75 \times 3.3 = 2.475\,\mathrm{V}$로 3배가 되며 파형의 주기는 1 ms로 변하지 않는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "카운터가 0으로 되돌아간 직후의 뺄셈 결과를 예측해 십진수로 적으십시오.",
      code: c`
#include <stdint.h>
#include <stdio.h>

int main(void) {
    uint32_t start = 0xFFFFFFF0u;
    uint32_t now = 0x00000010u;
    printf("%u\n", now - start);
    return 0;
}
`,
      expected: "32",
      explanation: "`start`에서 0으로 되돌아가기까지 16, 거기서 `now`까지 16이 더 지났으므로 32다. 부호 없는 뺄셈은 $2^{32}$로 나눈 나머지를 남기므로 되돌아간 경계를 넘어도 지난 시간이 그대로 나온다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "시스템 클록이 $72\\,\\mathrm{MHz}$인 타이머에서 `PSC = 71`, `ARR = 999`로 설정했다. PWM 출력 주파수는?",
      choices: [
        "$100\\,\\mathrm{Hz}$",
        "$1\\,\\mathrm{kHz}$",
        "$10\\,\\mathrm{kHz}$",
        "$72\\,\\mathrm{kHz}$",
      ],
      answer: 1,
      explanation: "분주비는 $71 + 1 = 72$이므로 $f_{\\text{tick}} = 1\\,\\mathrm{MHz}$이고, 1주기는 $999 + 1 = 1000$틱이므로 $f_{\\text{PWM}} = 1\\,\\mathrm{kHz}$다. $72\\,\\mathrm{kHz}$는 분주비를 빼먹은 오답이고, $10\\,\\mathrm{kHz}$는 100틱으로 착각한 오답이다.",
    },
    {
      key: "c2",
      question: "`ARR = 199`로 설정된 PWM 타이머에서 듀티비 $40\\%$를 만들기 위한 `CCR` 값은?",
      choices: [
        "`40`",
        "`79`",
        "`80`",
        "`120`",
      ],
      answer: 2,
      explanation: "1주기는 $\\text{ARR} + 1 = 200$틱이므로 $40\\%$ 듀티비는 $\\text{CCR} = 200 \\times 0.40 = 80$이다. `79`는 `+1`을 빠뜨린 오답이고, `120`은 60%에 해당하는 오답이다.",
    },
    {
      key: "c3",
      question: "부호 없는 32비트 밀리초 카운터가 `start = 0xFFFFFFF0`에서 시작해 현재 `now = 0x00000010`이다. 경과 시간 `(uint32_t)(now - start)`는?",
      choices: [
        "`16 ms`",
        "`31 ms`",
        "`0 ms`",
        "`32 ms`",
      ],
      answer: 3,
      explanation: "`0xFFFFFFF0`에서 `0x00000000`까지 16틱, 거기서 `0x00000010`까지 16틱이 지나 총 $32\\,\\mathrm{ms}$다. `31 ms`는 0으로 넘어가는 1틱을 빠뜨린 오답이고, `16 ms`는 랩어라운드 이후만 센 오답이다.",
    },
    {
      key: "c4",
      question: "3.3 V 논리 PWM의 주파수는 20 kHz로 고정하고 듀티비만 20%에서 60%로 올렸다. 저역통과 필터를 거친 평균 출력 전압의 변화는?",
      choices: [
        "$0.66\\,\\mathrm{V}$에서 $1.98\\,\\mathrm{V}$로 3배가 된다.",
        "$1.65\\,\\mathrm{V}$에서 $3.30\\,\\mathrm{V}$로 2배가 된다.",
        "주파수가 같으므로 평균 전압도 $0.66\\,\\mathrm{V}$로 유지된다.",
        "듀티비가 커져 평균 전압이 $1.98\\,\\mathrm{V}$에서 $0.66\\,\\mathrm{V}$로 줄어든다.",
      ],
      answer: 0,
      explanation: "평균 출력 전압은 $V_{\\text{avg}} = D \\cdot V_{DD}$이므로 주파수가 같아도 듀티비에 비례한다. 따라서 $0.66\\,\\mathrm{V}$에서 $1.98\\,\\mathrm{V}$로 3배가 되며, 유지된다거나 줄어든다는 선택지는 오답이다.",
    },
  ],
  references: [
    {
      title: "Arm Developer · Cortex-M SysTick Timer Reference",
      url: "https://developer.arm.com/documentation/dui0552/latest/cortex-m3-peripherals/system-timer--systick",
      note: "시스템 틱 카운터의 Reload 값과 주기 계산 규약 (영문)",
    },
    {
      title: "UT Austin EE 319K · Timers and PWM",
      url: "https://users.ece.utexas.edu/~valvano/",
      note: "하드웨어 타이머 분주, PWM 모터 제어와 주기 인터럽트 (영문)",
    },
  ],
});
