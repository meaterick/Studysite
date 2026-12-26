import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "최장 경로 찾기",
    prompt: md`
회로의 목록에서 각 신호가 확정되는 시각과 최장 경로를 구합니다. 회로는 \`(출력 이름, 종류, [입력 이름, …])\`의 리스트이고 입력에 가까운 게이트부터 적혀 있습니다. 목록에 없는 이름은 회로의 입력이며 0 ns에 확정됩니다.

**1. \`arrival_times(circuit)\`**: 게이트 출력의 이름과 확정 시각(ns)을 담은 딕셔너리를 반환합니다. 시각은 가장 늦은 입력의 시각에 게이트의 지연을 더한 값입니다.

**2. \`critical_path(circuit, output)\`**: 최장 경로를 입력부터 출력까지의 이름으로 담은 리스트를 반환합니다. 출력에서 시작해 가장 늦게 확정된 입력을 따라가며, 회로의 입력에 도착하면 끝냅니다. 늦은 입력이 여러 개이면 목록에서 앞에 적힌 것을 고릅니다.

전가산기의 결과는 다음과 같습니다.

| 호출 | 결과 |
| --- | --- |
| \`arrival_times(FULL_ADDER)\` | \`{"P": 3, "S": 6, "T": 5, "G": 2, "Cout": 7}\` |
| \`critical_path(FULL_ADDER, "Cout")\` | \`["A", "P", "T", "Cout"]\` |

\`times.get(name, 0)\`은 \`name\`이 있으면 그 값을, 없으면 0을 반환합니다.
`,
    starter: py`
DELAY = {"NOT": 1, "AND": 2, "OR": 2, "NAND": 1, "XOR": 3}

FULL_ADDER = [
    ("P", "XOR", ["A", "B"]),
    ("S", "XOR", ["P", "Cin"]),
    ("T", "AND", ["P", "Cin"]),
    ("G", "AND", ["A", "B"]),
    ("Cout", "OR", ["T", "G"]),
]

def arrival_times(circuit):
    times = {}
    for name, kind, inputs in circuit:
        # TODO: 가장 늦은 입력의 시각에 지연을 더합니다.
        times[name] = DELAY[kind]
    return times

def critical_path(circuit, output):
    times = arrival_times(circuit)
    gates = {name: inputs for name, kind, inputs in circuit}
    path = [output]
    # TODO: 회로의 입력에 도착할 때까지
    # 가장 늦은 입력을 앞에 추가합니다.
    return path

print(arrival_times(FULL_ADDER))
print(critical_path(FULL_ADDER, "Cout"))
`,
    tests: py`
MUX = [
    ("N", "NOT", ["S"]),
    ("X", "AND", ["D0", "N"]),
    ("Y", "AND", ["D1", "S"]),
    ("Z", "OR", ["X", "Y"]),
]

def ripple(n):
    gates = []
    for i in range(n):
        gates += [(f"p{i}", "XOR", [f"a{i}", f"b{i}"]), (f"t{i}", "AND", [f"p{i}", f"c{i}"]),
                  (f"g{i}", "AND", [f"a{i}", f"b{i}"]), (f"c{i + 1}", "OR", [f"t{i}", f"g{i}"])]
    return gates

@test("arrival_times: 전가산기의 신호마다 확정되는 시각")
def _():
    got = arrival_times(FULL_ADDER)
    assert got == {"P": 3, "S": 6, "T": 5, "G": 2, "Cout": 7}, f"결과: {got}"

@test("arrival_times: 리플 캐리 가산기는 비트마다 4 ns씩 늘어난다")
def _():
    for n, want in [(1, 7), (4, 19), (8, 35)]:
        got = arrival_times(ripple(n))[f"c{n}"]
        assert got == want, f"{n}비트의 결과: {got} ns"

@test("critical_path: 전가산기의 자리올림과 합")
def _():
    assert critical_path(FULL_ADDER, "Cout") == ["A", "P", "T", "Cout"], f"결과: {critical_path(FULL_ADDER, 'Cout')}"
    assert critical_path(FULL_ADDER, "S") == ["A", "P", "S"]

@test("critical_path: 멀티플렉서에서는 선택 입력을 부정하는 경로다")
def _():
    assert critical_path(MUX, "Z") == ["S", "N", "X", "Z"], f"결과: {critical_path(MUX, 'Z')}"
`,
    hints: [
      "첫 함수는 회로의 순서대로 한 번 반복하면 됩니다. 앞에 적힌 게이트의 시각은 이미 `times`에 있습니다. 둘째 함수는 출력에서 입력 방향으로 거꾸로 따라갑니다.",
      "회로의 입력은 `times`에 없으므로 `times.get(i, 0)`으로 0을 사용합니다. 경로를 따라갈 때는 현재 이름이 `gates`에 있는 동안 반복합니다. `max(목록, key=함수)`는 함수의 값이 가장 큰 원소를 찾고, 같으면 앞의 원소를 고릅니다.",
      "`times[name] = max(times.get(i, 0) for i in inputs) + DELAY[kind]`를 작성합니다. 경로는 `while path[0] in gates:` 아래에 `late = max(gates[path[0]], key=lambda i: times.get(i, 0))`와 `path.insert(0, late)`를 작성합니다.",
    ],
    solution: py`
DELAY = {"NOT": 1, "AND": 2, "OR": 2, "NAND": 1, "XOR": 3}

FULL_ADDER = [
    ("P", "XOR", ["A", "B"]),
    ("S", "XOR", ["P", "Cin"]),
    ("T", "AND", ["P", "Cin"]),
    ("G", "AND", ["A", "B"]),
    ("Cout", "OR", ["T", "G"]),
]

def arrival_times(circuit):
    times = {}
    for name, kind, inputs in circuit:
        times[name] = max(times.get(i, 0) for i in inputs) + DELAY[kind]
    return times

def critical_path(circuit, output):
    times = arrival_times(circuit)
    gates = {name: inputs for name, kind, inputs in circuit}
    path = [output]
    while path[0] in gates:
        late = max(gates[path[0]], key=lambda i: times.get(i, 0))
        path.insert(0, late)
    return path

print(arrival_times(FULL_ADDER))
print(critical_path(FULL_ADDER, "Cout"))
`,
  },
  {
    key: "ex2",
    title: "파형에서 글리치 찾기",
    prompt: md`
게이트의 지연을 반영해 파형을 계산하고 글리치의 길이를 구합니다. 파형은 1 ns마다의 값을 담은 리스트입니다.

**1. \`delayed(wave, d)\`**: 파형을 \`d\` ns만큼 늦춥니다. 시각 \`t\`의 값은 원래 파형의 \`t - d\` 시각의 값이고, \`t - d\`가 0보다 작으면 처음 값 \`wave[0]\`을 사용합니다. 처음 값이 오래전부터 유지되었다고 보기 때문입니다.

**2. \`output_wave(b, consensus)\`**: $A = C = 1$일 때 $Y = A \cdot \overline{B} + B \cdot C$의 파형을 반환합니다. \`b\`는 $B$의 파형입니다. \`consensus\`가 \`True\`이면 항상 1인 항 $A \cdot C$를 더합니다. NOT의 지연은 1 ns, AND와 OR의 지연은 2 ns입니다.

- $\overline{B}$: \`b\`를 1 ns 늦추고 부정합니다.
- 첫째 항: $\overline{B}$를 2 ns 늦춥니다. $A = 1$이므로 값은 그대로입니다.
- 둘째 항: \`b\`를 2 ns 늦춥니다. $C = 1$이므로 값은 그대로입니다.
- $Y$: 두 항의 OR를 2 ns 늦춥니다.

**3. \`glitch_length(wave)\`**: 파형에서 값이 0인 구간의 길이(ns)를 반환합니다. 1을 유지해야 하는 파형에 사용합니다.

| 호출 | 결과 |
| --- | --- |
| \`delayed([1, 1, 0, 0, 0], 2)\` | \`[1, 1, 1, 1, 0]\` |
| \`output_wave([1, 1, 0, 0, 0, 0, 0, 0, 0], False)\` | \`[1, 1, 1, 1, 1, 1, 0, 1, 1]\` |
`,
    starter: py`
def delayed(wave, d):
    # TODO: d만큼 늦춘 파형을 반환합니다.
    return list(wave)

def output_wave(b, consensus):
    not_b = [1 - v for v in delayed(b, 1)]
    first = delayed(not_b, 2)
    second = delayed(b, 2)
    # TODO: 항들을 OR로 연결하고 OR의 지연을 반영합니다.
    return first

def glitch_length(wave):
    # TODO: 값이 0인 시간의 길이를 구합니다.
    return 0

falling = [1, 1, 0, 0, 0, 0, 0, 0, 0]
for consensus in [False, True]:
    y = output_wave(falling, consensus)
    print(consensus, y, glitch_length(y), "ns")
`,
    tests: py`
@test("delayed: 처음 값을 유지하며 늦춘다")
def _():
    assert delayed([1, 1, 0, 0, 0], 2) == [1, 1, 1, 1, 0], f"결과: {delayed([1, 1, 0, 0, 0], 2)}"
    assert delayed([0, 1, 1, 0], 1) == [0, 0, 1, 1]
    assert delayed([0, 1, 0], 0) == [0, 1, 0]

@test("output_wave: B가 1에서 0으로 바뀌면 1 ns 동안 0이 된다")
def _():
    y = output_wave([1, 1, 0, 0, 0, 0, 0, 0, 0], False)
    assert y == [1, 1, 1, 1, 1, 1, 0, 1, 1], f"결과: {y}"
    assert glitch_length(y) == 1, f"길이: {glitch_length(y)}"

@test("output_wave: B가 0에서 1로 바뀌면 글리치가 없다")
def _():
    y = output_wave([0, 0, 1, 1, 1, 1, 1, 1, 1], False)
    assert glitch_length(y) == 0, f"결과: {y}"

@test("output_wave: 합의항을 더하면 글리치가 없어진다")
def _():
    y = output_wave([1, 1, 0, 0, 0, 0, 0, 0, 0], True)
    assert y == [1] * 9, f"결과: {y}"

@test("glitch_length: 0인 시각의 개수")
def _():
    assert glitch_length([1, 0, 0, 0, 1]) == 3 and glitch_length([1, 1]) == 0
`,
    hints: [
      "`delayed`를 완성하면 게이트의 지연을 모두 같은 방법으로 처리할 수 있습니다. `output_wave`에서는 먼저 지연이 없는 OR의 파형을 만들고 마지막에 2 ns를 늦춥니다.",
      "시각이 0보다 작아지는 경우는 `max(0, t - d)`로 처리합니다. 음수 위치를 그대로 사용하면 리스트의 뒤쪽 값을 읽게 됩니다. 합의항은 `consensus`가 참일 때 모든 시각에서 1입니다.",
      "`return [wave[max(0, t - d)] for t in range(len(wave))]`, `total = [x | y | int(consensus) for x, y in zip(first, second)]`, `return delayed(total, 2)`, `return wave.count(0)`을 차례로 작성합니다.",
    ],
    solution: py`
def delayed(wave, d):
    return [wave[max(0, t - d)] for t in range(len(wave))]

def output_wave(b, consensus):
    not_b = [1 - v for v in delayed(b, 1)]
    first = delayed(not_b, 2)
    second = delayed(b, 2)
    total = [x | y | int(consensus) for x, y in zip(first, second)]
    return delayed(total, 2)

def glitch_length(wave):
    return wave.count(0)

falling = [1, 1, 0, 0, 0, 0, 0, 0, 0]
for consensus in [False, True]:
    y = output_wave(falling, consensus)
    print(consensus, y, glitch_length(y), "ns")
`,
  },
]);
