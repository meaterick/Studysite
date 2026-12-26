import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "전달 장치와 정지 판정 회로",
    prompt: md`
EX 단계의 명령어에 필요한 값을 어디에서 가져올지 고르는 회로와, 적재-사용 해저드를 찾는 회로를 함수로 작성합니다. 레지스터는 0부터 31까지의 번호로 나타냅니다.

**1. \`forward(rs, ex_mem, mem_wb)\`**

- 전달받는 값: 읽을 레지스터의 번호 \`rs\`, 파이프라인 레지스터의 내용을 담은 딕셔너리 두 개. 키는 \`"RegWrite"\`(0 또는 1)와 \`"rd"\`(번호)입니다.
- 반환하는 값: \`"EX/MEM"\`, \`"MEM/WB"\`, \`"레지스터"\` 가운데 하나

규칙은 본문과 같습니다. 두 곳에서 모두 전달할 수 있으면 더 나중에 실행된 명령어의 값을 고르고, x0에는 전달하지 않습니다.

**2. \`must_stall(id_ex, rs1, rs2)\`**

- 전달받는 값: \`id_ex\`는 EX에 있는 명령어의 정보이며 키는 \`"load"\`(적재 명령어이면 1)와 \`"rd"\`입니다. \`rs1\`과 \`rs2\`는 ID에 있는 명령어가 읽을 레지스터의 번호이고, 읽지 않으면 \`None\`입니다.
- 반환하는 값: ID에 있는 명령어가 1클록 정지해야 하면 \`True\`, 아니면 \`False\`
`,
    starter: py`
def forward(rs, ex_mem, mem_wb):
    # TODO: 두 파이프라인 레지스터의 조건을 차례로 확인합니다.
    return "레지스터"

def must_stall(id_ex, rs1, rs2):
    # TODO: 적재한 값을 바로 다음 명령어가 읽는지 확인합니다.
    return False

add_t0 = {"RegWrite": 1, "rd": 5}
store = {"RegWrite": 0, "rd": 12}
print(forward(5, add_t0, store), forward(5, store, add_t0),
      forward(12, store, add_t0))
print(must_stall({"load": 1, "rd": 5}, 5, 11))
`,
    tests: py`
def w(rd, write=1):
    return {"RegWrite": write, "rd": rd}

@test("forward: 쓰는 명령어가 있는 곳에서 가져온다")
def _():
    assert forward(5, w(5), w(6)) == "EX/MEM", f"결과: {forward(5, w(5), w(6))}"
    assert forward(6, w(5), w(6)) == "MEM/WB", f"결과: {forward(6, w(5), w(6))}"
    assert forward(7, w(5), w(6)) == "레지스터", f"결과: {forward(7, w(5), w(6))}"

@test("forward: 두 곳이 모두 맞으면 나중에 실행된 명령어를 고른다")
def _():
    assert forward(5, w(5), w(5)) == "EX/MEM", f"결과: {forward(5, w(5), w(5))}"

@test("forward: 레지스터에 쓰지 않는 명령어는 무시한다")
def _():
    assert forward(5, w(5, 0), w(5)) == "MEM/WB", f"결과: {forward(5, w(5, 0), w(5))}"
    assert forward(5, w(5, 0), w(5, 0)) == "레지스터", f"결과: {forward(5, w(5, 0), w(5, 0))}"

@test("forward: x0에는 전달하지 않는다")
def _():
    assert forward(0, w(0), w(0)) == "레지스터", f"결과: {forward(0, w(0), w(0))}"

@test("must_stall: 적재한 값을 rs1이나 rs2로 읽으면 정지한다")
def _():
    load = {"load": 1, "rd": 5}
    got = [must_stall(load, 5, 11), must_stall(load, 11, 5), must_stall(load, 11, 12), must_stall(load, 5, None)]
    assert got == [True, False, False, True] or got == [True, True, False, True], f"결과: {got}"
    assert must_stall(load, 11, 5) is True, "rs2로 읽는 경우에도 정지해야 합니다"

@test("must_stall: 적재 명령어가 아니거나 x0이면 정지하지 않는다")
def _():
    assert must_stall({"load": 0, "rd": 5}, 5, 5) is False
    assert must_stall({"load": 1, "rd": 0}, 0, None) is False, "x0에 적재한 값은 사용되지 않습니다"
`,
    hints: [
      "두 함수 모두 rd가 0인 경우를 먼저 생각합니다. x0에 쓴 값은 버려지므로 전달도 정지도 필요하지 않습니다.",
      "`forward`에서는 EX/MEM을 먼저 확인하고 바로 반환합니다. 조건은 세 가지입니다. `RegWrite`가 1이고, rd가 0이 아니며, rd가 `rs`와 같아야 합니다.",
      "`for name, stage in ((\"EX/MEM\", ex_mem), (\"MEM/WB\", mem_wb)):`에서 조건이 참이면 `name`을 반환합니다. `must_stall`은 `return bool(id_ex[\"load\"] and id_ex[\"rd\"] != 0 and id_ex[\"rd\"] in (rs1, rs2))`입니다.",
    ],
    solution: py`
def forward(rs, ex_mem, mem_wb):
    for name, stage in (("EX/MEM", ex_mem), ("MEM/WB", mem_wb)):
        if (stage["RegWrite"] and stage["rd"] != 0
                and stage["rd"] == rs):
            return name
    return "레지스터"

def must_stall(id_ex, rs1, rs2):
    return bool(id_ex["load"] and id_ex["rd"] != 0
                and id_ex["rd"] in (rs1, rs2))

add_t0 = {"RegWrite": 1, "rd": 5}
store = {"RegWrite": 0, "rd": 12}
print(forward(5, add_t0, store), forward(5, store, add_t0),
      forward(12, store, add_t0))
print(must_stall({"load": 1, "rd": 5}, 5, 11))
`,
  },
  {
    key: "ex2",
    title: "명령어를 바꾸어도 되는지 확인하기",
    prompt: md`
컴파일러가 명령어를 재배치할 때 사용하는 두 검사를 작성합니다. 명령어는 \`(이름, 쓰는 레지스터, 읽는 레지스터의 리스트)\`로 나타내며, 쓰는 레지스터가 없으면 \`None\`입니다.

**1. \`load_use(program)\`**

- 전달을 사용하는 5단계 파이프라인에서 1클록 정지해야 하는 명령어의 번호(0부터)를 리스트로 반환합니다. 바로 앞 명령어가 \`"lw"\`이고 그 결과를 읽는 명령어입니다.

**2. \`can_swap(first, second)\`**

- 이웃한 두 명령어의 순서를 바꾸어도 결과가 항상 같으면 \`True\`, 달라질 수 있으면 \`False\`를 반환합니다. 다음 가운데 하나라도 해당하면 바꿀 수 없습니다.
  - \`second\`가 \`first\`의 결과를 읽습니다.
  - \`first\`가 읽는 레지스터에 \`second\`가 씁니다.
  - 두 명령어가 같은 레지스터에 씁니다.
  - 하나가 \`"sw"\`이고 다른 하나가 \`"lw"\` 또는 \`"sw"\`입니다. 두 주소가 같을 수 있기 때문입니다.
`,
    starter: py`
def load_use(program):
    # TODO: 바로 앞 명령어가 적재한 값을 읽는 명령어를 찾습니다.
    return []

def can_swap(first, second):
    # TODO: 네 조건을 확인합니다.
    return True

program = [
    ("lw", "t1", ["a0"]),
    ("lw", "t2", ["a0"]),
    ("add", "t3", ["t1", "t2"]),
    ("sw", None, ["t3", "a0"]),
    ("lw", "t4", ["a0"]),
    ("add", "t5", ["t1", "t4"]),
    ("sw", None, ["t5", "a0"]),
]
print(load_use(program))
print(can_swap(program[1], program[2]),
      can_swap(program[0], program[1]))
`,
    tests: py`
LW = lambda rd, base="a0": ("lw", rd, [base])
ADD = lambda rd, a, b: ("add", rd, [a, b])
SW = lambda value, base="a0": ("sw", None, [value, base])

@test("load_use: 본문의 코드에서 정지하는 명령어")
def _():
    before = [LW("t1"), LW("t2"), ADD("t3", "t1", "t2"), SW("t3"), LW("t4"), ADD("t5", "t1", "t4"), SW("t5")]
    assert load_use(before) == [2, 5], f"재배치 전의 결과: {load_use(before)}"
    after = [before[i] for i in (0, 1, 4, 2, 3, 5, 6)]
    assert load_use(after) == [], f"재배치 후의 결과: {load_use(after)}"

@test("load_use: 저장할 값이나 주소로 읽어도 정지한다")
def _():
    got = load_use([LW("t0"), SW("t0"), LW("t1"), LW("t2", "t1"), ADD("t3", "t1", "t1")])
    assert got == [1, 3], f"결과: {got}"

@test("can_swap: 레지스터가 겹치지 않으면 바꿀 수 있다")
def _():
    assert can_swap(ADD("t0", "a0", "a1"), ADD("t1", "a0", "a2")) is True, "같은 레지스터를 읽기만 하는 것은 괜찮습니다"
    assert can_swap(LW("t0"), LW("t1")) is True, "적재끼리는 순서를 바꿀 수 있습니다"
    assert can_swap(LW("t0"), ADD("t1", "a1", "a2")) is True

@test("can_swap: 결과를 읽거나 덮어쓰면 바꿀 수 없다")
def _():
    assert can_swap(ADD("t0", "a0", "a1"), ADD("t1", "t0", "a2")) is False, "둘째 명령어가 첫째의 결과를 읽습니다"
    assert can_swap(ADD("t1", "t0", "a2"), ADD("t0", "a0", "a1")) is False, "둘째 명령어가 첫째가 읽을 값을 바꿉니다"
    assert can_swap(ADD("t0", "a0", "a1"), LW("t0")) is False, "두 명령어가 같은 레지스터에 씁니다"

@test("can_swap: 저장과 다른 메모리 접근은 바꿀 수 없다")
def _():
    assert can_swap(SW("t0"), LW("t1")) is False
    assert can_swap(LW("t1", "a1"), SW("t0")) is False
    assert can_swap(SW("t0"), SW("t1", "a1")) is False
    assert can_swap(SW("t0"), ADD("t1", "a1", "a2")) is True, "저장과 계산은 레지스터가 겹치지 않으면 바꿀 수 있습니다"
`,
    hints: [
      "명령어를 `op, rd, sources = first`처럼 세 변수에 나누어 저장하면 조건을 읽기 쉽습니다.",
      "쓰는 레지스터가 `None`인 두 `sw`를 비교할 때 `None == None`이 참이 되지 않도록 주의합니다. 같은 레지스터에 쓰는지 확인하기 전에 `None`이 아닌지 확인합니다.",
      "`load_use`는 `[i for i in range(1, len(program)) if program[i - 1][0] == \"lw\" and program[i - 1][1] in program[i][2]]`입니다. 메모리 조건은 `{op1, op2} <= {\"lw\", \"sw\"} and \"sw\" in (op1, op2)`로 확인할 수 있습니다.",
    ],
    solution: py`
def load_use(program):
    found = []
    for i in range(1, len(program)):
        op, rd, _ = program[i - 1]
        if op == "lw" and rd in program[i][2]:
            found.append(i)
    return found

def can_swap(first, second):
    op1, rd1, sources1 = first
    op2, rd2, sources2 = second
    if rd1 is not None and (rd1 in sources2 or rd1 == rd2):
        return False
    if rd2 is not None and rd2 in sources1:
        return False
    return not ("sw" in (op1, op2) and {op1, op2} <= {"lw", "sw"})

program = [
    ("lw", "t1", ["a0"]),
    ("lw", "t2", ["a0"]),
    ("add", "t3", ["t1", "t2"]),
    ("sw", None, ["t3", "a0"]),
    ("lw", "t4", ["a0"]),
    ("add", "t5", ["t1", "t4"]),
    ("sw", None, ["t5", "a0"]),
]
print(load_use(program))
print(can_swap(program[1], program[2]),
      can_swap(program[0], program[1]))
`,
  },
]);
