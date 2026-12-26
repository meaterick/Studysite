import { defineAssignment, md, py } from "../../kit";

export default defineAssignment({
  key: "gate-level-multiplier",
  kind: "module",
  title: "논리 게이트로 만드는 8비트 곱셈 장치",
  summary: md`
논리회로 분야에서 배운 가산기, 멀티플렉서, 레지스터, 상태 기계를 연결해 8비트 수 두 개를 곱하는 회로를 Python으로 만듭니다. 계산은 AND, OR, XOR, NOT 게이트 함수로만 하고, 값은 클록의 상승 에지에서만 바뀝니다. 완성한 회로는 0부터 255까지의 모든 수를 정확히 곱합니다.

**핵심** 단계 세 개에서 덧셈 회로와 선택 회로, 값을 저장하고 계산하는 데이터패스, 순서를 정하는 제어 장치를 차례로 완성합니다. **보충** 단계에서는 클록 수를 절반 가까이 줄인 제어 장치를 만들고, 두 회로의 실행 시간을 비교하는 글을 작성합니다.

각 단계의 설명에는 함수가 전달받는 값, 반환하는 값, 규칙, 예가 있습니다. 설명을 읽고 시작 코드에서 \`TODO\` 주석이 있는 부분을 작성합니다. 앞 단계에서 만든 함수는 다음 단계에서 그대로 사용합니다.
`,
  requirements: [
    "`full_adder`, `ripple_add`, `mux2_word`가 게이트 함수만 사용해 모든 입력에서 올바른 값을 계산한다.",
    "`Datapath`가 제어 신호에 따라 피승수, 곱, 횟수를 저장하는 레지스터의 다음 값을 구하고, 상승 에지에서 함께 바꾼다.",
    "`control`이 상태표대로 다음 상태와 제어 신호를 정하고, `multiply`가 17클록 만에 16비트 곱을 반환한다.",
    "실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "gates",
      title: "게이트로 만든 가산기와 선택 회로",
      tier: "core",
      instructions: md`
곱셈 장치에 사용할 덧셈 회로와 선택 회로를 만듭니다. 필요한 내용은 [[lesson:half-full-adders]], [[lesson:adder-subtractor-comparator]], [[lesson:multiplexers-demultiplexers]]에서 배웠습니다.

이 단계의 세 함수는 시작 코드의 \`AND\`, \`OR\`, \`XOR\`, \`NOT\` 함수만 사용해 값을 계산합니다. \`+\`나 \`if\`로 결과를 구하지 않습니다. 게이트 함수는 호출할 때마다 게이트의 종류를 리스트 \`used\`에 추가하므로, 회로에 들어가는 게이트의 수를 셀 수 있습니다.

비트 리스트는 모두 **낮은 자리가 앞에** 옵니다. 시작 코드의 \`bits(13, 8)\`은 13을 8비트 리스트 \`[1, 0, 1, 1, 0, 0, 0, 0]\`으로 바꾸고, \`number\`는 비트 리스트를 다시 정수로 바꿉니다.

\`full_adder(a, b, c)\`는 전가산기입니다.

- **전달받는 값**: 더할 두 비트 \`a\`, \`b\`와 아래 자리의 자리올림 \`c\`
- **반환하는 값**: \`(합, 자리올림)\`
- XOR 두 개, AND 두 개, OR 한 개를 사용합니다. $a \oplus b$를 변수에 저장하면 두 출력에서 함께 사용할 수 있습니다.

\`ripple_add(a, b)\`는 리플 캐리 가산기입니다.

- **전달받는 값**: 길이가 같은 비트 리스트 두 개
- **반환하는 값**: \`(합의 비트 리스트, 마지막 자리올림)\`. 합의 길이는 입력의 길이와 같습니다.
- 가장 낮은 자리의 자리올림 입력에는 0을 넣습니다.

\`mux2_word(d0, d1, s)\`는 비트마다 2:1 멀티플렉서를 놓은 회로입니다.

- **전달받는 값**: 길이가 같은 비트 리스트 \`d0\`, \`d1\`과 선택 신호 \`s\`
- **반환하는 값**: \`s\`가 0이면 \`d0\`과 같은 값, 1이면 \`d1\`과 같은 값의 비트 리스트
- 비트마다 $\overline{S} \cdot D_0 + S \cdot D_1$을 계산합니다. $\overline{S}$는 한 번만 구해 모든 비트에서 사용합니다.

| 호출 | 결과 |
| --- | --- |
| \`full_adder(1, 1, 0)\` | \`(0, 1)\` |
| \`ripple_add([1, 1, 0], [1, 0, 0])\` | \`([0, 0, 1], 0)\` |
| \`mux2_word([1, 1, 0], [0, 1, 1], 1)\` | \`[0, 1, 1]\` |

함수를 완성하고 실행하면 8비트 덧셈에 필요한 게이트의 수가 출력됩니다. 전가산기마다 5개이므로 40개가 되어야 합니다.
`,
      cells: [
        {
          kind: "code",
          id: "gates-code",
          label: "가산기와 멀티플렉서",
          starter: py`
used = []  # 사용한 게이트의 종류

def AND(a, b):
    used.append("AND")
    return a & b

def OR(a, b):
    used.append("OR")
    return a | b

def XOR(a, b):
    used.append("XOR")
    return a ^ b

def NOT(a):
    used.append("NOT")
    return 1 - a

def bits(n, width):
    """정수를 낮은 자리가 앞에 오는 비트 리스트로 바꾼다."""
    return [n >> i & 1 for i in range(width)]

def number(b):
    """비트 리스트를 정수로 바꾼다."""
    return sum(v << i for i, v in enumerate(b))

def full_adder(a, b, c):
    # TODO: 게이트 다섯 개로 합과 자리올림을 구합니다.
    return 0, 0

def ripple_add(a, b):
    total, carry = [], 0
    # TODO: 낮은 자리부터 전가산기를 차례로 연결합니다.
    return total, carry

def mux2_word(d0, d1, s):
    # TODO: 비트마다 d0과 d1 가운데 하나를 고릅니다.
    return list(d0)

used.clear()
total, carry = ripple_add(bits(200, 8), bits(100, 8))
print(number(total), carry, "게이트", len(used), "개")
`,
        },
      ],
    },
    {
      id: "datapath",
      title: "값을 저장하고 계산하는 데이터패스",
      tier: "core",
      instructions: md`
곱셈에 필요한 레지스터와 계산 회로를 연결합니다. 회로에서 값을 저장하고 계산하는 부분을 **데이터패스(datapath)**라 합니다. 필요한 내용은 [[lesson:registers-shift-registers]]와 [[lesson:synchronous-counters]]에서 배웠습니다.

곱해지는 수를 피승수, 곱하는 수를 승수라 합니다. 이진수의 곱셈은 승수의 비트를 낮은 자리부터 확인해, 비트가 1이면 피승수를 자리에 맞추어 더하는 과정입니다. 피승수 1101(13)과 승수 1011(11)을 곱하면 다음과 같습니다.

\`\`\`text
            1 1 0 1   (13)
          x 1 0 1 1   (11)
          ---------
            1 1 0 1   승수의 0번 비트가 1
          1 1 0 1     승수의 1번 비트가 1
        0 0 0 0       승수의 2번 비트가 0
      1 1 0 1         승수의 3번 비트가 1
      -------------
      1 0 0 0 1 1 1 1  (143)
\`\`\`

회로에서는 피승수를 왼쪽으로 옮기는 대신, 지금까지 더한 값을 오른쪽으로 한 칸씩 옮깁니다. 그러면 언제나 같은 위치에 피승수를 더할 수 있어 8비트 가산기 하나로 충분합니다.

\`Datapath\`는 다음 레지스터 세 개를 저장합니다. 모두 \`__init__\`에서 0으로 만들어 두었습니다.

| 이름 | 비트 | 저장하는 값 |
| --- | ---: | --- |
| \`self.m\` | 8 | 피승수 |
| \`self.p\` | 17 | 0~7번은 승수, 8~15번은 지금까지 더한 값, 16번은 덧셈의 자리올림 |
| \`self.count\` | 4 | 이동한 횟수 |

이동할 때마다 이미 사용한 승수의 비트가 0번에서 나가고, 곱의 낮은 자리가 그 자리를 채웁니다. 여덟 번 이동하면 \`self.p\`의 0~15번이 16비트 곱이 됩니다.

제어 장치에 알려 줄 신호 두 개를 먼저 완성합니다. 두 함수 모두 0 또는 1을 반환합니다.

- \`q0()\`: \`self.p\`의 0번 비트입니다. 지금 확인할 승수의 비트입니다.
- \`last()\`: \`self.count\`가 7이면 1입니다. 낮은 세 비트가 모두 1인지 \`AND\`로 확인합니다.

다음으로 \`tick(load, add, shift, a, b)\`를 완성합니다. 상승 에지 한 번을 처리하며 반환하는 값은 없습니다. \`load\`, \`add\`, \`shift\`는 제어 신호이고, \`a\`와 \`b\`는 피승수와 승수로 사용할 정수입니다. 모든 선택은 \`mux2_word\`로 합니다.

1. \`ripple_add\`로 \`self.p\`의 8~15번과 \`self.m\`을 더합니다.
2. \`add\`가 1이면 8~15번을 합으로, 16번을 자리올림으로 바꾼 값을 고릅니다. 0이면 현재 \`self.p\`를 고릅니다.
3. \`shift\`가 1이면 **2번에서 고른 값**을 오른쪽으로 한 칸 옮긴 값을 고릅니다. 16번 비트에는 0이 들어옵니다.
4. \`load\`가 1이면 0~7번에 \`b\`를 넣고 나머지를 0으로 채운 값을 고릅니다. 이 결과가 \`self.p\`의 다음 값입니다.
5. \`self.count\`의 다음 값은 \`shift\`가 1이면 1을 더한 값이고, \`load\`가 1이면 0입니다.
6. \`self.m\`의 다음 값은 \`load\`가 1이면 \`a\`이고, 아니면 현재 값입니다.
7. 다음 값을 모두 구한 뒤 레지스터 세 개를 함께 바꿉니다.

13과 11을 곱할 때의 처음 다섯 클록은 다음과 같습니다. 비트는 읽기 쉽도록 높은 자리부터 적었습니다.

| 클록 | 1인 신호 | \`self.p\`의 16~8번 | \`self.p\`의 7~0번 | \`self.count\` |
| ---: | --- | --- | --- | ---: |
| 1 | \`load\` | 0 0000 0000 | 0000 1011 | 0 |
| 2 | \`add\` | 0 0000 1101 | 0000 1011 | 0 |
| 3 | \`shift\` | 0 0000 0110 | 1000 0101 | 1 |
| 4 | \`add\` | 0 0001 0011 | 1000 0101 | 1 |
| 5 | \`shift\` | 0 0000 1001 | 1100 0010 | 2 |
`,
      cells: [
        {
          kind: "code",
          id: "datapath-code",
          label: "데이터패스",
          starter: py`
class Datapath:
    def __init__(self):
        self.m = [0] * 8  # 피승수
        # 0~7번: 승수, 8~15번: 더한 값, 16번: 자리올림
        self.p = [0] * 17
        self.count = [0] * 4  # 이동한 횟수

    def q0(self):
        # TODO: 지금 확인할 승수의 비트를 반환합니다.
        return 0

    def last(self):
        # TODO: count가 7이면 1을 반환합니다.
        return 0

    def tick(self, load, add, shift, a, b):
        # TODO: 레지스터 세 개의 다음 값을 구한 뒤 함께 저장합니다.
        pass

def show(data):
    p = "".join(str(v) for v in reversed(data.p))
    print(p[:9], p[9:], "횟수", number(data.count))

data = Datapath()
data.tick(1, 0, 0, 13, 11)
show(data)
for add, shift in [(1, 0), (0, 1), (1, 0), (0, 1)]:
    data.tick(0, add, shift, 0, 0)
    show(data)
`,
        },
      ],
    },
    {
      id: "control",
      title: "순서를 정하는 제어 장치",
      tier: "core",
      instructions: md`
데이터패스에 보낼 제어 신호를 클록마다 정하는 상태 기계를 만들고, 두 부분을 연결해 곱셈 장치를 완성합니다. 필요한 내용은 [[lesson:finite-state-machines]]와 [[lesson:fsm-circuit-design]]에서 배웠습니다.

먼저 \`control(state, start, q0, last)\`를 완성합니다. 이 함수는 상태 기계의 조합 논리회로입니다.

- **전달받는 값**: \`state\`는 현재 상태의 이름입니다. \`start\`는 곱셈을 시작하라는 신호이고, \`q0\`과 \`last\`는 데이터패스의 신호입니다.
- **반환하는 값**: \`(다음 상태, load, add, shift)\`

상태표는 다음과 같습니다. \`"덧셈"\` 상태의 \`add\`는 \`q0\`과 같습니다. 승수의 비트가 0이면 더하지 않고 지나갑니다.

| 현재 상태 | 조건 | 다음 상태 | \`load\` | \`add\` | \`shift\` |
| --- | --- | --- | :---: | :---: | :---: |
| \`"대기"\` | \`start\`가 0 | \`"대기"\` | 0 | 0 | 0 |
| \`"대기"\` | \`start\`가 1 | \`"덧셈"\` | 1 | 0 | 0 |
| \`"덧셈"\` | 항상 | \`"이동"\` | 0 | \`q0\` | 0 |
| \`"이동"\` | \`last\`가 0 | \`"덧셈"\` | 0 | 0 | 1 |
| \`"이동"\` | \`last\`가 1 | \`"완료"\` | 0 | 0 | 1 |
| \`"완료"\` | 항상 | \`"대기"\` | 0 | 0 | 0 |

다음으로 \`Multiplier\` 클래스의 \`tick(start, a, b)\`를 완성합니다. 상승 에지 한 번을 처리하며 반환하는 값은 없습니다. \`self.controller\`에는 \`control\`과 같은 형식의 함수가 저장되어 있습니다.

1. 현재 상태, \`start\`, 데이터패스의 \`q0()\`과 \`last()\`를 \`self.controller\`에 전달해 다음 상태와 제어 신호를 구합니다.
2. 제어 신호와 \`a\`, \`b\`를 데이터패스의 \`tick\`에 전달합니다.
3. \`self.state\`를 다음 상태로 바꿉니다.

마지막으로 \`multiply(a, b, controller=control)\`을 완성합니다.

- **반환하는 값**: \`(곱, 클록 수)\`
- 새 \`Multiplier\`를 만들고 \`start\`를 1로 하여 상승 에지를 한 번 처리합니다. 그다음 \`start\`를 0으로 하여 상태가 \`"완료"\`가 될 때까지 반복합니다.
- 클록 수는 \`tick\`을 호출한 횟수입니다. 곱은 \`self.p\`의 0~15번 비트입니다.

\`multiply(13, 11)\`은 \`(143, 17)\`을 반환합니다. 값을 저장하는 데 1클록, 덧셈과 이동을 여덟 번씩 하는 데 16클록이 걸립니다. 승수의 비트가 0이어도 \`"덧셈"\` 상태를 지나므로 클록 수는 항상 같습니다.
`,
      cells: [
        {
          kind: "code",
          id: "control-code",
          label: "제어 장치와 곱셈 장치",
          starter: py`
def control(state, start, q0, last):
    # TODO: 상태표에 따라 (다음 상태, load, add, shift)를
    # 반환합니다.
    return state, 0, 0, 0

class Multiplier:
    def __init__(self, controller):
        self.controller = controller
        self.data = Datapath()
        self.state = "대기"

    def tick(self, start, a, b):
        # TODO: 제어 신호를 구해 데이터패스에 전달하고 상태를 바꿉니다.
        pass

def multiply(a, b, controller=control):
    unit = Multiplier(controller)
    # TODO: start를 1로 하여 시작하고, 완료될 때까지 반복합니다.
    return 0, 0

for a, b in [(13, 11), (255, 255), (7, 0)]:
    print(a, "x", b, "=", *multiply(a, b), "클록")
`,
        },
      ],
    },
    {
      id: "speed",
      title: "클록 수 줄이기와 실행 시간 분석",
      tier: "supplement",
      instructions: md`
데이터패스의 \`tick\`은 덧셈의 결과를 바로 이동할 수 있습니다. \`add\`와 \`shift\`를 함께 1로 만들면 한 클록에 덧셈과 이동을 모두 처리합니다. 이 점을 이용해 더 빠른 제어 장치를 만들고 실행 시간을 비교합니다.

\`fast_control(state, start, q0, last)\`는 \`control\`과 같은 값을 전달받고 같은 형식의 값을 반환합니다. 상태는 세 개입니다.

| 현재 상태 | 조건 | 다음 상태 | \`load\` | \`add\` | \`shift\` |
| --- | --- | --- | :---: | :---: | :---: |
| \`"대기"\` | \`start\`가 0 | \`"대기"\` | 0 | 0 | 0 |
| \`"대기"\` | \`start\`가 1 | \`"계산"\` | 1 | 0 | 0 |
| \`"계산"\` | \`last\`가 0 | \`"계산"\` | 0 | \`q0\` | 1 |
| \`"계산"\` | \`last\`가 1 | \`"완료"\` | 0 | \`q0\` | 1 |
| \`"완료"\` | 항상 | \`"대기"\` | 0 | 0 | 0 |

\`clock_period(width)\`는 \`width\`비트 데이터패스에 필요한 가장 짧은 클록 주기를 ns 단위로 계산합니다. 필요한 내용은 [[lesson:propagation-delay-hazards]]와 [[lesson:setup-hold-clock-frequency]]에서 배웠습니다. 최장 경로는 레지스터에서 나온 값이 가산기를 지나고, 멀티플렉서 세 개를 차례로 지나 다시 레지스터에 도착하는 경로입니다. 다음 값을 모두 더해 소수점 아래 첫째 자리까지 반올림합니다.

- 플립플롭의 클록-출력 지연 0.5 ns와 설정 시간 0.6 ns
- 리플 캐리 가산기의 지연 $7 + 4(n - 1)$ ns. $n$은 비트 수입니다.
- 멀티플렉서 하나마다 AND와 OR의 지연 4 ns

예를 들어 \`clock_period(8)\`은 $0.5 + 35 + 12 + 0.6$으로 48.1입니다. 함수를 완성하고 실행하면 두 제어 장치의 클록 수와 실행 시간이 표로 출력됩니다. 이 표를 근거로 아래의 분석을 작성합니다.
`,
      cells: [
        {
          kind: "code",
          id: "speed-code",
          label: "빠른 제어 장치와 실행 시간",
          starter: py`
def fast_control(state, start, q0, last):
    # TODO: 덧셈과 이동을 한 클록에 처리하는 상태표를 작성합니다.
    return state, 0, 0, 0

def clock_period(width):
    # TODO: 최장 경로의 지연을 모두 더합니다.
    return 0.0

if fast_control("대기", 1, 0, 0)[0] == "계산":
    print("제어 장치  클록  시간(ns)")
    for name, controller in [("기본", control), ("개선", fast_control)]:
        product, clocks = multiply(200, 123, controller)
        print(f"{name:7} {clocks:>5} {clocks * clock_period(8):>8.1f}")
`,
        },
        {
          kind: "text",
          id: "speed-answer",
          prompt: "다음 세 가지를 설명해 주십시오. (1) `control`이 무어 기계와 밀리 기계 가운데 어느 쪽인지, 상태표의 어느 칸이 근거인지 설명합니다. (2) 두 제어 장치의 클록 수와 실행 시간을 표의 수치로 비교합니다. 클록 주기가 같은 이유도 설명하고, 200을 123번 더하는 방법(덧셈 한 번에 1클록)과도 비교합니다. (3) 8비트 수 두 개의 곱에 16비트가 필요한 이유와, `self.p`의 16번 비트에 자리올림을 저장하지 않으면 결과가 틀리는 곱셈의 예를 하나 들어 설명합니다.",
          minChars: 250,
          template: "1. 제어 장치의 종류와 근거:\n\n2. 클록 수와 실행 시간의 비교:\n\n3. 16비트가 필요한 이유와 자리올림의 예:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "가산기와 선택 회로", points: 20, guide: "전가산기, 리플 캐리 가산기, 멀티플렉서가 게이트 함수만 사용해 모든 입력에서 올바른 값을 계산하고, 필요한 게이트만 사용한다." },
    { id: "r2", label: "데이터패스", points: 25, guide: "덧셈, 이동, 저장을 정해진 순서로 선택하고, 레지스터 세 개의 다음 값을 모두 구한 뒤 함께 바꾼다." },
    { id: "r3", label: "제어 장치와 연결", points: 30, guide: "상태표의 여섯 가지 전이와 제어 신호가 모두 맞고, 곱셈 장치가 17클록 만에 정확한 16비트 곱을 구한다." },
    { id: "r4", label: "빠른 제어 장치와 클록 주기", points: 10, guide: "덧셈과 이동을 한 클록에 처리해 9클록 만에 같은 곱을 구하고, 최장 경로의 지연을 빠짐없이 더한다." },
    { id: "r5", label: "결과 분석", points: 15, guide: "출력이 입력에 따라 달라지는 칸을 들어 기계의 종류를 판단하고, 클록 수와 주기로 실행 시간을 계산해 비교하며, 자리올림이 필요한 예를 수로 보인다." },
  ],
  gradingNotes: md`
- 출력되어야 하는 값은 기본 17클록 817.7 ns, 개선 9클록 432.9 ns입니다.
- 분석 1번: \`control\`은 밀리 기계입니다. \`"대기"\` 상태의 \`load\`는 \`start\`에 따라, \`"덧셈"\` 상태의 \`add\`는 \`q0\`에 따라 달라집니다. 같은 상태에서 입력에 따라 출력이 달라지는 칸을 하나 이상 근거로 들어야 합니다.
- 분석 2번: 클록 수가 17에서 9로 줄어 시간이 약 47% 짧아집니다. 두 제어 장치는 같은 데이터패스를 사용하므로 최장 경로가 같고 클록 주기도 48.1 ns로 같습니다. 200을 123번 더하면 123클록, 5916.3 ns가 걸리며 개선한 장치의 약 13.7배입니다.
- 분석 3번: 8비트 수의 가장 큰 곱은 $255 \times 255 = 65025$이므로 8비트로 나타낼 수 없고 16비트로는 나타낼 수 있습니다. 자리올림을 저장하지 않으면 $255 \times 3$의 결과는 765가 아니라 253입니다. 더한 값이 255를 넘는 곱셈이면 다른 예도 인정합니다. $13 \times 11$은 더한 값이 255를 넘지 않으므로 예가 되지 않습니다.
`,
  autoTests: [
    {
      id: "t-adder",
      taskId: "gates",
      title: "전가산기와 리플 캐리 가산기",
      code: py`
for a in (0, 1):
    for b in (0, 1):
        for c in (0, 1):
            s, carry = full_adder(a, b, c)
            assert carry * 2 + s == a + b + c, f"full_adder({a}, {b}, {c})의 결과: {(s, carry)}"
for a, b in [(0, 0), (255, 1), (200, 100), (170, 85), (255, 255), (19, 73)]:
    total, carry = ripple_add(bits(a, 8), bits(b, 8))
    assert len(total) == 8 and number(total) + carry * 256 == a + b, f"{a} + {b}의 결과: {number(total)}, 자리올림 {carry}"
used.clear()
ripple_add(bits(5, 8), bits(9, 8))
assert sorted(used) == ["AND"] * 16 + ["OR"] * 8 + ["XOR"] * 16, f"사용한 게이트의 수: {len(used)}"
`,
      hint: "전가산기에서는 `h = XOR(a, b)`를 저장한 뒤 합은 `XOR(h, c)`, 자리올림은 `OR(AND(a, b), AND(h, c))`로 구합니다. `ripple_add`는 `for x, y in zip(a, b):` 안에서 `s, carry = full_adder(x, y, carry)`를 실행하고 `s`를 결과에 추가합니다. 게이트의 수가 다르면 같은 값을 두 번 계산하는 부분이 있는지 확인합니다.",
    },
    {
      id: "t-mux",
      taskId: "gates",
      title: "여러 비트의 멀티플렉서",
      code: py`
for s in (0, 1):
    got = mux2_word(bits(0b1010, 4), bits(0b0110, 4), s)
    assert got == bits([0b1010, 0b0110][s], 4), f"s={s}의 결과: {got}"
used.clear()
mux2_word([0] * 8, [1] * 8, 1)
assert sorted(used) == ["AND"] * 16 + ["NOT"] + ["OR"] * 8, f"사용한 게이트: {len(used)}개, NOT {used.count('NOT')}개"
`,
      hint: "`n = NOT(s)`를 반복 밖에서 한 번만 구합니다. 비트마다 `OR(AND(x, n), AND(y, s))`를 계산합니다. `x`는 `d0`의 비트이고 `y`는 `d1`의 비트입니다.",
    },
    {
      id: "t-datapath",
      taskId: "datapath",
      title: "제어 신호에 따른 레지스터의 변화",
      code: py`
data = Datapath()
data.tick(1, 0, 0, 13, 11)
assert number(data.m) == 13 and number(data.p) == 11 and number(data.count) == 0, "load: 피승수와 승수를 저장하고 나머지는 0입니다"
assert data.q0() == 1 and data.last() == 0
data.tick(0, 0, 0, 99, 99)
assert (number(data.m), number(data.p), number(data.count)) == (13, 11, 0), "신호가 모두 0이면 값을 유지합니다"
data.tick(0, 1, 0, 0, 0)
assert number(data.p[8:]) == 13 and number(data.p[:8]) == 11, f"add: 위쪽 9비트 {number(data.p[8:])}"
data.tick(0, 0, 1, 0, 0)
assert number(data.p) == (13 * 256 + 11) >> 1 and number(data.count) == 1, "shift: 17비트 전체를 한 칸 옮깁니다"
data.tick(0, 1, 1, 0, 0)
assert number(data.p) == ((13 * 256 + 11 >> 1) + 13 * 256) >> 1, "add와 shift가 함께 1이면 더한 값을 옮깁니다"
data = Datapath()
data.tick(1, 0, 0, 255, 0)
data.tick(0, 1, 0, 0, 0)
data.tick(0, 1, 0, 0, 0)
assert data.p[16] == 1 and number(data.p[8:]) == 510, "덧셈의 자리올림을 16번 비트에 저장합니다"
for _ in range(7):
    data.tick(0, 0, 1, 0, 0)
assert number(data.count) == 7 and data.last() == 1, f"일곱 번 이동한 뒤의 횟수: {number(data.count)}"
`,
      hint: "`total, carry = ripple_add(self.p[8:16], self.m)`을 구하고 `p = mux2_word(self.p, self.p[:8] + total + [carry], add)`로 덧셈의 결과를 고릅니다. 이동은 `p = mux2_word(p, p[1:] + [0], shift)`, 저장은 `p = mux2_word(p, bits(b, 8) + [0] * 9, load)`입니다. 횟수에 1을 더할 때는 `ripple_add(self.count, [1, 0, 0, 0])`을 사용합니다. `self.p`를 먼저 바꾸면 다른 레지스터가 바뀐 값을 사용할 수 있으므로 마지막에 함께 저장합니다.",
    },
    {
      id: "t-control",
      taskId: "control",
      title: "상태표의 다음 상태와 제어 신호",
      code: py`
want = {
    ("대기", 0, 0, 0): ("대기", 0, 0, 0), ("대기", 1, 1, 1): ("덧셈", 1, 0, 0),
    ("덧셈", 0, 0, 0): ("이동", 0, 0, 0), ("덧셈", 0, 1, 1): ("이동", 0, 1, 0),
    ("이동", 0, 1, 0): ("덧셈", 0, 0, 1), ("이동", 0, 0, 1): ("완료", 0, 0, 1),
    ("완료", 1, 1, 1): ("대기", 0, 0, 0),
}
for given, answer in want.items():
    got = control(*given)
    assert tuple(got) == answer, f"control{given}의 결과: {got}"
`,
      hint: "상태마다 `if state == \"대기\":`처럼 나누고 표의 줄을 그대로 반환합니다. `\"대기\"`는 `return (\"덧셈\" if start else \"대기\"), start, 0, 0`으로, `\"덧셈\"`은 `return \"이동\", 0, q0, 0`으로 작성할 수 있습니다.",
    },
    {
      id: "t-multiply",
      taskId: "control",
      title: "모든 자리의 곱셈과 클록 수",
      code: py`
for a, b in [(13, 11), (255, 255), (0, 200), (200, 0), (1, 255), (128, 128), (85, 170), (37, 219)]:
    got = multiply(a, b)
    assert tuple(got) == (a * b, 17), f"multiply({a}, {b})의 결과: {got}"
wrong = [(a, b) for a in range(3, 256, 28) for b in range(5, 256, 25) if multiply(a, b)[0] != a * b]
assert wrong == [], f"곱이 틀린 입력: {wrong[:5]}"
`,
      hint: "`Multiplier.tick`에서는 `following, load, add, shift = self.controller(self.state, start, self.data.q0(), self.data.last())`를 먼저 계산합니다. `multiply`는 `unit.tick(1, a, b)` 뒤에 `while unit.state != \"완료\":`를 반복합니다. 반복이 끝나지 않으면 `last()`와 `\"이동\"` 상태의 다음 상태를 확인합니다. 큰 수에서만 틀리면 16번 비트의 자리올림을 확인합니다.",
    },
    {
      id: "t-fast",
      taskId: "speed",
      title: "9클록 곱셈과 클록 주기",
      code: py`
assert [tuple(fast_control(*v)) for v in [("대기", 0, 1, 1), ("대기", 1, 0, 0), ("계산", 0, 1, 0), ("계산", 0, 0, 1), ("완료", 0, 0, 0)]] == [
    ("대기", 0, 0, 0), ("계산", 1, 0, 0), ("계산", 0, 1, 1), ("완료", 0, 0, 1), ("대기", 0, 0, 0)], "상태표와 다른 줄이 있습니다"
for a, b in [(13, 11), (255, 255), (0, 9), (200, 123)]:
    got = multiply(a, b, fast_control)
    assert tuple(got) == (a * b, 9), f"multiply({a}, {b}, fast_control)의 결과: {got}"
assert clock_period(8) == 48.1, f"8비트의 클록 주기: {clock_period(8)}"
assert clock_period(16) == 80.1, f"16비트의 클록 주기: {clock_period(16)}"
`,
      hint: "`\"계산\"` 상태에서는 `return (\"완료\" if last else \"계산\"), 0, q0, 1`을 반환합니다. 곱이 틀리면 데이터패스가 덧셈을 먼저 고르고 그 결과를 이동하는지 확인합니다. 클록 주기는 `round(0.5 + 7 + 4 * (width - 1) + 3 * 4 + 0.6, 1)`로 구합니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      title: "부호 있는 수의 곱셈으로 확장하기",
      prompt: md`
지금까지 만든 회로는 부호 없는 수만 곱합니다. 2의 보수로 표현한 부호 있는 수도 곱할 수 있게 확장합니다. 두 수의 크기를 곱한 뒤, 부호가 다르면 결과를 음수로 바꾸는 방법을 사용합니다.

이 문제에서는 비트 리스트 대신 정수를 사용합니다. 8비트 2의 보수 표현은 0부터 255까지의 정수로 나타냅니다. 예를 들어 $-3$은 253(1111 1101)입니다. 시작 코드의 \`multiply_unsigned\`는 덧셈과 이동으로 부호 없는 곱을 구합니다.

**1. \`negate_if(value, width, s)\`**: \`s\`가 1이면 \`value\`의 \`width\`비트 2의 보수를, 0이면 \`value\`를 그대로 반환합니다. 회로와 같은 방법으로 계산합니다. 모든 비트를 \`s\`와 XOR한 뒤 \`s\`를 더하고, \`width\`비트만 남깁니다.

**2. \`signed_multiply(a, b)\`**: 8비트 2의 보수 표현 두 개를 전달받아 16비트 2의 보수 표현의 곱을 반환합니다.

1. 두 수의 부호 비트(7번 비트)를 구합니다.
2. 음수이면 부호를 바꾸어 두 수의 크기를 구합니다.
3. 크기끼리 곱합니다.
4. 두 부호 비트가 다르면 16비트 결과의 부호를 바꿉니다.

| 두 수 | \`signed_multiply\`의 결과 | 16비트 부호 있는 수 |
| --- | ---: | ---: |
| $5 \times (-3)$ | 65521 | $-15$ |
| $(-3) \times (-3)$ | 9 | 9 |
| $(-128) \times (-128)$ | 16384 | 16384 |
`,
      starter: py`
def multiply_unsigned(a, b):
    """덧셈과 이동을 여덟 번 반복해 부호 없는 곱을 구한다."""
    p = b
    for _ in range(8):
        if p & 1:
            p += a << 8
        p >>= 1
    return p

def negate_if(value, width, s):
    mask = 2 ** width - 1  # width개의 비트가 모두 1인 수
    # TODO: s와 XOR한 뒤 s를 더하고 width비트만 남깁니다.
    return value

def signed_multiply(a, b):
    # TODO: 부호 비트와 크기를 구해 곱하고, 결과의 부호를 정합니다.
    return multiply_unsigned(a, b)

def to_signed(value, width):
    return value - 2 ** width if value >> (width - 1) else value

for x, y in [(5, -3), (-3, -3), (-128, -128)]:
    p = signed_multiply(x & 255, y & 255)
    print(x, "x", y, "=", p, to_signed(p, 16))
`,
      tests: py`
@test("negate_if: s가 1이면 2의 보수를 반환한다")
def _():
    assert negate_if(3, 8, 1) == 253, f"결과: {negate_if(3, 8, 1)}"
    assert negate_if(253, 8, 1) == 3 and negate_if(15, 16, 1) == 65521

@test("negate_if: s가 0이거나 값이 0이면 그대로다")
def _():
    assert negate_if(77, 8, 0) == 77
    assert negate_if(0, 8, 1) == 0, "0의 2의 보수는 0입니다"

@test("signed_multiply: 부호가 같은 경우와 다른 경우")
def _():
    assert signed_multiply(5, 253) == 65521, f"5와 -3의 결과: {signed_multiply(5, 253)}"
    assert signed_multiply(253, 253) == 9, f"-3과 -3의 결과: {signed_multiply(253, 253)}"
    assert signed_multiply(5, 3) == 15

@test("signed_multiply: 범위 전체에서 정확하다")
def _():
    for x in list(range(-128, 128, 9)) + [-128, -1, 0, 1, 127]:
        for y in list(range(-128, 128, 11)) + [-128, -1, 0, 1, 127]:
            got = signed_multiply(x & 255, y & 255)
            assert got == x * y & 0xFFFF, f"{x} x {y}의 결과: {got}"
`,
      hints: [
        "두 함수를 차례로 완성합니다. `signed_multiply`는 `negate_if`를 세 번 사용합니다. 두 입력의 크기를 구할 때 8비트로 두 번, 결과의 부호를 바꿀 때 16비트로 한 번 사용합니다.",
        "XOR에 사용할 값은 `s`가 1이면 모든 비트가 1인 수이고 0이면 0입니다. `mask * s`로 만들 수 있습니다. $-128$의 크기는 128이며 8비트 부호 없는 수로 나타낼 수 있으므로 따로 처리하지 않아도 됩니다.",
        "`return ((value ^ mask * s) + s) & mask`를 작성합니다. `signed_multiply`에서는 `sa, sb = a >> 7, b >> 7`을 구하고 `p = multiply_unsigned(negate_if(a, 8, sa), negate_if(b, 8, sb))`를 계산한 뒤 `return negate_if(p, 16, sa ^ sb)`를 작성합니다.",
      ],
      solution: py`
def multiply_unsigned(a, b):
    """덧셈과 이동을 여덟 번 반복해 부호 없는 곱을 구한다."""
    p = b
    for _ in range(8):
        if p & 1:
            p += a << 8
        p >>= 1
    return p

def negate_if(value, width, s):
    mask = 2 ** width - 1  # width개의 비트가 모두 1인 수
    return ((value ^ mask * s) + s) & mask

def signed_multiply(a, b):
    sa, sb = a >> 7, b >> 7
    p = multiply_unsigned(negate_if(a, 8, sa), negate_if(b, 8, sb))
    return negate_if(p, 16, sa ^ sb)

def to_signed(value, width):
    return value - 2 ** width if value >> (width - 1) else value

for x, y in [(5, -3), (-3, -3), (-128, -128)]:
    p = signed_multiply(x & 255, y & 255)
    print(x, "x", y, "=", p, to_signed(p, 16))
`,
    },
  ],
});
