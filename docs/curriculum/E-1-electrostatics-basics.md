<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# E-1 전하·전기장·전압

[전체 목차](README.md) · 트랙 E 전자기학 · [모듈 원본](../../src/content/modules/electrostatics-basics/index.ts)

원자 속 전하를 시작으로 전기력이 작용하는 방향과 두 지점 사이 전압의 의미를 익힌다.

## 목표 문제

옷을 벗을 때 정전기가 생기고, 서로 연결하지 않은 건전지의 두 단자 사이에서도 전압을 측정할 수 있다. 첫 레슨에서는 원자 속의 전하를 알아보고, 이어서 전기력과 전기장이 어떻게 다른지, 전압이 어떤 에너지 차이를 나타내는지 계산한다. 처음 나오는 기호와 단위는 각 레슨에서 설명한다.

## 학습 목표

- 전자가 이동할 때 물체가 띠는 전하의 부호와 두 전하 사이의 힘 방향을 판단한다.
- 전기장의 방향을 판단하고, 점전하와의 거리가 바뀔 때 전기장의 크기가 어떻게 변하는지 계산한다.
- 전압을 전하 한 단위당 전기적 위치 에너지의 차이로 설명한다.

## 완료 점검

두 전하의 부호로 힘의 방향을 정하고, 거리를 두 배로 바꿨을 때 힘의 크기가 어떻게 달라지는지 계산한다. 3 V가 전하 1 C당 뜻하는 에너지를 설명한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [전하와 정전기](#lesson-electric-charge) | 핵심 | 15분 | — |
| 2 | [전기력과 전기장](#lesson-electric-field) | 핵심 | 25분 | — |
| 3 | [전위차와 전압](#lesson-electric-potential) | 핵심 | 15분 | — |
| 4 | [축전기의 전하와 에너지](#lesson-capacitance) | 보충 | 20분 | — |

## 핵심 레슨

<a id="lesson-electric-charge"></a>

### 1. 전하와 정전기

핵심 · 15분 · [본문 원본](../../src/content/modules/electrostatics-basics/electric-charge.ts)

**학습 목표:** SI 접두어와 기본 전하량으로 전하량을 읽고, 전자의 이동에 따라 물체가 띠는 전하의 부호와 두 전하 사이 힘의 방향을 판단한다.

**쓰이는 곳:** 옷이나 머리카락에서 생기는 정전기부터 배터리·반도체 회로의 신호까지 모든 전기 현상은 전하의 이동과 상호작용에서 출발한다.

**본문 절:** 과학적 표기법과 SI 접두어 익히기 · 전하와 기본 전하량 $e$ · 전자의 이동과 도체·부도체 · 전하 사이에 작용하는 힘

**구성:** 확인 문제 5 · 출력 예측 1 · 코드 셀 1 · 이미지 1

**참고 자료**

- [OpenStax · Electric Charges and Fields (5.1~5.2)](https://openstax.org/books/university-physics-volume-2/pages/5-1-electric-charge) — 전하 보존, 기본 전하량, 도체와 부도체 (영문)
- [NIST · SI Prefixes](https://physics.nist.gov/cuu/Units/prefixes.html) — 국제단위계(SI) 접두어 공식 표 (영문)

<a id="lesson-electric-field"></a>

### 2. 전기력과 전기장

핵심 · 25분 · [본문 원본](../../src/content/modules/electrostatics-basics/electric-field.ts) · [실습 원본](../../src/content/modules/electrostatics-basics/labs/electric-field.ts)

**학습 목표:** 쿨롱 상수와 거리 제곱 반비례로 전기력을 계산하고, 점전하 주변의 전기장 방향과 시험 전하가 받는 힘을 구한다.

**쓰이는 곳:** 건전지가 연결된 도선과 센서·반도체 내부에서 전하가 받는 힘을 예측하려면 위치별 전기장의 크기와 방향을 계산할 수 있어야 한다.

**본문 절:** 쿨롱 법칙과 비례 상수 $k$ · 한 위치의 전기장

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 쿨롱 힘과 점전하 전기장 계산

**브라우저 실험 · 전하 사이 거리와 부호 바꾸기**

두 점전하의 전하량 크기는 각각 $10\,\mathrm{nC}$다. 나노쿨롬($\mathrm{nC}$)은 $10^{-9}\,\mathrm{C}$이고, 밀리뉴턴($\mathrm{mN}$)은 $10^{-3}\,\mathrm{N}$이다.

1. 두 전하를 양전하로 두고 거리가 $1\,\mathrm{cm}$일 때의 힘을 확인하십시오. 거리를 $2\,\mathrm{cm}$와 $3\,\mathrm{cm}$로 늘릴 때의 힘을 먼저 예상한 뒤 화면에서 비교하십시오.
2. $2\,\mathrm{cm}$에서 오른쪽 전하만 음전하로 바꾸십시오. 힘의 크기와 방향 중 어떤 값이 달라지는지 기록하십시오.

**참고 자료**

- [OpenStax · Coulomb's Law & Electric Field (5.3~5.4)](https://openstax.org/books/university-physics-volume-2/pages/5-3-coulombs-law) — 쿨롱 상수, 점전하 전기장, 중첩 원리 (영문)

<a id="lesson-electric-potential"></a>

### 3. 전위차와 전압

핵심 · 15분 · [본문 원본](../../src/content/modules/electrostatics-basics/electric-potential.ts)

**학습 목표:** 기준 전위(GND)와 전압의 의미를 전하 1 C당 위치 에너지 변화로 설명하고, 균일 전기장 관계 $V = Ed$와 에너지 변화를 계산한다.

**쓰이는 곳:** 건전지의 1.5 V, USB의 5 V, MCU의 3.3 V는 모두 기준점(GND) 대비 전위차다. 전압을 정확히 이해해야 회로 에너지 계산과 절연 한계를 판단할 수 있다.

**본문 절:** 전기적 위치 에너지와 전압 · 균일한 전기장과 전압의 관계: $V = Ed$ · 전기장과 전압 구별하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 코드 셀 1

**서술형**

- `d1` B의 전위가 A보다 3 V 높다. A에서 B로 이동한 양전하 2 C의 위치 에너지 변화를 구하고, 회로에서 접지(GND)를 기준점으로 두는 이유를 설명하라.

**참고 자료**

- [OpenStax · Electric Potential (7.1~7.2)](https://openstax.org/books/university-physics-volume-2/pages/7-2-electric-potential-and-potential-difference) — 전위차, 균일 전기장 $V = Ed$, 기준 전위 (영문)

## 보충 레슨

<a id="lesson-capacitance"></a>

### 4. 축전기의 전하와 에너지

보충 · 20분 · [본문 원본](../../src/content/modules/electrostatics-basics/capacitance.ts) · [실습 원본](../../src/content/modules/electrostatics-basics/labs/capacitance.ts)

**학습 목표:** 평행판 축전기의 구조와 유전체가 전기용량에 주는 영향을 설명하고, 축전기에 모인 전하량과 저장 에너지를 계산한다.

**쓰이는 곳:** 축전기는 전원 전압의 흔들림을 흡수하는 디커플링 부품이자 시간 상수와 신호 필터를 만드는 핵심 소자다.

**본문 절:** 도체 두 개와 유전체로 전기용량이 정해진다 · 전기장에 저장되는 에너지와 실무 용도

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 이미지 1

**실습**

- `ex1` 평행판 축전기 전기용량과 저장 에너지

**참고 자료**

- [OpenStax · Capacitors and Capacitance](https://openstax.org/books/university-physics-volume-2/pages/8-1-capacitors-and-capacitance) — 평행판 구조와 유전체, 전기용량 (영문)
- [OpenStax · Energy Stored in a Capacitor](https://openstax.org/books/university-physics-volume-2/pages/8-3-energy-stored-in-a-capacitor) — 충전할 때 한 일과 저장된 에너지 (영문)

## 백지 복습

1. 중성이던 물체에서 전자가 다른 물체로 옮겨 갔다. 두 물체가 띠는 전하의 부호와 두 물체 사이에 작용하는 힘의 방향을 쓰라.
2. 전기장의 방향을 어떤 전하를 기준으로 정하는지 쓰고, 같은 위치에 음전하가 놓이면 힘이 어느 방향인지 설명하라.
3. 양전하 2 C가 두 점 사이를 이동하며 전기적 위치 에너지가 8 J 증가했다. 도착점에서 출발점 전위를 뺀 값을 구하고 단위를 쓰라.
4. 전하를 그대로 두고 거리를 세 배로 늘릴 때 전기력이 처음의 얼마가 되는지 쓰라.
