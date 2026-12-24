<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# C-1 C 시작하기

[전체 목차](README.md) · 트랙 C C 언어 · [모듈 원본](../../src/content/modules/c-first-steps/index.ts)

컴파일 과정과 오류를 읽는 법, 자료형과 연산, 조건과 반복, 함수, 입력을 익혀 작은 프로그램을 완성한다.

## 목표 문제

화씨를 섭씨로 바꾸는 프로그램이 언제나 0도를 출력한다. 조회수를 세는 프로그램은 21억을 넘는 순간 음수를 보여 준다. 숫자를 입력하는 칸에 글자를 넣으면 프로그램이 끝나지 않는다. 자료형과 연산, 입력의 규칙으로 세 문제의 원인을 찾아 고친다.

## 학습 목표

- 오류를 알린 단계(전처리·컴파일·링크·실행)를 구분하고, 줄 번호와 안내를 읽어 고친다.
- 값에 맞는 자료형과 printf 서식을 고르고, 정수 나눗셈과 형 변환의 결과를 예측한다.
- 조건문과 반복문으로 규칙을 옮기고, 경계의 값에서 맞는지 확인한다.
- 일을 함수로 나누고, 변수가 언제 생기고 사라지는지 설명한다.
- scanf의 반환값으로 입력이 맞는지 확인하고, 입력이 끝날 때까지 읽는다.

## 완료 점검

점수를 끝까지 읽어 개수·평균·최댓값을 출력하고, 잘못된 입력에서도 멈추지 않는 프로그램을 작성해 실습 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [컴파일하고 실행하기](#lesson-c-compile-run) | 핵심 | 40분 | — |
| 2 | [변수와 자료형](#lesson-c-variables-types) | 핵심 | 45분 | — |
| 3 | [연산과 형 변환](#lesson-c-operators-conversions) | 핵심 | 45분 | — |
| 4 | [조건과 반복](#lesson-c-control-flow) | 핵심 | 45분 | — |
| 5 | [함수와 변수의 범위](#lesson-c-functions-scope) | 핵심 | 45분 | — |
| 6 | [입력과 출력](#lesson-c-scanf-input) | 핵심 | 40분 | — |

## 핵심 레슨

<a id="lesson-c-compile-run"></a>

### 1. 컴파일하고 실행하기

핵심 · 40분 · [본문 원본](../../src/content/modules/c-first-steps/c-compile-run.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-compile-run.ts)

**학습 목표:** C 프로그램의 짜임을 읽고 실행하며, 오류를 알린 단계와 줄 번호로 고칠 곳을 찾는다.

**쓰이는 곳:** C로 쓴 글은 기계어로 바뀐 뒤에 실행된다. 이 과정을 알면 오류가 문법 때문인지, 빠진 함수 때문인지, 계산 때문인지 구분해 빠르게 고칠 수 있다.

**본문 절:** 첫 프로그램 · 따옴표 안의 특별한 글자 · 실행 파일이 만들어지기까지 · 오류를 읽는 순서

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 주문서 출력하기 (C)
- `ex2` 오류 세 개를 찾아 고치기 (C)

**브라우저 실험 · 문제가 드러나는 단계 찾기**

1. 문제를 하나씩 고르기 전에, 어느 단계에서 멈출지 먼저 예상하십시오.
2. ‘이름 오타’와 ‘함수의 본문이 없음’을 비교해 멈추는 단계가 다른 까닭을 설명하십시오.
3. ‘틀린 계산식’을 고르고 다섯 단계 가운데 어디에서 문제가 드러나는지 확인하십시오.

**서술형**

- `d1` `area`를 `aera`로 잘못 적은 프로그램과, 넓이를 `width + height`로 계산한 프로그램이 있다. 각각 언제, 어떻게 문제를 알게 되는지 설명하고 두 번째 문제를 찾는 방법을 쓰라.

**참고 자료**

- [씹어먹는 C 언어](https://modoocode.com/231) — 한국어로 쓴 무료 C 입문 강좌
- [Beej's Guide to C Programming · Hello, World! (영문)](https://beej.us/guide/bgc/html/split/hello-world.html) — 첫 프로그램과 컴파일 과정 설명 (영문)
- [GCC · Overall Options (영문)](https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html) — 전처리·컴파일·링크 단계와 단계를 고르는 선택 사항 (영문)

<a id="lesson-c-variables-types"></a>

### 2. 변수와 자료형

핵심 · 45분 · [본문 원본](../../src/content/modules/c-first-steps/c-variables-types.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-variables-types.ts)

**학습 목표:** 값의 범위와 종류에 맞는 자료형으로 변수를 선언하고, 자료형에 맞는 서식으로 출력한다.

**쓰이는 곳:** C의 변수는 크기가 정해져 있다. 조회수를 `int`에 담으면 21억을 넘는 순간 음수가 되고, 서식을 잘못 고르면 맞는 값도 엉뚱하게 출력된다.

**본문 절:** 선언하고 값을 넣는다 · 자료형마다 담을 수 있는 값이 다르다 · 서식은 자료형에 맞춘다 · 컴파일러가 알려 주는 어긋남 · 글자는 작은 정수다 · 바뀌지 않을 값에는 const를 붙인다

**구성:** 확인 문제 5 · 출력 예측 2 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 재고표 한 줄 맞춰 출력하기 (C)
- `ex2` 값에 맞는 자료형으로 고치기 (C)

**서술형**

- `d1` 동영상 사이트의 조회수를 `int`로 저장했다. 어떤 문제가 생기는지, 어떤 자료형으로 바꿔야 하는지, 출력하는 코드는 무엇을 함께 고쳐야 하는지 쓰라.

**참고 자료**

- [Microsoft Learn · 기본 형식의 저장소](https://learn.microsoft.com/ko-kr/cpp/c-language/storage-of-basic-types) — 자료형마다 차지하는 바이트 수
- [Microsoft Learn · printf의 형식 사양](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/format-specification-syntax-printf-and-wprintf-functions) — 폭, 정밀도, 자료형 글자의 전체 목록
- [What Every Computer Scientist Should Know About Floating-Point Arithmetic (영문)](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html) — 실수를 2진수로 담을 때 생기는 오차 (영문, 심화)

<a id="lesson-c-operators-conversions"></a>

### 3. 연산과 형 변환

핵심 · 45분 · [본문 원본](../../src/content/modules/c-first-steps/c-operators-conversions.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-operators-conversions.ts)

**학습 목표:** 정수와 실수가 섞인 식의 결과를 예측하고, 소수점이 잘리거나 범위를 넘는 계산을 형 변환으로 고친다.

**쓰이는 곳:** C는 계산하기 전에 값의 자료형을 규칙대로 바꾸고, 잘린 소수점이나 넘친 값을 알려 주지 않는다. 평균이 언제나 정수로 나오거나 넓이가 음수로 나오는 문제가 여기서 생긴다.

**본문 절:** 정수끼리 나누면 소수점 아래를 버린다 · 계산할 때마다 두 값의 자료형을 맞춘다 · 정수의 범위를 넘으면 · 짧게 적는 대입 연산자

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4 · 그림 1

**실습**

- `ex1` 초를 시:분:초로 바꾸기 (C)
- `ex2` 잘리고 넘치는 계산 고치기 (C)

**브라우저 실험 · 값이 다른 자료형으로 바뀔 때**

1. 300을 `unsigned char`에 넣으면 얼마가 될지 적은 뒤 확인하십시오. 비트가 어디까지 남는지 함께 봅니다.
2. 200을 `signed char`와 `unsigned char`에 넣은 결과를 비교하고, 비트가 같은데 값이 다른 까닭을 설명하십시오.
3. −1을 `unsigned int`에 넣은 결과를 확인하고, `-1 < 1u`가 거짓인 까닭과 연결하십시오.

**서술형**

- `d1` 투표율을 `int rate = votes / voters * 100;`으로 계산했더니 거의 언제나 0이 나왔다. 까닭을 계산 순서대로 설명하고, 소수점까지 구하는 식으로 고쳐 쓰라.

**참고 자료**

- [Microsoft Learn · 일반적인 산술 변환](https://learn.microsoft.com/ko-kr/cpp/c-language/usual-arithmetic-conversions) — 두 값의 자료형을 맞추는 규칙
- [Microsoft Learn · 평가의 우선 순위 및 순서](https://learn.microsoft.com/ko-kr/cpp/c-language/precedence-and-order-of-evaluation) — 연산자 우선순위 표
- [SEI CERT · INT32-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/INT32-C.+Ensure+that+operations+on+signed+integers+do+not+result+in+overflow) — 부호 있는 정수의 오버플로를 막는 방법 (영문)

<a id="lesson-c-control-flow"></a>

### 4. 조건과 반복

핵심 · 45분 · [본문 원본](../../src/content/modules/c-first-steps/c-control-flow.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-control-flow.ts)

**학습 목표:** 규칙을 조건문과 반복문으로 옮기고, 경계의 값과 반복 횟수가 맞는지 확인한다.

**쓰이는 곳:** 요금표, 등급, 합계처럼 업무 규칙은 대부분 ‘어떤 경우에 무엇을 몇 번 한다’로 적힌다. 실수는 200kWh와 201kWh 사이처럼 구간이 바뀌는 자리에서 가장 많이 나온다.

**본문 절:** 조건은 0이냐 아니냐로 판단한다 · if는 위에서부터 처음 맞는 하나만 실행한다 · switch는 값 하나를 여러 경우와 비교한다 · 반복문 세 가지 · 건너뛰기, 그만두기, 겹쳐 쓰기

**구성:** 확인 문제 5 · 출력 예측 2 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 구간마다 단가가 다른 전기 요금 (C)
- `ex2` 소수를 판단하고 세기 (C)

**서술형**

- `d1` ‘7일 이상 30일 미만으로 빌리면 10% 할인, 30일 이상이면 20% 할인’이라는 규칙을 코드로 옮겼다. 올바른지 확인하려면 어떤 날짜 수를 넣어 보아야 하는지 네 개를 고르고 까닭을 쓰라.

**참고 자료**

- [Microsoft Learn · 문(C)](https://learn.microsoft.com/ko-kr/cpp/c-language/statements-c) — if, switch, for, while, do-while, break, continue의 정의
- [Beej's Guide to C Programming · Variables and Statements (영문)](https://beej.us/guide/bgc/html/split/variables-and-statements.html) — 조건문과 반복문의 예제 (영문)
- [SEI CERT · EXP45-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/EXP45-C.+Do+not+perform+assignments+in+selection+statements) — 조건 안에서 대입하지 않는 규칙 (영문)

<a id="lesson-c-functions-scope"></a>

### 5. 함수와 변수의 범위

핵심 · 45분 · [본문 원본](../../src/content/modules/c-first-steps/c-functions-scope.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-functions-scope.ts)

**학습 목표:** 일을 함수로 나누어 작성하고, 함수의 변수가 언제 생기고 사라지는지 근거로 결과를 예측한다.

**쓰이는 곳:** 프로그램이 길어지면 같은 계산을 여러 곳에 적게 되고, 한 곳만 고쳐 틀린 결과가 나온다. 계산을 함수 하나에 모으면 한 번만 고치고 따로 시험할 수 있다.

**본문 절:** 함수를 만들고 부른다 · 넘긴 값은 복사된다 · 부르기 전에 선언한다 · 지역 변수는 함수와 함께 사라진다 · 사라지지 않는 변수

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4 · 그림 1

**실습**

- `ex1` 윤년과 달의 날수 (C)
- `ex2` 사라지는 값 고치기 (C)

**브라우저 실험 · 함수를 부를 때 스택에 쌓이는 변수**

1. 단계를 하나씩 넘기며 `square`가 시작될 때 무엇이 쌓이고, 끝날 때 무엇이 사라지는지 확인하십시오.
2. `square`는 두 번 불립니다. 두 번째 `n`의 값이 첫 번째와 다른 까닭을 설명하십시오.
3. `first`에 값이 들어가기 전과 뒤의 상태를 비교하십시오.

**서술형**

- `d1` `void reset(int score) { score = 0; }`을 만들고 `reset(score);`를 불렀지만 `score`가 0이 되지 않았다. 까닭을 설명하고, 지금까지 배운 방법으로 고친 함수와 부르는 코드를 쓰라.

**참고 자료**

- [Microsoft Learn · 함수(C)](https://learn.microsoft.com/ko-kr/cpp/c-language/functions-c) — 함수의 정의, 원형, 매개변수
- [Microsoft Learn · 수명, 범위, 표시 영역 및 링크](https://learn.microsoft.com/ko-kr/cpp/c-language/lifetime-scope-visibility-and-linkage) — 변수가 남아 있는 기간과 쓸 수 있는 구간
- [Beej's Guide to C Programming · Functions (영문)](https://beej.us/guide/bgc/html/split/functions.html) — 값의 복사와 원형 (영문)

<a id="lesson-c-scanf-input"></a>

### 6. 입력과 출력

핵심 · 40분 · [본문 원본](../../src/content/modules/c-first-steps/c-scanf-input.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-scanf-input.ts)

**학습 목표:** scanf의 반환값으로 입력이 맞는지 확인하고, 입력이 끝날 때까지 읽어 계산한다.

**쓰이는 곳:** 사용자는 숫자 칸에 글자를 넣고, 파일은 중간에 끝난다. 입력이 언제나 맞다고 가정한 프로그램은 틀린 값을 계산하거나 끝나지 않는 반복에 빠진다.

**본문 절:** scanf는 읽은 개수를 돌려준다 · 맞지 않는 입력은 그대로 남는다 · 끝날 때까지 읽기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 입력을 확인하는 넓이 계산기 (C)
- `ex2` 점수를 끝까지 읽어 정리하기 (C)

**서술형**

- `d1` `while (scanf("%d", &n) != EOF) { sum += n; }`에 `3 4 다섯 6`을 넣으면 어떤 일이 생기는지 `scanf`가 돌려주는 값을 순서대로 적어 설명하고, 고친 조건을 쓰라.

**참고 자료**

- [Microsoft Learn · scanf](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/scanf-scanf-l-wscanf-wscanf-l) — 돌려주는 값과 서식
- [scanf(3) · Linux manual page (영문)](https://man7.org/linux/man-pages/man3/scanf.3.html) — 서식마다 빈칸을 건너뛰는지, 언제 멈추는지 (영문)
- [CS50x (영문)](https://cs50.harvard.edu/x/) — C로 시작하는 하버드의 공개 강의 (영문)

## 백지 복습

1. 소스 코드가 실행되기까지의 네 단계를 쓰고, 단계마다 드러나는 문제를 하나씩 들라.
2. `int`, `long long`, `double`, `char`에 맞는 `printf` 서식을 쓰고, 서식이 다르면 무슨 일이 생기는지 설명하라.
3. `5 / 9`, `5 / 9.0`, `-7 / 2`, `-7 % 2`의 결과를 쓰고 까닭을 한 줄씩 설명하라.
4. 지역 변수, 전역 변수, `static` 지역 변수가 언제 생기고 사라지는지 비교하라.
5. `while (scanf("%d", &x) == 1)`이 끝나는 두 가지 경우를 쓰라.
