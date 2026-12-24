<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# C-6 프로그램 만들기

[전체 목차](README.md) · 트랙 C C 언어 · [모듈 원본](../../src/content/modules/c-programs/index.ts)

코드를 여러 파일로 나누고 파일에 자료를 저장한다. 오류를 처리하고 테스트하는 방법과 비트 연산, 정의되지 않은 동작, 캐시를 배운다.

## 목표 문제

가계부 프로그램을 만든다. 명령을 받아 지출을 더하고, 종류마다 합계를 내고, 끄기 전에 파일에 저장한다. 코드가 300줄을 넘자 한 파일에서 고칠 곳을 찾기 어려워졌고, 저장 파일이 망가졌을 때 프로그램이 조용히 빈 목록을 보여 주었다.

파일을 어떻게 나누고, 잘못된 자료를 어떻게 알리고, 고친 뒤 다른 곳이 망가지지 않았는지 어떻게 확인할까?

## 학습 목표

- 프로그램을 헤더와 소스 파일로 나누고, 다른 파일에 보일 것과 감출 것을 정한다.
- 파일을 한 줄씩 읽어 검사하고, 목적에 맞는 모드로 저장한다.
- 실패한 까닭을 구분해 돌려주고, 어느 길로 끝나도 파일과 메모리를 정리한다.
- 경계값을 골라 표로 된 테스트를 만들고, 실패한 경우를 줄여 원인을 찾는다.
- 작은 프로그램을 여러 파일로 설계하고 완성한다.

## 완료 점검

한 파일로 된 프로그램을 헤더와 소스로 나누고, 파일 읽기의 실패를 네 가지로 구분하며, 경계값 테스트를 만들 수 있다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [여러 파일과 헤더](#lesson-c-headers-files) | 핵심 | 35분 | — |
| 2 | [파일 입출력](#lesson-c-file-io) | 핵심 | 35분 | — |
| 3 | [오류 처리](#lesson-c-error-handling) | 핵심 | 40분 | — |
| 4 | [디버깅과 테스트](#lesson-c-debugging-tests) | 핵심 | 40분 | — |
| 5 | [전처리기와 비트 연산](#lesson-c-preprocessor-bits) | 보충 | 35분 | — |
| 6 | [정의되지 않은 동작](#lesson-c-undefined-behavior) | 심화 | 35분 | — |
| 7 | [캐시와 성능](#lesson-c-cache-performance) | 심화 | 35분 | — |

## 핵심 레슨

<a id="lesson-c-headers-files"></a>

### 1. 여러 파일과 헤더

핵심 · 35분 · [본문 원본](../../src/content/modules/c-programs/c-headers-files.ts) · [실습 원본](../../src/content/modules/c-programs/labs/c-headers-files.ts)

**학습 목표:** 프로그램을 헤더와 소스 파일로 나누고, 헤더에 둘 것과 감출 것을 구분하며, 연결 오류의 원인을 찾는다.

**쓰이는 곳:** 수천 줄이 한 파일에 있으면 고칠 곳을 찾기 어렵고, 한 줄만 바꾸어도 모두 다시 컴파일해야 한다. 기능마다 파일을 나누면 각각 따로 읽고 시험하고 다시 쓸 수 있다. 라이브러리를 쓰는 일도 남이 나누어 둔 파일을 쓰는 일이다.

**본문 절:** 헤더에는 약속만 적는다 · 무엇을 어디에 둘까 · 가드가 필요한 까닭 · 정의를 헤더에 두면

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 빠진 헤더 만들기 (C)
- `ex2` 겹친 정의 풀기 (C)

**서술형**

- `d1` “선언만 있고 정의가 없는 오류”와 “정의가 두 개인 오류”가 각각 어느 단계에서 나는지, 그리고 자주 생기는 원인을 하나씩 쓰라.

**참고 자료**

- [Beej's Guide to C Programming · Multifile Projects (영문)](https://beej.us/guide/bgc/html/split/multifile-projects.html) — 헤더, 가드, static과 extern (영문)
- [Microsoft Learn · C 전처리기 참조](https://learn.microsoft.com/ko-kr/cpp/preprocessor/preprocessor) — #include와 #ifndef의 동작
- [GCC · Overall Options (영문)](https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html) — -c와 -o로 단계를 나누어 컴파일하기 (영문)

<a id="lesson-c-file-io"></a>

### 2. 파일 입출력

핵심 · 35분 · [본문 원본](../../src/content/modules/c-programs/c-file-io.ts) · [실습 원본](../../src/content/modules/c-programs/labs/c-file-io.ts)

**학습 목표:** 파일을 열고 확인하고 닫으며, 한 줄씩 읽어 검사하고, 목적에 맞는 모드로 쓴다.

**쓰이는 곳:** 변수의 값은 프로그램이 끝나면 사라진다. 다음에 실행할 때도 남으려면 파일에 적어야 한다. 설정, 기록, 저장된 게임은 모두 파일이고, 다른 프로그램과 자료를 주고받을 때도 파일을 쓴다.

**본문 절:** 열고, 확인하고, 쓰고, 닫는다 · 모드를 고른다 · 줄마다 검사한다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 점수 파일의 평균 (C)
- `ex2` 실행한 횟수 기억하기 (C)

**서술형**

- `d1` 설정 파일의 한 줄을 바꾸는 안전한 순서를 쓰고, 처음부터 "w"로 열면 안 되는 까닭을 설명하라.

**참고 자료**

- [Microsoft Learn · fopen](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/fopen-wfopen) — 모드의 뜻과 돌려주는 값
- [Microsoft Learn · fgets](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/fgets-fgetws) — 한 줄을 읽을 때의 끝 처리
- [Beej's Guide to C Programming · File Input/Output (영문)](https://beej.us/guide/bgc/html/split/file-inputoutput.html) — 글 파일과 이진 파일 다루기 (영문)

<a id="lesson-c-error-handling"></a>

### 3. 오류 처리

핵심 · 40분 · [본문 원본](../../src/content/modules/c-programs/c-error-handling.ts) · [실습 원본](../../src/content/modules/c-programs/labs/c-error-handling.ts)

**학습 목표:** 실패한 까닭을 구분해 돌려주고, 표준 오류와 종료 코드로 알리며, 어느 길로 끝나도 파일과 메모리를 정리한다.

**쓰이는 곳:** 파일이 없거나 자료가 틀리는 일은 늘 생긴다. 이때 무엇이 잘못되었는지 알려 주고 멈추는 프로그램과, 틀린 결과를 조용히 내놓는 프로그램은 쓰임이 전혀 다르다. 자동으로 실행되는 프로그램일수록 실패를 분명하게 알려야 한다.

**본문 절:** 실패를 알리는 방법이 함수마다 다르다 · 까닭을 구분해 돌려준다 · 표준 오류와 종료 코드로 알린다 · 어느 길로 끝나도 정리한다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 실패해도 새지 않는 파일 읽기 (C)
- `ex2` 낱말이 든 줄 찾기 (C)

**서술형**

- `d1` 파일을 읽는 함수가 오류 메시지를 직접 출력하지 않고 오류의 종류를 돌려주면 좋은 점을 두 가지 쓰고, 부르는 쪽이 해야 하는 일을 쓰라.

**참고 자료**

- [Microsoft Learn · errno 상수](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/errno-constants) — errno의 값과 뜻
- [SEI CERT C · ERR33-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/ERR33-C.+Detect+and+handle+standard+library+errors) — 표준 함수마다 실패를 알리는 값 (영문)
- [Beej's Guide to C Programming · Exiting a Program (영문)](https://beej.us/guide/bgc/html/split/exiting-a-program.html) — 종료 코드와 exit (영문)

<a id="lesson-c-debugging-tests"></a>

### 4. 디버깅과 테스트

핵심 · 40분 · [본문 원본](../../src/content/modules/c-programs/c-debugging-tests.ts) · [실습 원본](../../src/content/modules/c-programs/labs/c-debugging-tests.ts)

**학습 목표:** 표로 만든 테스트와 경계값으로 오류를 드러내고, 실패한 경우를 줄여 원인을 찾으며, 고친 뒤 테스트로 남긴다.

**쓰이는 곳:** 프로그램을 처음 쓰는 시간보다 틀린 곳을 찾는 시간이 더 길 때가 많다. 짐작으로 여기저기 고치면 다른 곳이 망가진다. 틀리는 경우를 하나로 좁히는 순서를 익히면 찾는 시간이 줄고, 테스트가 있으면 다시 망가졌을 때 바로 알 수 있다.

**본문 절:** 테스트를 표로 적는다 · 경계값을 고른다 · 원인을 찾는 순서 · assert는 지켜야 할 약속을 적는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 실패한 검사에서 원인 찾기 (C)
- `ex2` 틀린 구현을 걸러 내는 테스트 (C)

**서술형**

- `d1` `price >= 50000`이면 배송비가 0원, 아니면 3000원인 함수를 시험할 값을 세 개 이상 고르고, 각각 어떤 실수를 드러내는지 쓰라.

**참고 자료**

- [Microsoft Learn · assert 매크로](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/assert-macro-assert-wassert) — assert의 동작과 NDEBUG
- [Clang · AddressSanitizer (영문)](https://clang.llvm.org/docs/AddressSanitizer.html) — 메모리 오류를 찾는 컴파일 옵션 (영문)
- [GCC · Warning Options (영문)](https://gcc.gnu.org/onlinedocs/gcc/Warning-Options.html) — -Wall과 -Wextra가 알려 주는 것 (영문)

## 보충 레슨

<a id="lesson-c-preprocessor-bits"></a>

### 5. 전처리기와 비트 연산

보충 · 35분 · [본문 원본](../../src/content/modules/c-programs/c-preprocessor-bits.ts) · [실습 원본](../../src/content/modules/c-programs/labs/c-preprocessor-bits.ts)

**학습 목표:** 매크로를 안전하게 적고 조건에 따라 코드를 넣으며, 비트 연산으로 여러 상태를 정수 하나에 담고 꺼낸다.

**쓰이는 곳:** 파일 권한, 네트워크 주소, 색, 하드웨어 레지스터는 정수의 비트마다 다른 뜻을 담는다. C로 된 라이브러리의 헤더는 매크로와 비트 플래그로 가득하므로, 읽을 줄 알아야 쓸 수 있다.

**본문 절:** 매크로는 글을 바꾸어 넣는다 · 조건에 따라 코드를 넣는다 · 비트 하나에 상태 하나 · 여러 비트를 묶어 넣고 꺼낸다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 파일 권한 읽고 바꾸기 (C)
- `ex2` 색을 묶고, 풀고, 섞기 (C)

**서술형**

- `d1` 켜고 끄는 설정 8개를 `bool` 변수 8개로 두는 방법과 정수 하나의 비트로 담는 방법을 비교하고, 비트로 담는 것이 알맞은 경우를 쓰라.

**참고 자료**

- [Microsoft Learn · C 전처리기 참조](https://learn.microsoft.com/ko-kr/cpp/preprocessor/preprocessor) — #define과 조건 컴파일
- [Microsoft Learn · C 비트 연산자](https://learn.microsoft.com/ko-kr/cpp/c-language/c-bitwise-operators) — &, |, ^의 정의와 예
- [Beej's Guide to C Programming · Bitwise Operations (영문)](https://beej.us/guide/bgc/html/split/bitwise-operations.html) — 비트 연산과 시프트 (영문)

## 심화 레슨

<a id="lesson-c-undefined-behavior"></a>

### 6. 정의되지 않은 동작

심화 · 35분 · [본문 원본](../../src/content/modules/c-programs/c-undefined-behavior.ts) · [실습 원본](../../src/content/modules/c-programs/labs/c-undefined-behavior.ts)

**학습 목표:** 정의되지 않은 동작이 무엇인지 설명하고, 컴파일러가 그것을 어떻게 이용하는지 이해하며, 계산하기 전에 확인하는 코드로 바꾼다.

**쓰이는 곳:** 최적화를 켜면 멀쩡하던 프로그램이 틀리기 시작하고, 확인하는 코드가 통째로 사라지기도 한다. 컴파일러의 잘못이 아니라 코드가 약속을 어긴 결과다. 이런 오류가 보안 문제로 이어진 일이 많다.

**본문 절:** 결과가 정해져 있지 않은 코드 · 컴파일러는 일어나지 않는다고 여긴다 · 자주 만나는 것과 피하는 법 · 계산하기 전에 확인한다

**구성:** 확인 문제 3 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 넘치지 않는 계산기 (C)
- `ex2` 정의되지 않은 동작 네 가지 고치기 (C)

**서술형**

- `d1` `if (p->size > 0 && p != NULL)`의 문제를 쓰고, 최적화한 프로그램에서 `p != NULL` 확인이 사라질 수 있는 까닭을 설명하라.

**참고 자료**

- [LLVM Blog · What Every C Programmer Should Know About Undefined Behavior (영문)](https://blog.llvm.org/2011/05/what-every-c-programmer-should-know.html) — 컴파일러가 정의되지 않은 동작을 이용하는 까닭 (영문)
- [SEI CERT C · INT32-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/INT32-C.+Ensure+that+operations+on+signed+integers+do+not+result+in+overflow) — 연산마다 넘침을 미리 확인하는 식 (영문)
- [ISO/IEC 9899 · C23 최종 초안 N3220 (영문)](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf) — 부록 J.2가 정의되지 않은 동작의 목록이다 (영문)

<a id="lesson-c-cache-performance"></a>

### 7. 캐시와 성능

심화 · 35분 · [본문 원본](../../src/content/modules/c-programs/c-cache-performance.ts) · [실습 원본](../../src/content/modules/c-programs/labs/c-cache-performance.ts)

**학습 목표:** 캐시가 메모리를 줄 단위로 가져오는 방식을 설명하고, 배열을 훑는 순서와 자료의 배치를 바꾸어 메모리에서 가져오는 횟수를 줄인다.

**쓰이는 곳:** 계산하는 횟수가 같아도 메모리를 읽는 순서에 따라 실행 시간이 몇 배, 때로는 수십 배 달라진다. 게임, 영상 처리, 행렬 계산처럼 큰 자료를 다루는 프로그램은 알고리즘 다음으로 메모리 배치를 살핀다.

**본문 절:** 메모리는 CPU보다 훨씬 느리다 · 한 번에 한 줄을 가져온다 · 실제로 재면 · 함께 쓰는 값을 가까이 둔다

**구성:** 확인 문제 3 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 작은 캐시 만들기 (C)
- `ex2` 메모리에 덜 가는 순서로 바꾸기 (C)

**브라우저 실험 · 훑는 순서와 캐시의 크기**

1. $8 \times 8$, 4줄에서 두 순서의 "메모리에서 가져온 횟수"를 비교하십시오.
2. 열을 따라 훑으면서 캐시에 담기는 줄을 8줄로 늘리고, 횟수가 왜 달라졌는지 설명하십시오.
3. 배열을 $16 \times 16$으로 키운 뒤, 열을 따라 훑을 때 횟수가 줄려면 몇 줄이 필요한지 찾으십시오.

**서술형**

- `d1` 행렬 곱 `out[i][j] += a[i][k] * b[k][j]`에서 반복을 i-j-k 순서로 둘 때와 i-k-j 순서로 둘 때, 가장 안쪽 반복이 `b`를 읽는 방향을 비교하고 어느 쪽이 유리한지 쓰라.

**참고 자료**

- [Ulrich Drepper · What Every Programmer Should Know About Memory (영문)](https://people.freebsd.org/~lstewart/articles/cpumemory.pdf) — 3.2절에 접근 시간 표, 6장에 배열의 순서를 바꾸는 예가 있다 (영문)
- [CS:APP · 컴퓨터 시스템 교재 홈페이지 (영문)](https://csapp.cs.cmu.edu/) — 메모리 계층을 다루는 장과 캐시 실습 (영문)

## 백지 복습

1. 헤더에 적어도 되는 것과 적으면 안 되는 것을 두 가지씩 쓰고, 정의를 헤더에 두면 어느 단계에서 무슨 오류가 나는지 쓰라.
2. `"r"`, `"w"`, `"a"` 모드가 파일이 있을 때와 없을 때 각각 어떻게 동작하는지 쓰라.
3. 표준 출력과 표준 오류를 나누는 까닭, 종료 코드가 쓰이는 곳을 쓰라.
4. `score >= 60`이면 합격인 함수를 시험할 값을 고르고, 그 값이 드러내는 실수를 쓰라.
5. 자원을 여러 개 얻는 함수에서 정리 코드를 한곳에 모으는 방법과, 처음에 `NULL`을 넣어 두는 까닭을 쓰라.

## 과제: 명령줄 가계부

저장 키 `c-ledger` · 자기 점검 · [과제 원본](../../src/content/modules/c-programs/assignment.ts)

글, 구조체, 동적 배열, 정렬, 파일, 오류 처리를 묶어 가계부 프로그램을 만듭니다. 파일은 다섯 개이고, 모두 함께 컴파일되어 한 프로그램이 됩니다.

`main.c`는 `add`, `list`, `sum`, `quit` 명령을 이미 처리합니다. 입력 칸에 명령을 적고 **실행**을 누르면, 지금까지 만든 함수가 프로그램에서 하는 일을 볼 수 있습니다. 프로그램이 저장한 파일은 다음 실행에도 남습니다.

**핵심** 단계 세 개(지출 한 건, 장부, 파일)를 완료하면 쓸 수 있는 가계부가 됩니다. **보충** 단계에서 명령을 더하고, 망가진 파일을 덮어쓰지 않게 고치고, 설계를 설명합니다.

### 요구사항

- 한 줄을 날짜, 종류, 금액, 메모로 나누고, 잘못된 줄은 어디가 잘못되었는지 구분한다.
- 지출이 몇 건이든 담을 수 있고, 메모리가 모자라도 이미 적은 지출을 잃지 않는다.
- 종류마다의 합계를 큰 것부터 보여 준다.
- 저장한 파일을 다시 읽으면 똑같은 장부가 되고, 망가진 파일은 덮어쓰지 않는다.
- 경고 없이 컴파일되고, 메모리와 열린 파일을 남기지 않는다.
- 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| 지출 한 건 | 핵심 | 코드 `ledger-h`, 코드 `record-c` |
| 장부 | 핵심 | 코드 `ledger-c` |
| 파일에 저장하고 불러오기 | 핵심 | 코드 `storage-c` |
| 명령을 더하고 설계 설명하기 | 보충 | 코드 `main-c`, 답안 `commands-answer`(최소 250자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| 지출 한 건 | 네 부분을 버퍼를 넘지 않게 나누고 까닭을 구분하며, 쓴 줄을 다시 읽으면 같은 지출이 된다. |
| 장부 | 배열을 늘리다 실패해도 지출을 잃지 않고, 합계를 옳은 순서로 돌려주며, 해제할 책임이 분명하다. |
| 파일 | 성공했을 때만 장부를 바꾸고, 어느 길로 끝나도 파일을 닫고 메모리를 해제한다. |
| 명령 | 명령을 더해도 기존 출력이 그대로이고, 실패를 표준 오류와 종료 코드로 알리며, 망가진 파일을 덮어쓰지 않는다. |
| 설계 설명 | 해제할 책임, 장부와 파일을 지킨 줄, 비교 횟수와 줄이는 방법을 자기 코드에 기대어 구체적으로 쓴다. |

### 자동 테스트

- `record`: parse_record: 한 줄을 네 부분으로 나눈다
- `record`: parse_record: 잘못된 까닭을 구분하고 out을 그대로 둔다
- `record`: print_record: 다시 읽을 수 있는 한 줄을 쓴다
- `ledger`: ledger_add, ledger_free: 늘어나도 잃지 않는다
- `ledger`: ledger_remove: 지우고 당긴다
- `ledger`: ledger_totals: 종류마다 더해 큰 것부터 돌려준다
- `storage`: ledger_save: 한 건에 한 줄씩 쓴다
- `storage`: ledger_load: 파일의 내용으로 장부를 바꾼다
- `storage`: ledger_load: 실패하면 장부를 그대로 둔다
- `commands`: remove와 month
- `commands`: 망가진 파일을 덮어쓰지 않는다

### 선택 심화 문제

- `ch1` 따옴표가 든 CSV 한 줄 나누기
- `ch2` 작은 메모리 할당기
