<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# OS-6 파일 시스템과 저장 장치

[전체 목차](README.md) · 트랙 OS 운영체제 · [모듈 원본](../../src/content/modules/storage-file-systems/index.ts)

디스크 스케줄링, inode와 블록 할당, 저널링을 구현하고, 마지막 프로젝트에서 앞의 내용을 하나로 묶는다.

## 목표 문제

디스크가 가득 찬 서버에서 40 GB짜리 로그를 지웠지만 빈 공간이 늘지 않는다. 급히 서버를 다시 켜자 설정 파일 하나가 비어 있다. 파일의 이름, inode, 블록이 어떻게 이어지는지와 쓰기가 디스크에 닿는 순서를 따라가 두 문제의 원인을 찾고 되풀이되지 않게 고친다.

## 학습 목표

- 하드 디스크의 접근 시간을 계산하고 디스크 스케줄링 방법의 이동 거리와 공평함을 비교한다.
- 경로 해석, 링크 수, 권한으로 파일을 열고 지울 때의 결과를 판단한다.
- inode의 블록 포인터를 따라가 파일의 위치를 블록으로 바꾸고 파일 크기의 한계를 계산한다.
- 저널로 크래시 일관성을 지키는 과정을 구현하고 fsync가 필요한 곳을 판단한다.
- 스케줄러, 페이지 교체, 파일 시스템을 묶어 서로 주는 영향을 측정한다.

## 완료 점검

블록 포인터 추적, 비트맵 할당, 저널 복구, 전원이 꺼져도 안전한 저장을 구현하고, 미니 운영체제 시뮬레이터의 자동 테스트를 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [저장 장치와 디스크 스케줄링](#lesson-storage-io-disk-scheduling) | 핵심 | 30분 | — |
| 2 | [파일, 디렉터리, inode](#lesson-files-directories-inodes) | 핵심 | 35분 | — |
| 3 | [블록 할당과 파일의 크기](#lesson-file-allocation-blocks) | 핵심 | 35분 | — |
| 4 | [전원 차단과 저널링](#lesson-crash-consistency-journaling) | 핵심 | 35분 | — |
| 5 | [가상 머신과 컨테이너](#lesson-virtualization-containers) | 심화 | 20분 | — |

## 핵심 레슨

<a id="lesson-storage-io-disk-scheduling"></a>

### 1. 저장 장치와 디스크 스케줄링

핵심 · 30분 · [본문 원본](../../src/content/modules/storage-file-systems/storage-io-disk-scheduling.ts) · [실습 원본](../../src/content/modules/storage-file-systems/labs/storage-io-disk-scheduling.ts)

**학습 목표:** 하드 디스크의 접근 시간을 계산하고, 요청 순서를 바꾸는 네 가지 방법의 헤드 이동 거리를 비교한다.

**쓰이는 곳:** 하드 디스크에서 4 KiB를 1,000번 읽는 데 12초가 걸릴 수도 있고 0.03초가 걸릴 수도 있다. 읽는 양은 같고 위치만 다르다. 이 차이를 알면 데이터베이스와 파일 시스템이 데이터를 이어서 쓰려고 애쓰는 이유가 보인다.

**본문 절:** 운영체제가 장치와 일하는 방법 · 하드 디스크의 시간은 움직이는 데 쓰인다 · 요청의 순서를 바꾼다 · SSD는 움직이지 않는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 접근 시간과 헤드 이동 거리

**브라우저 실험 · 디스크 헤드의 이동 경로 비교하기**

1. 헤드 시작 위치를 53에 두고 FCFS, SSTF, SCAN, C-LOOK을 차례로 골라 헤드 이동 거리를 기록하십시오.
2. SCAN에서 처음 방향을 `바깥쪽(199) 방향`으로 바꾸고 이동 거리가 어떻게 달라지는지 확인하십시오.
3. SSTF에서 헤드 시작 위치를 100 근처로 옮기며, 가장 마지막에 처리되는 요청이 무엇인지 살펴보십시오.

**서술형**

- `d1` 하드 디스크에서 초당 처리하는 무작위 4 KiB 읽기의 수를 계산하고, 디스크를 회전수가 두 배인 것으로 바꾸면 성능이 두 배가 되지 않는 까닭을 설명하라. 탐색 시간은 평균 8 ms, 회전수는 7,200 RPM, 전송 시간은 0.02 ms다.

**참고 자료**

- [OSTEP · Hard Disk Drives](https://pages.cs.wisc.edu/~remzi/OSTEP/file-disks.pdf) — 접근 시간의 계산과 디스크 스케줄링 (영문)
- [OSTEP · Flash-based SSDs](https://pages.cs.wisc.edu/~remzi/OSTEP/file-ssd.pdf) — 페이지와 블록, 지우기의 제약과 쓰기 증폭 (영문)
- [Linux 커널 문서 · Block](https://docs.kernel.org/block/index.html) — 블록 계층과 I/O 스케줄러 문서의 목차 (영문)

<a id="lesson-files-directories-inodes"></a>

### 2. 파일, 디렉터리, inode

핵심 · 35분 · [본문 원본](../../src/content/modules/storage-file-systems/files-directories-inodes.ts) · [실습 원본](../../src/content/modules/storage-file-systems/labs/files-directories-inodes.ts)

**학습 목표:** 경로를 inode로 바꾸는 과정을 따라가고, 링크와 권한에 따라 파일을 지우거나 고칠 때의 결과를 판단한다.

**쓰이는 곳:** 디스크가 가득 차서 10 GB짜리 로그를 지웠는데 빈 공간이 늘지 않는 일이 있다. 읽기 전용 파일이 지워지기도 한다. 이름과 inode, 열린 파일의 관계를 알면 두 현상을 모두 설명하고 해결할 수 있다.

**본문 절:** 이름, 정보, 내용은 따로 저장된다 · 경로를 따라가는 과정 · 열린 파일 · 하드 링크와 심볼릭 링크 · 지운다는 것의 뜻 · 권한

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 경로 따라가기와 권한 확인
- `ex2` 링크 수로 공간 돌려받기

**서술형**

- `d1` 디스크 사용률이 100%라 운영자가 40 GB짜리 로그 파일을 rm으로 지웠지만 df의 빈 공간이 그대로다. 원인을 링크 수와 열린 파일로 설명하고, 확인 방법과 해결 방법을 쓰라.

**참고 자료**

- [OSTEP · Files and Directories](https://pages.cs.wisc.edu/~remzi/OSTEP/file-intro.pdf) — 파일 시스템 콜, 링크, 권한과 열린 파일 표 (영문)
- [Linux man-pages · inode(7)](https://man7.org/linux/man-pages/man7/inode.7.html) — inode에 담기는 정보와 권한 비트 (영문)
- [Linux man-pages · path_resolution(7)](https://man7.org/linux/man-pages/man7/path_resolution.7.html) — 경로를 inode로 바꾸는 규칙과 필요한 권한 (영문)

<a id="lesson-file-allocation-blocks"></a>

### 3. 블록 할당과 파일의 크기

핵심 · 35분 · [본문 원본](../../src/content/modules/storage-file-systems/file-allocation-blocks.ts) · [실습 원본](../../src/content/modules/storage-file-systems/labs/file-allocation-blocks.ts)

**학습 목표:** 세 가지 할당 방법을 비교하고, inode의 블록 포인터를 따라가 파일의 위치를 데이터 블록으로 바꾸며, 파일 크기의 한계를 계산한다.

**쓰이는 곳:** 빈 공간이 절반이나 남았는데 "No space left on device"가 나오고, 1 GiB라고 적힌 파일이 디스크를 전혀 차지하지 않기도 한다. 파일 시스템이 블록을 어떻게 적어 두는지 알면 이런 숫자를 읽을 수 있다.

**본문 절:** 디스크를 블록으로 나눈다 · 파일의 블록을 기억하는 세 가지 방법 · inode의 블록 포인터 · 이어진 블록은 묶어서 적는다 · 파일의 크기와 차지하는 공간

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 3 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 블록 포인터 따라가기
- `ex2` 비트맵과 익스텐트
- `ex3` C로 블록 비트맵 다루기 (C · 선택)

**서술형**

- `d1` 블록 크기가 1 KiB이고 포인터가 4바이트인 파일 시스템에서 직접 12개와 단일·이중 간접 포인터 하나씩으로 나타낼 수 있는 가장 큰 파일의 크기를 구하고, 블록 크기를 4 KiB로 키우면 한계와 낭비가 어떻게 달라지는지 쓰라.

**참고 자료**

- [OSTEP · File System Implementation](https://pages.cs.wisc.edu/~remzi/OSTEP/file-implementation.pdf) — 디스크 배치, 비트맵, 간접 포인터의 구조 (영문)
- [OSTEP · Locality and The Fast File System](https://pages.cs.wisc.edu/~remzi/OSTEP/file-ffs.pdf) — 관련된 데이터를 가까이 두는 방법 (영문)
- [Linux 커널 문서 · ext4 Index Nodes](https://docs.kernel.org/filesystems/ext4/inodes.html) — ext4 inode의 필드와 익스텐트 트리 (영문)

<a id="lesson-crash-consistency-journaling"></a>

### 4. 전원 차단과 저널링

핵심 · 35분 · [본문 원본](../../src/content/modules/storage-file-systems/crash-consistency-journaling.ts) · [실습 원본](../../src/content/modules/storage-file-systems/labs/crash-consistency-journaling.ts)

**학습 목표:** 쓰는 도중 전원이 꺼졌을 때 생기는 불일치를 구분하고, 저널로 복구하는 과정을 구현하며, 파일을 안전하게 바꾸는 순서를 설명한다.

**쓰이는 곳:** 설정 파일을 저장하던 중 서버가 꺼지고, 다시 켜 보니 파일이 비어 있다. 프로그램에는 오류가 없었고 write도 성공했다. 데이터베이스와 편집기가 이 문제를 피하는 방법이 파일 시스템의 저널과 같은 원리다.

**본문 절:** 한 번 덧붙이는 데 세 곳을 고친다 · 저널: 고치기 전에 먼저 적는다 · 데이터까지 저널에 적을 것인가 · write가 성공해도 저장된 것은 아니다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · Colab 코드 1

**실습**

- `ex1` 저널로 복구하기
- `ex2` 언제 꺼져도 안전한 저장

**서술형**

- `d1` 설정 파일을 저장하는 프로그램이 파일을 쓰기 모드로 열어 새 내용을 쓰고 닫는다. 저장 직후 전원이 꺼지자 파일이 비어 있었다. 원인을 설명하고, 어느 순간에 꺼져도 옛 내용이나 새 내용이 온전히 남는 순서를 쓰라.

**참고 자료**

- [OSTEP · Crash Consistency: FSCK and Journaling](https://pages.cs.wisc.edu/~remzi/OSTEP/file-journaling.pdf) — 덧붙이기의 여섯 가지 불일치와 저널링 단계 (영문)
- [Linux 커널 문서 · ext4 General Information](https://docs.kernel.org/admin-guide/ext4.html) — journal·ordered·writeback 방식의 설명 (영문)
- [Linux man-pages · fsync(2)](https://man7.org/linux/man-pages/man2/fsync.2.html) — 저장이 보장되는 범위와 디렉터리를 따로 저장해야 하는 까닭 (영문)

## 심화 레슨

<a id="lesson-virtualization-containers"></a>

### 5. 가상 머신과 컨테이너

심화 · 20분 · [본문 원본](../../src/content/modules/storage-file-systems/virtualization-containers.ts) · [실습 원본](../../src/content/modules/storage-file-systems/labs/virtualization-containers.ts)

**학습 목표:** 가상 머신과 컨테이너가 나누는 경계를 비교하고, 이름공간·cgroup·겹친 파일 시스템으로 컨테이너의 동작을 설명한다.

**쓰이는 곳:** CPU 사용률이 60%인 컨테이너의 응답이 갑자기 느려지거나, 컨테이너 안에서 저장한 파일이 다시 시작하면 사라진다. 컨테이너가 특별한 기계가 아니라 지금까지 배운 커널 기능의 조합임을 알면 원인을 바로 찾을 수 있다.

**본문 절:** 어디를 나누는가 · 이름공간: 보이는 것을 나눈다 · cgroup: 쓰는 양을 제한한다 · 겹친 파일 시스템

**구성:** 확인 문제 3 · 실습 1 · 코드 셀 1

**실습**

- `ex1` 오버레이 파일 시스템과 CPU 몫

**참고 자료**

- [OSTEP · Virtual Machine Monitors](https://pages.cs.wisc.edu/~remzi/OSTEP/vmm-intro.pdf) — CPU와 메모리를 가상화하는 방법 (영문)
- [Linux man-pages · namespaces(7)](https://man7.org/linux/man-pages/man7/namespaces.7.html) — 이름공간의 종류와 만드는 방법 (영문)
- [Linux 커널 문서 · Control Group v2](https://docs.kernel.org/admin-guide/cgroup-v2.html) — cpu.max와 memory.max의 정확한 뜻 (영문)

## 백지 복습

1. 하드 디스크의 접근 시간을 이루는 세 부분을 쓰고, 흩어진 작은 읽기가 느린 까닭을 설명하라.
2. 하드 링크와 심볼릭 링크의 차이를 inode로 설명하고, 원래 이름을 지웠을 때의 결과를 비교하라.
3. 지운 파일의 공간이 반납되는 두 가지 조건을 쓰라.
4. 블록 4 KiB, 포인터 4바이트에서 직접, 단일, 이중 간접 포인터가 각각 닿는 데이터의 크기를 구하라.
5. 저널링의 네 단계를 차례로 쓰고, 커밋 표시를 따로 쓰는 까닭을 설명하라.

## 과제: 미니 운영체제 시뮬레이터

저장 키 `mini-os-simulator` · 자기 점검 · [과제 원본](../../src/content/modules/storage-file-systems/assignment.ts)

이 트랙에서 배운 스케줄러, 요구 페이징, inode 파일 시스템을 하나의 시뮬레이터로 만듭니다. 세 부분을 각각 완성한 뒤 하나로 묶어, 할당 시간과 프레임 수가 페이지 폴트에 주는 영향을 측정합니다.

**핵심** 단계 세 개(라운드 로빈 스케줄러, LRU 페이지 교체, 파일 시스템)를 먼저 완료하고, **보충** 단계에서 세 부분을 묶어 실행한 뒤 결과를 분석합니다.

### 요구사항

- `round_robin`이 도착 시각과 문맥 교환 비용을 반영한 실행 구간을 만들고 `summary`가 세 지표를 계산한다.
- `Memory`가 여러 프로세스의 페이지를 구분하고 LRU로 교체하며, 고쳐진 페이지를 내보낸 횟수를 센다.
- `FileSystem`이 하드 링크와 부분 읽기를 지원하고, 블록이 모자라면 아무것도 바꾸지 않는다.
- 실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| 문맥 교환 비용이 있는 라운드 로빈 | 핵심 | 코드 `cpu-code` |
| 여러 프로세스가 나누어 쓰는 물리 메모리 | 핵심 | 코드 `memory-code` |
| inode 파일 시스템 | 핵심 | 코드 `fs-code` |
| 세 부분을 묶어 실행하고 분석하기 | 보충 | 코드 `system-code`, 답안 `system-answer`(최소 250자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| 스케줄러와 지표 | 도착 순서, 할당 시간, 문맥 교환 비용을 반영한 구간과 세 지표를 정확히 계산한다. |
| 요구 페이징과 LRU | 프로세스별 페이지를 구분하고 LRU로 교체하며 고쳐진 페이지만 내보낸 횟수로 센다. |
| 파일 시스템 | 하드 링크, 부분 읽기, 공간 반납이 맞고 실패한 쓰기가 상태를 바꾸지 않는다. |
| 통합 실행 | 실행 구간에 맞추어 주소에 접근하고 끝난 프로그램의 메모리와 기록을 처리한다. |
| 결과 분석 | 작업 집합과 할당 시간의 관계를 수치로 설명하고, 전원 차단 뒤의 상태와 저널의 순서를 구체적으로 쓴다. |

### 자동 테스트

- `cpu`: 도착 시각과 문맥 교환 비용을 반영한 실행 구간
- `cpu`: 반환 시간, 응답 시간, CPU 사용률
- `memory`: 프로세스를 구분하는 LRU 교체
- `memory`: 고쳐진 페이지를 내보낸 횟수와 프레임 반납
- `fs`: 저장, 부분 읽기, 하드 링크
- `fs`: 블록이 모자라면 아무것도 바꾸지 않는다
- `system`: 할당 시간과 프레임 수에 따른 폴트 수

### 선택 심화 문제

- `ch1` Clock으로 바꾼 페이지 교체
- `ch2` 어느 순간에 꺼져도 복구되는 쓰기
