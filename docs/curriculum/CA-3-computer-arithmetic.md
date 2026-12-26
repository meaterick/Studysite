<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# CA-3 컴퓨터의 산술 연산

[전체 목차](README.md) · 트랙 CA 컴퓨터 구조론 · [모듈 원본](../../src/content/modules/computer-arithmetic/index.ts)

ALU와 곱셈기·나눗셈기의 구조, IEEE 754 부동소수점의 비트 구성과 반올림 오차를 배운다.

## 목표 문제

앞 모듈에서는 산술 명령어를 사용해 프로그램을 작성했다. 이 모듈에서는 그 명령어를 실행하는 회로와, 소수를 저장하고 계산하는 방법을 다룬다.

논리회로에서 만든 가산기와 멀티플렉서를 연결해 ALU를 구성하고, 덧셈과 이동으로 곱셈과 나눗셈을 한다. 부동소수점에서는 비트의 구성과 덧셈의 단계를 따라가며 오차가 생기는 원인을 찾는다.

## 학습 목표

- 연산 회로와 멀티플렉서로 ALU를 구성하고, 명령어마다 필요한 제어 신호를 정한다.
- 곱셈기와 나눗셈기의 레지스터가 바뀌는 과정을 추적하고 두 연산의 속도가 다른 이유를 설명한다.
- 실수와 IEEE 754 단정밀도의 32비트를 서로 바꾸고 이웃한 수와의 간격을 계산한다.
- 부동소수점 덧셈의 네 단계를 계산하고, 오차가 큰 식을 더 정확한 식으로 바꾼다.

## 완료 점검

0.1을 단정밀도로 저장한 32비트를 구하고, 0.1을 여러 번 더한 결과가 정확하지 않은 이유를 덧셈의 단계로 설명한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [ALU의 구조와 제어 신호](#lesson-alu-design-flags) | 핵심 | 40분 | — |
| 2 | [곱셈기와 나눗셈기](#lesson-multiplication-division-hardware) | 핵심 | 40분 | — |
| 3 | [IEEE 754 부동소수점의 비트 구성](#lesson-floating-point-ieee754) | 핵심 | 45분 | — |
| 4 | [부동소수점 덧셈과 반올림 오차](#lesson-floating-point-addition-rounding) | 핵심 | 40분 | — |
| 5 | [부스 알고리즘과 부호 있는 곱셈](#lesson-booth-multiplication) | 심화 | 35분 | — |

## 핵심 레슨

<a id="lesson-alu-design-flags"></a>

### 1. ALU의 구조와 제어 신호

핵심 · 40분 · [본문 원본](../../src/content/modules/computer-arithmetic/alu-design-flags.ts) · [실습 원본](../../src/content/modules/computer-arithmetic/labs/alu-design-flags.ts)

**학습 목표:** 여러 연산 회로와 멀티플렉서로 ALU를 구성하고, 제어 신호와 플래그가 명령어의 실행에 사용되는 방법을 설명한다.

**쓰이는 곳:** RISC-V의 산술 명령어 대부분은 같은 레지스터를 읽어 서로 다른 계산을 한다. 하나의 회로가 제어 신호에 따라 다른 연산을 하게 만드는 방법을 알아야 프로세서의 데이터패스를 설계할 수 있다.

**본문 절:** 명령어마다 다른 연산을 한 회로로 처리하기 · 연산 회로와 멀티플렉서로 만드는 ALU · 크기를 비교하는 명령어 `slt` · 비트를 이동하는 회로 · 분기 명령어와 플래그 · ALU의 동작을 코드로 확인하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 32비트 ALU 함수 만들기
- `ex2` 배럴 시프터의 단계별 출력

**브라우저 실험 · 제어 신호와 결과의 관계 확인하기**

1. $A = 5$, $B = 3$에서 다섯 명령어를 차례로 고르고, $M$과 $S$, 결과를 기록하십시오.
2. `and`를 고른 상태에서 가감산기의 출력에도 값이 나오는지 확인하십시오.
3. `slt`를 고르고 $A = 5$, $B = -6$으로 바꾸십시오. $N$과 $V$를 확인하고 결과가 0인 이유를 설명하십시오.

**서술형**

- `d1` `beq`와 `slt`를 실행할 때 ALU에서 모두 뺄셈을 하는 이유와, 각각 어떤 신호를 확인하는지 설명하라.

**참고 자료**

- [MIT Computation Structures · Combinational Logic](https://computationstructures.org/notes/combinational_logic/notes.html) — 연산 회로와 멀티플렉서를 연결하는 방법 (영문)
- [Wikipedia · Arithmetic logic unit](https://en.wikipedia.org/wiki/Arithmetic_logic_unit) — ALU의 입력, 출력, 플래그 정리 (영문)

<a id="lesson-multiplication-division-hardware"></a>

### 2. 곱셈기와 나눗셈기

핵심 · 40분 · [본문 원본](../../src/content/modules/computer-arithmetic/multiplication-division-hardware.ts) · [실습 원본](../../src/content/modules/computer-arithmetic/labs/multiplication-division-hardware.ts)

**학습 목표:** 덧셈과 이동으로 곱셈과 나눗셈을 하는 회로의 동작을 단계별로 추적하고, 두 연산의 속도가 다른 이유를 설명한다.

**쓰이는 곳:** 정수 곱셈은 몇 클록이면 끝나지만 나눗셈은 열 클록이 넘게 걸리는 프로세서가 많다. 회로의 구조를 알면 그 이유를 이해할 수 있고, 반복문 안의 나눗셈을 줄이는 것과 같은 최적화도 근거를 가지고 할 수 있다.

**본문 절:** 이진수의 곱셈은 이동과 덧셈이다 · 덧셈기 하나로 만드는 곱셈기 · 부분곱을 동시에 더하는 빠른 곱셈기 · 뺄셈과 이동으로 만드는 나눗셈기 · RISC-V의 곱셈과 나눗셈 명령어 · 곱셈과 나눗셈을 코드로 확인하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 덧셈과 이동으로 곱셈하기
- `ex2` 나눗셈기와 부호 있는 나눗셈

**브라우저 실험 · 레지스터의 값을 한 단계씩 추적하기**

1. $13 \times 11$을 한 단계씩 실행하고, 덧셈을 하지 않는 반복을 찾으십시오.
2. $15 \times 15$에서 자리올림이 1이 되는 반복을 확인하고, 이동한 뒤 그 1이 어디로 가는지 확인하십시오.
3. $13 \div 3$을 실행하고, 뺄셈을 한 반복과 몫의 비트를 비교하십시오.

**서술형**

- `d1` 곱셈은 부분곱을 동시에 만들어 빠르게 계산할 수 있지만 나눗셈은 그렇지 않은 이유를 설명하라.

**참고 자료**

- [RISC-V Unprivileged ISA · “M” Extension for Integer Multiplication and Division](https://docs.riscv.org/reference/isa/unpriv/m-st-ext.html) — 곱셈과 나눗셈 명령어, 0으로 나눌 때의 결과 (영문)
- [Wikipedia · Binary multiplier](https://en.wikipedia.org/wiki/Binary_multiplier) — 부분곱과 빠른 곱셈기의 구조 (영문)
- [Wikipedia · Division algorithm](https://en.wikipedia.org/wiki/Division_algorithm) — 뺄셈과 이동을 사용하는 나눗셈 방법의 비교 (영문)

<a id="lesson-floating-point-ieee754"></a>

### 3. IEEE 754 부동소수점의 비트 구성

핵심 · 45분 · [본문 원본](../../src/content/modules/computer-arithmetic/floating-point-ieee754.ts) · [실습 원본](../../src/content/modules/computer-arithmetic/labs/floating-point-ieee754.ts)

**학습 목표:** 실수를 IEEE 754 단정밀도의 부호, 지수, 가수로 바꾸고, 표현할 수 있는 수의 범위와 간격을 계산한다.

**쓰이는 곳:** 과학 계산과 그래픽, 기계 학습의 계산은 대부분 부동소수점으로 한다. 32비트의 구성을 알면 0.1이 정확히 저장되지 않는 이유와 큰 정수가 바뀌는 이유를 설명하고, 자료형을 근거 있게 고를 수 있다.

**본문 절:** 정수로 나타내기 어려운 수 · 이진수의 정규화 · 단정밀도 32비트의 세 필드 · 지수에 127을 더해 저장하는 이유 · 표현할 수 있는 수의 간격 · 정확히 저장할 수 없는 소수 · 특별한 값 · 형식의 비교 · 저장된 비트를 코드로 확인하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 3

**실습**

- `ex1` 32비트를 읽어 값 구하기
- `ex2` 실수를 32비트로 바꾸기

**브라우저 실험 · 비트를 바꾸며 값과 간격 확인하기**

1. $-6.75$를 고르고 지수의 가장 낮은 비트를 눌러 보십시오. 값이 몇 배가 되는지 확인하십시오.
2. 0.1을 고르고 값과 간격을 확인하십시오. 가수의 가장 낮은 비트를 바꾸면 값이 얼마나 달라지는지 간격과 비교하십시오.
3. 16777216과 비정규수를 차례로 고르고, 간격과 실제 지수를 기록하십시오.

**서술형**

- `d1` 단정밀도에서 5.0을 저장한 32비트를 구하는 과정을 단계별로 쓰라.

**참고 자료**

- [Wikipedia · Single-precision floating-point format](https://en.wikipedia.org/wiki/Single-precision_floating-point_format) — 필드의 구성과 변환 예 (영문)
- [David Goldberg · What Every Computer Scientist Should Know About Floating-Point Arithmetic](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html) — 표준의 설계 근거와 오차 분석을 다룬 논문 (영문)

<a id="lesson-floating-point-addition-rounding"></a>

### 4. 부동소수점 덧셈과 반올림 오차

핵심 · 40분 · [본문 원본](../../src/content/modules/computer-arithmetic/floating-point-addition-rounding.ts) · [실습 원본](../../src/content/modules/computer-arithmetic/labs/floating-point-addition-rounding.ts)

**학습 목표:** 부동소수점 덧셈을 네 단계로 계산하고, 반올림 때문에 생기는 오차의 원인을 찾아 계산 순서나 식을 바꾸어 줄인다.

**쓰이는 곳:** 부동소수점의 덧셈은 수학의 덧셈과 달리 순서를 바꾸면 결과가 달라질 수 있다. 오차가 생기는 단계를 알면 어떤 계산이 위험한지 판단하고 더 정확한 식으로 바꿀 수 있다.

**본문 절:** 덧셈의 네 단계 · 반올림의 규칙 · 큰 수에 더한 작은 수가 사라지는 경우 · 순서에 따라 달라지는 결과 · 가까운 두 수의 뺄셈에서 커지는 오차 · 오차를 줄이는 방법 · 순서와 식에 따른 차이를 코드로 확인하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 유효숫자의 비트 수를 정한 덧셈
- `ex2` 정확도를 잃지 않는 식으로 바꾸기

**브라우저 실험 · 덧셈의 네 단계 따라가기**

1. $13 + 2.75$를 한 단계씩 실행하고, 버린 비트와 오차를 기록하십시오.
2. $16 + 1$을 실행하고, 1을 더했는데 결과가 바뀌지 않는 이유를 버릴 비트로 설명하십시오.
3. $10 - 9$를 실행하고, 정규화 단계에서 소수점이 몇 자리 이동하는지 확인하십시오.

**서술형**

- `d1` 단정밀도로 큰 수 하나와 작은 수 여러 개를 더할 때, 작은 수부터 더하면 더 정확한 이유를 설명하라.

**참고 자료**

- [David Goldberg · What Every Computer Scientist Should Know About Floating-Point Arithmetic](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html) — 반올림 오차와 자릿수 상실의 분석 (영문)
- [Python 공식 문서 · 부동소수점 산술: 문제점 및 한계](https://docs.python.org/ko/3/tutorial/floatingpoint.html) — Python에서 오차가 나타나는 예와 확인 방법

## 심화 레슨

<a id="lesson-booth-multiplication"></a>

### 5. 부스 알고리즘과 부호 있는 곱셈

심화 · 35분 · [본문 원본](../../src/content/modules/computer-arithmetic/booth-multiplication.ts) · [실습 원본](../../src/content/modules/computer-arithmetic/labs/booth-multiplication.ts)

**학습 목표:** 부스 알고리즘으로 부호 있는 수를 곱하고, 승수를 다시 표현해 부분곱의 수를 줄이는 원리를 설명한다.

**쓰이는 곳:** 앞 레슨의 곱셈기는 부호 없는 수만 다룬다. 부스 알고리즘은 2의 보수로 나타낸 음수를 그대로 곱하고, 부분곱의 수를 절반으로 줄이는 방법으로 이어져 실제 프로세서의 곱셈기에 쓰인다.

**본문 절:** 연속된 1을 뺄셈으로 바꾸기 · 이웃한 두 비트로 정하는 동작 · 음수를 곱하는 예 · 음수에서도 맞는 이유 · 두 비트씩 처리해 부분곱을 절반으로 줄이기 · 두 방법을 코드로 확인하기

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 부스 알고리즘으로 부호 있는 곱셈하기
- `ex2` 수정 부스 알고리즘의 부분곱 만들기

**브라우저 실험 · 두 비트에 따른 덧셈과 뺄셈 추적하기**

1. $3 \times 7$을 끝까지 실행하고, 덧셈과 뺄셈을 한 반복을 찾으십시오.
2. $7 \times (-3)$을 실행해 본문의 표와 비교하십시오.
3. $6 \times (-1)$에서 계산을 한 번만 하는 이유를 승수의 비트로 설명하십시오.

**서술형**

- `d1` 32비트 곱셈기에서 수정 부스 알고리즘을 사용하면 부스 알고리즘보다 회로를 설계하기 좋은 이유를 설명하라.

**참고 자료**

- [Wikipedia · Booth's multiplication algorithm](https://en.wikipedia.org/wiki/Booth%27s_multiplication_algorithm) — 알고리즘의 절차와 증명 (영문)

## 백지 복습

1. ALU의 내부 구조를 그리고, `add`, `sub`, `slt`를 실행할 때의 제어 신호와 선택되는 결과를 쓰라.
2. 4비트 곱셈기에서 $6 \times 5$를 계산할 때 곱 레지스터가 바뀌는 과정을 쓰고, 나눗셈이 곱셈보다 느린 이유를 설명하라.
3. 단정밀도의 세 필드와 비트 수를 쓰고, $-6.75$를 32비트로 바꾸는 과정을 설명하라.
4. 부동소수점 덧셈의 네 단계를 쓰고, 큰 수에 작은 수를 더하면 결과가 바뀌지 않는 경우를 예로 들라.
