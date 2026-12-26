<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# CA-2 명령어 집합 구조와 RISC-V

[전체 목차](README.md) · 트랙 CA 컴퓨터 구조론 · [모듈 원본](../../src/content/modules/instruction-set-architecture/index.ts)

RISC-V의 산술, 메모리, 분기 명령어로 어셈블리 코드를 작성하고, 함수 호출과 32비트 기계어의 구조를 배운다.

## 목표 문제

앞 모듈의 예제 컴퓨터는 누산기 하나와 간단한 명령어만 사용했다. 이 모듈에서는 실제 제품에 쓰이는 명령어 집합인 RISC-V로 배열, 반복문, 함수를 작성한다.

고급 언어의 문장이 어떤 명령어로 바뀌는지, 명령어가 어떤 비트로 저장되는지를 배운다. 여기서 정한 명령어와 비트의 배치는 뒤에서 프로세서 회로를 설계할 때 그대로 사용한다.

## 학습 목표

- 산술·논리·이동 명령어로 식을 계산하고, 즉시값의 범위와 32비트 결과의 한계를 설명한다.
- 배열 원소의 주소를 계산해 적재와 저장 명령어로 접근한다.
- 조건문과 반복문을 분기 명령어로 옮기고 실행하는 명령어 수를 계산한다.
- 호출 규약에 따라 레지스터를 스택에 저장하고 복원하는 함수를 작성한다.
- 명령어와 32비트 기계어를 서로 바꾼다.

## 완료 점검

배열의 최댓값을 구하는 함수를 RISC-V 어셈블리 코드로 작성하고, 실행하는 명령어의 수와 스택에 저장해야 하는 레지스터를 설명한다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [RISC-V의 레지스터와 산술 명령어](#lesson-isa-registers-arithmetic) | 핵심 | 40분 | — |
| 2 | [메모리에 접근하는 적재와 저장 명령어](#lesson-memory-load-store) | 핵심 | 40분 | — |
| 3 | [분기 명령어로 만드는 조건문과 반복문](#lesson-branches-loops-assembly) | 핵심 | 40분 | — |
| 4 | [함수 호출과 스택](#lesson-procedure-calls-stack) | 핵심 | 40분 | — |
| 5 | [명령어 형식과 32비트 기계어](#lesson-instruction-formats-encoding) | 핵심 | 40분 | — |
| 6 | [주소 지정 방식과 CISC, RISC](#lesson-addressing-modes-risc-cisc) | 보충 | 30분 | — |

## 핵심 레슨

<a id="lesson-isa-registers-arithmetic"></a>

### 1. RISC-V의 레지스터와 산술 명령어

핵심 · 40분 · [본문 원본](../../src/content/modules/instruction-set-architecture/isa-registers-arithmetic.ts) · [실습 원본](../../src/content/modules/instruction-set-architecture/labs/isa-registers-arithmetic.ts)

**학습 목표:** RISC-V의 레지스터와 산술·논리·이동 명령어로 식을 계산하는 프로그램을 작성한다.

**쓰이는 곳:** C와 같은 고급 언어로 쓴 식은 모두 이런 명령어로 바뀌어 실행된다. 명령어 수준에서 계산을 읽을 수 있으면 컴파일러가 만든 코드를 확인할 수 있고, 결과가 32비트를 넘거나 상수가 클 때 생기는 문제의 원인도 찾을 수 있다.

**본문 절:** 이 분야에서 사용할 명령어 집합 · 레지스터 32개 · 레지스터 세 개로 계산하는 명령어 · 명령어에 적은 상수로 계산하기 · 논리 연산과 비트 이동 · 어셈블러가 바꾸어 주는 명령어 · 어셈블리 코드 실행하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 식을 RISC-V 명령어로 옮기기
- `ex2` 산술 명령어의 동작을 함수로 구현하기

**브라우저 실험 · 산술 명령어를 하나씩 실행하기**

1. "(g + h) - (i + j)"를 한 명령어씩 실행하며 `t0`, `t1`, `a0`에 저장되는 값을 기록하십시오.
2. "$x \times 5$"를 실행하고, 이동 명령어와 덧셈이 어떤 값을 만드는지 확인하십시오.
3. "32비트 상수"를 실행하십시오. `li`마다 실제 명령어가 몇 개인지, `0x12345FFF`를 만들 때 `lui`가 저장하는 값이 무엇인지 확인하고 이유를 설명하십시오.

**서술형**

- `d1` RISC-V에는 즉시값을 빼는 명령어와 레지스터의 값을 복사하는 명령어가 따로 없다. 두 동작을 `addi`로 나타내고, 명령어를 따로 만들지 않아서 얻는 장점을 설명하라.

**참고 자료**

- [RISC-V Unprivileged ISA · RV32I Base Integer Instruction Set](https://docs.riscv.org/reference/isa/unpriv/rv32.html) — 레지스터와 산술 명령어의 공식 정의 (영문)
- [MIT Computation Structures · Instruction Set Architectures](https://computationstructures.org/notes/isas/notes.html) — 명령어 집합 구조가 정하는 내용과 설계의 선택 (영문)

<a id="lesson-memory-load-store"></a>

### 2. 메모리에 접근하는 적재와 저장 명령어

핵심 · 40분 · [본문 원본](../../src/content/modules/instruction-set-architecture/memory-load-store.ts) · [실습 원본](../../src/content/modules/instruction-set-architecture/labs/memory-load-store.ts)

**학습 목표:** 배열 원소의 주소를 계산해 적재와 저장 명령어로 읽고 쓰며, 워드의 바이트가 메모리에 저장되는 순서를 설명한다.

**쓰이는 곳:** 배열, 문자열, 구조체는 모두 메모리에 저장된다. 주소를 바이트 단위로 계산하지 못하면 다른 원소를 읽거나 데이터를 덮어쓰게 된다. 바이트를 저장하는 순서는 파일이나 네트워크로 데이터를 주고받을 때도 필요하다.

**본문 절:** 레지스터에 모두 넣을 수 없는 데이터 · 바이트마다 붙은 주소 · 워드를 읽고 쓰는 `lw`와 `sw` · 첨자가 변수일 때의 주소 계산 · 바이트를 저장하는 순서 · 1바이트와 2바이트 단위의 접근 · 배열과 바이트 순서를 코드로 확인하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 배열의 원소를 읽고 쓰는 어셈블리 코드
- `ex2` 바이트 단위 메모리 구현하기

**브라우저 실험 · 배열과 바이트에 접근하기**

1. "A[3] = A[1] + A[2]"를 끝까지 실행하며 접근한 주소와 바뀐 값을 기록하십시오.
2. "A[i] 읽기"에서 `t0`에 저장되는 값이 원소가 아니라 주소임을 확인하십시오.
3. "바이트 읽기"에서 `sw`를 실행한 뒤의 바이트 순서와 `a1`, `a2`, `a3`의 값을 비교하십시오.

**서술형**

- `d1` `a0`에 32비트 정수 배열 $A$의 시작 주소, `a1`에 $i$가 저장되어 있다. $A[i] = A[i] + 5$를 실행하는 RISC-V 코드를 쓰고, 각 명령어가 필요한 이유를 설명하라.

**참고 자료**

- [RISC-V Unprivileged ISA · Load and Store Instructions](https://docs.riscv.org/reference/isa/unpriv/rv32.html) — 적재와 저장 명령어의 주소 계산과 정렬 규칙 (영문)
- [Wikipedia · Endianness](https://en.wikipedia.org/wiki/Endianness) — 두 가지 바이트 순서와 사용하는 분야 (영문)

<a id="lesson-branches-loops-assembly"></a>

### 3. 분기 명령어로 만드는 조건문과 반복문

핵심 · 40분 · [본문 원본](../../src/content/modules/instruction-set-architecture/branches-loops-assembly.ts) · [실습 원본](../../src/content/modules/instruction-set-architecture/labs/branches-loops-assembly.ts)

**학습 목표:** 조건문과 반복문을 분기 명령어로 옮기고, 실행하는 명령어의 수를 계산해 두 코드의 속도를 비교한다.

**쓰이는 곳:** 고급 언어의 if, while, for는 모두 분기 명령어로 바뀐다. 분기가 언제 일어나는지 추적할 수 있으면 반복문이 실행하는 명령어의 수를 계산하고 줄일 수 있다. 분기는 뒤에서 배울 파이프라인의 성능에도 큰 영향을 준다.

**본문 절:** 조건이 맞으면 PC를 바꾸는 명령어 · if와 else 옮기기 · 반복문 옮기기 · 부호 있는 비교와 부호 없는 비교 · 조건을 아래에 두어 명령어 줄이기 · 배열을 순회하는 두 가지 방법 · 두 반복문의 명령어 수 비교하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 조건문과 반복문을 어셈블리 코드로 쓰기
- `ex2` 문자열 길이 코드의 명령어 수 줄이기

**브라우저 실험 · 분기가 일어나는 순간 추적하기**

1. "1부터 4까지의 합"을 한 명령어씩 실행하며 `bgt`가 이동하는 때와 이동하지 않는 때를 구분하십시오.
2. "if와 else"를 끝까지 실행하고, 실행되지 않은 명령어를 찾으십시오.
3. "배열의 최댓값"에서 `ble t2, t0, next`가 이동하는 경우와 이동하지 않는 경우에 `t0`이 어떻게 달라지는지 비교하십시오.

**서술형**

- `d1` 배열에서 양수만 더하는 C 코드 `if (x > 0) s = s + x;`를 분기 명령어로 옮기려 한다. `x`는 `t1`, `s`는 `a2`에 저장되어 있다. 어셈블리 코드를 쓰고, 원래의 조건과 반대인 분기를 사용하는 이유를 설명하라.

**참고 자료**

- [RISC-V Unprivileged ISA · Control Transfer Instructions](https://docs.riscv.org/reference/isa/unpriv/rv32.html) — 조건부 분기와 무조건 이동 명령어의 공식 정의 (영문)
- [MIT Computation Structures · Assembly Language](https://computationstructures.org/notes/assembly/notes.html) — 조건문과 반복문을 어셈블리 코드로 옮기는 방법 (영문)

<a id="lesson-procedure-calls-stack"></a>

### 4. 함수 호출과 스택

핵심 · 40분 · [본문 원본](../../src/content/modules/instruction-set-architecture/procedure-calls-stack.ts) · [실습 원본](../../src/content/modules/instruction-set-architecture/labs/procedure-calls-stack.ts)

**학습 목표:** 함수를 호출하고 돌아오는 명령어를 사용하고, 호출 규약에 따라 레지스터를 스택에 저장하고 복원하는 함수를 작성한다.

**쓰이는 곳:** 함수를 호출하면 복귀할 주소와 사용 중이던 레지스터의 값을 어딘가에 보관해야 한다. 이 규칙을 알면 재귀 호출이 깊을 때 스택이 넘치는 이유, 지역 변수의 값이 정해지지 않는 이유, 서로 다른 컴파일러가 만든 함수를 함께 사용할 수 있는 이유를 설명할 수 있다.

**본문 절:** 함수를 호출할 때 필요한 일 · 호출과 복귀 명령어 · 레지스터를 보존하는 규칙 · 값을 보관하는 메모리: 스택 · 재귀 호출과 스택 프레임 · 호출과 재귀를 코드로 실행하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 함수를 반복해서 호출하는 함수 작성하기
- `ex2` 호출 규약을 어긴 함수 고치기

**브라우저 실험 · 호출마다 생기는 스택 프레임 확인하기**

1. "3!의 재귀 호출"을 한 명령어씩 실행하며, `sp`가 바뀔 때마다 그 값과 저장된 복귀 주소를 기록하십시오.
2. 끝까지 실행한 뒤 `sp`의 값과 스택에 남아 있는 값을 확인하십시오.
3. "ra를 저장하지 않은 함수"를 실행하고, 끝나지 않는 이유를 `ra`의 값으로 설명하십시오.

**서술형**

- `d1` 다른 함수를 호출하는 함수가 `ra`를 스택에 저장해야 하는 이유를 설명하고, 함수의 시작과 끝에 필요한 명령어를 쓰라.

**참고 자료**

- [RISC-V International · Calling Convention](https://riscv.org/wp-content/uploads/2024/12/riscv-calling.pdf) — 레지스터의 보존 규칙과 스택 정렬을 정리한 문서 (영문 PDF)
- [MIT Computation Structures · Stacks and Procedures](https://computationstructures.org/notes/stacks/notes.html) — 스택 프레임과 재귀 호출의 단계별 설명 (영문)

<a id="lesson-instruction-formats-encoding"></a>

### 5. 명령어 형식과 32비트 기계어

핵심 · 40분 · [본문 원본](../../src/content/modules/instruction-set-architecture/instruction-formats-encoding.ts) · [실습 원본](../../src/content/modules/instruction-set-architecture/labs/instruction-formats-encoding.ts)

**학습 목표:** RISC-V 명령어를 필드로 나누어 32비트 기계어로 바꾸고, 기계어에서 원래의 명령어를 구한다.

**쓰이는 곳:** 프로세서의 해독 회로는 명령어의 비트만 보고 동작을 정한다. 비트의 배치를 알면 즉시값의 범위가 정해진 이유를 이해할 수 있고, 뒤에서 명령어를 실행하는 회로를 설계할 때 어느 비트를 어디에 연결할지 정할 수 있다.

**본문 절:** 명령어도 32비트의 수다 · R 형식: 레지스터 세 개를 사용하는 명령어 · 여섯 가지 형식 · 분기 명령어에는 거리를 저장한다 · 기계어에서 명령어 구하기 · 비트 연산으로 필드 꺼내기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 명령어를 32비트 기계어로 바꾸기
- `ex2` 기계어를 어셈블리 코드로 바꾸기

**브라우저 실험 · 명령어를 바꾸며 비트의 변화 관찰하기**

1. `add`와 `sub`를 번갈아 고르고, 32비트 가운데 달라지는 비트를 찾으십시오.
2. `addi`를 고르고 즉시값을 $-1$로 바꾸십시오. 즉시값의 12비트가 어떻게 저장되는지 확인하십시오.
3. `sw`에서 즉시값을 8로, `beq`에서 거리를 8로 바꾸고, 8이 어느 필드에 저장되는지 비교하십시오.

**서술형**

- `d1` 모든 명령어의 길이를 32비트로 정했을 때의 장점과 단점을 하나 이상씩 쓰고, 근거를 설명하라.

**참고 자료**

- [RISC-V Unprivileged ISA · Base Instruction Formats](https://docs.riscv.org/reference/isa/unpriv/rv32.html) — 여섯 가지 형식과 즉시값의 비트 배치 (영문)
- [RISC-V Unprivileged ISA · RV32/64G Instruction Set Listings](https://docs.riscv.org/reference/isa/unpriv/rv-32-64g.html) — 모든 명령어의 opcode와 funct 값 (영문)

## 보충 레슨

<a id="lesson-addressing-modes-risc-cisc"></a>

### 6. 주소 지정 방식과 CISC, RISC

보충 · 30분 · [본문 원본](../../src/content/modules/instruction-set-architecture/addressing-modes-risc-cisc.ts) · [실습 원본](../../src/content/modules/instruction-set-architecture/labs/addressing-modes-risc-cisc.ts)

**학습 목표:** 주소 지정 방식마다 유효 주소를 계산하고, 명령어 집합의 설계가 명령어 수와 CPI에 주는 영향을 비교한다.

**쓰이는 곳:** 개인용 컴퓨터의 x86-64 코드와 휴대폰의 Arm 코드는 같은 C 프로그램에서 만들어도 모양이 크게 다르다. 피연산자를 지정하는 방법과 명령어의 설계 방침을 알면 처음 보는 명령어 집합의 코드도 읽을 수 있다.

**본문 절:** 피연산자를 찾는 방법 · 명령어 집합을 설계하는 두 방침 · 명령어의 길이와 해독 회로 · 실행 시간으로 비교하기 · 두 방침의 차이가 줄어든 이유 · 유효 주소와 실행 시간 계산하기

**구성:** 확인 문제 4 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 주소 지정 방식별 유효 주소 구하기
- `ex2` 복잡한 피연산자를 RISC-V 명령어로 바꾸기

**서술형**

- `d1` 한 동료가 "x86-64는 한 명령어로 메모리의 값에 덧셈을 할 수 있으므로 RISC-V보다 빠르다"고 주장한다. 이 주장에서 빠진 점을 두 가지 이상 들어 설명하라.

**참고 자료**

- [Wikipedia · Addressing mode](https://en.wikipedia.org/wiki/Addressing_mode) — 여러 명령어 집합의 주소 지정 방식 비교 (영문)
- [MIT Computation Structures · Instruction Set Architectures](https://computationstructures.org/notes/isas/notes.html) — 명령어 집합을 설계할 때의 선택과 근거 (영문)
- [RISC-V Unprivileged ISA · Compressed Instructions](https://docs.riscv.org/reference/isa/unpriv/c-st-ext.html) — 16비트 압축 명령어의 정의와 코드 크기 (영문)

## 백지 복습

1. RISC-V에서 배열 원소 $A[i]$에 1을 더하는 명령어를 차례로 쓰고, 각 명령어가 필요한 이유를 설명하라.
2. if와 else를 분기 명령어로 옮기는 방법을 쓰고, 원래 조건의 반대 조건으로 분기하는 이유를 설명하라.
3. 호출된 함수가 유지해야 하는 레지스터와 바꾸어도 되는 레지스터를 구분하고, 다른 함수를 호출하는 함수가 복귀 주소를 스택에 저장하는 이유를 설명하라.
4. RISC-V의 분기 명령어가 이동할 주소 대신 거리를 저장하는 이유와, 즉시값의 범위가 제한되는 이유를 설명하라.
