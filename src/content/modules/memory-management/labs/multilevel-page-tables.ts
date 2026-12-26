import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "4단계 페이지 테이블로 물리 주소 구하기",
    prompt: md`
4단계 페이지 테이블을 만들고, 이 테이블로 가상 주소를 물리 주소로 변환하는 함수 네 개를 완성합니다.

표 한 장은 딕셔너리 하나로 나타냅니다. 딕셔너리는 키와 값을 짝지어 저장하는 자료형이며, \`{1: 3}\`은 키 1에 값 3을 저장한 것입니다.

- 1~3단계의 표: \`{번호: 아래 단계의 표}\`
- 4단계의 표: \`{번호: 프레임 번호}\`

쓰지 않는 번호는 딕셔너리에 저장하지 않습니다. 예를 들어 빈 최상위 표 \`root = {}\`에 \`map_page(root, 0x1000, 3)\`을 실행하면 \`root\`는 \`{0: {0: {0: {1: 3}}}}\`이 됩니다.

**전달받는 값**

- \`va\`: 48비트 가상 주소(정수)
- \`root\`: 최상위 표
- \`frame\`: 프레임 번호. 0도 올바른 번호입니다.
- \`table\`, \`depth\`: 표 한 장과 그 표의 단계. \`depth\`를 생략하면 1입니다.

**함수의 규칙과 반환하는 값**

1. \`indexes(va)\`: 1단계부터 4단계까지의 번호 네 개를 리스트로 반환합니다.
2. \`map_page(root, va, frame)\`: \`va\`가 속한 페이지를 \`frame\`에 연결합니다. 2~4단계의 표가 없으면 빈 딕셔너리를 만들어 위 단계의 표에 저장합니다. 반환하는 값은 없습니다.
3. \`walk(root, va)\`: 물리 주소인 \`프레임 번호 * 4096 + 오프셋\`을 반환합니다. 어느 단계에서든 번호가 표에 없으면 \`None\`을 반환합니다.
4. \`count_tables(table, depth=1)\`: \`table\`과 그 아래 단계에 있는 표의 수를 모두 더해 반환합니다. \`count_tables(root)\`는 최상위 표를 포함한 전체 표의 수입니다.

**예**: \`root = {}\`에서 시작해 위에서부터 차례로 실행한 결과입니다.

| 실행 | 결과 |
| --- | --- |
| \`indexes(0x1000)\` | \`[0, 0, 0, 1]\` |
| \`count_tables(root)\` | \`1\` |
| \`map_page(root, 0x1000, 3)\` | 1번 페이지를 프레임 3에 연결 |
| \`walk(root, 0x1010)\` | \`12304\` ($3 \times 4096 + 16$) |
| \`walk(root, 0x2000)\` | \`None\` |
| \`count_tables(root)\` | \`4\` |

시작 코드의 \`*upper, last = indexes(va)\`는 리스트의 마지막 원소를 \`last\`에, 나머지 세 원소를 리스트 \`upper\`에 저장합니다. 네 함수를 완성하고 실행하면 \`[255, 511, 511, 507]\`과 \`4768 표 7 장\`이 출력됩니다.
`,
    starter: py`
def indexes(va):
    # TODO: va의 아래 39, 30, 21, 12비트를 버린 값에서 각각
    # 아래 9비트만 남깁니다.
    return [0, 0, 0, 0]

def map_page(root, va, frame):
    *upper, last = indexes(va)
    table = root
    # TODO: upper의 번호로 4단계 표까지 이동하며 없는 표를 만들고,
    # 4단계 표의 last번에 frame을 저장합니다.

def walk(root, va):
    table = root
    # TODO: 네 단계의 번호로 프레임 번호를 찾아 물리 주소를 반환합니다.
    # 번호가 없으면 None을 반환합니다.
    return None

def count_tables(table, depth=1):
    # TODO: 4단계 표는 아래에 표가 없으므로 1을 반환합니다.
    # 1~3단계 표는 1에 아래 단계 표의 수를 더합니다.
    return 1

root = {}
# frame은 차례로 0, 1, 2입니다.
for frame, va in enumerate([0x555555555189, 0x5555555592A0, 0x7FFFFFFFB75C]):
    map_page(root, va, frame)
print(indexes(0x7FFFFFFFB75C))
print(walk(root, 0x5555555592A0), "표", count_tables(root), "장")
`,
    tests: py`
@test("indexes: 가상 주소에서 단계별 번호 네 개를 구한다")
def _():
    assert indexes(0x7FFFFFFFB75C) == [255, 511, 511, 507], f"indexes(0x7FFFFFFFB75C)는 [255, 511, 511, 507]이어야 합니다. 결과: {indexes(0x7FFFFFFFB75C)}"
    assert indexes(0x1000) == [0, 0, 0, 1], f"indexes(0x1000)은 [0, 0, 0, 1]이어야 합니다. 결과: {indexes(0x1000)}"
    assert indexes(1 << 21) == [0, 0, 1, 0], f"주소가 2 MiB이면 [0, 0, 1, 0]이어야 합니다. 결과: {indexes(1 << 21)}"

@test("walk: 연결한 페이지의 물리 주소를 반환한다")
def _():
    root = {}
    map_page(root, 0x5555555592A0, 7)
    assert walk(root, 0x5555555592A0) == 7 * 4096 + 0x2A0, f"프레임 번호 7에 4096을 곱하고 오프셋 672를 더한 29344여야 합니다. 결과: {walk(root, 0x5555555592A0)}"
    assert walk(root, 0x555555559000) == 7 * 4096, "같은 페이지의 다른 주소도 같은 프레임으로 변환해야 합니다"

@test("walk: 번호가 표에 없으면 None을 반환한다")
def _():
    root = {}
    assert walk(root, 0x1234) is None, "연결한 페이지가 하나도 없으면 None이어야 합니다"
    map_page(root, 0x1000, 3)
    assert walk(root, 0x2000) is None and walk(root, 0x7FFFFFFFB75C) is None, "연결하지 않은 페이지의 주소이면 None이어야 합니다"
    map_page(root, 0x2000, 0)
    assert walk(root, 0x2010) == 0x10, "프레임 번호 0도 올바른 번호이므로 물리 주소 16을 반환해야 합니다"

@test("count_tables: 쓰는 주소에 필요한 표만 만든다")
def _():
    root = {}
    assert count_tables(root) == 1, "비어 있는 최상위 표도 한 장으로 계산합니다"
    for frame, va in enumerate([0x555555555189, 0x5555555592A0, 0x7FFFFFFFB75C]):
        map_page(root, va, frame)
    assert count_tables(root) == 7, f"본문에서 계산한 7장이어야 합니다. 결과: {count_tables(root)}"

@test("count_tables: 이어진 2 MiB에는 표 네 장이 필요하다")
def _():
    root = {}
    for page in range(512):
        map_page(root, page * 4096, page)
    assert count_tables(root) == 4, f"단계마다 한 장씩 4장이어야 합니다. 결과: {count_tables(root)}"
`,
    hints: [
      "`indexes`부터 완성합니다. 1단계 번호는 `va`의 아래 39비트를 버린 값에서 아래 9비트만 남긴 것입니다. 나머지 단계는 버리는 비트의 수가 30, 21, 12로 다릅니다.\n\n`map_page`와 `walk`는 `table = root`에서 시작합니다. 번호 하나로 아래 단계의 표를 찾아 `table`에 대입하는 일을 반복합니다. `count_tables`는 표 한 장을 1로 세고, 아래 단계의 표마다 같은 방법으로 구한 수를 더합니다.",
      "`walk`에서 `if not table[i]`처럼 값으로 확인하면 안 됩니다. Python은 조건에서 0을 거짓으로 취급하므로 프레임 번호 0을 없는 것으로 잘못 판정합니다. `if i not in table`로 번호가 있는지 확인합니다.\n\n`map_page`에서는 표가 없을 때만 새로 만듭니다. 이미 있는 표를 빈 딕셔너리로 바꾸면 앞에서 연결한 페이지가 없어집니다. `count_tables`에서 4단계 표의 값은 표가 아니라 프레임 번호이므로, 4단계에서는 아래로 더 내려가지 않습니다.",
      "`indexes`는 `[(va >> shift) & 0x1FF for shift in (39, 30, 21, 12)]`를 반환합니다.\n\n`map_page`는 `for i in upper:` 아래에서 `table = table.setdefault(i, {})`를 반복합니다. `setdefault(i, {})`는 번호 `i`가 없으면 빈 딕셔너리를 저장하고, `i`에 저장된 값을 반환합니다. 반복이 끝나면 `table[last] = frame`을 실행합니다.\n\n`walk`는 `for i in indexes(va):` 아래에서 번호를 확인한 뒤 `table = table[i]`를 실행합니다. 반복이 끝나면 `table`에는 프레임 번호가 저장되어 있으므로 `table * 4096 + (va & 0xFFF)`를 반환합니다.\n\n`count_tables`는 `depth == 4`이면 1을 반환합니다. 아니면 `1 + sum(count_tables(t, depth + 1) for t in table.values())`를 반환합니다. 함수 안에서 자기 자신을 호출해 아래 단계 표의 수를 구하는 방법입니다.",
    ],
    solution: py`
def indexes(va):
    return [(va >> shift) & 0x1FF for shift in (39, 30, 21, 12)]

def map_page(root, va, frame):
    *upper, last = indexes(va)
    table = root
    for i in upper:
        # 표가 없으면 만들고, 아래 단계의 표로 이동합니다.
        table = table.setdefault(i, {})
    table[last] = frame

def walk(root, va):
    table = root
    for i in indexes(va):
        # 프레임 번호 0과 구분하도록 번호가 있는지 확인합니다.
        if i not in table:
            return None
        table = table[i]
    # 반복이 끝나면 table에는 프레임 번호가 있습니다.
    return table * 4096 + (va & 0xFFF)

def count_tables(table, depth=1):
    if depth == 4:  # 4단계 표의 아래에는 표가 없습니다.
        return 1
    return 1 + sum(count_tables(t, depth + 1) for t in table.values())

root = {}
for frame, va in enumerate([0x555555555189, 0x5555555592A0, 0x7FFFFFFFB75C]):
    map_page(root, va, frame)
print(indexes(0x7FFFFFFFB75C))
print(walk(root, 0x5555555592A0), "표", count_tables(root), "장")
`,
  },
]);
