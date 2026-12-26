import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "자판기의 상태표 작성하기",
    prompt: md`
1,500원짜리 음료를 파는 자판기를 상태 기계로 만듭니다. 500원 동전과 1,000원 지폐만 받습니다. 상태는 지금까지 받은 금액이며 0, 500, 1000 가운데 하나입니다. 1,500원 이상이 되면 음료를 내보내고, 남는 금액을 거스름돈으로 내보낸 뒤 상태 0으로 돌아갑니다.

**1. \`TABLE\`**: 상태표를 완성합니다. 키는 \`(현재 상태, 넣은 금액)\`이고 값은 \`(다음 상태, 음료, 거스름돈)\`입니다. 음료는 나오면 1, 나오지 않으면 0입니다. 모든 상태에서 두 가지 입력을 모두 정해야 하므로 항목은 여섯 개입니다.

**2. \`run(inputs)\`**: 넣은 금액을 차례로 담은 리스트를 전달받아 상태 0에서부터 실행하고, \`(나온 음료의 수, 거스름돈의 합계, 마지막 상태)\`를 반환합니다. \`if\`로 금액을 계산하지 않고 \`TABLE\`에서 값을 찾아 사용합니다.

| 넣은 금액 | 결과 |
| --- | --- |
| \`[500, 500, 500]\` | \`(1, 0, 0)\` |
| \`[1000, 1000]\` | \`(1, 500, 0)\` |
| \`[1000, 500, 500]\` | \`(1, 0, 500)\` |
`,
    starter: py`
TABLE = {
    (0, 500): (500, 0, 0),
    (0, 1000): (1000, 0, 0),
    # TODO: 나머지 네 항목을 작성합니다.
}

def run(inputs):
    state, drinks, change = 0, 0, 0
    for money in inputs:
        # TODO: TABLE에서 다음 상태와 출력을 찾아 갱신합니다.
        pass
    return drinks, change, state

print(run([500, 500, 500]))
print(run([1000, 1000]))
print(run([1000, 500, 500]))
`,
    tests: py`
@test("TABLE: 여섯 가지 전이를 모두 정한다")
def _():
    want = {(s, m) for s in [0, 500, 1000] for m in [500, 1000]}
    assert set(TABLE) == want, f"빠진 항목: {sorted(want - set(TABLE))}"

@test("TABLE: 받은 금액이 음료, 거스름돈, 다음 상태의 합과 같다")
def _():
    for (state, money), (following, drink, change) in TABLE.items():
        assert following in (0, 500, 1000), f"{(state, money)}의 다음 상태: {following}"
        assert state + money == drink * 1500 + change + following, f"{(state, money)}의 결과: {(following, drink, change)}"
        assert drink == (1 if state + money >= 1500 else 0), f"{(state, money)}의 음료: {drink}"

@test("run: 음료 하나를 사는 경우")
def _():
    assert run([500, 500, 500]) == (1, 0, 0), f"결과: {run([500, 500, 500])}"
    assert run([1000, 1000]) == (1, 500, 0), f"결과: {run([1000, 1000])}"

@test("run: 음료가 나온 뒤에도 계속 동작한다")
def _():
    assert run([1000, 500, 500]) == (1, 0, 500)
    assert run([1000, 1000] * 3) == (3, 1500, 0), f"결과: {run([1000, 1000] * 3)}"
    assert run([]) == (0, 0, 0)
`,
    hints: [
      "상태와 입력의 합을 먼저 구합니다. 합이 1,500보다 작으면 그 합이 다음 상태이고, 크거나 같으면 음료가 나옵니다.",
      "음료가 나오는 전이의 다음 상태는 언제나 0입니다. 상태 1000에서 1,000원을 넣으면 500원이 남습니다. `run`에서는 상태를 갱신하지 않으면 모든 입력을 상태 0에서 처리하게 됩니다.",
      "`(500, 1000): (0, 1, 0)`과 `(1000, 1000): (0, 1, 500)`처럼 작성합니다. 반복 안에는 `state, drink, back = TABLE[(state, money)]`를 작성하고 `drinks`와 `change`에 더합니다.",
    ],
    solution: py`
TABLE = {
    (0, 500): (500, 0, 0),
    (0, 1000): (1000, 0, 0),
    (500, 500): (1000, 0, 0),
    (500, 1000): (0, 1, 0),
    (1000, 500): (0, 1, 0),
    (1000, 1000): (0, 1, 500),
}

def run(inputs):
    state, drinks, change = 0, 0, 0
    for money in inputs:
        state, drink, back = TABLE[(state, money)]
        drinks += drink
        change += back
    return drinks, change, state

print(run([500, 500, 500]))
print(run([1000, 1000]))
print(run([1000, 500, 500]))
`,
  },
  {
    key: "ex2",
    title: "어떤 비트열이든 찾는 상태표 만들기",
    prompt: md`
찾을 비트열을 문자열로 전달하면 무어 기계의 상태표를 자동으로 만듭니다. 상태 \`k\`는 끝부분이 비트열의 앞 \`k\`자리와 일치했다는 뜻이고, 마지막 상태에서만 1을 출력합니다.

**1. \`next_state(pattern, k, bit)\`**: 상태 \`k\`에서 \`bit\`가 들어왔을 때의 다음 상태를 반환합니다.

1. 상태 \`k\`가 기억하는 비트열은 \`pattern[:k]\`입니다. 여기에 새 비트를 붙입니다.
2. 붙인 비트열의 끝부분이 \`pattern\`의 앞부분과 일치하는 **가장 긴** 길이를 찾습니다. 길이는 \`len(pattern)\`을 넘을 수 없습니다.
3. 일치하는 부분이 없으면 0입니다.

**2. \`count_matches(pattern, bits)\`**: 비트열 \`bits\`에 \`pattern\`이 몇 번 나오는지 세어 반환합니다. 겹치는 경우도 셉니다. 비트를 하나씩 읽으며 상태를 갱신하고, 마지막 상태가 될 때마다 1을 더합니다. \`bits\`를 잘라 비교하지 않습니다.

| 호출 | 결과 |
| --- | ---: |
| \`next_state("101", 3, "0")\` | 2 |
| \`next_state("110", 2, "1")\` | 2 |
| \`count_matches("101", "1010101")\` | 3 |
`,
    starter: py`
def next_state(pattern, k, bit):
    recent = pattern[:k] + bit
    # TODO: 긴 길이부터 차례로 확인합니다.
    return 0

def count_matches(pattern, bits):
    state, count = 0, 0
    for bit in bits:
        # TODO: 상태를 갱신하고 마지막 상태인지 확인합니다.
        pass
    return count

for k in range(4):
    print(k, next_state("101", k, "0"),
          next_state("101", k, "1"))
print(count_matches("101", "1010101"))
`,
    tests: py`
@test("next_state: 101의 상태표")
def _():
    got = [(next_state("101", k, "0"), next_state("101", k, "1")) for k in range(4)]
    assert got == [(0, 1), (2, 1), (0, 3), (2, 1)], f"상태 0부터 3까지의 결과: {got}"

@test("next_state: 가장 긴 일치를 찾는다")
def _():
    assert next_state("110", 2, "1") == 2, f"결과: {next_state('110', 2, '1')}"
    assert next_state("1111", 4, "1") == 4
    assert next_state("11011", 5, "0") == 3, f"결과: {next_state('11011', 5, '0')}"

@test("count_matches: 겹치는 비트열도 센다")
def _():
    assert count_matches("101", "1010101") == 3, f"결과: {count_matches('101', '1010101')}"
    assert count_matches("111", "111111") == 4
    assert count_matches("110", "0000") == 0

@test("count_matches: 여러 비트열에서 직접 센 결과와 같다")
def _():
    text = "110101101011101100101101"
    for pattern in ["0", "11", "101", "0110", "11011"]:
        want = sum(text[i:i + len(pattern)] == pattern for i in range(len(text)))
        assert count_matches(pattern, text) == want, f"{pattern}의 결과: {count_matches(pattern, text)}, 정답: {want}"
`,
    hints: [
      "길이를 큰 값에서 작은 값으로 줄이며 확인하면 처음 일치한 길이가 가장 긴 길이입니다. 문자열의 `endswith`는 끝부분이 일치하는지 확인합니다.",
      "확인을 시작할 길이는 `len(recent)`와 `len(pattern)` 가운데 작은 값입니다. 마지막 상태에서 새 비트를 붙이면 `pattern`보다 한 자리 길어지기 때문입니다. 짧은 길이부터 확인하면 더 긴 일치를 놓칩니다.",
      "`for n in range(min(len(recent), len(pattern)), 0, -1):` 아래에 `if recent.endswith(pattern[:n]): return n`을 작성합니다. `count_matches`에는 `state = next_state(pattern, state, bit)`와 `count += state == len(pattern)`을 작성합니다.",
    ],
    solution: py`
def next_state(pattern, k, bit):
    recent = pattern[:k] + bit
    for n in range(min(len(recent), len(pattern)), 0, -1):
        if recent.endswith(pattern[:n]):
            return n
    return 0

def count_matches(pattern, bits):
    state, count = 0, 0
    for bit in bits:
        state = next_state(pattern, state, bit)
        if state == len(pattern):
            count += 1
    return count

for k in range(4):
    print(k, next_state("101", k, "0"),
          next_state("101", k, "1"))
print(count_matches("101", "1010101"))
`,
  },
]);
