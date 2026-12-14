import { defineModule, md } from "../../kit";
import interruptsNvicConcurrency from "./interrupts-nvic-concurrency";
import timersPwmControl from "./timers-pwm-control";
import adcSamplingSensors from "./adc-sampling-sensors";
import dmaZeroCopy from "./dma-zero-copy";

export default defineModule({
  slug: "gpio-interrupts-timers",
  track: "embedded",
  order: 3,
  title: "인터럽트, 타이머·PWM과 아날로그 센서",
  summary: "폴링의 한계를 넘는 인터럽트 이벤트 처리를 익히고, 하드웨어 타이머·PWM·ADC로 시간과 연속 아날로그 물리량을 정밀하게 제어한다.",
  anchor: md`
버튼 입력에 즉각 반응해 모터 속도를 바꾸고, 10 ms마다 온도 센서 전압을 읽어 기록하는 제어 보드를 설계한다. CPU를 멈추는 바쁜 대기(\`delay\`) 대신 인터럽트·하드웨어 타이머·ADC를 조합해 이벤트를 놓치지 않고 주기 제어를 수행하는 구조를 확인한다.
`,
  objectives: [
    "폴링과 인터럽트의 차이를 비교하고 NVIC 우선순위 규칙과 ISR 동시성 오류의 원인을 진단한다.",
    "시스템 클록에서 목표 PWM 주파수와 듀티비를 만드는 PSC·ARR·CCR 값을 계산하고 32비트 카운터 랩어라운드를 안전하게 처리한다.",
    "나이퀴스트 조건과 N비트 ADC의 LSB 크기를 계산해 양자화 오차와 에일리어싱을 판별하고 업스케일 EMA 필터를 구현한다.",
  ],
  checkpoint: "ARM NVIC 우선순위 선점 규칙을 적용하고, 16 MHz 클록에서 1 kHz·듀티 25% PWM을 만드는 PSC·ARR·CCR 값과 12비트 3.3 V ADC의 1 LSB 크기를 계산한다.",
  lessons: [interruptsNvicConcurrency, timersPwmControl, adcSamplingSensors, dmaZeroCopy],
  recall: [
    { prompt: "인터럽트 서비스 루틴(ISR)을 짧게 유지하고 블로킹 호출을 피해야 하는 이유와, 메인 루프에 데이터를 전달하는 안전한 패턴을 설명하라." },
    { prompt: "ARM Cortex-M NVIC에서 우선순위 숫자가 0인 인터럽트와 2인 인터럽트 중 어느 쪽이 더 높은지 쓰고, 보류(pending) 플래그를 지우지 않을 때의 현상을 설명하라." },
    { prompt: "시스템 클록 f_clk, 프리스케일러 PSC, 자동 재적재 값 ARR이 주어졌을 때 PWM 주파수 공식과 듀티비 공식을 쓰라.", hint: "카운터가 0부터 ARR까지 세므로 분모에 +1이 들어간다." },
    { prompt: "기준 전압 3.3 V인 12비트 ADC의 표현 단계 수와 1 LSB 전압을 계산하고, 표본화 주파수가 신호 최대 주파수의 2배 이하일 때 생기는 현상을 쓰라." },
  ],
});
