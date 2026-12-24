<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# C-2 배열과 문자열

[전체 목차](README.md) · 트랙 C C 언어 · [모듈 원본](../../src/content/modules/c-arrays-strings/index.ts)

값 여러 개를 배열에 담아 반복으로 다루고, 끝 표시가 있는 char 배열로 글을 읽고 비교하고 이어 붙입니다. 배열을 벗어나지 않는 습관과 잘못된 입력을 걸러 내는 방법을 함께 익힙니다.

## 목표 문제

주소록 프로그램에 이름을 적었더니 다른 사람의 전화번호가 바뀌었다. 이름을 10바이트 배열에 담도록 해 두었는데 긴 이름이 들어와 바로 뒤에 있던 전화번호를 덮어쓴 것이다. 이 모듈은 배열과 문자열을 벗어나지 않게 다루고, 자리가 모자라거나 입력이 틀렸을 때 알아차리는 방법을 다룬다.

## 학습 목표

- 배열의 모든 칸을 범위 안에서 돌며 합계·최댓값·개수를 구한다.
- 문자열에 필요한 바이트 수를 계산하고 끝 표시까지 글자를 따라간다.
- strcmp로 비교하고, snprintf로 글을 만들며 잘렸는지 확인한다.
- fgets와 strtol로 한 줄을 읽고 틀린 입력을 가려낸다.
- 2차원 배열의 가장자리를 확인하며 둘레의 칸을 다룬다.

## 완료 점검

‘이름 개수’가 적힌 줄을 끝까지 읽어, 틀린 줄은 번호로 알리고 옳은 줄만 더하는 프로그램을 만들었다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [배열](#lesson-c-arrays) | 핵심 | 40분 | — |
| 2 | [문자열과 널 문자](#lesson-c-strings) | 핵심 | 40분 | — |
| 3 | [문자열 비교하고 이어 붙이기](#lesson-c-string-functions) | 핵심 | 45분 | — |
| 4 | [한 줄 입력과 검사](#lesson-c-line-input) | 핵심 | 40분 | — |
| 5 | [2차원 배열](#lesson-c-2d-arrays) | 보충 | 35분 | — |

## 핵심 레슨

<a id="lesson-c-arrays"></a>

### 1. 배열

핵심 · 40분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-arrays.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-arrays.ts)

**학습 목표:** 같은 종류의 값을 배열에 담고, 범위를 벗어나지 않는 반복으로 합계·최댓값·개수를 구한다.

**쓰이는 곳:** 점수 100개를 변수 100개에 담을 수는 없다. 배열은 값을 번호로 다루게 해 주지만, C는 번호가 맞는지 확인하지 않는다. 한 칸 벗어난 접근이 다른 변수를 바꾸는 일은 오래된 보안 사고의 흔한 원인이다.

**본문 절:** 번호가 붙은 칸 · 크기와 처음 값 · 범위를 벗어나면 · 함수에 배열을 넘긴다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 기온 기록에서 값 찾기 (C)
- `ex2` 점수 분포 세기 (C)

**서술형**

- `d1` `int average(int values[]) { int n = sizeof(values) / sizeof(values[0]); … }`가 원소 10개의 평균을 틀리게 구한다. 까닭을 설명하고 함수의 첫 줄을 고쳐 쓰라.

**참고 자료**

- [Beej's Guide to C Programming · Arrays (영문)](https://beej.us/guide/bgc/html/split/arrays.html) — 배열의 선언, 처음 값, 함수에 넘기기 (영문)
- [AddressSanitizer · Clang documentation (영문)](https://clang.llvm.org/docs/AddressSanitizer.html) — 범위를 벗어난 접근을 찾아 주는 검사 (영문)
- [씹어먹는 C 언어](https://modoocode.com/231) — 배열을 다루는 강의가 있는 한국어 강좌

<a id="lesson-c-strings"></a>

### 2. 문자열과 널 문자

핵심 · 40분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-strings.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-strings.ts)

**학습 목표:** 문자열이 '\0'으로 끝나는 char 배열임을 이용해 글자를 세고 바꾸며, 담을 배열의 크기를 정한다.

**쓰이는 곳:** C에는 문자열 자료형이 따로 없다. 글이 끝나는 자리를 배열 안에 표시해 둘 뿐이라, 표시가 빠지거나 자리가 모자라면 프로그램이 배열 밖의 메모리까지 글자로 읽는다.

**본문 절:** 끝을 표시한 char 배열 · 끝까지 도는 반복 · 글자의 종류를 알아본다 · 낱말 하나를 읽는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 비밀번호 규칙 확인하기 (C)
- `ex2` 전화번호에서 숫자만 남기기 (C)

**서술형**

- `d1` `char copy[5];`에 `"hello"`를 한 글자씩 복사했더니 출력할 때 오류가 났다. 무엇이 모자란지 설명하고, 배열의 크기와 복사한 뒤에 할 일을 쓰라.

**참고 자료**

- [Microsoft Learn · C 문자열 리터럴](https://learn.microsoft.com/ko-kr/cpp/c-language/c-string-literals) — 따옴표로 적은 문자열의 저장 방식
- [Beej's Guide to C Programming · Strings (영문)](https://beej.us/guide/bgc/html/split/strings.html) — 끝 표시와 문자열 배열 (영문)
- [SEI CERT · STR31-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/STR31-C.+Guarantee+that+storage+for+strings+has+sufficient+space+for+character+data+and+the+null+terminator) — 문자열과 끝 표시를 담을 자리를 보장하는 규칙 (영문)

<a id="lesson-c-string-functions"></a>

### 3. 문자열 비교하고 이어 붙이기

핵심 · 45분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-string-functions.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-string-functions.ts)

**학습 목표:** strcmp로 비교하고 strstr로 찾으며, snprintf로 배열을 넘지 않게 글을 만들고 잘렸는지 확인한다.

**쓰이는 곳:** 문자열을 =로 복사하거나 ==로 비교하는 습관은 C에서 통하지 않는다. 복사할 때 받을 배열의 크기를 확인하지 않는 strcpy는 수십 년 동안 보안 사고의 원인이었다.

**본문 절:** 비교는 strcmp로 한다 · 복사와 이어 붙이기는 snprintf로 한다 · 여러 번 이어 붙인다 · 찾기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4 · 그림 1

**실습**

- `ex1` 명령어 알아보기 (C)
- `ex2` 낱말 이어 붙이기 (C)

**브라우저 실험 · 받을 배열의 크기와 복사 결과**

1. 글을 `hello`로, 배열의 크기를 5로 두고 `strcpy`와 `snprintf`의 결과를 비교하십시오.
2. 크기를 하나씩 늘려 `strcpy`가 배열을 넘지 않는 가장 작은 크기를 찾고, 글자 수와 비교하십시오.
3. 글을 `안녕`으로 바꾸고 필요한 크기를 확인하십시오. `snprintf`의 크기를 줄여 글자가 어디에서 잘리는지 보십시오.

**서술형**

- `d1` `if (strcmp(input, "quit")) { return 0; }`가 `quit`이 아닌 명령에서 프로그램을 끝낸다. 까닭을 설명하고 고친 조건을 쓰라.

**참고 자료**

- [Microsoft Learn · snprintf](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/snprintf-snprintf-snprintf-l-snwprintf-snwprintf-l) — 크기를 넘기는 출력 함수와 돌려주는 값
- [Microsoft Learn · strcpy](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/strcpy-wcscpy-mbscpy) — 크기를 확인하지 않는 복사의 주의 사항
- [Beej's Guide to C Programming · Characters and Strings II (영문)](https://beej.us/guide/bgc/html/split/characters-and-strings-ii.html) — 문자열을 다루는 여러 방법 (영문)

<a id="lesson-c-line-input"></a>

### 4. 한 줄 입력과 검사

핵심 · 40분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-line-input.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-line-input.ts)

**학습 목표:** fgets로 한 줄을 읽고 strtol로 끝까지 확인해, 틀린 입력을 틀렸다고 알려 주는 프로그램을 만든다.

**쓰이는 곳:** 사람이 적은 입력은 언제든 틀린다. "12개"를 12로 받아들이거나 "abc"를 0으로 받아들이면, 잘못된 값이 조용히 계산에 섞인다.

**본문 절:** 한 줄을 통째로 읽는다 · 글을 숫자로 바꾸고 끝까지 확인한다 · 여러 줄을 끝까지 읽는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 숫자만 받아들이기 (C)
- `ex2` 장보기 목록 정리하기 (C)

**서술형**

- `d1` `fgets(line, sizeof(line), stdin);` 다음에 `if (strcmp(line, "yes") == 0)`을 썼더니 yes를 입력해도 참이 되지 않는다. 까닭을 설명하고 고치는 코드를 쓰라.

**참고 자료**

- [Microsoft Learn · fgets](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/fgets-fgetws) — 줄바꿈을 함께 담는 규칙과 돌려주는 값
- [Microsoft Learn · strtol](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/strtol-wcstol-strtol-l-wcstol-l) — 멈춘 자리와 범위를 벗어난 값의 처리
- [Linux manual page · strtol(3) (영문)](https://man7.org/linux/man-pages/man3/strtol.3.html) — 오류를 빠짐없이 확인하는 예제 (영문)

## 보충 레슨

<a id="lesson-c-2d-arrays"></a>

### 5. 2차원 배열

보충 · 35분 · [본문 원본](../../src/content/modules/c-arrays-strings/c-2d-arrays.ts) · [실습 원본](../../src/content/modules/c-arrays-strings/labs/c-2d-arrays.ts)

**학습 목표:** 행과 열이 있는 자료를 2차원 배열에 담아 가장자리를 벗어나지 않게 다루고, 함수에 넘긴다.

**쓰이는 곳:** 좌석표, 게임판, 흑백 이미지는 모두 행과 열로 이루어진다. 가장자리에서 한 칸 밖을 보는 실수가 가장 흔하다.

**본문 절:** 배열의 배열 · 함수에 넘긴다 · 문자열 배열 · 가장자리를 확인한다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 매장별, 요일별 합계 (C)
- `ex2` 주변의 지뢰 세기 (C)

**서술형**

- `d1` `void clear(int grid[][], int rows, int cols)`가 컴파일되지 않는다. 까닭을 `grid[r][c]`의 자리를 계산하는 방법과 연결해 설명하고, 고친 선언을 쓰라.

**참고 자료**

- [Microsoft Learn · 다차원 배열](https://learn.microsoft.com/ko-kr/cpp/c-language/multidimensional-arrays-c) — 행 순서로 놓이는 배열의 자리 계산
- [Beej's Guide to C Programming · Arrays (영문)](https://beej.us/guide/bgc/html/split/arrays.html) — 여러 차원의 배열과 함수 (영문)

## 백지 복습

1. 배열의 칸 수가 n일 때 쓸 수 있는 번호와, 벗어났을 때 C가 하는 일을 설명한다.
2. "banana"를 담는 데 필요한 바이트 수와 까닭, strlen과 sizeof의 차이를 적는다.
3. strcmp의 결과가 0인 뜻과, 조건에 == 0을 적는 까닭을 말한다.
4. snprintf가 돌려준 값으로 글이 잘렸는지 알아내는 방법을 적는다.
5. 글이 숫자로만 되어 있는지 strtol로 확인하는 조건 두 가지를 적는다.
