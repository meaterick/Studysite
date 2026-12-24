import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "fork 프로그램의 출력 추적하기",
    prompt: md`
\`fork\`를 쓰는 프로그램을 문장 목록으로 나타냅니다. 문장은 \`(누가, 동작, 값)\` 튜플입니다.

- **누가**: \`"all"\`이면 모든 프로세스가, \`"parent"\`이면 역할이 부모인 프로세스만, \`"child"\`이면 역할이 자식인 프로세스만 실행합니다. 역할은 **그 프로세스에서 마지막으로 실행된 fork**가 정합니다. 처음 프로세스의 역할은 \`"parent"\`입니다.
- **동작**: \`"print"\`는 값을 출력하고, \`"fork"\`는 자식을 만들고, \`"exit"\`는 그 프로세스를 끝냅니다.

\`trace(program)\`을 완성해 \`{"printed": [출력한 값, ...], "processes": 전체 프로세스 수}\`를 돌려줍니다. 실행 순서는 다음과 같이 정합니다. 한 프로세스가 끝까지 실행된 다음, 만들어진 순서대로 다음 프로세스가 실행됩니다. 자식은 \`fork\` **다음 문장**부터 실행합니다.
`,
    starter: py`
def trace(program):
    printed = []
    processes = 1
    waiting = [(0, "parent")]     # (다음에 실행할 문장 번호, 역할)
    while waiting:
        pc, role = waiting.pop(0)
        # TODO: pc번 문장부터 끝까지 실행합니다.
        #       fork를 만나면 자식을 waiting에 넣고, 자기 역할은 "parent"가 됩니다.
        pass
    return {"printed": printed, "processes": processes}

print(trace([
    ("all", "print", "시작"),
    ("all", "fork", None),
    ("child", "print", "자식"),
    ("child", "exit", None),
    ("all", "print", "부모"),
]))
`,
    tests: py`
@test("trace: 자식은 fork 다음 문장부터 실행한다")
def _():
    got = trace([("all", "print", "시작"), ("all", "fork", None), ("all", "print", "끝")])
    assert got == {"printed": ["시작", "끝", "끝"], "processes": 2}, f"'시작'은 한 번만 출력되어야 합니다. 결과: {got}"

@test("trace: 역할에 따라 다른 문장을 실행하고 exit로 끝낸다")
def _():
    got = trace([
        ("all", "fork", None),
        ("child", "print", "자식"),
        ("child", "exit", None),
        ("all", "print", "부모"),
    ])
    assert got == {"printed": ["부모", "자식"], "processes": 2}, f"결과: {got}"

@test("trace: 연달아 부른 fork는 두 배씩 늘어난다")
def _():
    got = trace([("all", "fork", None)] * 3 + [("all", "print", "x")])
    assert got == {"printed": ["x"] * 8, "processes": 8}, f"결과: {got}"

@test("trace: 자식만 fork하면 셋이다")
def _():
    got = trace([("all", "fork", None), ("child", "fork", None), ("all", "print", "x")])
    assert got["processes"] == 3, f"결과: {got}"
    assert len(got["printed"]) == 3

@test("trace: fork(); if (fork()==0) fork(); 는 6개")
def _():
    got = trace([("all", "fork", None), ("all", "fork", None), ("child", "fork", None)])
    assert got["processes"] == 6, f"결과: {got}"
`,
    hints: [
      "안쪽 반복은 `while pc < len(program):`으로 만들고, 문장을 꺼낸 뒤 곧바로 `pc += 1`을 합니다. 그러면 자식이 시작할 위치가 그대로 `pc`가 됩니다.",
      "`if who not in (\"all\", role): continue`로 자기 역할이 아닌 문장을 건너뜁니다.",
      "`fork`에서는 `waiting.append((pc, \"child\"))`로 자식을 넣고 `role = \"parent\"`, `processes += 1`을 합니다. `exit`에서는 `break`로 안쪽 반복을 끝냅니다.",
    ],
    solution: py`
def trace(program):
    printed = []
    processes = 1
    waiting = [(0, "parent")]
    while waiting:
        pc, role = waiting.pop(0)
        while pc < len(program):
            who, action, value = program[pc]
            pc += 1
            if who not in ("all", role):
                continue
            if action == "print":
                printed.append(value)
            elif action == "fork":
                waiting.append((pc, "child"))
                role = "parent"
                processes += 1
            else:
                break
    return {"printed": printed, "processes": processes}

print(trace([
    ("all", "print", "시작"),
    ("all", "fork", None),
    ("child", "print", "자식"),
    ("child", "exit", None),
    ("all", "print", "부모"),
]))
`,
  },
  {
    key: "ex2",
    title: "사건 기록에서 좀비와 고아 찾기",
    prompt: md`
프로세스 사건 기록을 차례로 처리해 마지막에 남은 프로세스 표를 만드는 \`process_table(events)\`를 완성합니다. 처음에는 PID 1과, 그 자식인 PID 100이 실행 중입니다. 표는 \`{PID: [부모 PID, 상태]}\`이고 상태는 \`"running"\`이나 \`"zombie"\`입니다.

- \`("fork", 부모, 자식)\`: 실행 중인 자식을 표에 넣습니다.
- \`("exit", 번호)\`: 그 프로세스가 끝나 좀비가 됩니다. **그 프로세스의 자식들은 부모가 PID 1로 바뀝니다.**
- \`("wait", 부모)\`: 그 부모의 좀비 자식 가운데 PID가 가장 작은 하나를 표에서 지웁니다. 좀비 자식이 없으면 아무 일도 하지 않습니다.
- PID 1은 언제나 \`wait\`를 부르고 있습니다. 부모가 PID 1인 좀비는 **곧바로** 표에서 사라집니다.
`,
    starter: py`
def process_table(events):
    table = {1: [0, "running"], 100: [1, "running"]}
    for event in events:
        kind = event[0]
        # TODO: fork, exit, wait를 규칙대로 처리합니다.

        # TODO: 부모가 PID 1인 좀비를 지웁니다.
    return table

print(process_table([("fork", 100, 200), ("exit", 200)]))
print(process_table([("fork", 100, 200), ("exit", 100)]))
`,
    tests: py`
@test("exit: 부모가 wait를 부르기 전까지 좀비로 남는다")
def _():
    got = process_table([("fork", 100, 200), ("exit", 200)])
    assert got == {1: [0, "running"], 100: [1, "running"], 200: [100, "zombie"]}, f"결과: {got}"

@test("wait: PID가 가장 작은 좀비 하나만 거둔다")
def _():
    events = [("fork", 100, 201), ("fork", 100, 200), ("exit", 200), ("exit", 201), ("wait", 100)]
    assert process_table(events) == {1: [0, "running"], 100: [1, "running"], 201: [100, "zombie"]}
    assert process_table([("fork", 100, 200), ("wait", 100)]) == {1: [0, "running"], 100: [1, "running"], 200: [100, "running"]}, "실행 중인 자식은 지우면 안 됩니다"

@test("exit: 부모가 먼저 끝나면 자식의 부모가 1이 된다")
def _():
    got = process_table([("fork", 100, 200), ("exit", 100)])
    assert got == {1: [0, "running"], 200: [1, "running"]}, f"결과: {got}"

@test("PID 1이 물려받은 좀비는 곧바로 사라진다")
def _():
    got = process_table([("fork", 100, 200), ("fork", 100, 201), ("exit", 200), ("exit", 100)])
    assert got == {1: [0, "running"], 201: [1, "running"]}, f"부모가 끝나면 좀비 200도 정리됩니다. 결과: {got}"
`,
    hints: [
      "`exit`에서는 `table[pid][1] = \"zombie\"`로 바꾸고, `for row in table.values(): if row[0] == pid: row[0] = 1`로 자식의 부모를 바꿉니다.",
      "`wait`에서는 `zombies = sorted(p for p, (parent, state) in table.items() if parent == event[1] and state == \"zombie\")`로 후보를 구하고, 비어 있지 않을 때 첫 번째를 지웁니다.",
      "반복하면서 딕셔너리를 바로 지우면 오류가 납니다. 사건을 처리한 뒤 `for p in [p for p, row in table.items() if row == [1, \"zombie\"]]: del table[p]`처럼 지울 번호를 먼저 모읍니다.",
    ],
    solution: py`
def process_table(events):
    table = {1: [0, "running"], 100: [1, "running"]}
    for event in events:
        kind = event[0]
        if kind == "fork":
            table[event[2]] = [event[1], "running"]
        elif kind == "exit":
            pid = event[1]
            table[pid][1] = "zombie"
            for row in table.values():
                if row[0] == pid:
                    row[0] = 1
        else:
            zombies = sorted(p for p, (parent, state) in table.items() if parent == event[1] and state == "zombie")
            if zombies:
                del table[zombies[0]]
        for p in [p for p, row in table.items() if row == [1, "zombie"]]:
            del table[p]
    return table

print(process_table([("fork", 100, 200), ("exit", 200)]))
print(process_table([("fork", 100, 200), ("exit", 100)]))
`,
  },
]);
