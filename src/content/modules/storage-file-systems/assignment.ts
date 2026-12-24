import { defineAssignment, md, py } from "../../kit";

export default defineAssignment({
  key: "mini-os-simulator",
  kind: "module",
  title: "미니 운영체제 시뮬레이터",
  summary: md`
이 트랙에서 배운 스케줄러, 요구 페이징, inode 파일 시스템을 하나의 시뮬레이터로 만듭니다. 세 부분을 각각 완성한 뒤 하나로 묶어, 할당 시간과 프레임 수가 페이지 폴트에 주는 영향을 측정합니다.

**핵심** 단계 세 개(라운드 로빈 스케줄러, LRU 페이지 교체, 파일 시스템)를 먼저 완료하고, **보충** 단계에서 세 부분을 묶어 실행한 뒤 결과를 분석합니다.
`,
  requirements: [
    "`round_robin`이 도착 시각과 문맥 교환 비용을 반영한 실행 구간을 만들고 `summary`가 세 지표를 계산한다.",
    "`Memory`가 여러 프로세스의 페이지를 구분하고 LRU로 교체하며, 고쳐진 페이지를 내보낸 횟수를 센다.",
    "`FileSystem`이 하드 링크와 부분 읽기를 지원하고, 블록이 모자라면 아무것도 바꾸지 않는다.",
    "실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "cpu",
      title: "문맥 교환 비용이 있는 라운드 로빈",
      tier: "core",
      instructions: md`
작업을 번갈아 실행하는 스케줄러와 성능 지표를 완성합니다([[lesson:round-robin-priority]], [[lesson:scheduling-metrics-sjf]]).

- \`round_robin(jobs, q, switch=0)\`: \`jobs\`는 \`{이름: (도착, 실행 시간)}\`이고 결과는 \`[(이름, 시작, 끝), ...]\`입니다. 할당 시간을 다 쓴 작업은 그 시각까지 도착한 작업들 뒤에 줄을 섭니다. **바로 앞에 실행한 작업과 다른 작업**을 시작할 때마다 \`switch\`만큼 시간이 먼저 지나갑니다. 맨 처음 작업에는 들지 않습니다.
- \`summary(jobs, slices)\`: \`{"turnaround": 평균 반환 시간, "response": 평균 응답 시간, "cpu": CPU 사용률}\`을 돌려줍니다. CPU 사용률은 실행 시간의 합을 마지막 구간의 끝 시각으로 나눈 값입니다.
`,
      cells: [
        {
          kind: "code",
          id: "cpu-code",
          label: "스케줄러와 지표",
          starter: py`
from collections import deque

def round_robin(jobs, q, switch=0):
    incoming = deque(sorted(jobs, key=lambda n: jobs[n][0]))   # 도착 순서
    left = {name: burst for name, (_arrival, burst) in jobs.items()}
    queue, slices, now, last = deque(), [], 0, None
    # TODO: 도착한 작업을 줄 세우고, 맨 앞 작업을 많아야 q만큼 실행하는 일을 되풀이합니다.
    return slices

def summary(jobs, slices):
    # TODO: 작업마다 처음 시작한 시각과 마지막으로 끝난 시각을 구해 평균합니다.
    return {"turnaround": 0.0, "response": 0.0, "cpu": 0.0}

jobs = {"A": (0, 5), "B": (1, 3), "C": (2, 1)}
for q in (2, 5):
    slices = round_robin(jobs, q, switch=1)
    print(q, slices)
    print("  ", {k: round(v, 2) for k, v in summary(jobs, slices).items()})
`,
        },
      ],
    },
    {
      id: "memory",
      title: "여러 프로세스가 나누어 쓰는 물리 메모리",
      tier: "core",
      instructions: md`
모든 프로세스가 프레임을 함께 쓰는 요구 페이징을 완성합니다([[lesson:demand-paging-faults]], [[lesson:page-replacement-thrashing]]). \`self.table\`은 \`{(pid, 페이지 번호): 프레임 번호}\`이고, **뒤에 있을수록 최근에 쓴 페이지**입니다.

- \`access(pid, address, write=False)\`: 물리 주소를 돌려줍니다.
  - 페이지가 없으면 \`self.faults\`를 1 늘립니다. 빈 프레임이 있으면 \`self.free\`의 맨 앞을 쓰고, 없으면 가장 오래전에 쓴 페이지를 내보냅니다.
  - 내보내는 페이지가 고쳐진 적이 있으면(\`self.dirty\`) \`self.writebacks\`를 1 늘립니다.
  - 접근한 페이지는 맨 뒤로 옮기고, \`write\`가 참이면 고쳐졌다고 표시합니다.
- \`release(pid)\`: 끝난 프로세스의 프레임을 모두 \`self.free\`에 돌려줍니다. 버리는 내용이므로 \`writebacks\`는 늘리지 않습니다.
`,
      cells: [
        {
          kind: "code",
          id: "memory-code",
          label: "요구 페이징과 LRU",
          starter: py`
class Memory:
    def __init__(self, frames, page_size=4096):
        self.page_size = page_size
        self.free = list(range(frames))      # 빈 프레임 번호
        self.table = {}                      # (pid, 페이지 번호) -> 프레임 번호
        self.dirty = set()                   # 고쳐진 (pid, 페이지 번호)
        self.faults = self.writebacks = 0

    def access(self, pid, address, write=False):
        page, offset = divmod(address, self.page_size)
        # TODO: 적중과 폴트를 처리해 프레임 번호를 구하고, 페이지를 맨 뒤로 옮깁니다.
        frame = 0
        return frame * self.page_size + offset

    def release(self, pid):
        # TODO: 이 프로세스의 페이지를 표에서 지우고 프레임을 돌려줍니다.
        pass

ram = Memory(frames=2)
for pid, address in [("A", 0), ("A", 4100), ("B", 0), ("A", 4100)]:
    print(pid, address, "->", ram.access(pid, address), "폴트", ram.faults)
`,
        },
      ],
    },
    {
      id: "fs",
      title: "inode 파일 시스템",
      tier: "core",
      instructions: md`
디렉터리 하나와 고정 크기 블록으로 이루어진 파일 시스템을 완성합니다([[lesson:files-directories-inodes]], [[lesson:file-allocation-blocks]]). 한 글자를 1바이트로 봅니다. \`self.data[i]\`가 \`None\`이면 빈 블록입니다.

- \`write(name, text)\`: 내용을 블록 크기로 나누어 번호가 작은 빈 블록부터 저장합니다. 이미 있는 이름이면 **같은 inode**의 내용을 바꿉니다. 새 블록에 먼저 쓴 뒤 옛 블록을 비우며, 새 내용을 담을 빈 블록이 모자라면 \`OSError\`를 일으키고 **아무것도 바꾸지 않습니다**.
- \`read(name, offset=0, length=None)\`: \`offset\`부터 \`length\`글자(없으면 끝까지)를 돌려줍니다. 필요한 블록만 읽고, 읽은 블록의 수를 \`self.reads\`에 더합니다.
- \`link(old, new)\`와 \`unlink(name)\`: 하드 링크를 만들고 이름을 지웁니다. 링크 수가 0이 되면 블록과 inode를 비웁니다.
`,
      cells: [
        {
          kind: "code",
          id: "fs-code",
          label: "파일 시스템",
          starter: py`
class FileSystem:
    def __init__(self, blocks, block_size):
        self.block_size = block_size
        self.data = [None] * blocks          # 블록의 내용. None이면 빈 블록
        self.inodes = {}                     # 번호 -> {"size": 크기, "links": 링크 수, "blocks": 블록 번호들}
        self.names = {}                      # 이름 -> inode 번호
        self.next_inode, self.reads = 1, 0

    def free(self):
        return self.data.count(None)

    def write(self, name, text):
        # TODO: 빈 블록을 확인하고, 새 블록에 쓴 뒤 inode를 만들거나 고칩니다.
        pass

    def read(self, name, offset=0, length=None):
        # TODO: 읽을 범위가 걸친 블록만 읽어 이어 붙인 뒤 잘라 냅니다.
        return ""

    def link(self, old, new):
        # TODO: 같은 inode를 가리키는 이름을 만듭니다.
        pass

    def unlink(self, name):
        # TODO: 이름을 지우고, 링크 수가 0이면 블록과 inode를 비웁니다.
        pass

disk = FileSystem(blocks=8, block_size=4)
disk.write("a.txt", "hello, kernel")
disk.link("a.txt", "b.txt")
print(disk.read("b.txt"), disk.inodes, "빈 블록", disk.free())
`,
        },
      ],
    },
    {
      id: "system",
      title: "세 부분을 묶어 실행하고 분석하기",
      tier: "supplement",
      instructions: md`
앞에서 만든 세 부분을 묶습니다. 프로그램은 접근할 주소의 목록이고, 주소 하나에 접근하는 데 CPU 시간 1이 듭니다.

- \`run_system(programs, q, frames)\`: \`programs\`는 \`{이름: (도착, [주소, ...])}\`입니다. \`round_robin\`이 정한 구간마다 그 프로그램의 주소를 이어서 접근합니다. 프로그램이 끝나면 \`release\`로 메모리를 돌려주고, 파일 \`이름.log\`에 \`faults=그 프로그램의 폴트 수\`를 씁니다. \`(memory, files)\`를 돌려줍니다.

아래의 두 프로그램은 각각 페이지 세 개를 여덟 번 되풀이해 읽습니다. 출력된 표를 보고 분석을 작성합니다.
`,
      cells: [
        {
          kind: "code",
          id: "system-code",
          label: "통합 실행",
          starter: py`
def run_system(programs, q, frames):
    memory, files = Memory(frames), FileSystem(blocks=64, block_size=16)
    done = {name: 0 for name in programs}         # 지금까지 접근한 주소의 수
    faults = {name: 0 for name in programs}
    # TODO: 실행 구간마다 주소에 접근하고, 끝난 프로그램의 메모리를 돌려받고 기록을 남깁니다.
    return memory, files

def loop(pages, times):
    """페이지 0부터 pages - 1까지를 times번 되풀이해 읽는 주소 목록"""
    return [page * 4096 for _ in range(times) for page in range(pages)]

programs = {"edit": (0, loop(3, 8)), "build": (0, loop(3, 8))}
print("프레임  할당 시간  폴트")
for frames in (3, 6):
    for q in (3, 6, 24):
        memory, files = run_system(programs, q, frames)
        print(f"{frames:>4} {q:>9} {memory.faults:>8}")
`,
        },
        {
          kind: "text",
          id: "system-answer",
          prompt: "(1) 프레임이 3개일 때 할당 시간을 3에서 24로 늘리면 폴트가 줄어드는 까닭과 그 대가, (2) 프레임이 6개이면 할당 시간을 바꾸어도 폴트가 같은 까닭, (3) `FileSystem.write`가 새 블록에 쓴 뒤 inode를 고치기 전에 전원이 꺼지면 남는 상태와 저널로 막는 방법을 설명해 주십시오.",
          minChars: 250,
          template: "1. 프레임 3개에서 할당 시간의 영향:\n\n2. 프레임 6개에서 폴트가 같은 까닭:\n\n3. 전원이 꺼졌을 때의 상태와 저널:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "스케줄러와 지표", points: 25, guide: "도착 순서, 할당 시간, 문맥 교환 비용을 반영한 구간과 세 지표를 정확히 계산한다." },
    { id: "r2", label: "요구 페이징과 LRU", points: 25, guide: "프로세스별 페이지를 구분하고 LRU로 교체하며 고쳐진 페이지만 내보낸 횟수로 센다." },
    { id: "r3", label: "파일 시스템", points: 25, guide: "하드 링크, 부분 읽기, 공간 반납이 맞고 실패한 쓰기가 상태를 바꾸지 않는다." },
    { id: "r4", label: "통합 실행", points: 10, guide: "실행 구간에 맞추어 주소에 접근하고 끝난 프로그램의 메모리와 기록을 처리한다." },
    { id: "r5", label: "결과 분석", points: 15, guide: "작업 집합과 할당 시간의 관계를 수치로 설명하고, 전원 차단 뒤의 상태와 저널의 순서를 구체적으로 쓴다." },
  ],
  autoTests: [
    {
      id: "t-rr",
      taskId: "cpu",
      title: "도착 시각과 문맥 교환 비용을 반영한 실행 구간",
      code: py`
jobs = {"A": (0, 5), "B": (1, 3), "C": (2, 1)}
assert round_robin(jobs, 2) == [("A", 0, 2), ("B", 2, 4), ("C", 4, 5), ("A", 5, 7), ("B", 7, 8), ("A", 8, 9)]
assert round_robin(jobs, 2, switch=1) == [("A", 0, 2), ("B", 3, 5), ("C", 6, 7), ("A", 8, 10), ("B", 11, 12), ("A", 13, 14)]
assert round_robin({"A": (0, 5)}, 2, switch=1) == [("A", 0, 2), ("A", 2, 4), ("A", 4, 5)], "같은 작업을 이어서 실행하면 비용이 들지 않습니다"
assert round_robin({"A": (3, 1)}, 2) == [("A", 3, 4)], "도착하기 전에는 실행할 수 없습니다"
`,
      hint: "구간이 끝난 시각까지 도착한 작업을 `queue`에 먼저 넣고, 그다음에 방금 실행한 작업을 넣습니다. `last not in (None, name)`일 때만 `now += switch`입니다.",
    },
    {
      id: "t-summary",
      taskId: "cpu",
      title: "반환 시간, 응답 시간, CPU 사용률",
      code: py`
jobs = {"A": (0, 5), "B": (1, 3), "C": (2, 1)}
got = summary(jobs, round_robin(jobs, 2, switch=1))
assert abs(got["turnaround"] - 10) < 1e-9, f"반환 시간: {got['turnaround']}"
assert abs(got["response"] - 2) < 1e-9, f"응답 시간: {got['response']}"
assert abs(got["cpu"] - 9 / 14) < 1e-9, f"CPU 사용률: {got['cpu']}"
assert summary(jobs, round_robin(jobs, 5))["cpu"] == 1
`,
      hint: "반환 시간은 마지막 구간의 끝에서 도착 시각을, 응답 시간은 첫 구간의 시작에서 도착 시각을 뺀 값입니다. 사전의 `setdefault`를 쓰면 첫 구간만 기록됩니다.",
    },
    {
      id: "t-lru",
      taskId: "memory",
      title: "프로세스를 구분하는 LRU 교체",
      code: py`
ram = Memory(frames=2, page_size=100)
assert [ram.access("A", 5), ram.access("A", 105), ram.access("B", 7)] == [5, 105, 7], "세 번째 접근은 A의 0번 페이지를 내보내고 프레임 0을 씁니다"
assert ram.faults == 3
assert ram.access("A", 199) == 199 and ram.faults == 3, "A의 1번 페이지는 메모리에 남아 있습니다"
assert ram.access("A", 0) == 0 and ram.faults == 4, "가장 오래전에 쓴 B의 페이지를 내보냅니다"
assert set(ram.table) == {("A", 1), ("A", 0)}, f"표: {ram.table}"
`,
      hint: "적중이면 `frame = self.table.pop(key)`로 꺼낸 뒤 다시 넣어 맨 뒤로 옮깁니다. 내보낼 페이지는 `next(iter(self.table))`입니다.",
    },
    {
      id: "t-dirty",
      taskId: "memory",
      title: "고쳐진 페이지를 내보낸 횟수와 프레임 반납",
      code: py`
ram = Memory(frames=2, page_size=100)
ram.access("A", 0, write=True)
ram.access("A", 100)
ram.access("B", 0)
assert ram.writebacks == 1, "고쳐진 A의 0번 페이지를 디스크에 써야 합니다"
ram.access("B", 100)
assert ram.writebacks == 1, "고치지 않은 페이지는 쓰지 않습니다"
ram.access("B", 0, write=True)
ram.release("B")
assert ram.table == {} and sorted(ram.free) == [0, 1] and ram.writebacks == 1
ram.access("C", 0)
ram.access("C", 100)
ram.access("C", 200)
assert ram.writebacks == 1, "끝난 프로세스의 표시가 남아 있으면 안 됩니다"
`,
      hint: "페이지를 내보내거나 `release`할 때 `self.dirty`에서도 지웁니다. 다시 들어온 페이지는 고쳐지지 않은 상태로 시작합니다.",
    },
    {
      id: "t-fs",
      taskId: "fs",
      title: "저장, 부분 읽기, 하드 링크",
      code: py`
disk = FileSystem(blocks=8, block_size=4)
disk.write("a", "hello, kernel")
assert disk.read("a") == "hello, kernel" and disk.free() == 4 and disk.reads == 4
assert disk.read("a", 5, 2) == ", " and disk.reads == 5, "5번 글자부터 두 글자는 두 번째 블록 하나에 있습니다"
assert disk.read("a", 7) == "kernel" and disk.read("a", 7, 100) == "kernel"
disk.link("a", "b")
disk.write("b", "bye")
assert disk.read("a") == "bye" and disk.names["a"] == disk.names["b"], "두 이름은 같은 inode입니다"
disk.unlink("a")
assert disk.read("b") == "bye" and disk.free() == 7
disk.unlink("b")
assert disk.free() == 8 and disk.inodes == {} and disk.names == {}
`,
      hint: "읽을 첫 블록은 `offset // block_size`, 마지막 블록은 `(end - 1) // block_size`입니다. 이어 붙인 글자에서 `offset % block_size`부터 잘라 냅니다.",
    },
    {
      id: "t-fs-full",
      taskId: "fs",
      title: "블록이 모자라면 아무것도 바꾸지 않는다",
      code: py`
disk = FileSystem(blocks=4, block_size=4)
disk.write("a", "12345678")
before = (list(disk.data), dict(disk.names), {k: dict(v) for k, v in disk.inodes.items()})
for name, text in (("b", "123456789"), ("a", "123456789")):
    try:
        disk.write(name, text)
    except OSError:
        pass
    else:
        raise AssertionError(f"{name}: 빈 블록 2개로 9글자를 저장할 수 없습니다")
    assert (disk.data, disk.names, disk.inodes) == before, "실패한 쓰기는 상태를 바꾸지 않아야 합니다"
disk.write("a", "xyz")
assert disk.read("a") == "xyz" and disk.free() == 3
`,
      hint: "필요한 블록 수를 `free()`와 먼저 비교합니다. 옛 블록은 새 내용을 모두 쓴 뒤에 비웁니다.",
    },
    {
      id: "t-system",
      taskId: "system",
      title: "할당 시간과 프레임 수에 따른 폴트 수",
      code: py`
programs = {"edit": (0, loop(3, 8)), "build": (0, loop(3, 8))}
got = {(frames, q): run_system(programs, q, frames)[0].faults for frames in (3, 6) for q in (3, 6, 24)}
assert got == {(3, 3): 48, (3, 6): 24, (3, 24): 6, (6, 3): 6, (6, 6): 6, (6, 24): 6}, f"결과: {got}"
memory, files = run_system(programs, 6, 3)
assert files.read("edit.log") == "faults=12" and files.read("build.log") == "faults=12"
assert memory.table == {} and len(memory.free) == 3, "끝난 프로그램의 메모리를 돌려받아야 합니다"
`,
      hint: "`round_robin`에 넣을 작업은 `{name: (arrival, len(refs)) for name, (arrival, refs) in programs.items()}`입니다. 구간마다 `refs[done[name]: done[name] + end - start]`에 접근합니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      title: "Clock으로 바꾼 페이지 교체",
      prompt: md`
LRU 대신 참조 비트를 쓰는 Clock 알고리즘을 작성합니다. \`clock_faults(refs, frames)\`는 참조열의 폴트 수를 돌려줍니다.

- 바늘은 0번 프레임에서 시작합니다. 적중하면 참조 비트만 1로 켜고 바늘은 움직이지 않습니다.
- 폴트가 나면 바늘이 가리키는 프레임이 비어 있거나 참조 비트가 0일 때까지, 비트를 0으로 바꾸며 다음으로 넘어갑니다. 찾은 프레임에 새 페이지를 넣고 비트를 1로 켠 뒤 바늘을 한 칸 옮깁니다.
`,
      starter: py`
def clock_faults(refs, frames):
    pages, used = [None] * frames, [0] * frames
    hand = faults = 0
    for page in refs:
        # TODO: 적중이면 비트만 켭니다. 폴트이면 바늘을 돌려 내보낼 프레임을 찾습니다.
        pass
    return faults

print(clock_faults([7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1], 3))
`,
      tests: py`
LOCAL = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]

@test("지역성 있는 참조열에서는 FIFO와 LRU 사이다")
def _():
    assert clock_faults(LOCAL, 3) == 14, f"결과: {clock_faults(LOCAL, 3)}"

@test("프레임이 충분하면 처음 한 번씩만 폴트가 난다")
def _():
    assert clock_faults([1, 2, 3, 4, 5] * 3, 5) == 5
    assert clock_faults([1, 2, 3, 4, 5] * 3, 4) == 15

@test("다시 쓰인 페이지에 한 번 더 기회를 준다")
def _():
    assert clock_faults([1, 2, 3, 4, 2, 5, 2], 3) == 5, "4를 넣으며 2와 3의 비트가 꺼지고, 2는 다시 쓰여 살아남습니다"
`,
      hints: [
        "적중은 `used[pages.index(page)] = 1`로 처리합니다.",
        "폴트에서는 `while pages[hand] is not None and used[hand]: used[hand] = 0; hand = (hand + 1) % frames`로 찾습니다.",
      ],
      solution: py`
def clock_faults(refs, frames):
    pages, used = [None] * frames, [0] * frames
    hand = faults = 0
    for page in refs:
        if page in pages:
            used[pages.index(page)] = 1
            continue
        faults += 1
        while pages[hand] is not None and used[hand]:
            used[hand] = 0
            hand = (hand + 1) % frames
        pages[hand], used[hand] = page, 1
        hand = (hand + 1) % frames
    return faults

print(clock_faults([7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1], 3))
`,
    },
    {
      key: "ch2",
      title: "어느 순간에 꺼져도 복구되는 쓰기",
      prompt: md`
여러 블록을 한꺼번에 고치는 쓰기의 순서를 정하고, 다시 켰을 때 복구하는 함수를 작성합니다.

1. \`plan(updates)\`: \`{블록: 새 내용}\`을 반영하는 쓰기를 차례로 담은 리스트를 돌려줍니다. 쓸 수 있는 연산은 네 가지입니다.
   - \`("journal", 블록, 내용)\`: 저널에 기록을 더합니다.
   - \`("commit",)\`: 저널에 커밋 표시를 더합니다.
   - \`("home", 블록, 내용)\`: 원래 위치에 씁니다.
   - \`("clear",)\`: 저널을 비웁니다.
2. \`recover(home, journal)\`: 저널에 남은 기록(\`("journal", 블록, 내용)\`과 \`("commit",)\`)을 보고 복구한 새 딕셔너리를 돌려줍니다.

연산은 하나씩 차례로 저장됩니다. **몇 번째 연산 뒤에 꺼져도** 복구한 결과가 고치기 전 전체이거나 고친 뒤 전체여야 합니다.
`,
      starter: py`
def plan(updates):
    # TODO: 지금은 원래 위치에 바로 써서 중간에 꺼지면 일부만 바뀝니다.
    return [("home", block, text) for block, text in updates.items()]

def recover(home, journal):
    # TODO: 커밋 표시가 있을 때만 저널의 내용을 반영합니다.
    return dict(home)

print(plan({"inode": "크기 2", "bitmap": "1100"}))
`,
      tests: py`
OLD = {"inode": "크기 1", "bitmap": "1000", "data": "-"}
UPDATES = {"inode": "크기 2", "bitmap": "1100", "data": "새 내용"}
NEW = {**OLD, **UPDATES}

def crash_after(steps):
    home, journal = dict(OLD), []
    for op in plan(UPDATES)[:steps]:
        if op[0] == "home":
            home[op[1]] = op[2]
        elif op[0] == "clear":
            journal.clear()
        else:
            journal.append(op)
    return recover(home, journal)

@test("끝까지 실행하면 모두 바뀐다")
def _():
    assert crash_after(99) == NEW

@test("어느 순간에 꺼져도 전부 아니면 전무다")
def _():
    for steps in range(len(plan(UPDATES)) + 1):
        got = crash_after(steps)
        assert got in (OLD, NEW), f"연산 {steps}번 뒤에 꺼지면 일부만 바뀝니다: {got}"

@test("커밋한 뒤에는 새 내용이 남는다")
def _():
    ops = plan(UPDATES)
    assert ("commit",) in ops, "커밋 표시가 필요합니다"
    for steps in range(ops.index(("commit",)) + 1, len(ops) + 1):
        assert crash_after(steps) == NEW, f"커밋 뒤 연산 {steps}번에서 꺼졌는데 새 내용이 없습니다"
`,
      hints: [
        "순서는 저널에 모두 기록, 커밋, 원래 위치에 모두 쓰기, 저널 비우기입니다.",
        "`recover`는 `if (\"commit\",) in journal:`일 때 `(\"journal\", 블록, 내용)` 기록을 `home`의 복사본에 반영합니다.",
      ],
      solution: py`
def plan(updates):
    journal = [("journal", block, text) for block, text in updates.items()]
    home = [("home", block, text) for block, text in updates.items()]
    return [*journal, ("commit",), *home, ("clear",)]

def recover(home, journal):
    result = dict(home)
    if ("commit",) in journal:
        result.update({op[1]: op[2] for op in journal if op[0] == "journal"})
    return result

print(plan({"inode": "크기 2", "bitmap": "1100"}))
`,
    },
  ],
});
