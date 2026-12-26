import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "폴트 비율과 유효 접근 시간",
    prompt: md`
페이지 폴트가 메모리 접근 시간에 주는 영향을 계산하는 세 함수를 완성합니다. 시간의 단위는 모두 ns입니다.

**전달받는 값**

- \`p\`: 전체 접근 가운데 폴트가 일어나는 비율입니다. 0이면 폴트가 없습니다.
- \`memory\`: 폴트가 없을 때 메모리 접근 한 번에 걸리는 시간입니다.
- \`fault\`: 폴트 한 번에 걸리는 시간입니다. \`memory\`보다 큽니다.
- \`slowdown\`: 허용하는 배수입니다. 1.1이면 \`memory\`의 1.1배까지 허용합니다.
- \`addresses\`: 프로그램이 차례로 접근하는 주소들입니다.
- \`page_size\`: 페이지의 크기(바이트)입니다.

**반환하는 값**

1. \`effective(p, memory, fault)\`: 유효 접근 시간을 반환합니다.
2. \`max_rate(memory, fault, slowdown)\`: 유효 접근 시간을 \`memory\`의 \`slowdown\`배 이하로 유지할 수 있는 **가장 큰** 폴트 비율을 반환합니다.
3. \`count_faults(addresses, page_size)\`: 주소에 차례로 접근할 때 일어나는 폴트의 수를 반환합니다. 처음에는 메모리에 페이지가 하나도 없습니다. 한 번 올라온 페이지는 내보내지 않습니다.

**입력과 결과의 예**

- \`effective(1 / 1000, 200, 8_000_000)\`은 8199.8입니다.
- \`max_rate(100, 100_100, 2)\`는 0.001입니다.
- \`count_faults([0, 4095, 4096, 0, 8191], 4096)\`은 2입니다. 페이지 0과 1에만 접근하기 때문입니다.
`,
    starter: py`
def effective(p, memory, fault):
    # TODO: 폴트가 없을 때의 시간에 (1 - p)를, 있을 때의
    # 시간에 p를 곱해 더합니다.
    return 0.0

def max_rate(memory, fault, slowdown):
    # TODO: 유효 접근 시간이 slowdown * memory와 같아지는 p를 구합니다.
    return 0.0

def count_faults(addresses, page_size):
    # TODO: 주소를 페이지 번호로 바꾸고,
    # 서로 다른 페이지 번호의 수를 셉니다.
    return 0

print(effective(1 / 1000, 200, 8_000_000))
# :.2e는 작은 수를 2.50e-06처럼 출력합니다. 2.50에 0.000001을 곱한
# 수, 곧 0.0000025입니다.
print(f"40만 번에 한 번 = {1 / 400_000:.2e}, 한도 = {max_rate(200, 8_000_000, 1.1):.2e}")
print(count_faults(range(0, 64 * 1024, 1000), 4096))
`,
    tests: py`
@test("effective: 폴트 비율에 따라 유효 접근 시간을 계산한다")
def _():
    assert approx(effective(0, 200, 8_000_000), 200)
    assert approx(effective(1 / 1000, 200, 8_000_000), 8199.8)
    assert approx(effective(0.0001, 100, 1_000_000), 199.99)

@test("max_rate: 반환한 비율로 계산하면 정확히 slowdown배가 된다")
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
      "`effective`부터 완성합니다. 폴트가 없는 접근의 비율 `1 - p`에는 `memory`를, 폴트가 일어나는 비율 `p`에는 `fault`를 곱해 더합니다. `max_rate`는 이 결과가 `slowdown * memory`와 같아지는 `p`입니다. `count_faults`는 접근한 주소를 페이지 번호로 바꾼 뒤, 서로 다른 번호가 몇 개인지 셉니다.",
      "`memory`를 $m$, `fault`를 $f$, `slowdown`을 $s$라 하면 $(1-p)m + pf = sm$입니다. 왼쪽을 $m + p(f-m)$으로 정리하면 $p = \\dfrac{(s-1)m}{f-m}$입니다. 분모는 `fault`가 아니라 `fault - memory`입니다. `count_faults`에서는 같은 페이지를 두 번 세지 않도록 주의합니다.",
      "`effective`는 `(1 - p) * memory + p * fault`를 반환합니다. `max_rate`는 `(slowdown - 1) * memory / (fault - memory)`를 반환합니다. 집합은 같은 값을 한 번만 저장하므로, `count_faults`는 `len({va // page_size for va in addresses})`를 반환하면 됩니다.",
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
부모와 자식이 프레임을 함께 사용하다가, 어느 한쪽이 값을 쓸 때 그 페이지만 새 프레임으로 바꾸는 메모리를 만듭니다. \`Memory\` 클래스의 두 함수 \`fork\`와 \`write\`를 완성합니다. 클래스는 데이터와 그 데이터를 다루는 함수를 묶어 정의하는 문법입니다. \`self.frames\`처럼 \`self.\`으로 시작하는 이름은 묶여 있는 데이터나 함수입니다.

**사용하는 데이터**

- \`self.frames\`: \`{프레임 번호: 내용}\`인 딕셔너리입니다. 이 실습에서는 페이지의 내용을 값 하나로 나타냅니다.
- \`self.refs\`: \`{프레임 번호: 그 프레임을 가리키는 페이지 테이블의 수}\`인 딕셔너리입니다.
- \`table\`: \`{페이지 번호: 프레임 번호}\`인 딕셔너리로, 프로세스 하나의 페이지 테이블입니다.
- \`self.new_frame(value)\`: 이미 작성된 함수입니다. \`value\`를 저장한 새 프레임을 만들고 그 번호를 반환합니다. 새 프레임의 \`refs\`는 1입니다.

**작성할 함수**

1. \`fork(table)\`: \`table\`과 같은 프레임을 가리키는 새 딕셔너리를 반환합니다. \`table\`에 있는 프레임마다 \`refs\`를 1 늘립니다. 프레임은 새로 만들지 않습니다.
2. \`write(table, page, value)\`: 페이지 \`page\`에 \`value\`를 씁니다. 그 페이지가 가리키는 프레임의 \`refs\`에 따라 다음과 같이 처리합니다.
   - \`refs\`가 2 이상이면 다른 페이지 테이블도 사용하는 프레임입니다. 원래 프레임의 \`refs\`를 1 줄이고, \`value\`를 저장한 새 프레임을 만듭니다. \`table\`이 새 프레임을 가리키게 한 뒤 \`True\`를 반환합니다.
   - \`refs\`가 1이면 그 프레임의 내용을 \`value\`로 바꾸고 \`False\`를 반환합니다.

**결과의 예**: 완성한 뒤 실행하면 \`프레임 수 4\`, \`복사했는가 True 프레임 수 5\`, \`부모 p0 자식 c0\`이 한 줄씩 출력됩니다.
`,
    starter: py`
class Memory:
    def __init__(self):
        self.frames, self.refs, self.next_frame = {}, {}, 0

    def new_frame(self, value):
        """value를 저장한 새 프레임을 만들고 번호를 반환합니다."""
        number = self.next_frame
        self.frames[number], self.refs[number] = value, 1
        self.next_frame += 1
        return number

    def read(self, table, page):
        return self.frames[table[page]]

    def fork(self, table):
        # TODO: 프레임마다 refs를 1 늘리고, 페이지
        # 테이블의 복사본을 반환합니다.
        return table

    def write(self, table, page, value):
        # TODO: refs가 2 이상이면 새 프레임을 만들어
        # 저장하고 True를 반환합니다.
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

@test("fork: 프레임을 새로 만들지 않고 같은 프레임을 가리킨다")
def _():
    m, parent, child = setup()
    assert child == parent and child is not parent, "fork는 내용이 같은 새 딕셔너리를 반환해야 합니다"
    assert len(m.frames) == 4 and all(m.refs[f] == 2 for f in parent.values()), f"refs: {m.refs}"

@test("write: 값을 쓴 페이지만 새 프레임으로 바뀌고 부모의 값은 그대로다")
def _():
    m, parent, child = setup()
    assert m.write(child, 0, "c0") is True
    assert (m.read(parent, 0), m.read(child, 0)) == ("p0", "c0")
    assert len(m.frames) == 5 and m.refs[parent[0]] == 1 and m.refs[child[0]] == 1
    assert all(child[p] == parent[p] for p in (1, 2, 3)), "값을 쓰지 않은 페이지는 계속 같은 프레임을 가리켜야 합니다"

@test("write: refs가 1인 프레임에는 바로 쓴다")
def _():
    m, parent, child = setup()
    m.write(child, 0, "c0")
    assert m.write(child, 0, "c1") is False, "자식의 페이지 0은 이미 새 프레임이므로 다시 복사하지 않습니다"
    assert m.write(parent, 0, "x") is False, "자식이 새 프레임을 사용하므로 원래 프레임의 refs는 1입니다"
    assert len(m.frames) == 5

@test("fork를 두 번 호출해도 다른 프로세스의 값은 바뀌지 않는다")
def _():
    m, parent, child = setup()
    third = m.fork(parent)
    assert m.refs[parent[1]] == 3
    m.write(parent, 1, "new")
    assert (m.read(parent, 1), m.read(child, 1), m.read(third, 1)) == ("new", "p1", "p1")
`,
    hints: [
      "`fork`부터 완성합니다. `table`에 있는 모든 프레임의 `refs`를 1씩 늘린 다음, `table`과 내용이 같은 새 딕셔너리를 반환합니다. `write`에서는 먼저 `table[page]`로 프레임 번호를 구합니다. 그 프레임의 `refs`가 2 이상인지 확인해 두 경우로 나눕니다.",
      "`fork`에서 `return table`을 그대로 두면 부모와 자식이 딕셔너리 하나를 함께 사용하므로, 자식의 표를 바꿀 때 부모의 표도 바뀝니다. `dict(table)`로 새 딕셔너리를 만듭니다. `write`에서는 원래 프레임의 `refs`를 줄여야 합니다. `table[page]`를 바꾼 뒤에는 원래 번호를 알 수 없으므로, 먼저 `frame = table[page]`에 저장합니다.",
      "`fork`는 `for frame in table.values(): self.refs[frame] += 1`을 실행하고 `dict(table)`을 반환합니다. `write`는 `if self.refs[frame] > 1:`이 참이면 `self.refs[frame] -= 1`, `table[page] = self.new_frame(value)`, `return True`를 차례로 실행합니다. 아니면 `self.frames[frame] = value`를 실행하고 `False`를 반환합니다.",
    ],
    solution: py`
class Memory:
    def __init__(self):
        self.frames, self.refs, self.next_frame = {}, {}, 0

    def new_frame(self, value):
        """value를 저장한 새 프레임을 만들고 번호를 반환합니다."""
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
