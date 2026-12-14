<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# ES-1 임베디드 입문: 디지털 신호와 LED·버튼

[전체 목차](README.md) · 트랙 ES 임베디드 · [모듈 원본](../../src/content/modules/embedded-foundations/index.ts)

임베디드 시스템의 입력·처리·출력 구조에서 출발해 전압이 0과 1이 되는 원리, 2진수·16진수 읽기, 그리고 LED와 버튼(GPIO) 회로를 익힌다.

## 목표 문제

전기밥솥이나 스마트 선풍기 같은 기기 안에서 버튼 입력을 읽고 LED를 켜는 가장 단순한 회로를 처음부터 설계한다. 전자회로와 2진수를 처음 접하는 상태에서 출발해 $0\,\mathrm{V}$와 $3.3\,\mathrm{V}$가 어떻게 0과 1, 16진수, 그리고 안전한 LED·버튼 회로로 이어지는지 확인한다.

## 학습 목표

- 임베디드 기기의 입력(센서)·처리(MCU)·출력(구동기) 3단계 흐름과 전원·접지·클록·펌웨어의 역할을 설명한다.
- 핀 전압(0 V·3.3 V)과 논리 0·1의 대응을 이해하고 8비트 2진수를 10진수와 16진수(0x)로 서로 변환한다.
- LED 직렬 저항 계산, 풀업 입력(Active-Low), Push-Pull과 Open-Drain 출력, 스위치 디바운싱을 적용한다.

## 완료 점검

임베디드 제어 루프 3단계를 설명하고, 8비트 2진수를 16진수로 변환하며, LED 직렬 저항과 풀업 버튼의 논리 상태를 계산한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [임베디드 시스템 첫걸음: 센서·두뇌·구동기](#lesson-embedded-intro-first-steps) | 핵심 | 20분 | — |
| 2 | [전압에서 0과 1까지: 이진수·16진수 기초](#lesson-digital-voltage-binary-basics) | 핵심 | 25분 | — |
| 3 | [GPIO 입출력: LED 켜기와 버튼 읽기](#lesson-gpio-electrical-io) | 핵심 | 25분 | — |

## 핵심 레슨

<a id="lesson-embedded-intro-first-steps"></a>

### 1. 임베디드 시스템 첫걸음: 센서·두뇌·구동기

핵심 · 20분 · [본문 원본](../../src/content/modules/embedded-foundations/embedded-intro-first-steps.ts) · [실습 원본](../../src/content/modules/embedded-foundations/labs/embedded-intro-first-steps.ts)

**학습 목표:** 임베디드 시스템의 3단계 제어 흐름(입력·처리·출력)을 설명하고, MCU·펌웨어·전원·클록의 역할을 구분한다.

**쓰이는 곳:** 하드웨어 레지스터나 통신 버스를 배우기 전에, 임베디드 기기가 어떤 부품으로 이루어져 어떻게 반복 동작하는지 큰 그림을 먼저 잡아야 한다.

**본문 절:** 일상 속 임베디드 시스템 · 처음 만나는 임베디드 핵심 용어 5가지 · 작은 제어 루프로 동작 확인하기

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 스마트 선풍기 제어 판단과 클록 주기 계산

**참고 자료**

- [Lee & Seshia · Introduction to Embedded Systems (Ch. 1)](https://ptolemy.berkeley.edu/books/leeseshia/) — 임베디드 시스템의 정의와 센서·처리기·구동기 제어 루프 개요 (영문)

<a id="lesson-digital-voltage-binary-basics"></a>

### 2. 전압에서 0과 1까지: 이진수·16진수 기초

핵심 · 25분 · [본문 원본](../../src/content/modules/embedded-foundations/digital-voltage-binary-basics.ts) · [실습 원본](../../src/content/modules/embedded-foundations/labs/digital-voltage-binary-basics.ts)

**학습 목표:** 핀 전압(0 V·3.3 V)이 논리 0과 1로 대응되는 원리를 이해하고, 8비트 2진수를 10진수와 16진수(0x)로 서로 변환한다.

**쓰이는 곳:** 임베디드 칩 데이터시트와 펌웨어 코드는 핀 상태, 메모리 주소, 레지스터 설정값을 모두 2진수와 16진수로 표기한다.

**본문 절:** 왜 컴퓨터와 MCU는 0과 1만 쓰는가 · 8비트(1바이트)의 자리값과 2진수 읽기 · 4비트씩 묶어 짧게 쓰는 16진수 (`0x`) · 파이썬으로 10진수·2진수·16진수 확인하기

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 8개 LED 패턴을 바이트 정수와 16진수로 변환하기

**브라우저 실험 · 8개 LED 스위치로 보는 전압 · 2진수 · 16진수 변환**

1. 프리셋 `0x00 (모두 끔)`을 선택한 뒤 `b3`과 `b0` 카드만 클릭해 3.3 V(1)로 켜십시오. 10진수와 16진수 값을 기록하십시오.
2. 이어서 `b7` 카드도 클릭해 켜십시오. 상위 4비트(`b7..b4`)와 16진수 앞자리가 어떻게 바뀌는지 확인하십시오.
3. 프리셋 `0xA5 (165)`를 불러온 뒤 켜진 LED 위치의 자리값(128, 32, 4, 1)을 더해 165와 일치하는지 검산하십시오.

**참고 자료**

- [UT Austin EE 319K · Numbers, Binary and Hexadecimal](https://users.ece.utexas.edu/~valvano/) — 임베디드 입문자를 위한 이진수·16진수·바이트 표현 기초 (영문)

<a id="lesson-gpio-electrical-io"></a>

### 3. GPIO 입출력: LED 켜기와 버튼 읽기

핵심 · 25분 · [본문 원본](../../src/content/modules/embedded-foundations/gpio-electrical-io.ts) · [실습 원본](../../src/content/modules/embedded-foundations/labs/gpio-electrical-io.ts)

**학습 목표:** GPIO 핀의 입력(풀업·Active-Low)과 출력(Push-Pull·Open-Drain) 회로를 구별하고, LED 전류 제한 저항 계산과 스위치 디바운싱을 구현한다.

**쓰이는 곳:** MCU에서 가장 먼저 다루는 장치가 LED와 버튼이며, 저항과 입출력 회로가 맞지 않으면 코드가 정확해도 오동작하거나 부품이 손상된다.

**본문 절:** GPIO 핀과 LED 전류 제한 저항 · 버튼 입력의 플로팅 문제와 풀업(Active-Low) 회로 · Push-Pull 출력과 Open-Drain 출력 · 스위치 바운싱과 디바운싱

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` LED 저항 계산과 Active-Low 스위치 디바운서

**참고 자료**

- [Jack Ganssle · A Guide to Debouncing](https://www.ganssle.com/debouncing.htm) — 실제 스위치 바운싱 오실로스코프 측정 데이터와 하드웨어·소프트웨어 디바운싱 기법 (영문)
- [UT Austin EE 319K · Jonathan Valvano Embedded Systems](https://users.ece.utexas.edu/~valvano/) — MCU GPIO 포트 회로, 스위치와 LED 인터페이싱 기초 (영문)

## 백지 복습

1. 임베디드 시스템의 3단계 기본 동작 흐름(입력·처리·출력)을 일상 기기 한 가지 예와 함께 쓰라.
2. 2진수 0b0010_1101을 10진수와 16진수로 각각 바꾸는 과정을 4비트 묶음 규칙과 함께 설명하라.
3. 3.3 V 핀에 적색 LED(순방향 전압 2.0 V)를 10 mA로 켤 때 직렬 저항이 필요한 이유와 저항값을 계산하라.
4. 입력 핀이 플로팅 상태일 때 생기는 문제와, 내부 풀업 저항을 켰을 때 스위치 열림·눌림의 논리 값을 쓰라.
