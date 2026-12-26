import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/nand-nor-implementation";

export default defineLesson({
  id: "nand-nor-implementation",
  title: "NAND와 NOR만으로 회로 구성하기",
  tier: "core",
  requires: ["karnaugh-map-four-variables"],
  goal: "NAND 게이트만으로 기본 게이트를 만들고, 곱의 합 식을 NAND 회로로, 합의 곱 식을 NOR 회로로 바꾼다.",
  why: "반도체 칩에서는 NAND와 NOR가 AND와 OR보다 트랜지스터를 적게 사용하고 더 빠르다. 한 종류의 게이트로 모든 회로를 만들 수 있으면 부품의 종류를 줄이고 제조와 검사를 단순하게 할 수 있다.",
  body: md`
### 게이트 한 종류로 모든 회로 만들기

카르노 맵으로 줄인 식에는 AND, OR, NOT이 함께 나온다. 그러나 실제 칩에서는 NAND와 NOR를 주로 사용한다. CMOS 구조에서 입력이 두 개인 NAND는 트랜지스터 네 개로 만들지만, AND는 NAND 뒤에 NOT을 붙여야 하므로 여섯 개가 필요하기 때문이다.

그렇다면 NAND만으로 모든 회로를 만들 수 있는지 확인해야 한다. 어떤 진리표든 AND, OR, NOT으로 나타낼 수 있으므로, NAND로 이 세 게이트를 만들 수 있으면 충분하다. 이처럼 한 종류 또는 몇 종류의 게이트로 모든 논리 함수를 만들 수 있는 성질을 **완전성(functional completeness)**이라 한다.

### NAND로 만드는 기본 게이트

**NOT**은 NAND의 두 입력에 같은 신호를 연결해 만든다. 멱등 법칙에 따라 $A \cdot A = A$이기 때문이다.

\`\`\`math
\overline{A \cdot A} = \overline{A}
\`\`\`

**AND**는 NAND의 출력을 다시 부정한다. NAND 두 개를 사용한다.

\`\`\`math
\overline{\overline{A \cdot B}} = A \cdot B
\`\`\`

**OR**는 두 입력을 먼저 부정한 뒤 NAND에 연결한다. 드모르간 법칙에 따라 부정이 나누어지면서 AND가 OR로 바뀐다.

\`\`\`math
\overline{\overline{A} \cdot \overline{B}} = \overline{\overline{A}} + \overline{\overline{B}} = A + B
\`\`\`

| 만들려는 게이트 | NAND의 수 | 방법 |
| --- | ---: | --- |
| NOT | 1 | 두 입력에 $A$를 연결한다 |
| AND | 2 | NAND 뒤에 NOT을 붙인다 |
| OR | 3 | 입력마다 NOT을 붙이고 NAND에 연결한다 |

세 게이트를 모두 만들 수 있으므로 NAND만으로 모든 논리회로를 만들 수 있다. NOR도 같은 성질이 있다. 두 입력에 같은 신호를 연결하면 $\overline{A + A} = \overline{A}$로 NOT이 되고, 나머지도 드모르간 법칙으로 만들 수 있다.

### 곱의 합을 NAND 회로로 바꾸기

게이트를 하나씩 NAND로 바꾸면 게이트의 수가 늘어난다. $Y = A \cdot B + C \cdot D$에서 AND 두 개를 NAND 네 개로, OR 하나를 NAND 세 개로 바꾸면 모두 일곱 개가 필요하다. 식 전체를 한 번에 바꾸면 훨씬 적게 사용한다. 식을 두 번 부정하고 안쪽 부정에 드모르간 법칙을 적용한다.

\`\`\`math
Y = \overline{\overline{A \cdot B + C \cdot D}} = \overline{\overline{A \cdot B} \cdot \overline{C \cdot D}}
\`\`\`

결과는 NAND의 출력 두 개를 다시 NAND로 연결한 식이다. 구조를 비교하면 다음과 같다.

| 구조 | 첫째 단 | 둘째 단 | 게이트의 수 | 트랜지스터의 수 |
| --- | --- | --- | ---: | ---: |
| AND-OR | AND 2개 | OR 1개 | 3 | $3 \times 6 = 18$ |
| NAND-NAND | NAND 2개 | NAND 1개 | 3 | $3 \times 4 = 12$ |

게이트의 종류만 바뀌고 연결은 그대로다. 곱의 합으로 된 식이라면 **AND와 OR를 모두 NAND로 바꾸기만 하면 된다.** 첫째 단의 부정과 둘째 단 입력 쪽의 부정이 서로 없어지기 때문이다.

### 변수 하나로 된 항이 있을 때

$Y = A \cdot B + C$에는 AND를 지나지 않고 OR로 바로 들어가는 $C$가 있다. 같은 방법으로 바꾸면 $C$에 부정이 하나 남는다.

\`\`\`math
Y = \overline{\overline{A \cdot B} \cdot \overline{C}}
\`\`\`

따라서 변수가 하나뿐인 항은 부정해서 둘째 단에 연결한다.

:::warn 흔한 실수: 변수 하나인 항을 그대로 연결한다
$C$를 부정하지 않고 NAND에 연결하면 $\overline{\overline{A \cdot B} \cdot C} = A \cdot B + \overline{C}$가 되어 다른 함수가 된다. 첫째 단의 NAND를 지난 항은 이미 부정되어 있지만, 바로 연결하는 항은 부정되어 있지 않다. 둘째 단으로 들어가는 모든 신호가 처음 항의 부정인지 확인한다.
:::

### 합의 곱을 NOR 회로로 바꾸기

합의 곱으로 된 식은 같은 방법으로 NOR 회로가 된다. OR와 AND를 모두 NOR로 바꾼다.

\`\`\`math
Y = (A + B) \cdot (C + D) = \overline{\overline{(A + B) \cdot (C + D)}} = \overline{\overline{A + B} + \overline{C + D}}
\`\`\`

| 식의 형태 | 바꾸는 회로 | 사용하는 게이트 |
| --- | --- | --- |
| 곱의 합 $A \cdot B + C \cdot D$ | AND-OR → NAND-NAND | NAND |
| 합의 곱 $(A + B) \cdot (C + D)$ | OR-AND → NOR-NOR | NOR |

NOR로 구성하려면 카르노 맵에서 0을 묶어 합의 곱을 구하는 것부터 시작한다.

### XOR을 NAND 네 개로 만들기

$A \oplus B = A \cdot \overline{B} + \overline{A} \cdot B$를 앞의 방법으로 바꾸면 NOT 두 개를 포함해 NAND 다섯 개가 필요하다. 중간 신호 하나를 함께 사용하면 네 개로 줄일 수 있다.

| 신호 | 계산 | $AB = 00$ | 01 | 10 | 11 |
| --- | --- | :---: | :---: | :---: | :---: |
| $N_1$ | $\overline{A \cdot B}$ | 1 | 1 | 1 | 0 |
| $N_2$ | $\overline{A \cdot N_1}$ | 1 | 1 | 0 | 1 |
| $N_3$ | $\overline{B \cdot N_1}$ | 1 | 0 | 1 | 1 |
| $Y$ | $\overline{N_2 \cdot N_3}$ | 0 | 1 | 1 | 0 |

$N_1$을 $A$와 $B$ 양쪽에서 사용해 $\overline{A}$와 $\overline{B}$를 따로 만들지 않았다. 출력 하나를 여러 게이트에서 사용하면 게이트의 수를 줄일 수 있다.

### 코드로 확인하기

NAND 함수 하나만 사용해 회로를 작성하고 처음 식과 비교한다.

\`\`\`python
def nand(a, b):
    return 1 - (a & b)

def xor4(a, b):
    n1 = nand(a, b)
    return nand(nand(a, n1), nand(b, n1))

same = True
for row in range(16):
    a, b, c, d = (row >> i & 1 for i in [3, 2, 1, 0])
    if (a & b | c & d) != nand(nand(a, b), nand(c, d)):
        same = False
print("AND-OR와 NAND-NAND:", "같음" if same else "다름")
print("XOR:", [xor4(a, b) for a in [0, 1] for b in [0, 1]])
\`\`\`

\`\`\`output
AND-OR와 NAND-NAND: 같음
XOR: [0, 1, 1, 0]
\`\`\`

입력 열여섯 가지에서 두 회로의 출력이 모두 같다. XOR의 출력도 진리표와 같다.
`,
  experiment: {
    title: "처음 회로와 NAND 회로 비교하기",
    diagram: "logic-nand-conversion",
    instructions: md`
1. NOT, AND, OR를 차례로 고르고 아래쪽 회로에 사용한 NAND의 수를 세십시오.
2. OR에서 입력을 $A = 0$, $B = 1$로 맞추고 첫째 단 NAND 두 개의 출력을 기록하십시오. 어떤 게이트의 역할을 하는지 설명하십시오.
3. \`A·B + C·D\`를 고르고 $A = B = 1$, $C = D = 0$을 입력하십시오. 두 회로의 첫째 단 출력이 서로 어떻게 다른지 비교하십시오.
`,
    expected: md`
- NOT은 한 개, AND는 두 개, OR는 세 개다.
- 첫째 단의 두 출력은 1과 0이다. 각 입력을 부정하므로 NOT의 역할을 한다.
- 위쪽 회로의 첫째 단은 1과 0이고 아래쪽 회로는 0과 1이다. 서로 반대이지만 둘째 단의 NAND가 입력을 부정한 효과를 내므로 마지막 출력은 같다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      question: "NAND만 사용한 회로입니다. 출력되는 한 줄을 입력하십시오.",
      code: py`
def nand(a, b):
    return 1 - (a & b)

def circuit(a, b, c):
    return nand(nand(a, b), nand(c, c))

print(circuit(1, 1, 0), circuit(0, 1, 0), circuit(0, 0, 1))
`,
      expected: "1 0 1",
      explanation: "`nand(c, c)`는 $\\overline{C}$이므로 회로는 $\\overline{\\overline{A \\cdot B} \\cdot \\overline{C}} = A \\cdot B + C$다. 첫 입력은 $A \\cdot B = 1$이므로 1, 둘째 입력은 두 항이 모두 0이므로 0, 셋째 입력은 $C = 1$이므로 1이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "$Y = \\overline{A} \\cdot B + C$를 입력이 두 개인 NAND만으로 구성하는 과정을 식으로 쓰고, 필요한 NAND의 수를 구하라.",
      answer: md`
식을 두 번 부정하고 안쪽 부정에 드모르간 법칙을 적용한다.

$Y = \overline{\overline{\overline{A} \cdot B + C}} = \overline{\overline{\overline{A} \cdot B} \cdot \overline{C}}$

필요한 게이트는 다음과 같다.

1. $\overline{A}$를 만드는 NAND(두 입력에 $A$를 연결)
2. $\overline{\overline{A} \cdot B}$를 만드는 NAND
3. $\overline{C}$를 만드는 NAND(두 입력에 $C$를 연결)
4. 둘째와 셋째 결과를 연결하는 NAND

모두 네 개다. $C$는 변수가 하나뿐인 항이므로 부정해서 마지막 단에 연결한다.
`,
      keyPoints: [
        "식을 두 번 부정하고 드모르간 법칙을 적용해 NAND의 형태로 바꾸었다.",
        "변수 하나인 항 $C$를 부정해 연결했다.",
        "$\\overline{A}$와 $\\overline{C}$를 만드는 NAND를 포함해 네 개라고 구했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "NAND 게이트 하나로 NOT을 만드는 방법은?",
      choices: [
        "한 입력에 신호를 연결하고 다른 입력에 0을 연결한다.",
        "두 입력에 같은 신호를 연결한다.",
        "출력을 자기 입력에 다시 연결한다.",
        "NAND 하나로는 NOT을 만들 수 없다.",
      ],
      answer: 1,
      explanation: "두 입력에 $A$를 연결하면 $\\overline{A \\cdot A} = \\overline{A}$다. 한 입력에 0을 연결하면 $\\overline{A \\cdot 0} = 1$이 되어 출력이 항상 1이다. 다른 입력에 1을 연결해도 NOT이 되지만 0은 안 된다. 출력을 입력에 다시 연결하면 값이 정해지지 않을 수 있다.",
    },
    {
      key: "c2",
      question: "$Y = \\overline{\\overline{A \\cdot B} \\cdot \\overline{C \\cdot D}}$와 동치인 식은?",
      choices: ["$(A + B) \\cdot (C + D)$", "$\\overline{A \\cdot B} + \\overline{C \\cdot D}$", "$A \\cdot B \\cdot C \\cdot D$", "$A \\cdot B + C \\cdot D$"],
      answer: 3,
      explanation: "바깥쪽 부정을 나누면 $\\overline{\\overline{A \\cdot B}} + \\overline{\\overline{C \\cdot D}}$이고 이중 부정이 없어져 $A \\cdot B + C \\cdot D$가 된다. $\\overline{A \\cdot B} + \\overline{C \\cdot D}$는 안쪽 부정을 없애지 않은 식이고, $(A + B) \\cdot (C + D)$는 NOR 두 단으로 만드는 식이다.",
    },
    {
      key: "c3",
      question: "$Y = A \\cdot B + C$를 NAND 두 단으로 구성할 때 둘째 단 NAND에 연결할 두 신호는?",
      choices: [
        "$\\overline{A \\cdot B}$와 $\\overline{C}$",
        "$\\overline{A \\cdot B}$와 $C$",
        "$A \\cdot B$와 $C$",
        "$A \\cdot B$와 $\\overline{C}$",
      ],
      answer: 0,
      explanation: "둘째 단의 NAND가 입력을 부정해 OR로 연결하므로, 모든 입력이 원래 항의 부정이어야 한다. $A \\cdot B$는 첫째 단의 NAND를 지나며 부정되지만 $C$는 따로 부정해야 한다. $C$를 그대로 연결하면 $A \\cdot B + \\overline{C}$가 된다.",
    },
    {
      key: "c4",
      question: "NOR 게이트만 사용해 두 단으로 구성하기에 알맞은 식의 형태는?",
      choices: [
        "AND로 만든 항을 OR로 연결한 곱의 합",
        "변수를 모두 XOR로 연결한 식",
        "OR로 만든 항을 AND로 연결한 합의 곱",
        "카르노 맵에서 1을 묶어 구한 식",
      ],
      answer: 2,
      explanation: "합의 곱에서 OR와 AND를 모두 NOR로 바꾸면 기능이 유지된다. 곱의 합과 카르노 맵에서 1을 묶어 구한 식은 NAND로 바꾸는 형태다. NOR로 구성하려면 맵에서 0을 묶어 합의 곱을 구한다. XOR로 연결한 식은 두 단으로 바로 바뀌지 않는다.",
    },
    {
      key: "c5",
      question: "AND 세 개와 OR 두 개로 이루어진 곱의 합 회로(각 게이트의 입력은 두 개)를 같은 연결의 NAND 회로로 바꿀 수 없는 경우는?",
      choices: [
        "OR의 출력이 다른 OR의 입력으로 이어지는 경우. 부정이 짝을 이루지 않기 때문이다.",
        "입력 변수가 네 개를 넘는 경우. NAND가 입력을 두 개만 받을 수 있기 때문이다.",
        "AND의 출력이 모두 다른 경우. NAND는 같은 신호만 연결할 수 있기 때문이다.",
        "항상 바꿀 수 있다. 게이트의 종류만 바꾸면 되기 때문이다.",
      ],
      answer: 0,
      explanation: "종류만 바꾸는 방법은 AND 단 뒤에 OR 단이 하나 있을 때 성립한다. 첫째 단의 부정과 둘째 단 입력의 부정이 짝을 이루어 없어지기 때문이다. OR가 두 단으로 이어지면 두 OR 사이에 부정이 남으므로 NOT을 추가해야 한다. 입력 변수의 수나 신호가 서로 다른 것은 문제가 되지 않는다.",
    },
  ],
  references: [
    {
      title: "Wikipedia · NAND logic",
      url: "https://en.wikipedia.org/wiki/NAND_logic",
      note: "NAND만으로 만든 기본 게이트와 XOR의 회로도 (영문)",
    },
  ],
});
