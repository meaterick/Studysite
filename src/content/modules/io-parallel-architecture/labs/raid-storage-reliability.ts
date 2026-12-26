import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "패리티로 블록 복구하기",
    prompt: md`
디스크의 블록을 \`bytes\` 값으로 나타냅니다. \`bytes\`는 0부터 255까지의 정수를 차례로 저장한 값이며, \`bytes([1, 2, 3])\`처럼 만들고 반복문으로 정수를 하나씩 읽습니다. 한 스트라이프의 블록은 모두 길이가 같습니다.

**1. \`parity(blocks)\`**: 블록 리스트를 받아 바이트마다 XOR한 패리티 블록을 반환합니다.

**2. \`recover(stripe)\`**: \`stripe\`는 데이터 블록과 패리티 블록을 모두 담은 리스트입니다. 고장 난 디스크의 블록은 \`None\`입니다. \`None\`을 복구한 블록으로 바꾼 새 리스트를 반환합니다.

- \`None\`이 없으면 같은 내용의 리스트를 반환합니다.
- \`None\`이 두 개 이상이면 \`ValueError\`를 발생시킵니다.

**3. \`small_write(old_parity, old_data, new_data)\`**: 데이터 블록 하나를 바꿀 때의 새 패리티를 반환합니다. 다른 데이터 블록은 사용하지 않습니다.

| 호출 | 결과 |
| --- | --- |
| \`parity([bytes([11]), bytes([6]), bytes([12])])\` | \`bytes([1])\` |
| \`recover([bytes([11]), None, bytes([12]), bytes([1])])[1]\` | \`bytes([6])\` |
| \`small_write(bytes([1]), bytes([6]), bytes([3]))\` | \`bytes([4])\` |
`,
    starter: py`
def parity(blocks):
    # TODO: 같은 위치의 바이트를 모두 XOR합니다.
    return bytes(len(blocks[0]))

def recover(stripe):
    # TODO: None의 수를 세고, 남은 블록의 패리티로 바꿉니다.
    return list(stripe)

def small_write(old_parity, old_data, new_data):
    # TODO: 세 블록만 사용합니다.
    return old_parity

data = [bytes([11, 200]), bytes([6, 0]), bytes([12, 77])]
p = parity(data)
print(list(p))
print(recover([data[0], None, data[2], p]))
`,
    tests: py`
DATA = [b"RAID", b"disk", bytes([0, 255, 128, 7])]

@test("parity: 바이트마다 XOR한다")
def _():
    got = parity([bytes([0b1011]), bytes([0b0110]), bytes([0b1100])])
    assert got == bytes([0b0001]), f"결과: {got}"
    got = parity(DATA)
    expected = bytes(a ^ b ^ c for a, b, c in zip(*DATA))
    assert got == expected, f"네 바이트의 결과: {got}"

@test("recover: 어느 블록을 잃어도 복구한다")
def _():
    stripe = DATA + [bytes(a ^ b ^ c for a, b, c in zip(*DATA))]
    for lost in range(4):
        broken = [None if i == lost else b for i, b in enumerate(stripe)]
        got = recover(broken)
        assert got == stripe, f"{lost}번 블록을 잃었을 때의 결과: {got}"
        assert broken[lost] is None, "전달받은 리스트를 바꾸지 않아야 합니다."

@test("recover: 잃은 블록이 없으면 그대로 반환한다")
def _():
    got = recover(list(DATA))
    assert got == DATA, f"결과: {got}"

@test("recover: 두 개를 잃으면 ValueError를 발생시킨다")
def _():
    try:
        got = recover([None, b"a", None, b"b"])
    except ValueError:
        return
    assert False, f"ValueError가 발생하지 않았습니다. 결과: {got}"

@test("small_write: 다시 계산한 패리티와 같다")
def _():
    old = bytes(a ^ b ^ c for a, b, c in zip(*DATA))
    got = small_write(old, DATA[1], b"tape")
    expected = bytes(a ^ b ^ c for a, b, c in zip(DATA[0], b"tape", DATA[2]))
    assert got == expected, f"결과: {got}"
`,
    hints: [
      "정수 두 개의 XOR은 `a ^ b`입니다. 길이가 같은 블록 여러 개에서 같은 위치의 바이트를 함께 읽으려면 `zip(*blocks)`를 사용합니다.",
      "`recover`에서는 `None`이 아닌 블록을 모두 XOR하면 잃은 블록이 됩니다. 이 계산은 `parity`와 같습니다. 잃은 블록이 패리티여도 방법은 같습니다.",
      "`parity`에서는 `result = bytearray(len(blocks[0]))`를 만들고 블록마다 `result[i] ^= value`를 실행한 뒤 `bytes(result)`를 반환할 수 있습니다. `small_write`는 `parity([old_parity, old_data, new_data])`와 같습니다.",
    ],
    solution: py`
def parity(blocks):
    result = bytearray(len(blocks[0]))
    for block in blocks:
        for i, value in enumerate(block):
            result[i] ^= value
    return bytes(result)

def recover(stripe):
    lost = [i for i, block in enumerate(stripe) if block is None]
    if len(lost) > 1:
        raise ValueError("두 개 이상의 블록을 잃으면 복구할 수 없습니다.")
    result = list(stripe)
    if lost:
        result[lost[0]] = parity([b for b in stripe if b is not None])
    return result

def small_write(old_parity, old_data, new_data):
    return parity([old_parity, old_data, new_data])

data = [bytes([11, 200]), bytes([6, 0]), bytes([12, 77])]
p = parity(data)
print(list(p))
print(recover([data[0], None, data[2], p]))
`,
  },
  {
    key: "ex2",
    title: "RAID 5의 블록 위치와 읽기",
    prompt: md`
데이터 블록의 번호로 디스크와 위치를 찾고, 고장 난 디스크가 있어도 값을 읽는 함수를 만듭니다. 패리티의 위치는 스트라이프마다 왼쪽으로 한 칸씩 옮깁니다. 디스크가 4개일 때의 배치는 다음과 같습니다. 숫자는 데이터 블록의 번호, P는 패리티입니다.

| 스트라이프 | 디스크 0 | 디스크 1 | 디스크 2 | 디스크 3 |
| ---: | :---: | :---: | :---: | :---: |
| 0 | 0 | 1 | 2 | P |
| 1 | 3 | 4 | P | 5 |
| 2 | 6 | P | 7 | 8 |
| 3 | P | 9 | 10 | 11 |
| 4 | 12 | 13 | 14 | P |

**1. \`parity_disk(stripe, disks)\`**: 스트라이프의 패리티를 저장하는 디스크 번호를 반환합니다. \`disks\`는 디스크의 수입니다.

**2. \`locate(number, disks)\`**: 데이터 블록 \`number\`의 \`(디스크 번호, 스트라이프 번호)\` 튜플을 반환합니다.

**3. \`read_block(array, number, failed)\`**: 데이터 블록의 값을 반환합니다. \`array[디스크][스트라이프]\`는 저장된 정수이고, \`failed\`는 고장 난 디스크의 번호입니다. 고장 난 디스크가 없으면 \`None\`입니다. 고장 난 디스크의 값은 읽지 않고, 같은 스트라이프의 다른 디스크를 모두 XOR해 구합니다.

예를 들어 디스크가 4개이면 \`locate(5, 4)\`는 \`(3, 1)\`, \`locate(7, 4)\`는 \`(2, 2)\`입니다.
`,
    starter: py`
def parity_disk(stripe, disks):
    # TODO: 마지막 디스크에서 시작해
    # 스트라이프마다 하나씩 줄어듭니다.
    return disks - 1

def locate(number, disks):
    # TODO: 스트라이프마다 데이터 블록은 disks - 1개입니다.
    return 0, 0

def read_block(array, number, failed):
    # TODO: 고장 난 디스크이면 나머지 디스크의 값을 XOR합니다.
    return 0

print([parity_disk(stripe, 4) for stripe in range(5)])
print([locate(number, 4) for number in range(6)])
`,
    tests: py`
TABLE = [[0, 1, 2, "P"], [3, 4, "P", 5], [6, "P", 7, 8], ["P", 9, 10, 11], [12, 13, 14, "P"]]

def build(values, disks):
    """데이터 값을 RAID 5로 배치한 배열을 만든다. 위치는 디스크를 차례로 확인해 정한다."""
    rows, rest = [], list(values)
    while rest:
        row, p = [], (disks - 1) - len(rows) % disks
        for disk in range(disks):
            row.append(None if disk == p else rest.pop(0))
        total = 0
        for value in row:
            total ^= value or 0
        row[p] = total
        rows.append(row)
    return [[row[disk] for row in rows] for disk in range(disks)]

@test("parity_disk: 스트라이프마다 왼쪽으로 옮긴다")
def _():
    got = [parity_disk(stripe, 4) for stripe in range(5)]
    assert got == [3, 2, 1, 0, 3], f"디스크 4개의 결과: {got}"
    got = [parity_disk(stripe, 3) for stripe in range(4)]
    assert got == [2, 1, 0, 2], f"디스크 3개의 결과: {got}"

@test("locate: 표의 위치와 같다")
def _():
    for stripe, row in enumerate(TABLE):
        for disk, number in enumerate(row):
            if number != "P":
                got = locate(number, 4)
                assert tuple(got) == (disk, stripe), f"블록 {number}번의 결과: {got}"

@test("read_block: 고장 난 디스크가 없을 때")
def _():
    values = [(37 * i + 5) % 256 for i in range(24)]
    array = build(values, 4)
    got = [read_block(array, i, None) for i in range(24)]
    assert got == values, f"결과: {got}"

@test("read_block: 어느 디스크가 고장 나도 모든 값을 읽는다")
def _():
    values = [(91 * i + 17) % 256 for i in range(40)]
    for disks in [3, 5]:
        for failed in range(disks):
            array = build(values, disks)
            array[failed] = [None] * len(array[failed])
            got = [read_block(array, i, failed) for i in range(40)]
            assert got == values, f"디스크 {disks}개에서 {failed}번이 고장 났을 때의 결과: {got}"
`,
    hints: [
      "패리티의 위치는 마지막 디스크 번호인 `disks - 1`에서 `stripe % disks`를 뺀 값입니다.",
      "스트라이프 번호는 `number // (disks - 1)`이고, 그 안에서의 순서는 `number % (disks - 1)`입니다. 순서가 패리티의 위치보다 작으면 그대로 디스크 번호이고, 같거나 크면 패리티를 건너뛰어 1을 더합니다.",
      "`read_block`에서는 먼저 `disk, stripe = locate(number, len(array))`를 구합니다. `disk != failed`이면 `array[disk][stripe]`를 반환하고, 같으면 `failed`가 아닌 모든 디스크의 `[stripe]` 값을 XOR합니다.",
    ],
    solution: py`
def parity_disk(stripe, disks):
    return disks - 1 - stripe % disks

def locate(number, disks):
    stripe, index = divmod(number, disks - 1)
    return index + (index >= parity_disk(stripe, disks)), stripe

def read_block(array, number, failed):
    disk, stripe = locate(number, len(array))
    if disk != failed:
        return array[disk][stripe]
    value = 0
    for other in range(len(array)):
        if other != failed:
            value ^= array[other][stripe]
    return value

print([parity_disk(stripe, 4) for stripe in range(5)])
print([locate(number, 4) for number in range(6)])
`,
  },
]);
