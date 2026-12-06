<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# E-5 전기선속과 맥스웰 방정식

[전체 목차](README.md) · 트랙 E 전자기학 · [모듈 원본](../../src/content/modules/electromagnetic-field-laws/index.ts)

면을 통과하는 장과 경로를 따라 더한 장을 구별하고, 대칭을 이용해 전기장과 자기장을 계산한다.

## 목표 문제

점전하를 중심으로 만든 구의 반지름을 두 배로 늘리면 표면의 전기장과 총 전기선속은 각각 어떻게 달라지는가? 이 차이를 설명한 뒤, 전류가 흐르는 도선과 충전 중인 축전기 주변에서는 자기장을 어떤 식으로 계산하는지 비교한다.

## 학습 목표

- 면을 지나는 전기선속의 값과 부호를 계산한다.
- 구대칭과 원통대칭을 이용해 점전하의 전기장과 긴 직선 도선 주위의 자기장을 구한다.
- 축전기의 변위전류가 어떤 양을 뜻하는지 설명하고 평면 전자기파의 전기장과 자기장을 연결한다.

## 완료 점검

구의 반지름을 두 배로 바꿀 때 전기장과 총 선속을 비교하고, 충전 중인 축전기에서 같은 경로를 채우는 두 면이 자기장 순환을 같은 값으로 주는 이유를 설명한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [전기선속과 면의 방향](#lesson-electric-flux) | 핵심 | 10분 | — |
| 2 | [가우스 법칙으로 점전하의 전기장 구하기](#lesson-gauss-law) | 핵심 | 15분 | — |
| 3 | [앙페르 법칙과 변위전류](#lesson-ampere-maxwell) | 핵심 | 10분 | — |
| 4 | [맥스웰 방정식으로 읽는 평면 전자기파](#lesson-maxwell-waves) | 핵심 | 15분 | — |

## 핵심 레슨

<a id="lesson-electric-flux"></a>

### 1. 전기선속과 면의 방향

핵심 · 10분 · [본문 원본](../../src/content/modules/electromagnetic-field-laws/electric-flux.ts)

**학습 목표:** 균일한 전기장과 면의 넓이, 법선의 각도로 부호를 포함한 전기선속을 계산한다.

**쓰이는 곳:** 같은 전기장에 놓인 면도 그 크기와 방향에 따라 통과하는 장의 양이 달라진다. 닫힌 면에서는 이 양을 합해 내부 알짜전하와 연결할 수 있다.

**본문 절:** 면을 수직으로 통과하는 성분을 더한다 · 손계산 예제 · 닫힌 면의 바깥쪽을 양의 방향으로 정한다

**구성:** 확인 문제 4 · 그림 1

**브라우저 실험 · 법선을 회전시키며 선속의 부호 측정하기**

1. 전기장 100 N/C와 면적 0.04 m²가 고정됐는지 확인하십시오.
2. 법선 각도를 0°, 60°, 90°, 180°로 바꾸고 각도마다 선속을 기록하십시오.
3. 선속이 0일 때 전기장이 면과 어떤 방향 관계인지 쓰십시오. 면을 처음과 반대 방향으로 향하게 했을 때 부호가 바뀌는 이유도 설명하십시오.

**참고 자료**

- [OpenStax · Electric Flux](https://openstax.org/books/university-physics-volume-2/pages/6-1-electric-flux) — 면의 법선, 열린 면과 닫힌 면의 전기선속 (영문)

<a id="lesson-gauss-law"></a>

### 2. 가우스 법칙으로 점전하의 전기장 구하기

핵심 · 15분 · [본문 원본](../../src/content/modules/electromagnetic-field-laws/gauss-law.ts) · [실습 원본](../../src/content/modules/electromagnetic-field-laws/labs/gauss-law.ts)

**학습 목표:** 가우스 법칙과 구대칭을 이용해 점전하에서 떨어진 거리의 전기장과 구 전체의 총 선속을 계산한다.

**쓰이는 곳:** 전하 분포에 대칭성이 있으면 여러 위치의 전기장을 하나씩 구하는 대신, 닫힌 면의 선속으로 전기장을 계산할 수 있다.

**본문 절:** 폐곡면 안의 알짜전하가 총 선속을 정한다 · 구대칭이면 전기장을 면 전체에서 같은 값으로 쓸 수 있다 · 손계산 예제

**구성:** 확인 문제 4 · 실습 1 · 코드 셀 1

**실습**

- `ex1` 반지름에 따른 전기장 계산하기

**참고 자료**

- [OpenStax · Applying Gauss’s Law](https://openstax.org/books/university-physics-volume-2/pages/6-3-applying-gausss-law) — 구대칭에서 전기장 계산, 대칭 종류별 폐곡면 선택 (영문)

<a id="lesson-ampere-maxwell"></a>

### 3. 앙페르 법칙과 변위전류

핵심 · 10분 · [본문 원본](../../src/content/modules/electromagnetic-field-laws/ampere-maxwell.ts)

**학습 목표:** 긴 직선 도선의 자기장 크기를 구하고, 충전 중인 축전기의 두 면에서 변위전류가 필요한 이유를 설명한다.

**쓰이는 곳:** 직선 도선의 자기장을 계산하려면 전류를 둘러싼 경로를 고른다. 같은 계산을 축전기가 충전되는 상황까지 넓히면 변하는 전기장도 자기장에 관여함을 설명할 수 있다.

**본문 절:** 닫힌 경로를 따라 자기장을 더한다 · 긴 직선 도선에는 원형 경로를 고른다 · 축전기가 충전될 때는 전기선속 변화도 센다

**구성:** 확인 문제 4 · 서술형 1

**서술형**

- `d1` 축전기에 전류가 흐를 때 같은 닫힌 경로를 테두리로 하는 두 면이 자기장 순환을 같은 값으로 주는 이유를 설명하라.

**참고 자료**

- [OpenStax · Ampère’s Law](https://openstax.org/books/university-physics-volume-2/pages/12-5-amperes-law) — 긴 직선 도선을 둘러싼 경로에서 자기장 계산 (영문)
- [OpenStax · Maxwell’s Equations and Electromagnetic Waves](https://openstax.org/books/university-physics-volume-2/pages/16-1-maxwells-equations-and-electromagnetic-waves) — 두 면을 비교하는 축전기 예제와 변위전류 (영문)

<a id="lesson-maxwell-waves"></a>

### 4. 맥스웰 방정식으로 읽는 평면 전자기파

핵심 · 15분 · [본문 원본](../../src/content/modules/electromagnetic-field-laws/maxwell-waves.ts)

**학습 목표:** 맥스웰 방정식의 네 관계를 구별하고, 진공 평면파의 전기장과 자기장의 방향과 진폭비를 계산한다.

**쓰이는 곳:** 전자기파는 전기장과 자기장이 함께 변하며 공간을 이동하는 현상이다. 진공 평면파의 두 장을 연결하면 측정한 전기장으로 자기장 진폭과 에너지 전달률을 구할 수 있다.

**본문 절:** 닫힌 면과 닫힌 경로에서 읽는 네 관계 · 진공에서도 전기장과 자기장의 변화가 함께 전달된다 · 파동이 전달하는 에너지

**구성:** 확인 문제 4 · 서술형 1 · 그림 1

**서술형**

- `d1` 전하와 전도전류가 없는 진공 영역을 평면파가 지날 때, 폐곡면의 총 선속과 닫힌 경로의 장 순환을 비교하라.

**참고 자료**

- [OpenStax · Maxwell’s Equations and Electromagnetic Waves](https://openstax.org/books/university-physics-volume-2/pages/16-1-maxwells-equations-and-electromagnetic-waves) — 네 법칙의 적분형과 파동의 관계 (영문)
- [OpenStax · Plane Electromagnetic Waves](https://openstax.org/books/university-physics-volume-2/pages/16-2-plane-electromagnetic-waves) — 진공 평면파의 진행 방향과 전기장·자기장 관계 (영문)
- [OpenStax · Energy Carried by Electromagnetic Waves](https://openstax.org/books/university-physics-volume-2/pages/16-3-energy-carried-by-electromagnetic-waves) — 전기장 진폭으로 평균 세기 계산 (영문)

## 백지 복습

1. 일정한 전기장이 면에 평행할 때와 면의 법선과 같은 방향일 때 전기선속을 비교하라.
2. 점전하를 중심으로 구의 반지름을 두 배로 늘렸다. 구 표면의 전기장 크기와 구 전체의 전기선속이 각각 어떻게 변하는지 쓰라.
3. 매우 긴 직선 도선에서 같은 전류가 흐를 때 거리 2 cm와 4 cm의 자기장 크기를 비교하고, 방향을 찾는 방법을 설명하라.
4. 축전기가 충전되는 동안 도선 쪽 면의 전도전류와 판 사이 면의 변위전류를 비교하라.
5. 진공의 평면파에서 전기장과 자기장의 방향, 진폭의 비, 전기장 진폭을 두 배로 바꿨을 때의 평균 세기를 쓰라.
