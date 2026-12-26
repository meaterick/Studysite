import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "주내포항 모두 구하기",
    prompt: md`
최소항에서 시작해 더 합칠 수 없을 때까지 항을 합쳐 주내포항을 구하는 함수 \`prime_implicants(rows, n)\`를 완성합니다.

- 전달받는 값: 출력이 1인 행 번호의 리스트 \`rows\`, 변수의 수 \`n\`
- 반환하는 값: 주내포항을 담은 집합. 항은 \`"-0-0"\`처럼 적은 문자열입니다.

시작 코드의 \`merge(a, b)\`는 본문의 함수와 같습니다. 합칠 수 있으면 결과를, 없으면 \`None\`을 반환합니다.

단계마다 다음을 반복합니다.

1. 현재 항의 모든 짝을 \`merge\`로 비교합니다. 합쳐지면 결과를 집합 \`next_level\`에 넣고, 합친 두 항을 집합 \`used\`에 넣습니다.
2. \`used\`에 없는 항은 더 합칠 수 없으므로 \`primes\`에 추가합니다.
3. \`next_level\`을 새로운 현재 항으로 정합니다. 비어 있으면 끝냅니다.

| 호출 | 결과 |
| --- | --- |
| \`prime_implicants([3, 5, 6, 7], 3)\` | \`{"-11", "1-1", "11-"}\` |
| \`prime_implicants([0, 1, 2, 5, 8, 9, 10], 4)\` | \`{"0-01", "-00-", "-0-0"}\` |
`,
    starter: py`
def merge(a, b):
    places = [i for i in range(len(a)) if a[i] != b[i]]
    if len(places) != 1 or "-" in (a[places[0]], b[places[0]]):
        return None
    i = places[0]
    return a[:i] + "-" + a[i + 1:]

def prime_implicants(rows, n):
    level = {f"{row:0{n}b}" for row in rows}
    primes = set()
    while level:
        used, next_level = set(), set()
        for a in level:
            for b in level:
                merged = merge(a, b)
                # TODO: 합쳐졌으면 next_level과 used를 채웁니다.
        # TODO: 합쳐지지 않은 항을 primes에 추가합니다.
        level = next_level
    return primes

print(sorted(prime_implicants([3, 5, 6, 7], 3)))
print(sorted(prime_implicants([0, 1, 2, 5, 8, 9, 10], 4)))
`,
    tests: py`
@test("prime_implicants: 다수결 함수의 주내포항 세 개")
def _():
    got = prime_implicants([3, 5, 6, 7], 3)
    assert got == {"-11", "1-1", "11-"}, f"결과: {got}"

@test("prime_implicants: 두 단계로 합쳐지는 네 변수 함수")
def _():
    got = prime_implicants([0, 1, 2, 5, 8, 9, 10], 4)
    assert got == {"0-01", "-00-", "-0-0"}, f"결과: {got}"

@test("prime_implicants: 합칠 수 있는 항이 없으면 최소항이 남는다")
def _():
    assert prime_implicants([1, 2, 4, 7], 3) == {"001", "010", "100", "111"}

@test("prime_implicants: 모든 행이 1이면 변수가 남지 않는다")
def _():
    assert prime_implicants(list(range(16)), 4) == {"----"}
    assert prime_implicants([], 3) == set()

@test("prime_implicants: 변수가 다섯 개인 함수")
def _():
    rows = [r for r in range(32) if r % 4 == 0 or r >= 28]
    got = prime_implicants(rows, 5)
    assert got == {"---00", "111--"}, f"결과: {got}"
`,
    hints: [
      "한 단계의 결과는 두 집합입니다. `next_level`은 다음 단계에서 비교할 항이고, `used`는 이번 단계에서 합쳐진 항입니다. 현재 항에서 `used`를 제외하면 주내포항이 남습니다.",
      "`merge`의 결과가 `None`인지 확인하지 않고 추가하면 `next_level`에 `None`이 들어가 다음 단계에서 오류가 생깁니다. 집합에 넣으면 같은 결과가 여러 번 나와도 하나만 남습니다.",
      "`if merged is not None:` 아래에 `next_level.add(merged)`와 `used.update([a, b])`를 작성합니다. 반복이 끝난 뒤 `primes |= level - used`로 합쳐지지 않은 항을 추가합니다.",
    ],
    solution: py`
def merge(a, b):
    places = [i for i in range(len(a)) if a[i] != b[i]]
    if len(places) != 1 or "-" in (a[places[0]], b[places[0]]):
        return None
    i = places[0]
    return a[:i] + "-" + a[i + 1:]

def prime_implicants(rows, n):
    level = {f"{row:0{n}b}" for row in rows}
    primes = set()
    while level:
        used, next_level = set(), set()
        for a in level:
            for b in level:
                merged = merge(a, b)
                if merged is not None:
                    next_level.add(merged)
                    used.update([a, b])
        primes |= level - used
        level = next_level
    return primes

print(sorted(prime_implicants([3, 5, 6, 7], 3)))
print(sorted(prime_implicants([0, 1, 2, 5, 8, 9, 10], 4)))
`,
  },
  {
    key: "ex2",
    title: "필수 주내포항과 가장 적은 항의 조합 찾기",
    prompt: md`
주내포항 표에서 필요한 항을 고르는 함수 두 개를 완성합니다.

- 공통으로 전달받는 값: 주내포항의 리스트 \`primes\`, 출력이 1이어야 하는 행 번호 \`ones\`
- 시작 코드의 \`covers(term, row)\`는 항이 그 행을 포함하면 \`True\`를 반환합니다.

**1. \`essential(primes, ones)\`**: 필수 주내포항을 리스트로 반환합니다. 어떤 행을 포함하는 항이 하나뿐이면 그 항은 필수입니다. 순서는 \`primes\`와 같고, 같은 항을 두 번 담지 않습니다.

**2. \`smallest_cover(primes, ones)\`**: 모든 행을 포함하는 조합 가운데 항의 수가 가장 적은 것을 리스트로 반환합니다. 항이 한 개인 조합부터 시작해 두 개, 세 개로 늘리며 확인하고, 처음 찾은 조합을 반환합니다. \`itertools.combinations(primes, k)\`는 \`primes\`에서 \`k\`개를 고르는 모든 조합을 차례로 만듭니다.

| 호출 | 결과 |
| --- | --- |
| \`essential(["0-01", "-00-", "-0-0"], [0, 1, 2, 5, 8, 9, 10])\` | \`["0-01", "-00-", "-0-0"]\` |
| \`smallest_cover(["0--", "-0-", "--0"], [0, 1, 2])\` | \`["0--"]\` |
`,
    starter: py`
from itertools import combinations

def covers(term, row):
    bits = f"{row:0{len(term)}b}"
    return all(t == "-" or t == b for t, b in zip(term, bits))

def essential(primes, ones):
    result = []
    for row in ones:
        owners = [term for term in primes if covers(term, row)]
        # TODO: owners가 하나뿐이면 result에 추가합니다.
        # 이미 있는 항은 다시 추가하지 않습니다.
    return [term for term in primes if term in result]

def smallest_cover(primes, ones):
    for k in range(1, len(primes) + 1):
        for terms in combinations(primes, k):
            # TODO: 모든 행이 terms 가운데 하나에 포함되면
            # 리스트로 바꾸어 반환합니다.
            pass
    return []

print(essential(["0-01", "-00-", "-0-0"],
                [0, 1, 2, 5, 8, 9, 10]))
print(smallest_cover(["0--", "-0-", "--0"], [0, 1, 2]))
`,
    tests: py`
PRIMES = ["00-", "0-0", "-01", "1-1", "11-", "-10"]
ONES = [0, 1, 2, 5, 6, 7]

@test("essential: 혼자 포함하는 행이 있는 항을 찾는다")
def _():
    got = essential(["0-01", "-00-", "-0-0"], [0, 1, 2, 5, 8, 9, 10])
    assert got == ["0-01", "-00-", "-0-0"], f"결과: {got}"
    got = essential(["-11", "1-1", "0-1"], [1, 3, 5, 7])
    assert got == ["1-1", "0-1"], f"결과: {got}"

@test("essential: 모든 행을 두 항이 함께 포함하면 필수 항이 없다")
def _():
    assert essential(PRIMES, ONES) == [], f"결과: {essential(PRIMES, ONES)}"

@test("smallest_cover: 모든 행을 포함하는 가장 작은 조합")
def _():
    got = smallest_cover(PRIMES, ONES)
    assert len(got) == 3, f"항의 수: {len(got)}"
    assert all(any(covers(t, r) for t in got) for r in ONES), f"빠진 행이 있습니다: {got}"
    assert smallest_cover(["0--", "-0-", "--0"], [0, 1, 2]) == ["0--"]

@test("smallest_cover: 필수 항만으로 충분한 경우")
def _():
    got = smallest_cover(["-11", "1-1", "0-1"], [1, 3, 5, 7])
    assert sorted(got) == ["0-1", "1-1"], f"결과: {got}"
`,
    hints: [
      "`essential`은 표의 열을 하나씩 확인하는 과정이고, `smallest_cover`는 행의 조합을 작은 것부터 확인하는 과정입니다. 두 함수 모두 `covers`를 사용합니다.",
      "`smallest_cover`에서는 두 겹의 조건이 필요합니다. 모든 행에 대해, 조합 안의 항 가운데 하나 이상이 그 행을 포함해야 합니다. `all`과 `any`를 함께 사용합니다.",
      "`essential`에는 `if len(owners) == 1: result.append(owners[0])`을 작성합니다. 마지막 줄에서 중복이 제거됩니다. `smallest_cover`에는 `if all(any(covers(t, row) for t in terms) for row in ones): return list(terms)`를 작성합니다.",
    ],
    solution: py`
from itertools import combinations

def covers(term, row):
    bits = f"{row:0{len(term)}b}"
    return all(t == "-" or t == b for t, b in zip(term, bits))

def essential(primes, ones):
    result = []
    for row in ones:
        owners = [term for term in primes if covers(term, row)]
        if len(owners) == 1:
            result.append(owners[0])
    return [term for term in primes if term in result]

def smallest_cover(primes, ones):
    for k in range(1, len(primes) + 1):
        for terms in combinations(primes, k):
            if all(any(covers(t, row) for t in terms)
                   for row in ones):
                return list(terms)
    return []

print(essential(["0-01", "-00-", "-0-0"],
                [0, 1, 2, 5, 8, 9, 10]))
print(smallest_cover(["0--", "-0-", "--0"], [0, 1, 2]))
`,
  },
]);
