<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# ES-4 센서·PC와 통신하기: UART·SPI·I2C 버스

[전체 목차](README.md) · 트랙 ES 임베디드 · [모듈 원본](../../src/content/modules/serial-communication-buses/index.ts)

비동기 UART, 고속 동기 SPI, 공유 버스 I2C의 전기적 구조와 프레임 타이밍을 비교하고 오류 검출과 버퍼링을 구현한다.

## 목표 문제

MCU 하나에 PC 디버그 콘솔(UART), 고속 관성 센서와 외부 플래시(SPI), 온습도·기압 센서 여러 개(I2C)를 동시에 연결한다. 각 버스의 배선 수, 클록 동기화 방식, 풀업 저항 제약과 수신 링 버퍼를 계산해 데이터 손실 없이 통신하도록 설계한다.

## 학습 목표

- UART 8N1 프레임의 비트 순서·실효 전송률·클록 오차 한계를 계산하고 수신 링 버퍼를 구현한다.
- SPI 4선 전이중 시프트 레지스터 동작과 CPOL·CPHA 4가지 클록 모드를 판별한다.
- I2C 오픈드레인 풀업 회로의 상승 시간 제약, 7비트 주소+R/W 패킹, ACK/NACK 흐름을 설명한다.
- 배선 수·속도·확장성·잡음 내성을 기준으로 통신 버스를 선정하고 CRC 오류 검출을 적용한다.

## 완료 점검

115200 bps 8N1 UART의 실효 바이트 전송률과 보드레이트 허용 오차를 계산하고, SPI 모드 불일치 원인과 I2C 7비트 주소 바이트 변환을 설명한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [UART 비동기 직렬 통신](#lesson-uart-async-serial) | 핵심 | 35분 | — |
| 2 | [SPI 고속 동기 직렬 통신](#lesson-spi-sync-bus) | 핵심 | 30분 | — |
| 3 | [I2C 공유 버스와 오픈드레인](#lesson-i2c-open-drain-bus) | 핵심 | 35분 | — |
| 4 | [통신 버스 선정과 CRC 오류 검출](#lesson-protocol-selection-checksum) | 보충 | 25분 | — |

## 핵심 레슨

<a id="lesson-uart-async-serial"></a>

### 1. UART 비동기 직렬 통신

핵심 · 35분 · [본문 원본](../../src/content/modules/serial-communication-buses/uart-async-serial.ts) · [실습 원본](../../src/content/modules/serial-communication-buses/labs/uart-async-serial.ts)

**학습 목표:** UART 8N1 프레임의 비트 순서와 실효 전송률, 클록 오차 허용 범위를 계산하고 ISR 기반 원형 링 버퍼를 구현한다.

**쓰이는 곳:** UART는 단 두 가닥의 데이터 선만으로 디버그 콘솔, GPS·블루투스 모듈, 산업용 RS-485 장비와 통신하는 기본 인터페이스다.

**본문 절:** 직렬 통신과 클록 선이 없는 UART 8N1 프레임 · 16배 오버샘플링과 보드레이트 오차 한계

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` UART 수신용 고정 크기 원형 링 버퍼(RingBuffer)
- `ex2` C로 UART 수신 링 버퍼 만들기 (C)

**브라우저 실험 · UART 프레임 파형과 클록 오차에 따른 프레이밍 오류**

1. 전송 바이트 `0x41`, 보드레이트 115200 bps, 패리티 None(8N1), 클록 오차 0%에서 D0~D7 비트 순서를 읽고 프레임 길이와 실효 데이터율을 기록하십시오.
2. 패리티를 None에서 Even으로 바꾸십시오. 프레임 비트 수와 실효 데이터율의 변화를 확인하고, `0x41`(1이 2개)에서 패리티 비트가 0인 이유를 확인하십시오.
3. 패리티를 None으로 되돌린 뒤 수신 클록 오차를 0%에서 +2%, +6%로 차례로 올리십시오. Stop 비트의 샘플링 세로선이 비트 경계를 넘어가는 시점을 관찰하십시오.

**참고 자료**

- [Analog Devices · UART: A Hardware Communication Protocol](https://www.analog.com/en/resources/analog-dialogue/articles/uart-a-hardware-communication-protocol.html) — UART 프레임 구조, 보드레이트 동기화, 패리티와 프레이밍 오류 설명 (영문)

<a id="lesson-spi-sync-bus"></a>

### 2. SPI 고속 동기 직렬 통신

핵심 · 30분 · [본문 원본](../../src/content/modules/serial-communication-buses/spi-sync-bus.ts) · [실습 원본](../../src/content/modules/serial-communication-buses/labs/spi-sync-bus.ts)

**학습 목표:** SPI 4선 전이중 시프트 레지스터 교환을 추적하고, CPOL·CPHA 조합에 따른 4가지 클록 모드를 판별한다.

**쓰이는 곳:** 고속 IMU 센서, OLED 디스플레이, 외부 NOR Flash, SD 카드처럼 수 MHz~수십 MHz 대역폭이 필요한 장치에는 SPI를 사용한다.

**본문 절:** SPI 4선 구조와 전이중 교환 원리 · CPOL과 CPHA: 4가지 SPI 클록 모드 · 8클록 시프트 레지스터 교환 추적하기

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` SPI 전이중 1바이트 교환과 클록 모드 판별
- `ex2` GPIO로 SPI 신호를 만들어 센서 레지스터 읽기 (C)

**참고 자료**

- [Analog Devices · Introduction to SPI Interface](https://www.analog.com/en/resources/analog-dialogue/articles/introduction-to-spi-interface.html) — SPI 4선 구조, CPOL/CPHA 4가지 모드 타이밍과 데이지 체인 연결 (영문)

<a id="lesson-i2c-open-drain-bus"></a>

### 3. I2C 공유 버스와 오픈드레인

핵심 · 35분 · [본문 원본](../../src/content/modules/serial-communication-buses/i2c-open-drain-bus.ts) · [실습 원본](../../src/content/modules/serial-communication-buses/labs/i2c-open-drain-bus.ts)

**학습 목표:** I2C 오픈드레인 풀업 회로의 상승 시간 제약을 계산하고, 7비트 주소 패킹과 START·ACK·STOP 프레임 흐름을 해석한다.

**쓰이는 곳:** 배선 공간과 핀 수가 부족한 보드에서 온습도·기압·OLED·EEPROM 등 여러 칩을 단 두 선으로 제어할 때 I2C를 사용한다.

**본문 절:** 단 2선으로 여러 장치를 묶는 오픈드레인 버스 · START·STOP, 7비트 주소와 ACK/NACK · 풀업 저항과 상승 시간 제약 (NXP UM10204)

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` I2C 주소 바이트 패킹과 UM10204 풀업 저항 검증기
- `ex2` I2C 온도 센서에서 음수 온도까지 읽기 (C)

**서술형**

- `d1` I2C 버스에서 외부 풀업 저항 $R_p$를 선정할 때 왜 하한($R_{p,min}$)과 상한($R_{p,max}$)이 동시에 존재하는지 전기적 원리로 설명하라.

**참고 자료**

- [NXP Semiconductors · UM10204 I2C-bus Specification and User Manual](https://www.nxp.com/docs/en/user-guide/UM10204.pdf) — I2C 프로토콜, 속도 모드, 7비트 주소와 풀업 저항 계산 공식 표준 문서 (영문)
- [Analog Devices · I2C Communication Protocol Primer](https://www.analog.com/en/resources/analog-dialogue/articles/i2c-communication-protocol-understanding-i2c-primer-pmbus-and-smbus.html) — I2C 오픈드레인 배선, START/STOP, ACK/NACK와 클록 스트레칭 해설 (영문)

## 보충 레슨

<a id="lesson-protocol-selection-checksum"></a>

### 4. 통신 버스 선정과 CRC 오류 검출

보충 · 25분 · [본문 원본](../../src/content/modules/serial-communication-buses/protocol-selection-checksum.ts) · [실습 원본](../../src/content/modules/serial-communication-buses/labs/protocol-selection-checksum.ts)

**학습 목표:** 요구 사항에 맞게 UART·SPI·I2C·CAN 버스를 선정하고, 단순 체크섬의 한계와 CRC-8 오류 검출 알고리즘을 구현한다.

**쓰이는 곳:** 하드웨어 설계 초기에 잘못된 버스를 고르거나 오류 검출을 빼면 배선 부족, 속도 미달, 현장 노이즈 오동작을 겪게 된다.

**본문 절:** 요구 사항에 따른 임베디드 버스 비교 · 단순 체크섬의 한계와 CRC(순환 중복 검사)

**구성:** 확인 문제 3 · 출력 예측 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` CRC-8 계산기와 프레임 무결성 검증
- `ex2` C로 CRC-8 계산과 프레임 검사 구현하기 (C)

**참고 자료**

- [Barr Group · CRC Implementation Code in C](https://barrgroup.com/embedded-systems/how-to/crc-calculation-c-code) — 임베디드 펌웨어용 비트 단위 및 조회표(LUT) CRC 계산 원리 (영문)

## 백지 복습

1. UART 8N1 프레임의 구성 비트 순서(유휴 상태 포함)를 쓰고, 115200 bps에서 초당 전송 가능한 최대 데이터 바이트 수를 계산하라.
2. UART 수신에서 송신측과 수신측 클록 오차 합이 대략 5%를 넘으면 왜 프레이밍 오류가 발생하는지 설명하라.
3. SPI에서 마스터가 슬레이브의 1바이트를 읽기만 할 때도 더미 바이트를 송신해야 하는 이유와, CPOL·CPHA의 의미를 쓰라.
4. I2C 센서의 7비트 주소가 0x48일 때 쓰기 주소 바이트와 읽기 주소 바이트를 16진수로 구하고, SDA·SCL에 외부 풀업 저항이 필요한 이유를 설명하라.
