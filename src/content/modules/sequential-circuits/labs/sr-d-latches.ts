import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "단추의 떨림 제거하기",
    prompt: md`
기계식 단추는 누르는 순간 접점이 짧은 시간 동안 여러 번 붙었다 떨어집니다. 그래서 한 번 눌러도 신호는 1, 0, 1, 0, 1처럼 여러 번 바뀝니다. 접점이 두 개인 단추와 SR 래치를 사용하면 이 떨림을 없앨 수 있습니다.

- 단추를 누르면 접점이 \`S\` 쪽에 닿아 \`S\`가 1과 0을 반복하다가 1이 됩니다. 이때 \`R\`은 0입니다.
- 손을 떼면 접점이 \`R\` 쪽에 닿아 \`R\`이 1과 0을 반복하다가 1이 됩니다. 이때 \`S\`는 0입니다.

**1. \`sr_next(s, r, q)\`**: SR 래치의 다음 상태를 반환합니다. \`s\`와 \`r\`이 모두 1이면 \`ValueError\`를 발생시킵니다.

**2. \`debounce(s_wave, r_wave)\`**: 두 신호의 파형(같은 길이의 리스트)을 전달받아 구간마다의 \`Q\`를 리스트로 반환합니다. \`Q\`는 0에서 시작합니다.

| 신호 | 값 |
| --- | --- |
| \`s_wave\` | \`[0, 1, 0, 1, 1, 0, 0, 0, 0]\` |
| \`r_wave\` | \`[1, 0, 0, 0, 0, 0, 1, 0, 1]\` |
| 결과 | \`[0, 1, 1, 1, 1, 1, 0, 0, 0]\` |

\`S\`는 세 번 이상 바뀌지만 \`Q\`는 누를 때 한 번, 뗄 때 한 번만 바뀝니다.
`,
    starter: py`
def sr_next(s, r, q):
    # TODO: 두 입력이 모두 1이면 ValueError를 발생시키고,
    # 나머지 경우에는 다음 상태를 반환합니다.
    return s

def debounce(s_wave, r_wave):
    q = 0
    result = []
    for s, r in zip(s_wave, r_wave):
        # TODO: 상태를 갱신하고 기록합니다.
        result.append(s)
    return result

s_wave = [0, 1, 0, 1, 1, 0, 0, 0, 0]
r_wave = [1, 0, 0, 0, 0, 0, 1, 0, 1]
print(debounce(s_wave, r_wave))
`,
    tests: py`
@test("sr_next: 저장, 유지 동작")
def _():
    assert sr_next(1, 0, 0) == 1 and sr_next(1, 0, 1) == 1
    assert sr_next(0, 1, 0) == 0 and sr_next(0, 1, 1) == 0
    assert sr_next(0, 0, 1) == 1, "두 입력이 0이면 이전 값을 유지합니다"
    assert sr_next(0, 0, 0) == 0

@test("sr_next: 두 입력이 모두 1이면 ValueError")
def _():
    try:
        sr_next(1, 1, 0)
    except ValueError:
        pass
    else:
        assert False, "ValueError가 발생해야 합니다"

@test("debounce: 떨림이 있어도 한 번씩만 바뀐다")
def _():
    got = debounce([0, 1, 0, 1, 1, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 1, 0, 1])
    assert got == [0, 1, 1, 1, 1, 1, 0, 0, 0], f"결과: {got}"

@test("debounce: 단추를 두 번 누르면 네 번 바뀐다")
def _():
    s = [0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0]
    r = [1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1]
    got = debounce(s, r)
    changes = sum(a != b for a, b in zip(got, got[1:]))
    assert changes == 4, f"결과: {got}, 바뀐 횟수: {changes}"
`,
    hints: [
      "`sr_next`를 먼저 완성합니다. 네 가지 입력 조합을 표로 적고 각각 반환할 값을 정합니다. `debounce`는 구간마다 이 함수를 호출합니다.",
      "두 입력이 모두 0일 때 0을 반환하면 저장한 값이 사라집니다. 전달받은 `q`를 그대로 반환해야 합니다. `debounce`에서는 계산한 결과를 `q`에 다시 저장해야 다음 구간에서 사용할 수 있습니다.",
      "`if s and r: raise ValueError(\"S와 R은 함께 1일 수 없습니다.\")`, `return 1 if s else 0 if r else q`를 작성합니다. 반복 안에는 `q = sr_next(s, r, q)`와 `result.append(q)`를 작성합니다.",
    ],
    solution: py`
def sr_next(s, r, q):
    if s and r:
        raise ValueError("S와 R은 함께 1일 수 없습니다.")
    if s:
        return 1
    if r:
        return 0
    return q

def debounce(s_wave, r_wave):
    q = 0
    result = []
    for s, r in zip(s_wave, r_wave):
        q = sr_next(s, r, q)
        result.append(q)
    return result

s_wave = [0, 1, 0, 1, 1, 0, 0, 0, 0]
r_wave = [1, 0, 0, 0, 0, 0, 1, 0, 1]
print(debounce(s_wave, r_wave))
`,
  },
  {
    key: "ex2",
    title: "게이트로 D 래치 만들기",
    prompt: md`
NOR 두 개로 된 SR 래치 앞에 게이트를 추가해 D 래치를 만듭니다. 시작 코드의 \`settle(s, r, q)\`는 저장된 값 \`q\`에서 시작해 두 NOR의 출력이 더 바뀌지 않을 때까지 계산하고 새 \`q\`를 반환합니다. \`S\`와 \`R\`이 함께 1이면 오류가 발생합니다.

**1. \`d_latch(d, e, q)\`**: $S = D \cdot E$, $R = \overline{D} \cdot E$를 계산해 \`settle\`에 전달하고 결과를 반환합니다.

**2. \`latch_wave(d_wave, e_wave, q)\`**: 두 파형과 처음 상태를 전달받아 구간마다의 출력을 리스트로 반환합니다.

| \`d_wave\` | \`e_wave\` | 처음 상태 | 결과 |
| --- | --- | ---: | --- |
| \`[1, 0, 1, 1, 0, 0]\` | \`[1, 1, 0, 1, 0, 1]\` | 0 | \`[1, 0, 0, 1, 1, 0]\` |
`,
    starter: py`
def nor(a, b):
    return 1 - (a | b)

def settle(s, r, q):
    assert not (s and r), "S와 R이 함께 1이 되었습니다."
    nq = 1 - q
    for _ in range(4):
        q, nq = nor(r, nq), nor(s, q)
    return q

def d_latch(d, e, q):
    # TODO: S와 R을 계산해 settle에 전달합니다.
    return settle(0, 0, q)

def latch_wave(d_wave, e_wave, q):
    result = []
    # TODO: 구간마다 상태를 갱신하고 기록합니다.
    return result

print(latch_wave([1, 0, 1, 1, 0, 0], [1, 1, 0, 1, 0, 1], 0))
`,
    tests: py`
@test("d_latch: E가 1이면 D를 출력한다")
def _():
    for q in [0, 1]:
        for d in [0, 1]:
            assert d_latch(d, 1, q) == d, f"D={d}, E=1, 이전 상태 {q}의 결과: {d_latch(d, 1, q)}"

@test("d_latch: E가 0이면 이전 상태를 유지한다")
def _():
    for q in [0, 1]:
        for d in [0, 1]:
            assert d_latch(d, 0, q) == q, f"D={d}, E=0, 이전 상태 {q}의 결과: {d_latch(d, 0, q)}"

@test("latch_wave: 구간마다의 출력")
def _():
    got = latch_wave([1, 0, 1, 1, 0, 0], [1, 1, 0, 1, 0, 1], 0)
    assert got == [1, 0, 0, 1, 1, 0], f"결과: {got}"

@test("latch_wave: 처음 상태를 유지하는 경우")
def _():
    assert latch_wave([0, 0, 0], [0, 0, 0], 1) == [1, 1, 1]
    assert latch_wave([], [], 0) == []
`,
    hints: [
      "`D`와 `E`에서 `S`와 `R`을 만드는 두 식을 그대로 코드로 옮깁니다. `latch_wave`는 앞 실습의 `debounce`와 구조가 같습니다.",
      "$\\overline{D}$는 `1 - d`로 계산합니다. `R`에서 부정을 빠뜨리면 `S`와 `R`이 함께 1이 되어 오류가 발생합니다.",
      "`return settle(d & e, (1 - d) & e, q)`를 작성합니다. 파형은 `for d, e in zip(d_wave, e_wave):` 아래에서 `q = d_latch(d, e, q)`와 `result.append(q)`를 실행합니다.",
    ],
    solution: py`
def nor(a, b):
    return 1 - (a | b)

def settle(s, r, q):
    assert not (s and r), "S와 R이 함께 1이 되었습니다."
    nq = 1 - q
    for _ in range(4):
        q, nq = nor(r, nq), nor(s, q)
    return q

def d_latch(d, e, q):
    return settle(d & e, (1 - d) & e, q)

def latch_wave(d_wave, e_wave, q):
    result = []
    for d, e in zip(d_wave, e_wave):
        q = d_latch(d, e, q)
        result.append(q)
    return result

print(latch_wave([1, 0, 1, 1, 0, 0], [1, 1, 0, 1, 0, 1], 0))
`,
  },
]);
