import { defineAssignment, md, py } from "../../kit";

export default defineAssignment({
  key: "mini-os-simulator",
  kind: "module",
  title: "미니 운영체제 시뮬레이터",
  summary: md`
운영체제 레슨에서 배운 스케줄러, 요구 페이징, inode 파일 시스템의 동작을 재현하는 Python 프로그램을 만듭니다. 세 부분을 각각 완성한 뒤 함께 실행합니다. 그리고 할당 시간과 프레임 수를 바꾸면서 페이지 폴트 수가 어떻게 달라지는지 측정합니다.

**핵심** 단계 세 개를 라운드 로빈 스케줄러, LRU 페이지 교체, 파일 시스템의 순서로 먼저 완료합니다. **보충** 단계에서는 세 부분을 함께 실행하고, 출력된 결과를 분석하는 글을 작성합니다.

각 단계의 설명에는 함수가 전달받는 값, 반환하는 값, 규칙, 예가 있습니다. 설명을 읽고 시작 코드에서 \`TODO\` 주석이 있는 부분을 작성합니다.
`,
  requirements: [
    "`round_robin`이 도착 시간과 문맥 교환 비용을 반영한 실행 구간을 만들고, `summary`가 평균 반환 시간, 평균 응답 시간, CPU 이용률을 계산한다.",
    "`Memory`가 여러 프로세스의 페이지를 구분하고, 빈 프레임이 없으면 LRU로 교체하며, 수정된 페이지를 교체한 횟수를 센다.",
    "`FileSystem`이 파일의 저장, 부분 읽기, 하드 링크를 처리하고, 빈 블록이 부족하면 오류를 발생시키며 아무것도 바꾸지 않는다.",
    "실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "cpu",
      title: "문맥 교환 비용이 있는 라운드 로빈",
      tier: "core",
      instructions: md`
작업을 번갈아 실행하는 라운드 로빈 스케줄러와 성능 지표를 계산하는 함수를 완성합니다. 필요한 내용은 [[lesson:round-robin-priority]]와 [[lesson:scheduling-metrics-sjf]]에서 배웠습니다. 작업을 실제로 실행하지는 않습니다. 현재 시각을 저장한 변수 \`now\`의 값을 늘리면서 각 작업이 언제 실행되는지 계산합니다.

먼저 \`round_robin(jobs, q, switch=0)\`을 완성합니다. 이 함수는 각 작업이 CPU를 사용한 실행 구간을 구합니다.

- **전달받는 값**: \`jobs\`는 \`{이름: (도착 시간, 실행 시간)}\` 딕셔너리입니다. \`q\`는 할당 시간이고, \`switch\`는 문맥 교환 한 번에 걸리는 시간입니다. 호출할 때 \`switch\`를 생략하면 0을 사용합니다.
- **반환하는 값**: \`(이름, 시작 시각, 끝 시각)\`을 실행한 순서대로 담은 리스트입니다.

규칙은 다음과 같습니다.

1. 현재 시각까지 도착한 작업을 도착한 순서대로 준비 큐 \`queue\`에 추가합니다.
2. 준비 큐가 비어 있고 아직 도착하지 않은 작업이 있으면, 현재 시각을 다음 작업의 도착 시간으로 바꾸고 1번을 다시 실행합니다.
3. 준비 큐의 맨 앞 작업을 선택합니다. **바로 앞에 실행한 작업과 다른 작업**이면 현재 시각에 \`switch\`를 먼저 더합니다. 맨 처음 실행하는 작업에는 더하지 않습니다.
4. 선택한 작업을 \`q\`와 남은 실행 시간 가운데 작은 값만큼 실행하고, 구간 하나를 결과에 추가합니다. 같은 작업이 연달아 실행되어도 구간을 합치지 않습니다.
5. 구간이 끝나면 그 시각까지 도착한 작업을 준비 큐에 먼저 추가합니다. 방금 실행한 작업에 남은 실행 시간이 있으면 그 뒤에 추가합니다.
6. 모든 작업이 끝날 때까지 반복합니다.

예를 들어 \`jobs\`가 \`{"A": (0, 5), "B": (1, 3), "C": (2, 1)}\`이고 \`q\`가 2, \`switch\`가 1이면 다음 순서로 실행됩니다. 앞 구간의 끝과 다음 구간의 시작이 1씩 차이 나는 것은 문맥 교환에 시간이 1만큼 걸리기 때문입니다.

| 작업 | 시작 | 끝 | 남은 실행 시간 | 구간이 끝난 뒤의 준비 큐 |
| --- | --- | --- | --- | --- |
| A | 0 | 2 | 3 | B, C, A |
| B | 3 | 5 | 1 | C, A, B |
| C | 6 | 7 | 0 | A, B |
| A | 8 | 10 | 1 | B, A |
| B | 11 | 12 | 0 | A |
| A | 13 | 14 | 0 | 비어 있음 |

반환값은 \`[("A", 0, 2), ("B", 3, 5), ("C", 6, 7), ("A", 8, 10), ("B", 11, 12), ("A", 13, 14)]\`입니다.

다음으로 \`summary(jobs, slices)\`를 완성합니다. 이 함수는 실행 구간에서 성능 지표 세 가지를 계산합니다.

- **전달받는 값**: \`jobs\`는 위와 같은 딕셔너리이고, \`slices\`는 \`round_robin\`이 반환한 리스트입니다.
- **반환하는 값**: \`{"turnaround": 평균 반환 시간, "response": 평균 응답 시간, "cpu": CPU 이용률}\` 딕셔너리입니다.

계산하는 방법은 다음과 같습니다.

1. 반환 시간은 작업의 마지막 구간이 끝난 시각에서 도착 시간을 뺀 값입니다.
2. 응답 시간은 작업의 첫 구간이 시작된 시각에서 도착 시간을 뺀 값입니다.
3. CPU 이용률은 모든 작업의 실행 시간을 더한 값을 마지막 구간의 끝 시각으로 나눈 값입니다.

위의 예에서 반환 시간은 A가 14 - 0 = 14, B가 12 - 1 = 11, C가 7 - 2 = 5이므로 평균은 10입니다. 응답 시간은 A가 0, B가 3 - 1 = 2, C가 6 - 2 = 4이므로 평균은 2입니다. CPU 이용률은 $(5 + 3 + 1) \div 14$로 약 0.64입니다.
`,
      cells: [
        {
          kind: "code",
          id: "cpu-code",
          label: "스케줄러와 지표",
          starter: py`
from collections import deque

def round_robin(jobs, q, switch=0):
    # 아직 도착하지 않은 작업의 이름(도착 순서)
    incoming = deque(sorted(jobs, key=lambda n: jobs[n][0]))
    # 작업마다 남은 실행 시간
    left = {name: burst for name, (_arrival, burst) in jobs.items()}
    # queue: 준비 큐, slices: 실행 구간, now: 현재 시각, last: 바로
    # 앞에 실행한 작업의 이름
    queue, slices, now, last = deque(), [], 0, None
    # TODO: 도착한 작업을 queue에 추가하고, 맨 앞 작업을 최대 q만큼
    # 실행하는 과정을 반복합니다.
    return slices

def summary(jobs, slices):
    # TODO: 작업마다 처음 시작한 시각과 마지막으로 끝난 시각을
    # 구해 세 지표를 계산합니다.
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
      title: "여러 프로세스가 함께 사용하는 물리 메모리",
      tier: "core",
      instructions: md`
여러 프로세스가 같은 물리 메모리의 프레임을 함께 사용하는 요구 페이징을 완성합니다. 필요한 내용은 [[lesson:demand-paging-faults]]와 [[lesson:page-replacement-thrashing]]에서 배웠습니다. 페이지에 처음 접근할 때 프레임을 할당하고, 빈 프레임이 없으면 LRU로 페이지를 교체합니다.

\`Memory\`는 저장할 값과 그 값을 사용하는 함수를 함께 정의한 **클래스**(class)입니다. \`Memory(frames=2)\`처럼 호출하면 \`__init__\` 함수가 아래의 값을 만듭니다. 클래스 안의 함수에서는 \`self.free\`처럼 이름 앞에 \`self.\`을 붙여 이 값을 읽고 바꿉니다.

| 이름 | 저장하는 값 |
| --- | --- |
| \`self.free\` | 빈 프레임 번호의 리스트 |
| \`self.table\` | \`{(pid, 페이지 번호): 프레임 번호}\` 딕셔너리 |
| \`self.dirty\` | 메모리에 올라온 뒤 내용이 수정된 페이지의 \`(pid, 페이지 번호)\` 집합 |
| \`self.faults\` | 페이지 폴트가 발생한 횟수 |
| \`self.writebacks\` | 교체할 페이지가 수정된 페이지여서 저장 장치에 다시 쓴 횟수 |

\`self.table\`에서는 **뒤에 있는 항목일수록 최근에 사용한 페이지**입니다. 딕셔너리는 항목을 추가한 순서를 유지하므로, 항목을 지우고 다시 추가하면 맨 뒤로 이동합니다. 따라서 맨 앞의 항목이 가장 오래전에 사용한 페이지입니다.

먼저 \`access(pid, address, write=False)\`를 완성합니다. 이 함수는 가상 주소를 물리 주소로 변환합니다.

- **전달받는 값**: \`pid\`는 프로세스의 이름이고 \`address\`는 그 프로세스의 가상 주소입니다. \`write\`는 쓰기 접근이면 \`True\`, 읽기 접근이면 \`False\`입니다.
- **반환하는 값**: 물리 주소입니다. 프레임 번호에 페이지 크기를 곱하고 오프셋을 더해 구합니다.

시작 코드의 \`divmod(address, self.page_size)\`는 주소를 페이지 크기로 나눈 몫과 나머지를 반환합니다. 몫이 페이지 번호이고 나머지가 오프셋입니다. 접근을 처리하는 규칙은 다음과 같습니다.

1. \`(pid, 페이지 번호)\`가 \`self.table\`에 있으면 적중입니다. 저장된 프레임 번호를 사용합니다.
2. 없으면 페이지 폴트이므로 \`self.faults\`를 1 늘립니다. \`self.free\`가 비어 있지 않으면 맨 앞의 프레임 번호를 꺼내 사용합니다.
3. 빈 프레임이 없으면 모든 프로세스의 페이지 가운데 가장 오래전에 사용한 페이지를 \`self.table\`에서 지우고, 그 프레임을 사용합니다.
4. 지운 페이지가 \`self.dirty\`에 있으면 저장 장치의 내용과 다르므로 다시 써야 합니다. \`self.writebacks\`를 1 늘리고 \`self.dirty\`에서도 지웁니다.
5. 적중과 폴트 모두 접근한 페이지를 \`self.table\`의 맨 뒤에 둡니다. \`write\`가 참이면 그 페이지를 \`self.dirty\`에 추가합니다.

예를 들어 \`Memory(frames=2, page_size=100)\`에서 네 번 접근하면 다음과 같습니다.

| 호출 | 페이지 번호 | 오프셋 | 결과 | 반환값 | 호출한 뒤의 \`self.table\` |
| --- | --- | --- | --- | --- | --- |
| \`access("A", 5)\` | 0 | 5 | 폴트, 빈 프레임 0 사용 | 5 | \`{("A", 0): 0}\` |
| \`access("A", 105)\` | 1 | 5 | 폴트, 빈 프레임 1 사용 | 105 | \`{("A", 0): 0, ("A", 1): 1}\` |
| \`access("B", 7)\` | 0 | 7 | 폴트, A의 0번 페이지를 교체 | 7 | \`{("A", 1): 1, ("B", 0): 0}\` |
| \`access("A", 199)\` | 1 | 99 | 적중 | 199 | \`{("B", 0): 0, ("A", 1): 1}\` |

다음으로 \`release(pid)\`를 완성합니다. 이 함수는 종료된 프로세스가 사용하던 프레임을 반납하며, 반환하는 값은 없습니다.

1. 이름이 \`pid\`인 프로세스의 페이지를 모두 \`self.table\`과 \`self.dirty\`에서 지웁니다.
2. 그 페이지들이 사용하던 프레임 번호를 \`self.free\`에 추가합니다.
3. 종료된 프로세스의 내용은 다시 사용하지 않으므로 \`self.writebacks\`는 늘리지 않습니다.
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
        self.free = list(range(frames))  # 빈 프레임 번호
        # (pid, 페이지 번호) -> 프레임 번호.
        # 뒤에 있을수록 최근에 사용한 페이지
        self.table = {}
        self.dirty = set()  # 수정된 페이지의 (pid, 페이지 번호)
        self.faults = self.writebacks = 0

    def access(self, pid, address, write=False):
        page, offset = divmod(address, self.page_size)
        # TODO: 적중과 폴트를 처리해 프레임 번호를 구하고, 페이지를
        # self.table의 맨 뒤에 둡니다.
        frame = 0
        return frame * self.page_size + offset

    def release(self, pid):
        # TODO: 이 프로세스의 페이지를 self.table과 self.dirty에서
        # 지우고, 프레임을 self.free에 추가합니다.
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
파일 이름, inode, 블록으로 이루어진 파일 시스템을 완성합니다. 필요한 내용은 [[lesson:files-directories-inodes]]와 [[lesson:file-allocation-blocks]]에서 배웠습니다. 디렉터리는 하나만 있고 모든 블록의 크기는 같습니다. 문자 하나는 1바이트로 계산합니다.

\`FileSystem\`은 다음 값을 저장합니다. 모두 \`__init__\`에서 이미 만들어 두었습니다.

| 이름 | 저장하는 값 |
| --- | --- |
| \`self.data\` | 블록의 내용을 번호 순서로 담은 리스트. \`self.data[i]\`가 \`None\`이면 \`i\`번 블록은 비어 있음 |
| \`self.inodes\` | \`{inode 번호: {"size": 파일 크기, "links": 링크 수, "blocks": 블록 번호의 리스트}}\` |
| \`self.names\` | \`{파일 이름: inode 번호}\` |
| \`self.next_inode\` | 다음에 만들 inode의 번호 |
| \`self.reads\` | 지금까지 읽은 블록의 수 |

빈 블록의 수를 반환하는 \`free()\`는 이미 완성되어 있습니다. 나머지 네 함수를 아래 순서로 완성합니다.

\`write(name, text)\`는 이름이 \`name\`인 파일에 문자열 \`text\`를 저장합니다. 반환하는 값은 없습니다. 이미 있는 파일이면 전체 내용을 \`text\`로 바꿉니다.

1. \`text\`를 블록 크기로 나누어 저장할 때 필요한 블록 수를 구합니다.
2. 필요한 블록 수가 빈 블록 수보다 많으면 \`OSError\` 예외를 발생시킵니다. 이때 **저장된 값을 아무것도 바꾸지 않습니다**.
3. 번호가 작은 빈 블록부터 차례로 내용을 저장합니다.
4. 처음 저장하는 이름이면 링크 수가 1인 inode를 새로 만들고, \`self.names\`에 이름과 inode 번호를 추가합니다. inode 번호는 \`self.next_inode\`의 값을 사용하고, 사용한 뒤 \`self.next_inode\`를 1 늘립니다.
5. 이미 있는 이름이면 **같은 inode**의 크기와 블록 번호를 새 값으로 바꿉니다. 그다음 이전 블록을 \`None\`으로 바꾸어 비웁니다.

\`read(name, offset=0, length=None)\`은 파일의 \`offset\` 위치부터 문자 \`length\`개를 읽어 문자열로 반환합니다. 위치는 0부터 셉니다.

1. \`length\`가 \`None\`이거나 읽을 범위가 파일의 끝을 넘으면 파일의 끝까지만 읽습니다.
2. 읽을 범위가 포함된 블록만 읽고, 읽은 블록의 수를 \`self.reads\`에 더합니다.

\`link(old, new)\`는 하드 링크를 만들고, \`unlink(name)\`은 파일의 이름을 지웁니다. 두 함수 모두 반환하는 값은 없습니다.

1. \`link\`는 이름 \`new\`가 \`old\`와 같은 inode를 가리키게 하고, 링크 수를 1 늘립니다.
2. \`unlink\`는 이름 \`name\`을 지우고, 링크 수를 1 줄입니다.
3. 링크 수가 0이 되면 그 파일의 블록을 모두 비우고 inode를 지웁니다.

예를 들어 블록이 8개이고 블록 크기가 4인 파일 시스템에서 \`write("a.txt", "hello, kernel")\`을 실행합니다. 문자가 13개이므로 블록 4개가 필요합니다.

| 블록 번호 | 0 | 1 | 2 | 3 | 4부터 7까지 |
| --- | --- | --- | --- | --- | --- |
| 내용 | \`"hell"\` | \`"o, k"\` | \`"erne"\` | \`"l"\` | \`None\` |

이 상태에서 \`read("a.txt", 5, 2)\`는 5번과 6번 문자인 \`", "\`를 반환합니다. 두 문자가 모두 1번 블록에 있으므로 \`self.reads\`는 1만 늘어납니다. \`link("a.txt", "b.txt")\`를 실행한 뒤 \`write("b.txt", "bye")\`를 실행하면 \`read("a.txt")\`도 \`"bye"\`를 반환합니다. 두 이름이 같은 inode를 가리키기 때문입니다.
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
        self.data = [None] * blocks  # 블록의 내용. None이면 빈 블록
        # inode 번호 -> {"size": 크기, "links": 링크 수, "blocks":
        # 블록 번호의 리스트}
        self.inodes = {}
        self.names = {}  # 파일 이름 -> inode 번호
        self.next_inode, self.reads = 1, 0

    def free(self):
        return self.data.count(None)

    def write(self, name, text):
        # TODO: 빈 블록의 수를 확인하고,
        # 새 블록에 쓴 뒤 inode를 만들거나 수정합니다.
        pass

    def read(self, name, offset=0, length=None):
        # TODO: 읽을 범위가 포함된 블록만 읽어 이어 붙인 뒤,
        # 필요한 부분만 잘라 반환합니다.
        return ""

    def link(self, old, new):
        # TODO: old와 같은 inode를 가리키는 이름 new를
        # 추가하고, 링크 수를 늘립니다.
        pass

    def unlink(self, name):
        # TODO: 이름을 지우고 링크 수를 줄입니다. 링크 수가 0이면 블록을
        # 비우고 inode를 지웁니다.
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
      title: "세 부분을 함께 실행하고 분석하기",
      tier: "supplement",
      instructions: md`
앞에서 만든 \`round_robin\`, \`Memory\`, \`FileSystem\`을 함께 실행하는 함수 \`run_system(programs, q, frames)\`를 완성합니다. 이 과제에서 프로그램은 접근할 가상 주소를 순서대로 담은 리스트입니다. 주소 하나에 접근할 때 CPU 시간을 1만큼 사용하고, 폴트를 처리하는 시간은 계산하지 않습니다. 따라서 프로그램의 실행 시간은 주소의 개수와 같습니다.

- **전달받는 값**: \`programs\`는 \`{이름: (도착 시간, [주소, ...])}\` 딕셔너리입니다. \`q\`는 할당 시간이고 \`frames\`는 프레임 수입니다.
- **반환하는 값**: 실행을 모두 마친 뒤의 \`(memory, files)\`입니다. \`memory\`는 \`Memory\`이고 \`files\`는 \`FileSystem\`입니다.

규칙은 다음과 같습니다.

1. 프로그램마다 \`(도착 시간, 주소의 개수)\`를 구해 \`round_robin\`에 전달하고 실행 구간을 구합니다. 문맥 교환 비용은 0입니다.
2. 구간마다 그 프로그램이 아직 접근하지 않은 주소부터 차례로 \`memory.access(이름, 주소)\`를 호출합니다. 호출하는 횟수는 구간의 끝 시각에서 시작 시각을 뺀 값입니다.
3. 구간에서 발생한 폴트 수를 프로그램별로 더합니다.
4. 모든 주소에 접근한 프로그램은 끝난 것입니다. \`memory.release(이름)\`으로 프레임을 반납합니다.
5. 끝난 프로그램의 폴트 수를 \`files.write\`로 \`이름.log\` 파일에 \`faults=폴트 수\` 형식으로 저장합니다.

시작 코드의 \`loop(3, 8)\`은 0번, 1번, 2번 페이지를 차례로 읽는 과정을 여덟 번 반복하는 주소 24개를 만듭니다. \`edit\`와 \`build\`는 각각 이 주소들에 접근합니다. 예를 들어 할당 시간이 6이고 프레임이 3개이면 두 프로그램의 폴트 수는 각각 12입니다. 이때 \`edit.log\`의 내용은 \`faults=12\`이고, 전체 폴트 수인 \`memory.faults\`는 24입니다.

함수를 완성하고 코드를 실행하면 프레임 수 두 가지와 할당 시간 세 가지를 조합한 여섯 경우의 전체 폴트 수가 표로 출력됩니다. 이 표를 근거로 아래의 분석을 작성합니다. 분석에 필요한 작업 집합은 [[lesson:page-replacement-thrashing]]에서, 저널은 [[lesson:crash-consistency-journaling]]에서 배웠습니다.
`,
      cells: [
        {
          kind: "code",
          id: "system-code",
          label: "통합 실행",
          starter: py`
def run_system(programs, q, frames):
    memory, files = Memory(frames), FileSystem(blocks=64, block_size=16)
    done = {name: 0 for name in programs}  # 지금까지 접근한 주소의 수
    faults = {name: 0 for name in programs}
    # TODO: 실행 구간마다 주소에 접근하고,
    # 끝난 프로그램의 프레임을 반납한 뒤 폴트 수를 파일에 저장합니다.
    return memory, files

def loop(pages, times):
    """0번부터 pages - 1번까지의 페이지를 times번 반복해 읽는 주소 목록"""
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
          prompt: "다음 세 가지를 설명해 주십시오. (1)과 (2)는 출력된 표의 폴트 수와 작업 집합의 크기를 근거로 설명합니다. (1) 프레임이 3개일 때 할당 시간을 3에서 24로 늘리면 폴트가 줄어드는 이유와 그 대신 나빠지는 점을 설명합니다. (2) 프레임이 6개일 때는 할당 시간을 바꾸어도 폴트 수가 같은 이유를 설명합니다. (3) `FileSystem`의 블록과 inode가 저장 장치에 있고, `write`가 새 블록에 쓴 뒤 inode를 수정하기 전에 전원이 꺼졌다고 가정합니다. 이때 파일 시스템에 남는 상태와, 저널을 사용해 문제를 막는 방법을 순서대로 설명합니다.",
          minChars: 250,
          template: "1. 프레임 3개에서 할당 시간의 영향:\n\n2. 프레임 6개에서 폴트 수가 같은 이유:\n\n3. 전원이 꺼졌을 때의 상태와 저널을 사용하는 방법:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "스케줄러와 지표", points: 25, guide: "도착 순서, 할당 시간, 문맥 교환 비용을 반영한 실행 구간을 만들고, 평균 반환 시간, 평균 응답 시간, CPU 이용률을 정확히 계산한다." },
    { id: "r2", label: "요구 페이징과 LRU", points: 25, guide: "프로세스별로 페이지를 구분하고 LRU로 교체하며, 교체한 페이지 가운데 수정된 페이지만 `writebacks`로 센다." },
    { id: "r3", label: "파일 시스템", points: 25, guide: "하드 링크, 부분 읽기, 블록 반납이 규칙대로 동작하고, 실패한 쓰기가 저장된 값을 바꾸지 않는다." },
    { id: "r4", label: "통합 실행", points: 10, guide: "실행 구간의 순서대로 주소에 접근하고, 끝난 프로그램의 프레임을 반납하며 폴트 수를 파일에 기록한다." },
    { id: "r5", label: "결과 분석", points: 15, guide: "작업 집합, 프레임 수, 할당 시간의 관계를 표의 수치로 설명하고, 전원이 꺼진 뒤의 상태와 저널을 사용하는 순서를 구체적으로 쓴다." },
  ],
  autoTests: [
    {
      id: "t-rr",
      taskId: "cpu",
      title: "도착 시간과 문맥 교환 비용을 반영한 실행 구간",
      code: py`
jobs = {"A": (0, 5), "B": (1, 3), "C": (2, 1)}
assert round_robin(jobs, 2) == [("A", 0, 2), ("B", 2, 4), ("C", 4, 5), ("A", 5, 7), ("B", 7, 8), ("A", 8, 9)]
assert round_robin(jobs, 2, switch=1) == [("A", 0, 2), ("B", 3, 5), ("C", 6, 7), ("A", 8, 10), ("B", 11, 12), ("A", 13, 14)]
assert round_robin({"A": (0, 5)}, 2, switch=1) == [("A", 0, 2), ("A", 2, 4), ("A", 4, 5)], "같은 작업을 이어서 실행하면 비용이 들지 않습니다"
assert round_robin({"A": (3, 1)}, 2) == [("A", 3, 4)], "도착하기 전에는 실행할 수 없습니다"
`,
      hint: "`while queue or incoming:` 안에서 규칙 1번부터 5번까지를 차례로 실행합니다. `incoming[0]`은 다음에 도착할 작업의 이름입니다. `popleft()`는 맨 앞의 이름을 지우면서 반환하므로, 실행할 작업은 `name = queue.popleft()`로 얻습니다. 구간이 끝나면 그 시각까지 도착한 작업을 `queue`에 먼저 추가합니다. 방금 실행한 작업에 남은 실행 시간이 있으면 그다음에 추가합니다. `last`에는 바로 앞에 실행한 작업의 이름을 저장합니다. `last not in (None, name)`은 맨 처음 작업이 아니고 앞의 작업과도 다르다는 뜻입니다. 이 조건이 참일 때만 `now += switch`를 실행합니다.",
    },
    {
      id: "t-summary",
      taskId: "cpu",
      title: "반환 시간, 응답 시간, CPU 이용률",
      code: py`
jobs = {"A": (0, 5), "B": (1, 3), "C": (2, 1)}
got = summary(jobs, round_robin(jobs, 2, switch=1))
assert abs(got["turnaround"] - 10) < 1e-9, f"반환 시간: {got['turnaround']}"
assert abs(got["response"] - 2) < 1e-9, f"응답 시간: {got['response']}"
assert abs(got["cpu"] - 9 / 14) < 1e-9, f"CPU 이용률: {got['cpu']}"
assert summary(jobs, round_robin(jobs, 5))["cpu"] == 1
`,
      hint: "반환 시간은 마지막 구간의 끝 시각에서, 응답 시간은 첫 구간의 시작 시각에서 도착 시간을 뺀 값입니다. 딕셔너리의 `setdefault(name, start)`는 `name`이 아직 없을 때만 값을 저장하므로 첫 구간의 시작 시각이 남습니다. 끝 시각은 구간마다 새 값으로 바꾸면 마지막 구간의 값이 남습니다.",
    },
    {
      id: "t-lru",
      taskId: "memory",
      title: "프로세스를 구분하는 LRU 교체",
      code: py`
ram = Memory(frames=2, page_size=100)
assert [ram.access("A", 5), ram.access("A", 105), ram.access("B", 7)] == [5, 105, 7], "세 번째 접근은 A의 0번 페이지를 교체하고 프레임 0을 사용합니다"
assert ram.faults == 3
assert ram.access("A", 199) == 199 and ram.faults == 3, "A의 1번 페이지는 메모리에 남아 있습니다"
assert ram.access("A", 0) == 0 and ram.faults == 4, "가장 오래전에 사용한 B의 페이지를 교체합니다"
assert set(ram.table) == {("A", 1), ("A", 0)}, f"표: {ram.table}"
`,
      hint: "`(pid, page)`를 `key`에 저장합니다. 적중이면 `frame = self.table.pop(key)`로 항목을 지우면서 프레임 번호를 얻습니다. 그다음 `self.table[key] = frame`으로 다시 추가하면 맨 뒤로 이동합니다. 폴트이고 빈 프레임이 있으면 `frame = self.free.pop(0)`으로 맨 앞의 번호를 지우면서 얻습니다. 빈 프레임이 없을 때 교체할 페이지는 딕셔너리의 첫 번째 키인 `next(iter(self.table))`입니다.",
    },
    {
      id: "t-dirty",
      taskId: "memory",
      title: "수정된 페이지를 교체한 횟수와 프레임 반납",
      code: py`
ram = Memory(frames=2, page_size=100)
ram.access("A", 0, write=True)
ram.access("A", 100)
ram.access("B", 0)
assert ram.writebacks == 1, "수정된 A의 0번 페이지를 저장 장치에 다시 써야 합니다"
ram.access("B", 100)
assert ram.writebacks == 1, "수정하지 않은 페이지는 저장 장치에 다시 쓰지 않습니다"
ram.access("B", 0, write=True)
ram.release("B")
assert ram.table == {} and sorted(ram.free) == [0, 1] and ram.writebacks == 1
ram.access("C", 0)
ram.access("C", 100)
ram.access("C", 200)
assert ram.writebacks == 1, "종료된 프로세스의 페이지를 수정된 페이지로 세면 안 됩니다"
`,
      hint: "페이지의 `(pid, page)`를 `key`라 하면, `self.dirty.add(key)`는 그 페이지를 집합에 추가합니다. 페이지를 교체하거나 `release`로 지울 때는 `self.dirty.discard(key)`로 집합에서도 지웁니다. `discard`는 `key`가 집합에 없어도 오류를 발생시키지 않습니다. 지우지 않으면 같은 페이지가 다시 메모리에 올라왔을 때 수정된 페이지로 잘못 판정합니다. `release`에서는 `for key in list(self.table):`처럼 키의 목록을 복사해 반복하고, `key[0]`이 `pid`와 같은 항목을 지웁니다. 딕셔너리를 직접 반복하면서 항목을 지우면 오류가 발생합니다.",
    },
    {
      id: "t-fs",
      taskId: "fs",
      title: "저장, 부분 읽기, 하드 링크",
      code: py`
disk = FileSystem(blocks=8, block_size=4)
disk.write("a", "hello, kernel")
assert disk.read("a") == "hello, kernel" and disk.free() == 4 and disk.reads == 4
assert disk.read("a", 5, 2) == ", " and disk.reads == 5, "5번 문자부터 두 문자는 1번 블록 하나에 있습니다"
assert disk.read("a", 7) == "kernel" and disk.read("a", 7, 100) == "kernel"
disk.link("a", "b")
disk.write("b", "bye")
assert disk.read("a") == "bye" and disk.names["a"] == disk.names["b"], "두 이름은 같은 inode입니다"
disk.unlink("a")
assert disk.read("b") == "bye" and disk.free() == 7
disk.unlink("b")
assert disk.free() == 8 and disk.inodes == {} and disk.names == {}
`,
      hint: "읽을 범위의 끝 `end`는 `length`가 `None`이면 파일 크기이고, 아니면 `offset + length`와 파일 크기 가운데 작은 값입니다. inode의 `blocks`에서 읽을 첫 위치는 `offset // self.block_size`, 마지막 위치는 `(end - 1) // self.block_size`입니다. `//`는 나눗셈의 몫을, `%`는 나머지를 구합니다. 이 블록들의 내용을 이어 붙인 문자열에서 `offset % self.block_size` 위치부터 `end - offset`개의 문자를 잘라 반환합니다.",
    },
    {
      id: "t-fs-full",
      taskId: "fs",
      title: "빈 블록이 부족하면 아무것도 바꾸지 않는다",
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
      hint: "필요한 블록 수는 `(len(text) + self.block_size - 1) // self.block_size`로 구합니다. 문자 수를 블록 크기로 나눈 몫과 같고, 나누어떨어지지 않으면 몫보다 1 큰 값이 됩니다. 값을 바꾸기 전에 이 수를 `self.free()`와 비교하고, 부족하면 `raise OSError(\"빈 블록 부족\")`을 실행합니다. 이미 있는 파일의 이전 블록은 새 내용을 모두 쓴 뒤에 비우므로, 비교할 때 빈 블록으로 세지 않습니다.",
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
assert memory.table == {} and len(memory.free) == 3, "끝난 프로그램의 프레임을 반납해야 합니다"
`,
      hint: "작업은 `{name: (arrival, len(refs)) for name, (arrival, refs) in programs.items()}`로 만듭니다. `refs`는 프로그램의 주소 리스트입니다. 구간마다 `refs[done[name]: done[name] + end - start]`에 있는 주소에 접근한 뒤 `done[name]`을 늘립니다. 접근한 뒤의 `memory.faults`에서 접근하기 전의 값을 빼면 그 구간의 폴트 수입니다. `done[name]`이 `len(refs)`와 같으면 끝난 프로그램입니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      title: "Clock 알고리즘을 사용하는 페이지 교체",
      prompt: md`
LRU 대신 참조 비트를 사용하는 Clock 알고리즘으로 페이지를 교체하고, 페이지 폴트의 횟수를 세는 함수 \`clock_faults(refs, frames)\`를 완성합니다.

- **전달받는 값**: \`refs\`는 접근할 페이지 번호를 순서대로 담은 참조열이고, \`frames\`는 프레임 수입니다.
- **반환하는 값**: 페이지 폴트가 발생한 횟수입니다.

시작 코드의 \`pages[i]\`는 \`i\`번 프레임에 있는 페이지 번호이며, \`None\`이면 빈 프레임입니다. \`used[i]\`는 그 페이지의 참조 비트입니다. \`hand\`는 다음에 검사할 프레임의 번호입니다. 0에서 시작하고, 마지막 프레임의 다음은 다시 0번 프레임입니다.

1. 접근한 페이지가 \`pages\`에 있으면 적중입니다. 그 프레임의 참조 비트를 1로 바꾸고, \`hand\`는 바꾸지 않습니다.
2. 없으면 폴트입니다. \`hand\`번 프레임이 비어 있거나 참조 비트가 0이면 그 프레임을 선택합니다.
3. \`hand\`번 프레임의 참조 비트가 1이면 0으로 바꾸고, \`hand\`를 다음 프레임으로 옮겨 2번의 검사를 반복합니다.
4. 선택한 프레임에 새 페이지를 저장하고 참조 비트를 1로 바꿉니다. 그다음 \`hand\`를 다음 프레임으로 옮깁니다.

예를 들어 \`clock_faults([1, 2, 3, 4, 2, 5, 2], 3)\`은 5를 반환합니다. 아래 표는 접근할 때마다 바뀐 값을 나타냅니다. 4에 접근할 때는 참조 비트 세 개를 모두 0으로 바꾼 뒤 0번 프레임을 선택합니다. 5에 접근할 때는 2의 참조 비트가 1이므로 2를 남기고 3을 교체합니다.

| 접근한 페이지 | 결과 | \`pages\` | \`used\` | \`hand\` |
| --- | --- | --- | --- | --- |
| 1 | 폴트 | \`[1, None, None]\` | \`[1, 0, 0]\` | 1 |
| 2 | 폴트 | \`[1, 2, None]\` | \`[1, 1, 0]\` | 2 |
| 3 | 폴트 | \`[1, 2, 3]\` | \`[1, 1, 1]\` | 0 |
| 4 | 폴트 | \`[4, 2, 3]\` | \`[1, 0, 0]\` | 1 |
| 2 | 적중 | \`[4, 2, 3]\` | \`[1, 1, 0]\` | 1 |
| 5 | 폴트 | \`[4, 2, 5]\` | \`[1, 0, 1]\` | 0 |
| 2 | 적중 | \`[4, 2, 5]\` | \`[1, 1, 1]\` | 0 |
`,
      starter: py`
def clock_faults(refs, frames):
    pages, used = [None] * frames, [0] * frames
    hand = faults = 0
    for page in refs:
        # TODO: 적중이면 참조 비트만 1로 바꿉니다. 폴트이면 hand를 옮기면서
        # 교체할 프레임을 찾습니다.
        pass
    return faults

print(clock_faults([7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1], 3))
`,
      tests: py`
LOCAL = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]

@test("지역성이 있는 참조열에서 폴트 수는 FIFO보다 적고 LRU보다 많다")
def _():
    assert clock_faults(LOCAL, 3) == 14, f"결과: {clock_faults(LOCAL, 3)}"

@test("프레임이 충분하면 페이지마다 처음 접근할 때만 폴트가 발생한다")
def _():
    assert clock_faults([1, 2, 3, 4, 5] * 3, 5) == 5
    assert clock_faults([1, 2, 3, 4, 5] * 3, 4) == 15

@test("참조 비트가 1인 페이지는 교체하지 않고 비트만 0으로 바꾼다")
def _():
    assert clock_faults([1, 2, 3, 4, 2, 5, 2], 3) == 5, "4를 넣으며 2와 3의 비트가 꺼지고, 2는 다시 쓰여 메모리에 남습니다"
`,
      hints: [
        "먼저 `page in pages`로 적중인지 확인합니다. 적중이면 `pages.index(page)`로 그 페이지가 있는 프레임 번호를 구하고, `used[pages.index(page)] = 1`을 실행합니다. 적중에서는 `faults`와 `hand`를 바꾸지 않으므로 `continue`로 다음 페이지로 넘어갑니다.",
        "폴트이면 `faults`를 1 늘린 뒤 교체할 프레임을 찾습니다. `while pages[hand] is not None and used[hand]:` 안에서 두 문장을 실행합니다. `used[hand] = 0`은 참조 비트를 0으로 바꾸고, `hand = (hand + 1) % frames`는 다음 프레임으로 옮깁니다. 반복이 끝나면 `hand`번 프레임에 새 페이지를 저장하고 참조 비트를 1로 바꾼 뒤, `hand`를 한 번 더 옮깁니다.",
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
      title: "전원이 언제 꺼져도 복구되는 쓰기",
      prompt: md`
여러 블록을 수정하는 도중에 전원이 꺼지면 일부 블록만 바뀐 상태가 남습니다. 저널은 새 내용을 원래 위치에 쓰기 전에 먼저 기록하는 별도의 공간입니다. 저널을 사용해 쓰기의 순서를 정하는 함수와, 컴퓨터를 다시 켰을 때 복구하는 함수를 완성합니다.

먼저 \`plan(updates)\`를 완성합니다.

- **전달받는 값**: \`updates\`는 \`{블록: 새 내용}\` 딕셔너리입니다.
- **반환하는 값**: 아래 네 가지 연산을 실행할 순서대로 담은 리스트입니다. \`("commit",)\`처럼 괄호 안의 값이 하나이면 값 뒤에 쉼표를 붙입니다. 쉼표가 없는 \`("commit")\`은 문자열 \`"commit"\`과 같습니다.

| 연산 | 하는 일 |
| --- | --- |
| \`("journal", 블록, 내용)\` | 블록의 새 내용을 저널에 기록합니다. |
| \`("commit",)\` | 저널에 커밋 표시를 추가합니다. |
| \`("home", 블록, 내용)\` | 블록의 원래 위치에 내용을 씁니다. |
| \`("clear",)\` | 저널을 비웁니다. |

다음으로 \`recover(home, journal)\`을 완성합니다.

- **전달받는 값**: \`home\`은 원래 위치에 저장된 \`{블록: 내용}\` 딕셔너리입니다. \`journal\`은 저널에 남은 \`("journal", 블록, 내용)\`과 \`("commit",)\`을 담은 리스트입니다.
- **반환하는 값**: 복구한 \`{블록: 내용}\`을 담은 새 딕셔너리입니다.

두 함수는 다음 규칙을 만족해야 합니다.

1. 연산은 리스트의 순서대로 하나씩 실행되고, 실행한 결과는 저장 장치에 바로 저장됩니다. 전원은 연산과 연산 사이에서만 꺼진다고 가정합니다.
2. **몇 번째 연산 뒤에 전원이 꺼져도** 복구한 결과는 모든 블록이 수정하기 전의 내용이거나, 모든 블록이 새 내용이어야 합니다.
3. 커밋 표시가 저장된 뒤에 전원이 꺼지면 모든 블록을 새 내용으로 복구합니다.

시작 코드의 \`plan\`은 원래 위치에 바로 쓰므로 규칙 2를 지키지 못합니다. 예를 들어 \`inode\`와 \`bitmap\`을 수정할 때 첫 번째 연산 뒤에 전원이 꺼지면 \`inode\`만 새 내용이 됩니다. 여기서 \`bitmap\`은 사용 중인 블록을 1, 빈 블록을 0으로 표시한 블록입니다.

\`recover\`의 입력과 결과의 예는 다음과 같습니다. 두 예는 커밋 표시가 있는지만 다릅니다.

| \`home\` | \`journal\` | 반환값 |
| --- | --- | --- |
| \`{"inode": "크기 1"}\` | \`[("journal", "inode", "크기 2")]\` | \`{"inode": "크기 1"}\` |
| \`{"inode": "크기 1"}\` | \`[("journal", "inode", "크기 2"), ("commit",)]\` | \`{"inode": "크기 2"}\` |
`,
      starter: py`
def plan(updates):
    # TODO: 지금은 원래 위치에 바로 쓰므로 중간에 전원이 꺼지면 일부만
    # 바뀝니다. 저널을 사용하는 순서로 고칩니다.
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

@test("전원이 언제 꺼져도 모두 바뀌거나 하나도 바뀌지 않는다")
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
        "원래 위치에 쓰는 도중에 전원이 꺼져도 새 내용을 다시 읽을 수 있어야 합니다. 그래서 모든 새 내용을 저널에 기록하고 커밋 표시를 추가한 뒤에 원래 위치에 씁니다. 저널은 원래 위치에 모두 쓴 뒤 마지막에 비웁니다. 커밋 표시를 먼저 추가하면 저널에 일부만 기록된 상태를 완전한 기록으로 잘못 판정합니다.",
        "`recover`는 먼저 `result = dict(home)`으로 복사본을 만듭니다. `if (\"commit\",) in journal:`일 때만 저널의 기록을 복사본에 반영합니다. 기록 하나를 `op`라 하면 `op[0]`이 `\"journal\"`일 때 `op[1]`이 블록이고 `op[2]`가 내용입니다. 커밋 표시가 없으면 복사본을 그대로 반환합니다.",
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
