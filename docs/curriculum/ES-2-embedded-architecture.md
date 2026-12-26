<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# ES-2 MCU 내부 구조, 비트·임베디드 C와 MMIO

[전체 목차](README.md) · 트랙 ES 임베디드 · [모듈 원본](../../src/content/modules/embedded-architecture/index.ts)

이진수·GPIO 기초 위에서 고정 폭 정수·비트 마스크, MCU 메모리 맵·부팅, C 언어 기초와 포인터·구조체, volatile과 MMIO 레지스터 제어를 익힌다.

## 목표 문제

전원이 켜진 직후 수십 KB의 SRAM만 가진 소형 MCU가 Flash에 저장된 펌웨어를 실행해 SRAM 변수를 초기화하고, C 포인터와 구조체 매크로·비트 마스크로 특정 LED 핀 하나만 안전하게 제어하는 원리를 확인한다.

## 학습 목표

- 2진·16진 변환, 고정 폭 정수, 2의 보수, 비트 마스크 연산과 엔디언 변환을 적용한다.
- MCU 메모리 맵에서 Flash·SRAM·MMIO 영역과 링커 섹션(.text·.rodata·.data·.bss)의 부팅 배치를 구분한다.
- C 프로그램을 컴파일해 실행하고, 자료형·함수·배열로 짧은 함수를 작성한다.
- 임베디드 C의 주소(&)·포인터(*)·구조체(->)와 MMIO 매크로, W1C 레지스터 쓰기 규칙을 해석한다.
- MMIO 레지스터 접근에서 volatile 키워드가 막는 최적화와 막지 못하는 Read-Modify-Write 동시성 문제를 판별한다.

## 완료 점검

구조체 포인터와 비트 마스크로 32비트 MMIO 레지스터의 특정 필드만 안전하게 바꾸고, Flash·SRAM 섹션 배치와 volatile·W1C·BSRR 규칙을 설명한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [고정 폭 정수, 비트 마스크와 바이트 순서](#lesson-binary-fixed-width-bits) | 핵심 | 30분 | — |
| 2 | [MCU 메모리 구조(Flash·SRAM)와 부팅 원리](#lesson-embedded-systems-mcu) | 핵심 | 25분 | — |
| 3 | [C 언어 첫걸음: 컴파일, 자료형과 배열](#lesson-c-language-basics) | 핵심 | 55분 | — |
| 4 | [임베디드 C 기초: 포인터, 구조체와 레지스터 매크로](#lesson-embedded-c-pointers-structs) | 핵심 | 40분 | — |
| 5 | [하드웨어 레지스터(MMIO)와 volatile](#lesson-mmio-registers-volatile) | 핵심 | 30분 | — |
| 6 | [고정소수점 연산과 FPU 없는 계산](#lesson-fixed-point-arithmetic) | 보충 | 25분 | — |

## 핵심 레슨

<a id="lesson-binary-fixed-width-bits"></a>

### 1. 고정 폭 정수, 비트 마스크와 바이트 순서

핵심 · 30분 · [본문 원본](../../src/content/modules/embedded-architecture/binary-fixed-width-bits.ts) · [실습 원본](../../src/content/modules/embedded-architecture/labs/binary-fixed-width-bits.ts)

**학습 목표:** 고정 폭 정수 표현과 2의 보수 범위를 계산하고, 비트 마스크 연산과 엔디언 변환으로 레지스터와 센서 바이트를 다룬다.

**쓰이는 곳:** 앞 모듈에서 다룬 8개의 LED 핀 중 원하는 한 핀만 켜고 나머지 핀을 유지하거나, 센서에서 온 두 바이트를 정수로 합치려면 고정 폭 정수와 비트 연산이 필수다.

**본문 절:** 2진수·16진수 복습과 비트 연산 진리표 · 왜 `int` 대신 고정 폭 정수를 쓰는가 · 레지스터를 제어하는 4가지 비트 연산 패턴 · 엔디언과 멀티바이트 센서 데이터 복원

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 2 · 코드 셀 1

**실습**

- `ex0` 준비: 단일 비트 설정과 해제
- `ex1` 비트 필드 갱신과 16비트 센서 값 복원

**참고 자료**

- [Barr Group · Embedded C Coding Standard](https://barrgroup.com/embedded-c-coding-standard) — 고정 폭 정수(<stdint.h>)와 안전한 비트 연산 작성 규칙 (영문)

<a id="lesson-embedded-systems-mcu"></a>

### 2. MCU 메모리 구조(Flash·SRAM)와 부팅 원리

핵심 · 25분 · [본문 원본](../../src/content/modules/embedded-architecture/embedded-systems-mcu.ts) · [실습 원본](../../src/content/modules/embedded-architecture/labs/embedded-systems-mcu.ts)

**학습 목표:** MCU의 Flash·SRAM·MMIO 주소 공간과 컴파일·링커 섹션 배치를 구분하고, 전원 인가 후 main() 진입까지의 부팅 절차를 설명한다.

**쓰이는 곳:** 펌웨어의 변수 크기, 상수 배열 위치, 스택 한도와 주변장치 제어 주소는 모두 MCU 메모리 구조와 부팅 절차에서 결정된다.

**본문 절:** MCU 내부의 두 메모리(Flash·SRAM)와 실시간 제약 · MCU와 MPU의 차이 · 메모리 주소와 32비트 주소 공간(4 GiB) · 컴파일러·링커와 링커 섹션 배치 · 작은 SRAM에서 메모리 예산 계산하기

**구성:** 확인 문제 4 · 서술형 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` MCU Flash·SRAM 메모리 예산 계산기

**서술형**

- `d1` `.data` 섹션이 Flash와 SRAM을 모두 차지하는 이유와, `.bss` 섹션이 Flash 용량을 쓰지 않는 이유를 부팅 절차와 연결해 설명하라.

**참고 자료**

- [Lee & Seshia · Introduction to Embedded Systems (2nd ed.)](https://ptolemy.berkeley.edu/books/leeseshia/) — 임베디드·사이버물리 시스템의 정의, 실시간성과 플랫폼 구조 개론 (영문)
- [Arm Developer · ARMv7-M Architecture Reference Manual](https://developer.arm.com/documentation/ddi0403/latest/) — Cortex-M 시스템 주소 공간(Flash, SRAM, Peripheral, SCS) 공식 규격 (영문)

<a id="lesson-c-language-basics"></a>

### 3. C 언어 첫걸음: 컴파일, 자료형과 배열

핵심 · 55분 · [본문 원본](../../src/content/modules/embedded-architecture/c-language-basics.ts) · [실습 원본](../../src/content/modules/embedded-architecture/labs/c-language-basics.ts)

**학습 목표:** C 프로그램을 컴파일해 실행하고, 변수·조건문·반복문·배열을 사용하는 짧은 함수를 작성하며, 컴파일 오류의 줄 번호를 보고 잘못된 코드를 고친다.

**쓰이는 곳:** MCU가 센서 값을 읽고 LED를 켜게 하는 프로그램은 대부분 C 언어로 작성한다. C의 기본 문법을 배우면 다음 레슨부터 나오는 C 코드를 읽을 수 있고, 코드를 직접 고쳐 실행하면서 결과를 확인할 수 있다.

**본문 절:** C 프로그램은 먼저 컴파일한다 · 변수는 자료형과 함께 선언한다 · 함수는 값의 복사본을 전달받는다 · 조건문과 반복문 · 배열의 길이는 따로 전달한다 · 컴파일 오류 읽기

**구성:** 확인 문제 4 · 출력 예측 2 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 센서 값 배열에서 최댓값과 평균 구하기 (C)
- `ex2` 바이트를 16진수 문자열로 바꾸기 (C)

**서술형**

- `d1` 어떤 함수가 배열과 원소의 개수 `count`를 전달받아 인덱스 0부터 `count - 1`까지의 원소를 읽거나 바꾼다. 원소가 8개인 배열을 전달하면서 실수로 `count`에 9를 전달했다. 실제 MCU에서 어떤 일이 생길 수 있는지, 오류 메시지가 나오지 않는 이유는 무엇인지 설명하라.

**참고 자료**

- [Beej's Guide to C Programming](https://beej.us/guide/bgc/) — 다른 프로그래밍 언어를 배운 사람을 위한 무료 C 교재 (영문)
- [cppreference · C language](https://en.cppreference.com/w/c/language) — C 문법과 자료형의 정확한 정의를 찾는 참고서 (영문)

<a id="lesson-embedded-c-pointers-structs"></a>

### 4. 임베디드 C 기초: 포인터, 구조체와 레지스터 매크로

핵심 · 40분 · [본문 원본](../../src/content/modules/embedded-architecture/embedded-c-pointers-structs.ts) · [실습 원본](../../src/content/modules/embedded-architecture/labs/embedded-c-pointers-structs.ts)

**학습 목표:** C의 고정 폭 타입, 주소·포인터 연산자(&, *), 구조체 오프셋(->)과 MMIO 캐스팅 매크로를 한 토큰씩 해석하고 W1C 레지스터 쓰기 규칙을 구분한다.

**쓰이는 곳:** 파이썬만 다뤄 본 학습자가 임베디드 펌웨어 코드를 처음 열면 포인터 캐스팅과 화살표 연산자(->)가 가장 큰 장벽이 된다. 이 문법을 먼저 해체해 두면 이후 MMIO·GPIO·인터럽트·RTOS 코드를 막힘없이 읽을 수 있다.

**본문 절:** 파이썬에서 임베디드 C로 넘어갈 때 달라지는 세 가지 · 주소(`&`)와 포인터(`*`)를 바이트 표로 이해하기 · 펌웨어 핵심 구문 한 토큰씩 해체하기 · 구조체(`struct`)와 화살표 연산자(`->`) · 읽기-수정-쓰기(`|=`) vs 쓰기-1-해제(W1C) 미리보기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 4 · 코드 셀 3

**실습**

- `ex3` 포인터를 전달받아 호출한 쪽의 변수를 바꾸는 함수 (C)
- `ex4` 구조체 포인터로 외부 인터럽트 레지스터 설정하기 (C)
- `ex1` 구조체 레지스터 오프셋과 리틀 엔디언 포인터 접근 (선택)
- `ex2` 일반 제어 레지스터 RMW와 W1C(Write-1-to-Clear) 플래그 해제 비교 (선택)

**서술형**

- `d1` C 코드 `GPIOA->ODR |= (1U << 5);`가 메모리 주소 수준에서 수행하는 동작을 `GPIOA` 기준 주소·멤버 오프셋·비트 마스크 관점에서 설명하고, 왜 W1C 레지스터에는 `|=` 대신 `=`를 써야 하는지 쓰라.

**참고 자료**

- [Arm Developer · CMSIS-Core Peripheral Access](https://arm-software.github.io/CMSIS_6/latest/Core/group__peripheral__gr.html) — 구조체 포인터(GPIOA->ODR) 기반 주변장치 레지스터 매핑 표준 규약 (영문)
- [cppreference · C Pointer & Structure Member Access](https://en.cppreference.com/w/c/language/operator_member_access) — C 역참조(*), 주소(&), 구조체 포인터(->) 연산자 명세 (영문)

<a id="lesson-mmio-registers-volatile"></a>

### 5. 하드웨어 레지스터(MMIO)와 volatile

핵심 · 30분 · [본문 원본](../../src/content/modules/embedded-architecture/mmio-registers-volatile.ts) · [실습 원본](../../src/content/modules/embedded-architecture/labs/mmio-registers-volatile.ts)

**학습 목표:** MMIO 레지스터에 접근할 때 volatile이 컴파일러 최적화를 제어하는 원리를 설명하고, Read-Modify-Write 경쟁 상태를 진단한다.

**쓰이는 곳:** 펌웨어에서 LED를 켜거나 센서 상태를 읽는 일은 모두 특정 주소의 하드웨어 레지스터를 읽고 쓰는 연산으로 이루어진다.

**본문 절:** 하드웨어를 주소로 다루는 MMIO · `volatile`이 막는 컴파일러 최적화 · Read-Modify-Write(RMW) 경쟁 상태와 BSRR

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` GPIO 드라이버: 핀의 모드 설정, 출력, 입력 (C)

**브라우저 실험 · 8비트 MMIO 레지스터 비트 마스크 조작**

1. 초기 레지스터 값을 `0x25`(`0b00100101`)로 두고 연산을 `SET (|=)`, 대상 비트를 `bit 3`으로 맞추십시오. 결과 16진수와 바뀐 비트를 기록하십시오.
2. 같은 초기값 `0x25`에서 연산을 `CLEAR (&= ~)`, 대상 비트를 `bit 2`로 바꾸십시오. 나머지 비트가 유지되는지 확인하십시오.
3. 초기값을 `0xA0`으로 바꾸고 `TOGGLE (^=)`로 `bit 5`와 `bit 0`을 각각 선택해 반전 결과를 예상값과 비교하십시오.

**서술형**

- `d1` MMIO 레지스터 제어에서 `volatile`이 필요한 이유와, 그럼에도 불구하고 `ODR |= mask` 형태의 코드에 별도의 동시성 보호(BSRR 또는 임계 구역)가 필요한 이유를 구분해 설명하라.

**참고 자료**

- [Barr Group · How to Use C's volatile Keyword](https://barrgroup.com/embedded-systems/how-to/c-volatile-keyword) — MMIO 레지스터, ISR 공유 변수와 volatile 한정자의 정확한 의미 (영문)
- [Arm Developer · ARMv7-M Architecture Reference Manual](https://developer.arm.com/documentation/ddi0403/latest/) — Device 메모리 속성과 주변장치 레지스터 접근 순서 규칙 (영문)

## 보충 레슨

<a id="lesson-fixed-point-arithmetic"></a>

### 6. 고정소수점 연산과 FPU 없는 계산

보충 · 25분 · [본문 원본](../../src/content/modules/embedded-architecture/fixed-point-arithmetic.ts) · [실습 원본](../../src/content/modules/embedded-architecture/labs/fixed-point-arithmetic.ts)

**학습 목표:** Q 형식 고정소수점 수의 해상도와 범위를 계산하고, 정수 연산과 비트 시프트만으로 덧셈·곱셈·포화 연산을 구현한다.

**쓰이는 곳:** 부동소수점 장치(FPU)가 없는 저전력 MCU에서 float 대신 고정소수점을 쓰면 제어 루프 실행 시간과 코드 크기를 크게 줄일 수 있다.

**본문 절:** FPU가 없는 MCU에서 실수 계산의 비용 · $Q_{m.n}$ 형식의 정의 · 고정소수점 곱셈과 중간 폭 확장

**구성:** 확인 문제 3 · 출력 예측 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` Q8.8 고정소수점 변환·곱셈·포화 연산
- `ex2` C로 Q8.8 덧셈·곱셈과 비례 제어기 만들기 (C)

**참고 자료**

- [Arm Developer · CMSIS-DSP Fixed-Point Documentation](https://arm-software.github.io/CMSIS-DSP/latest/) — Cortex-M에서 Q7·Q15·Q31 고정소수점 연산과 포화 처리 규약 (영문)

## 백지 복습

1. 부호 없는 8비트 레지스터 0x25의 3번 비트를 1로 설정하고 0번 비트를 0으로 해제하는 비트 식과 결과를 16진수로 계산하라.
2. 전원이 켜졌을 때 링커 섹션 `.text`, `.rodata`, `.data`, `.bss`가 Flash와 SRAM에 각각 어떻게 배치되고 초기화되는지 설명하라.
3. 매크로 `(*(volatile uint32_t *)0x40020014U)`의 각 토큰과 `GPIOA->ODR`의 오프셋 계산 원리를 설명하라.
4. MMIO 레지스터 포인터에 `volatile`을 생략했을 때 생기는 문제와, `volatile`이 RMW 원자성을 보장하지 못하는 이유를 쓰라.
