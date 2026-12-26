<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# C-1 C 시작하기

[전체 목차](README.md) · 트랙 C C 언어 · [모듈 원본](../../src/content/modules/c-first-steps/index.ts)

C 언어로 코드를 작성해 실행하고 오류를 고치는 방법부터 배워, 입력받은 값을 계산해 결과를 출력하는 작은 프로그램을 완성한다.

## 목표 문제

화씨온도를 섭씨온도로 바꾸는 프로그램이 어떤 값을 입력해도 0도를 출력한다. 조회수를 세는 프로그램은 조회수가 약 21억을 넘는 순간 음수를 출력한다. 숫자를 입력해야 하는 프로그램에 `abc`를 입력하면 같은 동작을 끝없이 반복한다.

세 문제는 모두 C가 값을 저장하고 계산하고 입력받는 규칙 때문에 생긴다. 이 모듈에서는 그 규칙을 작은 프로그램으로 하나씩 확인하고, 세 문제의 원인을 찾아 고친다.

## 학습 목표

- C 코드가 실행되기까지의 네 단계(전처리·컴파일·링크·실행) 가운데 오류가 난 단계를 구분하고, 오류 메시지의 줄 번호와 설명을 읽어 코드를 고친다.
- 저장할 값에 맞는 자료형(값의 종류와 범위를 정하는 규칙)과 서식 지정자(`printf`로 출력할 형식을 정하는 표시)를 선택한다. 정수끼리 나눈 결과와 형 변환(값의 자료형을 바꾸는 일)의 결과를 예측한다.
- 주어진 규칙을 조건문(조건에 따라 실행할 코드를 정하는 문장)과 반복문(같은 코드를 여러 번 실행하는 문장)으로 작성하고, 구간이 바뀌는 값에서 결과가 맞는지 확인한다.
- 프로그램이 할 일을 함수(이름을 붙여 두고 호출해 실행하는 코드)로 나누어 작성하고, 변수(값을 저장하는 메모리 공간)가 언제 만들어지고 사라지는지 설명한다.
- `scanf`(입력을 읽어 변수에 저장하는 함수)의 반환값으로 입력을 바르게 읽었는지 확인하고, 입력이 끝날 때까지 값을 읽는다.

## 완료 점검

입력이 끝날 때까지 점수를 읽어 개수·평균·최댓값을 출력하는 프로그램을 작성했다. 숫자가 아닌 값을 입력해도 프로그램이 끝없이 반복하거나 비정상적으로 종료되지 않는다. 실습의 채점 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [컴파일하고 실행하기](#lesson-c-compile-run) | 핵심 | 50분 | — |
| 2 | [변수와 자료형](#lesson-c-variables-types) | 핵심 | 55분 | — |
| 3 | [연산과 형 변환](#lesson-c-operators-conversions) | 핵심 | 50분 | — |
| 4 | [조건과 반복](#lesson-c-control-flow) | 핵심 | 50분 | — |
| 5 | [함수와 변수의 범위](#lesson-c-functions-scope) | 핵심 | 50분 | — |
| 6 | [입력과 출력](#lesson-c-scanf-input) | 핵심 | 45분 | — |

## 핵심 레슨

<a id="lesson-c-compile-run"></a>

### 1. 컴파일하고 실행하기

핵심 · 50분 · [본문 원본](../../src/content/modules/c-first-steps/c-compile-run.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-compile-run.ts)

**학습 목표:** 짧은 C 프로그램의 각 줄이 하는 일을 설명하고, 오류가 나면 줄 번호와 오류가 난 단계를 확인해 고칠 곳을 찾는다.

**쓰이는 곳:** C는 컴퓨터가 수행할 작업을 작성할 때 사용하는 프로그래밍 언어다. 컴퓨터는 C로 작성한 내용을 그대로 실행하지 못하므로, 실행할 수 있는 형태로 먼저 변환해야 한다. 문법이 틀리면 변환이 중단되고, 계산이 틀리면 실행은 되지만 결과가 잘못된다. 변환하고 실행하는 순서를 알면 어디에서 문제가 생겼는지 찾아 고칠 수 있다.

**본문 절:** 소스 코드와 컴파일 · 첫 프로그램 · 문장과 주석 · 문자열에 그대로 쓸 수 없는 문자 · 실행 파일이 만들어지는 과정 · 오류를 읽는 순서

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 주문서 출력하기 (C)
- `ex2` 실수 세 개를 찾아 고치기 (C)

**브라우저 실험 · 문제가 발견되는 단계 찾기**

1. 그림의 ‘코드에 넣은 오류’에서 항목을 하나씩 선택합니다. 선택하기 전에 어느 단계에서 멈출지 먼저 예상하십시오.
2. ‘이름 오타’와 ‘함수의 본문이 없음’을 비교해 멈추는 단계가 다른 이유를 설명하십시오.
3. ‘틀린 계산식’을 선택하고, 그림에 표시된 단계 가운데 어디에서 문제를 알 수 있는지 확인하십시오.

**서술형**

- `d1` 직사각형의 넓이를 출력하는 프로그램이 두 개 있다. 첫째 프로그램은 `area`라는 이름을 한 곳에서 `aera`로 잘못 적었다. 둘째 프로그램은 넓이를 `width + height`(가로 + 세로)로 계산했다. 각 프로그램의 문제를 언제, 어떻게 알게 되는지 설명하고, 둘째 문제를 찾는 방법을 쓰라.

**참고 자료**

- [씹어먹는 C 언어](https://modoocode.com/231) — 한국어로 쓴 무료 C 입문 강좌
- [Beej's Guide to C Programming · Hello, World! (영문)](https://beej.us/guide/bgc/html/split/hello-world.html) — 첫 프로그램과 컴파일 과정 설명 (영문)
- [GCC · Overall Options (영문)](https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html) — 전처리·컴파일·링크 가운데 어느 단계까지 진행할지 지정하는 방법 (영문)

<a id="lesson-c-variables-types"></a>

### 2. 변수와 자료형

핵심 · 55분 · [본문 원본](../../src/content/modules/c-first-steps/c-variables-types.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-variables-types.ts)

**학습 목표:** 저장할 값의 종류와 범위에 맞는 자료형을 선택해 변수를 선언하고, 자료형에 맞는 서식 지정자로 값을 출력한다.

**쓰이는 곳:** C에서는 값을 저장할 때 그 값에 사용할 저장 공간의 크기를 프로그램 작성자가 정한다. 정한 크기로 나타낼 수 없는 큰 수를 저장하면 값이 달라진다. 예를 들어 동영상의 조회수가 약 21억을 넘는 순간 화면에 음수가 표시될 수 있다. 출력할 때 값의 종류를 잘못 지정하면, 올바르게 저장한 값도 틀리게 출력된다.

**본문 절:** 변수는 값을 저장하고 이름으로 다시 사용하는 수단이다 · 자료형마다 저장할 수 있는 값의 범위가 다르다 · 서식 지정자는 자료형에 맞춰 선택한다 · 자료형이 맞지 않으면 컴파일러가 경고한다 · 문자는 번호로 저장한다 · 바뀌지 않을 값에는 const를 붙인다

**구성:** 확인 문제 5 · 출력 예측 2 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 재고표 한 줄을 형식에 맞춰 출력하기 (C)
- `ex2` 값에 맞는 자료형으로 고치기 (C)

**서술형**

- `d1` 동영상 사이트에서 조회수를 `int` 변수에 저장하고 `%d`로 출력한다. 조회수가 계속 늘면 어떤 문제가 생기는지, 어떤 자료형으로 바꿔야 하는지, 출력하는 코드는 어떻게 고쳐야 하는지 순서대로 설명하라.

**참고 자료**

- [Microsoft Learn · 기본 형식의 저장소](https://learn.microsoft.com/ko-kr/cpp/c-language/storage-of-basic-types) — 자료형마다 차지하는 바이트 수
- [Microsoft Learn · printf의 형식 사양](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/format-specification-syntax-printf-and-wprintf-functions) — 너비, 정밀도, 자료형을 나타내는 문자의 전체 목록
- [What Every Computer Scientist Should Know About Floating-Point Arithmetic (영문)](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html) — 소수를 이진수로 저장할 때 생기는 오차 (영문, 심화)

<a id="lesson-c-operators-conversions"></a>

### 3. 연산과 형 변환

핵심 · 50분 · [본문 원본](../../src/content/modules/c-first-steps/c-operators-conversions.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-operators-conversions.ts)

**학습 목표:** 정수와 소수점이 있는 수가 섞인 식의 결과를 계산 순서대로 예측하고, 소수점 아래가 사라지거나 저장 범위를 넘는 계산을 찾아 고친다.

**쓰이는 곳:** 점수의 합 7을 과목 수 2로 나누었는데 평균이 3.5가 아니라 3으로 나오거나, 큰 수를 곱해 구한 넓이가 음수로 나오는 일이 있다. C는 정해진 규칙대로 계산할 뿐, 소수점 아래가 사라지거나 값이 범위를 넘었다는 사실을 대부분 알려 주지 않는다. 계산 규칙을 알아야 이런 결과의 원인을 찾아 고칠 수 있다.

**본문 절:** 정수끼리 나누면 소수점 아래를 버린다 · 곱셈과 나눗셈을 먼저 계산한다 · 계산할 때마다 두 값의 자료형을 맞춘다 · 캐스트로 형 변환을 직접 지시한다 · 정수의 범위를 넘으면 오버플로가 일어난다 · 부호 없는 정수는 0보다 작아지면 큰 값이 된다 · 변수의 값을 바꾸는 짧은 표기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4 · 그림 1

**실습**

- `ex1` 초를 시:분:초로 바꾸기 (C)
- `ex2` 소수점 아래가 사라지거나 범위를 넘는 계산 고치기 (C)

**브라우저 실험 · 값이 다른 자료형으로 바뀔 때**

1. `unsigned char`는 8비트로 0부터 255까지 저장하는 자료형입니다. ‘변환할 int 값’ 300을 이 자료형으로 변환하면 얼마가 될지 먼저 예상한 뒤 확인하십시오. 어느 비트가 남는지도 함께 확인합니다. 그림의 ‘하위 8비트’는 오른쪽 끝의 8비트를 뜻합니다.
2. `signed char`는 같은 8비트로 −128부터 127까지 저장합니다. 8비트 가운데 맨 앞 비트가 1이면 음수이며, 그림에서는 이 비트를 ‘부호 비트’라 합니다. 200을 `signed char`와 `unsigned char`에 저장한 결과를 비교하고, 비트가 같은데 값이 다른 이유를 설명하십시오.
3. −1을 `unsigned int`에 저장한 결과를 확인하고, 본문에서 `-1 < 1u`가 거짓이라고 한 이유와 연결해 설명하십시오.

**서술형**

- `d1` 전체 유권자 가운데 투표한 사람의 비율(%)을 구하려고 `int rate = votes / voters * 100;`을 작성했다. `votes`는 투표한 사람 수, `voters`는 전체 유권자 수이고 둘 다 `int` 변수다. 그런데 결과가 거의 언제나 0이었다. 0이 나오는 이유를 계산 순서대로 설명하고, 소수점 아래까지 구하는 코드로 고쳐 쓰라.

**참고 자료**

- [Microsoft Learn · 일반적인 산술 변환](https://learn.microsoft.com/ko-kr/cpp/c-language/usual-arithmetic-conversions) — 두 값의 자료형을 맞추는 규칙
- [Microsoft Learn · 평가의 우선 순위 및 순서](https://learn.microsoft.com/ko-kr/cpp/c-language/precedence-and-order-of-evaluation) — 연산자 우선순위 표
- [SEI CERT · INT32-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/INT32-C.+Ensure+that+operations+on+signed+integers+do+not+result+in+overflow) — 부호 있는 정수의 오버플로를 막는 방법 (영문)

<a id="lesson-c-control-flow"></a>

### 4. 조건과 반복

핵심 · 50분 · [본문 원본](../../src/content/modules/c-first-steps/c-control-flow.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-control-flow.ts)

**학습 목표:** 규칙을 조건문과 반복문으로 작성하고, 구간이 바뀌는 값과 반복 횟수가 맞는지 확인한다.

**쓰이는 곳:** 전기 요금, 성적 등급, 할인율 같은 규칙은 ‘어떤 경우에 무엇을 몇 번 하는가’를 정한다. 프로그램이 규칙을 따르려면 경우에 따라 다른 문장을 실행하고, 같은 문장을 여러 번 실행할 수 있어야 한다. 코드를 잘못 작성하는 일은 ‘200까지’와 ‘201부터’처럼 구간이 바뀌는 값에서 자주 생긴다. 그래서 규칙을 작성하는 방법과 함께 그 값을 확인하는 방법을 배운다.

**본문 절:** 조건은 참 또는 거짓으로 판단한다 · if는 조건에 따라 실행할 문장을 정한다 · 구간이 바뀌는 값을 확인한다 · switch는 값 하나를 여러 경우와 비교한다 · 반복문은 같은 문장을 여러 번 실행한다 · break와 continue로 반복의 실행을 바꾼다

**구성:** 확인 문제 5 · 출력 예측 2 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 구간마다 단가가 다른 전기 요금 계산하기 (C)
- `ex2` 소수인지 판단하고 개수 세기 (C)

**서술형**

- `d1` ‘7일 이상 30일 미만으로 빌리면 10% 할인, 30일 이상이면 20% 할인’이라는 규칙을 코드로 작성했다. 규칙대로 작성했는지 확인할 때 사용할 날짜 수 네 개를 선택하라. 그 값에서 어떤 실수가 드러나는지, 구간 가운데의 값만으로는 왜 부족한지도 설명하라.

**참고 자료**

- [Microsoft Learn · 문(C)](https://learn.microsoft.com/ko-kr/cpp/c-language/statements-c) — if, switch, for, while, do-while, break, continue의 정의
- [Beej's Guide to C Programming · Variables and Statements (영문)](https://beej.us/guide/bgc/html/split/variables-and-statements.html) — 조건문과 반복문의 예제 (영문)
- [SEI CERT · EXP45-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/EXP45-C.+Do+not+perform+assignments+in+selection+statements) — 조건 안에서 대입하지 않는 규칙 (영문)

<a id="lesson-c-functions-scope"></a>

### 5. 함수와 변수의 범위

핵심 · 50분 · [본문 원본](../../src/content/modules/c-first-steps/c-functions-scope.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-functions-scope.ts)

**학습 목표:** 프로그램이 할 일을 함수로 나누어 작성하고, 변수가 언제 만들어지고 사라지는지를 근거로 실행 결과를 예측한다.

**쓰이는 곳:** 프로그램이 길어지면 같은 계산이 여러 곳에 필요해진다. 배송비 계산을 세 곳에 따로 작성하면, 요금이 바뀌었을 때 한 곳을 빠뜨리고 고쳐 틀린 금액이 나올 수 있다. 계산을 함수 하나로 묶으면 한 곳만 고치면 되고, 그 계산만 따로 시험할 수 있다.

**본문 절:** 함수를 정의하고 호출한다 · 인자의 값은 복사되어 전달된다 · 호출하기 전에 선언한다 · 지역 변수는 함수가 끝나면 사라진다 · 함수가 끝나도 값이 남는 변수

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4 · 그림 1

**실습**

- `ex1` 윤년 판정과 달의 날수 구하기 (C)
- `ex2` 사라지는 변수 때문에 틀린 결과 고치기 (C)

**브라우저 실험 · 함수를 호출할 때 스택에 저장되는 변수**

그림의 `square`는 전달받은 수 `n`의 제곱을 반환하는 함수입니다. `main`은 `square`를 두 번 호출해 반환값을 `first`와 `second`에 저장합니다.

1. 단계를 하나씩 넘기며 `square`가 시작될 때 어떤 변수가 추가되고, 끝날 때 어떤 변수가 사라지는지 확인하십시오.
2. 두 번째 호출의 `n`이 첫 번째 호출의 `n`과 값이 다른 이유를 설명하십시오.
3. `first`에 값이 저장되기 전과 저장된 뒤의 상태를 비교하십시오.

**서술형**

- `d1` `main`의 변수 `score`를 0으로 바꾸려고 `void reset(int score) { score = 0; }`을 정의하고 `reset(score);`로 호출했다. 그런데 `main`의 `score`는 0이 되지 않았다. 이유를 설명하고, 지금까지 배운 방법으로 고친 함수와 그 함수를 호출하는 코드를 작성하라.

**참고 자료**

- [Microsoft Learn · 함수(C)](https://learn.microsoft.com/ko-kr/cpp/c-language/functions-c) — 함수의 정의, 함수 원형, 매개변수
- [Microsoft Learn · 수명, 범위, 표시 영역 및 링크](https://learn.microsoft.com/ko-kr/cpp/c-language/lifetime-scope-visibility-and-linkage) — 변수의 값이 남는 기간과 이름을 사용할 수 있는 범위
- [Beej's Guide to C Programming · Functions (영문)](https://beej.us/guide/bgc/html/split/functions.html) — 인자의 값 복사와 함수 원형 (영문)

<a id="lesson-c-scanf-input"></a>

### 6. 입력과 출력

핵심 · 45분 · [본문 원본](../../src/content/modules/c-first-steps/c-scanf-input.ts) · [실습 원본](../../src/content/modules/c-first-steps/labs/c-scanf-input.ts)

**학습 목표:** scanf의 반환값으로 입력을 바르게 읽었는지 확인하고, 입력이 끝날 때까지 값을 읽어 합계와 개수를 계산한다.

**쓰이는 곳:** 사용자는 숫자를 입력해야 하는 곳에 문자를 입력하기도 하고, 입력을 도중에 끝내기도 한다. 입력이 언제나 올바르다고 가정한 프로그램은 틀린 값을 계산하거나 같은 작업을 끝없이 반복한다.

**본문 절:** scanf는 입력을 읽어 변수에 저장한다 · 저장한 개수를 확인한 뒤 값을 사용한다 · 읽지 못한 문자는 입력 버퍼에 남는다 · 입력이 끝날 때까지 읽기 · %c는 공백과 줄바꿈도 읽는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 입력을 확인하는 넓이 계산기 (C)
- `ex2` 점수를 끝까지 읽어 정리하기 (C)

**서술형**

- `d1` 입력된 정수를 모두 더하려고 `while (scanf("%d", &n) != EOF) { sum += n; }`을 작성했다. `3 4 다섯 6`을 입력하면 어떤 일이 생기는지 `scanf`의 반환값을 순서대로 제시해 설명하라. 그리고 올바르게 고친 조건을 쓰라.

**참고 자료**

- [Microsoft Learn · scanf](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/scanf-scanf-l-wscanf-wscanf-l) — 반환값과 서식 지정자
- [scanf(3) · Linux manual page (영문)](https://man7.org/linux/man-pages/man3/scanf.3.html) — 서식마다 공백을 무시하는지, 언제 읽기를 멈추는지 (영문)
- [CS50x (영문)](https://cs50.harvard.edu/x/) — C로 시작하는 하버드의 공개 강의 (영문)

## 백지 복습

1. C 소스 코드가 실행되기까지 거치는 네 단계를 차례로 쓰고, 단계마다 발견되는 문제의 예를 하나씩 들라.
2. `int`, `long long`, `double`, `char`의 값을 `printf`로 출력할 때 쓰는 서식 지정자를 각각 쓰라. 값의 자료형과 서식 지정자가 맞지 않으면 어떤 문제가 생기는지 설명하라.
3. `5 / 9`, `5 / 9.0`, `-7 / 2`, `-7 % 2`의 결과를 쓰고, 그 값이 나오는 이유를 각각 한 문장으로 설명하라.
4. 지역 변수, 전역 변수, `static` 지역 변수가 각각 언제 만들어지고 언제 사라지는지 비교하라.
5. `while (scanf("%d", &x) == 1)`은 정수를 하나씩 읽는 반복문이다. 이 반복이 끝나는 두 가지 경우를 쓰라.
