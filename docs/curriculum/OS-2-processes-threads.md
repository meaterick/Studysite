<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# OS-2 프로세스와 스레드

[전체 목차](README.md) · 트랙 OS 운영체제 · [모듈 원본](../../src/content/modules/processes-threads/index.ts)

실행 중인 프로그램인 프로세스의 상태와 문맥 교환, fork·exec·wait, 메모리를 함께 쓰는 스레드와 병렬 처리의 한계를 익힌다.

## 목표 문제

이미지 1,000장을 내려받아 크기를 줄이는 서버가 있다. 코어가 8개인데 CPU는 한 코어 분량만 쓰이고, `ps`에는 좀비 프로세스가 수백 개 보인다. 프로세스의 상태를 읽어 느린 원인을 찾고, 좀비가 쌓이는 코드를 고치고, 스레드와 프로세스 가운데 무엇을 몇 개 쓸지 정한다.

## 학습 목표

- 프로세스의 메모리 구역과 PCB의 내용을 설명하고, 다섯 상태 사이의 전이를 추적한다.
- 상태별로 보낸 시간으로 병목이 CPU인지 I/O인지 진단하고, 문맥 교환 비용의 비율을 계산한다.
- fork·exec·wait의 역할을 구분하고, 생기는 프로세스 수와 좀비·고아의 원인을 찾는다.
- 스레드가 공유하는 것을 구분하고, 암달의 법칙과 GIL을 근거로 작업자의 종류와 수를 고른다.

## 완료 점검

상태 기록으로 병목을 찾는 함수와 fork 프로그램 추적기, 일을 나누는 함수를 구현해 자동 테스트를 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [프로세스의 상태와 문맥 교환](#lesson-process-states-context-switch) | 핵심 | 35분 | — |
| 2 | [프로세스 만들기: fork, exec, wait](#lesson-process-creation-fork-exec) | 핵심 | 35분 | — |
| 3 | [스레드와 병렬 처리의 한계](#lesson-threads-parallel-speedup) | 핵심 | 25분 | — |
| 4 | [리눅스에서 프로세스 관찰하기: ps, /proc, vmstat, strace](#lesson-linux-process-observation) | 보충 | 20분 | — |

## 핵심 레슨

<a id="lesson-process-states-context-switch"></a>

### 1. 프로세스의 상태와 문맥 교환

핵심 · 35분 · [본문 원본](../../src/content/modules/processes-threads/process-states-context-switch.ts) · [실습 원본](../../src/content/modules/processes-threads/labs/process-states-context-switch.ts)

**학습 목표:** 프로세스가 가진 정보를 설명하고, 상태 전이를 추적하며, 문맥 교환이 CPU 시간에서 차지하는 비율을 계산한다.

**쓰이는 곳:** 작업 관리자나 `ps`에 보이는 '실행 중'과 '대기'는 프로세스의 상태다. 상태별로 보낸 시간을 읽을 줄 알면 프로그램이 CPU가 모자라 느린지, 디스크나 네트워크를 기다리느라 느린지 구분할 수 있다.

**본문 절:** 프로그램과 프로세스 · 프로세스가 보는 메모리 · PCB: 커널이 프로세스마다 적어 두는 것 · 다섯 가지 상태 · 문맥 교환: 실행 중인 프로세스를 바꾸는 비용

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 2 · 그림 3

**실습**

- `ex1` 상태 기록으로 병목 찾기

**브라우저 실험 · 프로세스 상태 옮기기**

1. `승인` → `디스패치` → `I/O 요청` → `I/O 완료`를 차례로 누르고, 마지막에 어느 상태에 있는지 기록하십시오.
2. 그 상태에서 다시 CPU를 쓰려면 어떤 사건이 더 필요한지 눌러서 확인하십시오.
3. `I/O 요청`을 눌러 대기 상태로 만든 다음 `디스패치`를 눌러 보고, 표시되는 이유를 읽으십시오.
4. `처음부터`를 누르고, 종료 상태에 도달하는 가장 짧은 사건 순서를 찾으십시오.

**서술형**

- `d1` 한 프로그램을 60초 동안 관찰했더니 실행 10초, 준비 5초, 대기 45초였다. 이 프로그램이 느린 원인을 진단하고, 코어를 두 배로 늘리는 방법이 효과가 있을지 근거와 함께 쓰라.

**참고 자료**

- [OSTEP · The Abstraction: The Process](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf) — 프로세스의 구성, 상태 전이, 프로세스 목록을 다루는 4장 (영문)
- [Linux man-pages · proc_pid_status(5)](https://man7.org/linux/man-pages/man5/proc_pid_status.5.html) — 리눅스가 프로세스마다 보여 주는 상태와 문맥 교환 횟수 (영문)

<a id="lesson-process-creation-fork-exec"></a>

### 2. 프로세스 만들기: fork, exec, wait

핵심 · 35분 · [본문 원본](../../src/content/modules/processes-threads/process-creation-fork-exec.ts) · [실습 원본](../../src/content/modules/processes-threads/labs/process-creation-fork-exec.ts)

**학습 목표:** fork·exec·wait가 하는 일을 구분하고, fork로 생기는 프로세스 수와 출력을 추적하며, 좀비와 고아 프로세스가 생기는 원인을 찾는다.

**쓰이는 곳:** 터미널에서 명령을 실행할 때마다 셸은 fork와 exec, wait를 부른다. 서버에 좀비 프로세스가 쌓이거나 부모가 끝났는데 자식이 남는 문제도 이 세 호출의 순서에서 생긴다.

**본문 절:** 셸이 명령을 실행하는 과정 · fork: 부르는 것은 한 번, 돌아오는 것은 두 번 · fork를 연달아 부르면 몇 개가 되는가 · exec: 같은 프로세스에 다른 프로그램을 싣는다 · wait, 좀비, 고아 · 프로세스끼리 데이터를 주고받는 방법

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` fork 프로그램의 출력 추적하기
- `ex2` 사건 기록에서 좀비와 고아 찾기

**서술형**

- `d1` 좀비 프로세스와 고아 프로세스가 생기는 원인을 비교하고, 서버에 좀비가 계속 쌓일 때 고쳐야 할 곳을 쓰라.

**참고 자료**

- [OSTEP · Interlude: Process API](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf) — fork·exec·wait의 예제 코드와 둘을 나눈 이유 (영문)
- [Linux man-pages · fork(2)](https://man7.org/linux/man-pages/man2/fork.2.html) — 자식에게 복사되는 것과 복사되지 않는 것의 전체 목록 (영문)
- [Linux man-pages · wait(2)](https://man7.org/linux/man-pages/man2/wait.2.html) — 좀비가 생기는 조건과 종료 상태를 읽는 매크로 (영문)

<a id="lesson-threads-parallel-speedup"></a>

### 3. 스레드와 병렬 처리의 한계

핵심 · 25분 · [본문 원본](../../src/content/modules/processes-threads/threads-parallel-speedup.ts) · [실습 원본](../../src/content/modules/processes-threads/labs/threads-parallel-speedup.ts)

**학습 목표:** 프로세스와 스레드가 공유하는 것을 구분하고, 암달의 법칙으로 코어 수에 따른 속도 향상을 계산해 알맞은 작업자 수를 고른다.

**쓰이는 곳:** 코어가 8개인 컴퓨터에서 프로그램이 8배 빨라지는 일은 드물다. 어느 부분이 나누어지지 않는지 알면 스레드를 늘릴지, 프로세스를 쓸지, 순차 부분부터 줄일지 정할 수 있다.

**본문 절:** 스레드: 한 프로세스 안의 여러 실행 흐름 · 프로세스를 여러 개 쓸 때와 스레드를 여러 개 쓸 때 · 동시성과 병렬성 · 암달의 법칙: 나눌 수 없는 부분이 상한을 정한다 · Python에서 고르는 기준: GIL

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 1 · Colab 코드 1 · 그림 1

**실습**

- `ex1` 암달의 법칙과 일 나누기

**서술형**

- `d1` 이미지 1,000장을 내려받아 Python 코드로 크기를 줄이는 프로그램이 있다. 내려받기와 크기 줄이기에 각각 스레드와 프로세스 가운데 무엇을 쓸지 고르고, 그 근거를 GIL과 연결해 쓰라.

**참고 자료**

- [OSTEP · Concurrency: An Introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf) — 스레드의 메모리 구조와 스레드를 쓰는 이유 (영문)
- [Python 문서 · concurrent.futures](https://docs.python.org/ko/3/library/concurrent.futures.html) — `ThreadPoolExecutor`와 `ProcessPoolExecutor` 사용법
- [Python 문서 · 자유 스레드 빌드](https://docs.python.org/ko/3/howto/free-threading-python.html) — GIL 없이 실행하는 빌드의 설치와 한계

## 보충 레슨

<a id="lesson-linux-process-observation"></a>

### 4. 리눅스에서 프로세스 관찰하기: ps, /proc, vmstat, strace

보충 · 20분 · [본문 원본](../../src/content/modules/processes-threads/linux-process-observation.ts) · [실습 원본](../../src/content/modules/processes-threads/labs/linux-process-observation.ts)

**학습 목표:** `ps`·`/proc`·`vmstat`·`strace`의 출력을 읽어 프로세스가 느린 원인을 CPU와 I/O로 구분해 진단한다.

**쓰이는 곳:** 서버가 느릴 때 코드를 고치기 전에 해야 할 일은 관찰이다. 앞 레슨에서 배운 상태와 문맥 교환, 시스템 콜은 모두 명령 몇 개로 확인할 수 있다.

**본문 절:** ps: 지금 있는 프로세스와 상태 · /proc: 커널의 기록을 파일로 읽기 · vmstat: 컴퓨터 전체의 상태 · strace -c: 시스템 콜 세기 · 진단 순서

**구성:** 확인 문제 3 · 실습 1 · 코드 셀 1

**실습**

- `ex1` ps 출력에서 좀비의 부모 찾기

**참고 자료**

- [Linux man-pages · ps(1)](https://man7.org/linux/man-pages/man1/ps.1.html) — `STAT` 열의 상태 글자 전체 목록 (영문)
- [Linux man-pages · vmstat(8)](https://man7.org/linux/man-pages/man8/vmstat.8.html) — `vmstat`의 열 설명 (영문)
- [Linux man-pages · strace(1)](https://man7.org/linux/man-pages/man1/strace.1.html) — `-c`, `-e`, `-p` 옵션과 실행 비용에 대한 주의 (영문)

## 백지 복습

1. 프로세스의 다섯 상태를 그림으로 그리고, 화살표마다 전이를 일으키는 사건을 쓰라.
2. 문맥 교환에서 저장하는 것을 쓰고, 할당 시간 $q$와 교환 비용 $s$로 낭비되는 비율의 식을 쓰라.
3. 셸이 명령 하나를 실행할 때 fork, exec, wait를 부르는 순서와 각각의 결과를 쓰라.
4. 좀비와 고아가 생기는 원인의 차이를 쓰고, 좀비가 쌓일 때 고칠 곳을 쓰라.
5. 나눌 수 있는 비율이 90%인 프로그램을 코어 4개로 실행할 때의 속도 향상과 상한을 구하라.
