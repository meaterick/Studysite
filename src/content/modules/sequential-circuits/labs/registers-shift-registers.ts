import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "저장 활성화 입력이 있는 레지스터",
    prompt: md`
여러 비트를 함께 저장하는 레지스터를 만듭니다. 플립플롭은 상승 에지마다 항상 값을 저장하므로, 저장 여부는 앞에 놓은 멀티플렉서로 정합니다.

**\`Register\` 클래스**

- \`__init__(self, width)\`: \`width\`비트를 저장하는 리스트 \`self.q\`를 만들고 모두 0으로 초기화합니다.
- \`tick(self, d, enable, reset=0)\`: 상승 에지 한 번을 처리하고 새 상태를 반환합니다.
  - \`d\`: 저장할 비트의 리스트. 길이는 \`width\`와 같습니다.
  - \`reset\`이 1이면 \`enable\`과 관계없이 모든 비트가 0이 됩니다.
  - \`enable\`이 1이면 \`d\`를, 0이면 현재 상태를 저장합니다.
  - 비트마다 시작 코드의 \`mux2\`를 사용합니다.

전달받은 리스트 \`d\`를 그대로 저장하면, 나중에 \`d\`를 바꾸었을 때 레지스터의 값도 바뀝니다. 새 리스트를 만들어 저장합니다.

| 상승 에지 | \`d\` | \`enable\` | 상태 |
| ---: | --- | :---: | --- |
| 1 | \`[1, 0, 1, 1]\` | 1 | \`[1, 0, 1, 1]\` |
| 2 | \`[0, 0, 0, 1]\` | 0 | \`[1, 0, 1, 1]\` |
| 3 | \`[0, 0, 0, 1]\` | 1 | \`[0, 0, 0, 1]\` |
`,
    starter: py`
calls = []

def mux2(d0, d1, s):
    calls.append(s)
    return d1 if s else d0

class Register:
    def __init__(self, width):
        self.q = [0] * width

    def tick(self, d, enable, reset=0):
        # TODO: 초기화, 유지, 저장을 구분해 새 상태를 만듭니다.
        self.q = d
        return self.q

r = Register(4)
print(r.tick([1, 0, 1, 1], 1))
print(r.tick([0, 0, 0, 1], 0))
print(r.tick([0, 0, 0, 1], 1))
`,
    tests: py`
@test("Register: 활성화 입력이 1일 때만 저장한다")
def _():
    r = Register(4)
    assert r.q == [0, 0, 0, 0]
    assert r.tick([1, 0, 1, 1], 1) == [1, 0, 1, 1]
    got = r.tick([0, 0, 0, 1], 0)
    assert got == [1, 0, 1, 1], f"enable이 0일 때의 상태: {got}"
    assert r.tick([0, 0, 0, 1], 1) == [0, 0, 0, 1]

@test("Register: 초기화가 저장보다 우선한다")
def _():
    r = Register(3)
    r.tick([1, 1, 1], 1)
    got = r.tick([1, 0, 1], 1, 1)
    assert got == [0, 0, 0], f"reset이 1일 때의 상태: {got}"

@test("Register: 전달받은 리스트를 바꾸어도 저장된 값은 그대로다")
def _():
    r = Register(2)
    d = [1, 1]
    r.tick(d, 1)
    d[0] = 0
    assert r.q == [1, 1], f"저장된 값: {r.q}"

@test("Register: 비트마다 멀티플렉서를 하나씩 사용한다")
def _():
    r = Register(8)
    calls.clear()
    r.tick([1] * 8, 1)
    assert calls == [1] * 8, f"mux2의 선택 입력: {calls}"
`,
    hints: [
      "저장할 값을 먼저 만들고 마지막에 `self.q`에 넣습니다. 초기화인지 확인한 뒤, 아니면 비트마다 멀티플렉서를 사용합니다.",
      "멀티플렉서의 0번 입력은 현재 상태, 1번 입력은 새 값입니다. 두 입력의 순서를 바꾸면 활성화 입력의 뜻이 반대가 됩니다. 리스트 컴프리헨션은 언제나 새 리스트를 만듭니다.",
      "`if reset: self.q = [0] * len(self.q)`과 `else: self.q = [mux2(q, new, enable) for q, new in zip(self.q, d)]`를 작성합니다.",
    ],
    solution: py`
calls = []

def mux2(d0, d1, s):
    calls.append(s)
    return d1 if s else d0

class Register:
    def __init__(self, width):
        self.q = [0] * width

    def tick(self, d, enable, reset=0):
        if reset:
            self.q = [0] * len(self.q)
        else:
            self.q = [mux2(q, new, enable) for q, new in zip(self.q, d)]
        return self.q

r = Register(4)
print(r.tick([1, 0, 1, 1], 1))
print(r.tick([0, 0, 0, 1], 0))
print(r.tick([0, 0, 0, 1], 1))
`,
  },
  {
    key: "ex2",
    title: "전선 하나로 8비트 보내기",
    prompt: md`
시프트 레지스터 두 개로 값을 직렬로 보내고 받습니다. 상태는 높은 자리가 앞에 오는 비트 리스트이며, 두 레지스터 모두 오른쪽으로 이동합니다.

**1. \`shift_right(bits, serial_in)\`**: 오른쪽으로 한 칸 옮깁니다. \`serial_in\`이 가장 왼쪽에 들어오고 가장 오른쪽 비트가 나갑니다. \`(새 상태, 나간 비트)\`를 반환합니다.

**2. \`transmit(bits)\`**: 보내는 쪽에 \`bits\`를 저장하고 길이만큼 이동하며, 나간 비트를 받는 쪽에 넣습니다.

- 반환하는 값: \`(전선에 나타난 비트의 리스트, 받는 쪽의 마지막 상태)\`
- 보내는 쪽의 빈 자리에는 0을 넣고, 받는 쪽은 모두 0에서 시작합니다.

| 호출 | 결과 |
| --- | --- |
| \`shift_right([1, 0, 1, 1], 0)\` | \`([0, 1, 0, 1], 1)\` |
| \`transmit([1, 1, 0, 1])\` | \`([1, 0, 1, 1], [1, 1, 0, 1])\` |

낮은 비트가 먼저 나가므로 전선의 비트는 원래 순서와 반대이지만, 받는 쪽의 마지막 상태는 원래 값과 같습니다.
`,
    starter: py`
def shift_right(bits, serial_in):
    # TODO: 새 상태와 나간 비트를 반환합니다.
    return bits, 0

def transmit(bits):
    sender = list(bits)
    receiver = [0] * len(bits)
    wire = []
    for _ in range(len(bits)):
        # TODO: 보내는 쪽에서 나간 비트를 전선에 기록하고
        # 받는 쪽에 넣습니다.
        wire.append(0)
    return wire, receiver

print(shift_right([1, 0, 1, 1], 0))
print(transmit([1, 1, 0, 1]))
`,
    tests: py`
@test("shift_right: 한 칸 옮긴 상태와 나간 비트")
def _():
    got = shift_right([1, 0, 1, 1], 0)
    assert got == ([0, 1, 0, 1], 1), f"결과: {got}"
    assert shift_right([0, 0, 0, 0], 1) == ([1, 0, 0, 0], 0)

@test("transmit: 전선에는 낮은 비트부터 나타난다")
def _():
    wire, received = transmit([1, 1, 0, 1])
    assert wire == [1, 0, 1, 1], f"전선의 비트: {wire}"
    assert received == [1, 1, 0, 1], f"받은 값: {received}"

@test("transmit: 모든 8비트 값이 그대로 전달된다")
def _():
    for n in range(256):
        bits = [n >> i & 1 for i in reversed(range(8))]
        wire, received = transmit(bits)
        assert received == bits, f"{bits}을 보낸 결과: {received}"
        assert wire == bits[::-1], f"{bits}을 보낼 때 전선의 비트: {wire}"

@test("transmit: 전달받은 리스트를 바꾸지 않는다")
def _():
    bits = [1, 0, 0, 1]
    transmit(bits)
    assert bits == [1, 0, 0, 1], f"원래 리스트: {bits}"
`,
    hints: [
      "`shift_right`를 완성하면 보내는 쪽과 받는 쪽에 같은 함수를 사용할 수 있습니다. 반복마다 두 레지스터가 한 번씩 이동합니다.",
      "새 상태는 들어온 비트를 맨 앞에 놓고, 마지막 비트를 제외한 나머지를 이은 리스트입니다. 받는 쪽에서 나간 비트는 사용하지 않습니다.",
      "`return [serial_in] + bits[:-1], bits[-1]`을 작성합니다. 반복 안에는 `sender, bit = shift_right(sender, 0)`, `wire.append(bit)`, `receiver, _ = shift_right(receiver, bit)`를 작성합니다.",
    ],
    solution: py`
def shift_right(bits, serial_in):
    return [serial_in] + bits[:-1], bits[-1]

def transmit(bits):
    sender = list(bits)
    receiver = [0] * len(bits)
    wire = []
    for _ in range(len(bits)):
        sender, bit = shift_right(sender, 0)
        wire.append(bit)
        receiver, _ = shift_right(receiver, bit)
    return wire, receiver

print(shift_right([1, 0, 1, 1], 0))
print(transmit([1, 1, 0, 1]))
`,
  },
]);
