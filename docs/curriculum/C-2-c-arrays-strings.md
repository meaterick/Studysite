<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# C-2 배열과 문자열

[전체 목차](README.md) · 트랙 C C 언어 · [모듈 원본](../../src/content/modules/c-arrays-strings/index.ts)

같은 종류의 값 여러 개를 한 이름으로 묶어 저장하는 배열과, 문자를 배열에 저장하는 문자열을 다룬다. 문자열을 입력받아 비교하고 이어 붙이며, 정해 둔 저장 공간을 넘지 않게 처리하는 방법을 익힌다.

## 목표 문제

주소록 프로그램에 새 이름을 입력했더니 다른 사람의 전화번호가 바뀌었다. 이름을 저장할 공간을 10바이트로 정해 두었는데 그보다 긴 이름이 입력되어, 바로 뒤의 메모리에 있던 전화번호가 이름의 뒷부분으로 바뀐 것이다. C는 저장할 내용이 공간보다 긴지 자동으로 검사하지 않는다. 이 모듈에서는 정해 둔 공간 안에서만 값을 읽고 저장하는 방법과, 공간이 모자라거나 입력이 잘못되었을 때 이를 확인하는 방법을 배운다.

## 학습 목표

- 배열의 모든 원소를 범위 안에서 차례로 확인하며 합계, 최댓값, 개수를 구한다.
- 문자열을 저장하는 데 필요한 바이트 수를 계산하고, 널 문자를 만날 때까지 문자를 차례로 확인한다.
- strcmp로 문자열을 비교하고, snprintf로 문자열을 만들면서 뒷부분이 잘렸는지 확인한다.
- fgets로 한 줄을 읽고 strtol로 정수로 변환하면서 잘못된 입력을 찾아낸다.
- 2차원 배열에서 한 원소의 주변 원소를 확인할 때 배열의 범위를 벗어나지 않게 한다.

## 완료 점검

‘이름 개수’ 형식의 줄을 입력이 끝날 때까지 읽어, 형식이 틀린 줄은 줄 번호를 출력하고 올바른 줄에 있는 개수만 더하는 프로그램을 만들었다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [배열](#lesson-c-arrays) | 핵심 | 50분 | — |
| 2 | [문자열과 널 문자](#lesson-c-strings) | 핵심 | 45분 | — |
| 3 | [문자열 비교하고 이어 붙이기](#lesson-c-string-functions) | 핵심 | 55분 | — |
| 4 | [한 줄 입력과 검사](#lesson-c-line-input) | 핵심 | 45분 | — |
| 5 | [2차원 배열](#lesson-c-2d-arrays) | 보충 | 45분 | — |

## 핵심 레슨

<a id="lesson-c-arrays"></a>

### 1. 배열

핵심 · 50분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-arrays.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-arrays.ts)

**학습 목표:** 자료형이 같은 여러 값을 배열 하나에 저장하고, 범위를 벗어나지 않는 반복문으로 합계·최댓값·개수를 구한다.

**쓰이는 곳:** 학생 100명의 점수를 변수 100개에 나누어 저장하면, 합계를 구하는 식에도 변수 이름 100개를 모두 써야 한다. 배열을 사용하면 여러 값에 이름 하나를 붙이고 번호로 구분하므로, 반복문 하나로 모든 값을 처리할 수 있다. 다만 C는 그 번호가 올바른지 검사하지 않는다. 없는 번호에 값을 저장하면 다른 변수의 값이 바뀔 수 있으며, 이런 오류는 오래전부터 보안 사고의 흔한 원인이었다.

**본문 절:** 배열과 인덱스 · 최댓값과 개수를 구한다 · 배열의 초기화와 원소의 개수 · 범위를 벗어난 접근 · 배열을 함수에 전달한다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 기온 기록에서 값 찾기 (C)
- `ex2` 점수를 구간별로 세기 (C)

**서술형**

- `d1` 배열의 평균을 구하는 함수를 `int average(int values[]) { int n = sizeof(values) / sizeof(values[0]); … }`로 작성했다. 원소가 10개인 배열을 전달했더니 `n`이 10이 되지 않아 평균이 틀렸다. 이유를 설명하고, 함수의 첫 줄 `int average(int values[])`를 올바르게 고쳐 쓰라.

**참고 자료**

- [Beej's Guide to C Programming · Arrays (영문)](https://beej.us/guide/bgc/html/split/arrays.html) — 배열의 선언과 초기화, 배열을 함수에 전달하는 방법 (영문)
- [AddressSanitizer · Clang documentation (영문)](https://clang.llvm.org/docs/AddressSanitizer.html) — 배열의 범위를 벗어난 접근을 실행 중에 찾는 검사 도구 (영문)
- [씹어먹는 C 언어](https://modoocode.com/231) — 배열을 다루는 강의가 있는 한국어 강좌

<a id="lesson-c-strings"></a>

### 2. 문자열과 널 문자

핵심 · 45분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-strings.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-strings.ts)

**학습 목표:** 문자열이 널 문자 '\0'으로 끝나는 char 배열이라는 점을 이용해 문자를 세고 바꾸며, 문자열을 저장할 배열의 크기를 정한다.

**쓰이는 곳:** 이름이나 주소를 저장하려면 문자 여러 개를 한 번에 다루어야 한다. C에는 문자열만을 위한 자료형이 없으므로, 어디까지가 문자열인지를 프로그램이 직접 표시하고 저장할 공간도 직접 정해야 한다. 이 표시가 빠지거나 공간이 모자라면 관계없는 메모리의 내용이 출력되거나 다른 값이 바뀐다.

**본문 절:** 문자열은 널 문자로 끝나는 char 배열이다 · 널 문자를 만날 때까지 반복한다 · 문자의 종류를 확인하고 바꾼다 · 단어 하나를 입력받는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 비밀번호 규칙 확인하기 (C)
- `ex2` 전화번호에서 숫자만 남기기 (C)

**서술형**

- `d1` `char copy[5];`로 선언한 배열에 `"hello"`의 문자 다섯 개를 하나씩 복사했다. 이 배열을 `%s`로 출력하자 오류가 발생했다. 무엇이 모자란지 설명하고, 필요한 배열의 크기와 문자를 복사한 뒤에 할 일을 쓰라.

**참고 자료**

- [Microsoft Learn · C 문자열 리터럴](https://learn.microsoft.com/ko-kr/cpp/c-language/c-string-literals) — 큰따옴표로 작성한 문자열을 저장하는 방식
- [Beej's Guide to C Programming · Strings (영문)](https://beej.us/guide/bgc/html/split/strings.html) — 널 문자와 문자열 배열 (영문)
- [SEI CERT · STR31-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/STR31-C.+Guarantee+that+storage+for+strings+has+sufficient+space+for+character+data+and+the+null+terminator) — 문자열과 널 문자를 저장할 공간을 확보하는 규칙 (영문)

<a id="lesson-c-string-functions"></a>

### 3. 문자열 비교하고 이어 붙이기

핵심 · 55분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-string-functions.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-string-functions.ts)

**학습 목표:** strcmp로 두 문자열의 내용을 비교하고, strstr로 문자열 안에 원하는 내용이 있는지 확인한다. snprintf로 배열의 크기를 넘지 않게 문자열을 만들고, 반환값으로 문자열이 잘렸는지 판단한다.

**쓰이는 곳:** 사용자가 입력한 명령이 quit인지 확인하려면 두 문자열을 비교해야 하고, 이름과 번호로 파일 이름을 만들려면 문자열을 이어 붙여야 한다. C에서는 ==로 문자열의 내용을 비교할 수 없고, =로 문자열을 복사할 수도 없다. 또 문자열이 저장할 배열보다 길면 배열 밖의 메모리를 덮어쓸 수 있다. 이 오류는 수십 년 동안 보안 사고의 원인이었다.

**본문 절:** 비교는 strcmp로 한다 · strcpy는 배열의 크기를 확인하지 않는다 · 복사와 연결은 snprintf로 한다 · 반복문에서 이어서 저장한다 · 문자열 안에서 찾는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5 · 그림 1

**실습**

- `ex1` 문자열 명령을 번호로 바꾸기 (C)
- `ex2` 단어를 쉼표로 연결하기 (C)

**브라우저 실험 · 저장할 배열의 크기와 복사 결과**

1. 복사할 문자열을 `hello`로, 배열의 크기를 5로 설정하고 `strcpy`와 `snprintf`의 결과를 비교하십시오.
2. 배열의 크기를 1씩 늘려 `strcpy`가 배열 밖에 쓰지 않는 가장 작은 크기를 찾고, 문자의 수와 비교하십시오.
3. 문자열을 `안녕`으로 바꾸고 필요한 크기를 확인하십시오. 배열의 크기를 줄이면서 `snprintf`가 문자열을 어디에서 자르는지 확인하십시오.

**서술형**

- `d1` 사용자가 `quit`을 입력하면 프로그램을 끝내려고 `if (strcmp(input, "quit")) { return 0; }`을 작성했다. 그런데 `quit`이 아닌 명령을 입력했을 때 프로그램이 끝난다. 이유를 설명하고, 조건을 올바르게 고쳐 쓰라.

**참고 자료**

- [Microsoft Learn · snprintf](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/snprintf-snprintf-snprintf-l-snwprintf-snwprintf-l) — 배열의 크기를 전달받는 출력 함수와 반환값
- [Microsoft Learn · strcpy](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/strcpy-wcscpy-mbscpy) — 크기를 확인하지 않는 복사의 주의 사항
- [Beej's Guide to C Programming · Characters and Strings II (영문)](https://beej.us/guide/bgc/html/split/characters-and-strings-ii.html) — 문자열을 처리하는 여러 함수 (영문)

<a id="lesson-c-line-input"></a>

### 4. 한 줄 입력과 검사

핵심 · 45분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-line-input.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-line-input.ts)

**학습 목표:** fgets로 한 줄을 읽고 strtol로 정수로 변환한 뒤, 숫자가 아닌 입력과 범위를 벗어난 입력을 찾아 오류로 알리는 프로그램을 작성한다.

**쓰이는 곳:** 수량을 입력하는 곳에 사용자가 "12개"나 "abc"를 입력할 수 있다. 검사하지 않은 프로그램은 "12개"를 12로, "abc"를 0으로 처리하고 계산을 계속한다. 오류 표시가 없으므로 결과가 틀렸다는 사실을 알기 어렵다. 그래서 입력을 계산에 쓰기 전에 검사해야 한다.

**본문 절:** 한 줄을 모두 읽는다 · 문자열을 정수로 변환하고 검사한다 · 여러 줄을 끝까지 읽는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 정수로 된 문자열만 변환하기 (C)
- `ex2` 장보기 목록의 수량 더하기 (C)

**서술형**

- `d1` 사용자가 yes를 입력했는지 확인하려고 `fgets(line, sizeof(line), stdin);` 다음에 `if (strcmp(line, "yes") == 0)`을 작성했다. 그런데 yes를 입력해도 조건이 참이 되지 않는다. 그 이유를 설명하고, 고치는 코드를 작성하라.

**참고 자료**

- [Microsoft Learn · fgets](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/fgets-fgetws) — 줄바꿈 문자를 함께 저장하는 규칙과 반환값
- [Microsoft Learn · strtol](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/strtol-wcstol-strtol-l-wcstol-l) — 읽기를 멈춘 위치와 범위를 벗어난 값의 처리
- [Linux manual page · strtol(3) (영문)](https://man7.org/linux/man-pages/man3/strtol.3.html) — 오류를 빠짐없이 확인하는 예제 (영문)

## 보충 레슨

<a id="lesson-c-2d-arrays"></a>

### 5. 2차원 배열

보충 · 45분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-2d-arrays.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-2d-arrays.ts)

**학습 목표:** 행과 열이 있는 자료를 2차원 배열에 저장하고, 범위를 벗어나지 않는지 확인하며 원소를 읽고, 2차원 배열을 함수에 전달한다.

**쓰이는 곳:** 극장의 좌석표, 바둑판, 흑백 이미지는 모두 가로줄과 세로줄로 이루어진 자료다. 이런 자료는 가로줄 번호와 세로줄 번호로 위치를 나타내면 다루기 쉽다. 다만 가장자리에서 바로 옆의 값을 읽으려다 자료의 범위를 벗어나는 실수가 자주 생긴다. 그래서 저장하는 방법과 함께 범위를 확인하는 방법을 배운다.

**본문 절:** 행과 열로 원소를 구분한다 · 메모리에는 행 순서로 저장된다 · 2차원 배열을 함수에 전달한다 · 여러 문자열을 저장한다 · 범위 안인지 먼저 확인한다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 매장별, 요일별 합계 (C)
- `ex2` 주변의 지뢰 세기 (C)

**서술형**

- `d1` 2차원 배열의 모든 원소를 0으로 바꾸는 함수를 `void clear(int grid[][], int rows, int cols)`로 선언했더니 컴파일되지 않는다. 그 이유를 `grid[r][c]`의 위치를 계산하는 방법과 연결해 설명하고, 고친 선언을 작성하라.

**참고 자료**

- [Microsoft Learn · 다차원 배열](https://learn.microsoft.com/ko-kr/cpp/c-language/multidimensional-arrays-c) — 행 순서로 저장되는 배열에서 원소의 위치를 계산하는 방법
- [Beej's Guide to C Programming · Arrays (영문)](https://beej.us/guide/bgc/html/split/arrays.html) — 2차원 이상의 배열과 함수에 전달하는 방법 (영문)

## 백지 복습

1. 원소가 n개인 배열에서 쓸 수 있는 인덱스의 범위를 쓰고, 범위를 벗어난 인덱스를 썼을 때 C가 어떻게 동작하는지 설명한다.
2. "banana"를 저장하는 데 필요한 바이트 수와 그 이유를 쓰고, strlen과 sizeof의 차이를 설명한다.
3. strcmp의 결과가 0일 때의 뜻과, 두 문자열이 같은지 확인하는 조건에 == 0을 쓰는 이유를 설명한다.
4. snprintf의 반환값으로 문자열의 뒷부분이 잘렸는지 확인하는 방법을 설명한다.
5. 문자열 전체가 정수로 변환되었는지 strtol로 확인할 때 필요한 조건 두 가지를 쓴다.
