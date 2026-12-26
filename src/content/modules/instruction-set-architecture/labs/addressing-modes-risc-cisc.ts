import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "주소 지정 방식별 유효 주소 구하기",
    prompt: md`
메모리에 접근하는 피연산자를 딕셔너리로 나타내고 유효 주소를 구합니다.

\`operand\`에는 다음 키가 있으며, 사용하지 않는 키는 생략됩니다.

| 키 | 뜻 | 생략했을 때 |
| --- | --- | --- |
| \`base\` | 기준 레지스터의 이름 | 0으로 계산 |
| \`index\` | 첨자 레지스터의 이름 | 0으로 계산 |
| \`scale\` | 첨자에 곱하는 크기 | 1 |
| \`displacement\` | 더하는 상수 | 0 |

**1. \`effective_address(operand, registers)\`**

- \`registers\`는 레지스터의 이름을 키로, 저장된 값을 값으로 하는 딕셔너리입니다.
- 반환하는 값: 유효 주소
- \`scale\`이 1, 2, 4, 8이 아니면 \`ValueError\`를 발생시킵니다.

**2. \`mode(operand)\`**: 사용한 방식의 이름을 반환합니다.

| 사용한 키 | 반환하는 값 |
| --- | --- |
| \`index\`가 있다 | \`"첨자"\` |
| \`index\`가 없고 \`base\`와 0이 아닌 \`displacement\`가 있다 | \`"변위"\` |
| \`base\`만 있다 | \`"레지스터 간접"\` |
| \`displacement\`만 있다 | \`"절대"\` |

예를 들어 \`{"base": "rdi", "index": "rcx", "scale": 4, "displacement": 8}\`은 \`rdi\`가 \`0x1000\`, \`rcx\`가 3일 때 \`0x1014\`입니다.
`,
    starter: py`
def effective_address(operand, registers):
    # TODO: 생략된 키를 처리하고 유효 주소를 계산합니다.
    return 0

def mode(operand):
    # TODO: 사용한 키로 방식을 구분합니다.
    return ""

registers = {"rdi": 0x1000, "rcx": 3}
for operand in [
    {"base": "rdi", "index": "rcx", "scale": 4, "displacement": 8},
    {"base": "rdi", "displacement": -4},
    {"base": "rdi"},
    {"displacement": 0x2000},
]:
    address = effective_address(operand, registers)
    print(hex(address), mode(operand))
`,
    tests: py`
regs = {"rdi": 0x1000, "rcx": 3, "rax": 0x40}

@test("effective_address: 기준, 첨자, 크기, 상수를 모두 사용한다")
def _():
    got = effective_address({"base": "rdi", "index": "rcx", "scale": 4, "displacement": 8}, regs)
    assert got == 0x1014, f"결과: {got:#x}"
    got = effective_address({"base": "rdi", "index": "rcx", "scale": 8, "displacement": -24}, regs)
    assert got == 0x1000, f"음수인 상수의 결과: {got:#x}"

@test("effective_address: 생략된 키")
def _():
    assert effective_address({"base": "rdi"}, regs) == 0x1000
    assert effective_address({"displacement": 0x2000}, regs) == 0x2000
    assert effective_address({"base": "rdi", "displacement": -4}, regs) == 0xFFC
    assert effective_address({"base": "rdi", "index": "rax"}, regs) == 0x1040
    assert effective_address({"index": "rcx", "scale": 8}, regs) == 24

@test("effective_address: 사용할 수 없는 크기는 ValueError다")
def _():
    for scale in (3, 0, 16):
        try:
            effective_address({"base": "rdi", "index": "rcx", "scale": scale}, regs)
        except ValueError:
            continue
        assert False, f"scale={scale}에서 오류가 발생하지 않았습니다"

@test("mode: 네 가지 방식을 구분한다")
def _():
    got = [mode(o) for o in (
        {"base": "rdi", "index": "rcx", "scale": 4}, {"index": "rcx", "scale": 8, "displacement": 4},
        {"base": "rdi", "displacement": 8}, {"base": "rdi"}, {"base": "rdi", "displacement": 0}, {"displacement": 64},
    )]
    want = ["첨자", "첨자", "변위", "레지스터 간접", "레지스터 간접", "절대"]
    assert got == want, f"결과: {got}"
`,
    hints: [
      "생략될 수 있는 키는 `operand.get(키, 기본값)`으로 읽습니다. 레지스터는 이름이 있을 때만 `registers`에서 값을 읽습니다.",
      "크기를 먼저 검사한 뒤 계산합니다. `mode`에서는 `index`를 가장 먼저 확인해야 합니다. 상수가 0이면 변위 방식이 아니라 레지스터 간접 방식입니다.",
      "`base = registers[operand[\"base\"]] if \"base\" in operand else 0`처럼 읽고 `return base + index * scale + operand.get(\"displacement\", 0)`을 반환합니다.",
    ],
    solution: py`
def effective_address(operand, registers):
    scale = operand.get("scale", 1)
    if scale not in (1, 2, 4, 8):
        raise ValueError(f"사용할 수 없는 크기입니다: {scale}")
    base = registers[operand["base"]] if "base" in operand else 0
    index = registers[operand["index"]] if "index" in operand else 0
    return base + index * scale + operand.get("displacement", 0)

def mode(operand):
    if "index" in operand:
        return "첨자"
    if "base" not in operand:
        return "절대"
    if operand.get("displacement", 0):
        return "변위"
    return "레지스터 간접"

registers = {"rdi": 0x1000, "rcx": 3}
for operand in [
    {"base": "rdi", "index": "rcx", "scale": 4, "displacement": 8},
    {"base": "rdi", "displacement": -4},
    {"base": "rdi"},
    {"displacement": 0x2000},
]:
    address = effective_address(operand, registers)
    print(hex(address), mode(operand))
`,
  },
  {
    key: "ex2",
    title: "복잡한 피연산자를 RISC-V 명령어로 바꾸기",
    prompt: md`
x86-64의 \`add [기준 + 첨자*크기 + 상수], 값\`을 RISC-V 명령어의 목록으로 바꾸는 함수를 작성합니다.

**\`translate(base, index, scale, displacement, source)\`**

- \`base\`, \`index\`, \`source\`: RISC-V 레지스터의 이름
- \`scale\`: 1, 2, 4, 8 가운데 하나
- \`displacement\`: $-2048$부터 $2047$까지의 정수
- 반환하는 값: 명령어 문자열의 리스트. 실행하면 메모리의 워드 $[base + index \times scale + displacement]$에 \`source\`의 값을 더해야 합니다.

**규칙**

- 임시 레지스터는 \`t5\`와 \`t6\`만 사용합니다. 전달받은 레지스터의 값은 바꾸지 않습니다.
- 곱셈 명령어 \`mul\`은 사용하지 않습니다.
- 명령어는 5개 이하여야 합니다. \`scale\`이 1이면 이동 명령어가 필요하지 않으므로 4개 이하여야 합니다.

예를 들어 \`translate("a0", "a1", 4, 0, "a2")\`는 본문에 나온 다섯 명령어와 같은 동작을 해야 합니다.
`,
    starter: py`
from riscv import run

def translate(base, index, scale, displacement, source):
    # TODO: 주소 계산, 읽기, 덧셈, 쓰기의 순서로 명령어를 만듭니다.
    return []

code = translate("a0", "a1", 4, 8, "a2")
print("\n".join(code))
m = run("\n".join(code), a0=0x1000, a1=1, a2=100,
        memory={0x1000: [1, 2, 3, 4]})
print(m.words(0x1000, 4))
`,
    tests: py`
from riscv import run

def apply(scale, displacement, index, values, amount=100):
    code = translate("a0", "a1", scale, displacement, "a2")
    return run("\n".join(code), a0=0x1000, a1=index, a2=amount, memory={0x1000: values})

@test("translate: 배열의 원소에 값을 더한다")
def _():
    got = apply(4, 0, 2, [1, 2, 3, 4]).words(0x1000, 4)
    assert got == [1, 2, 103, 4], f"결과: {got}"

@test("translate: 상수를 더한 주소를 사용한다")
def _():
    got = apply(4, 8, 1, [1, 2, 3, 4]).words(0x1000, 4)
    assert got == [1, 2, 3, 104], f"상수 8의 결과: {got}"
    got = apply(4, -4, 3, [1, 2, 3, 4], -3).words(0x1000, 4)
    assert got == [1, 2, 0, 4], f"상수 -4의 결과: {got}"

@test("translate: 네 가지 크기를 처리한다")
def _():
    for scale, index in ((1, 8), (2, 4), (4, 2), (8, 1)):
        got = apply(scale, 0, index, [5, 6, 7, 8]).words(0x1000, 4)
        assert got == [5, 6, 107, 8], f"scale={scale}의 결과: {got}"

@test("translate: 전달받은 레지스터를 바꾸지 않는다")
def _():
    m = apply(4, 0, 1, [1, 2])
    assert (m["a0"], m["a1"], m["a2"]) == (0x1000, 1, 100), "a0~a2의 값이 바뀌었습니다"
    before = {n: 0 for n in range(5, 32) if n not in (10, 11, 12, 30, 31)}
    assert all(m.x[n] == value for n, value in before.items()), "t5와 t6이 아닌 레지스터를 사용했습니다"

@test("translate: 명령어 수의 기준을 지킨다")
def _():
    for scale, limit in ((1, 4), (2, 5), (4, 5), (8, 5)):
        m = apply(scale, 0, 0, [1])
        assert 0 < m.count <= limit, f"scale={scale}에서 명령어 {m.count}개를 실행했습니다"
        assert m.counts["mul"] == 0, "mul을 사용했습니다"
`,
    hints: [
      "크기 2, 4, 8을 곱하는 계산은 1, 2, 3비트의 왼쪽 이동입니다. 상수는 따로 더하지 않고 `lw`와 `sw`의 오프셋에 적을 수 있습니다.",
      "크기가 1이면 첨자를 그대로 더하므로 이동 명령어를 만들지 않습니다. 이때 `add`의 원본 레지스터는 `t5`가 아니라 `index`입니다.",
      "`shift = {1: 0, 2: 1, 4: 2, 8: 3}[scale]`을 구합니다. 이동이 필요하면 `f\"slli t5, {index}, {shift}\"`를 추가하고, `f\"add t5, {base}, {scaled}\"`, `f\"lw t6, {displacement}(t5)\"`, `f\"add t6, t6, {source}\"`, `f\"sw t6, {displacement}(t5)\"`를 차례로 만듭니다.",
    ],
    solution: py`
from riscv import run

def translate(base, index, scale, displacement, source):
    code = []
    scaled = index
    shift = {1: 0, 2: 1, 4: 2, 8: 3}[scale]
    if shift:
        code.append(f"slli t5, {index}, {shift}")
        scaled = "t5"
    code += [
        f"add t5, {base}, {scaled}",
        f"lw t6, {displacement}(t5)",
        f"add t6, t6, {source}",
        f"sw t6, {displacement}(t5)",
    ]
    return code

code = translate("a0", "a1", 4, 8, "a2")
print("\n".join(code))
m = run("\n".join(code), a0=0x1000, a1=1, a2=100,
        memory={0x1000: [1, 2, 3, 4]})
print(m.words(0x1000, 4))
`,
  },
]);
