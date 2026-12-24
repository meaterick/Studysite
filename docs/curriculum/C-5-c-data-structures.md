<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# C-5 자료구조와 알고리즘

[전체 목차](README.md) · 트랙 C C 언어 · [모듈 원본](../../src/content/modules/c-data-structures/index.ts)

값을 담는 방법과 찾고 정렬하는 방법을 직접 만들고, 자료가 많아질 때의 차이를 비교한다.

## 목표 문제

회원 100만 명의 이름과 전화번호가 있다. 이름 하나를 찾는 데 앞에서부터 비교하면 최대 100만 번, 정렬해 두고 반씩 줄이면 20번, 해시 테이블에 담으면 한두 번 비교한다.

컴퓨터를 바꾸어서 얻을 수 있는 차이가 아니다. **어떻게 담아 두었는지**가 만드는 차이다. 이 모듈에서는 자주 쓰는 구조를 직접 만들고, 언제 무엇을 고를지 비교 횟수로 따져 본다.

## 학습 목표

- 스택과 원형 큐를 배열로 만들고 알맞은 곳에 쓴다.
- 갈라지는 문제를 재귀 함수로 풀고 끝나는 조건을 확인한다.
- 정렬 방법의 비교 횟수를 견주고 qsort로 구조체를 정렬한다.
- 이분 탐색의 경계를 옳게 다룬다.
- 해시 테이블을 만들어 글로 값을 찾는다.

## 완료 점검

주어진 문제에서 자주 하는 일(넣기, 찾기, 순서대로 훑기)을 보고 알맞은 자료구조를 고르고, 그 구조를 메모리 오류 없이 만들 수 있다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [스택과 큐](#lesson-c-stack-queue) | 핵심 | 35분 | — |
| 2 | [재귀](#lesson-c-recursion) | 핵심 | 40분 | — |
| 3 | [정렬](#lesson-c-sorting) | 핵심 | 45분 | — |
| 4 | [이분 탐색](#lesson-c-binary-search) | 핵심 | 35분 | — |
| 5 | [해시 테이블](#lesson-c-hash-table) | 핵심 | 40분 | — |
| 6 | [이진 탐색 트리](#lesson-c-binary-search-tree) | 보충 | 30분 | — |

## 핵심 레슨

<a id="lesson-c-stack-queue"></a>

### 1. 스택과 큐

핵심 · 35분 · [본문 원본](../../src/content/modules/c-data-structures/c-stack-queue.ts) · [실습 원본](../../src/content/modules/c-data-structures/labs/c-stack-queue.ts)

**학습 목표:** 배열과 번호 몇 개로 스택과 원형 큐를 만들고, 꺼내는 순서를 보고 둘 가운데 알맞은 것을 고른다.

**쓰이는 곳:** 편집기의 되돌리기는 가장 최근 일부터, 프린터는 먼저 온 문서부터 처리한다. 두 가지 순서를 정확히 지키는 자료구조가 스택과 큐다. 함수 호출도 스택으로 관리한다.

**본문 절:** 넣는 곳과 꺼내는 곳 · 스택은 개수 하나로 만든다 · 큐는 끝에서 처음으로 돌아간다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 괄호의 짝 검사하기 (C)
- `ex2` 번호표 대기열 (C)

**서술형**

- `d1` 크기가 4인 원형 큐에 A, B, C, D를 넣고 두 번 꺼낸 뒤 E를 넣는다. head, count와 각 칸의 내용을 단계별로 쓰고, E가 들어갈 칸을 계산하는 식을 쓰라.

**참고 자료**

- [Open Data Structures (영문)](https://opendatastructures.org/) — 배열로 만든 스택과 원형 큐를 다루는 무료 교재 (영문)
- [Princeton COS 226 · Data Structures and Algorithms (영문)](https://www.cs.princeton.edu/~rs/AlgsDS07/) — 스택과 큐의 구현과 쓰임 (영문)
- [Beej's Guide to C Programming · Structs (영문)](https://beej.us/guide/bgc/html/split/structs.html) — 구조체의 주소를 함수에 넘기기 (영문)

<a id="lesson-c-recursion"></a>

### 2. 재귀

핵심 · 40분 · [본문 원본](../../src/content/modules/c-data-structures/c-recursion.ts) · [실습 원본](../../src/content/modules/c-data-structures/labs/c-recursion.ts)

**학습 목표:** 문제를 같은 모양의 더 작은 문제로 나누어 재귀 함수로 풀고, 끝나는 조건과 호출 횟수를 확인한다.

**쓰이는 곳:** 폴더 안의 폴더, 답글에 달린 답글, 수식 안의 괄호는 모두 자기와 같은 모양을 안에 담고 있다. 이런 자료를 반복문으로 다루려면 스택을 직접 만들어야 한다. 재귀 함수는 함수 호출이 그 일을 대신한다.

**본문 절:** 자기 자신을 부르는 함수 · 끝나는 조건이 없으면 · 작은 문제가 풀렸다고 가정한다 · 같은 계산을 되풀이하지 않는지 확인한다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 자릿수를 재귀로 다루기 (C)
- `ex2` 예산에 꼭 맞게 고르는 방법 세기 (C)

**서술형**

- `d1` 배열의 합을 재귀로 구하는 함수에서 끝나는 조건과 작아지는 호출을 쓰고, 이 문제에는 반복문이 더 나은 까닭을 설명하라.

**참고 자료**

- [CS50's Introduction to Computer Science (영문)](https://cs50.harvard.edu/x/) — C로 재귀와 병합 정렬을 배우는 공개 강의 (영문)
- [Open Data Structures (영문)](https://opendatastructures.org/) — 재귀로 다루는 자료구조와 그 비용 (영문)
- [Beej's Guide to C Programming · Functions (영문)](https://beej.us/guide/bgc/html/split/functions.html) — 함수 호출과 매개변수 (영문)

<a id="lesson-c-sorting"></a>

### 3. 정렬

핵심 · 45분 · [본문 원본](../../src/content/modules/c-data-structures/c-sorting.ts) · [실습 원본](../../src/content/modules/c-data-structures/labs/c-sorting.ts)

**학습 목표:** 삽입 정렬을 직접 만들고, 병합 정렬이 빠른 까닭을 비교 횟수로 설명하며, qsort에 비교 함수를 넘겨 구조체를 정렬한다.

**쓰이는 곳:** 성적표, 순위, 검색 결과는 모두 정렬한 목록이다. 정렬해 두면 이분 탐색으로 빨리 찾고, 같은 값을 모으기도 쉽다. 자료가 많아지면 방법에 따라 0.1초와 몇 시간의 차이가 난다.

**본문 절:** 남은 것 가운데 가장 작은 것을 앞으로 · 정렬된 둘을 합치는 일은 쉽다 · 실무에서는 qsort를 쓴다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 3 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 삽입 정렬 만들기 (C)
- `ex2` 성적순으로 등수 매기기 (C)
- `ex3` 병합 정렬 완성하기 (C · 선택)

**브라우저 실험 · 정렬 방법과 비교 횟수**

1. **무작위**에서 값의 수를 10개, 100개, 1,000개로 바꾸며 네 방법의 비교 횟수를 적으십시오.
2. **이미 정렬됨**으로 바꾸어 삽입 정렬과 퀵 정렬의 횟수가 어떻게 달라지는지 보십시오.
3. 처음의 순서와 관계없이 횟수가 똑같은 방법을 찾으십시오.

**서술형**

- `d1` 값이 1,000개에서 1,000,000개로 늘 때 선택 정렬과 병합 정렬의 비교 횟수가 각각 약 몇 배가 되는지 계산하고, 그 까닭을 설명하라.

**참고 자료**

- [Microsoft Learn · qsort](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/qsort) — 비교 함수가 돌려줄 값과 예제
- [Algorithms, 4th Edition · Sorting (영문)](https://algs4.cs.princeton.edu/20sorting/) — 정렬 방법과 비용의 비교 (영문)
- [SEI CERT · INT32-C (영문)](https://wiki.sei.cmu.edu/confluence/display/c/INT32-C.+Ensure+that+operations+on+signed+integers+do+not+result+in+overflow) — 부호 있는 정수가 넘치지 않게 하는 규칙 (영문)

<a id="lesson-c-binary-search"></a>

### 4. 이분 탐색

핵심 · 35분 · [본문 원본](../../src/content/modules/c-data-structures/c-binary-search.ts) · [실습 원본](../../src/content/modules/c-data-structures/labs/c-binary-search.ts)

**학습 목표:** 정렬된 배열에서 남은 범위를 반씩 줄여 값을 찾고, 찾는 값이 없을 때와 같은 값이 여럿일 때를 옳게 다룬다.

**쓰이는 곳:** 100만 개에서 값 하나를 앞에서부터 찾으면 최대 100만 번, 이분 탐색으로는 20번 비교한다. 코드는 짧지만 경계를 하나만 틀려도 끝나지 않거나 값을 놓친다. 경계를 정확히 다루는 연습이 되는 문제다.

**본문 절:** 가운데를 보고 반을 버린다 · 들어갈 자리를 찾는다 · 표준 라이브러리의 bsearch

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 사전에서 낱말 찾기 (C)
- `ex2` 점수대에 든 사람 세기 (C)

**브라우저 실험 · 남은 범위가 반으로 줄어드는 과정**

1. 59를 찾으며 단계마다 `lo`, `hi`, 가운데 칸을 적으십시오.
2. 맨 앞의 3과 맨 뒤의 77을 찾을 때 비교한 횟수를, 앞에서부터 찾을 때와 비교하십시오.
3. 배열에 없는 40을 찾아, 마지막에 남은 범위가 어디인지 확인하십시오.

**서술형**

- `d1` 배열에 없는 값을 찾을 때 이분 탐색의 반복이 반드시 끝나는 까닭을 lo, hi, mid의 관계로 설명하라.

**참고 자료**

- [Microsoft Learn · bsearch](https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/bsearch) — 표준 라이브러리의 이분 탐색
- [CS50's Introduction to Computer Science (영문)](https://cs50.harvard.edu/x/) — 탐색과 정렬의 비용을 다루는 공개 강의 (영문)
- [Google Research · Nearly All Binary Searches and Mergesorts are Broken (영문)](https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/) — 가운데를 구하다 넘친 실제 사례 (영문)

<a id="lesson-c-hash-table"></a>

### 5. 해시 테이블

핵심 · 40분 · [본문 원본](../../src/content/modules/c-data-structures/c-hash-table.ts) · [실습 원본](../../src/content/modules/c-data-structures/labs/c-hash-table.ts)

**학습 목표:** 글을 버킷 번호로 바꾸는 해시 함수와 연결 리스트로 해시 테이블을 만들고, 한 버킷에 몰릴 때 느려지는 까닭을 설명한다.

**쓰이는 곳:** 이름으로 전화번호를 찾고, 낱말이 몇 번 나왔는지 세고, 이미 본 주소인지 확인하는 일은 모두 글로 값을 찾는 일이다. Python의 딕셔너리와 JavaScript의 Map이 안에서 쓰는 구조를 직접 만들어 본다.

**본문 절:** 글을 번호로 바꾼다 · 같은 버킷에 들어온 것은 이어 둔다 · 얼마나 빠른가

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 낱말의 수를 세는 표 (C)
- `ex2` 가장 많이 나온 낱말 찾기 (C)

**브라우저 실험 · 버킷에 고르게 나누기**

1. 버킷 8개에서 두 해시 함수를 바꾸어 가며 가장 긴 버킷과 평균 비교 횟수를 적으십시오.
2. **글자 코드의 합**에서 버킷을 16개로 늘려도 흩어지지 않는 낱말들을 찾고, 공통점을 적으십시오.
3. **31을 곱하며 더하기**에서 버킷을 4개와 16개로 바꾸어 평균 비교 횟수를 비교하십시오.

**서술형**

- `d1` 해시 테이블에서 글로 값을 찾는 과정을 단계별로 쓰고, 마지막에 글을 비교해야 하는 까닭을 설명하라.

**참고 자료**

- [Algorithms, 4th Edition · Hash Tables (영문)](https://algs4.cs.princeton.edu/34hash/) — 해시 함수와 충돌을 다루는 방법 (영문)
- [Open Data Structures (영문)](https://opendatastructures.org/) — 연결 리스트를 쓰는 해시 테이블의 비용 (영문)
- [CS50's Introduction to Computer Science (영문)](https://cs50.harvard.edu/x/) — C로 해시 테이블을 만드는 과제가 있는 공개 강의 (영문)

## 보충 레슨

<a id="lesson-c-binary-search-tree"></a>

### 6. 이진 탐색 트리

보충 · 30분 · [본문 원본](../../src/content/modules/c-data-structures/c-binary-search-tree.ts) · [실습 원본](../../src/content/modules/c-data-structures/labs/c-binary-search-tree.ts)

**학습 목표:** 왼쪽은 작고 오른쪽은 큰 노드로 트리를 만들어 넣고 찾고 순서대로 훑으며, 넣는 순서에 따라 느려지는 까닭을 설명한다.

**쓰이는 곳:** 정렬된 배열은 빨리 찾지만 넣을 때마다 뒤를 밀어야 한다. 해시 테이블은 빨리 넣지만 순서대로 훑을 수 없다. 이진 탐색 트리는 찾기와 넣기를 모두 빠르게 하면서 순서도 지킨다. 데이터베이스의 색인이 이 생각을 넓힌 것이다.

**본문 절:** 두 갈래로 나뉘는 노드 · 찾기는 한 길만 내려간다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 찾기, 높이, 가장 큰 값 (C)
- `ex2` 정렬된 배열로 고른 트리 만들기 (C)

**서술형**

- `d1` 값 1~7을 넣어 높이가 3인 이진 탐색 트리와 높이가 7인 트리가 되는 순서를 하나씩 쓰고, 7을 찾을 때의 비교 횟수를 비교하라.

**참고 자료**

- [Open Data Structures (영문)](https://opendatastructures.org/) — 이진 탐색 트리와 높이를 고르게 하는 방법 (영문)
- [MIT OCW · Practical Programming in C (영문)](https://ocw.mit.edu/courses/6-087-practical-programming-in-c-january-iap-2010/) — C로 만드는 트리와 해시 테이블 (영문)
- [Princeton COS 226 · Data Structures and Algorithms (영문)](https://www.cs.princeton.edu/~rs/AlgsDS07/) — 이진 탐색 트리의 평균과 가장 나쁜 경우 (영문)

## 백지 복습

1. 원형 큐에서 다음 값이 들어갈 칸과, 꺼낸 뒤의 head를 구하는 식을 쓰라.
2. 재귀 함수에 반드시 있어야 하는 두 가지를 쓰고, 하나라도 없을 때 생기는 일을 적으라.
3. 선택 정렬과 병합 정렬에서 값의 수가 10배가 될 때 비교 횟수가 약 몇 배가 되는지 쓰라.
4. 범위를 [lo, hi)로 정한 이분 탐색의 코드를 보지 않고 쓰라.
5. 해시 테이블에서 글로 값을 찾는 단계를 순서대로 쓰라.
