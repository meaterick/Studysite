<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# OS-4 동기화와 교착 상태

[전체 목차](README.md) · 트랙 OS 운영체제 · [모듈 원본](../../src/content/modules/synchronization-deadlock/index.ts)

여러 스레드(프로그램 안에서 코드를 실행하는 단위)가 같은 데이터를 함께 고칠 때 결과가 틀리는 원인을 찾고, 결과가 항상 맞으면서 멈추지 않는 프로그램으로 고친다.

## 목표 문제

공연 예매 서버가 두 사람의 요청을 동시에 처리하다가, 하나 남은 좌석의 표를 두 장 팔았다. 좌석 수를 고치는 코드를 한 번에 한 요청만 실행하도록 잠금(lock)을 추가하자 결과는 맞았지만, 1초에 처리하는 요청 수가 줄었다. 계좌 이체 기능을 추가한 뒤에는 서버가 오류 메시지도 없이 가끔 멈춘다.

이 모듈에서는 먼저 표가 두 장 팔리는 실행 순서를 찾는다. 그다음 잠금으로 보호할 코드의 범위를 정하고, 여러 잠금을 얻는 순서를 고쳐 세 문제를 모두 해결한다.

## 학습 목표

- 두 스레드의 명령이 섞여 실행되는 순서를 나열해 경쟁 상태(실행 순서에 따라 결과가 달라지는 문제)를 재현한다. 임계 구역(한 번에 스레드 하나만 실행해야 하는 코드)의 시작과 끝을 정한다.
- 원자적 명령(실행 도중에 다른 스레드의 명령이 섞이지 않는 명령)으로 잠금을 구현한다. 임계 구역의 길이에 따라 스핀락(반복해서 확인하며 기다리는 잠금)과 뮤텍스(대기 상태로 기다리는 잠금) 가운데 하나를 선택한다. 읽는 스레드가 많으면 읽기-쓰기 잠금(읽기는 여러 스레드에, 쓰기는 한 스레드에만 허용하는 잠금)을 쓴다.
- 세마포어(남은 자원의 수를 기록하고, 0이면 스레드를 대기시키는 도구)와 조건 변수(조건이 성립할 때까지 스레드를 대기시키는 도구)로 크기가 정해진 버퍼를 보호한다. 대기가 끝난 스레드가 조건을 다시 확인하도록 코드를 작성한다.
- 교착 상태(스레드들이 서로가 보유한 잠금을 기다리며 모두 멈춘 상태)의 네 조건이 성립하는지 확인한다. 잠금을 얻는 순서를 통일하거나, 자원을 할당해도 안전한지 미리 계산하는 은행원 알고리즘으로 교착 상태를 막는다.

## 완료 점검

가능한 실행 순서를 모두 확인해 경쟁 상태를 찾는 함수와 스핀락을 구현했다. CAS(값이 예상과 같을 때만 바꾸는 원자적 명령)를 사용한 덧셈, 크기가 정해진 버퍼, 은행원 알고리즘도 구현했다. 실습의 자동 테스트를 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [경쟁 상태와 임계 구역](#lesson-race-conditions-critical-section) | 핵심 | 40분 | — |
| 2 | [잠금의 구현: 원자적 명령, 스핀락과 뮤텍스](#lesson-locks-mutex-spinlock) | 핵심 | 40분 | — |
| 3 | [세마포어와 조건 변수: 생산자·소비자 문제](#lesson-semaphores-condition-variables) | 핵심 | 40분 | — |
| 4 | [교착 상태: 발생 조건, 예방과 은행원 알고리즘](#lesson-deadlock-bankers) | 핵심 | 40분 | — |
| 5 | [읽기-쓰기 잠금과 잠금 경합 줄이기](#lesson-readers-writers-lock) | 보충 | 20분 | — |

## 핵심 레슨

<a id="lesson-race-conditions-critical-section"></a>

### 1. 경쟁 상태와 임계 구역

핵심 · 40분 · [본문 원본](../../src/content/modules/synchronization-deadlock/race-conditions-critical-section.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/race-conditions-critical-section.ts)

**학습 목표:** 두 스레드가 같은 변수를 고칠 때 결과가 틀리는 실행 순서를 단계별로 찾고, 한 순간에 스레드 하나만 실행해야 하는 코드(임계 구역)의 시작과 끝을 정한다.

**쓰이는 곳:** 스레드 두 개가 메모리에 저장된 같은 숫자에 1을 100만 번씩 더하면 결과는 200만이어야 한다. 실제로 실행하면 106만처럼 더 작은 값이 나오고, 실행할 때마다 값이 다르다. 오류 메시지도 없고, 더하는 횟수가 적으면 대개 맞는 값이 나온다. 원인을 알아야 이런 잘못을 다시 일으켜 확인하고 고칠 수 있다.

**본문 절:** 실행할 때마다 결과가 다른 프로그램 · counter++는 명령 하나가 아니다 · 가능한 실행 순서를 모두 확인하기 · 임계 구역과 상호 배제 · 값을 확인한 뒤 갱신하는 코드 · 경쟁 상태를 없애는 세 가지 방법

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 모든 실행 순서를 확인해 경쟁 상태 찾기

**브라우저 실험 · 두 스레드의 counter++ 실행 순서 비교**

1. 실행 순서를 `A가 끝난 뒤 B`로 선택하고 끝까지 진행한 뒤, 최종값을 기록하십시오.
2. `A가 읽은 직후 B로 전환`으로 바꾸고 한 단계씩 진행하면서, B가 쓴 값을 A가 덮어쓰는 단계를 찾으십시오.
3. `한 단계씩 번갈아`로 바꾸고, 최종값이 2번의 결과와 같은지 확인하십시오.
4. `잠금 없음`을 `잠금 사용`으로 바꾸고 세 순서를 다시 진행하십시오. 최종값과 단계 수가 어떻게 달라지는지 비교하십시오.

**서술형**

- `d1` 공연 예매 서버가 요청마다 스레드 하나를 사용한다. 남은 좌석 수는 모든 스레드가 공유하는 변수 `seats`에 있고 지금 1이다. 각 스레드는 `if (seats > 0) { seats = seats - 1; issue_ticket(); }`를 실행한다. `issue_ticket()`은 표 한 장을 발급하는 함수다. 두 요청을 동시에 처리할 때 표가 두 장 발급되는 실행 순서를 단계로 쓰라. 그다음 임계 구역의 시작과 끝을 정하고, 그렇게 정한 이유를 설명하라.

**참고 자료**

- [OSTEP · Concurrency: An Introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf) — 공유 변수의 갱신이 틀리는 과정을 명령 단위로 추적한다 (영문)
- [Linux man-pages · pthreads(7)](https://man7.org/linux/man-pages/man7/pthreads.7.html) — 스레드끼리 공유하는 항목과 스레드마다 따로 있는 항목의 목록 (영문)

<a id="lesson-locks-mutex-spinlock"></a>

### 2. 잠금의 구현: 원자적 명령, 스핀락과 뮤텍스

핵심 · 40분 · [본문 원본](../../src/content/modules/synchronization-deadlock/locks-mutex-spinlock.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/locks-mutex-spinlock.ts)

**학습 목표:** 원자적 명령으로 잠금을 구현하고, 임계 구역의 길이와 코어 수에 맞는 잠금을 선택하며, 잠금을 보유한 시간으로 1초에 처리할 수 있는 요청 수의 한계를 계산한다.

**쓰이는 곳:** 공유 데이터를 한 순간에 스레드 하나만 고치게 하면 결과는 맞지만, 다른 스레드가 기다려야 하므로 느려진다. 같은 덧셈 200만 번이 3 ms에서 160 ms로 늘어난 측정 결과도 있다. 기다리는 방법과 보호하는 범위를 알맞게 정하면, 결과를 맞게 유지하면서 느려지는 정도를 줄일 수 있다.

**본문 절:** 잠금을 얻고 반납한다 · 보통 변수로 만든 잠금이 실패하는 이유 · 원자적 명령 · 잠금 없이 CAS로 갱신한다 · 기다리는 두 가지 방법 · 방법에 따라 걸리는 시간 · 잠금의 범위와 처리량 · 오류가 나도 잠금을 반납하게 한다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 원자적 명령으로 안전한 덧셈 만들기
- `ex2` C11 원자적 연산으로 스핀락 만들기 (C · 선택)

**서술형**

- `d1` 요청 하나를 처리하는 데 20 ms가 걸리는 서버가 있다. 모든 요청은 처리를 시작할 때 같은 잠금 하나를 얻고, 처리가 끝날 때 반납한다. 코어를 4개에서 16개로 늘려도 처리량이 그대로인 이유를 수치로 설명하고, 처리량을 늘리는 방법을 쓰라.

**참고 자료**

- [OSTEP · Locks](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks.pdf) — test-and-set부터 futex까지 잠금을 단계별로 구현한다 (영문)
- [Linux man-pages · futex(7)](https://man7.org/linux/man-pages/man7/futex.7.html) — 잠금 다툼이 있을 때만 커널 모드로 전환하는 잠금의 원리 (영문)
- [Python 문서 · threading](https://docs.python.org/ko/3/library/threading.html) — `Lock`, `Condition`, `Semaphore`의 사용법

<a id="lesson-semaphores-condition-variables"></a>

### 3. 세마포어와 조건 변수: 생산자·소비자 문제

핵심 · 40분 · [본문 원본](../../src/content/modules/synchronization-deadlock/semaphores-condition-variables.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/semaphores-condition-variables.ts)

**학습 목표:** 세마포어의 값과 대기 중인 스레드가 바뀌는 과정을 단계별로 추적하고, 크기가 정해진 버퍼를 세마포어나 조건 변수로 보호한다. 대기가 끝난 뒤 조건을 다시 확인해야 하는 이유를 실행 순서로 설명한다.

**쓰이는 곳:** 웹 서버에서는 한 스레드가 도착한 요청을 목록에 저장하고, 다른 스레드가 하나씩 꺼내 처리한다. 목록이 비어 있으면 새 요청이 올 때까지 기다려야 한다. 잠금만 사용하면 목록을 반복해서 확인하느라 CPU 시간을 낭비한다. CPU를 쓰지 않고 기다리다가 요청이 도착하면 처리하게 하는 방법이 필요하다.

**본문 절:** 잠금만으로는 부족한 경우 · 세마포어: 값과 대기 큐 · 세마포어 세 개로 버퍼 보호하기 · 조건 변수: 조건을 코드로 확인한다 · 대기가 끝나면 while로 다시 확인한다 · 세마포어와 조건 변수의 차이

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · Colab 코드 1

**실습**

- `ex1` 세마포어 만들기
- `ex2` 크기가 정해진 버퍼를 조건 변수로 보호하기

**서술형**

- `d1` 버퍼가 비어 있는지 `if`로 한 번만 확인하고 조건 변수의 `wait`를 호출하는 코드가 있다. 소비자 C1, C2와 생산자 하나가 실행될 때 문제가 생기는 순서를 단계별로 쓰라. 이어서 `if`를 `while`로 바꾸면 문제가 생기지 않는 이유를 설명하라.

**참고 자료**

- [OSTEP · Condition Variables](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf) — `if`를 쓴 코드가 틀리는 과정과 `while`로 고치는 이유 (영문)
- [OSTEP · Semaphores](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-sema.pdf) — 크기가 정해진 버퍼, 읽기-쓰기 잠금, 식사하는 철학자 문제 (영문)
- [Python 문서 · threading](https://docs.python.org/ko/3/library/threading.html) — `Semaphore`와 `Condition` 객체의 동작

<a id="lesson-deadlock-bankers"></a>

### 4. 교착 상태: 발생 조건, 예방과 은행원 알고리즘

핵심 · 40분 · [본문 원본](../../src/content/modules/synchronization-deadlock/deadlock-bankers.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/deadlock-bankers.ts)

**학습 목표:** 스레드가 서로를 기다리는 관계를 따라가 교착 상태인지 판정하고, 교착 상태의 네 조건 가운데 하나가 성립하지 않도록 코드를 고친다. 은행원 알고리즘으로 자원 요청을 허용할지 계산한다.

**쓰이는 곳:** 계좌 이체 두 건이 동시에 실행된 순간 서버가 응답하지 않는다. CPU 이용률은 0%에 가깝고 오류 기록도 남지 않는다. 두 스레드가 서로 상대가 가진 잠금을 기다리고 있기 때문이다. 원리를 알면 잠금을 얻는 순서를 정하는 코드 몇 줄로 이 문제를 막을 수 있다.

**본문 절:** 서로를 기다리며 멈춘 두 스레드 · 네 가지 조건과 예방 · 식사하는 철학자 문제: 순서를 정해 순환 없애기 · 회피: 안전 상태를 유지하는 요청만 허용한다 · 탐지와 회복

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 대기 관계에서 교착 상태 찾기
- `ex2` 은행원 알고리즘

**서술형**

- `d1` 본문의 `transfer`를 계좌 번호가 작은 계좌의 잠금부터 얻도록 고쳤다. 교착 상태가 생기지 않는 이유를 네 조건과 연결해 설명하라. 이어서 보내는 계좌와 받는 계좌가 같을 때 생기는 문제와 처리 방법을 쓰라. 여기서 쓰는 뮤텍스는 이미 가진 스레드가 다시 얻으려고 해도 기다리게 한다.

**참고 자료**

- [OSTEP · Common Concurrency Problems](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf) — 실제 프로그램의 교착 상태와 네 조건, 예방 방법 (영문)
- [Linux 커널 문서 · Runtime locking correctness validator](https://docs.kernel.org/locking/lockdep-design.html) — 잠금 순서를 기록해 순환을 찾는 lockdep의 설계 (영문)

## 보충 레슨

<a id="lesson-readers-writers-lock"></a>

### 5. 읽기-쓰기 잠금과 잠금 경합 줄이기

보충 · 20분 · [본문 원본](../../src/content/modules/synchronization-deadlock/readers-writers-lock.ts) · [실습 원본](../../src/content/modules/synchronization-deadlock/labs/readers-writers-lock.ts)

**학습 목표:** 읽기-쓰기 잠금이 요청을 허용하는 규칙과 대기 순서를 단계별로 추적하고, 잠금을 나누거나 잠금 없이 읽는 방법 가운데 상황에 맞는 것을 선택한다.

**쓰이는 곳:** 웹 사이트의 설정값은 가끔 바뀌지만, 요청을 처리할 때마다 읽는다. 뮤텍스 하나로 보호하면 값을 바꾸지 않는 읽기까지 한 번에 하나씩만 실행된다. 여러 스레드가 동시에 읽게 하면 같은 시간에 처리하는 요청의 수를 몇 배로 늘릴 수 있다.

**본문 절:** 읽기끼리는 동시에 실행해도 된다 · 대기 중인 쓰기 요청이 있을 때의 정책 · 잠금을 나누어 경합 줄이기 · 잠금 없이 세고 읽는 방법

**구성:** 확인 문제 3 · 실습 1 · 코드 셀 1

**실습**

- `ex1` 도착 순서 정책을 쓰는 읽기-쓰기 잠금

**참고 자료**

- [Linux man-pages · pthread_rwlock_rdlock(3p)](https://man7.org/linux/man-pages/man3/pthread_rwlock_rdlock.3p.html) — POSIX 읽기-쓰기 잠금의 동작과 쓰기 우선 조건 (영문)
- [Linux 커널 문서 · What is RCU?](https://docs.kernel.org/RCU/whatisRCU.html) — 읽는 쪽이 잠그지 않는 RCU의 원리와 사용 예 (영문)
- [OSTEP · Lock-based Concurrent Data Structures](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-locks-usage.pdf) — 스레드마다 따로 세는 카운터와 잠금을 나눈 해시 표(키로 데이터를 찾는 자료 구조) (영문)

## 백지 복습

1. `counter++`를 실행할 때 거치는 세 단계를 쓰라. 두 스레드가 `counter++`를 한 번씩 실행했는데 값이 1만 늘어나는 실행 순서를 표로 작성하라.
2. 다른 스레드가 잠금을 보유하고 있을 때 스핀락과 뮤텍스가 기다리는 방법의 차이를 쓰라. 스핀락이 유리한 조건과 뮤텍스가 유리한 조건을 하나씩 쓰라.
3. 생산자와 소비자가 함께 쓰는, 크기가 정해진 버퍼를 세마포어 세 개로 보호한다. 세마포어마다 이름과 초깃값을 쓰고, 생산자가 값 하나를 추가할 때 세 세마포어의 연산을 호출하는 순서를 쓰라.
4. 조건 변수의 `wait`를 `if`가 아니라 `while` 안에 두는 이유를 쓰라. `if`를 썼을 때 결과가 틀리는 실행 순서를 하나 들어 설명하라.
5. 교착 상태가 생기는 네 조건을 쓰고, 조건마다 그 조건이 성립하지 않게 하는 방법을 하나씩 쓰라.
