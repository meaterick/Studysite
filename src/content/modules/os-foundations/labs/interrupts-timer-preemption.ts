import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "타이머가 있을 때와 없을 때의 실행 기록",
    prompt: md`
프로그램을 명령 목록으로 나타내고 CPU를 번갈아 쓰게 하는 시뮬레이터를 만듭니다. \`programs\`는 \`{이름: [명령, ...]}\`이며 적힌 순서대로 줄을 섭니다.

1. \`run(programs, quantum)\`: 실행 기록을 \`(이름, 실행한 명령 리스트, 이유)\` 튜플의 리스트로 돌려줍니다. 줄의 맨 앞 프로그램을 꺼내 명령을 하나씩 실행하다가 다음 경우에 멈춥니다.
   - 남은 명령이 없으면 이유는 \`"exit"\`입니다. 이 프로그램은 줄에 다시 넣지 않습니다. 마지막 명령이 \`"yield"\`여도 \`"exit"\`입니다.
   - 방금 실행한 명령이 \`"yield"\`(스스로 양보)이면 이유는 \`"yield"\`입니다. 줄의 맨 뒤로 보냅니다.
   - 이번에 실행한 명령이 \`quantum\`개가 되면 이유는 \`"timer"\`입니다. 줄의 맨 뒤로 보냅니다.
   - \`quantum\`이 \`None\`이면 타이머가 없는 협력형이므로 \`"timer"\`로 멈추지 않습니다.
2. \`waited_before(log, name)\`: \`name\`이 처음 실행되기 전까지 다른 프로그램이 실행한 명령 수의 합을 돌려줍니다.

여러 조건을 동시에 만족하면 위에 적힌 순서대로 먼저 확인합니다.
`,
    starter: py`
def run(programs, quantum):
    ready = list(programs)               # 이름을 적힌 순서대로 줄 세웁니다
    pc = {name: 0 for name in programs}  # 저장해 둔 프로그램 카운터
    log = []
    # TODO: 줄이 빌 때까지 맨 앞 프로그램을 꺼내 실행하고 기록을 남깁니다.
    return log

def waited_before(log, name):
    # TODO: name이 처음 나오기 전까지 실행된 명령 수를 더합니다.
    return 0

demo = {"loop": ["x"] * 6, "key": ["read", "yield", "draw"]}
for quantum in (2, None):
    log = run(demo, quantum)
    print("quantum =", quantum, "/ key가 기다린 명령 수:", waited_before(log, "key"))
    for entry in log:
        print("  ", entry)
`,
    tests: py`
@test("run: 타이머마다 번갈아 실행하고 멈춘 자리부터 이어진다")
def _():
    log = run({"A": ["a0", "a1", "a2", "a3", "a4"], "B": ["b0", "b1", "b2"]}, 2)
    assert log == [
        ("A", ["a0", "a1"], "timer"),
        ("B", ["b0", "b1"], "timer"),
        ("A", ["a2", "a3"], "timer"),
        ("B", ["b2"], "exit"),
        ("A", ["a4"], "exit"),
    ], f"결과: {log}"

@test("run: yield를 실행하면 시간이 남아도 양보한다")
def _():
    log = run({"A": ["a0", "yield", "a1"], "B": ["b0"]}, 10)
    assert log == [("A", ["a0", "yield"], "yield"), ("B", ["b0"], "exit"), ("A", ["a1"], "exit")], f"결과: {log}"

@test("run: 타이머가 없으면 끝나거나 양보할 때까지 놓지 않는다")
def _():
    log = run({"loop": ["x"] * 100, "B": ["b0"]}, None)
    assert log == [("loop", ["x"] * 100, "exit"), ("B", ["b0"], "exit")]

@test("run: 마지막 명령까지 실행했으면 exit가 먼저다")
def _():
    assert run({"A": ["a0", "a1"]}, 2) == [("A", ["a0", "a1"], "exit")], "명령이 남지 않았으므로 timer가 아니라 exit입니다"
    assert run({"A": ["yield"]}, 5) == [("A", ["yield"], "exit")]

@test("waited_before: 처음 실행되기 전까지의 명령 수")
def _():
    programs = {"loop": ["x"] * 100, "B": ["b0"]}
    assert waited_before(run(programs, None), "B") == 100
    assert waited_before(run(programs, 4), "B") == 4
    assert waited_before(run(programs, 4), "loop") == 0
`,
    hints: [
      "바깥 반복은 `while ready:`이고, 안에서 `name = ready.pop(0)`으로 꺼낸 뒤 `ran = []`에 실행한 명령을 모읍니다.",
      "명령 하나를 실행할 때마다 `pc[name] += 1`을 하고, 곧바로 ① 남은 명령이 없는가 ② 방금 명령이 `\"yield\"`인가 ③ `quantum is not None and len(ran) == quantum`인가를 차례로 확인합니다.",
      "`waited_before`에서는 기록을 앞에서부터 보다가 이름이 `name`이면 멈추고, 아니면 `len(ran)`을 더합니다.",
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
