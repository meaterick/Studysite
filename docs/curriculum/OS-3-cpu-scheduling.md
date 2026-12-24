<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# OS-3 CPU 스케줄링

[전체 목차](README.md) · 트랙 OS 운영체제 · [모듈 원본](../../src/content/modules/cpu-scheduling/index.ts)

준비 상태의 작업 가운데 누구를 언제까지 실행할지 정하는 방법을 배우고, 반환·대기·응답 시간으로 비교한다.

## 목표 문제

한 서버에서 3초면 끝나는 요청들과 24초짜리 보고서 작업이 함께 실행된다. 도착한 순서대로 처리하니 짧은 요청의 평균 대기가 17초까지 늘었고, 급한 요청을 먼저 처리하니 보고서가 끝나지 않는다. 실행 순서를 그려 평균 시간을 계산하고, 응답이 빠르면서 아무도 굶지 않는 방법을 고른다.

## 학습 목표

- 반환·대기·응답 시간을 실행 구간에서 계산하고 FCFS·SJF·SRTF를 비교한다.
- 할당 시간과 문맥 교환 비용의 균형을 계산해 라운드 로빈의 할당 시간을 정한다.
- 우선순위 스케줄링에서 기아가 생기는 조건을 찾고 에이징으로 해결한다.
- MLFQ의 다섯 규칙으로 큐 이동을 추적하고 규칙마다 막으려는 문제를 설명한다.

## 완료 점검

SRTF, 도착 시각이 다른 라운드 로빈, MLFQ 시뮬레이터를 구현해 자동 테스트를 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [스케줄링의 평가 기준과 FCFS·SJF·SRTF](#lesson-scheduling-metrics-sjf) | 핵심 | 45분 | — |
| 2 | [라운드 로빈과 우선순위 스케줄링](#lesson-round-robin-priority) | 핵심 | 40분 | — |
| 3 | [다단계 피드백 큐(MLFQ)](#lesson-mlfq-scheduler) | 핵심 | 30분 | — |
| 4 | [리눅스의 공정 스케줄링: vruntime, nice와 여러 코어](#lesson-linux-fair-scheduling) | 심화 | 20분 | — |

## 핵심 레슨

<a id="lesson-scheduling-metrics-sjf"></a>

### 1. 스케줄링의 평가 기준과 FCFS·SJF·SRTF

핵심 · 45분 · [본문 원본](../../src/content/modules/cpu-scheduling/scheduling-metrics-sjf.ts) · [실습 원본](../../src/content/modules/cpu-scheduling/labs/scheduling-metrics-sjf.ts)

**학습 목표:** 반환·대기·응답 시간을 정의에 따라 계산하고, FCFS·SJF·SRTF의 실행 순서를 그려 평균 시간을 비교한다.

**쓰이는 곳:** 똑같은 작업 세 개를 순서만 바꾸어 실행해도 평균 대기 시간이 17초에서 3초로 줄어든다. 프린터 대기열, 서버의 작업 큐, 배포 파이프라인에서 무엇을 먼저 처리할지 정하는 문제가 모두 같은 계산이다.

**본문 절:** 스케줄러가 하는 일 · 무엇으로 좋고 나쁨을 재는가 · FCFS: 도착한 순서대로 · SJF: 짧은 작업부터 · SRTF: 더 짧은 작업이 오면 바꾼다 · 실행 시간을 예측하는 방법

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex0` 준비 실습: 실행 구간에서 세 가지 시간 구하기
- `ex1` SRTF 스케줄러 만들기

**브라우저 실험 · FCFS·SJF·SRTF 비교**

1. 작업 묶음 `긴 작업이 맨 앞`에서 FCFS와 SJF의 평균 대기 시간과 평균 반환 시간을 각각 기록하십시오.
2. 작업 묶음을 `하나씩 도착`으로 바꾸고 FCFS, SJF, SRTF의 평균 대기 시간을 비교하십시오.
3. SRTF에서 P1이 두 구간으로 나뉘는 까닭을 시각 1에서의 남은 시간으로 설명하십시오.
4. 작업 묶음 `같은 길이`에서 FCFS와 SJF의 결과가 같은지 확인하십시오.

**서술형**

- `d1` 모든 작업이 같은 시각에 도착할 때 SJF가 평균 대기 시간을 가장 짧게 만드는 이유를, 이웃한 두 작업의 순서를 바꾸는 방법으로 설명하라.

**참고 자료**

- [OSTEP · Scheduling: Introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf) — 반환 시간과 응답 시간으로 FCFS·SJF·STCF·RR을 비교하는 7장 (영문)
- [OSTEP 한국어판](https://pages.cs.wisc.edu/~remzi/OSTEP/Korean/) — 스케줄링 개론을 포함한 한국어 번역 PDF 모음

<a id="lesson-round-robin-priority"></a>

### 2. 라운드 로빈과 우선순위 스케줄링

핵심 · 40분 · [본문 원본](../../src/content/modules/cpu-scheduling/round-robin-priority.ts) · [실습 원본](../../src/content/modules/cpu-scheduling/labs/round-robin-priority.ts)

**학습 목표:** 할당 시간에 따라 라운드 로빈의 응답 시간과 문맥 교환 횟수가 어떻게 달라지는지 계산하고, 우선순위 스케줄링의 기아를 에이징으로 막는다.

**쓰이는 곳:** 채팅 서버와 터미널은 요청 하나가 끝나는 시각보다 첫 반응이 빨리 오는 것이 중요하다. 할당 시간을 얼마로 둘지, 급한 작업을 먼저 하면서도 나머지가 굶지 않게 하려면 어떻게 할지 수치로 정해야 한다.

**본문 절:** 라운드 로빈: 정해진 시간만 쓰고 줄 뒤로 · 할당 시간을 고르는 기준 · 우선순위 스케줄링

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 3 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 도착 시각이 다른 라운드 로빈
- `ex2` 에이징으로 기아 막기
- `ex3` C의 연결 리스트로 준비 큐 만들기 (C · 선택)

**브라우저 실험 · 할당 시간에 따른 라운드 로빈의 변화**

1. 작업 묶음 `긴 작업이 맨 앞`에서 RR을 고르고 할당 시간을 1, 4, 8로 바꾸며 평균 응답 시간과 문맥 교환 횟수를 기록하십시오.
2. 작업 묶음을 `같은 길이`로 바꾸고, FCFS와 RR(할당 시간 1)의 평균 반환 시간을 비교하십시오.
3. 같은 묶음에서 할당 시간을 6으로 올렸을 때의 결과가 FCFS와 같아지는지 확인하고 이유를 쓰십시오.

**서술형**

- `d1` 준비 큐에 작업이 늘 20개쯤 있는 서버에서 첫 응답이 100 ms를 넘지 않아야 한다. 문맥 교환 비용이 5 µs일 때 라운드 로빈의 할당 시간을 정하고, 그 값에서 교환에 쓰는 비율을 계산해 근거와 함께 쓰라.

**참고 자료**

- [OSTEP · Scheduling: Introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf) — 라운드 로빈과 응답 시간, 할당 시간의 균형 (영문)
- [Linux man-pages · sched(7)](https://man7.org/linux/man-pages/man7/sched.7.html) — 리눅스의 스케줄링 정책과 우선순위, `SCHED_RR`의 동작 (영문)

<a id="lesson-mlfq-scheduler"></a>

### 3. 다단계 피드백 큐(MLFQ)

핵심 · 30분 · [본문 원본](../../src/content/modules/cpu-scheduling/mlfq-scheduler.ts) · [실습 원본](../../src/content/modules/cpu-scheduling/labs/mlfq-scheduler.ts)

**학습 목표:** MLFQ의 다섯 규칙으로 작업의 큐 이동을 추적하고, 규칙마다 막으려는 문제를 설명한다.

**쓰이는 곳:** 컴퓨터에서는 짧게 반응해야 하는 편집기와 오래 계산하는 컴파일러가 함께 실행된다. 사용자가 종류를 알려 주지 않아도 운영체제가 지난 행동을 보고 구분하는 방법이 필요하다.

**본문 절:** 두 목표를 함께 이루려면 · 다섯 가지 규칙 · 규칙대로 추적하기 · 규칙 4: 나누어 써도 합으로 센다 · 규칙 5: 주기적으로 모두 올린다 · 실제 운영체제에서는

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` MLFQ 스케줄러 완성하기

**서술형**

- `d1` MLFQ에서 규칙 5(주기적으로 모두 올리기)를 없앴을 때 생기는 문제 두 가지를 쓰고, 주기를 아주 짧게 잡으면 어떤 문제가 생기는지 쓰라.

**참고 자료**

- [OSTEP · Scheduling: The Multi-Level Feedback Queue](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched-mlfq.pdf) — 규칙을 하나씩 고쳐 가며 다섯 규칙에 이르는 과정 (영문)
- [OSTEP 한국어판](https://pages.cs.wisc.edu/~remzi/OSTEP/Korean/) — 멀티 레벨 피드백 큐를 포함한 한국어 번역 PDF 모음

## 심화 레슨

<a id="lesson-linux-fair-scheduling"></a>

### 4. 리눅스의 공정 스케줄링: vruntime, nice와 여러 코어

심화 · 20분 · [본문 원본](../../src/content/modules/cpu-scheduling/linux-fair-scheduling.ts) · [실습 원본](../../src/content/modules/cpu-scheduling/labs/linux-fair-scheduling.ts)

**학습 목표:** 가중치와 가상 실행 시간으로 작업별 CPU 몫을 계산하고, nice 값과 코어 배치를 바꾸었을 때의 결과를 예측한다.

**쓰이는 곳:** 서버에서 백업이나 빌드를 돌리면서 서비스를 느리게 하지 않으려면 `nice`와 `taskset`을 쓴다. 값을 얼마로 바꾸면 몫이 몇 %가 되는지 알아야 감으로 고르지 않는다.

**본문 절:** 공정하다는 것의 정의 · vruntime: 가중치로 나눈 실행 시간 · 자다 깬 작업의 vruntime · EEVDF: 언제 실행할지까지 정한다 · 코어가 여러 개일 때

**구성:** 확인 문제 3 · 실습 1 · 코드 셀 1

**실습**

- `ex1` vruntime 스케줄러와 자다 깬 작업

**참고 자료**

- [Linux 커널 문서 · EEVDF Scheduler](https://docs.kernel.org/scheduler/sched-eevdf.html) — 자격, 가상 마감 시각과 뒤처진 양의 처리 (영문)
- [Linux 커널 문서 · CFS Scheduler](https://docs.kernel.org/scheduler/sched-design-CFS.html) — vruntime을 처음 도입한 스케줄러의 설계 (영문)
- [OSTEP · Multiprocessor Scheduling](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched-multi.pdf) — 캐시 친화성과 부하 균형 (영문)

## 백지 복습

1. 반환 시간, 대기 시간, 응답 시간의 계산식을 각각 쓰라.
2. 실행 시간이 24, 3, 3초인 작업이 동시에 도착했을 때 FCFS와 SJF의 평균 대기 시간을 구하라.
3. 라운드 로빈에서 할당 시간을 줄일 때 좋아지는 것과 나빠지는 것을 하나씩 쓰라.
4. 기아가 무엇인지, 에이징이 이를 어떻게 막는지 쓰라.
5. MLFQ의 다섯 규칙을 쓰고, 규칙마다 막으려는 문제를 짝지으라.
