import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "4단계 페이지 테이블 따라가기",
    prompt: md`
페이지 테이블을 중첩된 딕셔너리로 나타냅니다. 위 세 단계는 \`{번호: 아래 표}\`, 마지막 단계는 \`{번호: 프레임 번호}\`입니다.

1. \`indexes(va)\`: 48비트 가상 주소의 단계별 번호 네 개를 위 단계부터 리스트로 돌려줍니다.
2. \`map_page(root, va, frame)\`: \`va\`가 속한 페이지를 \`frame\`에 연결합니다. 중간 단계의 표가 없으면 만듭니다.
3. \`walk(root, va)\`: 물리 주소를 돌려줍니다. 어느 단계에서든 번호가 없으면 \`None\`입니다.
4. \`count_tables(root)\`: 최상위 표를 포함해 만들어진 표의 수를 돌려줍니다.
`,
    starter: py`
def indexes(va):
    # TODO: 39, 30, 21, 12비트만큼 밀고 아래 9비트를 남깁니다.
    return [0, 0, 0, 0]

def map_page(root, va, frame):
    *upper, last = indexes(va)
    table = root
    # TODO: 위 세 단계를 따라 내려가며 없는 표를 만들고, 마지막 표에 frame을 적습니다.

def walk(root, va):
    table = root
    # TODO: 네 단계를 따라가 프레임을 찾고 오프셋을 붙입니다.
    return None

def count_tables(table, depth=1):
    # TODO: 네 번째 단계의 표는 아래에 표가 없습니다. 위 단계는 아래 표들의 수를 더합니다.
    return 1

root = {}
for frame, va in enumerate([0x555555555189, 0x5555555592A0, 0x7FFFFFFFB75C]):
    map_page(root, va, frame)
print(indexes(0x7FFFFFFFB75C))
print(walk(root, 0x5555555592A0), "표", count_tables(root), "장")
`,
    tests: py`
@test("indexes: 9비트씩 네 번호로 나눈다")
def _():
    assert indexes(0x7FFFFFFFB75C) == [255, 511, 511, 507], f"결과: {indexes(0x7FFFFFFFB75C)}"
    assert indexes(0x1000) == [0, 0, 0, 1]
    assert indexes(1 << 21) == [0, 0, 1, 0]

@test("walk: 연결한 페이지의 물리 주소를 찾는다")
def _():
    root = {}
    map_page(root, 0x5555555592A0, 7)
    assert walk(root, 0x5555555592A0) == 7 * 4096 + 0x2A0, f"결과: {walk(root, 0x5555555592A0)}"
    assert walk(root, 0x555555559000) == 7 * 4096, "같은 페이지의 다른 위치도 찾아야 합니다"

@test("walk: 없는 단계를 만나면 None")
def _():
    root = {}
    assert walk(root, 0x1234) is None
    map_page(root, 0x1000, 3)
    assert walk(root, 0x2000) is None and walk(root, 0x7FFFFFFFB75C) is None
    map_page(root, 0x2000, 0)
    assert walk(root, 0x2010) == 0x10, "프레임 번호 0도 올바른 프레임입니다"

@test("count_tables: 쓰는 부분만 표가 생긴다")
def _():
    root = {}
    assert count_tables(root) == 1
    for frame, va in enumerate([0x555555555189, 0x5555555592A0, 0x7FFFFFFFB75C]):
        map_page(root, va, frame)
    assert count_tables(root) == 7, f"본문에서 센 7장이어야 합니다. 결과: {count_tables(root)}"

@test("count_tables: 이어진 2 MiB는 네 장이면 된다")
def _():
    root = {}
    for page in range(512):
        map_page(root, page * 4096, page)
    assert count_tables(root) == 4
`,
    hints: [
      "`indexes`는 `[(va >> shift) & 0x1FF for shift in (39, 30, 21, 12)]`입니다.",
      "`map_page`에서는 `for i in upper: table = table.setdefault(i, {})`로 내려가고, 마지막에 `table[last] = frame`을 적습니다.",
      "`walk`에서 프레임 번호 0은 거짓으로 취급되므로 `if i not in table: return None`으로 확인합니다. `count_tables`는 `depth == 4`이면 1, 아니면 `1 + sum(count_tables(t, depth + 1) for t in table.values())`입니다.",
    ],
    solution: py`
def indexes(va):
    return [(va >> shift) & 0x1FF for shift in (39, 30, 21, 12)]

def map_page(root, va, frame):
    *upper, last = indexes(va)
    table = root
    for i in upper:
        table = table.setdefault(i, {})
    table[last] = frame

def walk(root, va):
    table = root
    for i in indexes(va):
        if i not in table:
            return None
        table = table[i]
    return table * 4096 + (va & 0xFFF)

def count_tables(table, depth=1):
    if depth == 4:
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
