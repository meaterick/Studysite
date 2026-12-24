<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# OS-5 메모리 관리

[전체 목차](README.md) · 트랙 OS 운영체제 · [모듈 원본](../../src/content/modules/memory-management/index.ts)

가상 주소를 물리 주소로 바꾸는 페이징과 TLB, 요구 페이징, 페이지 교체를 계산하고 구현한다.

## 목표 문제

메모리 16 GiB인 서버가 있다. 프로세스들의 가상 메모리를 더하면 200 GiB인데도 잘 돌아가다가, 작업을 하나 더 실행한 순간 CPU 사용률이 떨어지며 거의 멈추었다. 주소가 바뀌는 과정과 페이지 폴트의 비용을 계산하고, 작업 집합의 크기로 원인을 찾아 함께 실행할 수 있는 작업 수를 정한다.

## 학습 목표

- 가상 주소를 페이지 번호와 오프셋으로 나누어 물리 주소로 바꾸고 권한을 확인한다.
- 외부 단편화와 내부 단편화를 구분하고 배치 방법에 따른 할당 결과를 계산한다.
- TLB 적중률과 페이지 폴트 비율로 유효 접근 시간을 계산하고 접근 순서의 영향을 설명한다.
- FIFO·OPT·LRU·Clock의 폴트 수를 비교하고 작업 집합으로 스래싱을 진단한다.

## 완료 점검

연속 할당기, 권한을 확인하는 주소 변환, TLB 적중률 측정, 쓰기 시 복사, LRU와 OPT를 구현해 자동 테스트를 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [주소 변환과 메모리 단편화](#lesson-address-translation-fragmentation) | 핵심 | 25분 | — |
| 2 | [페이징과 TLB](#lesson-paging-tlb) | 핵심 | 40분 | — |
| 3 | [요구 페이징과 페이지 폴트](#lesson-demand-paging-faults) | 핵심 | 35분 | — |
| 4 | [페이지 교체와 스래싱](#lesson-page-replacement-thrashing) | 핵심 | 40분 | — |
| 5 | [다단계 페이지 테이블과 큰 페이지](#lesson-multilevel-page-tables) | 심화 | 20분 | — |

## 핵심 레슨

<a id="lesson-address-translation-fragmentation"></a>

### 1. 주소 변환과 메모리 단편화

핵심 · 25분 · [본문 원본](../../src/content/modules/memory-management/address-translation-fragmentation.ts) · [실습 원본](../../src/content/modules/memory-management/labs/address-translation-fragmentation.ts)

**학습 목표:** 베이스와 한계로 가상 주소를 물리 주소로 바꾸고, 배치 방법에 따른 할당 결과와 두 종류의 단편화를 계산한다.

**쓰이는 곳:** 빈 메모리가 959 KiB나 남았는데 426 KiB 할당이 실패할 수 있다. 오래 실행된 서버의 메모리 사용량이 줄지 않는 문제도 원인이 같다. 단편화를 이해하면 다음 레슨의 페이징이 왜 필요한지 알 수 있다.

**본문 절:** 프로그램이 보는 주소와 실제 주소 · 베이스와 한계 레지스터 · 어느 빈 구역에 넣을 것인가 · 외부 단편화와 내부 단편화 · 단편화를 줄이는 방법

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 연속 할당기 만들기
- `ex2` C로 malloc과 free 만들기 (C · 선택)

**서술형**

- `d1` 외부 단편화와 내부 단편화의 차이를 예를 들어 비교하고, 메모리를 모두 4 KiB 단위로 잘라 주면 두 단편화가 각각 어떻게 달라지는지 쓰라.

**참고 자료**

- [OSTEP · Mechanism: Address Translation](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-mechanism.pdf) — 베이스와 한계 레지스터를 이용한 변환과 커널의 역할 (영문)
- [OSTEP · Free-Space Management](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-freespace.pdf) — 배치 방법의 비교, 빈 구역 나누기와 합치기 (영문)

<a id="lesson-paging-tlb"></a>

### 2. 페이징과 TLB

핵심 · 40분 · [본문 원본](../../src/content/modules/memory-management/paging-tlb.ts) · [실습 원본](../../src/content/modules/memory-management/labs/paging-tlb.ts)

**학습 목표:** 가상 주소를 페이지 번호와 오프셋으로 나누어 변환하고, TLB 적중률로 메모리에 접근하는 평균 시간을 계산한다.

**쓰이는 곳:** 같은 배열을 행 순서로 더하면 60 ms, 열 순서로 더하면 570 ms가 걸린다. 계산량은 같은데 열 배 가까이 차이 나는 이유 가운데 하나가 주소 변환이다. 페이지와 TLB를 알면 데이터를 어떤 순서로 읽어야 하는지 판단할 수 있다.

**본문 절:** 같은 크기로 자른다 · 주소를 둘로 나눈다 · 페이지 테이블의 한 줄에 적히는 것 · 변환 때문에 메모리를 두 번 읽는다 · 적중률은 접근하는 순서가 정한다 · 문맥 교환과 TLB

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 3 · 코드 셀 2 · 그림 1

**실습**

- `ex1` MMU 흉내 내기: 주소 변환과 권한 확인
- `ex2` TLB 적중률 재기
- `ex3` C로 페이지 테이블 항목의 비트 다루기 (C · 선택)

**브라우저 실험 · 가상 주소를 나누어 변환하기**

1. 페이지 크기 4 KiB에서 `0x1A2F`를 골라 페이지 번호, 오프셋, 프레임 번호, 물리 주소를 기록하십시오.
2. 같은 주소에서 페이지 크기를 1 KiB와 256 B로 바꾸고, 오프셋 비트 수와 페이지 테이블 항목 수가 어떻게 달라지는지 기록하십시오.
3. 4 KiB로 되돌린 뒤 `0x1FFF`와 `0x2000`의 물리 주소를 비교하십시오.
4. `0x3010`을 골라 존재 비트가 0일 때의 결과를 확인하십시오.

**서술형**

- `d1` 행 하나의 크기가 32 KiB인 배열이 1,000행 있다. TLB가 64칸이고 페이지가 4 KiB일 때, 행 방향으로 읽는 경우와 열 방향으로 읽는 경우의 TLB 적중률이 어떻게 다른지 계산을 곁들여 설명하라. 원소는 8바이트다.

**참고 자료**

- [OSTEP · Paging: Introduction](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-paging.pdf) — 페이지 테이블의 구성과 변환 과정, 접근 횟수의 문제 (영문)
- [OSTEP · Paging: Faster Translations (TLBs)](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-tlbs.pdf) — TLB의 동작, 지역성, 문맥 교환에서의 처리 (영문)

<a id="lesson-demand-paging-faults"></a>

### 3. 요구 페이징과 페이지 폴트

핵심 · 35분 · [본문 원본](../../src/content/modules/memory-management/demand-paging-faults.ts) · [실습 원본](../../src/content/modules/memory-management/labs/demand-paging-faults.ts)

**학습 목표:** 페이지 폴트를 처리하는 순서를 설명하고, 폴트 비율로 유효 접근 시간을 계산하며, 쓰기 시 복사로 fork의 비용을 설명한다.

**쓰이는 곳:** 프로그램이 메모리 64 MiB를 요청해도 실제 사용량은 72 KiB만 늘어난다. 작업 관리자의 가상 메모리와 실제 메모리가 다른 이유이고, 처음 실행할 때만 느린 프로그램이나 디스크를 읽느라 멈추는 서버를 진단하는 근거이기도 하다.

**본문 절:** 쓸 때까지 메모리를 주지 않는다 · 페이지 폴트를 처리하는 순서 · 폴트가 접근 시간에 주는 영향 · fork와 쓰기 시 복사 · 파일도 같은 방법으로 읽는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 폴트 비율과 유효 접근 시간
- `ex2` 쓰기 시 복사 구현하기

**서술형**

- `d1` 메모리를 4 GiB 쓰는 데이터베이스 프로세스가 백업을 위해 fork를 불렀다. fork가 곧바로 4 GiB를 더 쓰지 않는 이유를 설명하고, 백업하는 동안 부모가 데이터를 계속 고치면 메모리 사용량이 어떻게 변하는지 쓰라.

**참고 자료**

- [OSTEP · Beyond Physical Memory: Mechanisms](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys.pdf) — 존재 비트와 페이지 폴트 처리 과정 (영문)
- [Linux 커널 문서 · Memory Management Concepts](https://docs.kernel.org/admin-guide/mm/concepts.html) — 가상 메모리, 페이지 캐시와 익명 메모리의 개요 (영문)
- [Linux man-pages · mmap(2)](https://man7.org/linux/man-pages/man2/mmap.2.html) — 파일과 메모리를 주소 공간에 연결하는 시스템 콜 (영문)

<a id="lesson-page-replacement-thrashing"></a>

### 4. 페이지 교체와 스래싱

핵심 · 40분 · [본문 원본](../../src/content/modules/memory-management/page-replacement-thrashing.ts) · [실습 원본](../../src/content/modules/memory-management/labs/page-replacement-thrashing.ts)

**학습 목표:** FIFO·OPT·LRU·Clock으로 참조열을 따라가며 폴트 수를 비교하고, 작업 집합의 크기로 스래싱을 진단한다.

**쓰이는 곳:** 메모리가 조금 모자라면 조금 느려질 것 같지만, 어느 순간 서버가 거의 멈춘다. 데이터베이스와 웹 캐시도 같은 교체 방법을 쓰므로, 무엇을 남길지 고르는 원리는 운영체제 밖에서도 그대로 쓰인다.

**본문 절:** 빈 프레임이 없을 때 · 프레임을 늘렸는데 폴트가 늘어난다 · Clock: 참조 비트로 LRU를 흉내 낸다 · 스래싱: 일하지 않고 페이지만 바꾼다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` LRU와 OPT의 폴트 수 세기
- `ex2` 작업 집합으로 스래싱 예측하기

**브라우저 실험 · 참조열로 비교하는 페이지 교체**

1. 참조열 `벨레이디 예제`와 FIFO에서 프레임 수를 3개와 4개로 바꾸며 폴트 수를 기록하십시오.
2. 같은 참조열에서 LRU를 골라, 프레임을 늘렸을 때 폴트가 어떻게 달라지는지 비교하십시오.
3. 참조열 `지역성 있는 참조`에서 프레임 3개일 때 네 알고리즘의 폴트 수를 기록하십시오.
4. 참조열 `다섯 페이지 반복`에서 LRU를 고르고 프레임 수를 5개에서 4개로 줄이십시오.

**서술형**

- `d1` 서버의 CPU 사용률이 15%로 낮아 작업을 더 실행했더니 모든 작업이 훨씬 느려졌다. 스래싱으로 설명하고, 이를 확인할 지표와 해결 방법을 쓰라.

**참고 자료**

- [OSTEP · Beyond Physical Memory: Policies](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-beyondphys-policy.pdf) — OPT·FIFO·LRU·Clock의 비교와 스래싱 (영문)
- [OSTEP 한국어판](https://pages.cs.wisc.edu/~remzi/OSTEP/Korean/) — 물리 메모리 크기의 극복을 포함한 한국어 번역 PDF 모음

## 심화 레슨

<a id="lesson-multilevel-page-tables"></a>

### 5. 다단계 페이지 테이블과 큰 페이지

심화 · 20분 · [본문 원본](../../src/content/modules/memory-management/multilevel-page-tables.ts) · [실습 원본](../../src/content/modules/memory-management/labs/multilevel-page-tables.ts)

**학습 목표:** 64비트 가상 주소를 단계별 번호로 나누어 페이지 테이블을 따라가고, 표가 차지하는 메모리와 큰 페이지의 효과를 계산한다.

**쓰이는 곳:** 48비트 주소 공간의 페이지 테이블을 한 장으로 만들면 프로세스마다 512 GiB가 필요하다. 실제로는 몇십 KiB면 된다. 대용량 메모리를 쓰는 데이터베이스가 큰 페이지를 켜는 이유도 같은 구조에서 나온다.

**본문 절:** 표 한 장으로는 만들 수 없다 · 표를 나누고 필요한 것만 만든다 · 줄어든 크기의 대가: 접근 횟수 · 큰 페이지 · 48비트로 모자라면

**구성:** 확인 문제 3 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 4단계 페이지 테이블 따라가기

**참고 자료**

- [OSTEP · Paging: Smaller Tables](https://pages.cs.wisc.edu/~remzi/OSTEP/vm-smalltables.pdf) — 표의 크기를 줄이는 방법과 다단계 표의 추적 예제 (영문)
- [Linux 커널 문서 · x86-64 Memory Management](https://docs.kernel.org/arch/x86/x86_64/mm.html) — 4단계와 5단계 표에서 주소 공간의 배치 (영문)
- [Linux 커널 문서 · Transparent Hugepage Support](https://docs.kernel.org/admin-guide/mm/transhuge.html) — 큰 페이지를 자동으로 쓰는 기능의 설정과 주의점 (영문)

## 백지 복습

1. 외부 단편화와 내부 단편화의 차이를 쓰고, 페이징이 어느 쪽을 없애는지 쓰라.
2. 페이지 크기가 4 KiB이고 페이지 3이 프레임 9에 있을 때 `0x3C10`의 물리 주소를 구하는 과정을 쓰라.
3. TLB 확인 1 ns, 메모리 접근 100 ns, 적중률 95%일 때의 유효 접근 시간을 구하라.
4. 디스크에서 읽어야 하는 페이지 폴트가 처리되는 단계를 차례로 쓰라.
5. 벨레이디의 모순이 무엇인지 쓰고, LRU에서 일어나지 않는 까닭을 설명하라.
