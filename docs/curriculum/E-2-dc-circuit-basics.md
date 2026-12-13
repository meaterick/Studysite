<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# E-2 전류·저항·직류 회로

[전체 목차](README.md) · 트랙 E 전자기학 · [모듈 원본](../../src/content/modules/dc-circuit-basics/index.ts)

전자의 표류와 산란, 옴의 법칙과 전력 정격, KVL·KCL과 전압 분배기, RC 충·방전과 저역통과 필터를 다룬다.

## 목표 문제

전압이 같은 전원에 저항을 하나씩 연결하고 전류와 소비 전력(과열 여부)을 계산한다. 이어서 저항 두 개의 직렬·병렬 회로에서 키르히호프 법칙(KVL·KCL)으로 전압 분배기와 LED 보호 저항을 설계하고, 저항과 축전기가 결합된 RC 회로의 시정수와 저역통과 필터 차단 주파수까지 확인한다.

## 학습 목표

- 전압, 전류, 저항의 단위와 표류 속도·전기장 전파 속도의 차이를 구별하고 비저항과 산란으로 저항을 설명한다.
- 옴의 법칙과 전력 식($P = VI = I^2R = V^2/R$)으로 전류·발열량·저항 정격 안전을 판단한다.
- KVL·KCL로 직렬·병렬 등가 저항과 전압 분배기를 계산하고 RC 시정수·저역통과 필터를 해석한다.

## 완료 점검

LED 보호 저항과 정격 전력, 부하가 연결된 전압 분배기, RC 저역통과 필터 계산기를 구현하고 모든 검증을 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [전류와 전자의 이동](#lesson-electric-current) | 핵심 | 15분 | — |
| 2 | [저항은 왜 생기는가](#lesson-electrical-resistance) | 핵심 | 15분 | — |
| 3 | [옴의 법칙과 전력](#lesson-ohms-law) | 핵심 | 25분 | — |
| 4 | [직렬과 병렬 회로](#lesson-dc-circuits) | 핵심 | 30분 | — |
| 5 | [RC 회로와 축전기 충전](#lesson-rc-charging) | 보충 | 25분 | — |

## 핵심 레슨

<a id="lesson-electric-current"></a>

### 1. 전류와 전자의 이동

핵심 · 15분 · [본문 원본](../../src/content/modules/dc-circuit-basics/electric-current.ts)

**학습 목표:** 전하량과 시간으로 전류를 계산하고, 관습적 전류 방향·전자의 표류 속도·전기장 전파 속도를 구별한다.

**쓰이는 곳:** 회로의 전류를 알면 각 부품이 1초에 감당해야 하는 전하량과 도선의 발열 한계를 판단할 수 있다.

**본문 절:** 전류는 단위 시간당 지나가는 전하량이다 · 닫힌 회로와 전류·전자의 방향 · 표류 속도와 전기장 전파 속도

**구성:** 확인 문제 5 · 출력 예측 1 · 코드 셀 1

**참고 자료**

- [OpenStax · Electrical Current & Model of Conduction (9.1~9.2)](https://openstax.org/books/university-physics-volume-2/pages/9-2-model-of-conduction-in-metals) — 전류 정의, 관습적 전류, 전자 표류 속도 계산 (영문)

<a id="lesson-electrical-resistance"></a>

### 2. 저항은 왜 생기는가

핵심 · 15분 · [본문 원본](../../src/content/modules/dc-circuit-basics/electrical-resistance.ts)

**학습 목표:** 금속의 저항을 전자의 산란과 비저항으로 설명하고, 재료·길이·단면적이 도선 저항에 미치는 영향을 계산한다.

**쓰이는 곳:** 도선의 재료와 굵기는 전력 손실, 전압 강하, 발열량을 결정한다. 전자 회로에서 의도적으로 전류를 제한할 때도 저항 부품을 쓴다.

**본문 절:** 금속 안에서의 전자 산란 · 저항과 비저항 $R = \rho \frac{L}{A}$ · 전하 보존과 열에너지 전환

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 코드 셀 1

**서술형**

- `d1` 전기장이 걸린 금속 도선에서 저항이 나타나는 원인을 전자의 표류와 산란을 써서 설명하라.

**참고 자료**

- [OpenStax · Resistivity and Resistance (9.3)](https://openstax.org/books/university-physics-volume-2/pages/9-3-resistivity-and-resistance) — 비저항 표, 온도 의존성, $R = \rho L/A$ (영문)

<a id="lesson-ohms-law"></a>

### 3. 옴의 법칙과 전력

핵심 · 25분 · [본문 원본](../../src/content/modules/dc-circuit-basics/ohms-law.ts) · [실습 원본](../../src/content/modules/dc-circuit-basics/labs/ohms-law.ts)

**학습 목표:** 옴의 법칙으로 전압·전류·저항을 계산하고, 소비 전력과 에너지·저항 정격 전력·단락 위험을 판단한다.

**쓰이는 곳:** 전압과 저항만으로 회로의 전류와 발열량(와트)을 미리 계산해야 부품이 타거나 배선이 과열되는 사고를 막을 수 있다.

**본문 절:** 옴의 법칙: $V = IR$ · 소비 전력, 에너지와 저항 정격

**구성:** 확인 문제 5 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 저항 전류·소비 전력과 정격 안전 판정

**브라우저 실험 · 전압·저항 변화에 따른 전류와 소비 전력(과열 경고)**

1. 저항을 $12\,\Omega$에 두고 전압을 $6\,\mathrm{V}$에서 $12\,\mathrm{V}$로 올려 보십시오. 전류는 몇 배가 되고, 소비 전력 $P = V \cdot I$는 몇 배가 되는지 비교하십시오.
2. 전압을 $3\,\mathrm{V}$로 낮추고 저항을 $48\,\Omega$으로 올렸을 때 $0.25\,\mathrm{W}$ 정격 경고 배지가 어떻게 바뀌는지 확인하십시오.

**참고 자료**

- [OpenStax · Ohm's Law & Electrical Power (9.4~9.5)](https://openstax.org/books/university-physics-volume-2/pages/9-5-electrical-energy-and-power) — 옴의 법칙, $P = VI = I^2R = V^2/R$, 전력 정격 (영문)

<a id="lesson-dc-circuits"></a>

### 4. 직렬과 병렬 회로

핵심 · 30분 · [본문 원본](../../src/content/modules/dc-circuit-basics/dc-circuits.ts) · [실습 원본](../../src/content/modules/dc-circuit-basics/labs/dc-circuits.ts)

**학습 목표:** 키르히호프 법칙(KVL·KCL)으로 직렬·병렬 등가 저항과 전압 분배기를 계산하고, 기본 회로도 기호와 계측기 연결법을 적용한다.

**쓰이는 곳:** LED 전류 제한 저항부터 5 V 센서를 3.3 V MCU에 연결하는 전압 분배기까지 거의 모든 직류 회로는 직렬·병렬 규칙으로 해석한다.

**본문 절:** 회로도 기본 기호 읽기 · 직렬 연결과 키르히호프 전압 법칙(KVL) · 병렬 연결과 키르히호프 전류 법칙(KCL) · 실무 핵심 응용: 전압 분배기와 LED 저항 · 전압계·전류계 연결 위치

**구성:** 확인 문제 5 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 그림 2 · 이미지 1

**실습**

- `ex1` 병렬 등가 저항과 전압 분배기 계산

**브라우저 실험 · 같은 저항으로 직렬과 병렬 비교하기**

1. $9\,\mathrm{V}$ 전원에 $6\,\Omega$과 $3\,\Omega$을 직렬로 연결했을 때의 각 전류와 전압을 계산하고 아래 표와 비교하십시오.
2. 저항값은 그대로 두고 병렬로 바꾸십시오. 어느 저항에 전류가 더 많이 흐르는지, 전원 전류와 등가 저항은 얼마인지 확인하십시오.
3. 병렬에서 둘째 저항을 $6\,\Omega$으로 올리고 전체 전류를 다시 구하십시오.

**참고 자료**

- [OpenStax · Resistors in Series and Parallel & Kirchhoff's Rules (10.2~10.3)](https://openstax.org/books/university-physics-volume-2/pages/10-2-resistors-in-series-and-parallel) — 직렬·병렬 등가 저항, KVL, KCL, 계측기 연결 (영문)

## 보충 레슨

<a id="lesson-rc-charging"></a>

### 5. RC 회로와 축전기 충전

보충 · 25분 · [본문 원본](../../src/content/modules/dc-circuit-basics/rc-charging.ts) · [실습 원본](../../src/content/modules/dc-circuit-basics/labs/rc-charging.ts)

**학습 목표:** RC 시정수로 축전기의 충전·방전 전압 곡선을 계산하고, RC 저역통과 필터의 차단 주파수를 구한다.

**쓰이는 곳:** 저항과 축전기의 조합은 전원 안정화, 버튼 채터링 제거(디바운싱), ADC 입력 앞단의 고주파 노이즈 제거(안티에일리어싱 필터)에 널리 쓰인다.

**본문 절:** 충전할수록 전류가 줄어드는 이유와 자연상수 $e$ · RC 저역통과 필터와 차단 주파수 $f_c$

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` RC 충·방전 전압과 저역통과 필터 차단 주파수

**브라우저 실험 · 저항과 전기용량이 충전 시간에 미치는 영향**

1. $10\,\mathrm{k\Omega}$과 $100\,\mu\mathrm{F}$에서 $0$초와 $1$초의 축전기 전압과 회로 전류를 읽으십시오.
2. 저항을 $20\,\mathrm{k\Omega}$으로 올리고 $1$초에서의 전압을 비교하십시오. 시정수가 몇 초인지 확인한 뒤 그 시점으로 시간을 옮겨 보십시오.
3. 저항을 $10\,\mathrm{k\Omega}$으로 되돌리고 전기용량만 $200\,\mu\mathrm{F}$로 올리십시오. 바뀐 곡선과 $0$초의 초기 전류를 비교하십시오.

**참고 자료**

- [OpenStax · RC Circuits (10.5)](https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits) — 충전과 방전 곡선, 시정수 정의 (영문)
- [All About Circuits · Low-Pass RC Filters](https://www.allaboutcircuits.com/textbook/alternating-current/chpt-8/low-pass-filters/) — RC 저역통과 필터와 $-3\,\mathrm{dB}$ 차단 주파수 $f_c = 1/(2\pi RC)$ (영문)

## 백지 복습

1. 전하량 $6\,\mathrm{C}$가 $3$초 동안 도선 단면을 지나갔다. 전류를 구하고 금속에서 전자 표류 속도와 전기장 전파 속도의 차이를 설명하라.
2. 같은 재료와 온도에서 원형 도선의 지름을 두 배로 키우면 저항이 어떻게 변하는지 설명하라.
3. $9\,\mathrm{V}$ 전원에 $18\,\Omega$ 저항을 연결했다. 전류와 소비 전력을 구하고, $0.25\,\mathrm{W}$ 정격 저항을 써도 되는지 판단하라.
4. 직렬과 병렬에서 두 저항이 공유하는 물리량과, $5\,\mathrm{V}$ 입력에서 $R_1 = 1\,\mathrm{k\Omega}$, $R_2 = 2\,\mathrm{k\Omega}$ 전압 분배기의 무부하 출력 전압을 쓰라.
5. $10\,\mathrm{k\Omega}$과 $100\,\mathrm{nF}$로 만든 RC 회로의 시정수 $\tau$와 저역통과 차단 주파수 $f_c$의 식을 쓰라.

## 과제: 직류 회로 설계 계산기: LED·전압 분배기·RC 필터

저장 키 `dc-circuit-design` · 자기 점검 · [과제 원본](../../src/content/modules/dc-circuit-basics/assignment.ts)

전류·저항·옴의 법칙·전력 정격·직렬/병렬 전압 분배기·RC 필터를 실제 전자 회로 설계 문제에 적용합니다. LED 보호 저항과 와트 정격 선정, 부하가 연결된 전압 분배기의 전압 강하 분석, 센서 노이즈 제거용 RC 저역통과 필터 설계를 Python으로 구현하고 스스로 점검합니다.

**핵심** 단계 세 개(LED 전류 제한 저항 설계, 부하 전압 분배기 해석, RC 충·방전 및 필터 설계)를 먼저 완료하고, **보충** 단계에서 부품 선정 근거를 정리합니다.

### 요구사항

- `design_led_resistor`가 LED 순방향 전압과 목표 전류에 맞는 직렬 저항값, 소비 전력, 2배 안전 여유를 충족하는 표준 정격 전력을 정확히 계산한다.
- `loaded_voltage_divider`가 아래 저항 $R_2$와 부하 저항 $R_{\mathrm{load}}$의 병렬 합성을 반영해 무부하 대비 실제 출력 전압과 강하 오차를 계산한다.
- `analyze_rc_filter`가 시정수 $\tau$, 차단 주파수 $f_c$, $1\tau$ 충전·방전 전압을 계산한다.
- 실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| LED 전류 제한 저항과 정격 전력 선정 | 핵심 | 코드 `led-code` |
| 부하가 연결된 전압 분배기 해석 | 핵심 | 코드 `divider-code` |
| RC 시정수와 저역통과 필터 분석 | 핵심 | 코드 `rc-code` |
| 부품 정격과 부하 효과 설계 검토 | 보충 | 답안 `review-answer`(최소 180자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| LED 보호 저항 및 정격 선정 | 저항값, 소비 전력, 2배 여유 기준 표준 정격을 정확히 계산한다. |
| 부하 전압 분배기 해석 | 병렬 등가 저항과 무부하 대비 실제 전압 강하율을 정확히 구한다. |
| RC 시정수·차단 주파수 분석 | 시정수, 저역통과 차단 주파수, $1\tau$/$5\tau$ 전압을 정확히 계산한다. |
| 설계 검토 보고 | 정격 여유, 부하 효과, 응답 속도-노이즈 절충을 물리 법칙과 연결해 설명한다. |

### 자동 테스트

- `led`: LED 저항값·소비 전력·표준 정격 선정
- `divider`: 부하 연결 시 병렬 합성과 전압 강하율
- `rc`: RC 시정수·차단 주파수·충전 전압 검증

### 선택 심화 문제

- `ch1` 목표 차단 주파수에 맞는 저항 계산
