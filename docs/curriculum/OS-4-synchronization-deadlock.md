<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# OS-4 동기화와 교착 상태

[전체 목차](README.md) · 트랙 OS 운영체제 · [모듈 원본](../../src/content/modules/synchronization-deadlock/index.ts)

경쟁 상태를 재현해 잠금·세마포어·조건 변수로 막고, 잠금이 여러 개일 때 생기는 교착 상태를 예방한다.

## 목표 문제

좌석이 하나 남은 공연의 예매 서버에서 표가 두 장 팔렸다. 잠금을 넣자 결과는 맞지만 처리량이 떨어졌고, 계좌 이체 기능을 더한 날부터는 서버가 가끔 오류도 없이 멈춘다. 경쟁이 생기는 실행 순서를 찾고, 임계 구역을 정하고, 잠금을 얻는 순서를 고쳐 세 문제를 모두 해결한다.

## 학습 목표

- 공유 변수의 갱신이 섞이는 순서를 열거해 경쟁 상태를 재현하고 임계 구역의 범위를 정한다.
- 원자적 명령으로 잠금을 구현하고, 임계 구역의 길이에 따라 스핀락과 뮤텍스를 고른다.
- 세마포어와 조건 변수로 크기가 정해진 버퍼를 보호하고, 깨어난 뒤 조건을 다시 확인한다.
- 교착 상태의 네 조건을 진단하고, 잠금 순서와 은행원 알고리즘으로 막는다.

## 완료 점검

모든 실행 순서로 경쟁 상태를 찾는 함수, 스핀락과 CAS 덧셈, 유한 버퍼, 은행원 알고리즘을 구현해 자동 테스트를 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [경쟁 상태와 임계 구역](#lesson-race-conditions-critical-section) | 핵심 | 35분 | — |
| 2 | [잠금의 구현: 원자적 명령, 스핀락과 뮤텍스](#lesson-locks-mutex-spinlock) | 핵심 | 30분 | — |
| 3 | [세마포어와 조건 변수: 생산자·소비자 문제](#lesson-semaphores-condition-variables) | 핵심 | 35분 | — |
| 4 | [교착 상태: 발생 조건, 예방과 은행원 알고리즘](#lesson-deadlock-bankers) | 핵심 | 35분 | — |
| 5 | [읽기-쓰기 잠금과 잠금 다툼 줄이기](#lesson-readers-writers-lock) | 보충 | 15분 | — |

## 핵심 레슨

<a id="lesson-race-conditions-critical-section"></a>

### 1. 경쟁 상태와 임계 구역

핵심 · 35분 · [본문 원본](../../src/content/modules/synchronization-deadlock/race-conditions-critical-section.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/race-conditions-critical-section.ts)

**학습 목표:** 공유 변수의 갱신이 여러 명령으로 나뉜다는 사실로 경쟁 상태를 재현하고, 코드에서 임계 구역을 찾아 보호해야 할 범위를 정한다.

**쓰이는 곳:** 두 스레드가 100만 번씩 더했는데 결과가 200만이 아니라 106만이 나온다. 실행할 때마다 값이 다르고, 부하가 적은 테스트에서는 대개 맞게 나온다. 원리를 모르면 재현하지도 고치지도 못하는 버그다.

**본문 절:** 실행할 때마다 결과가 다른 프로그램 · counter++는 명령 하나가 아니다 · 가능한 순서를 모두 세어 보기 · 임계 구역과 상호 배제 · 덧셈이 아니어도 경쟁이 생긴다 · 해결하는 세 가지 방향

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 모든 실행 순서로 경쟁 상태 찾기

**브라우저 실험 · 두 스레드의 counter++ 끼어들기**

1. 순서 `A가 끝난 뒤 B`에서 끝까지 진행하고 최종값을 기록하십시오.
2. `A가 읽은 직후 B로 전환`으로 바꾸고 한 단계씩 진행하면서, B가 쓴 값을 A가 덮어쓰는 단계를 찾으십시오.
3. `한 단계씩 번갈아`에서도 같은 결과가 나오는지 확인하십시오.
4. `잠금 사용`을 켜고 같은 순서를 다시 진행해, 최종값과 단계 수가 어떻게 달라지는지 비교하십시오.

**서술형**

- `d1` 좌석이 하나 남은 예매 서버의 코드가 `if (seats > 0) { seats = seats - 1; issue_ticket(); }`이다. 두 요청이 동시에 처리될 때 표가 두 장 나가는 순서를 단계로 쓰고, 임계 구역의 범위를 정해 이유와 함께 설명하라.

**참고 자료**

- [OSTEP · Concurrency: An Introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf) — 공유 변수의 갱신이 틀리는 과정을 명령 단위로 추적한다 (영문)
- [Linux man-pages · pthreads(7)](https://man7.org/linux/man-pages/man7/pthreads.7.html) — 스레드가 공유하는 것과 따로 가지는 것의 목록 (영문)

<a id="lesson-locks-mutex-spinlock"></a>

### 2. 잠금의 구현: 원자적 명령, 스핀락과 뮤텍스

핵심 · 30분 · [본문 원본](../../src/content/modules/synchronization-deadlock/locks-mutex-spinlock.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/locks-mutex-spinlock.ts)

**학습 목표:** 원자적 명령으로 잠금이 만들어지는 과정을 추적하고, 임계 구역의 길이와 코어 수에 따라 스핀락과 뮤텍스를 고르며, 잠금의 범위가 처리량에 주는 영향을 계산한다.

**쓰이는 곳:** 잠금을 쓰면 결과는 맞지만 느려진다. 같은 덧셈 200만 번이 잠금 없이 3 ms, 뮤텍스로 160 ms가 걸린다. 어떤 잠금을 어느 범위에 쓸지 정하려면 잠금이 기다리는 동안 무엇을 하는지 알아야 한다.

**본문 절:** 잠금이 지키는 약속 · 보통 변수로는 잠금을 만들 수 없다 · 원자적 명령 · 기다리는 두 가지 방법 · 잠금의 범위와 처리량 · 놓는 것을 잊지 않는 방법

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 원자적 명령으로 안전한 덧셈 만들기
- `ex2` C11 원자적 연산으로 스핀락 만들기 (C · 선택)

**서술형**

- `d1` 요청 하나를 처리하는 20 ms 동안 처음부터 끝까지 전역 잠금 하나를 쥐는 서버가 있다. 코어를 4개에서 16개로 늘려도 처리량이 그대로인 이유를 수치로 설명하고, 처리량을 늘리는 방법을 쓰라.

**참고 자료**

- [OSTEP · Locks](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf) — test-and-set부터 futex까지 잠금을 단계별로 만든다 (영문)
- [Linux man-pages · futex(7)](https://man7.org/linux/man-pages/man7/futex.7.html) — 다툼이 있을 때만 커널로 들어가는 잠금의 원리 (영문)
- [Python 문서 · threading](https://docs.python.org/ko/3/library/threading.html) — `Lock`, `Condition`, `Semaphore`의 사용법

<a id="lesson-semaphores-condition-variables"></a>

### 3. 세마포어와 조건 변수: 생산자·소비자 문제

핵심 · 35분 · [본문 원본](../../src/content/modules/synchronization-deadlock/semaphores-condition-variables.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/semaphores-condition-variables.ts)

**학습 목표:** 세마포어의 값과 대기 줄을 추적하고, 크기가 정해진 버퍼를 세마포어와 조건 변수로 보호하며, 깨어난 뒤 조건을 다시 확인해야 하는 이유를 설명한다.

**쓰이는 곳:** 웹 서버의 요청 큐, 로그 수집기, 영상 처리 파이프라인은 모두 한쪽이 만들고 다른 쪽이 꺼내 쓰는 구조다. 큐가 가득 차거나 비었을 때 CPU를 낭비하지 않고 기다리게 하려면 잠금보다 한 단계 높은 도구가 필요하다.

**본문 절:** 잠금만으로는 부족한 경우 · 세마포어: 값과 대기 줄 · 세마포어 세 개로 만드는 버퍼 · 조건 변수: 조건을 코드로 쓴다 · 깨어난 뒤에는 while로 다시 확인한다 · 무엇을 쓸 것인가

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · Colab 코드 1

**실습**

- `ex1` 세마포어 만들기
- `ex2` 크기가 정해진 버퍼를 조건 변수로 보호하기

**서술형**

- `d1` 조건 변수의 `wait`를 `if` 안에 두면 생기는 문제를 소비자 둘과 생산자 하나의 실행 순서로 쓰고, `while`이 이를 막는 방법을 설명하라.

**참고 자료**

- [OSTEP · Condition Variables](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf) — `if`를 쓴 코드가 틀리는 과정과 `while`로 고치는 이유 (영문)
- [OSTEP · Semaphores](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-sema.pdf) — 유한 버퍼, 읽기-쓰기 잠금, 식사하는 철학자 문제 (영문)
- [Python 문서 · threading](https://docs.python.org/ko/3/library/threading.html) — `Semaphore`와 `Condition` 객체의 동작

<a id="lesson-deadlock-bankers"></a>

### 4. 교착 상태: 발생 조건, 예방과 은행원 알고리즘

핵심 · 35분 · [본문 원본](../../src/content/modules/synchronization-deadlock/deadlock-bankers.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/deadlock-bankers.ts)

**학습 목표:** 대기 관계에서 순환을 찾아 교착 상태를 진단하고, 네 조건 가운데 무엇을 깰지 골라 코드를 고치며, 은행원 알고리즘으로 자원 요청을 허락할지 판단한다.

**쓰이는 곳:** 계좌 이체 두 건이 동시에 실행된 순간 서버가 멈춘다. CPU 사용률은 0에 가깝고 오류 로그도 없다. 잠금을 얻는 순서 하나 때문에 생기는 이 문제는 원리를 알면 몇 줄로 막을 수 있다.

**본문 절:** 서로를 기다리며 멈춘 두 스레드 · 네 가지 조건 · 식사하는 철학자: 순서가 고리를 끊는다 · 회피: 안전한 상태에서만 허락한다 · 탐지와 회복

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 대기 관계에서 교착 상태 찾기
- `ex2` 은행원 알고리즘

**서술형**

- `d1` 본문의 `transfer`를 계좌 번호가 작은 쪽부터 잠그도록 고치면 교착 상태가 생기지 않는 이유를 네 조건과 연결해 설명하고, 같은 계좌로 이체하는 요청에서 생길 수 있는 문제도 쓰라.

**참고 자료**

- [OSTEP · Common Concurrency Problems](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf) — 실제 프로그램의 교착 상태와 네 조건, 예방 방법 (영문)
- [Linux 커널 문서 · Runtime locking correctness validator](https://docs.kernel.org/locking/lockdep-design.html) — 잠금 순서를 기록해 고리를 찾는 lockdep의 설계 (영문)

## 보충 레슨

<a id="lesson-readers-writers-lock"></a>

### 5. 읽기-쓰기 잠금과 잠금 다툼 줄이기

보충 · 15분 · [본문 원본](../../src/content/modules/synchronization-deadlock/readers-writers-lock.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/readers-writers-lock.ts)

**학습 목표:** 읽기-쓰기 잠금의 규칙과 도착 순서 정책을 추적하고, 잠금을 나누거나 없애 다툼을 줄이는 방법을 상황에 맞게 고른다.

**쓰이는 곳:** 설정값이나 캐시는 쓰기보다 읽기가 훨씬 많다. 뮤텍스 하나로 보호하면 서로 방해하지 않는 읽기까지 줄을 세운다. 읽기만 겹치게 해도 처리량이 몇 배로 늘 수 있다.

**본문 절:** 읽기끼리는 겹쳐도 된다 · 누구를 먼저 들여보낼 것인가 · 잠금을 나누기 · 잠금을 쥐지 않고 읽기

**구성:** 확인 문제 3 · 실습 1 · 코드 셀 1

**실습**

- `ex1` 도착 순서를 지키는 읽기-쓰기 잠금

**참고 자료**

- [Linux man-pages · pthread_rwlock_rdlock(3p)](https://man7.org/linux/man-pages/man3/pthread_rwlock_rdlock.3p.html) — POSIX 읽기-쓰기 잠금의 동작과 쓰기 우선 조건 (영문)
- [Linux 커널 문서 · What is RCU?](https://docs.kernel.org/RCU/whatisRCU.html) — 읽는 쪽이 잠그지 않는 RCU의 원리와 사용 예 (영문)
- [OSTEP · Lock-based Concurrent Data Structures](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks-usage.pdf) — 스레드마다 따로 세는 카운터와 잠금을 나눈 해시 표 (영문)

## 백지 복습

1. `counter++`가 나뉘는 세 단계를 쓰고, 갱신 하나가 사라지는 실행 순서를 표로 그리라.
2. 스핀락과 뮤텍스가 기다리는 방법의 차이를 쓰고, 각각 유리한 조건을 하나씩 쓰라.
3. 크기가 정해진 버퍼에 쓰는 세마포어 세 개의 이름과 초깃값, 생산자가 부르는 순서를 쓰라.
4. 조건 변수의 `wait`를 `while` 안에 두는 까닭을 실행 순서로 설명하라.
5. 교착 상태의 네 조건과, 조건마다 깨는 방법을 하나씩 쓰라.
