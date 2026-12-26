<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# C-3 포인터

[전체 목차](README.md) · 트랙 C C 언어 · [모듈 원본](../../src/content/modules/c-pointers/index.ts)

변수가 저장된 메모리의 위치를 나타내는 번호를 주소라 하고, 주소를 저장하는 변수를 포인터라 한다. 포인터로 배열과 문자열을 처리하고, 함수 하나에서 여러 결과를 전달받는 방법을 배운다.

## 목표 문제

`"09:30"`에서 시와 분을 추출해 두 변수에 저장하는 함수 `parse_time`이 있다. 이 함수를 `parse_time("09:30", hour, minute)`으로 호출했더니 시와 분이 저장되지 않고 오류가 났다. 함수가 결과를 저장하려면 변수 `hour`와 `minute`이 메모리의 어디에 있는지 알아야 한다. 그런데 호출한 코드는 변수의 위치가 아니라 변수에 저장된 값을 전달했다.

메모리에서 변수의 위치를 나타내는 번호를 **주소**라 한다. 이 모듈에서는 변수의 이름, 주소, 저장된 값을 구분하고, 함수가 결과를 저장할 변수의 주소를 올바르게 전달하는 방법을 배운다.

## 학습 목표

- &와 *로 변수의 주소를 구하고, 그 주소에 저장된 값을 읽고 바꾼다.
- NULL, 초기화하지 않은 포인터, 이미 사라진 변수를 가리키는 포인터를 구별한다.
- 포인터에 정수를 더해 배열의 원소와 문자열의 문자를 차례로 읽고, 배열의 범위를 벗어나지 않게 한다.
- 성공 여부는 반환하고, 결과는 전달받은 주소의 변수에 저장하는 함수를 만든다.
- 두 값의 순서를 정하는 비교 함수를 정렬 함수 qsort에 전달하고, 프로그램을 실행할 때 입력한 인자를 argv에서 읽는다.

## 완료 점검

‘이름=값’ 형식의 한 줄을 나누어 이름과 값을 두 변수에 저장하고, 형식이 틀린 줄이면 아무것도 바꾸지 않는 함수를 만들었다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [주소와 포인터](#lesson-c-address-pointer) | 핵심 | 50분 | — |
| 2 | [포인터와 배열](#lesson-c-pointer-array) | 핵심 | 50분 | — |
| 3 | [함수 하나로 여러 결과 얻기](#lesson-c-out-parameters) | 핵심 | 45분 | — |
| 4 | [함수 포인터와 콜백](#lesson-c-function-pointers) | 보충 | 45분 | — |
| 5 | [이중 포인터와 문자열 배열](#lesson-c-double-pointers) | 보충 | 45분 | — |

## 핵심 레슨

<a id="lesson-c-address-pointer"></a>

### 1. 주소와 포인터

핵심 · 50분 · [본문 원본](../../src/content/modules/c-pointers/c-address-pointer.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-address-pointer.ts)

**학습 목표:** &로 변수의 메모리 주소를 구해 포인터에 저장하고, *로 그 주소에 있는 값을 읽고 바꾼다. 값을 읽거나 쓰면 안 되는 포인터 세 가지를 구별한다.

**쓰이는 곳:** 함수에 변수를 전달하면 값이 복사되므로, 함수 안에서 값을 바꾸어도 원래 변수는 그대로다. 그런데 scanf는 입력받은 값을 원래 변수에 저장한다. 변수 앞에 &를 붙여, 값 대신 변수가 있는 메모리의 위치를 전달했기 때문이다. 이 레슨에서는 같은 방법으로 호출한 쪽의 변수를 바꾸는 함수를 만들고, 잘못된 위치를 사용할 때 생기는 오류를 확인한다.

**본문 절:** 변수의 이름, 주소, 값 · 포인터에 주소를 저장하고 역참조한다 · 주소를 바꾸는 대입과 값을 바꾸는 대입 · 함수에 주소를 전달해 변수를 바꾼다 · 역참조하면 안 되는 포인터

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4 · 그림 1

**실습**

- `ex1` 주소를 전달받아 변수의 값 바꾸기 (C)
- `ex2` 찾은 원소의 주소 반환하기 (C)

**브라우저 실험 · 포인터 문장을 차례로 실행하기**

1. `p = &a;`를 실행한 다음 `*p = 7;`을 실행하십시오. 문장마다 어느 변수에 저장된 값이 바뀌는지 확인하십시오.
2. ‘처음부터’를 누른 뒤 `p = &a;`, `p = &b;`, `*p = 7;`을 차례로 실행하십시오. 7이 저장된 변수가 1번과 어떻게 다른지 비교하십시오.
3. `p = NULL;`을 실행한 다음 `*p = 7;`을 실행하고, 값이 저장되는지 확인하십시오.

**서술형**

- `d1` 함수 `void reset(int n) { n = 0; }`을 정의하고 `reset(count);`로 호출했지만 변수 `count`가 0이 되지 않았다. 그 이유를 설명하고, `count`가 0이 되도록 함수의 정의와 호출하는 문장을 고쳐 작성하라.

**참고 자료**

- [Microsoft Learn · 포인터 선언](https://learn.microsoft.com/ko-kr/cpp/c-language/pointer-declarations) — 포인터 선언의 문법
- [Beej's Guide to C Programming · Pointers (영문)](https://beej.us/guide/bgc/html/split/pointers.html) — 주소, 역참조, NULL (영문)
- [SEI CERT · EXP33-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/EXP33-C.+Do+not+read+uninitialized+memory) — 초기화하지 않은 메모리의 값을 읽지 않는 규칙 (영문)

<a id="lesson-c-pointer-array"></a>

### 2. 포인터와 배열

핵심 · 50분 · [본문 원본](../../src/content/modules/c-pointers/c-pointer-array.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-pointer-array.ts)

**학습 목표:** 포인터에 정수를 더하거나 빼서 배열의 원소와 문자열의 위치를 나타낸다. 시작과 끝 포인터로 정한 범위를 반복문으로 처리하고, 배열과 포인터의 차이를 설명한다.

**쓰이는 곳:** 이메일 주소에서 `@` 뒤의 문자열만 추출하거나 배열의 일부만 더해야 할 때가 있다. C의 문자열 검색 함수는 찾은 위치를 포인터로 반환하고, 배열을 전달받는 함수도 실제로는 첫 원소의 주소만 전달받는다. 포인터에 1을 더하면 주소가 얼마나 커지는지 알아야 원하는 위치를 읽고, 배열 밖의 메모리를 잘못 읽지 않는다.

**본문 절:** 배열 이름은 첫 원소의 주소로 변환된다 · 포인터에 1을 더하면 다음 원소의 주소가 된다 · 시작과 끝으로 범위를 나타낸다 · 문자열의 중간부터 읽는다 · 배열과 포인터는 다르다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 시작과 끝으로 전달한 범위 계산하기 (C)
- `ex2` 문자열 앞뒤의 공백 제거하기 (C)

**브라우저 실험 · 자료형에 따라 달라지는 덧셈**

1. 자료형을 `int`로 선택하고 `i`를 0부터 4까지 바꾸면서 `p + i`의 주소가 얼마씩 커지는지 기록하십시오.
2. 자료형을 `char`와 `double`로 바꾸고, `i`가 같을 때 주소가 어떻게 달라지는지 비교하십시오.
3. `i`를 5, 6, −1로 바꾸어 값을 읽을 수 있는 위치와 읽을 수 없는 위치를 확인하십시오.

**서술형**

- `d1` `path`에는 `img/logo.png`와 같은 문자열이 저장되어 있다. 이 문자열에서 첫 번째 `/` 다음의 문자열을 출력하려고 `strchr(path, '/')`를 사용한다. 반환된 포인터를 확인하지 않고 1을 더해 사용하면 어떤 문제가 생기는지 설명하라. 그리고 `/` 다음의 문자열을 출력하는 코드를 작성하라. `/`가 없으면 `path` 전체를 출력한다.

**참고 자료**

- [Microsoft Learn · 포인터 산술 연산](https://learn.microsoft.com/ko-kr/cpp/c-language/pointer-arithmetic) — 포인터 덧셈과 뺄셈의 규칙
- [Beej's Guide to C Programming · Pointers II (영문)](https://beej.us/guide/bgc/html/split/pointers2.html) — 포인터 산술과 배열과의 관계 (영문)
- [Beej's Guide to C Programming · Arrays (영문)](https://beej.us/guide/bgc/html/split/arrays.html) — 배열 이름이 포인터로 변환되는 경우 (영문)

<a id="lesson-c-out-parameters"></a>

### 3. 함수 하나로 여러 결과 얻기

핵심 · 45분 · [본문 원본](../../src/content/modules/c-pointers/c-out-parameters.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-out-parameters.ts)

**학습 목표:** 결과를 저장할 변수의 주소를 전달받아 여러 값을 저장하고, 성공 여부를 반환값으로 알리는 함수를 작성한다.

**쓰이는 곳:** C의 함수가 반환하는 값은 하나뿐이다. 그런데 몫과 나머지를 함께 구하는 함수는 결과가 두 개이고, 0으로 나누려 할 때는 계산하지 못했다는 사실도 알려야 한다. scanf는 읽은 값을 변수에 저장하고, 몇 개를 읽었는지는 따로 반환한다. 이 방식을 익히면 여러 결과를 구하면서 실패도 알리는 함수를 만들 수 있다.

**본문 절:** 결과를 저장할 주소를 전달받는다 · 성공 여부와 결과를 나누는 이유 · 함수의 사용 조건을 정한다 · 모두 확인한 뒤에 저장한다 · 결과를 배열에 저장한다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 최솟값과 최댓값 함께 구하기 (C)
- `ex2` 설정 문자열을 이름과 값으로 나누기 (C)

**서술형**

- `d1` 문자열에서 나이를 읽는 함수를 만든다. 실패하면 −1을 반환하는 방식과, 성공 여부를 반환하고 나이는 전달받은 주소에 저장하는 방식을 비교하라. 나이 대신 기온을 읽는 함수라면 어느 방식을 선택할지 이유와 함께 쓰라. 선택한 방식에서 실패했을 때 결과 변수의 값을 어떻게 할지도 정하라.

**참고 자료**

- [SEI CERT · ERR33-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/ERR33-C.+Detect+and+handle+standard+library+errors) — 표준 라이브러리 함수의 실패를 확인하는 규칙 (영문)
- [Beej's Guide to C Programming · Pointers (영문)](https://beej.us/guide/bgc/html/split/pointers.html) — 함수에 주소를 전달하는 예 (영문)
- [Microsoft Learn · C 함수](https://learn.microsoft.com/ko-kr/cpp/c-language/functions-c) — 매개변수와 반환값의 규칙

## 보충 레슨

<a id="lesson-c-function-pointers"></a>

### 4. 함수 포인터와 콜백

보충 · 45분 · [본문 원본](../../src/content/modules/c-pointers/c-function-pointers.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-function-pointers.ts)

**학습 목표:** 함수의 주소를 변수와 매개변수에 저장해 호출할 함수를 바꾸고, 표준 라이브러리의 정렬 함수 qsort에 비교 함수를 전달한다.

**쓰이는 곳:** 상품 목록은 가격이 낮은 순서로도, 이름 순서로도 정렬할 수 있다. 순서를 바꾸는 절차는 같고 두 상품을 비교하는 기준만 다르다. 기준에 해당하는 부분만 함수로 작성해 전달하면 나머지 코드를 다시 작성하지 않아도 된다.

**본문 절:** 함수에도 주소가 있다 · 함수를 전달받는 함수 · typedef로 자료형에 이름을 붙인다 · qsort에 비교 함수를 전달한다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 조건에 맞는 원소만 남기기 (C)
- `ex2` 두 기준으로 정렬하기 (C)

**서술형**

- `d1` `int (*f)(int)`와 `int *f(int)`의 차이를 설명하라. 그리고 함수 `int square(int n)`이 정의되어 있을 때, 함수 포인터 `f`에 `square`를 저장하고 `f`로 호출한 결과를 출력하는 코드 두 줄을 쓰라.

**참고 자료**

- [Microsoft Learn · qsort](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/qsort) — 비교 함수의 규칙과 예제
- [POSIX · qsort (영문)](https://pubs.opengroup.org/onlinepubs/9799919799/functions/qsort.html) — 표준이 정한 동작 (영문)
- [Beej's Guide to C Programming · Pointers III (영문)](https://beej.us/guide/bgc/html/split/pointers-iii-pointers-to-pointers-and-more.html) — 함수 포인터와 이중 포인터 (영문)

<a id="lesson-c-double-pointers"></a>

### 5. 이중 포인터와 문자열 배열

보충 · 45분 · [본문 원본](../../src/content/modules/c-pointers/c-double-pointers.ts) · [실습 원본](../../src/content/modules/c-pointers/labs/c-double-pointers.ts)

**학습 목표:** 문자열을 가리키는 포인터의 배열과 명령줄 인자를 사용하고, 이중 포인터로 호출한 쪽의 포인터를 바꾸는 함수를 작성한다.

**쓰이는 곳:** 파일을 복사하는 프로그램은 원본과 사본의 파일 이름을 알아야 한다. 터미널에서는 이런 값을 프로그램 이름 뒤에 입력해 실행하므로, 프로그램이 여러 문자열을 전달받는 방법이 필요하다. 문자열을 앞에서부터 조금씩 읽는 함수는 어디까지 읽었는지도 알려야 한다. 앞의 경우에는 문자열을 가리키는 포인터의 배열을, 뒤의 경우에는 포인터의 주소를 저장하는 포인터를 사용한다.

**본문 절:** 문자열을 가리키는 포인터 배열 · 명령줄 인자와 argv · 포인터의 주소를 저장하는 포인터 · 호출한 쪽의 포인터를 바꾸는 함수

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 명령줄 인자로 전달받은 수 더하기 (C)
- `ex2` 문자열에서 단어를 하나씩 읽기 (C)

**서술형**

- `d1` 함수 `void first_word(const char *start) { start = "hello"; }`를 `first_word(text);`로 호출했지만 포인터 변수 `text`가 바뀌지 않았다. 그 이유를 설명하라. 그리고 `text`가 `"hello"`를 가리키도록 함수의 매개변수와 본문, 호출하는 코드를 고쳐 쓰라.

**참고 자료**

- [Microsoft Learn · main의 인자](https://learn.microsoft.com/ko-kr/cpp/c-language/argument-description) — argc와 argv의 뜻
- [Beej's Guide to C Programming · The Outside Environment (영문)](https://beej.us/guide/bgc/html/split/the-outside-environment.html) — 명령줄 인자와 종료 코드 (영문)
- [Beej's Guide to C Programming · Pointers III (영문)](https://beej.us/guide/bgc/html/split/pointers-iii-pointers-to-pointers-and-more.html) — 이중 포인터의 뜻과 예 (영문)

## 백지 복습

1. int a = 5; int *p = &a;일 때 a와 p의 이름, 주소, 저장된 값을 표로 나타내고 p, *p, &p가 각각 무엇인지 설명한다.
2. 사용하면 안 되는 포인터 세 가지를 쓰고, 각각 어떤 경우에 생기는지 설명한다.
3. int 배열을 가리키는 포인터 p에서 p + 1의 주소가 몇 바이트 커지는지, 마지막 원소의 다음 위치를 어디에 쓰는지 설명한다.
4. 결과 두 개와 성공 여부를 전달하는 함수의 선언과 그 함수를 호출하는 코드를 작성한다.
5. 함수의 매개변수에 작성한 int a[]와 지역 변수 int a[10]의 차이를 설명한다.
