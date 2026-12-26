import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "함수를 반복해서 호출하는 함수 작성하기",
    prompt: md`
$1^2 + 2^2 + \cdots + n^2$을 구하는 함수 \`sum_squares\`를 어셈블리 코드로 작성합니다. 제곱을 구하는 함수 \`square\`는 이미 작성되어 있습니다.

- 전달받는 값: \`a0\`에 $n$ (0 이상)
- 반환하는 값: \`a0\`에 제곱의 합

**규칙**

- 제곱은 반드시 \`call square\`로 구합니다.
- \`square\`는 \`t0\`부터 \`t6\`까지와 \`a1\`부터 \`a7\`까지의 레지스터를 다른 값으로 바꿉니다. 호출 규약에 맞는 동작이므로, 호출한 뒤에도 사용할 값은 \`s\` 레지스터나 스택에 보관해야 합니다.
- \`sum_squares\`가 \`s\` 레지스터를 사용하면 시작할 때 저장하고 끝날 때 복원합니다. \`ra\`와 \`sp\`도 복원해야 합니다.

\`call_function(n)\`은 \`sum_squares\`를 호출하고 실행이 끝난 상태를 반환합니다. $n = 3$이면 \`a0\`은 14입니다.
`,
    starter: py`
from riscv import run, AsmError

SQUARE = """
square:
    mul  a0, a0, a0
    li   t0, -1          # 임시 레지스터를 모두 바꿉니다
    mv   t1, t0
    mv   t2, t0
    mv   t3, t0
    mv   t4, t0
    mv   t5, t0
    mv   t6, t0
    mv   a1, t0
    mv   a2, t0
    mv   a3, t0
    mv   a4, t0
    mv   a5, t0
    mv   a6, t0
    mv   a7, t0
    ret
"""

SUM_SQUARES = """
sum_squares:
    # TODO: 레지스터를 저장하고, square를 반복해서 호출한 뒤,
    # 레지스터를 복원합니다.
    ret
"""

def call_function(n):
    start = "    call sum_squares\n    j    end\n"
    return run(start + SUM_SQUARES + SQUARE + "end:",
               a0=n, s0=111, s1=222, s2=333)

for n in [0, 1, 3]:
    try:
        m = call_function(n)
        print(n, m["a0"], m["s0"], m["s1"], m["s2"],
              hex(m["sp"]))
    except AsmError as e:
        print(n, e)
`,
    tests: py`
from riscv import run

def call(n):
    start = "    call sum_squares\n    j    end\n"
    return run(start + SUM_SQUARES + SQUARE + "end:", a0=n, s0=111, s1=222, s2=333, s3=444)

@test("sum_squares: 제곱의 합을 구한다")
def _():
    for n in (1, 2, 3, 10):
        got = call(n)["a0"]
        assert got == sum(i * i for i in range(1, n + 1)), f"n={n}의 결과: {got}"

@test("sum_squares: n이 0이면 0이다")
def _():
    assert call(0)["a0"] == 0, f"결과: {call(0)['a0']}"

@test("sum_squares: square를 n번 호출한다")
def _():
    m = call(5)
    assert m.counts["mul"] == 5, f"square를 실행한 횟수: {m.counts['mul']}"

@test("호출 규약: s 레지스터의 값을 유지한다")
def _():
    m = call(4)
    got = [m[r] for r in ("s0", "s1", "s2", "s3")]
    assert got == [111, 222, 333, 444], f"끝난 뒤의 s0~s3: {got}"
    assert m["a0"] == 30, f"결과: {m['a0']}"

@test("호출 규약: 스택 포인터를 원래 값으로 되돌린다")
def _():
    m = call(4)
    assert m["sp"] == 0x8000, f"끝난 뒤의 sp: {m['sp']:#x}"
    assert any(kind == "쓰기" for kind, _ in m.accesses), "ra를 스택에 저장하지 않았습니다"
`,
    hints: [
      "호출한 뒤에도 필요한 값은 두 가지입니다. 지금까지의 합과 지금 처리하는 수입니다. 두 값을 `s0`과 `s1`에 두면 `square`를 호출해도 유지됩니다.",
      "`sum_squares`는 `call`을 실행하므로 `ra`도 저장해야 합니다. 저장할 레지스터가 세 개이므로 16바이트를 확보하면 충분합니다. $n$부터 1까지 줄여 가면 $n$을 따로 보관하지 않아도 됩니다.",
      "시작에서 `addi sp, sp, -16`, `sw ra, 12(sp)`, `sw s0, 8(sp)`, `sw s1, 4(sp)`를 실행하고 `mv s0, a0`, `li s1, 0`으로 준비합니다. 반복에서는 `beqz s0, done`, `mv a0, s0`, `call square`, `add s1, s1, a0`, `addi s0, s0, -1`, `j loop`를 실행합니다. 끝에서 `mv a0, s1` 뒤에 세 레지스터를 복원합니다.",
    ],
    solution: py`
from riscv import run, AsmError

SQUARE = """
square:
    mul  a0, a0, a0
    li   t0, -1          # 임시 레지스터를 모두 바꿉니다
    mv   t1, t0
    mv   t2, t0
    mv   t3, t0
    mv   t4, t0
    mv   t5, t0
    mv   t6, t0
    mv   a1, t0
    mv   a2, t0
    mv   a3, t0
    mv   a4, t0
    mv   a5, t0
    mv   a6, t0
    mv   a7, t0
    ret
"""

SUM_SQUARES = """
sum_squares:
    addi sp, sp, -16
    sw   ra, 12(sp)
    sw   s0, 8(sp)
    sw   s1, 4(sp)
    mv   s0, a0
    li   s1, 0
loop:
    beqz s0, done
    mv   a0, s0
    call square
    add  s1, s1, a0
    addi s0, s0, -1
    j    loop
done:
    mv   a0, s1
    lw   ra, 12(sp)
    lw   s0, 8(sp)
    lw   s1, 4(sp)
    addi sp, sp, 16
    ret
"""

def call_function(n):
    start = "    call sum_squares\n    j    end\n"
    return run(start + SUM_SQUARES + SQUARE + "end:",
               a0=n, s0=111, s1=222, s2=333)

for n in [0, 1, 3]:
    try:
        m = call_function(n)
        print(n, m["a0"], m["s0"], m["s1"], m["s2"],
              hex(m["sp"]))
    except AsmError as e:
        print(n, e)
`,
  },
  {
    key: "ex2",
    title: "호출 규약을 어긴 함수 고치기",
    prompt: md`
\`max3\`는 세 수의 최댓값을 구하는 함수입니다. \`max2\`를 두 번 호출해 계산합니다. 시작 코드의 \`max3\`는 \`ra\`를 저장하지 않아 끝나지 않고, \`s0\`의 값을 바꾼 채로 돌아옵니다.

\`max3\`를 고쳐 호출 규약을 지키게 하십시오. \`max2\`는 수정하지 않습니다.

- 전달받는 값: \`a0\`, \`a1\`, \`a2\`에 세 정수
- 반환하는 값: \`a0\`에 가장 큰 값
- \`max3\`가 끝난 뒤 \`s0\`과 \`sp\`의 값은 호출하기 전과 같아야 합니다.

| \`a0\`, \`a1\`, \`a2\` | 결과 |
| --- | ---: |
| 3, 9, 5 | 9 |
| $-4$, $-8$, $-1$ | $-1$ |
`,
    starter: py`
from riscv import run, AsmError

# TODO: ra와 s0을 스택에 저장하고, 돌아오기 전에 복원합니다.
MAX3 = """
max3:
    mv   s0, a2          # 셋째 수를 보관합니다
    call max2            # 앞의 두 수 가운데 큰 값
    mv   a1, s0
    call max2
    ret
"""

MAX2 = """
max2:
    bge  a0, a1, keep
    mv   a0, a1
keep:
    li   a2, 0
    li   t0, 0
    ret
"""

def call_max3(a, b, c):
    start = "    call max3\n    j    end\n"
    return run(start + MAX3 + MAX2 + "end:",
               a0=a, a1=b, a2=c, s0=1234, limit=1000)

for numbers in [(3, 9, 5), (-4, -8, -1)]:
    try:
        m = call_max3(*numbers)
        print(numbers, m["a0"], m["s0"], hex(m["sp"]))
    except AsmError as e:
        print(numbers, e)
`,
    tests: py`
from riscv import run

def call(a, b, c):
    start = "    call max3\n    j    end\n"
    return run(start + MAX3 + MAX2 + "end:", a0=a, a1=b, a2=c, s0=1234, s1=5678, limit=1000)

@test("max3: 가장 큰 값을 구한다")
def _():
    for numbers in ((3, 9, 5), (9, 3, 5), (3, 5, 9), (-4, -8, -1), (7, 7, 7)):
        got = call(*numbers)["a0"]
        assert got == max(numbers), f"{numbers}의 결과: {got}"

@test("max3: s0과 s1의 값을 유지한다")
def _():
    m = call(1, 2, 3)
    assert (m["s0"], m["s1"]) == (1234, 5678), f"끝난 뒤의 s0, s1: {m['s0']}, {m['s1']}"

@test("max3: 스택 포인터를 원래 값으로 되돌린다")
def _():
    m = call(1, 2, 3)
    assert m["sp"] == 0x8000, f"끝난 뒤의 sp: {m['sp']:#x}"

@test("max3: max2를 두 번 호출한다")
def _():
    m = call(1, 2, 3)
    assert m.counts["bge"] == 2, f"max2를 실행한 횟수: {m.counts['bge']}"
`,
    hints: [
      "`max3`가 바꾸는 레지스터 가운데 호출하기 전의 값으로 되돌려야 하는 것은 `ra`와 `s0`입니다. 두 값을 저장할 공간을 먼저 확보합니다.",
      "저장은 `mv s0, a2`보다 앞에 있어야 합니다. `s0`을 바꾼 뒤에 저장하면 원래 값이 아니라 바뀐 값이 저장됩니다. 복원은 마지막 `call` 다음, `ret` 앞에 둡니다.",
      "앞에 `addi sp, sp, -16`, `sw ra, 12(sp)`, `sw s0, 8(sp)`를, `ret` 앞에 `lw ra, 12(sp)`, `lw s0, 8(sp)`, `addi sp, sp, 16`을 추가합니다.",
    ],
    solution: py`
from riscv import run, AsmError

MAX3 = """
max3:
    addi sp, sp, -16
    sw   ra, 12(sp)
    sw   s0, 8(sp)
    mv   s0, a2          # 셋째 수를 보관합니다
    call max2            # 앞의 두 수 가운데 큰 값
    mv   a1, s0
    call max2
    lw   ra, 12(sp)
    lw   s0, 8(sp)
    addi sp, sp, 16
    ret
"""

MAX2 = """
max2:
    bge  a0, a1, keep
    mv   a0, a1
keep:
    li   a2, 0
    li   t0, 0
    ret
"""

def call_max3(a, b, c):
    start = "    call max3\n    j    end\n"
    return run(start + MAX3 + MAX2 + "end:",
               a0=a, a1=b, a2=c, s0=1234, limit=1000)

for numbers in [(3, 9, 5), (-4, -8, -1)]:
    try:
        m = call_max3(*numbers)
        print(numbers, m["a0"], m["s0"], hex(m["sp"]))
    except AsmError as e:
        print(numbers, e)
`,
  },
]);
