<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# CA-4 프로세서의 구조와 파이프라인

[전체 목차](README.md) · 트랙 CA 컴퓨터 구조론 · [모듈 원본](../../src/content/modules/processor-datapath-pipeline/index.ts)

명령어를 실행하는 데이터패스와 제어 장치를 설계하고, 파이프라인의 해저드와 분기 예측이 성능에 주는 영향을 분석한다.

## 목표 문제

지금까지 명령어의 형식과 ALU, 레지스터 파일을 따로 배웠다. 이 모듈에서는 이 부품을 연결해 RISC-V 명령어를 실행하는 프로세서를 설계한다.

먼저 명령어를 한 클록에 하나씩 실행하는 회로를 완성하고, 가장 느린 명령어 때문에 낭비되는 시간을 확인한다. 이어서 실행을 다섯 단계로 나누어 겹쳐 실행하고, 이때 생기는 문제를 전달과 분기 예측으로 해결한다.

## 학습 목표

- 명령어마다 값이 지나는 경로를 표시하고, 부품의 지연에서 클록 주기를 구한다.
- 명령어의 비트에서 제어 신호를 구하는 진리표와 논리식을 작성한다.
- 파이프라인의 클록 주기와 전체 실행 시간을 계산하고, 응답 시간과 처리량의 변화를 구분한다.
- 데이터 해저드를 찾아 정지와 전달, 재배치를 사용했을 때의 클록 수를 비교한다.
- 분기 예측기의 상태를 추적하고 예측 오류가 CPI에 주는 영향을 계산한다.

## 완료 점검

`lw` 다음에 그 값을 사용하는 `add`가 있는 프로그램의 시간표를 전달을 사용해 작성하고, 정지가 남는 이유와 재배치로 없애는 방법을 설명한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [단일 사이클 데이터패스](#lesson-single-cycle-datapath) | 핵심 | 40분 | — |
| 2 | [제어 장치의 설계](#lesson-control-unit-design) | 핵심 | 40분 | — |
| 3 | [파이프라인의 구조와 성능](#lesson-pipelining-throughput) | 핵심 | 40분 | — |
| 4 | [데이터 해저드와 전달](#lesson-data-hazards-forwarding) | 핵심 | 40분 | — |
| 5 | [제어 해저드와 분기 예측](#lesson-control-hazards-branch-prediction) | 핵심 | 40분 | — |
| 6 | [슈퍼스칼라와 비순차 실행](#lesson-superscalar-out-of-order) | 심화 | 40분 | — |

## 핵심 레슨

<a id="lesson-single-cycle-datapath"></a>

### 1. 단일 사이클 데이터패스

핵심 · 40분 · [본문 원본](../../src/content/modules/processor-datapath-pipeline/single-cycle-datapath.ts) · [실습 원본](../../src/content/modules/processor-datapath-pipeline/labs/single-cycle-datapath.ts)

**학습 목표:** 명령어를 한 클록에 하나씩 실행하는 데이터패스를 구성하고, 명령어마다 값이 지나는 경로와 필요한 시간을 구한다.

**쓰이는 곳:** 레지스터 파일과 ALU, 메모리를 연결하면 명령어를 실행하는 회로가 된다. 이 회로에서 명령어마다 걸리는 시간을 구해 보면, 실제 프로세서가 실행을 여러 단계로 나누는 이유를 이해할 수 있다.

**본문 절:** 실행할 명령어와 필요한 부품 · 명령어의 종류마다 필요한 경로 · 한 클록 동안 일어나는 일 · 가장 느린 명령어가 정하는 클록 주기 · 명령어의 비율로 낭비되는 시간 구하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 즉시값 생성기 만들기
- `ex2` 명령어 하나를 실행하는 클록

**브라우저 실험 · 명령어마다 값이 지나는 경로 비교하기**

1. `add`와 `lw`를 차례로 고르고, 색칠된 경로에서 다른 부분을 찾으십시오.
2. 여섯 명령어에 필요한 시간을 기록하고, 클록 주기를 정하는 명령어를 찾으십시오.
3. 두 `beq`를 비교하고, 다음 PC가 달라지는 이유를 $Z$로 설명하십시오.

**서술형**

- `d1` `sw a1, 4(a0)`을 실행할 때 값이 지나는 부품을 순서대로 쓰고, 각 부품이 하는 일을 설명하라.

**참고 자료**

- [Wikipedia · Datapath](https://en.wikipedia.org/wiki/Datapath) — 데이터패스의 구성 요소 (영문)
- [RISC-V Unprivileged ISA · RV32I Base Integer Instruction Set](https://docs.riscv.org/reference/isa/unpriv/rv32.html) — 명령어의 형식과 동작의 정의 (영문)

<a id="lesson-control-unit-design"></a>

### 2. 제어 장치의 설계

핵심 · 40분 · [본문 원본](../../src/content/modules/processor-datapath-pipeline/control-unit-design.ts) · [실습 원본](../../src/content/modules/processor-datapath-pipeline/labs/control-unit-design.ts)

**학습 목표:** 명령어의 비트에서 제어 신호를 구하는 진리표를 작성하고, 이를 논리식으로 구현한다.

**쓰이는 곳:** 데이터패스의 멀티플렉서와 쓰기 신호를 올바르게 정해야 명령어가 의도한 대로 실행된다. 제어 장치를 직접 설계하면, 명령어를 하나 추가할 때 회로의 어느 부분을 고쳐야 하는지 알 수 있다.

**본문 절:** 데이터패스에 필요한 제어 신호 · 명령어마다 신호를 정하는 진리표 · ALU의 신호를 두 단계로 정하기 · 진리표를 논리식으로 바꾸기 · 명령어를 추가하는 방법 · 논리식이 진리표와 같은지 확인하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 명령어에서 제어 신호 구하기
- `ex2` 논리식 확인과 고장 난 신호의 영향

**브라우저 실험 · 잘못된 제어 신호의 결과 확인하기**

1. `lw`에서 `MemToReg`를 0으로 바꾸고, `t0`에 저장되는 값이 무엇인지 설명하십시오.
2. `sw`에서 `RegWrite`를 1로 바꾸고, 어느 레지스터가 바뀌는지 확인하십시오. 그 번호가 명령어의 어느 필드에서 나왔는지 설명하십시오.
3. `sw`와 `beq`에서 `MemToReg`를 바꾸고 결과가 달라지는지 확인하십시오.

**서술형**

- `d1` `sw`의 제어 신호에서 `MemToReg`는 무관항으로 둘 수 있지만 `RegWrite`는 0이어야 하는 이유를 설명하라.

**참고 자료**

- [Wikipedia · Control unit](https://en.wikipedia.org/wiki/Control_unit) — 하드와이어드 제어와 마이크로프로그램 제어의 구조 (영문)
- [RISC-V Unprivileged ISA · RV32/64G Instruction Set Listings](https://docs.riscv.org/reference/isa/unpriv/rv-32-64g.html) — 명령어마다의 opcode와 funct 필드 (영문)

<a id="lesson-pipelining-throughput"></a>

### 3. 파이프라인의 구조와 성능

핵심 · 40분 · [본문 원본](../../src/content/modules/processor-datapath-pipeline/pipelining-throughput.ts) · [실습 원본](../../src/content/modules/processor-datapath-pipeline/labs/pipelining-throughput.ts)

**학습 목표:** 명령어의 실행을 다섯 단계로 나누어 겹쳐 실행하는 구조를 설명하고, 단계의 지연에서 클록 주기와 실행 시간을 계산한다.

**쓰이는 곳:** 오늘날의 프로세서는 대부분 명령어를 겹쳐 실행한다. 파이프라인을 이해하면 클록 주파수가 정해지는 원리와, 분기나 메모리 접근이 프로그램을 느리게 하는 이유를 설명할 수 있다.

**본문 절:** 부품이 새로운 계산을 하지 않는 시간 · 명령어 실행의 다섯 단계 · 단계 사이의 값을 저장하는 레지스터 · 실행 시간과 성능 향상 · 단계를 계속 늘릴 수 없는 이유 · 단계의 지연으로 실행 시간 계산하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 단계의 지연으로 실행 시간 구하기
- `ex2` 클록마다 단계에 있는 명령어 찾기

**브라우저 실험 · 단계를 나누는 방법과 실행 시간 비교하기**

1. 명령어의 수를 1,000,000으로 두고 단계의 수를 차례로 바꾸며 클록 주기와 배수를 기록하십시오.
2. 2단계와 5단계에서 남는 시간이 가장 긴 단계를 찾고, 성능 향상이 단계의 수보다 작은 이유를 설명하십시오.
3. 레지스터의 지연을 0에서 60 ps까지 늘리면서 5단계와 8단계의 배수가 얼마나 줄어드는지 비교하십시오.

**서술형**

- `d1` 파이프라인 레지스터에 계산한 값뿐 아니라 rd의 번호와 `RegWrite`도 저장해야 하는 이유를 설명하라.

**참고 자료**

- [Wikipedia · Classic RISC pipeline](https://en.wikipedia.org/wiki/Classic_RISC_pipeline) — 다섯 단계의 구성과 단계마다 하는 일 (영문)
- [Wikipedia · Instruction pipelining](https://en.wikipedia.org/wiki/Instruction_pipelining) — 파이프라인의 원리와 프로세서마다의 단계 수 (영문)

<a id="lesson-data-hazards-forwarding"></a>

### 4. 데이터 해저드와 전달

핵심 · 40분 · [본문 원본](../../src/content/modules/processor-datapath-pipeline/data-hazards-forwarding.ts) · [실습 원본](../../src/content/modules/processor-datapath-pipeline/labs/data-hazards-forwarding.ts)

**학습 목표:** 파이프라인에서 데이터 해저드를 찾고, 정지와 전달, 명령어 재배치를 사용했을 때의 클록 수를 계산한다.

**쓰이는 곳:** 앞 명령어의 결과를 바로 사용하는 코드는 매우 흔하다. 파이프라인이 이런 코드를 어떻게 처리하는지 알면, 명령어의 순서만 바꾸어도 실행 시간이 달라지는 이유를 설명할 수 있다.

**본문 절:** 다음 명령어를 바로 실행할 수 없는 상황 · 저장되기 전의 값을 읽는 문제 · 값이 저장될 때까지 정지하기 · 계산이 끝난 값을 바로 보내기 · 전달해도 기다려야 하는 적재 명령어 · 명령어의 순서를 바꾸어 정지 없애기 · 정지와 전달의 클록 수를 코드로 비교하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 전달 장치와 정지 판정 회로
- `ex2` 명령어를 바꾸어도 되는지 확인하기

**브라우저 실험 · 정지와 전달의 시간표 비교하기**

1. "계산 결과 사용"에서 정지와 전달을 번갈아 고르고, 클록 수와 화살표의 색을 확인하십시오.
2. "적재 직후 사용"에서 전달을 골라도 정지가 남는 이유를 화살표의 위치로 설명하십시오.
3. "재배치 전"과 "재배치 후"를 전달로 실행하고, 정지가 없어진 명령어를 찾으십시오.

**서술형**

- `d1` `lw t0, 0(a0)` 바로 다음에 `add t1, t0, a1`이 오면 전달을 사용해도 정지해야 하는 이유를 클록 번호를 들어 설명하라.

**참고 자료**

- [Wikipedia · Hazard (computer architecture)](https://en.wikipedia.org/wiki/Hazard_(computer_architecture)) — 세 가지 해저드와 해결 방법 (영문)
- [Wikipedia · Operand forwarding](https://en.wikipedia.org/wiki/Operand_forwarding) — 전달 경로의 구조 (영문)

<a id="lesson-control-hazards-branch-prediction"></a>

### 5. 제어 해저드와 분기 예측

핵심 · 40분 · [본문 원본](../../src/content/modules/processor-datapath-pipeline/control-hazards-branch-prediction.ts) · [실습 원본](../../src/content/modules/processor-datapath-pipeline/labs/control-hazards-branch-prediction.ts)

**학습 목표:** 분기 때문에 잃는 클록을 구하고, 1비트와 2비트 예측기의 동작을 추적해 정확도와 CPI를 계산한다.

**쓰이는 곳:** 조건문과 반복문이 있는 프로그램은 몇 개의 명령어마다 분기를 만난다. 분기 예측을 이해하면 같은 코드가 데이터에 따라 몇 배까지 느려지는 이유를 설명할 수 있다.

**본문 절:** 분기의 결과를 알기 전에 인출하는 명령어 · 결과를 미리 정하고 실행하기 · 이전 결과를 기록해 예측하기 · 분기마다 기록을 저장하는 표 · 예측 오류가 CPI에 주는 영향 · 정렬한 배열과 정렬하지 않은 배열 비교하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 포화 카운터 예측기의 오류 세기
- `ex2` 분기 이력 표로 프로그램의 분기 예측하기

**브라우저 실험 · 분기의 규칙에 따른 예측 정확도 비교하기**

1. "반복문(5회)"에서 한 단계씩 실행하고, 두 번째 반복문부터 1비트와 2비트 예측기가 틀린 위치를 찾으십시오.
2. "번갈아 이동"에서 끝까지 실행하고, 1비트 예측기가 한 번도 맞히지 못하는 이유를 설명하십시오.
3. "대부분 이동 안 함"과 "규칙 없음"의 정확도를 비교하고, 예측이 도움이 되는 조건을 쓰십시오.

**서술형**

- `d1` 다섯 번 반복하는 반복문을 여러 번 실행할 때 1비트 예측기는 매번 두 번 틀리고 2비트 예측기는 한 번만 틀리는 이유를 설명하라.

**참고 자료**

- [Dan Luu · Branch prediction](https://danluu.com/branch-prediction/) — 정적 예측부터 최근 예측기까지의 구조와 정확도 (영문)
- [Wikipedia · Branch predictor](https://en.wikipedia.org/wiki/Branch_predictor) — 예측기의 종류와 분기 대상 버퍼 (영문)

## 심화 레슨

<a id="lesson-superscalar-out-of-order"></a>

### 6. 슈퍼스칼라와 비순차 실행

심화 · 40분 · [본문 원본](../../src/content/modules/processor-datapath-pipeline/superscalar-out-of-order.ts) · [실습 원본](../../src/content/modules/processor-datapath-pipeline/labs/superscalar-out-of-order.ts)

**학습 목표:** 명령어 사이의 세 가지 의존을 구분하고, 발행 폭과 비순차 실행, 레지스터 이름 바꾸기가 클록 수를 줄이는 과정을 추적한다.

**쓰이는 곳:** 오늘날의 컴퓨터와 스마트폰의 고성능 프로세서는 클록마다 여러 명령어를 실행한다. 그 원리와 한계를 알면 프로세서의 IPC가 프로그램마다 다른 이유를 설명할 수 있다.

**본문 절:** CPI를 1보다 작게 만드는 방법 · 명령어 사이의 세 가지 의존 · 준비된 명령어부터 실행하기 · 레지스터 이름 바꾸기 · 결과를 프로그램의 순서대로 확정하기 · 발행 폭을 늘려도 IPC가 그만큼 늘지 않는 이유 · 의존 관계로 필요한 클록 수 구하기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 의존 찾기와 레지스터 이름 바꾸기
- `ex2` 발행 시간표 만들기

**브라우저 실험 · 발행 폭과 실행 순서를 바꾸며 클록 수 비교하기**

1. 프로그램 순서에서 발행 폭을 1, 2, 4로 바꾸고 클록 수를 기록하십시오. 폭 4가 폭 2보다 빠르지 않은 이유를 설명하십시오.
2. 발행 폭을 2로 두고 비순차로 바꾸어, 먼저 실행되는 명령어를 찾으십시오.
3. 이름 바꾸기를 사용하고 두 번째 `lw`의 시작 클록이 어떻게 달라지는지 확인하십시오.

**서술형**

- `d1` 레지스터 이름 바꾸기가 WAR와 WAW는 없애지만 RAW는 없애지 못하는 이유를 설명하라.

**참고 자료**

- [Wikipedia · Superscalar processor](https://en.wikipedia.org/wiki/Superscalar_processor) — 발행 폭과 성능의 한계 (영문)
- [Wikipedia · Out-of-order execution](https://en.wikipedia.org/wiki/Out-of-order_execution) — 비순차 실행의 단계와 역사 (영문)
- [Wikipedia · Register renaming](https://en.wikipedia.org/wiki/Register_renaming) — 이름 바꾸기로 의존을 없애는 과정 (영문)

## 백지 복습

1. 단일 사이클 데이터패스를 그리고, `lw`를 실행할 때 값이 지나는 부품을 순서대로 쓰라.
2. R 형식, `addi`, `lw`, `sw`, `beq`의 제어 신호를 표로 쓰고, 무관항으로 둘 수 있는 신호와 반드시 0이어야 하는 신호를 구분하라.
3. 단계의 지연이 200, 100, 200, 200, 100 ps일 때 단일 사이클과 파이프라인의 클록 주기, 명령어 100만 개의 실행 시간을 계산하라.
4. `add` 다음에 그 결과를 읽는 `sub`가 있을 때의 시간표를 정지와 전달의 두 방법으로 그리고, `lw` 다음에 바로 사용하는 경우와 비교하라.
5. 2비트 예측기의 상태 전이도를 그리고, 다섯 번 반복하는 반복문에서 1비트 예측기보다 오류가 적은 이유를 설명하라.
