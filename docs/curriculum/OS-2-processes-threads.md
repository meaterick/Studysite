<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# OS-2 프로세스와 스레드

[전체 목차](README.md) · 트랙 OS 운영체제 · [모듈 원본](../../src/content/modules/processes-threads/index.ts)

실행 중인 프로그램인 프로세스와 그 안에서 코드를 실행하는 단위인 스레드를 배워, 프로그램이 느린 원인을 찾고 CPU를 충분히 쓰도록 고친다.

## 목표 문제

이미지 1,000장을 내려받아 크기를 줄이는 서버가 있다. 이 서버의 CPU에는 명령을 따로 실행하는 장치인 코어가 8개 있지만, 한 코어 분량만 쓰인다. 실행 중인 프로그램의 목록을 출력하는 명령 `ps`를 입력하면 좀비 프로세스가 수백 개 보인다. 좀비 프로세스는 실행이 끝났는데도 운영체제에 기록이 남아 있는 프로그램이다.

이 모듈에서는 프로그램이 계산하는 중인지 기다리는 중인지 확인해 느린 원인을 찾고, 좀비 프로세스가 쌓이는 코드를 고친다. 그다음 이미지를 처리하는 작업을 몇 개로 나누어 동시에 실행할지 정한다.

## 학습 목표

- 프로세스가 쓰는 메모리의 구역과 PCB(커널이 프로세스마다 정보를 기록하는 자료구조)의 내용을 설명한다. 프로세스의 다섯 상태가 어떤 사건으로 바뀌는지 추적한다.
- 프로세스가 상태마다 보낸 시간과 리눅스 명령의 출력을 보고, 느린 원인이 CPU 부족인지 입출력 대기인지 판단한다. 문맥 교환(CPU가 실행하는 프로세스를 바꾸는 일)에 쓰이는 시간의 비율을 계산한다.
- fork(프로세스를 복제하는 호출), exec(실행할 프로그램을 바꾸는 호출), wait(자식 프로세스의 종료를 기다리는 호출)를 구분한다. fork로 생기는 프로세스의 수를 구하고, 좀비 프로세스와 고아 프로세스(부모가 먼저 종료된 프로세스)가 생기는 원인을 찾는다.
- 한 프로세스의 스레드들이 공유하는 메모리와 따로 쓰는 메모리를 구분한다. 암달의 법칙(코어 수에 따른 속도 향상을 구하는 식)으로 코어를 늘릴 때의 한계를 계산한다. GIL(Python 코드를 한 번에 스레드 하나만 실행하게 하는 제한)을 근거로 스레드와 프로세스 가운데 하나를 선택하고 그 수를 정한다.

## 완료 점검

상태 기록에서 병목(전체 속도를 떨어뜨리는 부분)을 찾는 함수, fork로 생기는 프로세스와 출력을 추적하는 프로그램, 작업을 여러 스레드나 프로세스에 나누는 함수를 구현했다. 실습의 자동 테스트를 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [프로세스의 상태와 문맥 교환](#lesson-process-states-context-switch) | 핵심 | 45분 | — |
| 2 | [프로세스 만들기: fork, exec, wait](#lesson-process-creation-fork-exec) | 핵심 | 40분 | — |
| 3 | [스레드와 병렬 처리의 한계](#lesson-threads-parallel-speedup) | 핵심 | 35분 | — |
| 4 | [리눅스에서 프로세스 관찰하기: ps, /proc, vmstat, strace](#lesson-linux-process-observation) | 보충 | 25분 | — |

## 핵심 레슨

<a id="lesson-process-states-context-switch"></a>

### 1. 프로세스의 상태와 문맥 교환

핵심 · 45분 · [본문 원본](../../src/content/modules/processes-threads/process-states-context-switch.ts) · [실습 원본](../../src/content/modules/processes-threads/labs/process-states-context-switch.ts)

**학습 목표:** 커널이 프로세스마다 기록하는 정보를 설명하고, 프로세스의 상태 변화를 추적해 느린 원인을 찾으며, 문맥 교환이 CPU 시간에서 차지하는 비율을 계산한다.

**쓰이는 곳:** 프로그램은 계산을 하지 못하고 기다리느라 느려질 때가 많다. 기다리는 대상은 크게 두 가지로, 다른 프로그램이 사용 중인 CPU와 저장 장치나 네트워크의 응답이다. CPU를 기다리는 프로그램은 코어를 늘리면 빨라지지만, 응답을 기다리는 프로그램에는 거의 효과가 없다. 무엇을 기다리는지 구분할 수 있어야 알맞은 조치를 선택할 수 있다.

**본문 절:** 프로그램과 프로세스 · 프로세스의 주소 공간 · 프로세스 제어 블록 · 다섯 가지 상태 · 상태별 시간으로 느린 원인 찾기 · 문맥 교환: 실행할 프로세스를 바꾸는 작업

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 2 · 그림 3

**실습**

- `ex1` 상태 기록으로 느린 원인 찾기

**브라우저 실험 · 프로세스의 상태 전이 확인하기**

1. `승인` → `디스패치` → `I/O 요청` → `I/O 완료`를 차례로 누르고, 마지막 상태가 무엇인지 기록하십시오.
2. 그 상태에서 다시 CPU를 사용하려면 어떤 사건이 더 필요한지 버튼을 눌러 확인하십시오.
3. 실행 상태에서 `I/O 요청`을 눌러 대기 상태로 만드십시오. 이어서 `디스패치`를 누르고, 상태가 바뀌지 않는 이유를 읽으십시오.
4. `처음부터`를 누르고, 종료 상태에 도달하는 가장 짧은 사건 순서를 찾으십시오.

**서술형**

- `d1` 한 프로세스를 60초 동안 관찰했더니 실행 상태가 10초, 준비 상태가 5초, 대기 상태가 45초였다. 이 프로세스가 느린 원인을 진단하라. 이어서 코어를 두 배로 늘리면 전체 시간이 최대 몇 초 줄어드는지 근거와 함께 쓰라.

**참고 자료**

- [OSTEP · The Abstraction: The Process](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-intro.pdf) — 프로세스의 구성, 상태 전이, 프로세스 목록을 다루는 4장 (영문)
- [Linux man-pages · proc_pid_status(5)](https://man7.org/linux/man-pages/man5/proc_pid_status.5.html) — 리눅스가 프로세스마다 보여 주는 상태와 문맥 교환 횟수 (영문)

<a id="lesson-process-creation-fork-exec"></a>

### 2. 프로세스 만들기: fork, exec, wait

핵심 · 40분 · [본문 원본](../../src/content/modules/processes-threads/process-creation-fork-exec.ts) · [실습 원본](../../src/content/modules/processes-threads/labs/process-creation-fork-exec.ts)

**학습 목표:** 프로세스를 만드는 fork, 실행할 프로그램을 바꾸는 exec, 종료를 기다리는 wait를 구분한다. fork로 생기는 프로세스 수와 출력을 추적하고, 좀비 프로세스와 고아 프로세스가 생기는 원인을 찾는다.

**쓰이는 곳:** 명령을 입력해 프로그램을 실행할 때마다 운영체제는 새 프로세스를 만들고, 끝나면 정리한다. 서버처럼 오래 실행되는 프로그램이 이 과정을 잘못 다루면 이미 끝난 프로세스의 기록이 계속 쌓여, 결국 새 프로그램을 실행하지 못할 수 있다. 이 레슨에서는 리눅스와 macOS에서 프로세스를 만들고 정리하는 순서를 배워 이런 문제의 원인을 찾는다.

**본문 절:** 셸이 명령을 실행하는 과정 · fork: 한 번 호출하면 두 프로세스에서 반환된다 · fork를 이어서 호출할 때의 프로세스 수 · exec: 같은 프로세스에서 다른 프로그램을 실행한다 · wait와 좀비 프로세스, 고아 프로세스 · 프로세스끼리 데이터를 주고받는 방법

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` fork 프로그램의 출력 추적하기
- `ex2` 프로세스 사건 기록에서 좀비와 고아 찾기

**서술형**

- `d1` 좀비 프로세스와 고아 프로세스가 생기는 원인을 비교하고, 서버에 좀비 프로세스가 계속 쌓일 때 어느 프로그램을 어떻게 고쳐야 하는지 쓰라.

**참고 자료**

- [OSTEP · Interlude: Process API](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf) — fork·exec·wait의 예제 코드와, fork와 exec를 나눈 이유 (영문)
- [Linux man-pages · fork(2)](https://man7.org/linux/man-pages/man2/fork.2.html) — 자식 프로세스에 복사되는 것과 복사되지 않는 것의 전체 목록 (영문)
- [Linux man-pages · wait(2)](https://man7.org/linux/man-pages/man2/wait.2.html) — 좀비 프로세스가 생기는 조건과 종료 코드를 읽는 방법 (영문)

<a id="lesson-threads-parallel-speedup"></a>

### 3. 스레드와 병렬 처리의 한계

핵심 · 35분 · [본문 원본](../../src/content/modules/processes-threads/threads-parallel-speedup.ts) · [실습 원본](../../src/content/modules/processes-threads/labs/threads-parallel-speedup.ts)

**학습 목표:** 한 프로세스의 스레드들이 공유하는 것과 따로 두는 것을 구분하고, 암달의 법칙으로 코어 수에 따른 속도 향상과 그 상한을 계산한다. 계산하는 작업과 기다리는 작업에 맞추어 스레드와 프로세스 가운데 하나를 선택하고 그 수를 정한다.

**쓰이는 곳:** 코어가 8개인 컴퓨터에서도 프로그램이 8배 빨라지는 일은 드물다. 앞의 결과가 나와야 시작할 수 있는 계산은 여러 코어가 나누어 실행할 수 없기 때문이다. 나눌 수 있는 부분의 비율을 알면 코어를 늘렸을 때 얼마나 빨라질지 미리 계산하고, 프로그램의 어느 부분부터 고칠지 정할 수 있다.

**본문 절:** 스레드: 한 프로세스 안에서 명령을 실행하는 단위 · 프로세스를 여러 개 쓸 때와 스레드를 여러 개 쓸 때 · 동시성과 병렬성 · 암달의 법칙: 순차 부분이 속도 향상의 상한을 정한다 · Python에서 스레드와 프로세스를 선택하는 기준: GIL

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 1 · Colab 코드 1 · 그림 1

**실습**

- `ex1` 암달의 법칙과 작업 나누기

**서술형**

- `d1` 이미지 1,000장을 내려받은 뒤 Python 코드로 크기를 줄이는 프로그램이 있다. 내려받기와 크기 줄이기에 각각 스레드와 프로세스 가운데 무엇을 쓸지 선택하고, 그 근거를 GIL과 연결해 쓰라. 스레드나 프로세스의 수를 코어 수와 비교해 어떻게 정할지도 쓰라.

**참고 자료**

- [OSTEP · Concurrency: An Introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-intro.pdf) — 스레드의 메모리 구조와 스레드를 쓰는 이유 (영문)
- [Python 문서 · concurrent.futures](https://docs.python.org/ko/3/library/concurrent.futures.html) — `ThreadPoolExecutor`와 `ProcessPoolExecutor` 사용법
- [Python 문서 · 자유 스레드 빌드](https://docs.python.org/ko/3/howto/free-threading-python.html) — GIL 없이 실행되는 Python의 설치 방법과 한계

## 보충 레슨

<a id="lesson-linux-process-observation"></a>

### 4. 리눅스에서 프로세스 관찰하기: ps, /proc, vmstat, strace

보충 · 25분 · [본문 원본](../../src/content/modules/processes-threads/linux-process-observation.ts) · [실습 원본](../../src/content/modules/processes-threads/labs/linux-process-observation.ts)

**학습 목표:** 리눅스 명령 `ps`, `vmstat`, `strace`와 `/proc`의 출력을 읽고, 프로그램이 느린 원인이 CPU 부족인지 입출력 대기인지 구분한다.

**쓰이는 곳:** 프로그램이 느린 이유는 한 가지가 아니다. 계산할 것이 많아 CPU가 부족할 수도 있고, 디스크나 네트워크의 응답을 기다리느라 오래 걸릴 수도 있다. 이유에 따라 고칠 곳이 다르므로 코드를 고치기 전에 먼저 관찰한다. 앞에서 배운 프로세스의 상태와 문맥 교환, 시스템 콜은 리눅스 명령 몇 개로 직접 확인할 수 있다.

**본문 절:** 무엇을 관찰하는가 · ps: 프로세스의 목록과 상태 · /proc: 커널의 기록을 파일로 읽기 · vmstat: 컴퓨터 전체의 상태 · strace -c: 시스템 콜의 횟수 · 진단 순서 · Python으로 ps의 출력 읽기

**구성:** 확인 문제 3 · 실습 1 · 코드 셀 1

**실습**

- `ex1` ps 출력에서 좀비의 부모 찾기

**참고 자료**

- [Linux man-pages · ps(1)](https://man7.org/linux/man-pages/man1/ps.1.html) — `STAT` 열의 상태 문자 전체 목록 (영문)
- [Linux man-pages · vmstat(8)](https://man7.org/linux/man-pages/man8/vmstat.8.html) — `vmstat`의 열 설명 (영문)
- [Linux man-pages · strace(1)](https://man7.org/linux/man-pages/man1/strace.1.html) — `-c`, `-e`, `-p` 옵션과 실행 비용에 대한 주의 (영문)

## 백지 복습

1. 프로세스의 다섯 상태를 그림으로 그리고, 바뀔 수 있는 상태 사이를 화살표로 이으라. 화살표마다 그 변화를 일으키는 사건을 쓰라.
2. 문맥 교환을 할 때 커널이 저장하는 정보를 쓰라. 할당 시간이 $q$이고 문맥 교환 한 번에 걸리는 시간이 $s$일 때, 문맥 교환이 CPU 시간에서 차지하는 비율을 구하는 식을 쓰라.
3. 셸이 명령 하나를 실행할 때 fork, exec, wait가 호출되는 순서를 쓰라. 각각을 부모와 자식 가운데 어느 프로세스가 호출하는지, 호출한 결과가 무엇인지 함께 쓰라.
4. 좀비 프로세스와 고아 프로세스가 생기는 원인의 차이를 쓰라. 좀비 프로세스가 쌓일 때 부모와 자식 가운데 어느 쪽의 코드를 어떻게 고쳐야 하는지 쓰라.
5. 전체 실행 시간의 90%를 여러 코어에 나누어 실행할 수 있는 프로그램이 있다. 암달의 법칙으로 코어 4개를 쓸 때의 속도 향상과, 코어를 계속 늘려도 넘을 수 없는 상한을 구하라.
