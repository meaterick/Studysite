import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "접근하는 간격과 실패율",
    prompt: md`
블록 단위로 데이터를 가져오는 캐시에서, 배열을 일정한 간격으로 읽을 때의 실패율을 구합니다. 한 번 가져온 블록은 버리지 않는다고 가정합니다.

**1. \`locate(address, block)\`**: 주소 \`address\`가 속한 블록의 번호와 블록 안에서의 위치를 \`(번호, 위치)\` 튜플로 반환합니다. \`block\`은 블록의 크기(바이트)입니다.

**2. \`stride_trace(base, count, step)\`**: \`base\`번지부터 4바이트 정수가 저장된 배열에서 원소 0, \`step\`, $2 \times$ \`step\`, …을 차례로 \`count\`개 읽을 때의 주소를 리스트로 반환합니다.

**3. \`miss_rate(addresses, block)\`**: 주소를 차례로 접근할 때의 실패율을 0과 1 사이의 수로 반환합니다. 접근이 없으면 0을 반환합니다.

| 호출 | 결과 |
| --- | --- |
| \`locate(0x1234, 16)\` | \`(291, 4)\` |
| \`stride_trace(0x1000, 3, 2)\` | \`[4096, 4104, 4112]\` |
| \`miss_rate(stride_trace(0x1000, 64, 1), 64)\` | 0.0625 |
`,
    starter: py`
def locate(address, block):
    # TODO: 블록의 번호와 블록 안의 위치를 구합니다.
    return 0, 0

def stride_trace(base, count, step):
    # TODO: 원소의 번호를 주소로 바꿉니다.
    return []

def miss_rate(addresses, block):
    # TODO: 처음 접근하는 블록의 수를 셉니다.
    return 0

print(locate(0x1234, 16), stride_trace(0x1000, 3, 2))
for step in [1, 2, 4, 8, 16, 32]:
    print(step, miss_rate(stride_trace(0x1000, 64, step), 64))
`,
    tests: py`
@test("locate: 블록의 번호와 위치")
def _():
    assert locate(0x1234, 16) == (291, 4), f"결과: {locate(0x1234, 16)}"
    assert locate(130, 64) == (2, 2), f"결과: {locate(130, 64)}"
    assert locate(63, 64) == (0, 63), f"결과: {locate(63, 64)}"

@test("stride_trace: 원소 하나는 4바이트다")
def _():
    assert stride_trace(0x1000, 3, 2) == [4096, 4104, 4112], f"결과: {stride_trace(0x1000, 3, 2)}"
    assert stride_trace(0, 4, 1) == [0, 4, 8, 12], f"결과: {stride_trace(0, 4, 1)}"

@test("miss_rate: 간격이 커지면 실패율도 커진다")
def _():
    got = [miss_rate(stride_trace(0x1000, 64, step), 64) for step in [1, 2, 4, 8, 16, 32]]
    assert got == [0.0625, 0.125, 0.25, 0.5, 1.0, 1.0], f"결과: {got}"

@test("miss_rate: 같은 블록을 다시 사용하면 적중이다")
def _():
    assert miss_rate([0, 100, 4, 96, 0], 32) == 0.4, f"결과: {miss_rate([0, 100, 4, 96, 0], 32)}"
    assert miss_rate([], 32) == 0, f"접근이 없을 때의 결과: {miss_rate([], 32)}"
`,
    hints: [
      "블록의 번호는 주소를 블록의 크기로 나눈 몫이고, 블록 안의 위치는 나머지입니다.",
      "원소 `i`의 주소는 `base + 4 * i`입니다. 읽는 원소의 번호는 0부터 `step`씩 커집니다.",
      "가져온 블록의 번호를 집합에 저장하면, 버리지 않는 캐시에서 실패의 수는 서로 다른 블록의 수와 같습니다. `blocks = {address // block for address in addresses}`를 만들고 `return len(blocks) / len(addresses)`로 계산합니다.",
    ],
    solution: py`
def locate(address, block):
    return divmod(address, block)

def stride_trace(base, count, step):
    return [base + 4 * step * i for i in range(count)]

def miss_rate(addresses, block):
    if not addresses:
        return 0
    blocks = {address // block for address in addresses}
    return len(blocks) / len(addresses)

print(locate(0x1234, 16), stride_trace(0x1000, 3, 2))
for step in [1, 2, 4, 8, 16, 32]:
    print(step, miss_rate(stride_trace(0x1000, 64, step), 64))
`,
  },
  {
    key: "ex2",
    title: "접근 기록에서 지역성 찾기",
    prompt: md`
접근마다 어느 지역성을 이용했는지 분류하고, 어셈블리 프로그램의 접근 기록에 적용합니다.

**1. \`classify(addresses, window, block)\`**: 접근마다 다음 규칙으로 정한 문자열을 리스트로 반환합니다. 바로 앞의 접근 \`window\`개만 확인합니다.

- 앞의 접근 가운데 주소가 같은 것이 있으면 \`"시간"\`
- 주소가 같은 것은 없지만 같은 블록에 속하는 것이 있으면 \`"공간"\`
- 둘 다 없으면 \`"없음"\`

예를 들어 \`classify([0, 4, 0, 64, 8, 0], 2, 16)\`은 \`["없음", "공간", "시간", "없음", "공간", "공간"]\`입니다. 마지막 접근에서는 앞의 두 접근 64와 8만 확인하므로, 8과 같은 블록이라는 이유로 \`"공간"\`이 됩니다.

**2. \`profile(source, memory, window, block)\`**: \`run(source, memory=memory)\`로 프로그램을 실행하고, 분류한 결과마다의 횟수를 \`{"시간": 3, "공간": 5, "없음": 2}\`와 같은 딕셔너리로 반환합니다. 횟수가 0인 결과도 넣습니다.

시작 코드의 \`COUNT\`는 \`text\`에 저장된 수마다 나온 횟수를 \`count\` 배열에 세는 프로그램입니다.
`,
    starter: py`
from riscv import run

COUNT = """
        .data
count:  .word 0, 0, 0, 0
        .text
        la   s0, count
        li   t0, 0x1100      # text의 주소
        li   t1, 8           # 남은 개수
loop:   lw   t2, 0(t0)
        slli t2, t2, 2
        add  t2, t2, s0      # count[text[i]]의 주소
        lw   t3, 0(t2)
        addi t3, t3, 1
        sw   t3, 0(t2)
        addi t0, t0, 4
        addi t1, t1, -1
        bnez t1, loop
"""
TEXT = {0x1100: [2, 0, 2, 2, 1, 2, 3, 2]}

def classify(addresses, window, block):
    # TODO: 앞의 접근 window개와 비교합니다.
    return ["없음" for address in addresses]

def profile(source, memory, window, block):
    # TODO: 프로그램을 실행하고 분류한 결과를 셉니다.
    return {"시간": 0, "공간": 0, "없음": 0}

print(classify([0, 4, 0, 64, 8, 0], 2, 16))
print(profile(COUNT, TEXT, 6, 16))
`,
    tests: py`
@test("classify: 본문의 예")
def _():
    got = classify([0, 4, 0, 64, 8, 0], 2, 16)
    assert got == ["없음", "공간", "시간", "없음", "공간", "공간"], f"결과: {got}"

@test("classify: window보다 오래된 접근은 확인하지 않는다")
def _():
    got = classify([0, 64, 128, 0], 2, 16)
    assert got == ["없음"] * 4, f"window가 2일 때: {got}"
    got = classify([0, 64, 128, 0], 3, 16)
    assert got == ["없음", "없음", "없음", "시간"], f"window가 3일 때: {got}"

@test("classify: 같은 주소가 있으면 공간보다 시간을 먼저 고른다")
def _():
    got = classify([32, 36, 32], 2, 16)
    assert got == ["없음", "공간", "시간"], f"결과: {got}"

@test("profile: 횟수를 세는 프로그램")
def _():
    got = profile(COUNT, TEXT, 6, 16)
    assert got == {"시간": 12, "공간": 9, "없음": 3}, f"결과: {got}"
    assert sum(got.values()) == 24, "반복 8번마다 메모리에 세 번 접근합니다."

@test("profile: 횟수가 0인 결과도 넣는다")
def _():
    got = profile("li s0, 0x1000\nlw t0, 0(s0)\nlw t0, 0(s0)", {}, 4, 16)
    assert got == {"시간": 1, "공간": 0, "없음": 1}, f"결과: {got}"
`,
    hints: [
      "`i`번째 접근의 바로 앞 `window`개는 `addresses[max(0, i - window):i]`입니다. 시작 위치가 음수가 되지 않게 해야 합니다.",
      "규칙의 순서대로 확인합니다. 먼저 `address in recent`를, 그다음에 `any(r // block == address // block for r in recent)`를 확인합니다.",
      "`profile`에서는 `m = run(source, memory=memory)` 뒤에 `[address for kind, address in m.accesses]`를 `classify`에 전달하고, 세 문자열마다 `kinds.count(name)`을 구합니다.",
    ],
    solution: py`
from riscv import run

COUNT = """
        .data
count:  .word 0, 0, 0, 0
        .text
        la   s0, count
        li   t0, 0x1100      # text의 주소
        li   t1, 8           # 남은 개수
loop:   lw   t2, 0(t0)
        slli t2, t2, 2
        add  t2, t2, s0      # count[text[i]]의 주소
        lw   t3, 0(t2)
        addi t3, t3, 1
        sw   t3, 0(t2)
        addi t0, t0, 4
        addi t1, t1, -1
        bnez t1, loop
"""
TEXT = {0x1100: [2, 0, 2, 2, 1, 2, 3, 2]}

def classify(addresses, window, block):
    kinds = []
    for i, address in enumerate(addresses):
        recent = addresses[max(0, i - window):i]
        if address in recent:
            kinds.append("시간")
        elif any(r // block == address // block for r in recent):
            kinds.append("공간")
        else:
            kinds.append("없음")
    return kinds

def profile(source, memory, window, block):
    m = run(source, memory=memory)
    addresses = [address for kind, address in m.accesses]
    kinds = classify(addresses, window, block)
    return {name: kinds.count(name)
            for name in ["시간", "공간", "없음"]}

print(classify([0, 4, 0, 64, 8, 0], 2, 16))
print(profile(COUNT, TEXT, 6, 16))
`,
  },
]);
