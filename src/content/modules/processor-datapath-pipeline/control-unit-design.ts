import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/control-unit-design";

export default defineLesson({
  id: "control-unit-design",
  title: "제어 장치의 설계",
  tier: "core",
  requires: ["single-cycle-datapath"],
  goal: "명령어의 비트에서 제어 신호를 구하는 진리표를 작성하고, 이를 논리식으로 구현한다.",
  why: "데이터패스의 멀티플렉서와 쓰기 신호를 올바르게 정해야 명령어가 의도한 대로 실행된다. 제어 장치를 직접 설계하면, 명령어를 하나 추가할 때 회로의 어느 부분을 고쳐야 하는지 알 수 있다.",
  body: md`
### 데이터패스에 필요한 제어 신호

앞 레슨의 데이터패스에는 멀티플렉서와 메모리가 있다. 어느 입력을 고를지, 값을 쓸지는 명령어마다 다르다. 이를 정하는 신호가 **제어 신호(control signal)**이고, 제어 장치는 명령어의 비트에서 이 신호를 구하는 조합 논리회로다.

| 신호 | 0일 때 | 1일 때 |
| --- | --- | --- |
| \`RegWrite\` | 레지스터에 쓰지 않는다 | rd에 값을 쓴다 |
| \`ALUSrc\` | ALU의 둘째 입력은 rs2의 값이다 | 둘째 입력은 즉시값이다 |
| \`MemWrite\` | 데이터 메모리에 쓰지 않는다 | rs2의 값을 메모리에 쓴다 |
| \`MemToReg\` | ALU의 결과를 레지스터에 쓴다 | 메모리에서 읽은 값을 쓴다 |
| \`Branch\` | 다음 PC는 $PC + 4$다 | $Z = 1$이면 다음 PC는 $PC + imm$이다 |

다음 PC를 고르는 신호는 \`Branch\`와 $Z$의 AND다. 이 밖에 [[lesson:alu-design-flags|ALU의 연산을 정하는 신호]] $M$과 $S$도 필요하다.

### 명령어마다 신호를 정하는 진리표

앞 레슨에서 정리한 표를 신호의 값으로 바꾸면 다음과 같다.

| 명령어 | opcode | \`RegWrite\` | \`ALUSrc\` | \`MemWrite\` | \`MemToReg\` | \`Branch\` |
| --- | --- | :---: | :---: | :---: | :---: | :---: |
| R 형식 | \`0110011\` | 1 | 0 | 0 | 0 | 0 |
| \`addi\` | \`0010011\` | 1 | 1 | 0 | 0 | 0 |
| \`lw\` | \`0000011\` | 1 | 1 | 0 | 1 | 0 |
| \`sw\` | \`0100011\` | 0 | 1 | 1 | X | 0 |
| \`beq\` | \`1100011\` | 0 | 0 | 0 | X | 1 |

\`sw\`와 \`beq\`는 레지스터에 쓰지 않으므로 \`MemToReg\`가 어느 값이어도 결과가 같다. 이런 출력을 [[lesson:karnaugh-map-four-variables|무관항]]이라 하고 X로 적는다.

:::warn 흔한 오해: 명령어가 사용하지 않는 신호는 모두 무관항이다
멀티플렉서의 선택 신호는 고른 값을 사용하지 않으면 무관항이다. \`RegWrite\`와 \`MemWrite\`는 저장된 값을 바꾸는 신호이므로, 쓰지 않는 명령어에서 반드시 0이어야 한다. \`sw\`에서 \`RegWrite\`가 1이면 rd의 자리에 있는 즉시값의 하위 5비트를 레지스터 번호로 읽어 관계없는 레지스터를 바꾼다.
:::

### ALU의 신호를 두 단계로 정하기

\`lw\`, \`sw\`, \`addi\`에서는 덧셈, \`beq\`에서는 뺄셈을 한다. R 형식의 연산은 funct3과 funct7에 따라 다르다. 그래서 제어 장치를 둘로 나눈다.

- **주 제어 장치**는 opcode에서 위 표의 신호와 2비트 신호 \`ALUOp\`을 만든다. \`ALUOp\`은 덧셈이면 00, 뺄셈이면 01, R 형식이면 10이다.
- **ALU 제어**는 \`ALUOp\`이 10일 때만 funct3과 명령어의 30번 비트를 확인해 $M$과 $S$를 정한다.

| 명령어 | \`ALUOp\` | funct3 | 30번 비트 | $M$ | $S$ |
| --- | :---: | :---: | :---: | :---: | :---: |
| \`lw\`, \`sw\`, \`addi\` | 00 | 사용하지 않음 | 사용하지 않음 | 0 | 10 |
| \`beq\` | 01 | 사용하지 않음 | 사용하지 않음 | 1 | 10 |
| \`add\` | 10 | 000 | 0 | 0 | 10 |
| \`sub\` | 10 | 000 | 1 | 1 | 10 |
| \`slt\` | 10 | 010 | 0 | 1 | 11 |
| \`or\` | 10 | 110 | 0 | 0 | 01 |
| \`and\` | 10 | 111 | 0 | 0 | 00 |

한 번에 처리하면 입력이 opcode 7비트, funct3 3비트, 30번 비트까지 11개인 진리표가 필요하다. 두 단계로 나누면 표가 작아지고, R 형식의 연산을 추가할 때 ALU 제어만 고치면 된다.

\`addi\`에서 30번 비트를 확인하면 안 된다는 점에 주의한다. I 형식에서 30번 비트는 funct7이 아니라 즉시값의 일부다. \`addi a0, a0, -5\`의 30번 비트는 1이므로, 이를 확인하면 덧셈을 뺄셈으로 잘못 실행한다.

### 진리표를 논리식으로 바꾸기

다섯 opcode의 하위 네 비트는 모두 \`0011\`이다. 따라서 6, 5, 4번 비트만 보면 명령어를 구분할 수 있다. 세 비트를 차례로 $p$, $q$, $r$이라 하면 R 형식은 011, \`addi\`는 001, \`lw\`는 000, \`sw\`는 010, \`beq\`는 110이다.

나머지 세 조합 100, 101, 111은 실행하지 않는 명령어이므로 무관항으로 둔다. 카르노 맵으로 식을 간소화하면 다음과 같다.

\`\`\`math
\begin{aligned}
\text{RegWrite} &= \overline{q} + r &
\text{ALUSrc} &= \overline{q} + \overline{p}\,\overline{r} \\
\text{MemWrite} &= \overline{p}\,q\,\overline{r} &
\text{MemToReg} &= \overline{r} \\
\text{Branch} &= p
\end{aligned}
\`\`\`

신호마다 게이트 몇 개면 된다. 실제 프로세서에서는 정의되지 않은 opcode를 무관항으로 두지 않는다. 이런 명령어가 들어오면 쓰기 신호를 0으로 만들고 운영체제에 오류를 알린다.

### 명령어를 추가하는 방법

- \`ori\`, \`andi\`: 필요한 경로가 \`addi\`와 같으므로 데이터패스는 그대로 둔다. ALU 제어가 funct3을 확인하도록 \`ALUOp\`의 값을 하나 추가한다.
- \`jal\`: 레지스터에 $PC + 4$를 쓰고 조건 없이 이동한다. 레지스터에 쓸 값을 고르는 멀티플렉서에 입력을 하나 추가하고, 이동을 정하는 신호도 추가해야 한다.

:::info 하드와이어드 제어와 마이크로프로그램 제어
제어 신호를 논리 게이트로 직접 만드는 방식을 **하드와이어드 제어(hardwired control)**라 한다. 명령어를 여러 클록에 나누어 실행하는 프로세서에서는 제어 장치가 [[lesson:finite-state-machines|유한 상태 기계]]가 된다. 이때 클록마다 내보낼 신호를 작은 메모리에 저장하고 차례로 읽는 방식을 **마이크로프로그램 제어(microprogrammed control)**라 한다. 복잡한 명령어를 추가하거나 고치기 쉽다.
:::

### 논리식이 진리표와 같은지 확인하기

다음 코드는 논리식으로 구한 신호를 진리표와 비교한다. \`^ 1\`은 비트를 반대로 바꾸고, X인 자리는 어느 값이어도 맞은 것으로 처리한다.

\`\`\`python
table = {    # RegWrite, ALUSrc, MemWrite, MemToReg, Branch
    "R":    ("0110011", "10000"),
    "addi": ("0010011", "11000"),
    "lw":   ("0000011", "11010"),
    "sw":   ("0100011", "011X0"),
    "beq":  ("1100011", "000X1"),
}

def control(p, q, r):
    np, nq, nr = p ^ 1, q ^ 1, r ^ 1
    return [nq | r, nq | np & nr, np & q & nr, nr, p]

for name, (opcode, want) in table.items():
    p, q, r = (int(c) for c in opcode[:3])
    got = "".join(str(v) for v in control(p, q, r))
    same = all(w in ("X", g) for g, w in zip(got, want))
    print(f"{name:4}", got, want, same)
\`\`\`

\`\`\`output
R    10000 10000 True
addi 11000 11000 True
lw   11010 11010 True
sw   01110 011X0 True
beq  00011 000X1 True
\`\`\`

\`sw\`와 \`beq\`에서 \`MemToReg\`는 1이 되었다. 무관항을 1로 보고 식을 $\overline{r}$로 줄였기 때문이며, 실행 결과에는 영향을 주지 않는다.
`,
  experiment: {
    title: "잘못된 제어 신호의 결과 확인하기",
    diagram: "arch-control-signals",
    instructions: md`
1. \`lw\`에서 \`MemToReg\`를 0으로 바꾸고, \`t0\`에 저장되는 값이 무엇인지 설명하십시오.
2. \`sw\`에서 \`RegWrite\`를 1로 바꾸고, 어느 레지스터가 바뀌는지 확인하십시오. 그 번호가 명령어의 어느 필드에서 나왔는지 설명하십시오.
3. \`sw\`와 \`beq\`에서 \`MemToReg\`를 바꾸고 결과가 달라지는지 확인하십시오.
`,
    expected: md`
- 메모리에서 읽은 4가 아니라 ALU가 계산한 주소 4104(\`0x1008\`)가 저장된다.
- \`tp\`가 바뀐다. \`tp\`의 번호는 4이고, \`sw a1, 4(a0)\`에서 rd의 자리에는 즉시값의 하위 5비트인 4가 저장되어 있다.
- 달라지지 않는다. 두 명령어는 레지스터에 쓰지 않으므로 \`MemToReg\`는 무관항이다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      question: "`Branch`와 $Z$로 다음 PC를 고르는 코드입니다. 출력을 입력하십시오.",
      code: py`
def next_pc(pc, imm, branch, z):
    return pc + (imm if branch & z else 4)

print(next_pc(8, 12, 1, 1), next_pc(8, 12, 1, 0),
      next_pc(8, 12, 0, 1))
`,
      expected: "20 12 12",
      explanation: "두 신호가 모두 1일 때만 즉시값을 더해 20이 된다. `beq`에서 두 값이 다르면 $Z = 0$이므로 12다. 분기 명령어가 아니면 계산 결과가 0이어서 $Z = 1$이더라도 `Branch`가 0이므로 12다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`sw`의 제어 신호에서 `MemToReg`는 무관항으로 둘 수 있지만 `RegWrite`는 0이어야 하는 이유를 설명하라.",
      answer: md`
\`MemToReg\`는 레지스터에 쓸 값을 고르는 신호다. \`sw\`는 레지스터에 쓰지 않으므로 멀티플렉서가 어느 값을 골라도 그 값이 저장되지 않는다. 따라서 결과가 같고, 논리식을 줄이기 좋은 값으로 정할 수 있다.

\`RegWrite\`는 레지스터 파일에 값을 쓸지 정하는 신호다. 1이면 다음 상승 에지에서 실제로 레지스터가 바뀐다. \`sw\`에는 rd가 없고 그 자리에 즉시값의 하위 5비트가 있으므로, 이 비트가 가리키는 레지스터에 ALU의 결과나 메모리의 값이 저장된다. 프로그램이 사용하던 값이 사라지므로 반드시 0이어야 한다.
`,
      keyPoints: [
        "`MemToReg`가 고른 값은 레지스터에 쓰지 않으면 사용되지 않는다고 설명했다.",
        "`RegWrite`가 1이면 저장된 값이 실제로 바뀐다고 설명했다.",
        "rd의 자리에 즉시값의 비트가 있어 관계없는 레지스터가 바뀐다고 설명했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`sw`를 실행할 때 `RegWrite`, `ALUSrc`, `MemWrite`의 값은?",
      choices: ["1, 1, 0", "0, 0, 1", "0, 1, 1", "1, 0, 1"],
      answer: 2,
      explanation: "`sw`는 레지스터에 쓰지 않으므로 `RegWrite`는 0이다. 주소를 구하려면 즉시값을 더해야 하므로 `ALUSrc`는 1이고, 메모리에 쓰므로 `MemWrite`는 1이다. 1, 1, 0은 `lw`와 `addi`의 값이다.",
    },
    {
      key: "c2",
      question: "`RegWrite`가 고장 나서 항상 1이다. 잘못 실행되는 명령어는?",
      choices: ["`add`와 `lw`", "`sw`와 `beq`", "`addi`와 `sw`", "모든 명령어"],
      answer: 1,
      explanation: "`RegWrite`가 0이어야 하는 `sw`와 `beq`만 영향을 받는다. 두 명령어에는 rd가 없으므로 즉시값의 일부가 가리키는 레지스터가 바뀐다. `add`, `addi`, `lw`는 원래 1이므로 올바르게 실행된다.",
    },
    {
      key: "c3",
      question: "ALU 제어가 `addi`에서 명령어의 30번 비트를 확인하면 안 되는 이유는?",
      choices: [
        "`addi`에서는 30번 비트가 항상 0이기 때문이다.",
        "30번 비트가 rs2의 번호를 나타내기 때문이다.",
        "ALU 제어에는 opcode가 전달되지 않기 때문이다.",
        "I 형식에서 30번 비트는 즉시값의 일부이기 때문이다.",
      ],
      answer: 3,
      explanation: "I 형식에서는 31~20번 비트가 모두 즉시값이다. 음수를 더하는 `addi`에서는 30번 비트가 1일 수 있으므로, 이를 보고 연산을 정하면 뺄셈으로 잘못 실행된다. rs2의 번호는 24~20번 비트에 있다.",
    },
    {
      key: "c4",
      question: "$PC + imm$이 다음 PC로 선택되는 조건은?",
      choices: ["`Branch`와 $Z$가 모두 1이다.", "`Branch`가 1이다.", "$Z$가 1이다.", "`Branch`와 $Z$ 가운데 하나 이상이 1이다."],
      answer: 0,
      explanation: "`beq`를 실행하고 있고 두 값이 같을 때만 분기한다. `Branch`만 확인하면 값이 달라도 이동하고, $Z$만 확인하면 `sub`의 결과가 0일 때도 이동한다.",
    },
    {
      key: "c5",
      question: "`ori`를 실행할 수 있게 하려면 어느 부분을 고쳐야 하는가?",
      choices: [
        "레지스터에 쓸 값을 고르는 멀티플렉서에 입력을 추가한다.",
        "데이터 메모리에 읽기 포트를 추가한다.",
        "주 제어 장치와 ALU 제어가 $S = 01$을 만들도록 고친다.",
        "다음 PC를 구하는 덧셈기를 하나 더 둔다.",
      ],
      answer: 2,
      explanation: "`ori`는 rs1의 값과 즉시값으로 계산하고 ALU의 결과를 쓴다. 이 경로는 `addi`와 같으므로 데이터패스는 그대로 두고, ALU가 OR을 선택하도록 제어만 바꾼다. 레지스터에 쓸 값을 고르는 멀티플렉서의 입력은 `jal`처럼 다른 값을 쓰는 명령어를 추가할 때 늘린다.",
    },
  ],
  references: [
    {
      title: "Wikipedia · Control unit",
      url: "https://en.wikipedia.org/wiki/Control_unit",
      note: "하드와이어드 제어와 마이크로프로그램 제어의 구조 (영문)",
    },
    {
      title: "RISC-V Unprivileged ISA · RV32/64G Instruction Set Listings",
      url: "https://docs.riscv.org/reference/isa/unpriv/rv-32-64g.html",
      note: "명령어마다의 opcode와 funct 필드 (영문)",
    },
  ],
});
