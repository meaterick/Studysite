<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# E-3 자기장·전자기 유도·전자기파

[전체 목차](README.md) · 트랙 E 전자기학 · [모듈 원본](../../src/content/modules/magnetism-induction/index.ts)

전류가 자기장을 만드는 원리부터 발전기의 유도 전압과 전자기파까지 살펴본다.

## 목표 문제

도선에 전류를 흘리면 그 근처의 나침반 바늘이 돌아간다. 반대로 코일 가까이에서 자석을 움직이면 코일에 전압이 생긴다. 전류가 만드는 자기장의 방향을 먼저 정하고, 자기장이 변할 때 코일에 생기는 전압을 계산한다. 마지막으로 공간을 따라 전달되는 전기장과 자기장의 변화가 전자기파임을 알아본다.

## 학습 목표

- 자석과 전류 주위에서 자기장의 방향을 판단한다.
- 코일을 지나는 자기선속이 변할 때 유도 전압의 크기와 자기장의 방향을 구한다.
- 전자기파의 파장과 주파수의 관계를 사용해 진공에서의 파장을 계산한다.

## 완료 점검

자석이 코일에 다가올 때와 멈췄을 때의 기전력을 비교하고, 진공에서 주파수가 두 배일 때 파장이 어떻게 변하는지 설명한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [자석과 전류가 만드는 자기장](#lesson-magnetic-field) | 핵심 | 15분 | — |
| 2 | [전자기 유도와 발전기](#lesson-electromagnetic-induction) | 핵심 | 30분 | — |
| 3 | [빛과 전자기파](#lesson-electromagnetic-waves) | 핵심 | 30분 | — |
| 4 | [자기력이 도선을 움직이는 원리](#lesson-magnetic-force) | 보충 | 20분 | — |

## 핵심 레슨

<a id="lesson-magnetic-field"></a>

### 1. 자석과 전류가 만드는 자기장

핵심 · 15분 · [본문 원본](../../src/content/modules/magnetism-induction/magnetic-field.ts)

**학습 목표:** 오른손 법칙으로 막대자석과 직선 도선 주변의 자기장 방향을 판단하고, 직선 도선의 자기장 크기를 계산한다.

**쓰이는 곳:** 전류가 자기장을 만든다는 원리는 전자석, 릴레이, 스피커, 전동기, 전류 센서의 출발점이다.

**본문 절:** 자석과 자기장의 크기 감각(테슬라) · 직선 도선 전류가 만드는 자기장: 방향과 크기

**구성:** 확인 문제 5 · 출력 예측 1 · 코드 셀 1 · 이미지 1

**참고 자료**

- [OpenStax · Magnetic Fields and Their Sources (11.1, 12.1~12.2)](https://openstax.org/books/university-physics-volume-2/pages/12-2-magnetic-field-due-to-a-thin-straight-wire) — 직선 도선 자기장 $B = \mu_0 I / (2\pi r)$와 오른손 법칙 (영문)

<a id="lesson-electromagnetic-induction"></a>

### 2. 전자기 유도와 발전기

핵심 · 30분 · [본문 원본](../../src/content/modules/magnetism-induction/electromagnetic-induction.ts) · [실습 원본](../../src/content/modules/magnetism-induction/labs/electromagnetic-induction.ts)

**학습 목표:** 자기선속($\Phi = BA\cos\theta$)의 변화로 유도 기전력과 유도 자기장 방향을 계산하고, 발전기·변압기·인덕터의 원리를 설명한다.

**쓰이는 곳:** 전자기 유도는 발전소의 교류 발전, 충전기 변압기, 무선 충전, 그리고 모터·릴레이 차단 시 발생하는 역기전력(인덕터)의 핵심 원리다.

**본문 절:** 자기선속 $\Phi = B A \cos\theta$ · 패러데이 법칙과 렌츠 법칙 · 교류 발전기, 변압기, 그리고 인덕터

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 1 · 그림 1 · 이미지 1

**실습**

- `ex1` 패러데이 유도 기전력과 변압기 전압 계산

**브라우저 실험 · 자석의 운동과 유도 기전력 측정하기**

자석의 장이 코일을 통과하는 방향을 자기선속의 양의 기준으로 정한다. 평균 기전력은 $-N\Delta\Phi/\Delta t$이다.

1. 코일을 $10$회, 시간을 $0.1$초에 두고 자석을 접근, 정지, 멀어짐으로 바꾸며 기전력의 부호와 유도 자기장 방향을 기록하십시오.
2. 접근 상태에서 코일을 $20$회로 바꾸었을 때와 시간을 $0.2$초로 늘렸을 때의 기전력 크기를 예상하고 비교하십시오.

**서술형**

- `d1` 같은 자석을 코일 옆에 고정했을 때와 코일 쪽으로 움직일 때 유도 전압이 어떻게 다른지 자기선속으로 설명하고, 변압기에 직류(DC) 대신 교류(AC)를 쓰는 이유를 쓰라.

**참고 자료**

- [OpenStax · Faraday's Law & Inductance (13.1, 14.1~14.2)](https://openstax.org/books/university-physics-volume-2/pages/13-1-faradays-law) — 자기선속 $\Phi = BA\cos\theta$, 패러데이 법칙, 변압기, 인덕턴스 (영문)

<a id="lesson-electromagnetic-waves"></a>

### 3. 빛과 전자기파

핵심 · 30분 · [본문 원본](../../src/content/modules/magnetism-induction/electromagnetic-waves.ts) · [실습 원본](../../src/content/modules/magnetism-induction/labs/electromagnetic-waves.ts)

**학습 목표:** 전자기파의 횡파 구조와 스펙트럼 대역을 설명하고, 진공에서 주파수와 파장·광자 에너지의 관계를 계산한다.

**쓰이는 곳:** Wi-Fi·블루투스 안테나 설계, 광통신, 카메라 센서, 열화상 카메라는 모두 전자기파의 파장과 주파수 대역을 활용한다.

**본문 절:** 전자기파의 구조와 $c = \lambda f$ · 전자기파 스펙트럼과 실생활 예시

**구성:** 확인 문제 5 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 그림 1 · 이미지 1

**실습**

- `ex1` 전자기파 파장·1/4 파장 안테나 길이와 대역 분류

**브라우저 실험 · 주파수를 바꾸고 파장 비교하기**

1. $100\,\mathrm{MHz}$에서 두 마루 사이의 간격(파장)을 읽으십시오.
2. 주파수를 $200\,\mathrm{MHz}$와 $300\,\mathrm{MHz}$로 올릴 때의 파장을 먼저 계산한 뒤 화면과 비교하십시오.

**참고 자료**

- [OpenStax · The Electromagnetic Spectrum (16.5)](https://openstax.org/books/university-physics-volume-2/pages/16-5-the-electromagnetic-spectrum) — 전자기파 횡파 구조, $c = \lambda f$, 스펙트럼 대역별 파장과 활용 (영문)

## 보충 레슨

<a id="lesson-magnetic-force"></a>

### 4. 자기력이 도선을 움직이는 원리

보충 · 20분 · [본문 원본](../../src/content/modules/magnetism-induction/magnetic-force.ts) · [실습 원본](../../src/content/modules/magnetism-induction/labs/magnetic-force.ts)

**학습 목표:** 전류 도선의 자기력($F = BIL\sin\theta$)과 이동 전하의 로런츠 힘($F = qvB\sin\theta$)을 계산하고 직류 전동기 회전 원리를 설명한다.

**쓰이는 곳:** 전기 에너지를 기계적 회전으로 바꾸는 직류 전동기, 스피커 진동판, 자기장을 전압으로 감지하는 홀(Hall) 센서는 모두 자기력의 응용이다.

**본문 절:** 전류 도선과 이동 전하가 받는 자기력 · 오른손 법칙과 직류 전동기 코일의 돌림힘

**구성:** 확인 문제 4 · 출력 예측 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 도선 자기력과 로런츠 힘 계산

**참고 자료**

- [OpenStax · Magnetic Force & Lorentz Force (11.2~11.5)](https://openstax.org/books/university-physics-volume-2/pages/11-4-magnetic-force-on-a-current-carrying-conductor) — 도선 자기력 $F = BIL\sin\theta$, 로런츠 힘, 직류 전동기 돌림힘 (영문)

## 백지 복습

1. 직선 도선에 흐르는 전류의 방향을 반대로 바꾸면 도선 주변 자기장의 방향이 어떻게 바뀌는지 오른손 법칙으로 설명하라.
2. 코일 가까이에 있는 자석을 멈췄을 때와 움직일 때 코일의 유도 전압이 언제 생기는지 설명하라.
3. 진공에서 전자기파의 주파수가 네 배가 되면 파장은 어떻게 변하는가? 사용한 식과 함께 쓰라.
4. 10회 감은 코일에서 각 바퀴의 자기선속이 0.002 Wb만큼 변했다. 0.1초와 0.2초에 이 변화가 각각 일어날 때 유도 기전력의 크기를 계산하라.
