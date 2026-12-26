import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "레인마다 나누어 계산하기",
    prompt: md`
레인이 \`lanes\`개인 벡터 레지스터의 동작을 Python으로 만듭니다. 한 번의 반복에서는 이어진 원소를 최대 \`lanes\`개 계산합니다.

**1. \`vector_add(a, b, lanes)\`**: 두 리스트를 원소마다 더합니다. \`(결과 리스트, 반복 횟수)\` 튜플을 반환합니다. 원소의 수가 \`lanes\`의 배수가 아니면 마지막 반복에서 남은 원소만 계산합니다.

**2. \`masked_add(a, b, lanes)\`**: \`a[i]\`가 양수인 원소만 더하고, 나머지 원소의 결과는 0으로 둡니다. \`(결과 리스트, 사용률)\` 튜플을 반환합니다. 사용률은 결과를 저장한 원소의 수를 \`반복 횟수 * lanes\`로 나눈 값입니다.

**3. \`partial_sums(a, lanes)\`**: 배열의 합을 레인마다 나누어 구합니다. \`i\`번 원소는 \`i % lanes\`번 레인의 부분합에 더합니다. 부분합 \`lanes\`개를 리스트로 반환합니다.

| 호출 | 결과 |
| --- | --- |
| \`vector_add([1, 2, 3], [10, 20, 30], 2)\` | \`([11, 22, 33], 2)\` |
| \`masked_add([3, -1, 4, 1], [10, 20, 30, 40], 4)\` | \`([13, 0, 34, 41], 0.75)\` |
| \`partial_sums([1, 2, 3, 4, 5, 6], 4)\` | \`[6, 8, 3, 4]\` |
`,
    starter: py`
def vector_add(a, b, lanes):
    result, loops = [], 0
    # TODO: 시작 위치를 lanes씩 늘리며 한 묶음씩 더합니다.
    return result, loops

def masked_add(a, b, lanes):
    # TODO: 마스크가 1인 레인의 결과만 저장하고 사용률을 구합니다.
    return [0] * len(a), 0

def partial_sums(a, lanes):
    sums = [0] * lanes
    # TODO: 원소를 레인마다 나누어 더합니다.
    return sums

print(vector_add([1, 2, 3], [10, 20, 30], 2))
print(masked_add([3, -1, 4, 1], [10, 20, 30, 40], 4))
print(partial_sums([1, 2, 3, 4, 5, 6], 4))
`,
    tests: py`
@test("vector_add: 원소마다 더하고 반복 횟수를 센다")
def _():
    got = vector_add([1, 2, 3], [10, 20, 30], 2)
    assert got == ([11, 22, 33], 2), f"결과: {got}"
    got = vector_add(list(range(8)), [1] * 8, 4)
    assert got == (list(range(1, 9)), 2), f"원소가 8개일 때의 결과: {got}"

@test("vector_add: 원소가 없으면 반복하지 않는다")
def _():
    got = vector_add([], [], 4)
    assert got == ([], 0), f"결과: {got}"

@test("masked_add: 양수인 원소만 더한다")
def _():
    got = masked_add([3, -1, 4, 1], [10, 20, 30, 40], 4)
    assert got == ([13, 0, 34, 41], 0.75), f"결과: {got}"
    got = masked_add([0, -2], [5, 5], 2)
    assert got == ([0, 0], 0), f"양수가 없을 때의 결과: {got}"

@test("masked_add: 마지막 반복에서 비어 있는 레인도 사용률에 포함한다")
def _():
    a = [3, -1, 4, 1, -5, 9, 2, -6, 5, 3]
    result, rate = masked_add(a, [10 * i for i in range(1, 11)], 4)
    assert result == [13, 0, 34, 41, 0, 69, 72, 0, 95, 103], f"결과: {result}"
    assert approx(rate, 7 / 12, 1e-9), f"사용률: {rate}"

@test("partial_sums: 레인마다의 부분합")
def _():
    got = partial_sums([1, 2, 3, 4, 5, 6], 4)
    assert got == [6, 8, 3, 4], f"결과: {got}"
    got = partial_sums(list(range(101)), 8)
    assert len(got) == 8 and sum(got) == 5050, f"0부터 100까지의 결과: {got}"
`,
    hints: [
      "묶음의 시작 위치는 `range(0, len(a), lanes)`로 구합니다. 시작 위치가 `s`이면 `a[s:s + lanes]`가 한 묶음이며, 남은 원소가 적으면 짧은 리스트가 됩니다.",
      "반복 횟수는 `range(0, len(a), lanes)`의 길이와 같습니다. 원소가 하나 이상 있다고 가정하면 `masked_add`의 분모가 0이 되지 않습니다.",
      "`masked_add`의 결과는 `[x + y if x > 0 else 0 for x, y in zip(a, b)]`, 저장한 수는 `sum(x > 0 for x in a)`입니다. `partial_sums`에서는 `for i, value in enumerate(a): sums[i % lanes] += value`를 사용합니다.",
    ],
    solution: py`
def vector_add(a, b, lanes):
    result, loops = [], 0
    for start in range(0, len(a), lanes):
        group = zip(a[start:start + lanes], b[start:start + lanes])
        result += [x + y for x, y in group]
        loops += 1
    return result, loops

def masked_add(a, b, lanes):
    result = [x + y if x > 0 else 0 for x, y in zip(a, b)]
    loops = len(range(0, len(a), lanes))
    return result, sum(x > 0 for x in a) / (loops * lanes)

def partial_sums(a, lanes):
    sums = [0] * lanes
    for i, value in enumerate(a):
        sums[i % lanes] += value
    return sums

print(vector_add([1, 2, 3], [10, 20, 30], 2))
print(masked_add([3, -1, 4, 1], [10, 20, 30, 40], 4))
print(partial_sums([1, 2, 3, 4, 5, 6], 4))
`,
  },
  {
    key: "ex2",
    title: "정수 하나로 바이트 네 개 더하기",
    prompt: md`
벡터 덧셈기는 큰 덧셈기에서 레인의 경계를 넘어가는 자리올림을 끊어 만듭니다. 같은 방법을 32비트 정수 하나로 실행합니다. 정수의 바이트 네 개를 레인 네 개로 사용하고, 레인마다 덧셈의 결과는 256으로 나눈 나머지입니다.

**1. \`pack(values)\`**: 0 이상 255 이하인 값 네 개를 32비트 정수로 만듭니다. \`values[0]\`이 가장 낮은 바이트입니다.

**2. \`unpack(word)\`**: 정수에서 바이트 네 개를 꺼내 리스트로 반환합니다. \`pack\`의 반대입니다.

**3. \`add_bytes(x, y)\`**: 레인마다 더한 32비트 정수를 반환합니다. 반복문을 쓰지 않고, \`pack\`과 \`unpack\`도 사용하지 않습니다. 정수 연산 \`&\`, \`^\`, \`+\`만 사용합니다.

그냥 \`x + y\`를 계산하면 한 바이트에서 생긴 자리올림이 다음 바이트에 더해집니다. 이를 막는 순서는 다음과 같습니다.

1. \`x\`와 \`y\`에서 바이트마다 최상위 비트를 0으로 만들고 더합니다. 7비트 값 두 개의 합은 8비트를 넘지 않으므로 자리올림이 다음 바이트로 넘어가지 않습니다. 이때 사용하는 값은 \`0x7F7F7F7F\`입니다.
2. 바이트마다 최상위 비트의 합은 자리올림을 버리고 XOR로 구합니다. \`(x ^ y) & 0x80808080\`입니다.
3. 두 결과를 XOR로 합칩니다.

예를 들어 \`[200, 1, 2, 3]\`과 \`[100, 1, 1, 1]\`을 더하면 \`[44, 2, 3, 4]\`입니다. $200 + 100 = 300$이고, 300을 256으로 나눈 나머지는 44입니다.
`,
    starter: py`
def pack(values):
    # TODO: 값마다 8비트씩 왼쪽으로 옮겨 합칩니다.
    return 0

def unpack(word):
    # TODO: 8비트씩 오른쪽으로 옮기며 낮은 바이트를 꺼냅니다.
    return [0, 0, 0, 0]

def add_bytes(x, y):
    # TODO: 최상위 비트를 따로 계산해
    # 자리올림이 넘어가지 않게 합니다.
    return (x + y) & 0xFFFFFFFF

x, y = pack([200, 1, 2, 3]), pack([100, 1, 1, 1])
print(hex(x), hex(y))
print(unpack(add_bytes(x, y)))
`,
    tests: py`
@test("pack: 첫 값이 가장 낮은 바이트다")
def _():
    got = pack([0x78, 0x56, 0x34, 0x12])
    assert got == 0x12345678, f"결과: {got:#x}"

@test("unpack: pack의 반대다")
def _():
    assert unpack(0x12345678) == [0x78, 0x56, 0x34, 0x12], f"결과: {unpack(0x12345678)}"
    assert unpack(pack([255, 0, 128, 7])) == [255, 0, 128, 7], f"결과: {unpack(pack([255, 0, 128, 7]))}"

@test("add_bytes: 자리올림이 다음 바이트로 넘어가지 않는다")
def _():
    got = unpack(add_bytes(pack([200, 1, 2, 3]), pack([100, 1, 1, 1])))
    assert got == [44, 2, 3, 4], f"결과: {got}"
    got = add_bytes(0xFFFFFFFF, 0x01010101)
    assert got == 0, f"모든 바이트에서 자리올림이 생길 때의 결과: {got:#x}"

@test("add_bytes: 바이트 값의 모든 조합")
def _():
    for a in range(0, 256, 5):
        for b in range(0, 256, 3):
            p, q = [a, b, 255 - a, 255 - b], [b, a, a, 255]
            got = unpack(add_bytes(pack(p), pack(q)))
            assert got == [(i + j) % 256 for i, j in zip(p, q)], f"{p}와 {q}의 결과: {got}"

@test("add_bytes: 바이트마다 나누어 계산하지 않는다")
def _():
    used = {"pack", "unpack", "range", "zip", "sum"} & set(add_bytes.__code__.co_names)
    assert not used, f"사용하지 않아야 하는 함수: {sorted(used)}"
`,
    hints: [
      "`pack`은 `values[i] << (8 * i)`를 모두 더하거나 `|`로 합칩니다. `unpack`은 `(word >> (8 * i)) & 0xFF`를 네 번 구합니다.",
      "최상위 비트를 0으로 만든 두 값을 더하면, 바이트마다 최상위 비트 자리에는 아래 7비트에서 올라온 자리올림이 들어 있습니다. 여기에 원래의 최상위 비트 두 개를 XOR하면 그 자리의 합이 됩니다.",
      "`low = (x & 0x7F7F7F7F) + (y & 0x7F7F7F7F)`를 구하고 `low ^ ((x ^ y) & 0x80808080)`을 반환합니다.",
    ],
    solution: py`
def pack(values):
    word = 0
    for i, value in enumerate(values):
        word |= value << (8 * i)
    return word

def unpack(word):
    return [(word >> (8 * i)) & 0xFF for i in range(4)]

def add_bytes(x, y):
    low = (x & 0x7F7F7F7F) + (y & 0x7F7F7F7F)
    return low ^ ((x ^ y) & 0x80808080)

x, y = pack([200, 1, 2, 3]), pack([100, 1, 1, 1])
print(hex(x), hex(y))
print(unpack(add_bytes(x, y)))
`,
  },
]);
