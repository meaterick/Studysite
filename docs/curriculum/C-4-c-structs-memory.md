<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# C-4 구조체와 동적 메모리

[전체 목차](README.md) · 트랙 C C 언어 · [모듈 원본](../../src/content/modules/c-structs-memory/index.ts)

값을 묶어 새 자료형을 만들고, 필요한 만큼 메모리를 받아 쓰고 돌려준다.

## 목표 문제

입력이 몇 줄일지 모르는 목록을 받아 보관하는 프로그램이 있다. 배열을 100칸으로 잡으면 101번째 줄에서 넘치고, 100만 칸으로 잡으면 대부분의 실행에서 낭비다.

실행 중에 메모리를 받아 늘리면 둘 다 피할 수 있다. 대신 **얼마나 받았는지, 언제 돌려주는지**를 프로그램이 스스로 관리해야 한다. 이 모듈에서는 그 규칙과, 규칙을 어겼을 때 찾아내는 방법을 배운다.

## 학습 목표

- 관련된 값을 구조체로 묶어 배열과 함수에서 다룬다.
- malloc과 free로 필요한 만큼 메모리를 받고 한 번 해제한다.
- 길이와 용량을 가진 늘어나는 배열을 만든다.
- 연결 리스트에 넣고, 훑고, 지운다.
- 오류 메시지를 읽어 메모리 오류의 종류와 원인을 찾는다.

## 완료 점검

늘어나는 배열과 연결 리스트를 메모리 누수 없이 만들고, 메모리 오류 메시지에서 원인이 되는 줄을 찾을 수 있다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [구조체](#lesson-c-structs) | 핵심 | 40분 | — |
| 2 | [실행 중에 메모리 받기](#lesson-c-malloc-free) | 핵심 | 40분 | — |
| 3 | [늘어나는 배열](#lesson-c-dynamic-array) | 핵심 | 40분 | — |
| 4 | [연결 리스트](#lesson-c-linked-list) | 핵심 | 35분 | — |
| 5 | [메모리 오류 찾기](#lesson-c-memory-errors) | 핵심 | 35분 | — |
| 6 | [열거형과 공용체](#lesson-c-enum-union) | 보충 | 35분 | — |

## 핵심 레슨

<a id="lesson-c-structs"></a>

### 1. 구조체

핵심 · 40분 · [본문 원본](../../src/content/modules/c-structs-memory/c-structs.ts) · [실습 원본](../../src/content/modules/c-structs-memory/labs/c-structs.ts)

**학습 목표:** 관련된 값을 구조체로 묶어 배열과 함수에서 다루고, 멤버의 순서가 크기에 주는 영향을 설명한다.

**쓰이는 곳:** 상품의 이름, 가격, 개수를 배열 세 개에 따로 담으면 하나만 옮겨도 짝이 어긋난다. 구조체는 함께 다닐 값을 하나로 묶는다. 연결 리스트나 해시 테이블도 구조체로 만든다.

**본문 절:** 함께 다닐 값을 묶는다 · 포인터로 넘기면 원래 구조체를 다룬다 · 멤버 사이의 빈자리

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 장바구니 다루기 (C)
- `ex2` 기록에서 가장 빠른 사람 찾기 (C)

**브라우저 실험 · 멤버의 순서와 빈자리**

1. 멤버를 **뒤섞인 순서**로 두고, 빈 바이트가 어디에 몇 개 생기는지 적으십시오.
2. **큰 것부터** 놓는 순서로 바꾸어 전체 크기를 비교하십시오.
3. 두 순서에서 `count`가 놓인 자리가 4의 배수인지 확인하십시오.

**서술형**

- `d1` 상품 100개의 이름·가격·개수를 배열 세 개에 나누어 담는 방법과 구조체 배열 하나에 담는 방법을, 가격순으로 정렬하는 상황에서 비교해 설명하라.

**참고 자료**

- [Microsoft Learn · 구조체 선언](https://learn.microsoft.com/ko-kr/cpp/c-language/structure-declarations) — 구조체의 정의와 이름
- [Microsoft Learn · 구조체의 저장과 정렬](https://learn.microsoft.com/ko-kr/cpp/c-language/storage-and-alignment-of-structures) — 멤버 사이에 빈자리를 넣는 규칙
- [Beej's Guide to C Programming · Structs (영문)](https://beej.us/guide/bgc/html/split/structs.html) — 구조체를 함수에 넘기기 (영문)

<a id="lesson-c-malloc-free"></a>

### 2. 실행 중에 메모리 받기

핵심 · 40분 · [본문 원본](../../src/content/modules/c-structs-memory/c-malloc-free.ts) · [실습 원본](../../src/content/modules/c-structs-memory/labs/c-malloc-free.ts)

**학습 목표:** malloc으로 필요한 만큼 메모리를 받아 확인하고 쓰며, 다 쓴 뒤 정확히 한 번 해제한다.

**쓰이는 곳:** 파일의 크기나 입력의 개수는 실행해 보아야 안다. 배열을 크게 잡아 두면 낭비이고 작게 잡으면 넘친다. 실행 중에 필요한 만큼 받으면 둘 다 피할 수 있지만, 돌려주는 일은 프로그램을 쓰는 사람의 몫이 된다.

**본문 절:** 필요한 만큼 받고 돌려준다 · 변수가 놓이는 곳 · 누가 해제할지 정한다 · 돌려주지 않으면

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 글을 여러 번 이어 새로 만들기 (C)
- `ex2` 맞는 것만 담을 만큼 받기 (C)

**서술형**

- `d1` 지역 배열 `char buffer[100];`을 돌려주는 함수와 `malloc(100)`으로 받은 메모리를 돌려주는 함수를 비교하라. 각각 쓸 수 있는지와 호출한 쪽이 할 일을 쓰라.

**참고 자료**

- [Microsoft Learn · malloc](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/malloc) — 돌려주는 값과 실패했을 때의 동작
- [Microsoft Learn · free](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/free) — 해제할 수 있는 주소와 주의할 점
- [Beej's Guide to C Programming · Manual Memory Allocation (영문)](https://beej.us/guide/bgc/html/split/manual-memory-allocation.html) — 메모리를 받고 돌려주는 방법 (영문)

<a id="lesson-c-dynamic-array"></a>

### 3. 늘어나는 배열

핵심 · 40분 · [본문 원본](../../src/content/modules/c-structs-memory/c-dynamic-array.ts) · [실습 원본](../../src/content/modules/c-structs-memory/labs/c-dynamic-array.ts)

**학습 목표:** 길이와 용량을 가진 배열을 만들어 모자랄 때 두 배로 늘리고, 두 배로 늘리는 까닭을 복사 횟수로 설명한다.

**쓰이는 곳:** 입력이 몇 개일지 모를 때 가장 많이 쓰는 자료구조다. Python의 리스트와 Java의 ArrayList도 안에서 이 방식으로 동작한다.

**본문 절:** 길이와 용량을 따로 센다 · 왜 두 배인가 · 옮겨 간 뒤에는 옛 주소를 쓸 수 없다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 늘어나는 목록 만들기 (C)
- `ex2` 가운데에 넣고 빼기 (C)

**브라우저 실험 · 늘리는 방법에 따른 복사 횟수**

1. 넣은 값의 수를 500으로 두고 세 방법이 옮긴 값의 수를 적으십시오.
2. 1,000으로 늘려 각 방법이 옮긴 값의 수가 몇 배가 되는지 비교하십시오.
3. **두 배씩**에서 쓰지 않는 칸이 가장 많은 개수를 찾으십시오.

**서술형**

- `d1` 늘어나는 배열을 매번 100칸씩 늘리는 방법과 두 배씩 늘리는 방법을, 100만 개를 넣을 때의 복사 횟수로 비교하고 두 배씩 늘리는 방법의 단점을 쓰라.

**참고 자료**

- [Microsoft Learn · realloc](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/realloc) — 자리를 옮기는 경우와 실패했을 때의 동작
- [Open Data Structures (영문)](https://opendatastructures.org/) — 배열로 만든 목록의 복사 횟수를 계산하는 무료 교재 (영문)
- [Beej's Guide to C Programming · Manual Memory Allocation (영문)](https://beej.us/guide/bgc/html/split/manual-memory-allocation.html) — realloc으로 줄 단위 입력을 읽는 예 (영문)

<a id="lesson-c-linked-list"></a>

### 4. 연결 리스트

핵심 · 35분 · [본문 원본](../../src/content/modules/c-structs-memory/c-linked-list.ts) · [실습 원본](../../src/content/modules/c-structs-memory/labs/c-linked-list.ts)

**학습 목표:** 다음 노드의 주소를 담은 구조체를 이어 넣고, 훑고, 지우며, 배열과 비교해 언제 쓸지 고른다.

**쓰이는 곳:** 앞에 값을 하나 넣으려고 배열은 모든 값을 한 칸씩 민다. 연결 리스트는 주소 두 개만 바꾼다. 해시 테이블, 운영체제의 대기열, 파일 시스템이 모두 이 구조를 쓴다.

**본문 절:** 다음을 가리키는 구조체 · 순서가 중요하다 · 가운데를 지울 때 · 배열과 비교한다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 넣고, 세고, 해제하기 (C)
- `ex2` 순서를 지켜 넣기 (C)

**브라우저 실험 · 연결을 바꾸는 순서**

1. **맨 앞에 넣기**를 한 단계씩 실행하며 `next`와 `head`가 가리키는 곳을 따라가십시오.
2. **맨 앞에 넣기(순서가 틀림)**를 실행해 나머지 노드에 닿을 수 없게 되는 줄을 찾으십시오.
3. **가운데 지우기**의 두 가지를 비교해, 틀린 순서에서 어느 줄이 해제한 메모리를 읽는지 찾으십시오.

**서술형**

- `d1` 연결 리스트를 모두 해제하는 반복을 쓰고, 다음 주소를 따로 적어 두는 까닭을 설명하라.

**참고 자료**

- [Open Data Structures (영문)](https://opendatastructures.org/) — 연결 리스트의 연산과 비용을 다루는 무료 교재 (영문)
- [Beej's Guide to C Programming · Structs II (영문)](https://beej.us/guide/bgc/html/split/structs-ii-more-fun-with-structs.html) — 자기 자신을 가리키는 구조체 (영문)
- [MIT OCW · Practical Programming in C (영문)](https://ocw.mit.edu/courses/6-087-practical-programming-in-c-january-iap-2010/) — 연결 리스트와 트리를 다루는 공개 강의 (영문)

<a id="lesson-c-memory-errors"></a>

### 5. 메모리 오류 찾기

핵심 · 35분 · [본문 원본](../../src/content/modules/c-structs-memory/c-memory-errors.ts) · [실습 원본](../../src/content/modules/c-structs-memory/labs/c-memory-errors.ts)

**학습 목표:** 오류 메시지에서 할당·해제·사용한 줄을 읽어 메모리 오류의 종류를 가려내고, 원인이 되는 줄을 고친다.

**쓰이는 곳:** 메모리 오류는 실수한 줄이 아니라 한참 뒤의 엉뚱한 줄에서 드러나곤 한다. 큰 프로그램의 심각한 보안 결함 가운데 많은 수가 이 오류에서 나온다. 종류를 알면 어디를 봐야 할지 빨리 정할 수 있다.

**본문 절:** 다섯 가지 오류 · 메시지에서 세 줄을 찾는다 · 빠져나가는 길마다 확인한다 · 검사 도구를 켠다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 목록 복사하기의 오류 세 개 (C)
- `ex2` 바뀌는 이름표 고치기 (C)

**서술형**

- `d1` “12번째 줄: 이미 해제한 메모리를 읽으려고 했습니다. 5번째 줄에서 할당한 16바이트이고 9번째 줄에서 해제했습니다.”라는 메시지를 보고 확인할 줄과 순서를 쓰라.

**참고 자료**

- [AddressSanitizer · Clang documentation (영문)](https://clang.llvm.org/docs/AddressSanitizer.html) — 찾을 수 있는 오류의 목록과 켜는 방법 (영문)
- [The Valgrind Quick Start Guide (영문)](https://valgrind.org/docs/manual/quick-start.html) — 메시지를 읽는 방법 (영문)
- [SEI CERT · MEM30-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/MEM30-C.+Do+not+access+freed+memory) — 해제한 메모리를 쓰지 않는 규칙과 예 (영문)

## 보충 레슨

<a id="lesson-c-enum-union"></a>

### 6. 열거형과 공용체

보충 · 35분 · [본문 원본](../../src/content/modules/c-structs-memory/c-enum-union.ts) · [실습 원본](../../src/content/modules/c-structs-memory/labs/c-enum-union.ts)

**학습 목표:** 정해진 몇 가지 값을 열거형으로 이름 짓고, 여러 자료형 가운데 하나를 담는 값을 종류 표시와 공용체로 만든다.

**쓰이는 곳:** 신호등의 상태를 0, 1, 2로 적으면 코드를 읽을 때마다 뜻을 떠올려야 한다. 표의 한 칸에 숫자나 글이 들어가는 프로그램에서는 지금 무엇이 들었는지도 함께 적어 두어야 한다. 앞의 문제는 열거형으로, 뒤의 문제는 공용체로 푼다.

**본문 절:** 정해진 값에 이름을 붙인다 · 여러 자료형 가운데 하나를 담는다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 문의 상태 바꾸기 (C)
- `ex2` 숫자나 글을 담는 칸 (C)

**서술형**

- `d1` 공용체를 종류 표시 없이 쓰면 생기는 문제를 설명하고, 종류를 바꿀 때 함께 해야 할 일을 쓰라.

**참고 자료**

- [Microsoft Learn · C 열거형 선언](https://learn.microsoft.com/ko-kr/cpp/c-language/c-enumeration-declarations) — 값이 정해지는 규칙
- [Microsoft Learn · 공용 구조체 선언](https://learn.microsoft.com/ko-kr/cpp/c-language/union-declarations) — 멤버가 자리를 함께 쓰는 자료형
- [Beej's Guide to C Programming · Enumerated Types (영문)](https://beej.us/guide/bgc/html/split/enumerated-types-enum.html) — 열거형의 이름과 값 (영문)

## 백지 복습

1. 구조체 변수와 구조체의 주소에서 멤버를 읽는 두 가지 방법을 쓰라.
2. malloc으로 int n개를 받는 문장부터 해제까지의 네 단계를 순서대로 쓰라.
3. 배열을 한 칸씩 늘릴 때와 두 배씩 늘릴 때의 복사 횟수를 비교하라.
4. 연결 리스트의 가운데 노드를 지우는 순서와, 순서를 바꾸면 생기는 오류를 쓰라.
5. 메모리 오류 다섯 가지의 이름을 쓰고 각각을 막는 습관을 하나씩 적으라.
