import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/adc-sampling-sensors";

export default defineLesson({
  id: "adc-sampling-sensors",
  title: "ADC와 아날로그 센서 계측",
  tier: "core",
  requires: ["timers-pwm-control"],
  goal: "N비트 ADC의 1 LSB 크기와 양자화 오차를 계산하고, 나이퀴스트 표본화 조건과 디지털 필터로 센서 신호를 해석한다.",
  why: "온도·압력·전류·배터리 전압 같은 물리량은 연속 전압으로 들어오므로 ADC로 변환하는 과정의 오차와 주파수 한계를 알아야 한다.",
  body: md`
### 연속 전압을 숫자로 바꾸는 표본화와 양자화

GPIO 입력 핀은 전압이 $0\,\mathrm{V}$에 가까운지($0$) $3.3\,\mathrm{V}$에 가까운지($1$) 두 상태만 구별한다. 그러나 온도 센서, 조도 센서, 배터리 잔량 회로는 $0\,\mathrm{V}$와 $3.3\,\mathrm{V}$ 사이의 연속적인 전압(예: $1.65\,\mathrm{V}$, $2.41\,\mathrm{V}$)을 출력한다. **ADC(Analog-to-Digital Converter)**는 이 연속 시간·연속 전압 신호를 이산 시간·이산 숫자로 바꾸는 주변장치다. 배터리 전압처럼 $V_{\text{ref}}$보다 높은 신호는 [[lesson:dc-circuits|전압 분배기]]로 낮추어 입력 핀에 연결한다. 변환은 두 단계로 이루어진다.

1. **표본화(Sampling)**: 일정 주기 $T_s = 1 / f_s$마다 입력 전압을 샘플-앤-홀드 커패시터에 붙잡는다.
2. **양자화(Quantization)**: 붙잡은 전압을 $N$비트 정수 코드($0 \sim 2^N - 1$) 중 하나로 대응시킨다.

기준 전압이 $V_{\text{ref}}$인 $N$비트 ADC의 최소 전압 간격인 **1 LSB(Least Significant Bit)** 크기와 내림(floor) 기준 디지털 코드는 다음과 같다.

\`\`\`math
\Delta V = \frac{V_{\text{ref}}}{2^N}, \qquad \text{code} = \min\!\left(2^N - 1,\; \left\lfloor \frac{V_{\text{in}}}{\Delta V} \right\rfloor\right)
\`\`\`

예를 들어 $V_{\text{ref}} = 3.3\,\mathrm{V}$인 12비트 ADC는 $2^{12} = 4096$단계를 가지며, $1\,\mathrm{LSB} = 3.3 / 4096 \approx 0.8057\,\mathrm{mV}$다. 반올림 기준 이상적인 양자화기의 최대 양자화 오차는 $\pm \frac{1}{2}\,\mathrm{LSB}$다.

### 나이퀴스트 조건과 에일리어싱

**나이퀴스트-섀넌 표본화 정리**에 따르면, 최대 주파수가 $f_{\max}$인 신호를 왜곡 없이 복원하려면 표본화 주파수 $f_s$가 반드시 $2 f_{\max}$보다 커야 한다.

\`\`\`math
f_s > 2 f_{\max}
\`\`\`

$f_s \le 2 f_{\max}$이면 고주파 성분이 낮은 주파수로 접혀 보이는 **에일리어싱(Aliasing)**이 발생한다. 빠르게 회전하는 자동차 바퀴를 느린 프레임 속도의 카메라로 찍었을 때 바퀴가 천천히 돌거나 반대로 도는 것처럼 보이는 현상과 같은 원리다.

:::warn 흔한 오해: 에일리어싱이 생긴 뒤 디지털 저역통과 필터로 고주파 잡음을 지우면 된다
표본화가 끝난 순간 고주파 잡음은 이미 저주파 신호와 구별할 수 없는 가짜 저주파로 섞여 버린다. 따라서 에일리어싱을 막으려면 디지털 필터가 아니라 **ADC 입력 앞단의 아날로그 [[lesson:rc-charging|RC 저역통과 필터]](안티에일리어싱 필터)**로 $f_s / 2$ 이상의 성분을 미리 줄여야 한다.
:::

### 센서 노이즈를 줄이는 지수 이동 평균(EMA) 필터

안티에일리어싱을 거친 뒤에도 열잡음이나 전원 리플로 ADC 코드가 $\pm 2\sim 3$ LSB 흔들릴 수 있다. 메모리가 적은 MCU에서는 과거 샘플을 전부 저장하는 이동 평균 대신 상태 변수 하나만 쓰는 **지수 이동 평균(EMA, Exponential Moving Average)**을 자주 사용한다.

\`\`\`math
y[n] = \alpha x[n] + (1 - \alpha) y[n - 1], \qquad 0 < \alpha \le 1
\`\`\`

정수로 $\alpha = 1/4$를 구현할 때 \`ema += (x - ema) >> 2\`처럼 단순 시프트를 쓰면 \`x - ema\`가 \`1, 2, 3\`일 때 시프트 결과가 \`0\`이 되어 출력이 영영 움직이지 않는 **3-LSB 데드존(deadzone)**과 음수 내림 편향이 생긴다. 대신 상태 변수 \`acc\`를 $4$배(\`<< 2\`) 키워 보관하는 **업스케일 누산기(upscaled accumulator)** 방식을 쓰면 데드존 없이 정확히 수렴한다.

\`\`\`python
v_ref, bits = 3.3, 12
levels = 1 << bits
lsb = v_ref / levels

v_in = 1.65
code = min(levels - 1, int(v_in / lsb))
reconstructed = code * lsb
print(f"1 LSB = {lsb * 1000:.4f} mV, code = {code}, 복원 = {reconstructed:.4f} V")

# 노이즈가 섞인 ADC 코드(참값 2048 주변)에 alpha = 1/4 업스케일 정수 EMA 적용
raw_codes = [2048, 2054, 2042, 2051, 2046, 2049]
acc = raw_codes[0] << 2
filtered = [raw_codes[0]]
for x in raw_codes[1:]:
    acc = acc - (acc >> 2) + x
    filtered.append((acc + 2) >> 2)
print("원시 코드:", raw_codes)
print("EMA 결과: ", filtered)
\`\`\`

\`\`\`output
1 LSB = 0.8057 mV, code = 2048, 복원 = 1.6500 V
원시 코드: [2048, 2054, 2042, 2051, 2046, 2049]
EMA 결과:  [2048, 2050, 2048, 2049, 2048, 2049]
\`\`\`

원시 코드가 \`2042~2054\`(폭 12)로 흔들리는 동안 업스케일 EMA 출력은 \`2048~2050\`(폭 2)으로 안정되면서 참값 \`2048\` 주변으로 편향 없이 수렴했다. 아래 인터랙티브 실험에서 분해능과 기준 전압에 따른 양자화 계단 변화를 확인하고, 다음 모듈의 [[lesson:uart-async-serial]]에서 계측한 데이터를 외부로 전송하는 직렬 통신을 학습한다.
`,
  exercises,
  experiment: {
    title: "ADC 분해능(4~12비트)과 양자화 오차 측정",
    diagram: "emb-adc-quantization",
    instructions: md`
1. 분해능 4-bit, 기준 전압 3.3 V에서 입력 전압을 약 1.65 V(50%)로 맞추십시오. 표현 단계 수, 1 LSB 크기(mV), 디지털 코드를 기록하십시오.
2. 입력 전압을 50%에서 52%로 조금 올렸을 때 4-bit에서는 디지털 코드와 복원 전압이 변하는지 확인하십시오.
3. 분해능을 12-bit로 바꾸고 같은 52% 입력에서의 1 LSB 크기와 양자화 오차가 4-bit와 어떻게 달라지는지 비교하십시오.
`,
    expected: md`
- 4-bit, 3.3 V 기준에서는 총 16단계이며 $1\,\mathrm{LSB} = 3300 / 16 = 206.25\,\mathrm{mV}$다. 입력 1.65 V(50%)는 정확히 코드 8(0x8), 복원 전압 1.65 V, 양자화 오차 0 mV다.
- 입력을 52%(1.716 V)로 올려도 4-bit 계단 폭(206.25 mV) 안이므로 코드는 8에 머물고 양자화 오차가 66 mV로 커진다.
- 12-bit로 올리면 4096단계, $1\,\mathrm{LSB} \approx 0.806\,\mathrm{mV}$가 되어 1.716 V에서 코드 2129, 양자화 오차는 0.8 mV 미만으로 크게 줄어든다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "같은 식을 순서만 바꾸어 계산한다. 두 값을 예측해 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int code = 2048;
    int first = code / 4096 * 3300;
    int second = code * 3300 / 4096;
    printf("%d %d\n", first, second);
    return 0;
}
`,
      expected: "0 1650",
      explanation: "`code / 4096`은 정수 나눗셈이라 0이고, 0에 3300을 곱해도 0이다. 곱셈을 먼저 하면 $6758400 / 4096 = 1650$이 된다. 정수로 비율을 계산할 때는 곱한 뒤에 나눈다.",
    },
  ],
  checks: [
    {
      key: "c1",
      question: "기준 전압이 $3.3\\,\\mathrm{V}$인 10비트 ADC의 표현 단계 수와 1 LSB 크기에 가장 가까운 값은?",
      choices: [
        "1024단계, 약 $3.22\\,\\mathrm{mV}$",
        "1000단계, 약 $3.30\\,\\mathrm{mV}$",
        "4096단계, 약 $0.81\\,\\mathrm{mV}$",
        "256단계, 약 $12.89\\,\\mathrm{mV}$",
      ],
      answer: 0,
      explanation: "10비트 ADC는 $2^{10} = 1024$단계를 가지며 $1\\,\\mathrm{LSB} = 3300 / 1024 \\approx 3.223\\,\\mathrm{mV}$다. 4096단계는 12비트, 256단계는 8비트에 해당하고 1000단계는 2의 거듭제곱이 아니다.",
    },
    {
      key: "c2",
      question: "진동 센서의 관심 신호 대역이 최대 $400\\,\\mathrm{Hz}$다. 에일리어싱을 피하기 위해 필요한 최소 표본화 주파수 조건은?",
      choices: [
        "$f_s > 200\\,\\mathrm{Hz}$",
        "$f_s > 800\\,\\mathrm{Hz}$",
        "$f_s = 400\\,\\mathrm{Hz}$",
        "$f_s > 400\\,\\mathrm{Hz}$",
      ],
      answer: 1,
      explanation: "나이퀴스트 조건은 $f_s > 2 f_{\\max}$이므로 $800\\,\\mathrm{Hz}$보다 높아야 한다. $200\\,\\mathrm{Hz}$나 $400\\,\\mathrm{Hz}$는 2배 조건을 만족하지 못해 에일리어싱이 생기므로 오답이다.",
    },
    {
      key: "c3",
      question: "표본화 주파수가 $1\\,\\mathrm{kHz}$인 ADC 입력에 $900\\,\\mathrm{Hz}$ 노이즈가 유입되어 디지털 데이터에 $100\\,\\mathrm{Hz}$ 가짜 파형이 나타났다. 근본적인 해결책은?",
      choices: [
        "ADC 분해능을 10비트에서 12비트로 높여 양자화 간격을 더 촘촘하게 줄인다.",
        "샘플링이 끝난 디지털 배열에 소프트웨어 이동 평균 필터를 길게 추가해 평활화한다.",
        "ADC 앞단에 아날로그 안티에일리어싱 필터를 두거나 표본화 주파수를 $1.8\\,\\mathrm{kHz}$ 넘게 올린다.",
        "기준 전압 $V_{\\text{ref}}$를 $3.3\\,\\mathrm{V}$에서 $5.0\\,\\mathrm{V}$로 높여 입력 동적 범위를 넓힌다.",
      ],
      answer: 2,
      explanation: "$900\\,\\mathrm{Hz}$ 노이즈가 $1\\,\\mathrm{kHz}$로 표본화되면 $|1000 - 900| = 100\\,\\mathrm{Hz}$로 에일리어싱된다. 비트 수 증가나 소프트웨어 이동 평균, 기준 전압 상향은 이미 접힌 가짜 신호를 분리하지 못하므로 오답이다.",
    },
    {
      key: "c4",
      question: "EMA 필터 $y[n] = \\alpha x[n] + (1 - \\alpha) y[n - 1]$에서 $\\alpha$를 $0.5$에서 $0.1$로 줄였을 때의 거동 변화는?",
      choices: [
        "노이즈 억제 효과와 급격한 변화에 대한 반응 속도가 함께 빨라진다.",
        "노이즈 억제 효과가 약해지고 급격한 입력 변화에 즉각 따라가게 된다.",
        "이전 출력 $y[n-1]$의 비중이 크게 줄어들어 출력 파형의 진동 폭이 커진다.",
        "노이즈가 더 부드럽게 줄어들지만 급격한 입력 변화의 응답 지연이 커진다.",
      ],
      answer: 3,
      explanation: "$\\alpha$가 작을수록 과거 출력 $y[n-1]$의 가중치 $(1 - \\alpha)$가 커져 잡음은 줄어들지만 응답 지연이 길어진다. 반응 속도가 빨라지거나 진동이 커진다는 선택지는 $\\alpha$를 키웠을 때의 거동이므로 오답이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "표본화 주파수 $1\\,\\mathrm{kHz}$인 시스템에서 $120\\,\\mathrm{Hz}$ 모터 진동을 측정하려는데 $880\\,\\mathrm{Hz}$ 전기 노이즈가 유입되었다. 이 노이즈가 소프트웨어 필터로 제거되지 않는 이유와 하드웨어 대책을 설명하라.",
      answer: md`
표본화 주파수 $f_s = 1000\\,\\mathrm{Hz}$의 나이퀴스트 주파수는 $500\\,\\mathrm{Hz}$다. 이를 넘는 $880\\,\\mathrm{Hz}$ 노이즈가 표본화되면 에일리어싱으로 인해 $|1000 - 880| = 120\\,\\mathrm{Hz}$ 위치로 접혀 들어와 실제 $120\\,\\mathrm{Hz}$ 모터 진동과 주파수가 완전히 겹친다. 디지털 영역에서는 두 성분을 구별할 수 없으므로, 표본화 이전에 ADC 입력 앞단에 차단 주파수가 $500\\,\\mathrm{Hz}$ 미만(예: $200\\sim 300\\,\\mathrm{Hz}$)인 아날로그 저역통과(안티에일리어싱) 필터를 배치해 $880\\,\\mathrm{Hz}$ 성분을 미리 감쇠시켜야 한다.
`,
      keyPoints: [
        "880 Hz 노이즈가 f_s=1000 Hz에서 120 Hz로 에일리어싱되어 관심 신호와 겹침을 계산해 설명했다.",
        "디지털 필터로는 분리할 수 없으며 ADC 앞단의 아날로그 저역통과 필터가 필요함을 설명했다.",
      ],
    },
  ],
  references: [
    {
      title: "Lee & Seshia · Introduction to Embedded Systems (Sampling & ADC)",
      url: "https://ptolemy.berkeley.edu/books/leeseshia/",
      note: "아날로그-디지털 변환, 표본화 정리와 에일리어싱 기초 (영문)",
    },
    {
      title: "UT Austin EE 319K · ADC and Sensor Interfacing",
      url: "https://users.ece.utexas.edu/~valvano/",
      note: "SAR ADC 분해능, 정밀도와 디지털 필터링 (영문)",
    },
  ],
});
