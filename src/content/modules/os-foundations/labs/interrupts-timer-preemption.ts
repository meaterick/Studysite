import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "타이머가 있을 때와 없을 때의 실행 기록",
    prompt: md`
여러 프로그램을 번갈아 실행하고 그 기록을 남기는 함수 \`run\`과, 기록에서 기다린 명령 수를 구하는 함수 \`waited_before\`를 완성합니다. 실제 명령을 실행하는 대신 명령의 이름을 순서대로 읽습니다.

\`programs\`는 \`{"A": ["a0", "a1", "a2"], "B": ["b0"]}\`처럼 프로그램의 이름과 명령의 목록을 연결해 저장한 값입니다. 이렇게 이름으로 값을 찾는 자료를 딕셔너리, 값을 순서대로 저장한 \`[ ]\` 자료를 리스트, 값 여러 개를 \`( )\`로 묶은 자료를 튜플이라 합니다.

**1. \`run(programs, quantum)\`**

- 전달받는 값: \`programs\`와, 한 번에 실행할 수 있는 최대 명령 수 \`quantum\`. \`quantum\`이 \`None\`이면 타이머가 없는 협력형입니다. \`None\`은 값이 없음을 나타냅니다.
- 반환하는 값: 실행 기록의 리스트. 기록 하나는 \`(이름, 이번에 실행한 명령의 리스트, 중단된 이유)\` 튜플입니다.

규칙은 다음과 같습니다.

1. 프로그램은 \`programs\`에 저장된 순서대로 실행 순서를 기다립니다.
2. 기다리는 프로그램 가운데 맨 앞의 것을 선택해, 지난번에 중단된 위치부터 명령을 하나씩 실행합니다.
3. 명령을 하나 실행할 때마다 다음 세 조건을 **위에서부터 차례로** 확인합니다. 처음 만족한 조건이 중단된 이유입니다. 만족한 조건이 없으면 다음 명령을 실행합니다.
   - 남은 명령이 없으면 \`"exit"\`입니다. 이 프로그램은 다시 실행하지 않습니다. 마지막 명령이 \`"yield"\`여도 이유는 \`"exit"\`입니다.
   - 방금 실행한 명령이 \`"yield"\`이면 \`"yield"\`입니다. 프로그램이 스스로 CPU를 양보한 것이므로, 기다리는 목록의 맨 뒤에 추가합니다.
   - \`quantum\`이 \`None\`이 아니고 이번에 실행한 명령이 \`quantum\`개이면 \`"timer"\`입니다. 기다리는 목록의 맨 뒤에 추가합니다.
4. 기다리는 프로그램이 없으면 기록을 반환합니다.

위의 \`programs\`로 \`run(programs, 2)\`를 호출한 결과는 다음과 같습니다.

\`\`\`text
[("A", ["a0", "a1"], "timer"), ("B", ["b0"], "exit"), ("A", ["a2"], "exit")]
\`\`\`

**2. \`waited_before(log, name)\`**

- 전달받는 값: \`run\`이 반환한 실행 기록 \`log\`와 프로그램의 이름 \`name\`
- 반환하는 값: \`name\`이 처음 실행되기 전까지 다른 프로그램이 실행한 명령 수의 합

위의 기록에서 B가 처음 실행되기 전에 A가 명령 2개를 실행했으므로 \`waited_before(log, "B")\`는 2입니다. A는 처음부터 실행되므로 \`waited_before(log, "A")\`는 0입니다.

시작 코드의 마지막 부분은 명령이 6개인 \`loop\`와 3개인 \`key\`를 \`quantum\`이 2일 때와 \`None\`일 때 각각 실행합니다. \`["x"] * 6\`은 \`"x"\`를 6개 저장한 리스트입니다. 함수를 완성한 뒤, 타이머가 있을 때와 없을 때 \`key\`가 기다린 명령 수를 비교하십시오.
`,
    starter: py`
def run(programs, quantum):
    ready = list(programs)  # 실행 순서를 기다리는 프로그램의 이름
    # 프로그램마다 다음에 실행할 명령의 번호
    pc = {name: 0 for name in programs}
    log = []
    # TODO: ready가 빌 때까지 맨 앞 프로그램을 실행하고, 중단될 때마다
    # log에 기록을 추가합니다.
    return log

def waited_before(log, name):
    # TODO: log를 앞에서부터 읽으며, name이 나오기 전까지
    # 실행한 명령 수를 더합니다.
    return 0

demo = {"loop": ["x"] * 6, "key": ["read", "yield", "draw"]}
for quantum in (2, None):
    log = run(demo, quantum)
    print("quantum =", quantum, "/ key가 기다린 명령 수:", waited_before(log, "key"))
    for entry in log:
        print("  ", entry)
`,
    tests: py`
@test("run: 할당 시간마다 번갈아 실행하고 중단된 위치부터 이어서 실행한다")
def _():
    log = run({"A": ["a0", "a1", "a2", "a3", "a4"], "B": ["b0", "b1", "b2"]}, 2)
    assert log == [
        ("A", ["a0", "a1"], "timer"),
        ("B", ["b0", "b1"], "timer"),
        ("A", ["a2", "a3"], "timer"),
        ("B", ["b2"], "exit"),
        ("A", ["a4"], "exit"),
    ], f"결과: {log}"

@test("run: yield를 실행하면 할당 시간이 남아도 중단한다")
def _():
    log = run({"A": ["a0", "yield", "a1"], "B": ["b0"]}, 10)
    assert log == [("A", ["a0", "yield"], "yield"), ("B", ["b0"], "exit"), ("A", ["a1"], "exit")], f"결과: {log}"

@test("run: quantum이 None이면 끝나거나 양보할 때까지 계속 실행한다")
def _():
    log = run({"loop": ["x"] * 100, "B": ["b0"]}, None)
    assert log == [("loop", ["x"] * 100, "exit"), ("B", ["b0"], "exit")]

@test("run: 마지막 명령을 실행했으면 이유는 exit다")
def _():
    assert run({"A": ["a0", "a1"]}, 2) == [("A", ["a0", "a1"], "exit")], "남은 명령이 없으므로 이유는 timer가 아니라 exit입니다"
    assert run({"A": ["yield"]}, 5) == [("A", ["yield"], "exit")]

@test("waited_before: 처음 실행되기 전까지 다른 프로그램이 실행한 명령 수를 구한다")
def _():
    programs = {"loop": ["x"] * 100, "B": ["b0"]}
    assert waited_before(run(programs, None), "B") == 100
    assert waited_before(run(programs, 4), "B") == 4
    assert waited_before(run(programs, 4), "loop") == 0
`,
    hints: [
      "반복문 안에 반복문을 하나 더 작성합니다. 바깥 반복은 `while ready:`로 시작하고, 맨 앞의 이름을 `ready.pop(0)`으로 읽습니다. 안쪽 반복은 `while True:`로 시작하고, 그 프로그램의 명령을 하나씩 실행하면서 세 조건을 확인합니다. 만족한 조건이 있으면 이유를 `reason`에 저장하고 `break`를 실행합니다. `break`는 자신이 속한 가장 안쪽의 반복을 끝내는 문장입니다. 안쪽 반복이 끝나면 기록을 추가하고, 이유가 `\"exit\"`가 아니면 이름을 `ready`의 맨 뒤에 추가합니다.",
      "틀리기 쉬운 점은 조건을 확인하는 순서와 시점입니다. 명령을 하나 실행하면 먼저 `pc[name] += 1`로 다음 위치를 저장합니다. 그다음 남은 명령이 없는지, 방금 명령이 `\"yield\"`인지, `quantum`개를 실행했는지 차례로 확인합니다. 남은 명령이 없는지는 `pc[name] == len(programs[name])`으로 확인합니다.",
      "세 조건은 `if`, `elif`, `elif`로 이어서 작성합니다. `elif`는 앞의 조건이 거짓일 때만 다음 조건을 확인합니다. 마지막 조건은 `quantum is not None and len(ran) == quantum`입니다. `ran`은 이번에 실행한 명령을 모은 리스트이며, 기록은 `log.append((name, ran, reason))`으로 추가합니다. `waited_before`에서는 `for who, ran, reason in log:`로 기록을 하나씩 읽습니다. `who == name`이면 `break`로 반복을 끝내고, 아니면 합계에 `len(ran)`을 더합니다.",
    ],
    solution: py`
def run(programs, quantum):
    ready = list(programs)
    pc = {name: 0 for name in programs}
    log = []
    while ready:
        name = ready.pop(0)
        code = programs[name]
        ran = []
        while True:
            instruction = code[pc[name]]
            pc[name] += 1
            ran.append(instruction)
            if pc[name] == len(code):
                reason = "exit"
            elif instruction == "yield":
                reason = "yield"
            elif quantum is not None and len(ran) == quantum:
                reason = "timer"
            else:
                continue
            break
        log.append((name, ran, reason))
        if reason != "exit":
            ready.append(name)
    return log

def waited_before(log, name):
    total = 0
    for who, ran, _ in log:
        if who == name:
            break
        total += len(ran)
    return total

demo = {"loop": ["x"] * 6, "key": ["read", "yield", "draw"]}
for quantum in (2, None):
    log = run(demo, quantum)
    print("quantum =", quantum, "/ key가 기다린 명령 수:", waited_before(log, "key"))
    for entry in log:
        print("  ", entry)
`,
  },
]);
