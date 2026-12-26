import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "MESI 프로토콜 모의 실행",
    prompt: md`
한 블록에 대한 여러 코어의 접근을 MESI 규칙대로 처리합니다. \`states\`는 코어마다의 상태를 담은 리스트이며, 값은 \`"M"\`, \`"E"\`, \`"S"\`, \`"I"\` 가운데 하나입니다. \`op\`는 \`"읽기"\` 또는 \`"쓰기"\`입니다.

**1. \`access(states, core, op)\`**: \`states\`를 새 상태로 바꾸고, 버스에 보낸 요청을 반환합니다. 요청이 없으면 \`None\`입니다.

| 동작 | 이 코어의 상태 | 요청 | 이 코어의 새 상태 | 다른 코어의 복사본 |
| --- | :---: | --- | :---: | :---: |
| 읽기 | M, E, S | 없음 | 그대로 | 그대로 |
| 읽기 | I | \`"읽기"\` | 복사본이 있으면 S, 없으면 E | S |
| 쓰기 | M, E | 없음 | M | 없음 |
| 쓰기 | S | \`"무효화"\` | M | I |
| 쓰기 | I | \`"읽기와 무효화"\` | M | I |

I 상태인 다른 코어는 항상 I로 남습니다.

**2. \`replay(cores, log)\`**: 모든 상태를 I로 시작해 \`(코어, 동작)\` 튜플의 리스트 \`log\`를 차례로 처리합니다. \`(마지막 상태 리스트, 요청 횟수, 주기억장치에 쓴 횟수)\`를 반환합니다. 요청을 보낼 때 다른 코어가 M 상태이면 그 코어가 블록을 주기억장치에 한 번 씁니다.

예를 들어 두 코어의 기록 \`[(0, "읽기"), (1, "읽기"), (0, "쓰기"), (1, "읽기")]\`의 결과는 \`(["S", "S"], 4, 1)\`입니다.
`,
    starter: py`
def access(states, core, op):
    others = [i for i in range(len(states)) if i != core]
    # TODO: 표의 다섯 경우를 처리합니다.
    return None

def replay(cores, log):
    states = ["I"] * cores
    requests = written = 0
    # TODO: 접근하기 전에 다른 코어의 M 상태를 확인합니다.
    return states, requests, written

log = [(0, "읽기"), (1, "읽기"), (0, "쓰기"), (1, "읽기")]
print(replay(2, log))
`,
    tests: py`
@test("access: 처음 읽으면 E, 다른 복사본이 있으면 S")
def _():
    states = ["I", "I", "I"]
    got = access(states, 1, "읽기")
    assert (got, states) == ("읽기", ["I", "E", "I"]), f"첫 읽기의 결과: {got}, {states}"
    got = access(states, 2, "읽기")
    assert (got, states) == ("읽기", ["I", "S", "S"]), f"둘째 읽기의 결과: {got}, {states}"

@test("access: 적중한 읽기는 상태를 바꾸지 않는다")
def _():
    for state in "MES":
        states = [state, "I"]
        got = access(states, 0, "읽기")
        assert (got, states) == (None, [state, "I"]), f"{state} 상태의 결과: {got}, {states}"

@test("access: M과 E에서는 요청 없이 쓴다")
def _():
    for state in "ME":
        states = [state, "I"]
        got = access(states, 0, "쓰기")
        assert (got, states) == (None, ["M", "I"]), f"{state} 상태의 결과: {got}, {states}"

@test("access: S와 I에서 쓰면 다른 복사본을 무효로 만든다")
def _():
    states = ["S", "S", "I"]
    got = access(states, 0, "쓰기")
    assert (got, states) == ("무효화", ["M", "I", "I"]), f"S 상태의 결과: {got}, {states}"
    got = access(states, 2, "쓰기")
    assert (got, states) == ("읽기와 무효화", ["I", "I", "M"]), f"I 상태의 결과: {got}, {states}"

@test("replay: 요청과 주기억장치에 쓴 횟수")
def _():
    got = replay(2, [(0, "읽기"), (1, "읽기"), (0, "쓰기"), (1, "읽기")])
    assert tuple(got) == (["S", "S"], 4, 1), f"결과: {got}"
    got = replay(3, [(0, "쓰기")] * 10)
    assert tuple(got) == (["M", "I", "I"], 1, 0), f"한 코어만 쓸 때의 결과: {got}"
    got = replay(2, [(i % 2, "쓰기") for i in range(10)])
    assert tuple(got) == (["I", "M"], 10, 9), f"번갈아 쓸 때의 결과: {got}"

@test("replay: M이나 E인 복사본은 하나뿐이다")
def _():
    log = [((7 * i + i // 3) % 4, "쓰기" if i % 5 == 0 else "읽기") for i in range(200)]
    for end in range(1, len(log)):
        states = replay(4, log[:end])[0]
        valid = [s for s in states if s != "I"]
        assert not ({"M", "E"} & set(valid)) or len(valid) == 1, f"접근 {end}번 뒤의 상태: {states}"
`,
    hints: [
      "먼저 이 코어의 상태를 `own = states[core]`로 저장합니다. 읽기는 `own != \"I\"`이면 바로 `None`을 반환합니다. 쓰기는 `own`이 `\"M\"`이나 `\"E\"`이면 상태를 `\"M\"`으로 바꾸고 `None`을 반환합니다.",
      "읽기에 실패했을 때는 다른 코어의 상태를 바꾸기 전에 `shared = any(states[i] != \"I\" for i in others)`를 구해야 합니다. 그다음 I가 아닌 복사본을 S로 바꿉니다.",
      "`replay`에서는 `access`를 호출하기 전에 `dirty = any(states[i] == \"M\" for i in range(cores) if i != core)`를 구합니다. 반환한 요청이 `None`이 아닐 때 `requests`에 1을, `written`에 `dirty`를 더합니다.",
    ],
    solution: py`
def access(states, core, op):
    others = [i for i in range(len(states)) if i != core]
    own = states[core]
    if op == "읽기":
        if own != "I":
            return None
        shared = any(states[i] != "I" for i in others)
        for i in others:
            if states[i] != "I":
                states[i] = "S"
        states[core] = "S" if shared else "E"
        return "읽기"
    states[core] = "M"
    if own in ("M", "E"):
        return None
    for i in others:
        states[i] = "I"
    return "무효화" if own == "S" else "읽기와 무효화"

def replay(cores, log):
    states = ["I"] * cores
    requests = written = 0
    for core, op in log:
        dirty = any(states[i] == "M" for i in range(cores) if i != core)
        if access(states, core, op) is not None:
            requests += 1
            written += dirty
    return states, requests, written

log = [(0, "읽기"), (1, "읽기"), (0, "쓰기"), (1, "읽기")]
print(replay(2, log))
`,
  },
  {
    key: "ex2",
    title: "거짓 공유 찾기",
    prompt: md`
여러 코어의 접근 기록을 분석해 거짓 공유가 생기는 블록을 찾고, 변수를 다시 배치합니다. 기록 \`log\`는 \`(코어, 동작, 주소)\` 튜플의 리스트이고, 동작은 \`"읽기"\` 또는 \`"쓰기"\`입니다.

**1. \`classify(log, block)\`**: 접근한 블록마다 종류를 정해 \`{블록 번호: 종류}\` 딕셔너리로 반환합니다. 블록 번호는 주소를 \`block\`으로 나눈 몫입니다. 아래 표를 위에서부터 확인해 처음으로 맞는 종류를 사용합니다.

| 종류 | 조건 |
| --- | --- |
| \`"혼자 사용"\` | 한 코어만 접근한다 |
| \`"읽기만 공유"\` | 쓰기가 없다 |
| \`"실제 공유"\` | 둘 이상의 코어가 접근한 주소 가운데 쓰기가 있는 주소가 있다 |
| \`"거짓 공유"\` | 나머지 |

**2. \`separate(count, size, block)\`**: 크기가 \`size\`바이트인 변수 \`count\`개를 서로 다른 블록에 배치할 때, 변수마다의 시작 위치를 리스트로 반환합니다. 첫 변수는 0에서 시작하고, 변수는 항상 블록의 시작 위치에 놓습니다. 변수가 블록보다 크면 여러 블록을 사용합니다.

| 호출 | 결과 |
| --- | --- |
| \`classify([(0, "쓰기", 0), (1, "쓰기", 4)], 64)\` | \`{0: "거짓 공유"}\` |
| \`classify([(0, "쓰기", 0), (1, "읽기", 0)], 64)\` | \`{0: "실제 공유"}\` |
| \`separate(3, 4, 64)\` | \`[0, 64, 128]\` |
| \`separate(2, 100, 64)\` | \`[0, 128]\` |
`,
    starter: py`
def classify(log, block):
    kinds = {}
    # TODO: 블록마다 접근을 모은 뒤 표의 조건을 차례로 확인합니다.
    return kinds

def separate(count, size, block):
    # TODO: 변수 하나가 사용하는 블록의 수를 올림해 구합니다.
    return [size * i for i in range(count)]

log = [(core, "쓰기", 4 * core) for core in range(4)]
print(classify(log, 64))
places = separate(4, 4, 64)
print(places)
log = [(core, "쓰기", places[core]) for core in range(4)]
print(classify(log, 64))
`,
    tests: py`
@test("classify: 서로 다른 변수를 쓰면 거짓 공유다")
def _():
    got = classify([(0, "쓰기", 0), (1, "쓰기", 4)], 64)
    assert got == {0: "거짓 공유"}, f"결과: {got}"

@test("classify: 한 코어만 쓰고 다른 코어는 옆 변수를 읽어도 거짓 공유다")
def _():
    got = classify([(0, "쓰기", 128), (1, "읽기", 132), (1, "읽기", 136)], 64)
    assert got == {2: "거짓 공유"}, f"결과: {got}"

@test("classify: 같은 변수를 함께 사용하고 쓰기가 있으면 실제 공유다")
def _():
    got = classify([(0, "쓰기", 0), (1, "읽기", 0), (1, "쓰기", 8)], 64)
    assert got == {0: "실제 공유"}, f"결과: {got}"

@test("classify: 한 코어만 사용하거나 읽기만 하는 블록")
def _():
    log = [(0, "쓰기", 0), (0, "읽기", 4), (0, "읽기", 64), (1, "읽기", 64), (1, "쓰기", 130)]
    got = classify(log, 64)
    assert got == {0: "혼자 사용", 1: "읽기만 공유", 2: "혼자 사용"}, f"결과: {got}"

@test("separate: 변수마다 새 블록에서 시작한다")
def _():
    assert separate(3, 4, 64) == [0, 64, 128], f"결과: {separate(3, 4, 64)}"
    assert separate(2, 100, 64) == [0, 128], f"블록보다 큰 변수의 결과: {separate(2, 100, 64)}"
    assert separate(2, 64, 64) == [0, 64], f"블록과 크기가 같은 변수의 결과: {separate(2, 64, 64)}"

@test("separate: 다시 배치하면 거짓 공유가 사라진다")
def _():
    places = separate(4, 8, 64)
    got = classify([(core, "쓰기", places[core]) for core in range(4)], 64)
    assert set(got.values()) == {"혼자 사용"} and len(got) == 4, f"결과: {got}"
`,
    hints: [
      "먼저 `blocks.setdefault(address // block, []).append((core, op, address))`로 블록마다 접근을 모읍니다.",
      "블록 하나의 접근 목록에서 코어의 집합 `{c for c, _, _ in items}`와 쓰기가 있는지 `any(op == \"쓰기\" for _, op, _ in items)`를 구하면 처음 두 조건을 확인할 수 있습니다.",
      "실제 공유는 쓰기가 있는 주소마다 그 주소에 접근한 코어의 수를 셉니다. 둘 이상인 주소가 하나라도 있으면 실제 공유입니다. `separate`의 간격은 `(size + block - 1) // block * block`입니다.",
    ],
    solution: py`
def classify(log, block):
    blocks = {}
    for core, op, address in log:
        blocks.setdefault(address // block, []).append((core, op, address))
    kinds = {}
    for number, items in blocks.items():
        written = {address for _, op, address in items if op == "쓰기"}
        users = [{c for c, _, a in items if a == address}
                 for address in written]
        if len({c for c, _, _ in items}) == 1:
            kinds[number] = "혼자 사용"
        elif not written:
            kinds[number] = "읽기만 공유"
        elif any(len(cores) > 1 for cores in users):
            kinds[number] = "실제 공유"
        else:
            kinds[number] = "거짓 공유"
    return kinds

def separate(count, size, block):
    gap = (size + block - 1) // block * block
    return [gap * i for i in range(count)]

log = [(core, "쓰기", 4 * core) for core in range(4)]
print(classify(log, 64))
places = separate(4, 4, 64)
print(places)
log = [(core, "쓰기", places[core]) for core in range(4)]
print(classify(log, 64))
`,
  },
]);
