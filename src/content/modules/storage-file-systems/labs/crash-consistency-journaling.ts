import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "저널로 복구하기",
    prompt: md`
전원이 꺼진 뒤 저널을 읽어 디스크를 복구하는 함수 \`recover\`와, 버려지는 트랜잭션을 찾는 함수 \`lost\`를 완성합니다. 여러 트랜잭션을 동시에 진행하면 저널에 기록이 섞이므로, 기록마다 트랜잭션 번호가 있습니다.

| 기록 | 뜻 |
| --- | --- |
| \`("begin", 번호)\` | 트랜잭션을 시작했다 |
| \`("write", 번호, 블록, 내용)\` | 블록의 새 내용을 기록했다 |
| \`("commit", 번호)\` | 트랜잭션을 커밋했다 |

**전달받는 값**

- \`disk\`: 블록의 이름과 내용을 저장한 딕셔너리
- \`journal\`: 위의 기록을 순서대로 저장한 리스트

**반환하는 값과 규칙**

1. \`recover(disk, journal)\`: 저널을 앞에서부터 읽어 복구한 디스크를 새 딕셔너리로 반환합니다.
   - 커밋된 트랜잭션의 내용만 반영합니다.
   - 시작한 순서가 아니라 커밋된 순서대로 반영합니다. 두 트랜잭션이 같은 블록을 변경했으면 나중에 커밋한 값이 남습니다.
   - 전달받은 \`disk\`는 변경하지 않습니다.
2. \`lost(journal)\`: 시작했지만 커밋되지 않은 트랜잭션의 번호를 작은 순서대로 저장한 리스트를 반환합니다.

**예**: 시작 코드의 저널에서 1번은 커밋되었고 2번은 커밋되지 않았습니다. \`recover\`의 결과는 \`{'inode': '크기 2', 'bitmap': '1100'}\`이고 \`lost\`의 결과는 \`[2]\`입니다.
`,
    starter: py`
def recover(disk, journal):
    result, pending = dict(disk), {}
    for record in journal:
        kind, number = record[0], record[1]
        # TODO: write의 내용은 번호별로 pending에 저장하고,
        # commit이면 그 번호의 내용을 result에 반영합니다.
    return result

def lost(journal):
    # TODO: begin 기록의 번호 가운데 commit 기록이 없는 번호를 찾습니다.
    return []

journal = [
    ("begin", 1), ("write", 1, "inode", "크기 2"),
    ("begin", 2), ("write", 2, "inode", "크기 9"),
    ("write", 1, "bitmap", "1100"), ("commit", 1),
]
print(recover({"inode": "크기 1", "bitmap": "1000"}, journal))
print(lost(journal))
`,
    tests: py`
DISK = {"A": 1, "B": 1}

@test("recover: 커밋된 트랜잭션만 반영한다")
def _():
    journal = [("begin", 1), ("write", 1, "A", 2), ("commit", 1), ("begin", 2), ("write", 2, "B", 9)]
    assert recover(DISK, journal) == {"A": 2, "B": 1}, f"결과: {recover(DISK, journal)}"
    assert DISK == {"A": 1, "B": 1}, "전달받은 disk를 변경하지 않아야 합니다"

@test("recover: 기록이 섞여 있어도 번호로 구분한다")
def _():
    journal = [
        ("begin", 1), ("begin", 2), ("write", 2, "A", 20), ("write", 1, "A", 10),
        ("write", 1, "B", 11), ("commit", 2), ("commit", 1),
    ]
    assert recover(DISK, journal) == {"A": 10, "B": 11}, "나중에 커밋한 1번의 값이 남아야 합니다"
    assert recover(DISK, journal[:-1]) == {"A": 20, "B": 1}

@test("recover: 같은 저널로 여러 번 복구해도 결과가 같다")
def _():
    journal = [("begin", 1), ("write", 1, "A", 2), ("write", 1, "A", 3), ("commit", 1)]
    once = recover(DISK, journal)
    assert once == {"A": 3, "B": 1} and recover(once, journal) == once

@test("lost: 커밋되지 않은 트랜잭션의 번호를 찾는다")
def _():
    journal = [("begin", 3), ("begin", 1), ("commit", 3), ("begin", 2)]
    assert lost(journal) == [1, 2], f"결과: {lost(journal)}"
    assert lost([]) == []
`,
    hints: [
      "`recover`부터 작성합니다. 커밋 표시를 읽기 전에는 그 트랜잭션을 반영할지 알 수 없습니다. 그래서 `write`의 내용을 트랜잭션 번호별로 `pending`에 저장해 둡니다. `begin`이면 그 번호의 빈 딕셔너리를 만들고, `write`이면 블록과 내용을 추가하고, `commit`이면 `result`에 반영합니다.",
      "`write`를 읽을 때 `result`를 바로 변경하면 커밋되지 않은 내용까지 반영됩니다. `begin`에서는 `pending[number] = {}`, `write`에서는 `pending[number][record[2]] = record[3]`만 실행합니다.",
      "`commit`에서는 `result.update(pending.pop(number))`를 실행합니다. `pop`은 그 번호의 내용을 반환하면서 `pending`에서 삭제합니다. `lost`는 `begun = {r[1] for r in journal if r[0] == \"begin\"}`으로 시작한 번호의 집합을 만듭니다. 커밋한 번호의 집합 `committed`도 같은 방법으로 만든 뒤 `sorted(begun - committed)`를 반환합니다. 집합의 `-`는 앞에만 있는 값을 남깁니다.",
    ],
    solution: py`
def recover(disk, journal):
    result, pending = dict(disk), {}
    for record in journal:
        kind, number = record[0], record[1]
        if kind == "begin":
            pending[number] = {}
        elif kind == "write":
            pending[number][record[2]] = record[3]
        elif kind == "commit":
            result.update(pending.pop(number))
    return result

def lost(journal):
    begun = {r[1] for r in journal if r[0] == "begin"}
    committed = {r[1] for r in journal if r[0] == "commit"}
    return sorted(begun - committed)

journal = [
    ("begin", 1), ("write", 1, "inode", "크기 2"),
    ("begin", 2), ("write", 2, "inode", "크기 9"),
    ("write", 1, "bitmap", "1100"), ("commit", 1),
]
print(recover({"inode": "크기 1", "bitmap": "1000"}, journal))
print(lost(journal))
`,
  },
  {
    key: "ex2",
    title: "전원이 언제 꺼져도 안전한 저장",
    prompt: md`
파일의 내용을 안전하게 바꾸는 함수 \`safe_save(fs, name, text)\`를 완성합니다. \`fs\`는 정해진 횟수의 연산을 실행한 뒤 전원이 꺼지는 상황을 재현하는 객체(데이터와 함수를 묶은 값)입니다. 이 객체를 만드는 클래스 \`CrashFS\`는 시작 코드에 있으며 수정하지 않습니다.

\`fs.disk\`는 디스크에 저장되어 다시 켰을 때 남는 내용이고, \`fs.cache\`는 전원이 꺼지면 사라지는 내용입니다. 사용할 수 있는 연산은 세 가지입니다.

| 연산 | 디스크의 변화 |
| --- | --- |
| \`fs.write(name, text)\` | 파일의 옛 내용이 지워져 빈 파일이 됩니다. 새 내용은 캐시에만 있습니다 |
| \`fs.fsync(name)\` | 캐시에 있는 그 파일의 내용을 디스크에 저장합니다 |
| \`fs.rename(old, new)\` | 파일의 이름을 \`old\`에서 \`new\`로 한 번에 바꿉니다. 캐시의 내용을 저장하지는 않습니다. 바뀐 이름은 디스크에 바로 저장되므로, 이 실습에서는 디렉터리의 \`fsync\`가 필요하지 않습니다 |

**전달받는 값**: 위의 객체 \`fs\`, 파일의 이름 \`name\`, 새 내용 \`text\`

**반환하는 값**: 없습니다. \`fs\`의 연산을 알맞은 순서로 호출합니다.

**규칙**

1. 어느 연산 뒤에 전원이 꺼져도 \`fs.disk[name]\`은 옛 내용 전체이거나 새 내용 전체여야 합니다.
2. 끝까지 실행되면 \`fs.disk[name]\`은 새 내용이어야 합니다.
3. 끝까지 실행된 뒤 임시 파일이 남지 않아야 하고, 다른 파일은 변경하지 않아야 합니다.

**예**: 시작 코드는 \`write\`로 원래 파일을 바로 변경합니다. 연산 1번 뒤에 꺼지면 \`''\`(빈 내용)이 출력됩니다. 올바르게 완성하면 연산 0, 1, 2번 뒤에는 \`'옛 내용'\`, 3번 뒤에는 \`'새 내용'\`이 출력됩니다.
`,
    starter: py`
class PowerOff(Exception):
    pass

class CrashFS:
    def __init__(self, files, steps=99):
        self.disk, self.cache, self.steps = dict(files), dict(files), steps

    def _step(self):
        if self.steps == 0:
            raise PowerOff()
        self.steps -= 1

    def write(self, name, text):
        self._step()
        self.disk[name], self.cache[name] = "", text

    def fsync(self, name):
        self._step()
        self.disk[name] = self.cache[name]

    def rename(self, old, new):
        self._step()
        self.disk[new], self.cache[new] = self.disk.pop(old), self.cache.pop(old)

def safe_save(fs, name, text):
    # TODO: 지금은 write 직후에 전원이 꺼지면 빈 파일이 남습니다.
    # 임시 파일을 사용하도록 고칩니다.
    fs.write(name, text)
    fs.fsync(name)

for steps in range(4):
    fs = CrashFS({"config": "옛 내용"}, steps)
    try:
        safe_save(fs, "config", "새 내용")
    except PowerOff:
        pass
    print(f"연산 {steps}번 뒤에 꺼짐:", repr(fs.disk["config"]))
`,
    tests: py`
def crash_after(steps):
    fs = CrashFS({"config": "옛 내용", "other": "그대로"}, steps)
    try:
        safe_save(fs, "config", "새 내용")
    except PowerOff:
        return fs, False
    return fs, True

@test("끝까지 실행하면 새 내용이 저장된다")
def _():
    fs, finished = crash_after(99)
    assert finished and fs.disk.get("config") == "새 내용", f"결과: {fs.disk}"

@test("어느 순간에 꺼져도 온전한 내용이 남는다")
def _():
    for steps in range(10):
        fs, finished = crash_after(steps)
        got = fs.disk.get("config")
        assert got in ("옛 내용", "새 내용"), f"연산 {steps}번 뒤에 꺼지면 {got!r}만 남습니다"
        if finished:
            break

@test("다른 파일은 그대로 두고 임시 파일을 남기지 않는다")
def _():
    fs, _finished = crash_after(99)
    assert fs.disk == {"config": "새 내용", "other": "그대로"}, f"결과: {fs.disk}"
`,
    hints: [
      "원래 파일에 `write`를 실행하면 옛 내용이 바로 지워집니다. 새 내용이 디스크에 저장될 때까지 원래 파일을 변경하지 않아야 합니다. 그래서 `temp = name + \".tmp\"`처럼 다른 이름의 임시 파일에 먼저 씁니다.",
      "이름을 바꾸기 전에 임시 파일을 `fsync`로 저장해야 합니다. `rename`은 캐시의 내용을 디스크에 저장하지 않습니다. `fsync`보다 `rename`을 먼저 실행하면, 이름을 바꾼 직후에 꺼졌을 때 빈 파일이 남습니다.",
      "`fs.write(temp, text)`, `fs.fsync(temp)`, `fs.rename(temp, name)`을 이 순서로 호출합니다. 이름을 바꾸면 임시 파일의 이름이 없어지므로 따로 삭제하지 않습니다.",
    ],
    solution: py`
class PowerOff(Exception):
    pass

class CrashFS:
    def __init__(self, files, steps=99):
        self.disk, self.cache, self.steps = dict(files), dict(files), steps

    def _step(self):
        if self.steps == 0:
            raise PowerOff()
        self.steps -= 1

    def write(self, name, text):
        self._step()
        self.disk[name], self.cache[name] = "", text

    def fsync(self, name):
        self._step()
        self.disk[name] = self.cache[name]

    def rename(self, old, new):
        self._step()
        self.disk[new], self.cache[new] = self.disk.pop(old), self.cache.pop(old)

def safe_save(fs, name, text):
    temp = name + ".tmp"
    fs.write(temp, text)
    fs.fsync(temp)
    fs.rename(temp, name)

for steps in range(4):
    fs = CrashFS({"config": "옛 내용"}, steps)
    try:
        safe_save(fs, "config", "새 내용")
    except PowerOff:
        pass
    print(f"연산 {steps}번 뒤에 꺼짐:", repr(fs.disk["config"]))
`,
  },
]);
