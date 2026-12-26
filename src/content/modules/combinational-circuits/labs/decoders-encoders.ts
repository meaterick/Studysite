import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "작은 디코더로 3:8 디코더 만들기",
    prompt: md`
활성화 입력이 있는 2:4 디코더를 만들고, 두 개를 연결해 3:8 디코더를 구성합니다.

**1. \`decoder2(a1, a0, en)\`**

- 전달받는 값: 번호를 나타내는 두 비트와 활성화 입력. 모두 0 또는 1입니다.
- 반환하는 값: 출력 $Y_0$부터 $Y_3$까지를 담은 리스트. \`en\`이 0이면 모두 0입니다.
- \`&\`와 \`1 - x\`를 사용해 최소항을 계산합니다.

**2. \`decoder3(a2, a1, a0)\`**

- 반환하는 값: 출력 $Y_0$부터 $Y_7$까지를 담은 리스트
- \`decoder2\`를 두 번 호출하고 \`a2\`를 활성화 입력에 사용합니다. 리스트를 이을 때는 \`+\`를 사용합니다.

| 호출 | 결과 |
| --- | --- |
| \`decoder2(1, 0, 1)\` | \`[0, 0, 1, 0]\` |
| \`decoder2(1, 0, 0)\` | \`[0, 0, 0, 0]\` |
| \`decoder3(1, 0, 1)\` | \`[0, 0, 0, 0, 0, 1, 0, 0]\` |
`,
    starter: py`
calls = []

def decoder2(a1, a0, en):
    calls.append(en)
    n1, n0 = 1 - a1, 1 - a0
    # TODO: 최소항 네 개를 계산합니다. en이 0이면 모두 0입니다.
    return [n1 & n0, 0, 0, 0]

def decoder3(a2, a1, a0):
    # TODO: decoder2를 두 번 호출해 출력 여덟 개를 만듭니다.
    return decoder2(a1, a0, 1) + [0, 0, 0, 0]

print(decoder2(1, 0, 1))
print(decoder2(1, 0, 0))
print(decoder3(1, 0, 1))
`,
    tests: py`
@test("decoder2: 번호에 해당하는 출력만 1이다")
def _():
    for n in range(4):
        got = decoder2(n >> 1, n & 1, 1)
        assert got == [int(i == n) for i in range(4)], f"{n}번의 결과: {got}"

@test("decoder2: 활성화 입력이 0이면 모든 출력이 0이다")
def _():
    for n in range(4):
        got = decoder2(n >> 1, n & 1, 0)
        assert got == [0, 0, 0, 0], f"{n}번의 결과: {got}"

@test("decoder3: 여덟 출력 가운데 하나만 1이다")
def _():
    for n in range(8):
        got = decoder3(n >> 2, n >> 1 & 1, n & 1)
        assert got == [int(i == n) for i in range(8)], f"{n}번의 결과: {got}"

@test("decoder3: 두 디코더 가운데 하나만 활성화한다")
def _():
    calls.clear()
    decoder3(1, 1, 0)
    assert sorted(calls) == [0, 1], f"활성화 입력: {calls}"
`,
    hints: [
      "출력 하나는 입력 두 개의 조합 하나에서만 1입니다. 네 최소항을 적은 뒤 활성화 입력을 각각 AND로 연결합니다.",
      "`decoder3`의 앞쪽 네 출력은 `a2`가 0일 때, 뒤쪽 네 출력은 `a2`가 1일 때 동작합니다. 두 호출에 같은 활성화 입력을 전달하면 1인 출력이 두 개가 되거나 하나도 없습니다.",
      "`return [n1 & n0 & en, n1 & a0 & en, a1 & n0 & en, a1 & a0 & en]`과 `return decoder2(a1, a0, 1 - a2) + decoder2(a1, a0, a2)`를 작성합니다.",
    ],
    solution: py`
calls = []

def decoder2(a1, a0, en):
    calls.append(en)
    n1, n0 = 1 - a1, 1 - a0
    return [n1 & n0 & en, n1 & a0 & en, a1 & n0 & en, a1 & a0 & en]

def decoder3(a2, a1, a0):
    return decoder2(a1, a0, 1 - a2) + decoder2(a1, a0, a2)

print(decoder2(1, 0, 1))
print(decoder2(1, 0, 0))
print(decoder3(1, 0, 1))
`,
  },
  {
    key: "ex2",
    title: "먼저 처리할 요청 고르기",
    prompt: md`
여러 장치가 동시에 처리를 요청할 때 먼저 처리할 장치의 번호를 정하는 우선순위 인코더 \`priority(requests)\`를 만듭니다. 요청이 몇 개이든 사용할 수 있게 작성합니다.

- 전달받는 값: 요청 신호의 리스트 \`requests\`. 리스트의 위치가 장치의 번호이고, 1이면 요청이 있습니다. 길이는 2, 4, 8, 16 가운데 하나입니다.
- 반환하는 값: \`(번호 비트의 리스트, 유효 신호)\`
- **번호가 작은 장치를 먼저** 처리합니다. 본문의 예와 방향이 반대입니다.
- 번호는 이진수 비트의 리스트로 나타내며 높은 자리가 앞에 옵니다. 길이가 4이면 두 비트, 8이면 세 비트입니다.
- 요청이 하나도 없으면 번호의 비트는 모두 0, 유효 신호는 0입니다.

| 호출 | 결과 |
| --- | --- |
| \`priority([0, 1, 1, 0])\` | \`([0, 1], 1)\` |
| \`priority([0, 0, 0, 0])\` | \`([0, 0], 0)\` |
| \`priority([0, 0, 0, 0, 0, 1, 0, 1])\` | \`([1, 0, 1], 1)\` |

\`len(requests).bit_length() - 1\`은 번호에 필요한 비트 수입니다. 길이가 8이면 3입니다.
`,
    starter: py`
def priority(requests):
    width = len(requests).bit_length() - 1
    number, valid = 0, 0
    for i, request in enumerate(requests):
        # TODO: 처음 만난 요청의 번호만 기록합니다.
        if request:
            number, valid = i, 1
    # TODO: 번호를 width 비트의 리스트로 바꿉니다.
    return [number], valid

print(priority([0, 1, 1, 0]))
print(priority([0, 0, 0, 0]))
print(priority([0, 0, 0, 0, 0, 1, 0, 1]))
`,
    tests: py`
@test("priority: 요청이 하나이면 그 번호를 반환한다")
def _():
    for n in range(4):
        got = priority([int(i == n) for i in range(4)])
        assert got == ([n >> 1, n & 1], 1), f"{n}번 요청의 결과: {got}"

@test("priority: 요청이 여러 개이면 번호가 가장 작은 것을 고른다")
def _():
    assert priority([0, 1, 1, 0]) == ([0, 1], 1), f"결과: {priority([0, 1, 1, 0])}"
    assert priority([1, 1, 1, 1]) == ([0, 0], 1)
    assert priority([0, 0, 0, 0, 0, 1, 0, 1]) == ([1, 0, 1], 1)

@test("priority: 요청이 없으면 유효 신호가 0이다")
def _():
    assert priority([0, 0, 0, 0]) == ([0, 0], 0), f"결과: {priority([0, 0, 0, 0])}"
    assert priority([0] * 8) == ([0, 0, 0], 0)

@test("priority: 0번 요청과 요청 없음을 유효 신호로 구분한다")
def _():
    a, b = priority([1, 0]), priority([0, 0])
    assert a == ([0], 1) and b == ([0], 0), f"결과: {a}, {b}"
`,
    hints: [
      "반복은 0번부터 확인하므로 처음 만난 요청이 가장 먼저 처리할 요청입니다. 이미 요청을 찾았다면 그 뒤의 요청은 무시합니다.",
      "이미 찾았는지는 `valid`로 알 수 있습니다. 번호를 비트로 바꿀 때는 높은 자리부터 꺼내야 하므로 자리 번호를 `width - 1`에서 0까지 줄입니다.",
      "조건을 `if request and not valid:`로 고치고, `return [number >> i & 1 for i in reversed(range(width))], valid`를 작성합니다.",
    ],
    solution: py`
def priority(requests):
    width = len(requests).bit_length() - 1
    number, valid = 0, 0
    for i, request in enumerate(requests):
        if request and not valid:
            number, valid = i, 1
    return [number >> i & 1 for i in reversed(range(width))], valid

print(priority([0, 1, 1, 0]))
print(priority([0, 0, 0, 0]))
print(priority([0, 0, 0, 0, 0, 1, 0, 1]))
`,
  },
]);
