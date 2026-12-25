<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# ES-5 멀티태스킹과 신뢰성: 상태 머신, RTOS와 저전력

[전체 목차](README.md) · 트랙 ES 임베디드 · [모듈 원본](../../src/content/modules/rtos-realtime-reliability/index.ts)

슈퍼루프와 비블로킹 상태 머신에서 RTOS 선점 스케줄링·동기화로 확장하고, 실시간성 분석·워치독·저전력·디버깅으로 신뢰성을 확보한다.

## 목표 문제

센서 수집(주기 10 ms), 모터 제어 연산(주기 20 ms), 통신 로깅(주기 100 ms)을 단일 MCU에서 동시에 수행한다. 로깅이 길어져도 제어 마감 시한을 지키고, 공유 버스 접근 시 우선순위 역전이나 무한 대기로 시스템이 멈추지 않도록 스케줄링·워치독·저전력 구조를 검증한다.

## 학습 목표

- 베어메탈 슈퍼루프와 비블로킹 유한 상태 머신(FSM)의 한계를 설명하고 RTOS 태스크의 4가지 상태 전이를 구분한다.
- 고정 우선순위 선점 스케줄링(RMS)의 CPU 이용률과 Liu-Layland 조건을 계산하고, 우선순위 역전과 뮤텍스 우선순위 상속을 진단한다.
- 워치독 타이머의 올바른 갱신 위치, SWD·HardFault 디버깅, 활성·슬립 듀티 사이클 기반 평균 전류·배터리 수명을 계산한다.
- 응답 시간 분석(RTA) 점화식과 EDF 스케줄링 조건을 적용해 경성 실시간 시스템의 마감 시한 충족 여부를 판별한다.

## 완료 점검

MMIO·SHT3x CRC-8·업스케일 EMA·RTA·워치독을 통합한 센서 노드 펌웨어 시뮬레이터를 구현하고 모든 자동 테스트를 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [슈퍼루프, 상태 머신과 RTOS 태스크](#lesson-superloop-fsm-rtos) | 핵심 | 35분 | — |
| 2 | [실시간 스케줄링, 동기화와 우선순위 역전](#lesson-realtime-scheduling-sync) | 핵심 | 25분 | — |
| 3 | [워치독, 저전력 모드와 펌웨어 신뢰성](#lesson-watchdog-power-reliability) | 핵심 | 35분 | — |
| 4 | [응답 시간 분석과 EDF 스케줄링](#lesson-response-time-analysis-edf) | 심화 | 25분 | — |

## 핵심 레슨

<a id="lesson-superloop-fsm-rtos"></a>

### 1. 슈퍼루프, 상태 머신과 RTOS 태스크

핵심 · 35분 · [본문 원본](../../src/content/modules/rtos-realtime-reliability/superloop-fsm-rtos.ts) · [실습 원본](../../src/content/modules/rtos-realtime-reliability/labs/superloop-fsm-rtos.ts)

**학습 목표:** 비블로킹 유한 상태 머신(FSM)의 동작을 추적하고, RTOS 태스크의 독립 스택·4가지 상태 전이와 주기 지연 함수의 차이를 구별한다.

**쓰이는 곳:** 센서·통신·제어 작업이 늘어나면 단일 while 루프만으로는 마감 시한을 지키기 어렵고, 상태 머신과 RTOS 구조가 필요해진다.

**본문 절:** 베어메탈 슈퍼루프와 비블로킹 상태 머신(FSM) · RTOS의 본질과 태스크 4가지 상태 · `vTaskDelay`와 `vTaskDelayUntil`의 차이

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 비블로킹 랩어라운드 안전 주기 실행기와 디바운스 FSM
- `ex2` switch 문으로 버튼 디바운스 상태 머신 만들기 (C)

**서술형**

- `d1` 베어메탈 슈퍼루프(FSM)와 RTOS를 비교할 때, 어떤 조건에서 슈퍼루프가 유리하고 어떤 조건에서 RTOS 도입이 유리한지 메모리·실시간 응답성·복잡도 관점에서 설명하라.

**참고 자료**

- [FreeRTOS · Official Documentation Index](https://www.freertos.org/Documentation/00-index) — 태스크 상태, vTaskDelayUntil, 컨텍스트 스위칭과 커널 구조 공식 안내 (영문)
- [Lee & Seshia · Introduction to Embedded Systems (State Machines & Concurrency)](https://ptolemy.berkeley.edu/books/leeseshia/) — 유한 상태 머신(FSM) 모델링과 임베디드 동시성 아키텍처 (영문)

<a id="lesson-realtime-scheduling-sync"></a>

### 2. 실시간 스케줄링, 동기화와 우선순위 역전

핵심 · 25분 · [본문 원본](../../src/content/modules/rtos-realtime-reliability/realtime-scheduling-sync.ts) · [실습 원본](../../src/content/modules/rtos-realtime-reliability/labs/realtime-scheduling-sync.ts)

**학습 목표:** 주기 태스크 집합의 CPU 이용률과 Liu-Layland RMS 조건을 계산하고, 우선순위 역전 원인과 뮤텍스 우선순위 상속을 진단한다.

**쓰이는 곳:** RTOS를 써도 우선순위 배정이나 공유 자원 잠금을 잘못 설계하면 고우선순위 제어 태스크가 마감 시한을 놓쳐 시스템이 실패한다.

**본문 절:** 주기 태스크 모델과 Rate Monotonic Scheduling(RMS) · 태스크 간 통신·동기화와 우선순위 역전

**구성:** 확인 문제 4 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` RMS CPU 이용률과 Liu-Layland 스케줄링 판정기

**브라우저 실험 · 우선순위 역전과 뮤텍스 우선순위 상속 타임라인**

1. 우선순위 상속 `끄기`, L 임계 구역 3 ms, M 실행 시간 4 ms, H 마감 시한 8 ms에서 우선순위 역전 지연(ms)과 H 완료 시각, 마감 시한 판정을 기록하십시오.
2. 다른 조건은 그대로 두고 우선순위 상속만 `켜기`로 바꾸십시오. M과 L의 실행 순서가 어떻게 바뀌고 H 완료 시각이 몇 ms 앞당겨지는지 비교하십시오.
3. 우선순위 상속을 켠 상태에서 M 실행 시간을 2 ms에서 6 ms로 늘려 보십시오. H의 완료 시각이 M의 길이에 영향을 받는지 확인하십시오.

**참고 자료**

- [FreeRTOS · Mutexes and Priority Inheritance](https://www.freertos.org/Documentation/02-Kernel/02-Kernel-features/02-Queues-mutexes-and-semaphores/04-Mutexes) — FreeRTOS 뮤텍스, 이진 세마포어와의 차이, 우선순위 상속 동작 문서 (영문)
- [Lee & Seshia · Introduction to Embedded Systems (Ch. 12 Multitasking)](https://ptolemy.berkeley.edu/books/leeseshia/) — RMS, Liu-Layland 경계, 우선순위 역전과 Mars Pathfinder 사례 분석 (영문)

<a id="lesson-watchdog-power-reliability"></a>

### 3. 워치독, 저전력 모드와 펌웨어 신뢰성

핵심 · 35분 · [본문 원본](../../src/content/modules/rtos-realtime-reliability/watchdog-power-reliability.ts) · [실습 원본](../../src/content/modules/rtos-realtime-reliability/labs/watchdog-power-reliability.ts)

**학습 목표:** 워치독 타이머의 올바른 갱신 위치를 판별하고, 듀티 사이클 기반 평균 소비 전류와 배터리 수명을 계산한다.

**쓰이는 곳:** 현장에 설치된 임베디드 장치는 사람이 재부팅 버튼을 누를 수 없으므로 스스로 오류에서 복구하고 배터리로 수개월 이상 버텨야 한다.

**본문 절:** 워치독 타이머(WDT)로 시스템 멈춤 자동 복구하기 · 저전력 모드와 배터리 수명 계산 · 정적 메모리 할당과 브라운아웃 리셋(BOR) · 펌웨어 디버깅 기초: SWD/JTAG, 로직 애널라이저, HardFault

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 워치독 체크인 감시와 슬립 배터리 수명 계산
- `ex2` 모든 태스크가 정상 실행될 때만 워치독 갱신하기 (C)

**서술형**

- `d1` 주기 10 ms 타이머 ISR 안에서 워치독을 갱신하는 펌웨어가 현장에서 통신 데드락에 빠졌을 때 왜 자동 복구되지 않는지 설명하고, 이를 개선하는 감시 구조를 제안하라.

**참고 자료**

- [Barr Group · Introduction to Watchdog Timers](https://barrgroup.com/embedded-systems/how-to/advanced-watchdog-timer-tips) — 멀티태스킹 환경에서의 워치독 체크인 패턴과 잘못된 ISR 갱신 반례 (영문)
- [Arm Developer · Cortex-M Power Management (WFI / Sleep Modes)](https://developer.arm.com/documentation/dui0552/latest/the-cortex-m3-processor/power-management) — WFI·WFE 명령어와 Sleep/DeepSleep 저전력 진입 규약 (영문)

## 심화 레슨

<a id="lesson-response-time-analysis-edf"></a>

### 4. 응답 시간 분석과 EDF 스케줄링

심화 · 25분 · [본문 원본](../../src/content/modules/rtos-realtime-reliability/response-time-analysis-edf.ts) · [실습 원본](../../src/content/modules/rtos-realtime-reliability/labs/response-time-analysis-edf.ts)

**학습 목표:** 블로킹 시간을 포함한 응답 시간 분석(RTA) 점화식을 직접 반복 계산해 마감 시한 충족 여부를 판별하고, RMS와 EDF의 과부하 특성을 대조한다.

**쓰이는 곳:** Liu-Layland 상한(약 69.3%)을 넘기는 고이용률 시스템에서도 정확한 최악 응답 시간을 증명해야 하드웨어 원가와 실시간 안전성을 함께 확보할 수 있다.

**본문 절:** Liu-Layland 상한의 한계와 정확한 응답 시간 분석(RTA) · 작은 숫자로 RTA 반복 계산 따라가기 · 동적 우선순위 EDF와 과부하 시 거동

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 1

**실습**

- `ex1` 블로킹 시간을 포함한 응답 시간 분석(RTA)과 EDF 비교

**서술형**

- `d1` 고정 우선순위 시스템에서 $\tau_1(T=6, C=2, D=6, B=0)$과 $\tau_2(T=10, C=4, D=10, B=1)$이 주어졌을 때, $\tau_2$의 응답 시간 분석(RTA) 반복 단계를 모두 쓰고 마감 시한 충족 여부를 판정하라.

**참고 자료**

- [Lee & Seshia · Introduction to Embedded Systems (Ch. 12 Real-Time Scheduling)](https://ptolemy.berkeley.edu/books/leeseshia/) — RMS, EDF, 응답 시간 분석(RTA)과 우선순위 상속·상한 프로토콜 유도 (영문)

## 백지 복습

1. RTOS를 도입하는 핵심 목적이 평균 처리량 향상이 아니라 결정적 실시간 응답인 이유를 설명하고, 태스크의 4가지 상태를 쓰라.
2. FreeRTOS에서 고정 주기로 센서 샘플링을 수행할 때 vTaskDelay 대신 vTaskDelayUntil을 써야 하는 이유를 설명하라.
3. 낮은(L)·중간(M)·높은(H) 우선순위 태스크 세 개로 우선순위 역전이 발생하는 순서를 쓰고, 뮤텍스의 우선순위 상속이 이를 어떻게 줄이는지 설명하라.
4. 워치독 타이머(WDT)를 주기적인 하드웨어 타이머 ISR 안에서 무조건 갱신하면 왜 복구 기능이 무력화되는지 쓰라.
5. 활성 전류 20 mA(1% 시간), 슬립 전류 0.02 mA(99% 시간)로 동작하는 장치의 평균 전류를 구하고, 1000 mAh 배터리 예상 수명을 계산하라.

## 과제: 임베디드 센서 노드 펌웨어 시뮬레이터

저장 키 `embedded-sensor-rtos` · 자기 점검 · [과제 원본](../../src/content/modules/rtos-realtime-reliability/assignment.ts)

임베디드 시스템의 네 영역(MMIO 비트·W1C 레지스터, SHT3x CRC-8 센서 프레임 검증 및 업스케일 정수 EMA 필터, 고정 우선순위 RTA 마감 시한 분석, 워치독 체크인 정책)을 하나의 파이썬 펌웨어 시뮬레이터로 통합 구현하고 스스로 점검합니다.

**핵심** 단계 세 개(MMIO/W1C 레지스터 제어, 센서 CRC-8·정수 EMA 처리, RTA 스케줄링·워치독 판정)를 먼저 완료하고, **보충** 단계에서 시스템 신뢰성 검토 문서를 작성합니다.

### 요구사항

- `apply_reg_ops`가 일반 비트 필드 교체와 W1C 보류 플래그 해제를 정확히 처리한다.
- `crc8_sht3x`와 `process_sensor_frames`가 SHT3x 규격(다항식 `0x31`, 초기값 `0xFF`)으로 손상 프레임을 걸러 내고 정상 샘플에만 업스케일 정수 EMA를 적용한다.
- `check_rta_schedulability`가 블록 시간 $B_i$를 포함한 고정점 응답 시간을 계산할 때 마감 시한 초과($R > D$)를 수렴보다 먼저 판정한다.
- 실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| MMIO 비트 필드 설정과 W1C 인터럽트 해제 | 핵심 | 코드 `mmio-code` |
| SHT3x CRC-8 프레임 검증과 정수 EMA 필터 | 핵심 | 코드 `sensor-code` |
| RTA 응답 시간 검증과 워치독 체크인 정책 | 핵심 | 코드 `rta-code` |
| 시스템 신뢰성·디버깅 설계 검토 | 보충 | 답안 `safety-answer`(최소 180자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| MMIO·W1C 레지스터 제어 | 비트 필드 교체와 W1C 단일 비트 해제를 정확히 구현한다. |
| SHT3x CRC-8과 업스케일 EMA | CRC-8(`0x31`, `0xFF`)으로 손상 프레임을 폐기하고 데드존 없는 업스케일 EMA를 적용한다. |
| RTA 마감 판정과 워치독 정책 | $B_i$ 포함 RTA에서 `nxt > d` 선검사로 경계 버그 없이 판정하고 워치독 마스크를 확인한다. |
| 신뢰성·디버깅 검토 | CRC 방어, 워치독 감시 구조, HardFault(`CFSR`/`PC`) 추적 절차를 구체적으로 정리한다. |

### 자동 테스트

- `mmio`: MMIO 비트 필드 교체 및 W1C 해제 검증
- `sensor`: SHT3x CRC-8 테스트 벡터(0xBEEF -> 0x92) 및 EMA 필터링
- `rta`: RTA 초기 마감 초과 경계 사례 및 워치독 마스크 판정

### 선택 심화 문제

- `ch1` 배터리 수명과 활성 듀티 사이클 역산
