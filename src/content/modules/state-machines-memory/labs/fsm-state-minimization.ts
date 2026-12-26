import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "분할로 상태 줄이기",
    prompt: md`
무어 기계의 상태표를 전달받아 동치인 상태를 합칩니다. 상태는 0부터 시작하는 번호이고, 입력은 0과 1입니다.

**1. \`partition(next_table, outputs)\`**: 상태마다 묶음의 번호를 담은 리스트를 반환합니다.

- \`next_table[s]\`는 \`(입력이 0일 때의 다음 상태, 입력이 1일 때의 다음 상태)\`이고 \`outputs[s]\`는 상태 \`s\`의 출력입니다.
- 묶음의 번호는 **상태 번호가 작은 순서로 처음 나온 묶음부터** 0, 1, 2로 붙입니다. 시작 코드의 \`number(keys)\`가 이 규칙으로 번호를 붙입니다.

**2. \`minimize(next_table, outputs)\`**: \`(줄인 상태표, 줄인 출력)\`을 반환합니다. 새 상태의 번호는 묶음의 번호입니다.

| 상태표와 출력 | \`partition\` | \`minimize\` |
| --- | --- | --- |
| 본문의 상태 여섯 개 | \`[0, 1, 2, 0, 1, 2]\` | \`([(0, 1), (1, 2), (2, 0)], [1, 0, 0])\` |
`,
    starter: py`
def number(keys):
    """같은 키에 같은 번호를 붙인다. 번호는 0부터 시작한다."""
    order = []
    for key in keys:
        if key not in order:
            order.append(key)
    return [order.index(key) for key in keys]

def partition(next_table, outputs):
    group = number(outputs)
    # TODO: 묶음의 수가 늘지 않을 때까지 나눕니다.
    return group

def minimize(next_table, outputs):
    group = partition(next_table, outputs)
    table, out = [], []
    # TODO: 묶음마다 상태 하나로 상태표와 출력을 만듭니다.
    return table, out

NEXT6 = [(s, (s + 1) % 6) for s in range(6)]
OUT6 = [1, 0, 0, 1, 0, 0]
print(partition(NEXT6, OUT6))
print(minimize(NEXT6, OUT6))
`,
    tests: py`
SIX = [(s, (s + 1) % 6) for s in range(6)]

@test("partition: 1의 개수가 3의 배수인지 확인하는 기계")
def _():
    got = partition(SIX, [1, 0, 0, 1, 0, 0])
    assert got == [0, 1, 2, 0, 1, 2], f"결과: {got}"

@test("partition: 여러 번 나누어야 하는 경우")
def _():
    chain = [(1, 0), (2, 0), (3, 0), (4, 0), (4, 0)]
    assert partition(chain, [0, 0, 0, 0, 1]) == [0, 1, 2, 3, 4], f"결과: {partition(chain, [0, 0, 0, 0, 1])}"
    assert partition(chain, [0, 0, 0, 0, 0]) == [0, 0, 0, 0, 0]

@test("minimize: 줄인 상태표와 출력")
def _():
    got = minimize(SIX, [1, 0, 0, 1, 0, 0])
    assert got == ([(0, 1), (1, 2), (2, 0)], [1, 0, 0]), f"결과: {got}"

@test("minimize: 원래 기계와 출력이 같다")
def _():
    # 최근 두 비트가 같으면 1을 출력하는 상태 일곱 개
    table = [(1, 2), (3, 4), (5, 6), (3, 4), (5, 6), (3, 4), (5, 6)]
    outputs = [0, 0, 0, 1, 0, 0, 1]
    small, out = minimize(table, outputs)
    assert len(small) == 5, f"줄인 상태의 수: {len(small)}"
    bits = [1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0]
    a = b = 0
    for x in bits:
        assert outputs[a] == out[b], "출력이 다른 클록이 있습니다"
        a, b = table[a][x], small[b][x]
`,
    hints: [
      "한 단계를 먼저 작성합니다. 상태마다 (현재 묶음, 입력 0의 다음 묶음, 입력 1의 다음 묶음)을 키로 만들고 `number`로 새 번호를 붙입니다.",
      "새 번호의 종류가 이전과 같으면 더 나누어지지 않은 것이므로 끝냅니다. 현재 묶음을 키에 넣지 않으면 앞에서 나눈 상태가 다시 합쳐질 수 있습니다. `minimize`에서는 다음 상태도 묶음의 번호로 바꾸어야 합니다.",
      "`new = number([(group[s], group[a], group[b]) for s, (a, b) in enumerate(next_table)])`를 만들고 `if len(set(new)) == len(set(group)): return group`으로 끝냅니다. `minimize`에서는 `for g in range(len(set(group))):`마다 `s = group.index(g)`를 구해 `(group[a], group[b])`와 `outputs[s]`를 추가합니다.",
    ],
    solution: py`
def number(keys):
    """같은 키에 같은 번호를 붙인다. 번호는 0부터 시작한다."""
    order = []
    for key in keys:
        if key not in order:
            order.append(key)
    return [order.index(key) for key in keys]

def partition(next_table, outputs):
    group = number(outputs)
    while True:
        new = number([(group[s], group[a], group[b])
                      for s, (a, b) in enumerate(next_table)])
        if len(set(new)) == len(set(group)):
            return group
        group = new

def minimize(next_table, outputs):
    group = partition(next_table, outputs)
    table, out = [], []
    for g in range(len(set(group))):
        s = group.index(g)
        a, b = next_table[s]
        table.append((group[a], group[b]))
        out.append(outputs[s])
    return table, out

NEXT6 = [(s, (s + 1) % 6) for s in range(6)]
OUT6 = [1, 0, 0, 1, 0, 0]
print(partition(NEXT6, OUT6))
print(minimize(NEXT6, OUT6))
`,
  },
  {
    key: "ex2",
    title: "두 상태를 구분하는 가장 짧은 입력 찾기",
    prompt: md`
두 상태가 동치가 아니면 출력이 달라지는 입력열이 있습니다. 그 가운데 가장 짧은 것을 찾습니다.

**\`distinguish(next_table, outputs, a, b)\`**

- 전달받는 값: 앞 실습과 같은 상태표와 출력, 비교할 두 상태
- 반환하는 값: 두 상태에서 각각 시작해 넣었을 때 **마지막 상태의 출력이 달라지는 가장 짧은 입력열**을 문자열로 반환합니다. 시작할 때 이미 출력이 다르면 \`""\`, 동치이면 \`None\`입니다.
- 길이가 같은 입력열이 여러 개이면 0을 먼저 확인한 것을 고릅니다.

상태의 쌍을 너비 우선 탐색으로 확인합니다. 큐에는 \`(상태1, 상태2, 지금까지의 입력열)\`을 넣습니다. 이미 확인한 쌍은 다시 넣지 않습니다. 상태의 쌍은 유한하므로 탐색은 반드시 끝납니다.

| 호출(본문의 상태 여섯 개) | 결과 | 설명 |
| --- | --- | --- |
| \`distinguish(NEXT6, OUT6, 0, 1)\` | \`""\` | 출력이 1과 0입니다 |
| \`distinguish(NEXT6, OUT6, 1, 2)\` | \`"1"\` | 다음 상태 2와 3의 출력이 다릅니다 |
| \`distinguish(NEXT6, OUT6, 0, 3)\` | \`None\` | 동치입니다 |
`,
    starter: py`
from collections import deque

def distinguish(next_table, outputs, a, b):
    queue = deque([(a, b, "")])
    seen = {(a, b)}
    while queue:
        p, q, text = queue.popleft()
        # TODO: 출력이 다르면 입력열을 반환합니다.
        # TODO: 입력 0과 1의 다음 쌍을 확인해 큐에 넣습니다.
    return None

NEXT6 = [(s, (s + 1) % 6) for s in range(6)]
OUT6 = [1, 0, 0, 1, 0, 0]
for pair in [(0, 1), (1, 2), (0, 3)]:
    print(pair, repr(distinguish(NEXT6, OUT6, *pair)))
`,
    tests: py`
SIX = [(s, (s + 1) % 6) for s in range(6)]
OUT = [1, 0, 0, 1, 0, 0]

@test("distinguish: 출력이 이미 다르면 빈 문자열이다")
def _():
    assert distinguish(SIX, OUT, 0, 1) == "", f"결과: {distinguish(SIX, OUT, 0, 1)!r}"

@test("distinguish: 가장 짧은 입력열을 찾는다")
def _():
    assert distinguish(SIX, OUT, 1, 2) == "1", f"결과: {distinguish(SIX, OUT, 1, 2)!r}"
    chain = [(1, 0), (2, 0), (3, 0), (4, 0), (4, 0)]
    assert distinguish(chain, [0, 0, 0, 0, 1], 0, 1) == "000", f"결과: {distinguish(chain, [0, 0, 0, 0, 1], 0, 1)!r}"

@test("distinguish: 동치인 상태는 None이다")
def _():
    assert distinguish(SIX, OUT, 0, 3) is None
    assert distinguish(SIX, OUT, 2, 5) is None
    assert distinguish(SIX, OUT, 4, 4) is None

@test("distinguish: 찾은 입력열을 넣으면 출력이 달라진다")
def _():
    table = [(1, 2), (3, 4), (5, 6), (3, 4), (5, 6), (3, 4), (5, 6)]
    outputs = [0, 0, 0, 1, 0, 0, 1]
    for a in range(7):
        for b in range(a):
            text = distinguish(table, outputs, a, b)
            if text is None:
                continue
            p, q = a, b
            for x in text:
                p, q = table[p][int(x)], table[q][int(x)]
            assert outputs[p] != outputs[q], f"상태 {a}, {b}에 {text!r}를 넣은 결과가 같습니다"
`,
    hints: [
      "큐에서 꺼낸 쌍의 출력을 먼저 비교합니다. 너비 우선 탐색은 짧은 입력열부터 확인하므로 처음 찾은 답이 가장 짧습니다.",
      "다음 쌍을 `seen`에 추가하지 않으면 같은 쌍을 끝없이 다시 확인합니다. 0을 먼저 넣어야 같은 길이에서 0으로 시작하는 입력열이 먼저 나옵니다.",
      "`if outputs[p] != outputs[q]: return text`를 작성합니다. 그다음 `for x in [0, 1]:` 안에서 `pair = (next_table[p][x], next_table[q][x])`를 구하고, `seen`에 없으면 추가한 뒤 `queue.append((*pair, text + str(x)))`를 실행합니다.",
    ],
    solution: py`
from collections import deque

def distinguish(next_table, outputs, a, b):
    queue = deque([(a, b, "")])
    seen = {(a, b)}
    while queue:
        p, q, text = queue.popleft()
        if outputs[p] != outputs[q]:
            return text
        for x in [0, 1]:
            pair = (next_table[p][x], next_table[q][x])
            if pair not in seen:
                seen.add(pair)
                queue.append((*pair, text + str(x)))
    return None

NEXT6 = [(s, (s + 1) % 6) for s in range(6)]
OUT6 = [1, 0, 0, 1, 0, 0]
for pair in [(0, 1), (1, 2), (0, 3)]:
    print(pair, repr(distinguish(NEXT6, OUT6, *pair)))
`,
  },
]);
