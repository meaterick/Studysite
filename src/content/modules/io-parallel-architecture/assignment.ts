import { defineAssignment, md, py } from "../../kit";

export default defineAssignment({
  key: "riscv-performance-simulator",
  kind: "module",
  title: "실행 시간을 계산하는 RISC-V 시뮬레이터",
  summary: md`
컴퓨터 구조론 분야에서 배운 내용을 연결해 RISC-V 시뮬레이터를 Python으로 만듭니다. 시뮬레이터는 32비트 기계어를 해독해 실행하고, 실행 기록에서 파이프라인의 정지와 캐시 실패를 찾아 실행 시간을 계산합니다. 완성한 시뮬레이터로 같은 합을 구하는 세 프로그램의 실행 시간을 비교합니다.

**핵심** 단계 세 개에서 기계어의 해독, 명령어의 실행, 파이프라인의 클록 수 계산을 차례로 완성합니다. **보충** 단계에서는 캐시 실패를 더해 CPI와 실행 시간을 구하고, 결과를 분석하는 글을 작성합니다.

각 단계의 설명에는 함수가 전달받는 값, 반환하는 값, 규칙, 예가 있습니다. 설명을 읽고 시작 코드에서 \`TODO\` 주석이 있는 부분을 작성합니다. 앞 단계에서 만든 함수는 다음 단계에서 그대로 사용합니다.
`,
  requirements: [
    "`decode`가 여섯 형식의 기계어에서 명령어의 이름과 필드, 부호 확장한 즉시값을 구한다.",
    "`simulate`가 반복문과 함수 호출이 있는 프로그램을 끝까지 실행하고, 실행한 명령어마다 주소와 이동 여부를 기록한다.",
    "`pipeline`이 전달을 사용할 때와 사용하지 않을 때의 클록 수, 정지한 클록 수, 분기로 잃은 클록 수를 구한다.",
    "실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "decode",
      title: "기계어를 해독하는 함수",
      tier: "core",
      instructions: md`
32비트 기계어에서 명령어의 이름과 필드를 구합니다. 필요한 내용은 [[lesson:instruction-formats-encoding]]에서 배웠습니다. 이 과제에서는 다음 명령어만 다룹니다.

| 형식 | 명령어 | 사용하는 필드 |
| --- | --- | --- |
| R | \`add\`, \`sub\`, \`mul\`, \`slt\`, \`xor\`, \`or\`, \`and\` | rd, rs1, rs2 |
| I | \`addi\`, \`slli\`, \`lw\`, \`jalr\` | rd, rs1, imm |
| S | \`sw\` | rs1, rs2, imm |
| B | \`beq\`, \`bne\`, \`blt\`, \`bge\` | rs1, rs2, imm |
| U | \`lui\` | rd, imm |
| J | \`jal\` | rd, imm |

기계어를 직접 만들 필요는 없습니다. \`riscv\` 모듈의 \`machine_code\`에 어셈블리 코드를 전달하면 기계어의 리스트를 반환합니다. 시작 코드의 \`FORMS\`는 opcode로 형식을 찾는 딕셔너리이고, \`NAMES\`는 \`(opcode, funct3, funct7)\`로 이름을 찾는 딕셔너리입니다.

\`signed(value, bits)\`는 부호 확장을 합니다.

- **전달받는 값**: 정수 \`value\`와 비트 수 \`bits\`
- **반환하는 값**: \`value\`의 하위 \`bits\`비트를 2의 보수로 읽은 정수

\`immediate(word, form)\`은 즉시값을 구합니다.

- **전달받는 값**: 기계어 \`word\`와 형식의 이름 \`form\`(\`"I"\`, \`"S"\`, \`"B"\`, \`"U"\`, \`"J"\`)
- **반환하는 값**: 부호 확장한 즉시값
- 즉시값의 비트는 기계어의 다음 위치에 있습니다. 표에 없는 하위 비트는 0입니다. 부호 확장은 표에 적은 비트 수로 합니다.

| 형식 | 비트 수 | 즉시값의 비트와 기계어의 비트 |
| --- | ---: | --- |
| I | 12 | 11~0번은 31~20번 |
| S | 12 | 11~5번은 31~25번, 4~0번은 11~7번 |
| B | 13 | 12번은 31번, 11번은 7번, 10~5번은 30~25번, 4~1번은 11~8번 |
| U | 32 | 31~12번은 31~12번 |
| J | 21 | 20번은 31번, 19~12번은 19~12번, 11번은 20번, 10~1번은 30~21번 |

\`decode(word)\`는 기계어 하나를 해독합니다.

- **반환하는 값**: 키가 \`"op"\`, \`"rd"\`, \`"rs1"\`, \`"rs2"\`, \`"imm"\`인 딕셔너리. 형식에 없는 필드의 값은 \`None\`입니다.

1. 하위 7비트의 opcode로 형식을 찾습니다.
2. \`NAMES\`에서 이름을 찾습니다. U 형식과 J 형식에는 funct3이 없고, funct7은 R 형식에만 있습니다. 없는 필드는 0으로 하여 찾습니다.
3. 형식에 있는 필드의 값을 구합니다.

| 호출 | 결과 |
| --- | --- |
| \`signed(0xFFB, 12)\` | \`-5\` |
| \`immediate(0xFF9FF06F, "J")\` | \`-8\` |
| \`decode(0xFFB58513)\` | \`{"op": "addi", "rd": 10, "rs1": 11, "rs2": None, "imm": -5}\` |
`,
      cells: [
        {
          kind: "code",
          id: "decode-code",
          label: "기계어의 해독",
          starter: py`
from riscv import machine_code

# opcode: 명령어의 형식
FORMS = {
    0x33: "R", 0x13: "I", 0x03: "I", 0x67: "I",
    0x23: "S", 0x63: "B", 0x37: "U", 0x6F: "J",
}

# (opcode, funct3, funct7): 명령어의 이름
NAMES = {
    (0x33, 0, 0x00): "add", (0x33, 0, 0x20): "sub",
    (0x33, 0, 0x01): "mul", (0x33, 2, 0x00): "slt",
    (0x33, 4, 0x00): "xor", (0x33, 6, 0x00): "or",
    (0x33, 7, 0x00): "and", (0x13, 0, 0x00): "addi",
    (0x13, 1, 0x00): "slli", (0x03, 2, 0x00): "lw",
    (0x67, 0, 0x00): "jalr", (0x23, 2, 0x00): "sw",
    (0x63, 0, 0x00): "beq", (0x63, 1, 0x00): "bne",
    (0x63, 4, 0x00): "blt", (0x63, 5, 0x00): "bge",
    (0x37, 0, 0x00): "lui", (0x6F, 0, 0x00): "jal",
}

def signed(value, bits):
    # TODO: 하위 bits비트를 2의 보수로 읽습니다.
    return value

def immediate(word, form):
    if form == "I":
        return signed(word >> 20, 12)
    # TODO: 나머지 네 형식의 즉시값을 구합니다.
    return 0

def decode(word):
    form = FORMS[word & 0x7F]
    # TODO: 이름을 찾고, 형식에 있는 필드의 값을 구합니다.
    return {"op": form, "rd": None, "rs1": None,
            "rs2": None, "imm": None}

EXAMPLE = """
loop: addi a0, a1, -5
      lw   t0, 8(sp)
      sw   t0, 12(sp)
      bne  t0, a0, loop
      lui  t1, 0x12345
      jal  ra, loop
"""
for word in machine_code(EXAMPLE):
    print(f"{word:08X}", decode(word))
`,
        },
      ],
    },
    {
      id: "execute",
      title: "명령어를 실행하고 기록하기",
      tier: "core",
      instructions: md`
해독한 명령어를 차례로 실행하고, 실행한 명령어의 기록을 남깁니다. 이 기록으로 다음 단계에서 클록 수와 캐시 실패를 계산합니다. 필요한 내용은 [[lesson:single-cycle-datapath]], [[lesson:memory-load-store]], [[lesson:procedure-calls-stack]]에서 배웠습니다.

\`calculate(op, a, b)\`는 ALU의 계산입니다.

- **전달받는 값**: 명령어의 이름 \`op\`와 부호 있는 정수 \`a\`, \`b\`. \`op\`는 R 형식의 명령어, \`"addi"\`, \`"slli"\` 가운데 하나입니다.
- **반환하는 값**: 계산 결과의 하위 32비트를 부호 있는 정수로 읽은 값
- \`slt\`는 \`a\`가 \`b\`보다 작으면 1, 아니면 0입니다. \`slli\`는 \`a\`를 왼쪽으로 \`b\`비트 이동합니다.

\`moves(op, a, b)\`는 분기의 조건을 판정합니다. \`op\`는 \`"beq"\`, \`"bne"\`, \`"blt"\`, \`"bge"\` 가운데 하나이고, 조건이 참이면 \`True\`를 반환합니다.

\`simulate(words, memory=None, registers=None)\`은 프로그램을 끝까지 실행합니다.

- **전달받는 값**: \`words\`는 기계어의 리스트이며 0번지부터 4바이트 간격으로 저장되어 있습니다. \`memory\`는 \`{주소: 값}\`, \`registers\`는 \`{레지스터의 번호: 시작값}\` 딕셔너리입니다.
- **반환하는 값**: \`(x, trace)\`. \`x\`는 레지스터 32개의 값이고, \`trace\`는 실행한 명령어의 기록을 순서대로 담은 리스트입니다.

기록 하나는 \`decode\`가 반환한 딕셔너리에 다음 세 값을 추가한 것입니다. 시작 코드가 추가하는 \`"address"\`와 \`"taken"\`의 값을 필요할 때 바꿉니다.

| 키 | 값 |
| --- | --- |
| \`"pc"\` | 명령어의 주소 |
| \`"address"\` | \`lw\`와 \`sw\`가 접근한 메모리의 주소. 다른 명령어는 \`None\` |
| \`"taken"\` | 분기, \`jal\`, \`jalr\`이 이동했으면 \`True\`, 다른 경우는 \`False\` |

명령어마다 하는 일은 다음과 같습니다. PC는 명령어의 주소이고, 이동하지 않으면 다음 명령어의 주소는 PC + 4입니다.

| 명령어 | 레지스터와 메모리 | 다음에 실행할 주소 |
| --- | --- | --- |
| R 형식 | rd에 rs1과 rs2의 계산 결과를 쓴다 | PC + 4 |
| \`addi\`, \`slli\` | rd에 rs1과 imm의 계산 결과를 쓴다 | PC + 4 |
| \`lui\` | rd에 imm을 쓴다 | PC + 4 |
| \`lw\` | rs1 + imm번지의 값을 rd에 쓴다 | PC + 4 |
| \`sw\` | rs2의 값을 rs1 + imm번지에 쓴다 | PC + 4 |
| 분기 | 바꾸지 않는다 | 조건이 참이면 PC + imm |
| \`jal\` | rd에 PC + 4를 쓴다 | PC + imm |
| \`jalr\` | rd에 PC + 4를 쓴다 | rs1 + imm |

- 값을 쓴 적이 없는 메모리를 읽으면 0입니다. \`memory.get(주소, 0)\`을 사용합니다.
- 0번 레지스터의 값은 항상 0입니다. rd가 0이면 쓰지 않습니다.
- \`jalr\`에서는 rd와 rs1이 같은 레지스터일 수 있습니다. 이동할 주소를 먼저 구한 뒤 rd에 씁니다.
- 다음에 실행할 주소가 마지막 명령어의 다음 주소이면 끝납니다. \`ra\`에는 처음에 이 주소가 들어 있으므로, 프로그램의 첫 함수에서 \`ret\`을 실행해도 끝납니다.

함수를 완성하고 실행하면 1부터 10까지의 합 55와 실행한 명령어 수 43이 출력됩니다.
`,
      cells: [
        {
          kind: "code",
          id: "execute-code",
          label: "명령어의 실행",
          starter: py`
def calculate(op, a, b):
    # TODO: op의 계산을 하고, 결과를 32비트 부호 있는
    # 정수로 바꿉니다.
    return 0

def moves(op, a, b):
    # TODO: 분기의 조건이 참인지 판정합니다.
    return False

def simulate(words, memory=None, registers=None):
    memory = {} if memory is None else memory
    end = 4 * len(words)        # 마지막 명령어의 다음 주소
    x = [0] * 32
    x[1], x[2] = end, 0x8000    # ra와 sp의 시작값
    for number, value in (registers or {}).items():
        x[number] = value
    trace, pc = [], 0
    while pc != end:
        if not 0 <= pc < end or len(trace) == 200_000:
            raise RuntimeError(f"끝낼 수 없습니다. PC: {pc}")
        record = decode(words[pc // 4])
        record["pc"] = pc
        record["address"], record["taken"] = None, False
        following = pc + 4      # 다음에 실행할 주소
        # TODO: op에 따라 레지스터, 메모리, following을 바꾸고
        # address와 taken을 기록합니다.
        trace.append(record)
        pc = following
    return x, trace

SUM = """
      addi a0, zero, 0       # 합
      addi t0, zero, 1
loop: blt  a1, t0, done      # t0이 a1보다 크면 끝낸다
      add  a0, a0, t0
      addi t0, t0, 1
      jal  zero, loop
done:
"""
x, trace = simulate(machine_code(SUM), registers={11: 10})
print("합", x[10], "명령어 수", len(trace))
for record in trace[:3]:
    print(record["pc"], record["op"], record["taken"])
`,
        },
      ],
    },
    {
      id: "pipeline",
      title: "파이프라인의 클록 수 구하기",
      tier: "core",
      instructions: md`
실행 기록으로 5단계 파이프라인의 클록 수를 계산합니다. 필요한 내용은 [[lesson:data-hazards-forwarding]]과 [[lesson:control-hazards-branch-prediction]]에서 배웠습니다. 분기는 이동하지 않는다고 예측하고, 결과는 EX 단계에서 확인합니다.

\`ready_after(op, forwarding)\`은 명령어가 EX에 있는 클록에서 몇 클록 뒤에 그 결과를 다른 명령어의 EX에서 사용할 수 있는지 반환합니다.

| 전달 | 명령어 | 반환하는 값 |
| --- | --- | ---: |
| 사용하지 않음 | 모든 명령어 | 3 |
| 사용함 | \`lw\` | 2 |
| 사용함 | 나머지 | 1 |

\`pipeline(trace, forwarding=True)\`은 클록 수를 구합니다.

- **전달받는 값**: \`simulate\`가 반환한 \`trace\`와 전달을 사용하는지를 나타내는 \`forwarding\`
- **반환하는 값**: \`(클록 수, 정지한 클록 수, 분기로 잃은 클록 수)\`

기록마다 다음을 차례로 합니다. 첫 명령어는 클록 3에 EX를 시작합니다.

1. 기다리지 않을 때의 EX는 앞 명령어의 EX보다 1클록 뒤입니다. 앞 명령어가 이동했으면 두 명령어를 취소하므로 3클록 뒤입니다.
2. rs1과 rs2를 확인합니다. 그 레지스터에 마지막으로 쓴 명령어의 결과를 사용할 수 있는 클록이 1번보다 늦으면 그때까지 정지합니다.
3. rd에 값을 쓰는 명령어이면, 결과를 사용할 수 있는 클록을 레지스터의 번호로 기록합니다. 0번 레지스터는 기록하지 않습니다.
4. 이동한 명령어이면 잃은 클록에 2를 더합니다. \`ex\`에도 2를 더해 다음 명령어가 3클록 뒤에 시작하게 합니다.

클록 수는 $n + 4 + (\text{정지한 클록}) + (\text{잃은 클록})$입니다. $n$은 실행한 명령어의 수입니다. 마지막 명령어가 이동했을 때 잃는 2클록도 포함합니다.

다음 코드에서 \`a0\`번지에 2가 저장되어 있으면 반복문을 두 번 실행합니다.

\`\`\`asm
      lw   t0, 0(a0)
loop: addi t0, t0, -1
      bne  t0, zero, loop
\`\`\`

전달을 사용할 때의 계산은 다음과 같고, 반환하는 값은 \`(12, 1, 2)\`입니다.

| 실행한 명령어 | 기다리지 않을 때의 EX | \`t0\`을 사용할 수 있는 클록 | EX | 정지 | 잃은 클록 |
| --- | ---: | ---: | ---: | ---: | ---: |
| \`lw\` | 3 | | 3 | 0 | 0 |
| \`addi\` | 4 | 5 | 5 | 1 | 0 |
| \`bne\`(이동) | 6 | 6 | 6 | 0 | 2 |
| \`addi\` | 9 | 6 | 9 | 0 | 0 |
| \`bne\` | 10 | 10 | 10 | 0 | 0 |
`,
      cells: [
        {
          kind: "code",
          id: "pipeline-code",
          label: "정지와 분기로 잃은 클록",
          starter: py`
def ready_after(op, forwarding):
    # TODO: 표에 따라 1, 2, 3 가운데 하나를 반환합니다.
    return 1

def pipeline(trace, forwarding=True):
    stalls, lost = 0, 0
    ex = 2          # 앞 명령어의 EX. 첫 명령어가 3이 되게 한다
    ready = {}      # 레지스터의 번호: 사용할 수 있는 클록
    for record in trace:
        start = ex + 1          # 기다리지 않을 때의 EX
        # TODO: EX를 정하고 정지한 클록과 잃은 클록을 셉니다.
        ex = start
    clocks = len(trace) + 4 + stalls + lost
    return clocks, stalls, lost

COUNT = """
      lw   t0, 0(a0)
loop: addi t0, t0, -1
      bne  t0, zero, loop
"""
words = machine_code(COUNT)
_, trace = simulate(words, {4096: 2}, {10: 4096})
print("전달 사용", pipeline(trace, True))
print("전달 없음", pipeline(trace, False))
`,
        },
      ],
    },
    {
      id: "report",
      title: "캐시 실패를 더한 실행 시간과 분석",
      tier: "supplement",
      instructions: md`
캐시 실패를 세어 실행 시간을 완성하고, 같은 합을 구하는 세 프로그램을 비교합니다. 필요한 내용은 [[lesson:cache-associativity-replacement]], [[lesson:cache-write-policy-amat]], [[lesson:cpu-performance-equation]]에서 배웠습니다.

\`cache_misses(trace, sets, ways, block)\`은 데이터 캐시의 실패 횟수를 셉니다.

- **전달받는 값**: 실행 기록 \`trace\`, 집합의 수 \`sets\`, 웨이의 수 \`ways\`, 블록의 바이트 수 \`block\`
- **반환하는 값**: 실패한 횟수
- \`"address"\`가 \`None\`이 아닌 기록만 확인합니다. \`sw\`가 실패해도 블록을 가져오므로 \`lw\`와 같은 방법으로 셉니다. 교체할 블록은 LRU로 고릅니다.

\`performance(trace, design)\`은 설계 하나에서 걸리는 시간을 계산합니다. \`design\`은 다음 키를 가진 딕셔너리입니다.

| 키 | 뜻 |
| --- | --- |
| \`"forwarding"\` | 전달을 사용하면 \`True\`, 사용하지 않으면 \`False\` |
| \`"sets"\`, \`"ways"\`, \`"block"\` | 캐시의 집합 수, 웨이 수, 블록의 바이트 수 |
| \`"penalty"\` | 캐시 실패 한 번에 추가로 걸리는 클록 수 |
| \`"mhz"\` | 클록 주파수(MHz) |

반환하는 값은 키가 네 개인 딕셔너리입니다.

- \`"misses"\`: 캐시 실패의 수
- \`"clocks"\`: 파이프라인의 클록 수에 실패의 수와 실패 손실의 곱을 더한 값
- \`"cpi"\`: 명령어 하나에 걸린 평균 클록 수
- \`"time"\`: 실행 시간(µs). 1 MHz에서는 1클록이 1 µs이므로 클록 수를 \`mhz\`로 나눕니다.

시작 코드의 세 프로그램은 16행 16열 배열의 합을 구합니다. 첫 번째는 행 순서로, 두 번째는 열 순서로 접근합니다. 세 번째는 행 순서로 접근하면서 반복 한 번에 원소 네 개를 더합니다. 이렇게 반복 한 번의 작업을 늘려 반복 횟수를 줄이는 방법을 **루프 펼치기(loop unrolling)**라 합니다.

전달을 사용하는 설계에서 행 순서 프로그램의 실행 시간은 3.08 µs입니다. 함수를 완성하고 실행하면 두 설계에서 세 프로그램의 결과가 모두 출력됩니다. 이 결과를 근거로 아래의 분석을 작성합니다.
`,
      cells: [
        {
          kind: "code",
          id: "report-code",
          label: "캐시와 실행 시간",
          starter: py`
def cache_misses(trace, sets, ways, block):
    # 집합마다 저장한 블록의 번호. 최근에 사용한 것이 뒤에 온다
    cache = [[] for _ in range(sets)]
    misses = 0
    # TODO: 접근한 주소마다 블록의 번호와 집합을 구해
    # 적중했는지 확인합니다.
    return misses

def performance(trace, design):
    clocks, _, _ = pipeline(trace, design["forwarding"])
    # TODO: 캐시 실패를 더해 네 값을 계산합니다.
    return {"misses": 0, "clocks": clocks,
            "cpi": 0.0, "time": 0.0}

ROW = """
      addi a2, zero, 0      # 합
      addi a3, a0, 1024     # 배열의 끝
loop: lw   t0, 0(a0)
      add  a2, a2, t0
      addi a0, a0, 4
      blt  a0, a3, loop
"""
COLUMN = """
      addi a2, zero, 0      # 합
      addi t1, zero, 0      # 열 번호
      addi t4, zero, 16
col:  slli t2, t1, 2
      add  t2, a0, t2       # 열의 첫 원소
      addi t3, t2, 1024     # 열의 끝
row:  lw   t0, 0(t2)
      add  a2, a2, t0
      addi t2, t2, 64       # 같은 열의 다음 행
      blt  t2, t3, row
      addi t1, t1, 1
      blt  t1, t4, col
"""
UNROLLED = """
      addi a2, zero, 0      # 합
      addi a3, a0, 1024     # 배열의 끝
loop: lw   t0, 0(a0)
      lw   t1, 4(a0)
      lw   t2, 8(a0)
      lw   t3, 12(a0)
      add  a2, a2, t0
      add  a2, a2, t1
      add  a2, a2, t2
      add  a2, a2, t3
      addi a0, a0, 16
      blt  a0, a3, loop
"""
PROGRAMS = {"행 순서": ROW, "열 순서": COLUMN,
            "펼치기": UNROLLED}
BASIC = {"forwarding": False, "sets": 16, "ways": 1,
         "block": 16, "penalty": 20, "mhz": 1000}
DESIGNS = {"전달 없음": BASIC,
           "전달 사용": {**BASIC, "forwarding": True}}

for title, design in DESIGNS.items():
    print(title)
    for name, source in PROGRAMS.items():
        matrix = {4096 + 4 * i: i % 7 for i in range(256)}
        x, trace = simulate(machine_code(source), matrix,
                            {10: 4096})
        _, stalls, lost = pipeline(trace,
                                   design["forwarding"])
        r = performance(trace, design)
        print(f"  {name}: 합 {x[12]}, 명령어 {len(trace)},",
              f"정지 {stalls}, 분기 {lost}, 실패 {r['misses']}")
        print(f"    클록 {r['clocks']}, CPI {r['cpi']:.2f},",
              f"시간 {r['time']:.2f} µs")
`,
        },
        {
          kind: "text",
          id: "report-answer",
          prompt: "다음 세 가지를 설명해 주십시오. (1) 전달을 사용하는 설계에서 행 순서와 열 순서의 클록 수 차이를 구하고, 명령어 수, 정지, 분기, 캐시 실패가 각각 몇 클록만큼 다른지 나누어 설명합니다. 가장 큰 차이가 생기는 이유를 메모리에 접근하는 순서로 설명합니다. (2) 펼치기는 행 순서보다 CPI가 크지만 실행 시간은 짧습니다. 두 결과가 함께 나오는 이유를 실행 시간의 식으로 설명하고, CPI만으로 프로그램을 비교하면 안 되는 이유를 씁니다. (3) 전달에 필요한 회로를 추가하면 클록 주파수가 1000 MHz에서 850 MHz로 낮아진다고 가정합니다. 캐시 실패 한 번의 클록 수는 그대로입니다. 세 프로그램의 실행 시간을 다시 계산해, 전달을 사용하는 편이 유리한 프로그램과 불리한 프로그램을 구분하고 이유를 설명합니다.",
          minChars: 300,
          template: "1. 행 순서와 열 순서의 차이:\n\n2. 펼치기의 CPI와 실행 시간:\n\n3. 전달을 사용할지에 대한 판단:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "기계어의 해독", points: 20, guide: "여섯 형식의 즉시값을 부호까지 정확히 구하고, 형식에 없는 필드를 None으로 표시한다." },
    { id: "r2", label: "명령어의 실행과 기록", points: 25, guide: "반복문과 함수 호출이 있는 프로그램의 레지스터와 메모리가 모두 맞고, 접근한 주소와 이동 여부를 빠짐없이 기록한다." },
    { id: "r3", label: "파이프라인의 클록 수", points: 25, guide: "전달을 사용할 때와 사용하지 않을 때의 정지를 구분하고, 마지막으로 쓴 명령어를 기준으로 정지한 클록을 센다." },
    { id: "r4", label: "캐시 실패와 실행 시간", points: 15, guide: "LRU로 교체하는 캐시의 실패를 세고, 클록 수와 CPI, 실행 시간을 식대로 계산한다." },
    { id: "r5", label: "결과 분석", points: 15, guide: "클록 수의 차이를 원인별로 나누어 계산하고, CPI와 실행 시간이 다른 순서로 나오는 이유와 설계의 선택을 출력한 수치로 설명한다." },
  ],
  gradingNotes: md`
- 출력되어야 하는 값은 다음과 같습니다. 합은 모두 762입니다.

| 설계 | 프로그램 | 명령어 | 정지 | 분기 | 실패 | 클록 | CPI | 시간(µs) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 전달 없음 | 행 순서 | 1026 | 1024 | 510 | 64 | 3844 | 3.75 | 3.84 |
| 전달 없음 | 열 순서 | 1107 | 1121 | 510 | 256 | 7862 | 7.10 | 7.86 |
| 전달 없음 | 펼치기 | 642 | 512 | 126 | 64 | 2564 | 3.99 | 2.56 |
| 전달 사용 | 행 순서 | 1026 | 256 | 510 | 64 | 3076 | 3.00 | 3.08 |
| 전달 사용 | 열 순서 | 1107 | 256 | 510 | 256 | 6997 | 6.32 | 7.00 |
| 전달 사용 | 펼치기 | 642 | 0 | 126 | 64 | 2052 | 3.20 | 2.05 |

- 분석 1번: 차이 3921클록 가운데 명령어 수가 81클록, 캐시 실패가 192번으로 3840클록입니다. 정지와 분기의 차이는 0입니다. 열 순서에서는 64바이트씩 떨어진 주소를 읽어 같은 블록을 이어서 사용하지 못한다는 설명이 있어야 합니다.
- 분석 2번: 실행 시간은 명령어 수와 CPI의 곱에 비례합니다. 펼치기는 명령어 수가 약 37% 적고 CPI는 약 7% 큽니다. 캐시 실패에 사용한 1280클록은 두 프로그램이 같은데 펼치기에서는 더 적은 명령어로 나누므로, 명령어 하나에 걸린 평균이 커진다는 설명이 있어야 합니다.
- 분석 3번: 850 MHz에서 전달을 사용하면 행 순서 3.62 µs, 열 순서 8.23 µs, 펼치기 2.41 µs입니다. 행 순서와 펼치기는 빨라지고 열 순서는 느려집니다. 열 순서의 시간은 대부분 캐시 실패에 사용되고, 전달은 이 시간을 줄이지 못한다는 이유가 있어야 합니다.
`,
  autoTests: [
    {
      id: "t-immediate",
      taskId: "decode",
      title: "부호 확장과 형식마다의 즉시값",
      code: py`
from riscv import encode
for value, bits, want in [(5, 12, 5), (0xFFB, 12, -5), (0x800, 12, -2048), (0x7FF, 12, 2047), (0x1FFF, 12, -1), (0xFFFFFFFE, 32, -2)]:
    got = signed(value, bits)
    assert got == want, f"signed({value:#x}, {bits})의 결과: {got}"
cases = {
    "I": ("addi", [0, 5, -5, 2047, -2048]),
    "S": ("sw", [0, 8, 31, 32, -4, 2047, -2048]),
    "B": ("beq", [8, 32, 2048, -4, 4094, -4096]),
    "J": ("jal", [2, 2048, 4096, -8, 1048574, -1048576]),
}
for form, (op, values) in cases.items():
    for value in values:
        word = encode(op, 1, 2, 3, value, 0)
        got = immediate(word, form)
        assert got == value, f"{form} 형식 {word:#010x}의 즉시값은 {value}입니다. 결과: {got}"
for word, want in [(0x12345537, 0x12345000), (0xFFFFF0B7, -4096)]:
    got = immediate(word, "U")
    assert got == want, f"U 형식 {word:#010x}의 즉시값은 {want}입니다. 결과: {got}"
`,
      hint: "`signed`에서는 `value &= (1 << bits) - 1`로 하위 비트만 남긴 뒤, `value >> (bits - 1)`이 1이면 `1 << bits`를 뺍니다. `immediate`에서는 부분마다 `(word >> 낮은 비트) & 마스크`로 값을 꺼내고, 즉시값의 위치만큼 왼쪽으로 이동해 `|`로 합칩니다. J 형식은 `word >> 31 << 20 | (word >> 12 & 0xFF) << 12 | (word >> 20 & 1) << 11 | (word >> 21 & 0x3FF) << 1`입니다. 양수에서만 맞으면 부호 확장의 비트 수를 확인합니다.",
    },
    {
      id: "t-decode",
      taskId: "decode",
      title: "이름과 필드의 해독",
      code: py`
from riscv import machine_code as assemble_words
want = [
    ("add a0, a1, a2", ("add", 10, 11, 12, None)), ("sub t0, t1, t2", ("sub", 5, 6, 7, None)),
    ("mul s0, s1, a7", ("mul", 8, 9, 17, None)), ("slt x31, x1, x30", ("slt", 31, 1, 30, None)),
    ("xor a0, a1, a2", ("xor", 10, 11, 12, None)), ("or a0, a1, a2", ("or", 10, 11, 12, None)),
    ("and a0, a1, a2", ("and", 10, 11, 12, None)), ("addi a0, a1, -5", ("addi", 10, 11, None, -5)),
    ("slli t0, t1, 31", ("slli", 5, 6, None, 31)), ("lw a0, -8(sp)", ("lw", 10, 2, None, -8)),
    ("jalr zero, 0(ra)", ("jalr", 0, 1, None, 0)), ("sw a0, 12(sp)", ("sw", None, 2, 10, 12)),
    ("lui a0, 0xFFFFF", ("lui", 10, None, None, -4096)),
]
for text, answer in want:
    got = decode(assemble_words(text)[0])
    assert (got["op"], got["rd"], got["rs1"], got["rs2"], got["imm"]) == answer, f"{text}의 결과: {got}"
code = assemble_words("top: beq a0, a1, top\nbne a0, a1, top\nblt a0, a1, top\nbge a0, a1, top\njal ra, top")
for i, op in enumerate(["beq", "bne", "blt", "bge"]):
    got = decode(code[i])
    assert (got["op"], got["rd"], got["rs1"], got["rs2"], got["imm"]) == (op, None, 10, 11, -4 * i), f"{4 * i}번지의 {op}를 해독한 결과: {got}"
got = decode(code[4])
assert (got["op"], got["rd"], got["rs1"], got["rs2"], got["imm"]) == ("jal", 1, None, None, -16), f"16번지의 jal을 해독한 결과: {got}"
`,
      hint: "`funct3 = 0 if form in \"UJ\" else word >> 12 & 7`과 `funct7 = word >> 25 if form == \"R\" else 0`을 구해 `NAMES[word & 0x7F, funct3, funct7]`에서 이름을 찾습니다. rd는 S와 B 형식에 없고, rs1은 U와 J 형식에 없으며, rs2는 R, S, B 형식에만 있습니다. 형식에 없는 필드에는 `None`을 저장합니다.",
    },
    {
      id: "t-calculate",
      taskId: "execute",
      title: "계산과 분기의 조건",
      code: py`
big = 2 ** 31
for op, a, b, want in [
    ("add", 3, 4, 7), ("add", big - 1, 1, -big), ("addi", 5, -9, -4), ("sub", 3, 5, -2), ("sub", -big, 1, big - 1),
    ("mul", -7, 6, -42), ("mul", 65536, 65536, 0), ("slt", -1, 0, 1), ("slt", 2, 2, 0), ("slt", 1, -big, 0),
    ("xor", 12, 10, 6), ("xor", 5, -1, -6), ("or", 12, 10, 14), ("and", 12, 10, 8), ("and", -4, 7, 4), ("slli", 3, 4, 48), ("slli", 1, 31, -big),
]:
    got = calculate(op, a, b)
    assert got == want, f"calculate({op!r}, {a}, {b})의 결과: {got}"
for op, a, b, want in [("beq", 1, 1, True), ("beq", 1, 2, False), ("bne", 1, 2, True), ("bne", 3, 3, False),
                       ("blt", -1, 0, True), ("blt", 2, 2, False), ("bge", 2, 2, True), ("bge", -3, 1, False)]:
    got = moves(op, a, b)
    assert bool(got) == want, f"moves({op!r}, {a}, {b})의 결과: {got}"
`,
      hint: "`calculate`에서는 `op`마다 `value`를 구한 뒤 마지막에 `return signed(value, 32)`를 한 번만 작성합니다. `slt`는 `int(a < b)`입니다. `moves`는 `return {\"beq\": a == b, \"bne\": a != b, \"blt\": a < b, \"bge\": a >= b}[op]`로 작성할 수 있습니다.",
    },
    {
      id: "t-simulate",
      taskId: "execute",
      title: "반복문, 함수 호출, 메모리가 있는 프로그램",
      code: py`
import riscv
FACT = """
      call fact
      j    end
fact: addi sp, sp, -16
      sw   ra, 12(sp)
      sw   a0, 8(sp)
      li   t0, 1
      bgt  a0, t0, more
      li   a0, 1
      addi sp, sp, 16
      ret
more: addi a0, a0, -1
      call fact
      lw   t1, 8(sp)
      lw   ra, 12(sp)
      addi sp, sp, 16
      mul  a0, a0, t1
      ret
end:
"""
SORT = """
      addi t0, a1, -1
outer: blez t0, done
      li   t1, 0
      mv   t2, a0
inner: bge t1, t0, next
      lw   t3, 0(t2)
      lw   t4, 4(t2)
      ble  t3, t4, keep
      sw   t4, 0(t2)
      sw   t3, 4(t2)
keep: addi t1, t1, 1
      addi t2, t2, 4
      j    inner
next: addi t0, t0, -1
      j    outer
done:
"""
OTHERS = """
      lui  t0, 0x12345
      addi t0, t0, -1
      addi zero, t0, 7      # 0번 레지스터에는 쓰지 않는다
      add  t1, zero, t0
      lw   t2, 400(a0)      # 쓴 적이 없는 메모리
      addi t3, zero, 32
      jalr t3, 0(t3)        # rd와 rs1이 같은 레지스터
      addi t4, zero, 99     # 실행하지 않는다
      slli t5, t1, 3
      ret
      addi t6, zero, 99     # 실행하지 않는다
"""
number = {"a0": 10, "a1": 11}
for title, source, values, registers in [
    ("1부터 10까지의 합", "li a0, 0\nli t0, 1\nloop: bgt t0, a1, done\nadd a0, a0, t0\naddi t0, t0, 1\nj loop\ndone:", [], {"a1": 10}),
    ("0번 레지스터와 jalr", OTHERS, [], {"a0": 0x1000}),
    ("재귀 함수로 구한 6의 계승", FACT, [], {"a0": 6}),
    ("배열의 정렬", SORT, [5, -2, 9, 0, -7, 3], {"a0": 0x1000, "a1": 6}),
]:
    m = riscv.run(source, memory={0x1000: values}, **registers)
    memory = {0x1000 + 4 * i: v for i, v in enumerate(values)}
    x, trace = simulate(riscv.machine_code(source), memory, {number[k]: v for k, v in registers.items()})
    got = [r["pc"] for r in trace]
    k = next((i for i, (a, b) in enumerate(zip(got, m.trace)) if a != b), min(len(got), len(m.trace)))
    assert got == m.trace, f"{title}: {k + 1}번째로 실행한 명령어의 주소가 다릅니다"
    wrong = [f"x{i}={x[i]}(정답 {m.x[i]})" for i in range(32) if x[i] != m.x[i]]
    assert not wrong, f"{title}: 레지스터의 값이 다릅니다. {', '.join(wrong[:3])}"
    wrong = [a for a, v in memory.items() if m.word(a) != v]
    assert not wrong, f"{title}: {wrong[0]:#x}번지의 값이 다릅니다"
    got = [r["address"] for r in trace if r["address"] is not None]
    assert got == [a for _, a in m.accesses], f"{title}: 기록한 메모리 주소가 다릅니다. 처음 세 개: {got[:3]}"
    follow = m.trace[1:] + [4 * len(m.code)]
    wrong = [r for r, p in zip(trace, follow) if bool(r["taken"]) != (p != r["pc"] + 4 or r["op"] in ("jal", "jalr"))]
    assert not wrong, f"{title}: {wrong[0]['pc']}번지 {wrong[0]['op']}의 taken이 {wrong[0]['taken']}입니다"
`,
      hint: "`op, imm = record[\"op\"], record[\"imm\"]`을 꺼낸 뒤 명령어의 종류마다 `if`로 나눕니다. rd에 쓸 값을 `value`에 저장해 두고 마지막에 `if value is not None and record[\"rd\"] != 0:`에서 한 번만 쓰면, 0번 레지스터와 `jalr`의 순서를 함께 처리할 수 있습니다. 함수 호출에서만 틀리면 `jal`이 `pc + 4`를 rd에 쓰는지, `jalr`이 `x[rs1] + imm`으로 이동하는지 확인합니다.",
    },
    {
      id: "t-pipeline",
      taskId: "pipeline",
      title: "정지와 분기로 잃은 클록",
      code: py`
def rec(op, rd=None, rs1=None, rs2=None, taken=False):
    return {"op": op, "rd": rd, "rs1": rs1, "rs2": rs2, "imm": None, "pc": 0, "address": None, "taken": taken}

got = [ready_after(op, f) for op, f in [("add", False), ("lw", False), ("lw", True), ("add", True), ("jal", True)]]
assert got == [3, 3, 2, 1, 1], f"ready_after의 결과: {got}"
free = [rec("addi", 5 + i, 0) for i in range(3)]
use = [rec("add", 5, 10, 11), rec("sub", 6, 5, 12)]
load = [rec("lw", 5, 10), rec("sw", None, 10, 5)]
for title, trace, on, off in [
    ("서로 관계없는 명령어", free, (7, 0, 0), (7, 0, 0)),
    ("바로 앞 명령어의 결과를 읽는 경우", use, (6, 0, 0), (8, 2, 0)),
    ("한 명령어 건너 결과를 읽는 경우", [use[0], free[1], use[1]], (7, 0, 0), (8, 1, 0)),
    ("적재한 값을 바로 저장하는 경우", load, (7, 1, 0), (8, 2, 0)),
    ("적재한 뒤 한 명령어 건너 읽는 경우", [load[0], free[2], load[1]], (7, 0, 0), (8, 1, 0)),
    ("같은 레지스터에 두 번 쓴 경우", [load[0], rec("add", 5, 10, 11), use[1]], (7, 0, 0), (9, 2, 0)),
    ("0번 레지스터를 읽는 경우", [rec("lw", 0, 10), rec("add", 6, 0, 0)], (6, 0, 0), (6, 0, 0)),
    ("jal로 이동한 경우", [rec("jal", 1, taken=True), rec("addi", 6, 0)], (8, 0, 2), (8, 0, 2)),
    ("취소하는 동안 값이 준비되는 경우", [use[0], rec("beq", None, 0, 0, True), use[1]], (9, 0, 2), (9, 0, 2)),
]:
    for forwarding, want in [(True, on), (False, off)]:
        got = pipeline(trace, forwarding)
        assert tuple(got) == want, f"{title}, 전달 {forwarding}: 결과 {got}, 정답 {want}"
seven = [rec("lw", 6, 10), rec("lw", 7, 10), rec("add", 28, 6, 7), rec("sw", None, 10, 28), rec("lw", 29, 10), rec("add", 30, 6, 29), rec("sw", None, 10, 30)]
got = [pipeline(seven, True)[0], pipeline(seven, False)[0]]
assert got == [13, 19], f"레슨에서 재배치하기 전 코드의 클록 수: {got}"
`,
      hint: "`clock = start`에서 시작해 `for source in (record[\"rs1\"], record[\"rs2\"]):` 안에서 `clock = max(clock, ready.get(source, 0))`을 실행합니다. 정지한 클록은 `clock - start`입니다. `if record[\"rd\"]:`이면 `ready[record[\"rd\"]] = clock + ready_after(record[\"op\"], forwarding)`을 기록합니다. 마지막으로 `ex = clock`을 저장하고, 이동했으면 `ex`와 `lost`에 2씩 더합니다.",
    },
    {
      id: "t-cache",
      taskId: "report",
      title: "캐시 실패와 실행 시간",
      code: py`
def at(*addresses):
    return [{"op": "lw", "rd": 0, "rs1": 0, "rs2": None, "imm": 0, "pc": 0, "address": a, "taken": False} for a in addresses]

blocks = lambda *numbers: at(*[16 * n + 4 for n in numbers])
for title, trace, shape, want in [
    ("같은 블록의 네 워드", at(0, 4, 8, 12), (4, 1, 16), 1),
    ("같은 집합을 번갈아 사용하는 두 블록", blocks(0, 4, 0, 4), (4, 1, 16), 4),
    ("2웨이에 함께 저장되는 두 블록", blocks(0, 4, 0, 4), (2, 2, 16), 2),
    ("LRU로 교체하는 순서", blocks(0, 1, 0, 2, 0, 1), (1, 2, 16), 4),
    ("메모리에 접근하지 않는 명령어", at(None, 0, None, 0), (4, 1, 16), 1),
]:
    got = cache_misses(trace, *shape)
    assert got == want, f"{title}: 결과 {got}, 정답 {want}"
design = {"forwarding": True, "sets": 16, "ways": 1, "block": 16, "penalty": 20, "mhz": 500}
r = performance(at(0, 4, 64, 0, 256), design)
assert (r["misses"], r["clocks"]) == (3, 69), f"명령어 5개, 실패 3번의 결과: {r}"
assert abs(r["cpi"] - 13.8) < 1e-9 and abs(r["time"] - 0.138) < 1e-9, f"CPI는 13.8, 시간은 0.138입니다. 결과: {r}"
r = performance(at(0, 4), {**design, "penalty": 100, "mhz": 1000})
assert r["clocks"] == 106, f"실패 손실이 100일 때의 클록 수: {r['clocks']}"
`,
      hint: "주소를 `block`으로 나눈 몫이 블록의 번호이고, 번호를 `sets`로 나눈 나머지가 집합의 번호입니다. `lines = cache[number % sets]`에 번호가 있으면 `lines.remove(number)`, 없으면 실패를 세고 `len(lines) == ways`일 때 `lines.pop(0)`을 실행합니다. 두 경우 모두 마지막에 `lines.append(number)`를 실행하면 최근에 사용한 블록이 뒤에 옵니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      title: "적재-사용 정지를 줄이는 명령어 재배치",
      prompt: md`
분기가 없는 코드의 순서를 바꾸어 적재-사용 정지를 줄이는 함수를 작성합니다. 컴파일러의 [[lesson:data-hazards-forwarding|명령어 재배치]]와 같은 일입니다.

명령어는 \`"lw t1, 0(a0)"\`처럼 어셈블리 코드 한 줄로 나타냅니다. 시작 코드의 \`parse\`는 한 줄을 \`(이름, 쓰는 레지스터, 읽는 레지스터의 리스트, 주소)\`로 나눕니다. 주소는 \`lw\`와 \`sw\`에서 \`(기준 레지스터, 오프셋)\`이고 다른 명령어에서는 \`None\`입니다. \`load_use(first, second)\`는 바로 앞의 \`first\`가 적재한 값을 \`second\`가 읽으면 \`True\`를 반환합니다.

**1. \`depends(first, second)\`**: 앞에 있는 \`first\`와 뒤에 있는 \`second\`의 순서를 유지해야 하면 \`True\`를 반환합니다. 다음 가운데 하나라도 해당하면 유지해야 합니다.

- \`second\`가 \`first\`의 결과를 읽습니다.
- \`first\`가 읽는 레지스터에 \`second\`가 씁니다.
- 두 명령어가 같은 레지스터에 씁니다.
- 두 명령어가 모두 메모리에 접근하고 하나 이상이 \`sw\`입니다. 다만 기준 레지스터가 같고 오프셋이 다르면 서로 다른 워드이므로 제외합니다. 두 명령어 사이에서 기준 레지스터가 바뀌면 앞의 세 조건이 순서를 유지하므로 따로 확인하지 않습니다.

**2. \`schedule(lines)\`**: 재배치한 줄의 리스트를 반환합니다. 모든 줄을 배치할 때까지 다음을 반복합니다.

1. 아직 배치하지 않은 줄 가운데, 그 앞에 남아 있는 줄과 순서를 유지할 필요가 없는 줄을 후보로 정합니다.
2. 마지막에 배치한 줄과 적재-사용 관계가 아닌 후보를 고릅니다. 여러 개이면 원래 순서에서 가장 앞에 있는 것을 고릅니다.
3. 그런 후보가 없으면 첫 번째 후보를 고릅니다.

| 호출 | 결과 |
| --- | --- |
| \`depends("lw t1, 0(a0)", "add t3, t1, t2")\` | \`True\` |
| \`depends("sw t3, 12(a0)", "lw t4, 8(a0)")\` | \`False\` |
| \`depends("sw t3, 0(a0)", "lw t4, 0(a1)")\` | \`True\` |
`,
      starter: py`
import re

def parse(line):
    op, rest = line.split(None, 1)
    names = [name.strip() for name in rest.split(",")]
    if op in ("lw", "sw"):
        offset, base = re.fullmatch(r"(-?\d+)\((\w+)\)",
                                    names[1]).groups()
        place = (base, int(offset))
        if op == "lw":
            return op, names[0], [base], place
        return op, None, [names[0], base], place
    reads = [n for n in names[1:] if not re.match(r"-?\d", n)]
    return op, names[0], reads, None

def load_use(first, second):
    op, written, _, _ = parse(first)
    return op == "lw" and written in parse(second)[2]

def depends(first, second):
    op1, write1, reads1, place1 = parse(first)
    op2, write2, reads2, place2 = parse(second)
    # TODO: 네 조건을 확인합니다.
    return False

def schedule(lines):
    # TODO: 후보를 하나씩 골라 순서를 정합니다.
    return list(lines)

CODE = [
    "lw t1, 0(a0)", "lw t2, 4(a0)", "add t3, t1, t2",
    "sw t3, 12(a0)", "lw t4, 8(a0)", "add t5, t1, t4",
    "sw t5, 16(a0)",
]
for code in (CODE, schedule(CODE)):
    pairs = zip(code, code[1:])
    stalls = sum(load_use(a, b) for a, b in pairs)
    print("정지", stalls, code)
`,
      tests: py`
from riscv import run as _run

@test("depends: 같은 레지스터를 읽고 쓰는 세 경우")
def _():
    for first, second in [("lw t1, 0(a0)", "add t3, t1, t2"), ("add t3, t1, t2", "addi t1, t4, 1"), ("add t3, t1, t2", "lw t3, 0(a0)"), ("addi a0, a0, 4", "lw t1, 0(a0)")]:
        assert depends(first, second), f"{first} 다음의 {second}는 순서를 유지해야 합니다"

@test("depends: 관계없는 명령어와 같은 값을 읽는 명령어")
def _():
    for first, second in [("add t3, t1, t2", "add t4, t1, t2"), ("lw t1, 0(a0)", "lw t2, 0(a0)"), ("sw t1, 0(a0)", "add t3, t1, t2")]:
        assert not depends(first, second), f"{first} 다음의 {second}는 순서를 바꿀 수 있습니다"

@test("depends: 메모리에 접근하는 명령어")
def _():
    for first, second, want in [("sw t3, 12(a0)", "lw t4, 8(a0)", False), ("sw t3, 0(a0)", "lw t4, 0(a1)", True), ("lw t4, 4(a0)", "sw t3, 4(a0)", True), ("sw t1, 0(a0)", "sw t2, 0(a0)", True), ("sw t1, 0(a0)", "sw t2, 4(a1)", True)]:
        got = depends(first, second)
        assert bool(got) == want, f"{first} 다음의 {second}: 결과 {got}"

@test("schedule: 레슨의 코드에서 정지를 없앤다")
def _():
    want = [CODE[i] for i in (0, 1, 4, 2, 3, 5, 6)]
    assert schedule(CODE) == want, f"결과: {schedule(CODE)}"

@test("schedule: 바꿀 수 없으면 원래 순서를 유지한다")
def _():
    code = ["lw t0, 0(a0)", "addi t0, t0, 1", "sw t0, 0(a0)"]
    assert schedule(code) == code, f"결과: {schedule(code)}"
    assert schedule([]) == []

@test("schedule: 무작위 코드에서 결과가 같고 정지가 늘지 않는다")
def _():
    import random
    r = random.Random(3)
    t = lambda: r.choice(["t0", "t1", "t2", "t3"])
    a = lambda: r.choice(["a0", "a1"])
    make = [lambda: f"lw {t()}, {4 * r.randrange(4)}({a()})", lambda: f"sw {t()}, {4 * r.randrange(4)}({a()})", lambda: f"addi {a()}, {a()}, {4 * r.randrange(-1, 2)}",
            lambda: f"addi {t()}, {t()}, {r.randrange(-5, 6)}", lambda: f"add {t()}, {t()}, {t()}"]
    stalls = lambda code: sum(load_use(p, q) for p, q in zip(code, code[1:]))
    for _ in range(80):
        code = [r.choices(make, [6, 4, 1, 4, 4])[0]() for _ in range(r.randrange(2, 13))]
        after = schedule(code)
        assert sorted(after) == sorted(code), f"줄이 없어지거나 늘었습니다: {code}"
        given = dict(memory={0x1000: list(range(1, 60))}, a0=0x1040, a1=r.choice([0x1040, 0x1044]))
        before, now = _run("\n".join(code), **given), _run("\n".join(after), **given)
        assert before.x == now.x and before.memory == now.memory, f"결과가 달라진 코드: {code}"
        assert stalls(after) <= stalls(code), f"정지가 늘어난 코드: {code}"
`,
      hints: [
        "`depends`는 두 명령어만 보고 판정합니다. `write1`이 `None`이면 `first`는 레지스터에 쓰지 않는 `sw`입니다. `None`끼리 같다고 판정하지 않도록, 쓰는 레지스터가 있는지 먼저 확인합니다.",
        "`schedule`에서는 남은 줄의 리스트 `left`를 만들고, 하나를 고를 때마다 `left`에서 지우고 결과에 추가합니다. 번호가 `i`인 줄은 `left[0]`부터 `left[i - 1]`까지의 모든 줄과 의존 관계가 없을 때 후보입니다. `left`의 첫 줄은 항상 후보이므로 후보가 없는 경우는 생기지 않습니다.",
        "후보는 `ready = [line for i, line in enumerate(left) if not any(depends(left[j], line) for j in range(i))]`로 구합니다. 고를 줄은 `next((line for line in ready if not (result and load_use(result[-1], line))), ready[0])`입니다. 메모리 조건은 `place1 and place2 and \"sw\" in (op1, op2)`일 때 `not (place1[0] == place2[0] and place1[1] != place2[1])`을 반환합니다.",
      ],
      solution: py`
import re

def parse(line):
    op, rest = line.split(None, 1)
    names = [name.strip() for name in rest.split(",")]
    if op in ("lw", "sw"):
        offset, base = re.fullmatch(r"(-?\d+)\((\w+)\)",
                                    names[1]).groups()
        place = (base, int(offset))
        if op == "lw":
            return op, names[0], [base], place
        return op, None, [names[0], base], place
    reads = [n for n in names[1:] if not re.match(r"-?\d", n)]
    return op, names[0], reads, None

def load_use(first, second):
    op, written, _, _ = parse(first)
    return op == "lw" and written in parse(second)[2]

def depends(first, second):
    op1, write1, reads1, place1 = parse(first)
    op2, write2, reads2, place2 = parse(second)
    if write1 and (write1 in reads2 or write1 == write2):
        return True
    if write2 and write2 in reads1:
        return True
    if place1 and place2 and "sw" in (op1, op2):
        same_base = place1[0] == place2[0]
        return not (same_base and place1[1] != place2[1])
    return False

def schedule(lines):
    left, result = list(lines), []
    while left:
        ready = [line for i, line in enumerate(left)
                 if not any(depends(left[j], line)
                            for j in range(i))]
        chosen = ready[0]
        for line in ready:
            if not (result and load_use(result[-1], line)):
                chosen = line
                break
        left.remove(chosen)
        result.append(chosen)
    return result

CODE = [
    "lw t1, 0(a0)", "lw t2, 4(a0)", "add t3, t1, t2",
    "sw t3, 12(a0)", "lw t4, 8(a0)", "add t5, t1, t4",
    "sw t5, 16(a0)",
]
for code in (CODE, schedule(CODE)):
    pairs = zip(code, code[1:])
    stalls = sum(load_use(a, b) for a, b in pairs)
    print("정지", stalls, code)
`,
    },
    {
      key: "ch2",
      title: "코드만 바꾸어 배열의 합을 빠르게 구하기",
      prompt: md`
하드웨어를 그대로 두고 어셈블리 코드만 고쳐 실행 시간을 줄입니다. 시작 코드의 \`SUM\`은 \`a0\`번지부터 저장된 워드 \`a1\`개의 합을 구해 \`a0\`에 저장합니다.

\`clocks(m)\`은 실행을 마친 결과 \`m\`에서 클록 수를 계산합니다. 전달을 사용하는 5단계 파이프라인과 256바이트 직접 사상 캐시(블록 16바이트)를 사용하며, 캐시 실패 한 번에 20클록이 추가됩니다. 배열을 차례로 읽으면 블록마다 한 번은 실패하므로, 원소 256개에서 실패에 사용하는 1,280클록은 코드로 줄일 수 없습니다.

다음 조건을 모두 만족하도록 \`SUM\`을 고치십시오.

- \`a1\`은 0 이상이고 항상 4의 배수입니다. 0을 포함한 모든 길이에서 합이 정확해야 합니다.
- 원소 256개의 합을 2,100클록 이하로 구합니다. 시작 코드는 3,339클록이 걸립니다.
- 어셈블리 코드의 명령어는 40개 이하입니다.
- 배열의 값과 \`s0\`~\`s11\`의 값은 바꾸지 않습니다.
`,
      starter: py`
from riscv import run

def clocks(m):
    total, loaded, cache = 4, 0, {}
    after = m.trace[1:] + [m.trace[-1] + 4]
    for pc, following in zip(m.trace, after):
        op, rd, rs1, rs2, *_ = m.code[pc // 4]
        total += 1
        if loaded and loaded in (rs1, rs2):
            total += 1                 # 적재-사용 정지
        loaded = rd if op == "lw" else 0
        if following != pc + 4:
            total += 2                 # 이동해서 잃은 클록
    for _, address in m.accesses:
        block = address // 16
        if cache.get(block % 16) != block:
            cache[block % 16] = block
            total += 20                # 캐시 실패
    return total

# TODO: 실행하는 명령어와 이동하는 횟수를 줄입니다.
SUM = """
      li   a2, 0            # 합
      slli t1, a1, 2
      add  t1, a0, t1       # 배열의 끝
loop: bge  a0, t1, done
      lw   t0, 0(a0)
      add  a2, a2, t0
      addi a0, a0, 4
      j    loop
done: mv   a0, a2
"""
for n in [0, 4, 256]:
    m = run(SUM, memory={0x1000: [1] * n}, a0=0x1000, a1=n)
    print(n, "합", m["a0"], "명령어", m.count,
          "클록", clocks(m))
`,
      tests: py`
def _measure(values, **saved):
    m = run(SUM, memory={0x1000: values}, a0=0x1000, a1=len(values), **saved)
    total, loaded, cache = 4, 0, {}
    for pc, following in zip(m.trace, m.trace[1:] + [m.trace[-1] + 4]):
        op, rd, rs1, rs2, *_ = m.code[pc // 4]
        total += 1 + bool(loaded and loaded in (rs1, rs2)) + 2 * (following != pc + 4)
        loaded = rd if op == "lw" else 0
    for _, address in m.accesses:
        if cache.get(address // 16 % 16) != address // 16:
            cache[address // 16 % 16] = address // 16
            total += 20
    return m, total

@test("SUM: 길이가 다른 배열의 합이 정확하다")
def _():
    for n in [4, 8, 12, 20, 64, 256]:
        values = [(i * 37 + n) % 101 - 50 for i in range(n)]
        m, _ = _measure(values)
        assert m["a0"] == sum(values), f"원소 {n}개의 결과: {m['a0']}, 정답: {sum(values)}"

@test("SUM: 원소가 0개이면 합이 0이고 배열을 읽지 않는다")
def _():
    m, _ = _measure([])
    assert m["a0"] == 0 and m.accesses == [], f"합: {m['a0']}, 메모리 접근: {len(m.accesses)}번"

@test("SUM: 배열과 저장 레지스터를 바꾸지 않는다")
def _():
    values = list(range(1, 65))
    saved = {f"s{i}": 100 + i for i in range(12)}
    m, _ = _measure(values, **saved)
    assert m.words(0x1000, 64) == values, "배열의 값이 바뀌었습니다"
    changed = [name for name, value in saved.items() if m[name] != value]
    assert not changed, f"값이 바뀐 저장 레지스터: {', '.join(changed)}"

@test("SUM: 명령어가 40개 이하이다")
def _():
    m, _ = _measure([1] * 4)
    assert len(m.code) <= 40, f"작성한 명령어의 수: {len(m.code)}"

@test("SUM: 원소 256개의 합을 2100클록 이하로 구한다")
def _():
    _, total = _measure([1] * 256)
    assert total <= 2100, f"걸린 클록 수: {total}"
`,
      hints: [
        "시작 코드는 원소 하나에 명령어 5개를 실행하고, 적재-사용 정지로 1클록, `j`로 이동하면서 2클록을 더 사용합니다. 합을 구하는 데 필요한 명령어는 `lw`와 `add`뿐이므로 나머지를 줄입니다.",
        "조건을 반복문의 끝에서 확인하면 `j`가 필요하지 않습니다. 대신 원소가 0개인지 반복문 앞에서 한 번 확인합니다. 반복 한 번에 원소 네 개를 더하면 주소를 바꾸는 명령어와 분기의 횟수가 4분의 1로 줄어듭니다.",
        "반복문은 `lw t2, 0(a0)`부터 `lw t5, 12(a0)`까지 네 개, `add a2, a2, t2`부터 `add a2, a2, t5`까지 네 개, `addi a0, a0, 16`, `blt a0, t1, loop`의 순서로 작성합니다. 적재 명령어를 먼저 모아 두면 정지가 생기지 않습니다. 반복문 앞에는 `beq a0, t1, done`을 추가합니다.",
      ],
      solution: py`
from riscv import run

def clocks(m):
    total, loaded, cache = 4, 0, {}
    after = m.trace[1:] + [m.trace[-1] + 4]
    for pc, following in zip(m.trace, after):
        op, rd, rs1, rs2, *_ = m.code[pc // 4]
        total += 1
        if loaded and loaded in (rs1, rs2):
            total += 1                 # 적재-사용 정지
        loaded = rd if op == "lw" else 0
        if following != pc + 4:
            total += 2                 # 이동해서 잃은 클록
    for _, address in m.accesses:
        block = address // 16
        if cache.get(block % 16) != block:
            cache[block % 16] = block
            total += 20                # 캐시 실패
    return total

SUM = """
      li   a2, 0            # 합
      slli t1, a1, 2
      add  t1, a0, t1       # 배열의 끝
      beq  a0, t1, done     # 원소가 없으면 끝낸다
loop: lw   t2, 0(a0)        # 네 개를 먼저 읽는다
      lw   t3, 4(a0)
      lw   t4, 8(a0)
      lw   t5, 12(a0)
      add  a2, a2, t2
      add  a2, a2, t3
      add  a2, a2, t4
      add  a2, a2, t5
      addi a0, a0, 16
      blt  a0, t1, loop
done: mv   a0, a2
"""
for n in [0, 4, 256]:
    m = run(SUM, memory={0x1000: [1] * n}, a0=0x1000, a1=n)
    print(n, "합", m["a0"], "명령어", m.count,
          "클록", clocks(m))
`,
    },
  ],
});
