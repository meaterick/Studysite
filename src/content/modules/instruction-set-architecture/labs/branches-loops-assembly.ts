import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "조건문과 반복문을 어셈블리 코드로 쓰기",
    prompt: md`
어셈블리 코드 두 개를 작성합니다.

**1. \`ABS\`**: \`a0\`에 저장된 정수의 절댓값을 \`a0\`에 저장합니다.

**2. \`COUNT_NEGATIVE\`**: \`a0\`에는 32비트 정수 배열의 시작 주소, \`a1\`에는 원소의 수가 저장되어 있습니다. 음수인 원소의 수를 \`a0\`에 저장합니다. 원소의 수는 0일 수 있습니다.

| 코드 | 시작값 | 결과 |
| --- | --- | ---: |
| \`ABS\` | \`a0\` = $-7$ | 7 |
| \`ABS\` | \`a0\` = 3 | 3 |
| \`COUNT_NEGATIVE\` | 배열 4, $-1$, 0, $-5$, 9 | 2 |
`,
    starter: py`
from riscv import run

ABS = """
    # TODO: 음수일 때만 부호를 바꿉니다.
"""

COUNT_NEGATIVE = """
    # TODO: 원소를 하나씩 읽어 음수의 수를 셉니다.
"""

START = 0x1000
values = [4, -1, 0, -5, 9]
print(run(ABS, a0=-7)["a0"], run(ABS, a0=3)["a0"])
m = run(COUNT_NEGATIVE, a0=START, a1=len(values),
        memory={START: values})
print(m["a0"])
`,
    tests: py`
from riscv import run

def count_negative(values, start=0x1000):
    return run(COUNT_NEGATIVE, a0=start, a1=len(values), memory={start: values})["a0"]

@test("ABS: 음수와 양수, 0")
def _():
    for a in (-7, 3, 0, -1, 2147483647):
        got = run(ABS, a0=a)["a0"]
        assert got == abs(a), f"a0={a}의 결과: {got}"

@test("COUNT_NEGATIVE: 음수만 센다")
def _():
    for values in ([4, -1, 0, -5, 9], [1, 2, 3], [-1, -2, -3], [0]):
        got = count_negative(values)
        assert got == sum(v < 0 for v in values), f"{values}의 결과: {got}"

@test("COUNT_NEGATIVE: 원소가 없으면 0이다")
def _():
    assert count_negative([]) == 0, f"결과: {count_negative([])}"

@test("COUNT_NEGATIVE: 다른 주소와 긴 배열에서도 동작한다")
def _():
    values = [(-1) ** i * i for i in range(50)]
    assert count_negative(values, start=0x2000) == 25, f"결과: {count_negative(values, start=0x2000)}"
`,
    hints: [
      "`ABS`에서는 `a0`이 0 이상이면 `neg` 명령어를 건너뜁니다. `COUNT_NEGATIVE`에서는 남은 원소의 수를 확인하는 분기와 음수인지 확인하는 분기가 필요합니다.",
      "`a0`은 시작 주소이면서 결과를 저장할 레지스터입니다. 반복하는 동안에는 개수를 `t0`에 세고 마지막에 `a0`으로 복사합니다. 원소가 없는 경우를 처리하려면 값을 읽기 전에 개수를 확인합니다.",
      "`ABS`는 `bgez a0, skip`, `neg a0, a0`, `skip:`입니다. `COUNT_NEGATIVE`는 반복마다 `beqz a1, done`, `lw t1, 0(a0)`, `bgez t1, next`, `addi t0, t0, 1`, `next:`, `addi a0, a0, 4`, `addi a1, a1, -1`, `j loop`를 실행합니다.",
    ],
    solution: py`
from riscv import run

ABS = """
    bgez a0, skip
    neg  a0, a0
skip:
"""

COUNT_NEGATIVE = """
    li   t0, 0
loop:
    beqz a1, done
    lw   t1, 0(a0)
    bgez t1, next
    addi t0, t0, 1
next:
    addi a0, a0, 4
    addi a1, a1, -1
    j    loop
done:
    mv   a0, t0
"""

START = 0x1000
values = [4, -1, 0, -5, 9]
print(run(ABS, a0=-7)["a0"], run(ABS, a0=3)["a0"])
m = run(COUNT_NEGATIVE, a0=START, a1=len(values),
        memory={START: values})
print(m["a0"])
`,
  },
  {
    key: "ex2",
    title: "문자열 길이 코드의 명령어 수 줄이기",
    prompt: md`
문자열은 문자마다 1바이트씩 저장되고, 끝에는 0인 바이트가 있습니다. \`STRLEN\`은 \`a0\`에 저장된 주소의 문자열 길이를 \`a0\`에 저장하는 코드입니다. 시작 코드는 결과가 맞지만 문자 하나마다 명령어 5개를 실행합니다.

\`STRLEN\`을 고쳐 문자 하나마다 실행하는 명령어를 3개로 줄이십시오.

- 문자열의 길이가 $n$일 때 \`STRLEN\`이 실행하는 명령어는 $3n + 6$개 이하여야 합니다.
- 길이가 0인 문자열에서도 올바른 결과가 나와야 합니다.

\`length(text)\`는 문자열을 메모리에 저장하고 \`STRLEN\`을 실행해 \`(길이, 실행한 명령어의 수)\`를 반환합니다. 문자열의 주소를 준비하는 명령어 2개는 수에서 뺍니다. 이 함수는 수정하지 않습니다.
`,
    starter: py`
from riscv import run

# TODO: 문자 하나마다 실행하는 명령어를 3개로 줄입니다.
STRLEN = """
    li   t0, 0
loop:
    add  t1, a0, t0      # 문자의 주소
    lbu  t1, 0(t1)
    beqz t1, done
    addi t0, t0, 1
    j    loop
done:
    mv   a0, t0
"""

def length(text):
    data = '    .data\ntext: .asciz "' + text + '"\n'
    data += "    .text\n    la a0, text\n"
    m = run(data + STRLEN)
    return m["a0"], m.count - 2

for text in ["", "RISC-V", "computer architecture"]:
    print(repr(text), length(text), "목표:", 3 * len(text) + 6)
`,
    tests: py`
from riscv import run

def measure(text):
    data = '    .data\npad: .byte 1\ntext: .asciz "' + text + '"\n    .text\n    la a0, text\n'
    m = run(data + STRLEN)
    return m["a0"], m.count - 2

@test("STRLEN: 문자열의 길이를 구한다")
def _():
    for text in ("a", "RISC-V", "computer architecture"):
        got = measure(text)[0]
        assert got == len(text), f"{text!r}의 결과: {got}"

@test("STRLEN: 길이가 0인 문자열")
def _():
    assert measure("")[0] == 0, f"결과: {measure('')[0]}"

@test("STRLEN: 문자 하나마다 명령어를 3개만 실행한다")
def _():
    a, b = measure("x" * 100)[1], measure("x" * 200)[1]
    assert b - a <= 300, f"문자 하나마다 실행한 명령어의 수: {(b - a) / 100}"

@test("STRLEN: 전체 명령어 수가 기준 이하다")
def _():
    for text in ("", "abc", "x" * 50):
        got = measure(text)[1]
        assert got <= 3 * len(text) + 6, f"길이 {len(text)}에서 실행한 명령어의 수: {got}"
`,
    hints: [
      "반복마다 필요한 일은 문자 읽기, 0인지 확인하기, 다음 문자로 넘어가기의 세 가지입니다. 시작 코드에서 이 세 가지가 아닌 명령어를 찾습니다.",
      "첨자를 세는 대신 문자의 주소를 1씩 늘리면 주소를 계산하는 `add`가 필요하지 않습니다. 조건을 아래에 두면 `j`가 필요하지 않습니다. 길이는 마지막에 끝 주소에서 시작 주소를 빼서 구합니다.",
      "`mv t0, a0`과 `j check` 다음에 `next: addi t0, t0, 1`, `check: lbu t1, 0(t0)`, `bnez t1, next`를 차례로 두고, 끝에서 `sub a0, t0, a0`을 실행합니다. 처음에 `check`로 이동하므로 길이가 0인 경우도 처리됩니다.",
    ],
    solution: py`
from riscv import run

STRLEN = """
    mv   t0, a0
    j    check
next:
    addi t0, t0, 1
check:
    lbu  t1, 0(t0)
    bnez t1, next
    sub  a0, t0, a0
"""

def length(text):
    data = '    .data\ntext: .asciz "' + text + '"\n'
    data += "    .text\n    la a0, text\n"
    m = run(data + STRLEN)
    return m["a0"], m.count - 2

for text in ["", "RISC-V", "computer architecture"]:
    print(repr(text), length(text), "목표:", 3 * len(text) + 6)
`,
  },
]);
