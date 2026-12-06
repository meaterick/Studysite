import { defineLesson, md } from "../../kit";

export default defineLesson({
  id: "ac-waveforms",
  title: "교류 파형과 실효값",
  tier: "core",
  requires: ["dc-circuits", "electromagnetic-induction"],
  goal: "정현파의 주기에서 주파수를 구하고 최댓값에서 실효값을 계산한다.",
  why: "교류 신호를 측정할 때 오실로스코프는 시간에 따른 파형을 보여 주고, 실효값은 같은 저항에서 생기는 평균 열을 비교하는 데 쓰인다.",
  body: md`
### 시간에 따라 바뀌는 전압

[[lesson:electromagnetic-induction]]에서 회전하는 코일이 만드는 전압을 다루었다. 이상적인 교류 전원 하나를 $v(t)=V_{\mathrm p}\sin(2\pi ft)$로 나타낼 수 있다. **정현파**는 사인 함수의 모양으로 반복되는 파형이다. $V_{\mathrm p}$는 0 V에서 한쪽 꼭대기까지의 전압인 **최댓값**이다. 이 파형의 꼭대기와 바닥 사이 전압차는 $2V_{\mathrm p}$이다.

**주기** $T$는 같은 모양이 한 번 반복되기까지 걸리는 시간이다. **주파수** $f$는 1초 동안 반복되는 횟수다. 둘의 관계는 $f=1/T$이며 단위는 각각 초와 헤르츠(Hz)다. $2\pi ft$는 시간에 따라 누적한 각도다. 시간이 한 주기 증가하면 각도가 $2\pi$만큼 증가한다.

[[diagram:em-ac-waveform]]

### 평균에서 실효값으로

정현파 전압을 한 주기 동안 평균하면 양수와 음수가 상쇄되어 0 V가 된다. 저항에서는 순간 전력이 $p(t)=v(t)^2/R$이므로 전압이 양수인 구간과 음수인 구간 모두에 열이 발생한다. 전압을 **제곱하고, 한 주기 평균을 구하고, 제곱근을 취한 값**을 실효값(RMS)이라고 한다. 평균 전력은 $V_{\mathrm{rms}}^2/R$이다.

진폭이 $V_{\mathrm p}$인 정현파에서 사인 함수 제곱의 한 주기 평균은 $1/2$이다. 따라서 $V_{\mathrm{rms}}=V_{\mathrm p}/\sqrt{2}$가 된다. 같은 저항에 $V_{\mathrm{rms}}$와 같은 직류 전압을 걸면 같은 평균 전력으로 열이 발생한다.

### 손계산 예제

최댓값이 10 V인 파형의 연속한 두 마루가 5 ms와 25 ms에 나타난다. 이를 $100\,\Omega$ 저항에 연결했다고 가정한다.

| 단계 | 계산 | 결과 |
| --- | --- | --- |
| 마루 사이의 시간 | $25-5$ ms | $T=20$ ms |
| 초 단위로 바꾼 뒤 역수 | $1/0.020$ | $f=50$ Hz |
| 최댓값을 $\sqrt{2}$로 나눔 | $10/\sqrt{2}$ | $V_{\mathrm{rms}}\approx 7.07$ V |
| 저항의 평균 전력 | $(10/\sqrt{2})^2/100$ | $0.50$ W |

:::warn 파형을 확인한다
$V_{\mathrm p}/\sqrt{2}$는 직류 성분이 없는 정현파에서 성립한다. $+V_{\mathrm p}$와 $-V_{\mathrm p}$만 오가는 구형파는 제곱값이 줄곧 $V_{\mathrm p}^2$이므로 실효값이 $V_{\mathrm p}$이다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "같은 방향으로 올라가며 0 V를 지나는 두 연속 시점 사이가 10 ms다. 주파수는?",
      choices: ["5 Hz", "10 Hz", "50 Hz", "100 Hz"],
      answer: 3,
      explanation: "같은 방향의 0 V 통과점은 한 주기마다 돌아온다. $T=0.010$ s의 역수는 100 Hz다. 50 Hz에 대응하는 주기는 20 ms다.",
    },
    {
      key: "c2",
      question: "최댓값이 10 V인 정현파 전압의 실효값은 약 얼마인가?",
      choices: ["0 V", "7.07 V", "10 V", "14.14 V"],
      answer: 1,
      explanation: "정현파 전압 제곱의 평균은 $10^2/2$이므로 제곱근은 약 7.07 V다. 0 V는 전압을 그대로 평균한 값에 해당한다.",
    },
    {
      key: "c3",
      question: "$100\\,\\Omega$ 저항에 실효값 5 V의 교류를 건다. 평균 전력은?",
      choices: ["0.25 W", "0.50 W", "1.00 W", "2.50 W"],
      answer: 0,
      explanation: "평균 전력은 $V_{\\mathrm{rms}}^2/R = 25/100 = 0.25$ W다. 0.50 W는 이 신호가 정현파일 때의 최대 순간 전력이다.",
    },
    {
      key: "c4",
      question: "직류 성분이 없는 정현파에서 최댓값을 고정하고 주파수만 두 배로 높였다. 무엇이 달라지는가?",
      choices: ["주기는 두 배가 된다.", "실효값은 두 배가 된다.", "주기는 절반이 된다.", "실효값은 절반이 된다."],
      answer: 2,
      explanation: "주기는 주파수의 역수이므로 절반이 된다. 이 정현파의 실효값은 최댓값으로 정해져 주파수를 바꿔도 같다.",
    },
  ],
  references: [
    { title: "OpenStax · AC Sources", url: "https://openstax.org/books/university-physics-volume-2/pages/15-1-ac-sources", note: "정현파 전원, 각주파수, 실효값과 평균 전력 (영문)" },
  ],
});
