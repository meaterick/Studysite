import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "fork 프로그램의 출력 추적하기",
    prompt: md`
\`fork\`를 호출하는 프로그램을 모의 실행해 출력한 값과 전체 프로세스 수를 구하는 함수 \`trace(program)\`을 완성합니다.

**전달받는 값**: \`program\`은 문장의 리스트입니다. 문장 하나는 \`(누가, 동작, 값)\` 튜플입니다. 리스트는 값을 순서대로 저장한 자료이고, 튜플은 값 여러 개를 괄호로 묶은 자료입니다.

- **누가**: \`"all"\`이면 모든 프로세스가 실행합니다. \`"parent"\`이면 역할이 부모인 프로세스만, \`"child"\`이면 역할이 자식인 프로세스만 실행합니다.
- **동작**: \`"print"\`는 값을 출력하고, \`"fork"\`는 자식을 만들고, \`"exit"\`는 그 프로세스를 끝냅니다. \`"fork"\`와 \`"exit"\`의 값은 \`None\`(값이 없음)입니다.

**반환하는 값**: \`{"printed": [출력한 값, ...], "processes": 전체 프로세스 수}\`

**규칙**

1. 처음에는 프로세스가 하나이고 역할은 \`"parent"\`입니다. 첫 문장부터 실행합니다.
2. 프로세스가 \`"fork"\`를 실행하면 만들어진 자식의 역할은 \`"child"\`가 되고, 실행한 프로세스의 역할은 \`"parent"\`가 됩니다. 자식이었던 프로세스도 \`"fork"\`를 실행하면 역할이 \`"parent"\`로 바뀝니다.
3. 자식은 \`"fork"\`의 **다음 문장**부터 실행합니다.
4. 한 프로세스를 끝까지 실행한 다음, 만들어진 순서대로 다음 프로세스를 실행합니다. 실제 운영체제에서는 순서가 달라질 수 있지만, 결과를 하나로 정하려고 둔 규칙입니다.

**예**

\`\`\`text
[("all", "print", "시작"),
 ("all", "fork", None),
 ("child", "print", "자식"),
 ("all", "print", "끝")]
\`\`\`

처음 프로세스가 "시작"과 "끝"을 출력한 뒤, 자식이 "자식"과 "끝"을 출력합니다. 결과는 다음과 같습니다.

\`\`\`text
{"printed": ["시작", "끝", "자식", "끝"], "processes": 2}
\`\`\`
`,
    starter: py`
def trace(program):
    printed = []
    processes = 1
    waiting = [(0, "parent")]  # (다음에 실행할 문장 번호, 역할)
    while waiting:  # 실행할 프로세스가 남아 있는 동안 반복합니다.
        # 맨 앞의 프로세스를 읽고 목록에서 제거합니다.
        pc, role = waiting.pop(0)
        # TODO: pc번 문장부터 끝까지 실행합니다.
        #       fork를 실행하면 자식을 waiting에 추가하고, 자신의 역할을
        #       "parent"로 바꿉니다.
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

@test("trace: 역할에 맞는 문장만 실행하고 exit에서 끝낸다")
def _():
    got = trace([
        ("all", "fork", None),
        ("child", "print", "자식"),
        ("child", "exit", None),
        ("all", "print", "부모"),
    ])
    assert got == {"printed": ["부모", "자식"], "processes": 2}, f"결과: {got}"

@test("trace: fork를 세 번 이어서 실행하면 프로세스가 8개가 된다")
def _():
    got = trace([("all", "fork", None)] * 3 + [("all", "print", "x")])
    assert got == {"printed": ["x"] * 8, "processes": 8}, f"결과: {got}"

@test("trace: 두 번째 fork를 자식만 실행하면 프로세스가 3개가 된다")
def _():
    got = trace([("all", "fork", None), ("child", "fork", None), ("all", "print", "x")])
    assert got["processes"] == 3, f"결과: {got}"
    assert len(got["printed"]) == 3

@test("trace: fork(); if (fork()==0) fork();를 실행하면 프로세스가 6개가 된다")
def _():
    got = trace([("all", "fork", None), ("all", "fork", None), ("child", "fork", None)])
    assert got["processes"] == 6, f"결과: {got}"
`,
    hints: [
      "`waiting`에서 읽은 프로세스 하나를 끝까지 실행하는 안쪽 반복을 만듭니다. 안쪽 반복에서는 `pc`번 문장을 읽고, 자신의 역할이 실행할 문장인지 확인한 다음, 동작에 따라 처리합니다. 마지막 문장까지 실행하거나 `\"exit\"`를 실행하면 안쪽 반복이 끝납니다.",
      "틀리기 쉬운 점은 `pc`를 늘리는 시점입니다. 문장을 읽은 뒤 곧바로 `pc += 1`을 실행하면 `pc`가 다음 문장의 번호가 되므로, 자식이 시작할 위치로 그대로 쓸 수 있습니다. 역할이 맞지 않아 건너뛰는 문장에서도 `pc`는 늘어나야 합니다.",
      "안쪽 반복은 `while pc < len(program):`이고, 문장은 `who, action, value = program[pc]`로 읽습니다. `if who not in (\"all\", role): continue`는 역할이 맞지 않는 문장을 건너뜁니다. `\"fork\"`에서는 `waiting.append((pc, \"child\"))`, `role = \"parent\"`, `processes += 1`을 차례로 실행합니다. `\"exit\"`에서는 `break`로 안쪽 반복을 끝냅니다.",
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
    title: "프로세스 사건 기록에서 좀비와 고아 찾기",
    prompt: md`
프로세스가 만들어지고 끝나는 사건을 차례로 처리해, 마지막에 남은 프로세스의 표를 만드는 함수 \`process_table(events)\`를 완성합니다.

**전달받는 값**: \`events\`는 사건의 리스트입니다. 사건 하나는 다음 세 가지 가운데 하나입니다.

- \`("fork", 부모 PID, 자식 PID)\`: 부모가 자식을 만들었습니다.
- \`("exit", PID)\`: 그 프로세스가 끝났습니다.
- \`("wait", 부모 PID)\`: 부모가 \`wait\`를 호출했습니다.

**반환하는 값**: \`{PID: [부모 PID, 상태]}\` 형식의 표. 상태는 \`"running"\`(실행 중)이나 \`"zombie"\`(좀비)입니다. PID로 기록을 찾는 이런 자료를 딕셔너리라 합니다.

처음 표에는 PID 1과 그 자식인 PID 100이 \`"running"\` 상태로 들어 있습니다. PID 1은 부모가 없으므로 부모 PID를 0으로 적습니다.

**규칙**

1. \`"fork"\`이면 자식을 \`"running"\` 상태로 표에 추가합니다.
2. \`"exit"\`이면 그 프로세스의 상태를 \`"zombie"\`로 바꿉니다. 그 프로세스의 자식이 있으면 **모든 자식의 부모 PID를 1로 바꿉니다.**
3. \`"wait"\`이면 그 부모의 좀비 자식 가운데 PID가 가장 작은 하나를 표에서 지웁니다. 좀비 자식이 없으면 표를 바꾸지 않습니다.
4. PID 1은 자식이 끝날 때마다 종료 코드를 읽습니다. 따라서 사건을 하나 처리할 때마다 부모 PID가 1인 좀비를 표에서 모두 지웁니다.

**예**: PID 100이 200을 만든 뒤 어느 쪽이 먼저 끝나는지에 따라 결과가 다릅니다.

| 사건 | 결과 | 이유 |
| --- | --- | --- |
| \`[("fork", 100, 200), ("exit", 200)]\` | \`{1: [0, "running"], 100: [1, "running"], 200: [100, "zombie"]}\` | 부모인 100이 \`wait\`를 호출하지 않아 200이 좀비로 남습니다 |
| \`[("fork", 100, 200), ("exit", 100)]\` | \`{1: [0, "running"], 200: [1, "running"]}\` | 200의 부모가 1로 바뀌고, 끝난 100은 부모가 1이므로 지워집니다 |
`,
    starter: py`
def process_table(events):
    table = {1: [0, "running"], 100: [1, "running"]}
    for event in events:
        kind = event[0]
        # TODO: kind가 "fork", "exit", "wait"인 경우를 나누어
        # 규칙 1~3대로 처리합니다.

        # TODO: 규칙 4대로 부모 PID가 1인 좀비를 모두 지웁니다.
    return table

print(process_table([("fork", 100, 200), ("exit", 200)]))
print(process_table([("fork", 100, 200), ("exit", 100)]))
`,
    tests: py`
@test("exit: 부모가 wait를 호출할 때까지 좀비로 남는다")
def _():
    got = process_table([("fork", 100, 200), ("exit", 200)])
    assert got == {1: [0, "running"], 100: [1, "running"], 200: [100, "zombie"]}, f"결과: {got}"

@test("wait: PID가 가장 작은 좀비 자식 하나만 지운다")
def _():
    events = [("fork", 100, 201), ("fork", 100, 200), ("exit", 200), ("exit", 201), ("wait", 100)]
    assert process_table(events) == {1: [0, "running"], 100: [1, "running"], 201: [100, "zombie"]}
    assert process_table([("fork", 100, 200), ("wait", 100)]) == {1: [0, "running"], 100: [1, "running"], 200: [100, "running"]}, "실행 중인 자식은 지우면 안 됩니다"

@test("exit: 부모가 먼저 끝나면 자식의 부모 PID가 1로 바뀐다")
def _():
    got = process_table([("fork", 100, 200), ("exit", 100)])
    assert got == {1: [0, "running"], 200: [1, "running"]}, f"결과: {got}"

@test("exit: 부모 PID가 1로 바뀐 좀비는 곧바로 지워진다")
def _():
    got = process_table([("fork", 100, 200), ("fork", 100, 201), ("exit", 200), ("exit", 100)])
    assert got == {1: [0, "running"], 201: [1, "running"]}, f"100이 끝나면 좀비 200의 부모 PID가 1이 되므로 200도 지워야 합니다. 결과: {got}"
`,
    hints: [
      "사건의 종류인 `kind`에 따라 `if`, `elif`, `else`로 나누어 규칙 1~3을 처리합니다. 그다음 규칙 4를 처리하는 코드를 `for event in events:` 반복 안의 마지막에 작성합니다. 그러면 사건을 하나 처리할 때마다 부모 PID가 1인 좀비가 지워집니다.",
      "틀리기 쉬운 점은 두 가지입니다. 첫째, `\"exit\"`에서 기록을 바로 지우지 않고 상태만 `\"zombie\"`로 바꿉니다. 둘째, 딕셔너리를 반복해서 읽는 도중에 항목을 지우면 오류가 발생합니다. 지울 PID를 리스트에 먼저 모은 뒤, 그 리스트로 반복하면서 `del table[p]`로 지웁니다.",
      "`\"fork\"`에서는 `table[event[2]] = [event[1], \"running\"]`으로 자식을 추가합니다. `\"exit\"`에서는 `pid = event[1]`로 PID를 읽고 `table[pid][1] = \"zombie\"`로 상태를 바꿉니다. 이어서 `for row in table.values():`로 반복하면서 `row[0] == pid`이면 `row[0] = 1`로 바꿉니다. 지울 좀비는 `[p for p, row in table.items() if row == [1, \"zombie\"]]`로 모읍니다. `\"wait\"`에서는 이 식의 `1`을 `event[1]`로 바꾸어 후보를 모으고, 후보가 있으면 가장 작은 PID를 `min`으로 구해 지웁니다.",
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
