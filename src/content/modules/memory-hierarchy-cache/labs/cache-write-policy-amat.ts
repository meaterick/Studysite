import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "쓰기 정책에 따라 보내는 데이터의 양",
    prompt: md`
직접 사상 캐시에서 두 쓰기 정책이 아래 단계와 주고받는 워드의 수를 셉니다. 워드는 4바이트이고, 접근 기록 \`ops\`는 \`("읽기", 주소)\` 또는 \`("쓰기", 주소)\` 튜플의 리스트입니다. \`block\`은 블록의 크기(바이트), \`lines\`는 저장할 수 있는 블록의 수입니다.

두 함수는 모두 \`(가져온 워드의 수, 쓴 워드의 수)\` 튜플을 반환합니다.

**1. \`write_through(ops, block, lines)\`**: 즉시 쓰기와 쓰기 비할당을 사용합니다.

- 읽기에 실패하면 블록 전체를 가져와 저장합니다.
- 쓰기는 적중 여부와 관계없이 한 워드를 씁니다. 실패해도 블록을 가져오지 않습니다.

**2. \`write_back(ops, block, lines)\`**: 나중 쓰기와 쓰기 할당을 사용합니다.

- 읽기와 쓰기 모두 실패하면 블록 전체를 가져와 저장합니다.
- 쓰면 그 블록의 변경 비트를 1로 만듭니다.
- 변경된 블록을 버릴 때 블록 전체를 씁니다. 접근이 끝난 뒤에도 변경된 채로 남아 있는 블록을 모두 씁니다.

예를 들어 같은 주소에 100번 쓰는 기록은 블록이 16바이트일 때 \`write_through\`에서 \`(0, 100)\`, \`write_back\`에서 \`(4, 4)\`입니다.
`,
    starter: py`
def write_through(ops, block, lines):
    stored = [None] * lines   # 위치마다 저장된 블록 번호
    fetched = written = 0
    # TODO: 읽기에 실패하면 블록을 가져옵니다.
    # 쓰기는 항상 한 워드를 씁니다.
    return fetched, written

def write_back(ops, block, lines):
    stored = [None] * lines
    dirty = [False] * lines   # 위치마다의 변경 비트
    fetched = written = 0
    # TODO: 실패하면 변경된 블록을 쓴 뒤 새 블록을 가져옵니다.
    return fetched, written

same = [("쓰기", 0x1000)] * 100
array = [("쓰기", 0x1000 + 4 * i) for i in range(100)]
sparse = [("쓰기", 0x1000 + 16 * i) for i in range(100)]
for ops in [same, array, sparse]:
    print(write_through(ops, 16, 8), write_back(ops, 16, 8))
`,
    tests: py`
@test("write_through: 쓰기마다 한 워드를 쓴다")
def _():
    got = write_through([("쓰기", 0x1000)] * 100, 16, 8)
    assert got == (0, 100), f"결과: {got}"

@test("write_through: 읽기에 실패하면 블록을 가져온다")
def _():
    ops = [("읽기", 0), ("읽기", 4), ("쓰기", 8), ("읽기", 128), ("읽기", 0)]
    got = write_through(ops, 16, 8)
    assert got == (12, 1), f"결과: {got}"

@test("write_through: 쓰기에 실패해도 블록을 저장하지 않는다")
def _():
    got = write_through([("쓰기", 0), ("읽기", 0), ("쓰기", 0)], 16, 8)
    assert got == (4, 2), f"결과: {got}"

@test("write_back: 같은 블록에 여러 번 써도 한 번만 보낸다")
def _():
    got = write_back([("쓰기", 0x1000)] * 100, 16, 8)
    assert got == (4, 4), f"결과: {got}"
    got = write_back([("쓰기", 0x1000 + 4 * i) for i in range(100)], 16, 8)
    assert got == (100, 100), f"배열에 차례로 쓴 결과: {got}"

@test("write_back: 변경되지 않은 블록은 쓰지 않고 버린다")
def _():
    got = write_back([("읽기", 0), ("읽기", 128), ("읽기", 0)], 16, 8)
    assert got == (12, 0), f"읽기만 한 결과: {got}"
    got = write_back([("쓰기", 0), ("읽기", 128), ("읽기", 0), ("읽기", 128)], 16, 8)
    assert got == (16, 4), f"한 번 쓴 결과: {got}"

@test("write_back: 워드 하나만 바꾸어도 블록 전체를 쓴다")
def _():
    got = write_back([("쓰기", 0x1000 + 16 * i) for i in range(100)], 16, 8)
    assert got == (400, 400), f"결과: {got}"
`,
    hints: [
      "블록 번호는 `address // block`, 위치는 `블록 번호 % lines`입니다. 블록 하나는 `block // 4`워드입니다.",
      "`write_back`에서 실패했을 때는 먼저 `dirty[i]`를 확인해 이전 블록을 쓰고, 그다음에 새 블록을 저장하면서 변경 비트를 `False`로 바꿉니다. 쓰기이면 마지막에 `True`로 만듭니다.",
      "반복이 끝나면 `written += sum(dirty) * (block // 4)`로 남은 블록을 씁니다. `True`는 1로 더해집니다.",
    ],
    solution: py`
def write_through(ops, block, lines):
    stored = [None] * lines   # 위치마다 저장된 블록 번호
    fetched = written = 0
    for kind, address in ops:
        number = address // block
        i = number % lines
        if kind == "쓰기":
            written += 1
        elif stored[i] != number:
            stored[i] = number
            fetched += block // 4
    return fetched, written

def write_back(ops, block, lines):
    stored = [None] * lines
    dirty = [False] * lines   # 위치마다의 변경 비트
    fetched = written = 0
    for kind, address in ops:
        number = address // block
        i = number % lines
        if stored[i] != number:
            if dirty[i]:
                written += block // 4
            stored[i], dirty[i] = number, False
            fetched += block // 4
        if kind == "쓰기":
            dirty[i] = True
    written += sum(dirty) * (block // 4)
    return fetched, written

same = [("쓰기", 0x1000)] * 100
array = [("쓰기", 0x1000 + 4 * i) for i in range(100)]
sparse = [("쓰기", 0x1000 + 16 * i) for i in range(100)]
for ops in [same, array, sparse]:
    print(write_through(ops, 16, 8), write_back(ops, 16, 8))
`,
  },
  {
    key: "ex2",
    title: "평균 접근 시간으로 캐시 고르기",
    prompt: md`
여러 단계의 캐시에서 평균 메모리 접근 시간과 CPI를 구하고, 실행 시간이 가장 짧은 설계를 고릅니다. 시간의 단위는 클록입니다.

**1. \`amat(levels, memory)\`**: 평균 메모리 접근 시간을 반환합니다. \`levels\`는 1차 캐시부터 차례로 \`(적중 시간, 지역 실패율)\` 튜플을 담은 리스트이고, \`memory\`는 주기억장치의 접근 시간입니다. 캐시가 없으면 \`memory\`를 반환합니다.

**2. \`cpi(base, accesses, levels, memory)\`**: 메모리 정지를 포함한 CPI를 반환합니다. \`base\`는 기본 CPI, \`accesses\`는 명령어 하나당 평균 접근 수입니다. 1차 캐시의 적중 시간은 기본 CPI에 포함되어 있으므로, 평균 접근 시간에서 1차 캐시의 적중 시간을 뺀 값만 정지로 더합니다.

**3. \`best_design(designs, base, accesses, memory_ns)\`**: 명령어 하나의 평균 실행 시간이 가장 짧은 설계의 이름을 반환합니다. \`designs\`는 \`{이름: (클록 주기(ns), levels)}\` 딕셔너리입니다. 주기억장치의 접근 시간 \`memory_ns\`는 ns 단위로 주어지므로 설계마다 클록 수로 바꾸어 계산합니다.

| 호출 | 결과 |
| --- | --- |
| \`amat([(1, 0.05)], 100)\` | 6.0 |
| \`amat([(1, 0.05), (10, 0.2)], 100)\` | 2.5 |
| \`cpi(1, 1.3, [(1, 0.02)], 100)\` | 3.6 |
`,
    starter: py`
def amat(levels, memory):
    # TODO: 주기억장치에 가까운 단계부터 차례로 평균을 구합니다.
    return 0

def cpi(base, accesses, levels, memory):
    # TODO: 1차 캐시의 적중 시간을 뺀 나머지를 정지로 더합니다.
    return base

def best_design(designs, base, accesses, memory_ns):
    # TODO: 설계마다 CPI와 클록 주기를 곱해 비교합니다.
    return ""

DESIGNS = {
    "작은 1차 캐시": (0.5, [(1, 0.05)]),
    "큰 1차 캐시": (0.6, [(1, 0.03)]),
    "2차 캐시 추가": (0.5, [(1, 0.05), (10, 0.2)]),
}
print(amat([(1, 0.05)], 100),
      amat([(1, 0.05), (10, 0.2)], 100))
print(best_design(DESIGNS, 1, 1.3, 50))
`,
    tests: py`
@test("amat: 캐시의 단계마다 계산한다")
def _():
    assert approx(amat([(1, 0.05)], 100), 6, 1e-9), f"1단계의 결과: {amat([(1, 0.05)], 100)}"
    got = amat([(1, 0.05), (10, 0.2)], 100)
    assert approx(got, 2.5, 1e-9), f"2단계의 결과: {got}"
    got = amat([(1, 0.1), (10, 0.5), (40, 0.25)], 200)
    assert approx(got, 6.5, 1e-9), f"3단계의 결과: {got}"

@test("amat: 캐시가 없으면 주기억장치의 접근 시간이다")
def _():
    assert amat([], 80) == 80, f"결과: {amat([], 80)}"

@test("cpi: 1차 캐시의 적중 시간은 더하지 않는다")
def _():
    got = cpi(1, 1.3, [(1, 0.02)], 100)
    assert approx(got, 3.6, 1e-9), f"결과: {got}"
    got = cpi(1.5, 1, [(2, 0)], 100)
    assert approx(got, 1.5, 1e-9), f"실패가 없을 때의 결과: {got}"

@test("best_design: 2차 캐시가 있는 설계")
def _():
    got = best_design(DESIGNS, 1, 1.3, 50)
    assert got == "2차 캐시 추가", f"결과: {got}"

@test("best_design: 클록 주기가 짧아도 실패율이 높으면 느릴 수 있다")
def _():
    two = {"빠른 클록": (0.4, [(1, 0.10)]), "낮은 실패율": (0.5, [(1, 0.02)])}
    got = best_design(two, 1, 1, 40)
    assert got == "낮은 실패율", f"결과: {got}"
    got = best_design(two, 1, 0.01, 40)
    assert got == "빠른 클록", f"메모리에 거의 접근하지 않을 때의 결과: {got}"
`,
    hints: [
      "마지막 단계의 실패 손실은 `memory`이고, 그 앞 단계의 실패 손실은 바로 뒤 단계의 평균 접근 시간입니다. 뒤에서부터 계산하면 반복문 하나로 충분합니다.",
      "`amat`에서는 `time = memory`로 시작해 `for hit, miss in reversed(levels): time = hit + miss * time`을 실행합니다.",
      "`cpi`는 `base + accesses * (amat(levels, memory) - levels[0][0])`입니다. `best_design`에서는 `memory_ns / clock`으로 클록 수를 구하고, `clock * cpi(...)`가 가장 작은 이름을 `min(designs, key=함수)`로 고릅니다.",
    ],
    solution: py`
def amat(levels, memory):
    time = memory
    for hit, miss in reversed(levels):
        time = hit + miss * time
    return time

def cpi(base, accesses, levels, memory):
    return base + accesses * (amat(levels, memory) - levels[0][0])

def best_design(designs, base, accesses, memory_ns):
    def time(name):
        clock, levels = designs[name]
        return clock * cpi(base, accesses, levels, memory_ns / clock)
    return min(designs, key=time)

DESIGNS = {
    "작은 1차 캐시": (0.5, [(1, 0.05)]),
    "큰 1차 캐시": (0.6, [(1, 0.03)]),
    "2차 캐시 추가": (0.5, [(1, 0.05), (10, 0.2)]),
}
print(amat([(1, 0.05)], 100),
      amat([(1, 0.05), (10, 0.2)], 100))
print(best_design(DESIGNS, 1, 1.3, 50))
`,
  },
]);
