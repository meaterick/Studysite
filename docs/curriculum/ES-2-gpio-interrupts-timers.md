<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# ES-2 GPIO·인터럽트·타이머·ADC

[전체 목차](README.md) · 트랙 ES 임베디드 · [모듈 원본](../../src/content/modules/gpio-interrupts-timers/index.ts)

디지털 입출력 회로와 인터럽트 기반 이벤트 처리를 익히고, 타이머·PWM·ADC로 시간과 아날로그 물리량을 정밀하게 제어한다.

## 목표 문제

버튼 입력에 즉각 반응해 모터 속도를 바꾸고, 10 ms마다 온도 센서 전압을 읽어 기록하는 제어 보드를 설계한다. CPU를 멈추는 바쁜 대기(`delay`) 대신 인터럽트·하드웨어 타이머·ADC를 조합해 이벤트를 놓치지 않고 주기 제어를 수행하는 구조를 확인한다.

## 학습 목표

- 풀업·풀다운 입력과 Push-Pull·Open-Drain 출력 회로의 전기적 동작을 구별하고 스위치 디바운싱을 구현한다.
- 인터럽트 진입 절차와 NVIC 우선순위 규칙을 설명하고, ISR과 메인 루프 사이의 경쟁 상태를 진단한다.
- 시스템 클록에서 목표 PWM 주파수와 듀티비를 만드는 PSC·ARR·CCR 값을 계산하고 32비트 카운터 랩어라운드를 안전하게 처리한다.
- 나이퀴스트 조건과 N비트 ADC의 LSB 크기를 계산해 양자화 오차와 에일리어싱을 판별한다.

## 완료 점검

풀업 버튼의 논리 상태를 판별하고, 16 MHz 클록에서 1 kHz·듀티 25% PWM을 만드는 PSC·ARR·CCR 값과 12비트 3.3 V ADC의 1 LSB 크기를 계산한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [GPIO와 디지털 입출력 회로](#lesson-gpio-electrical-io) | 핵심 | 20분 | — |
| 2 | [인터럽트, NVIC와 동시성 기초](#lesson-interrupts-nvic-concurrency) | 핵심 | 20분 | — |
| 3 | [하드웨어 타이머와 PWM 제어](#lesson-timers-pwm-control) | 핵심 | 25분 | — |
| 4 | [ADC와 아날로그 센서 계측](#lesson-adc-sampling-sensors) | 핵심 | 30분 | — |
| 5 | [DMA와 CPU 부하 절감](#lesson-dma-zero-copy) | 보충 | 10분 | — |

## 핵심 레슨

<a id="lesson-gpio-electrical-io"></a>

### 1. GPIO와 디지털 입출력 회로

핵심 · 20분 · [본문 원본](../../src/content/modules/gpio-interrupts-timers/gpio-electrical-io.ts) · [실습 원본](../../src/content/modules/gpio-interrupts-timers/labs/gpio-electrical-io.ts)

**학습 목표:** 풀업 입력과 Push-Pull·Open-Drain 출력의 전기적 동작을 구별하고, LED 전류 제한 저항 계산과 스위치 디바운싱을 구현한다.

**쓰이는 곳:** 레지스터 비트가 0과 1로 바뀌더라도 핀에 연결된 저항과 스위치 회로가 맞지 않으면 오동작하거나 부품이 손상된다.

**본문 절:** 디지털 논리 문턱 전압과 플로팅 입력 · Push-Pull 출력과 Open-Drain 출력 · LED 전류 제한 저항과 스위치 디바운싱

**구성:** 확인 문제 4 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` LED 저항 계산과 Active-Low 스위치 디바운서

**참고 자료**

- [Jack Ganssle · A Guide to Debouncing](https://www.ganssle.com/debouncing.htm) — 실제 스위치 바운싱 오실로스코프 측정 데이터와 하드웨어·소프트웨어 디바운싱 기법 (영문)
- [UT Austin EE 319K · Jonathan Valvano Embedded Systems](https://users.ece.utexas.edu/~valvano/) — MCU GPIO 포트 회로, 스위치와 LED 인터페이싱 기초 (영문)

<a id="lesson-interrupts-nvic-concurrency"></a>

### 2. 인터럽트, NVIC와 동시성 기초

핵심 · 20분 · [본문 원본](../../src/content/modules/gpio-interrupts-timers/interrupts-nvic-concurrency.ts)

**학습 목표:** 폴링과 인터럽트의 동작 차이를 비교하고, NVIC 우선순위 규칙과 ISR 동시성 오류의 원인을 진단한다.

**쓰이는 곳:** 외부 버튼·센서·통신 수신을 놓치지 않으면서 CPU 전력과 응답 지연을 줄이려면 인터럽트 기반 이벤트 처리가 필수다.

**본문 절:** 폴링과 인터럽트 · ISR 작성 원칙과 공유 데이터 보호 · 비원자적 공유 카운터의 경쟁 상태 확인하기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 코드 셀 1 · 그림 1

**서술형**

- `d1` 메인 루프와 ISR이 64비트 타임스탬프 전역 변수를 32비트 MCU에서 공유할 때, `volatile`만으로는 왜 데이터 찢어짐(tearing)을 막지 못하는지 설명하고 해결 방법을 쓰라.

**참고 자료**

- [Arm Developer · Cortex-M4 Generic User Guide (NVIC)](https://developer.arm.com/documentation/dui0553/latest/) — NVIC 레지스터 구조(ISER, ICER, ISPR, IPR)와 예외 모델 공식 문서 (영문)
- [Lee & Seshia · Introduction to Embedded Systems (Ch. 10 Interrupts)](https://ptolemy.berkeley.edu/books/leeseshia/) — 인터럽트 기반 동시성, 임계 구역과 경쟁 상태 분석 (영문)

<a id="lesson-timers-pwm-control"></a>

### 3. 하드웨어 타이머와 PWM 제어

핵심 · 25분 · [본문 원본](../../src/content/modules/gpio-interrupts-timers/timers-pwm-control.ts) · [실습 원본](../../src/content/modules/gpio-interrupts-timers/labs/timers-pwm-control.ts)

**학습 목표:** 프리스케일러(PSC)와 자동 재적재(ARR)로 타이머·PWM 주파수와 듀티비를 계산하고, 32비트 카운터 오버플로에 안전한 경과 시간을 구현한다.

**쓰이는 곳:** 정확한 주기 샘플링, LED 밝기 조절, DC·서보 모터 제어는 모두 소프트웨어 지연 루프가 아니라 하드웨어 타이머로 만든다.

**본문 절:** 하드웨어 타이머의 3대 핵심 레지스터 · PWM(펄스 폭 변조)과 평균 전압 · 32비트 밀리초 카운터 랩어라운드와 안전한 타임아웃 · 주변장치 클록(RCC)과 고전류 부하 구동 주의

**구성:** 확인 문제 4 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` PWM 레지스터 계산기와 32비트 랩어라운드 타임아웃

**브라우저 실험 · 타이머 분주비(PSC)·ARR·CCR에 따른 PWM 파형 변화**

1. 시스템 클록 16 MHz, PSC 15, ARR 999, 듀티비 25% 상태에서 타이머 틱 주파수, PWM 주파수, CCR 값, 평균 전압을 기록하십시오.
2. 다른 값은 그대로 두고 시스템 클록만 48 MHz로 바꾸십시오. PWM 주파수가 몇 배가 되는지 확인하고, 다시 1 kHz를 만들려면 PSC를 얼마로 맞춰야 하는지 계산해 적용하십시오.
3. 16 MHz·PSC 15·ARR 999로 되돌린 뒤 듀티비를 25%에서 75%로 올리고 파형의 HIGH 폭과 평균 출력 전압을 비교하십시오.

**참고 자료**

- [Arm Developer · Cortex-M SysTick Timer Reference](https://developer.arm.com/documentation/dui0552/latest/cortex-m3-peripherals/system-timer--systick) — 시스템 틱 카운터의 Reload 값과 주기 계산 규약 (영문)
- [UT Austin EE 319K · Timers and PWM](https://users.ece.utexas.edu/~valvano/) — 하드웨어 타이머 분주, PWM 모터 제어와 주기 인터럽트 (영문)

<a id="lesson-adc-sampling-sensors"></a>

### 4. ADC와 아날로그 센서 계측

핵심 · 30분 · [본문 원본](../../src/content/modules/gpio-interrupts-timers/adc-sampling-sensors.ts) · [실습 원본](../../src/content/modules/gpio-interrupts-timers/labs/adc-sampling-sensors.ts)

**학습 목표:** N비트 ADC의 1 LSB 크기와 양자화 오차를 계산하고, 나이퀴스트 표본화 조건과 디지털 필터로 센서 신호를 해석한다.

**쓰이는 곳:** 온도·압력·전류·배터리 전압 같은 물리량은 연속 전압으로 들어오므로 ADC로 변환하는 과정의 오차와 주파수 한계를 알아야 한다.

**본문 절:** 표본화와 양자화 · 나이퀴스트 조건과 에일리어싱 · 센서 노이즈를 줄이는 지수 이동 평균(EMA) 필터

**구성:** 확인 문제 4 · 서술형 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` ADC 전압·분압 센서 복원과 누산기 정수 EMA 필터

**브라우저 실험 · ADC 분해능(4~12비트)과 양자화 오차 측정**

1. 분해능 4-bit, 기준 전압 3.3 V에서 입력 전압을 약 1.65 V(50%)로 맞추십시오. 표현 단계 수, 1 LSB 크기(mV), 디지털 코드를 기록하십시오.
2. 입력 전압을 50%에서 52%로 조금 올렸을 때 4-bit에서는 디지털 코드와 복원 전압이 변하는지 확인하십시오.
3. 분해능을 12-bit로 바꾸고 같은 52% 입력에서의 1 LSB 크기와 양자화 오차가 4-bit와 어떻게 달라지는지 비교하십시오.

**서술형**

- `d1` 표본화 주파수 $1\,\mathrm{kHz}$인 시스템에서 $120\,\mathrm{Hz}$ 모터 진동을 측정하려는데 $880\,\mathrm{Hz}$ 전기 노이즈가 유입되었다. 이 노이즈가 소프트웨어 필터로 제거되지 않는 이유와 하드웨어 대책을 설명하라.

**참고 자료**

- [Lee & Seshia · Introduction to Embedded Systems (Sampling & ADC)](https://ptolemy.berkeley.edu/books/leeseshia/) — 아날로그-디지털 변환, 표본화 정리와 에일리어싱 기초 (영문)
- [UT Austin EE 319K · ADC and Sensor Interfacing](https://users.ece.utexas.edu/~valvano/) — SAR ADC 분해능, 정밀도와 디지털 필터링 (영문)

## 보충 레슨

<a id="lesson-dma-zero-copy"></a>

### 5. DMA와 CPU 부하 절감

보충 · 10분 · [본문 원본](../../src/content/modules/gpio-interrupts-timers/dma-zero-copy.ts)

**학습 목표:** 바이트 단위 ISR 전송과 DMA 블록 전송의 CPU 점유율을 계산해 비교하고, 더블 버퍼링의 역할을 설명한다.

**쓰이는 곳:** 오디오·진동 ADC 샘플링이나 고속 SPI·UART 통신을 CPU 인터럽트로만 처리하면 연산할 시간이 남지 않는다.

**본문 절:** 바이트 단위 ISR의 병목 · DMA(Direct Memory Access) 컨트롤러 · 원형 DMA와 Half-Transfer 더블 버퍼링

**구성:** 확인 문제 3 · 코드 셀 1

**참고 자료**

- [Arm Developer · Cortex-M Architecture & Memory System](https://developer.arm.com/documentation/ddi0403/latest/) — 시스템 버스 매트릭스, 메모리 접근과 주변장치 전송 구조 (영문)

## 백지 복습

1. 입력 핀을 외부 회로와 연결하지 않은 채 두었을 때(플로팅) 발생하는 문제와, 내부 풀업 저항을 켰을 때 스위치 열림·닫힘의 논리 값을 쓰라.
2. Push-Pull 출력과 Open-Drain 출력의 회로 차이를 설명하고, I2C 버스에서 Open-Drain이 필요한 이유를 쓰라.
3. 인터럽트 서비스 루틴(ISR)을 짧게 유지하고 블로킹 호출을 피해야 하는 이유와, 메인 루프에 데이터를 전달하는 안전한 패턴을 설명하라.
4. 시스템 클록 f_clk, 프리스케일러 PSC, 자동 재적재 값 ARR이 주어졌을 때 PWM 주파수 공식과 듀티비 공식을 쓰라.
5. 기준 전압 3.3 V인 12비트 ADC의 표현 단계 수와 1 LSB 전압을 계산하고, 표본화 주파수가 신호 최대 주파수의 2배 이하일 때 생기는 현상을 쓰라.
