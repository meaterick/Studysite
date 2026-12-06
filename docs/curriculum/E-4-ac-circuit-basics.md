<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# E-4 교류 회로와 주파수 응답

[전체 목차](README.md) · 트랙 E 전자기학 · [모듈 원본](../../src/content/modules/ac-circuit-basics/index.ts)

교류 파형의 실효값을 구하고, 주파수에 따라 축전기와 인덕터가 회로에 미치는 영향을 계산한다.

## 목표 문제

센서 신호에 천천히 변하는 측정값과 빠른 진동이 함께 들어 있다. 저항과 축전기를 직렬로 연결하고 축전기 양단에서 출력을 읽는다. 같은 크기인 두 입력 신호가 각각 얼마나 남는지 계산하고, 어떤 차단 주파수가 필요한지 판단한다.

## 학습 목표

- 정현파의 주기·주파수·최댓값·실효값을 구별한다.
- 저항·축전기·인덕터에서 전압과 전류의 위상 및 리액턴스를 비교한다.
- RC 저역 통과 필터의 차단 주파수와 전압 진폭비를 구한다.

## 완료 점검

차단 주파수의 0.1배와 10배인 두 신호에 대해 RC 필터의 전압 진폭비를 구하고, 축전기 양단에 어느 신호가 더 크게 남는지 설명한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [교류 파형과 실효값](#lesson-ac-waveforms) | 핵심 | 10분 | — |
| 2 | [축전기와 인덕터의 리액턴스](#lesson-ac-reactance) | 핵심 | 10분 | — |
| 3 | [RC 저역 통과 필터](#lesson-rc-low-pass) | 핵심 | 25분 | — |
| 4 | [직렬 RLC 회로와 공진](#lesson-series-resonance) | 보충 | 10분 | — |

## 핵심 레슨

<a id="lesson-ac-waveforms"></a>

### 1. 교류 파형과 실효값

핵심 · 10분 · [본문 원본](../../src/content/modules/ac-circuit-basics/ac-waveforms.ts)

**학습 목표:** 정현파의 주기에서 주파수를 구하고 최댓값에서 실효값을 계산한다.

**쓰이는 곳:** 교류 신호를 측정할 때 오실로스코프는 시간에 따른 파형을 보여 주고, 실효값은 같은 저항에서 생기는 평균 열을 비교하는 데 쓰인다.

**본문 절:** 시간에 따라 바뀌는 전압 · 평균에서 실효값으로 · 손계산 예제

**구성:** 확인 문제 4 · 그림 1

**참고 자료**

- [OpenStax · AC Sources](https://openstax.org/books/university-physics-volume-2/pages/15-1-ac-sources) — 정현파 전원, 각주파수, 실효값과 평균 전력 (영문)

<a id="lesson-ac-reactance"></a>

### 2. 축전기와 인덕터의 리액턴스

핵심 · 10분 · [본문 원본](../../src/content/modules/ac-circuit-basics/ac-reactance.ts)

**학습 목표:** 주어진 주파수에서 축전기와 인덕터의 리액턴스를 계산하고 전압과 전류의 위상 순서를 설명한다.

**쓰이는 곳:** 같은 부품이라도 신호의 주파수에 따라 전류 크기가 달라진다. 이 성질을 이용해 회로에서 빠른 변화와 느린 변화를 구분한다.

**본문 절:** 저항에서는 전압과 전류가 함께 변한다 · 축전기에서는 전류가 전압보다 먼저 최대가 된다 · 인덕터에서는 전압이 전류보다 먼저 최대가 된다 · 손계산 예제

**구성:** 확인 문제 4

**참고 자료**

- [OpenStax · Simple AC Circuits](https://openstax.org/books/university-physics-volume-2/pages/15-2-simple-ac-circuits) — 저항·축전기·인덕터의 위상 관계와 리액턴스 (영문)

<a id="lesson-rc-low-pass"></a>

### 3. RC 저역 통과 필터

핵심 · 25분 · [본문 원본](../../src/content/modules/ac-circuit-basics/rc-low-pass.ts) · [실습 원본](../../src/content/modules/ac-circuit-basics/labs/rc-low-pass.ts)

**학습 목표:** 출력이 축전기 양단인 RC 회로의 차단 주파수와 입력 대비 출력 진폭비를 계산한다.

**쓰이는 곳:** 센서가 측정한 값은 서서히 변하지만 전기적 잡음에는 빠르게 변하는 성분이 들어갈 수 있다. 저역 통과 필터를 사용하면 높은 주파수 성분의 크기를 줄일 수 있다.

**본문 절:** 출력이 어느 부품에 걸리는지 확인한다 · 두 전압은 최대가 되는 시각이 다르다 · 차단 주파수에서 무엇을 읽는가

**구성:** 확인 문제 4 · 서술형 1 · 실습 1 · 코드 셀 1 · 그림 2

**실습**

- `ex1` RC 필터가 남기는 진폭 계산하기

**브라우저 실험 · 주파수에 따른 RC 출력 변화 비교하기**

1. 입력 진폭 5 V, 저항 1 kΩ, 전기용량 0.1 µF를 확인하십시오.
2. 주파수를 $0.1f_c$, $f_c$, $10f_c$로 바꾸고 각 경우의 진폭비와 출력 진폭을 표로 기록하십시오.
3. 낮은 주파수 입력과 높은 주파수 입력 중 축전기 양단에서 더 크게 남는 쪽을 고르고, $X_C$로 그 이유를 설명하십시오.

**서술형**

- `d1` 같은 RC 회로에서 축전기 양단을 읽을 때 높은 주파수 신호의 출력이 작아지는 과정을 설명하라.

**참고 자료**

- [MIT OpenCourseWare · Frequency Response: Passive Filters](https://ocw.mit.edu/courses/6-071j-introduction-to-electronics-signals-and-measurement-spring-2006/21e9fbf2dd2229133864f1baac0b6335_12_filters.pdf) — RC 필터의 회로 구성, 진폭비와 차단 주파수 (영문)

## 보충 레슨

<a id="lesson-series-resonance"></a>

### 4. 직렬 RLC 회로와 공진

보충 · 10분 · [본문 원본](../../src/content/modules/ac-circuit-basics/series-resonance.ts)

**학습 목표:** 직렬 RLC 회로에서 두 리액턴스가 같아지는 주파수를 구하고 그때 전원 전류가 최대인 이유를 설명한다.

**쓰이는 곳:** 특정 주파수 부근의 신호를 골라내는 회로에는 주파수에 따라 반대 방향으로 변하는 두 리액턴스를 이용할 수 있다.

**본문 절:** 같은 전류에 대한 세 전압 · 두 리액턴스가 같아지는 주파수 · 손계산 예제

**구성:** 확인 문제 3

**참고 자료**

- [OpenStax · RLC Series Circuits with AC](https://openstax.org/books/university-physics-volume-2/pages/15-3-rlc-series-circuits-with-ac) — 직렬 RLC 회로의 임피던스와 공진 (영문)

## 백지 복습

1. 한 주기가 20 ms인 정현파의 주파수를 구하고, 최댓값과 실효값의 관계를 쓰라.
2. 주파수를 두 배로 올렸을 때 같은 축전기와 인덕터의 리액턴스가 어떻게 달라지는지 쓰라.
3. 1 kΩ 저항과 0.1 µF 축전기를 직렬로 연결했다. 차단 주파수와 그때의 전압 진폭비를 구하라.
4. 같은 RC 회로에서 저항 양단과 축전기 양단 중 저역 통과 출력을 얻는 위치를 쓰고, 높은 주파수에서 그 위치의 전압이 작아지는 이유를 설명하라.
