import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "폴트 비율과 유효 접근 시간",
    prompt: md`
시간의 단위는 모두 ns입니다.

1. \`effective(p, memory, fault)\`: 폴트 비율이 \`p\`일 때의 유효 접근 시간을 돌려줍니다.
2. \`max_rate(memory, fault, slowdown)\`: 유효 접근 시간이 메모리 접근 시간의 \`slowdown\`배 이하가 되는 **가장 큰** 폴트 비율을 돌려줍니다.
3. \`count_faults(addresses, page_size)\`: 처음에 아무 페이지도 올라와 있지 않을 때, 주소를 차례로 접근하면서 일어나는 폴트 수를 돌려줍니다. 한 번 올라온 페이지는 내보내지 않습니다.
`,
    starter: py`
def effective(p, memory, fault):
    # TODO: 폴트가 없을 때와 있을 때의 시간을 p로 평균합니다.
    return 0.0

def max_rate(memory, fault, slowdown):
    # TODO: effective(p) = slowdown * memory를 p에 대해 풉니다.
    return 0.0

def count_faults(addresses, page_size):
    # TODO: 처음 접근하는 페이지의 수를 셉니다.
    return 0

print(effective(1 / 1000, 200, 8_000_000))
print(f"40만 번에 한 번 = {1 / 400_000:.2e}, 한도 = {max_rate(200, 8_000_000, 1.1):.2e}")
print(count_faults(range(0, 64 * 1024, 1000), 4096))
`,
    tests: py`
@test("effective: 폴트가 평균에 주는 영향")
def _():
    assert approx(effective(0, 200, 8_000_000), 200)
    assert approx(effective(1 / 1000, 200, 8_000_000), 8199.8)
    assert approx(effective(0.0001, 100, 1_000_000), 199.99)

@test("max_rate: 한도를 넣으면 정확히 slowdown배가 된다")
def _():
    p = max_rate(200, 8_000_000, 1.1)
    assert approx(effective(p, 200, 8_000_000), 220), f"p={p}"
    assert approx(max_rate(100, 100_100, 2), 0.001)

@test("count_faults: 페이지마다 한 번씩만 센다")
def _():
    assert count_faults(range(0, 64 * 1024, 1000), 4096) == 16
    assert count_faults([0, 4095, 4096, 0, 8191], 4096) == 2
    assert count_faults([], 4096) == 0
`,
    hints: [
      "`effective`는 `(1 - p) * memory + p * fault`입니다.",
      "$(1-p)m + pf = sm$을 정리하면 $p = \\dfrac{(s-1)m}{f-m}$입니다.",
      "집합을 쓰면 `len({va // page_size for va in addresses})`로 셀 수 있습니다.",
    ],
    solution: py`
def effective(p, memory, fault):
    return (1 - p) * memory + p * fault

def max_rate(memory, fault, slowdown):
    return (slowdown - 1) * memory / (fault - memory)

def count_faults(addresses, page_size):
    return len({va // page_size for va in addresses})

print(effective(1 / 1000, 200, 8_000_000))
print(f"40만 번에 한 번 = {1 / 400_000:.2e}, 한도 = {max_rate(200, 8_000_000, 1.1):.2e}")
print(count_faults(range(0, 64 * 1024, 1000), 4096))
`,
  },
  {
    key: "ex2",
    title: "쓰기 시 복사 구현하기",
    prompt: md`
프레임을 함께 쓰다가 쓸 때만 복사하는 메모리를 완성합니다. \`self.frames\`는 \`{프레임 번호: 내용}\`, \`self.refs\`는 \`{프레임 번호: 가리키는 페이지 테이블의 수}\`입니다. 페이지 테이블은 \`{페이지 번호: 프레임 번호}\`입니다.

1. \`fork(table)\`: 같은 프레임을 가리키는 새 페이지 테이블을 돌려주고, 프레임마다 \`refs\`를 1 늘립니다. 프레임의 내용은 복사하지 않습니다.
2. \`write(table, page, value)\`: 페이지에 값을 씁니다. 그 프레임을 다른 표도 가리키면(\`refs\`가 2 이상) 새 프레임을 만들어 쓰고, 원래 프레임의 \`refs\`를 1 줄이고, \`table\`을 새 프레임으로 고친 뒤 \`True\`를 돌려줍니다. 혼자 쓰는 프레임이면 그 자리에 쓰고 \`False\`를 돌려줍니다.
`,
    starter: py`
class Memory:
    def __init__(self):
        self.frames, self.refs, self.next_frame = {}, {}, 0

    def new_frame(self, value):
        """새 프레임을 만들어 번호를 돌려줍니다."""
        number = self.next_frame
        self.frames[number], self.refs[number] = value, 1
        self.next_frame += 1
        return number

    def read(self, table, page):
        return self.frames[table[page]]

    def fork(self, table):
        # TODO: 표만 복사하고 refs를 늘립니다.
        return table

    def write(self, table, page, value):
        # TODO: 함께 쓰는 프레임이면 복사한 뒤 쓰고 True를 돌려줍니다.
        self.frames[table[page]] = value
        return False

m = Memory()
parent = {page: m.new_frame(f"p{page}") for page in range(4)}
child = m.fork(parent)
print("프레임 수", len(m.frames))
print("복사했는가", m.write(child, 0, "c0"), "프레임 수", len(m.frames))
print("부모", m.read(parent, 0), "자식", m.read(child, 0))
`,
    tests: py`
def setup():
    m = Memory()
    parent = {page: m.new_frame(f"p{page}") for page in range(4)}
    return m, parent, m.fork(parent)

@test("fork: 프레임을 늘리지 않고 함께 가리킨다")
def _():
    m, parent, child = setup()
    assert child == parent and child is not parent, "표는 새 딕셔너리여야 합니다"
    assert len(m.frames) == 4 and all(m.refs[f] == 2 for f in parent.values()), f"refs: {m.refs}"

@test("write: 쓴 페이지만 복사되고 상대에게는 보이지 않는다")
def _():
    m, parent, child = setup()
    assert m.write(child, 0, "c0") is True
    assert (m.read(parent, 0), m.read(child, 0)) == ("p0", "c0")
    assert len(m.frames) == 5 and m.refs[parent[0]] == 1 and m.refs[child[0]] == 1
    assert all(child[p] == parent[p] for p in (1, 2, 3)), "쓰지 않은 페이지는 계속 함께 씁니다"

@test("write: 혼자 쓰는 프레임은 복사하지 않는다")
def _():
    m, parent, child = setup()
    m.write(child, 0, "c0")
    assert m.write(child, 0, "c1") is False, "이미 자기 프레임입니다"
    assert m.write(parent, 0, "x") is False, "자식이 떠난 뒤에는 부모 혼자 씁니다"
    assert len(m.frames) == 5

@test("fork를 두 번 해도 서로 섞이지 않는다")
def _():
    m, parent, child = setup()
    third = m.fork(parent)
    assert m.refs[parent[1]] == 3
    m.write(parent, 1, "new")
    assert (m.read(parent, 1), m.read(child, 1), m.read(third, 1)) == ("new", "p1", "p1")
`,
    hints: [
      "`fork`에서는 `for frame in table.values(): self.refs[frame] += 1`을 실행하고 `dict(table)`을 돌려줍니다.",
      "`write`에서는 `frame = table[page]`를 얻은 뒤 `if self.refs[frame] > 1:`로 함께 쓰는지 확인합니다.",
      "복사할 때는 `self.refs[frame] -= 1`, `table[page] = self.new_frame(value)`, `return True` 순서입니다.",
    ],
    solution: py`
class Memory:
    def __init__(self):
        self.frames, self.refs, self.next_frame = {}, {}, 0

    def new_frame(self, value):
        """새 프레임을 만들어 번호를 돌려줍니다."""
        number = self.next_frame
        self.frames[number], self.refs[number] = value, 1
        self.next_frame += 1
        return number

    def read(self, table, page):
        return self.frames[table[page]]

    def fork(self, table):
        for frame in table.values():
            self.refs[frame] += 1
        return dict(table)

    def write(self, table, page, value):
        frame = table[page]
        if self.refs[frame] > 1:
            self.refs[frame] -= 1
            table[page] = self.new_frame(value)
            return True
        self.frames[frame] = value
        return False

m = Memory()
parent = {page: m.new_frame(f"p{page}") for page in range(4)}
child = m.fork(parent)
print("프레임 수", len(m.frames))
print("복사했는가", m.write(child, 0, "c0"), "프레임 수", len(m.frames))
print("부모", m.read(parent, 0), "자식", m.read(child, 0))
`,
  },
]);
