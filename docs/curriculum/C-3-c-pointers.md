<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# C-3 포인터

[전체 목차](README.md) · 트랙 C C 언어 · [모듈 원본](../../src/content/modules/c-pointers/index.ts)

변수의 주소를 담고 따라가는 방법을 그림과 코드로 확인합니다. 배열과 문자열을 포인터로 훑고, 여러 값을 돌려주는 함수를 만들며, 가리키는 곳이 없는 포인터를 가려내는 습관을 들입니다.

## 목표 문제

`parse_time("09:30", hour, minute)`를 불렀더니 프로그램이 멈췄다. 함수는 주소를 기다리는데 정해지지 않은 값을 넘긴 것이다. 이 모듈은 주소가 무엇을 가리키는지 그림으로 따라가고, 함수가 결과를 쓸 자리를 안전하게 넘기는 방법을 다룬다.

## 학습 목표

- &와 *로 변수의 주소를 얻고 그 자리의 값을 읽고 바꾼다.
- NULL, 초기화하지 않은 포인터, 사라진 변수를 가리키는 포인터를 구별한다.
- 포인터 덧셈으로 배열과 문자열을 훑고 끝을 넘지 않는다.
- 성공 여부를 돌려주고 결과는 넘겨받은 자리에 쓰는 함수를 만든다.
- 비교 함수를 qsort에 넘기고, 실행 인자 argv를 읽는다.

## 완료 점검

‘이름=값’ 한 줄을 나누어 두 자리에 쓰고, 틀린 줄이면 아무것도 바꾸지 않는 함수를 만들었다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [주소와 포인터](#lesson-c-address-pointer) | 핵심 | 45분 | — |
| 2 | [포인터와 배열](#lesson-c-pointer-array) | 핵심 | 45분 | — |
| 3 | [함수로 여러 값 돌려주기](#lesson-c-out-parameters) | 핵심 | 40분 | — |
| 4 | [함수 포인터와 콜백](#lesson-c-function-pointers) | 보충 | 35분 | — |
| 5 | [이중 포인터와 문자열 배열](#lesson-c-double-pointers) | 보충 | 40분 | — |

## 핵심 레슨

<a id="lesson-c-address-pointer"></a>

### 1. 주소와 포인터

핵심 · 45분 · [본문 원본](../../src/content/modules/c-pointers/c-address-pointer.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-address-pointer.ts)

**학습 목표:** &로 주소를 얻고 *로 그 자리의 값을 읽고 바꾸며, 가리키는 곳이 없는 포인터를 가려낸다.

**쓰이는 곳:** scanf에 &를 붙이고 배열을 함수에 넘길 때 이미 주소를 썼다. 주소를 직접 다루면 함수가 호출한 쪽의 변수를 바꿀 수 있고, 연결 리스트처럼 이어진 자료도 만들 수 있다. 가리키는 곳을 잘못 다루는 실수는 C에서 가장 흔한 오류의 원인이다.

**본문 절:** 변수마다 주소가 있다 · 가리키는 곳을 바꾸는 것과 값을 바꾸는 것 · 함수가 호출한 쪽의 변수를 바꾼다 · 가리키는 곳이 없는 포인터

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4 · 그림 1

**실습**

- `ex1` 주소로 변수 바꾸기 (C)
- `ex2` 찾은 자리를 돌려주기 (C)

**브라우저 실험 · 포인터 문장을 차례로 실행하기**

1. `p = &a;` 다음에 `*p = 7;`을 실행하고 바뀐 칸을 확인하십시오.
2. 처음으로 되돌린 뒤 `p = &a;`, `p = &b;`, `*p = 7;`을 차례로 실행하고, 바뀐 변수가 무엇인지 비교하십시오.
3. `p = NULL;` 다음에 `*p = 7;`을 실행해 보십시오.

**서술형**

- `d1` `void reset(int n) { n = 0; }`을 부른 뒤에도 변수가 0이 되지 않는다. 까닭을 설명하고, 함수와 부르는 코드를 고쳐 쓰라.

**참고 자료**

- [Microsoft Learn · 포인터 선언](https://learn.microsoft.com/ko-kr/cpp/c-language/pointer-declarations) — 포인터 선언의 문법
- [Beej's Guide to C Programming · Pointers (영문)](https://beej.us/guide/bgc/html/split/pointers.html) — 주소, 역참조, NULL (영문)
- [SEI CERT · EXP33-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/EXP33-C.+Do+not+read+uninitialized+memory) — 초기화하지 않은 값을 쓰지 않는 규칙 (영문)

<a id="lesson-c-pointer-array"></a>

### 2. 포인터와 배열

핵심 · 45분 · [본문 원본](../../src/content/modules/c-pointers/c-pointer-array.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-pointer-array.ts)

**학습 목표:** 포인터에 정수를 더해 배열과 문자열을 훑고, 배열과 포인터가 같은 점과 다른 점을 구별한다.

**쓰이는 곳:** C의 문자열 함수는 찾은 자리를 포인터로 돌려주고, 배열을 받는 함수는 실제로 포인터를 받는다. 덧셈 한 번에 몇 바이트를 움직이는지 알아야 끝을 넘지 않는다.

**본문 절:** 배열 이름은 첫 칸의 주소로 바뀐다 · 시작과 끝으로 범위를 나타낸다 · 문자열에서 자리를 옮긴다 · 배열과 포인터는 다르다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 시작과 끝으로 넘긴 범위 (C)
- `ex2` 앞뒤의 빈칸 떼기 (C)

**브라우저 실험 · 자료형에 따라 달라지는 덧셈**

1. 자료형을 `int`로 두고 `i`를 0에서 4까지 옮기며 `p + i`의 주소가 얼마씩 커지는지 적으십시오.
2. `char`와 `double`로 바꾸어 같은 `i`에서 주소가 어떻게 달라지는지 비교하십시오.
3. `i`를 5와 6, −1로 옮겨 읽을 수 있는 자리와 없는 자리를 확인하십시오.

**서술형**

- `d1` `strchr(path, '/')`가 돌려준 포인터를 확인하지 않고 `+ 1` 하면 생기는 문제를 설명하고, `/` 다음의 글을 출력하는 코드를 쓰라. `/`가 없으면 전체를 출력한다.

**참고 자료**

- [Microsoft Learn · 포인터 산술 연산](https://learn.microsoft.com/ko-kr/cpp/c-language/pointer-arithmetic) — 포인터 덧셈과 뺄셈의 규칙
- [Beej's Guide to C Programming · Pointers II (영문)](https://beej.us/guide/bgc/html/split/pointers2.html) — 포인터 산술과 배열과의 관계 (영문)
- [Beej's Guide to C Programming · Arrays (영문)](https://beej.us/guide/bgc/html/split/arrays.html) — 배열이 포인터로 바뀌는 자리 (영문)

<a id="lesson-c-out-parameters"></a>

### 3. 함수로 여러 값 돌려주기

핵심 · 40분 · [본문 원본](../../src/content/modules/c-pointers/c-out-parameters.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-out-parameters.ts)

**학습 목표:** 결과를 쓸 자리의 주소를 받아 여러 값을 돌려주고, 성공했는지를 반환값으로 알리는 함수를 만든다.

**쓰이는 곳:** C의 함수는 값을 하나만 돌려준다. scanf는 몇 개를 읽었는지를 돌려주고, 읽은 값은 넘겨받은 자리에 쓴다. 이 방식을 익히면 여러 값을 돌려주면서 실패도 놓치지 않는 함수를 만들 수 있다.

**본문 절:** 결과를 쓸 자리를 받는다 · 지킬 약속을 정한다 · 배열은 이미 주소다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 최솟값과 최댓값을 한 번에 (C)
- `ex2` 설정 한 줄 나누기 (C)

**서술형**

- `d1` 나이를 읽는 함수가 실패하면 −1을 돌려주는 방식과, 성공 여부를 돌려주고 나이는 주소로 쓰는 방식을 비교하라. 기온을 읽는 함수라면 어느 쪽을 쓸지 까닭과 함께 쓰라.

**참고 자료**

- [SEI CERT · ERR33-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/ERR33-C.+Detect+and+handle+standard+library+errors) — 함수가 알린 실패를 확인하는 규칙 (영문)
- [Beej's Guide to C Programming · Pointers (영문)](https://beej.us/guide/bgc/html/split/pointers.html) — 함수에 주소를 넘기는 예 (영문)
- [Microsoft Learn · C 함수](https://learn.microsoft.com/ko-kr/cpp/c-language/functions-c) — 매개변수와 반환값의 규칙

## 보충 레슨

<a id="lesson-c-function-pointers"></a>

### 4. 함수 포인터와 콜백

보충 · 35분 · [본문 원본](../../src/content/modules/c-pointers/c-function-pointers.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-function-pointers.ts)

**학습 목표:** 함수를 변수와 매개변수에 담아 동작을 바꾸고, 표준 정렬 함수 qsort에 비교 함수를 넘긴다.

**쓰이는 곳:** 정렬하는 방법은 같아도 무엇을 기준으로 삼을지는 그때그때 다르다. 바뀌는 부분만 함수로 넘기면 나머지 코드를 다시 쓰지 않아도 된다.

**본문 절:** 함수에도 주소가 있다 · 동작을 넘겨받는 함수 · qsort에 비교 방법을 알려 준다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 조건에 맞는 것만 남기기 (C)
- `ex2` 두 기준으로 정렬하기 (C)

**서술형**

- `d1` `int (*f)(int)`와 `int *f(int)`의 차이를 설명하고, `f`에 함수 `int square(int n)`을 넣어 부르는 두 줄을 쓰라.

**참고 자료**

- [Microsoft Learn · qsort](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/qsort) — 비교 함수의 규칙과 예제
- [POSIX · qsort (영문)](https://pubs.opengroup.org/onlinepubs/9799919799/functions/qsort.html) — 표준이 정한 동작 (영문)
- [Beej's Guide to C Programming · Pointers III (영문)](https://beej.us/guide/bgc/html/split/pointers-iii-pointers-to-pointers-and-more.html) — 함수 포인터와 이중 포인터 (영문)

<a id="lesson-c-double-pointers"></a>

### 5. 이중 포인터와 문자열 배열

보충 · 40분 · [본문 원본](../../src/content/modules/c-pointers/c-double-pointers.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-double-pointers.ts)

**학습 목표:** 문자열을 가리키는 포인터 배열과 실행 인자 argv를 다루고, 함수가 호출한 쪽의 포인터를 옮기게 한다.

**쓰이는 곳:** 터미널에서 실행하는 프로그램은 파일 이름과 옵션을 argv로 받는다. 글을 조금씩 읽어 나가는 함수나 목록의 맨 앞을 바꾸는 함수도 포인터의 주소를 받는다.

**본문 절:** 문자열을 가리키는 포인터 배열 · 실행 인자 argv · 포인터를 가리키는 포인터

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 실행 인자로 받은 수 더하기 (C)
- `ex2` 낱말을 하나씩 꺼내기 (C)

**서술형**

- `d1` `void first_word(const char *start) { start = "hello"; }`를 부른 뒤에도 호출한 쪽의 포인터가 바뀌지 않는다. 까닭을 설명하고, 바뀌도록 선언·본문·부르는 코드를 고쳐 쓰라.

**참고 자료**

- [Microsoft Learn · main의 인자](https://learn.microsoft.com/ko-kr/cpp/c-language/argument-description) — argc와 argv의 뜻
- [Beej's Guide to C Programming · The Outside Environment (영문)](https://beej.us/guide/bgc/html/split/the-outside-environment.html) — 실행 인자와 종료 코드 (영문)
- [Beej's Guide to C Programming · Pointers III (영문)](https://beej.us/guide/bgc/html/split/pointers-iii-pointers-to-pointers-and-more.html) — 포인터를 가리키는 포인터 (영문)

## 백지 복습

1. p, *p, &p가 각각 무엇인지 변수 a와 포인터 p를 상자로 그려 설명한다.
2. 쓰면 안 되는 포인터 세 가지와 생기는 까닭을 적는다.
3. int 배열에서 p + 1이 주소를 얼마나 옮기는지, 끝 다음 자리를 어디에 쓰는지 설명한다.
4. 함수로 결과 두 개와 성공 여부를 돌려주는 선언과 부르는 코드를 적는다.
5. 함수의 매개변수에 적은 int a[]와 지역 변수 int a[10]의 차이를 말한다.
