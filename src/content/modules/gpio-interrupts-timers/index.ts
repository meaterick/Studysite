import { defineModule, md } from "../../kit";
import gpioElectricalIo from "./gpio-electrical-io";
import interruptsNvicConcurrency from "./interrupts-nvic-concurrency";
import timersPwmControl from "./timers-pwm-control";
import adcSamplingSensors from "./adc-sampling-sensors";
import dmaZeroCopy from "./dma-zero-copy";

export default defineModule({
  slug: "gpio-interrupts-timers",
  track: "embedded",
  order: 2,
  title: "GPIO·인터럽트·타이머·ADC",
  summary: "디지털 입출력 회로와 인터럽트 기반 이벤트 처리를 익히고, 타이머·PWM·ADC로 시간과 아날로그 물리량을 정밀하게 제어한다.",
  anchor: md`
버튼 입력에 즉각 반응해 모터 속도를 바꾸고, 10 ms마다 온도 센서 전압을 읽어 기록하는 제어 보드를 설계한다. CPU를 멈추는 바쁜 대기(\`delay\`) 대신 인터럽트·하드웨어 타이머·ADC를 조합해 이벤트를 놓치지 않고 주기 제어를 수행하는 구조를 확인한다.
`,
  objectives: [
    "풀업·풀다운 입력과 Push-Pull·Open-Drain 출력 회로의 전기적 동작을 구별하고 스위치 디바운싱을 구현한다.",
    "인터럽트 진입 절차와 NVIC 우선순위 규칙을 설명하고, ISR과 메인 루프 사이의 경쟁 상태를 진단한다.",
    "시스템 클록에서 목표 PWM 주파수와 듀티비를 만드는 PSC·ARR·CCR 값을 계산하고 32비트 카운터 랩어라운드를 안전하게 처리한다.",
    "나이퀴스트 조건과 N비트 ADC의 LSB 크기를 계산해 양자화 오차와 에일리어싱을 판별한다.",
  ],
  checkpoint: "풀업 버튼의 논리 상태를 판별하고, 16 MHz 클록에서 1 kHz·듀티 25% PWM을 만드는 PSC·ARR·CCR 값과 12비트 3.3 V ADC의 1 LSB 크기를 계산한다.",
  lessons: [gpioElectricalIo, interruptsNvicConcurrency, timersPwmControl, adcSamplingSensors, dmaZeroCopy],
  recall: [
    { prompt: "입력 핀을 외부 회로와 연결하지 않은 채 두었을 때(플로팅) 발생하는 문제와, 내부 풀업 저항을 켰을 때 스위치 열림·닫힘의 논리 값을 쓰라." },
    { prompt: "Push-Pull 출력과 Open-Drain 출력의 회로 차이를 설명하고, I2C 버스에서 Open-Drain이 필요한 이유를 쓰라." },
    { prompt: "인터럽트 서비스 루틴(ISR)을 짧게 유지하고 블로킹 호출을 피해야 하는 이유와, 메인 루프에 데이터를 전달하는 안전한 패턴을 설명하라." },
    { prompt: "시스템 클록 f_clk, 프리스케일러 PSC, 자동 재적재 값 ARR이 주어졌을 때 PWM 주파수 공식과 듀티비 공식을 쓰라.", hint: "카운터가 0부터 ARR까지 세므로 분모에 +1이 들어간다." },
    { prompt: "기준 전압 3.3 V인 12비트 ADC의 표현 단계 수와 1 LSB 전압을 계산하고, 표본화 주파수가 신호 최대 주파수의 2배 이하일 때 생기는 현상을 쓰라." },
  ],
});
