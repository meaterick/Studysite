import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/boolean-algebra-laws";

export default defineLesson({
  id: "boolean-algebra-laws",
  title: "불 대수의 법칙과 드모르간 법칙",
  tier: "core",
  requires: ["boolean-expressions-circuits"],
  goal: "불 대수의 법칙과 드모르간 법칙으로 논리식을 변형하고, 두 식이 같은지 진리표로 확인한다.",
  why: "같은 기능을 게이트 7개로 만들 수도 있고 3개로 만들 수도 있다. 게이트가 적으면 회로의 크기와 전력 소비가 줄고 결과도 빨리 나온다. 불 대수의 법칙은 기능을 바꾸지 않으면서 식을 줄이는 근거다.",
  body: md`
### 기능은 같고 게이트의 수가 다른 회로

다음 두 식의 진리표를 작성하면 여덟 행의 출력이 모두 같다.

\`\`\`math
Y_1 = A \cdot B + A \cdot C, \qquad Y_2 = A \cdot (B + C)
\`\`\`

$Y_1$은 AND 두 개와 OR 하나로 게이트 세 개가 필요하고, $Y_2$는 OR 하나와 AND 하나로 두 개가 필요하다. 모든 입력에서 출력이 같은 두 식을 **동치(equivalent)**라 한다. 회로를 설계할 때는 동치인 식 가운데 게이트가 적은 식을 고른다.

논리식을 동치인 다른 식으로 바꾸는 규칙을 모은 것이 **불 대수(Boolean algebra)**다. 값이 0과 1뿐이므로 규칙이 맞는지 모든 경우를 직접 계산해 확인할 수 있다.

### 변수가 하나인 법칙

변수 하나와 상수 0, 1의 관계는 다음과 같다.

| 법칙 | AND | OR | 뜻 |
| --- | --- | --- | --- |
| 항등 법칙 | $A \cdot 1 = A$ | $A + 0 = A$ | 결과에 영향을 주지 않는 상수가 있다 |
| 지배 법칙 | $A \cdot 0 = 0$ | $A + 1 = 1$ | 결과를 혼자 정하는 상수가 있다 |
| 멱등 법칙 | $A \cdot A = A$ | $A + A = A$ | 같은 신호를 두 번 연결해도 그대로다 |
| 보수 법칙 | $A \cdot \overline{A} = 0$ | $A + \overline{A} = 1$ | 신호와 그 부정은 동시에 1이 되지 않고, 둘 가운데 하나는 반드시 1이다 |

부정을 두 번 하면 처음 값이 된다. $\overline{\overline{A}} = A$이고 이중 부정 법칙이라 한다.

예를 들어 $A + \overline{A} = 1$은 $A = 0$이면 $0 + 1 = 1$, $A = 1$이면 $1 + 0 = 1$이므로 맞다. 두 경우를 모두 확인했으므로 증명이 끝난 것이다.

### 변수가 여러 개인 법칙

| 법칙 | 식 |
| --- | --- |
| 교환 법칙 | $A \cdot B = B \cdot A$, $\quad A + B = B + A$ |
| 결합 법칙 | $(A \cdot B) \cdot C = A \cdot (B \cdot C)$, $\quad (A + B) + C = A + (B + C)$ |
| 분배 법칙 | $A \cdot (B + C) = A \cdot B + A \cdot C$, $\quad A + B \cdot C = (A + B) \cdot (A + C)$ |
| 흡수 법칙 | $A + A \cdot B = A$, $\quad A \cdot (A + B) = A$ |
| 부정이 있는 흡수 법칙 | $A + \overline{A} \cdot B = A + B$ |

분배 법칙의 둘째 식과 흡수 법칙은 보통의 수 계산에는 없는 규칙이다. 흡수 법칙은 앞의 법칙으로 유도할 수 있다.

| 단계 | 식 | 사용한 법칙 |
| :---: | --- | --- |
| 1 | $A + A \cdot B$ | 처음 식 |
| 2 | $A \cdot 1 + A \cdot B$ | 항등 법칙 |
| 3 | $A \cdot (1 + B)$ | 분배 법칙 |
| 4 | $A \cdot 1$ | 지배 법칙 |
| 5 | $A$ | 항등 법칙 |

$A$가 1이면 $B$와 관계없이 전체가 1이고, $A$가 0이면 $A \cdot B$도 0이다. 따라서 $A \cdot B$는 결과를 바꾸지 못한다.

:::warn 흔한 실수: 양변에서 같은 항을 뺀다
보통의 수에서는 $x + a = y + a$이면 $x = y$다. 논리식에서는 그렇지 않다. $1 + 0 = 1 + 1$은 맞는 식이지만 0과 1은 같지 않다. 불 대수에는 뺄셈과 나눗셈이 없으므로 양변에서 같은 항을 지우지 않는다. 한 식을 법칙에 따라 차례로 바꾸는 방법만 사용한다.
:::

### 부정의 범위를 나누는 드모르간 법칙

식 전체에 그은 줄을 변수마다 나누려면 **드모르간 법칙(De Morgan's laws)**을 사용한다.

\`\`\`math
\overline{A \cdot B} = \overline{A} + \overline{B}, \qquad \overline{A + B} = \overline{A} \cdot \overline{B}
\`\`\`

첫째 식의 왼쪽은 "둘 다 1인 것은 아니다"이고 오른쪽은 "적어도 하나는 0이다"이므로 뜻이 같다. 진리표로도 확인할 수 있다.

| $A$ | $B$ | $A \cdot B$ | $\overline{A \cdot B}$ | $\overline{A}$ | $\overline{B}$ | $\overline{A} + \overline{B}$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 0 | 0 | 0 | 1 | 1 | 1 | 1 |
| 0 | 1 | 0 | 1 | 1 | 0 | 1 |
| 1 | 0 | 0 | 1 | 0 | 1 | 1 |
| 1 | 1 | 1 | 0 | 0 | 0 | 0 |

넷째 열과 마지막 열이 모든 행에서 같다. 적용할 때는 다음 두 가지를 함께 바꾼다.

1. 줄을 연산 기호가 있는 곳에서 나누어 각 부분에 긋는다.
2. AND는 OR로, OR는 AND로 바꾼다.

줄만 나누고 연산을 그대로 두면 다른 식이 된다. 변수가 셋 이상이거나 식이 길어도 바깥쪽 줄부터 같은 방법을 반복한다.

\`\`\`math
\overline{A \cdot B + C} = \overline{A \cdot B} \cdot \overline{C} = (\overline{A} + \overline{B}) \cdot \overline{C}
\`\`\`

마지막 단계에서 괄호가 필요하다. $\overline{A \cdot B}$는 한 묶음이었으므로 연산이 OR로 바뀐 뒤에도 $\overline{C}$보다 먼저 계산해야 한다.

### 논리식을 간단하게 만드는 과정

세 변수의 식 $Y = A \cdot B \cdot \overline{C} + A \cdot B \cdot C + \overline{A} \cdot B \cdot C$를 줄인다.

| 단계 | 식 | 사용한 법칙 |
| :---: | --- | --- |
| 1 | $A \cdot B \cdot \overline{C} + A \cdot B \cdot C + \overline{A} \cdot B \cdot C$ | 처음 식 |
| 2 | $A \cdot B \cdot (\overline{C} + C) + \overline{A} \cdot B \cdot C$ | 분배 법칙 |
| 3 | $A \cdot B + \overline{A} \cdot B \cdot C$ | 보수 법칙, 항등 법칙 |
| 4 | $B \cdot (A + \overline{A} \cdot C)$ | 분배 법칙 |
| 5 | $B \cdot (A + C)$ | 부정이 있는 흡수 법칙 |

2단계와 3단계에서는 변수 하나만 다른 두 항을 합쳐 그 변수를 없앴다. $A \cdot B \cdot \overline{C}$와 $A \cdot B \cdot C$는 $C$가 무엇이든 $A \cdot B$일 때 1이 되므로 $C$가 필요 없다. 이 방법은 다음 모듈의 카르노 맵에서 그림으로 다시 사용한다.

처음 식은 입력이 세 개인 AND 세 개, 입력이 세 개인 OR 하나, NOT 두 개로 게이트 여섯 개가 필요하다. 마지막 식은 OR 하나와 AND 하나로 두 개만 필요하다.

### 모든 입력을 비교하는 코드

손으로 바꾼 식이 맞는지는 진리표로 확인한다. 입력이 세 개이면 여덟 가지만 비교하면 된다.

\`\`\`python
def before(a, b, c):
    return (a & b & (1 - c)) | (a & b & c) | ((1 - a) & b & c)

def after(a, b, c):
    return b & (a | c)

different = 0
for row in range(8):
    a, b, c = row >> 2 & 1, row >> 1 & 1, row & 1
    if before(a, b, c) != after(a, b, c):
        different = different + 1
print("출력이 다른 입력:", different, "가지")
\`\`\`

\`\`\`output
출력이 다른 입력: 0 가지
\`\`\`

모든 입력에서 같으므로 두 식은 동치다. 입력 몇 가지만 확인하고 같다고 결론을 내리면 안 된다. 확인하지 않은 조합 하나에서 출력이 다를 수 있기 때문이다.

:::info 쌍대 관계
법칙의 표에서 AND를 OR로, 0을 1로 서로 바꾸면 다른 쪽 열의 식이 된다. $A \cdot 0 = 0$을 바꾸면 $A + 1 = 1$이다. 이 관계를 **쌍대성(duality)**이라 한다. 한쪽 식을 알면 다른 쪽 식을 외우지 않고 구할 수 있다.
:::
`,
  experiment: {
    title: "두 논리식의 출력 비교하기",
    diagram: "logic-equivalence",
    instructions: md`
1. "드모르간 ①"을 고르고 입력을 네 가지로 바꾸십시오. NOT 게이트의 위치가 다른 두 회로의 출력이 모든 입력에서 같은지 확인하십시오.
2. "틀린 변환"을 고르십시오. 줄은 나누었지만 AND를 OR로 바꾸지 않은 식입니다. 출력이 다른 입력을 기록하십시오.
3. "흡수 법칙"을 고르고 $A = 0$으로 고정한 뒤 $B$를 바꾸십시오. 출력이 $B$의 영향을 받는지 확인하십시오.
4. "분배 법칙"에서 두 회로의 게이트 수를 비교하십시오.
`,
    expected: md`
- 드모르간 법칙의 두 식은 네 가지 입력에서 모두 같다. NAND 하나의 기능을 NOT 두 개와 OR 하나로도 만들 수 있다.
- 틀린 변환은 $A = 0, B = 1$과 $A = 1, B = 0$에서 출력이 다르다. 줄을 나눌 때 연산도 바꾸어야 한다.
- 흡수 법칙의 두 회로는 $A$가 0이면 $B$와 관계없이 출력이 0이다. $A \cdot B$를 계산하는 게이트가 필요 없다.
- $A \cdot (B + C)$는 게이트 두 개, $A \cdot B + A \cdot C$는 게이트 세 개다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      question: "두 식의 출력을 네 가지 입력에서 비교하는 코드입니다. 두 식이 같으면 `=`, 다르면 `X`를 이어 붙입니다. 출력되는 한 줄을 입력하십시오.",
      code: py`
marks = ""
for a, b in [(0, 0), (0, 1), (1, 0), (1, 1)]:
    left = 1 - (a | b)
    right = (1 - a) | (1 - b)
    marks += "=" if left == right else "X"
print(marks)
`,
      expected: "=XX=",
      explanation: "왼쪽은 $\\overline{A + B}$이고 오른쪽은 $\\overline{A} + \\overline{B}$다. 부정을 나누면서 OR를 AND로 바꾸지 않았으므로 동치가 아니다. 입력이 00이면 둘 다 1, 11이면 둘 다 0으로 같지만, 두 입력이 다르면 왼쪽은 0이고 오른쪽은 1이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "$Y = \\overline{\\overline{A} \\cdot B} \\cdot A$를 불 대수의 법칙으로 간단히 하라. 단계마다 사용한 법칙을 쓰고, 결과가 맞는지 진리표로 확인하라.",
      answer: md`
| 단계 | 식 | 사용한 법칙 |
| :---: | --- | --- |
| 1 | $\overline{\overline{A} \cdot B} \cdot A$ | 처음 식 |
| 2 | $(\overline{\overline{A}} + \overline{B}) \cdot A$ | 드모르간 법칙 |
| 3 | $(A + \overline{B}) \cdot A$ | 이중 부정 법칙 |
| 4 | $A$ | 흡수 법칙 |

진리표로 확인한다. $\overline{A} \cdot B$는 $A = 0, B = 1$일 때만 1이므로 부정하면 그 행에서만 0이다. 여기에 $A$를 곱하면 00, 01, 10, 11의 순서로 0, 0, 1, 1이 되고 $A$의 값과 같다.
`,
      keyPoints: [
        "드모르간 법칙으로 부정을 나누면서 AND를 OR로 바꾸었다.",
        "흡수 법칙을 적용해 $A$를 얻었다.",
        "네 가지 입력에서 처음 식과 결과가 같다는 것을 진리표로 확인했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "$\\overline{A + \\overline{B}}$를 드모르간 법칙으로 바꾼 식은?",
      choices: ["$\\overline{A} + B$", "$A \\cdot \\overline{B}$", "$\\overline{A} \\cdot B$", "$\\overline{A} \\cdot \\overline{B}$"],
      answer: 2,
      explanation: "줄을 나누고 OR를 AND로 바꾸면 $\\overline{A} \\cdot \\overline{\\overline{B}}$이고, 이중 부정을 없애면 $\\overline{A} \\cdot B$다. $\\overline{A} + B$는 연산을 바꾸지 않은 결과다. $\\overline{A} \\cdot \\overline{B}$는 $\\overline{B}$의 부정이 $B$라는 것을 적용하지 않은 식이다.",
    },
    {
      key: "c2",
      question: "$A \\cdot B + A \\cdot \\overline{B}$를 간단히 한 결과는?",
      choices: ["$A$", "$B$", "$1$", "$A \\cdot B$"],
      answer: 0,
      explanation: "분배 법칙으로 $A \\cdot (B + \\overline{B})$이고 보수 법칙으로 괄호 안이 1이므로 $A \\cdot 1 = A$다. $B$가 무엇이든 $A$가 1이면 두 항 가운데 하나가 1이 된다. 1이 되려면 $A$가 0일 때도 출력이 1이어야 하는데, $A = 0$이면 두 항이 모두 0이다.",
    },
    {
      key: "c3",
      question: "다음 가운데 항상 성립하는 식은?",
      choices: ["$A + A \\cdot B = B$", "$A + \\overline{A} \\cdot B = A + B$", "$A + A = 0$", "$\\overline{A} \\cdot \\overline{B} = \\overline{A \\cdot B}$"],
      answer: 1,
      explanation: "$A = 1$이면 양변이 모두 1이고, $A = 0$이면 양변이 모두 $B$이므로 항상 같다. $A + A \\cdot B$는 $B$가 아니라 $A$다. $A + A$는 $A$이며, 0이 되는 것은 $A \\cdot \\overline{A}$다. $\\overline{A} \\cdot \\overline{B}$는 $\\overline{A + B}$와 같고 $\\overline{A \\cdot B}$와는 다르다.",
    },
    {
      key: "c4",
      question: "변수가 네 개인 두 논리식이 동치라는 것을 확인하는 방법으로 옳은 것은?",
      choices: [
        "입력을 임의로 여덟 가지 골라 출력이 모두 같은지 비교한다.",
        "두 식에 사용한 게이트의 수가 같은지 비교한다.",
        "두 식의 모든 변수가 0일 때와 모두 1일 때의 출력을 비교한다.",
        "열여섯 가지 입력 전부에서 출력이 같은지 비교한다.",
      ],
      answer: 3,
      explanation: "동치는 모든 입력에서 출력이 같다는 뜻이므로 $2^4 = 16$가지를 모두 비교해야 한다. 일부만 비교하면 확인하지 않은 입력에서 다를 수 있다. 게이트의 수가 달라도 동치일 수 있고, 수가 같아도 기능이 다를 수 있다.",
    },
    {
      key: "c5",
      question: "$Y = A \\cdot \\overline{B} \\cdot C + A \\cdot B \\cdot C + A \\cdot \\overline{C}$를 간단히 한 결과는?",
      choices: ["$A \\cdot C$", "$A + C$", "$A$", "$A \\cdot B$"],
      answer: 2,
      explanation: "앞의 두 항은 $B$만 다르므로 $A \\cdot C$로 합쳐진다. $A \\cdot C + A \\cdot \\overline{C}$에서 다시 $C$만 다르므로 $A$가 된다. $A \\cdot C$는 첫 단계에서 멈춘 식이며 $C = 0$일 때 출력이 달라진다. $A + C$는 $A = 0, C = 1$일 때 1이 되어 처음 식과 다르다.",
    },
  ],
  references: [
    {
      title: "Wikipedia · Boolean algebra",
      url: "https://en.wikipedia.org/wiki/Boolean_algebra",
      note: "불 대수의 법칙과 증명, 쌍대성의 설명 (영문)",
    },
  ],
});
