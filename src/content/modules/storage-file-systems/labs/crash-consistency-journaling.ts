import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "저널로 복구하기",
    prompt: md`
저널에는 여러 트랜잭션의 기록이 섞여 있을 수 있으므로 기록마다 번호가 붙어 있습니다.

- \`("begin", 번호)\`, \`("write", 번호, 블록, 내용)\`, \`("commit", 번호)\`

1. \`recover(disk, journal)\`: 저널을 앞에서부터 읽어 **커밋된 트랜잭션만**, **커밋된 순서대로** 반영한 새 딕셔너리를 돌려줍니다. \`disk\`는 바꾸지 않습니다.
2. \`lost(journal)\`: 시작했지만 커밋되지 않아 버려지는 트랜잭션의 번호를 작은 순서로 돌려줍니다.
`,
    starter: py`
def recover(disk, journal):
    result, pending = dict(disk), {}
    for record in journal:
        kind, number = record[0], record[1]
        # TODO: write는 번호마다 모아 두고, commit을 만나면 그 번호의 내용을 반영합니다.
    return result

def lost(journal):
    # TODO: begin한 번호에서 commit한 번호를 뺍니다.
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

@test("recover: 커밋된 묶음만 반영한다")
def _():
    journal = [("begin", 1), ("write", 1, "A", 2), ("commit", 1), ("begin", 2), ("write", 2, "B", 9)]
    assert recover(DISK, journal) == {"A": 2, "B": 1}, f"결과: {recover(DISK, journal)}"
    assert DISK == {"A": 1, "B": 1}, "입력을 바꾸지 않아야 합니다"

@test("recover: 기록이 섞여 있어도 번호로 구분한다")
def _():
    journal = [
        ("begin", 1), ("begin", 2), ("write", 2, "A", 20), ("write", 1, "A", 10),
        ("write", 1, "B", 11), ("commit", 2), ("commit", 1),
    ]
    assert recover(DISK, journal) == {"A": 10, "B": 11}, "나중에 커밋한 1번의 값이 남아야 합니다"
    assert recover(DISK, journal[:-1]) == {"A": 20, "B": 1}

@test("recover: 여러 번 해도 결과가 같다")
def _():
    journal = [("begin", 1), ("write", 1, "A", 2), ("write", 1, "A", 3), ("commit", 1)]
    once = recover(DISK, journal)
    assert once == {"A": 3, "B": 1} and recover(once, journal) == once

@test("lost: 버려지는 트랜잭션을 찾는다")
def _():
    journal = [("begin", 3), ("begin", 1), ("commit", 3), ("begin", 2)]
    assert lost(journal) == [1, 2], f"결과: {lost(journal)}"
    assert lost([]) == []
`,
    hints: [
      "`begin`에서 `pending[number] = {}`를 만들고, `write`에서 `pending[number][record[2]] = record[3]`을 넣습니다.",
      "`commit`에서 `result.update(pending.pop(number))`를 실행하면 커밋된 순서대로 반영됩니다.",
      "`lost`는 집합 두 개의 차를 `sorted`로 정렬하면 됩니다.",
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
    title: "언제 꺼져도 안전한 저장",
    prompt: md`
\`CrashFS\`는 정해진 횟수의 연산 뒤에 전원이 꺼지는 파일 시스템입니다. \`fs.disk\`는 다시 켰을 때 남는 내용입니다.

- \`fs.write(name, text)\`: 덮어씁니다. 디스크의 옛 내용은 사라지고 새 내용은 캐시에만 있습니다.
- \`fs.fsync(name)\`: 캐시의 내용을 디스크에 저장합니다.
- \`fs.rename(old, new)\`: 이름을 한 번에 바꿉니다. 내용은 저장하지 않습니다.

\`safe_save(fs, name, text)\`를 완성합니다. **어느 연산 뒤에 꺼져도** \`fs.disk[name]\`이 옛 내용 전체이거나 새 내용 전체여야 합니다. 끝까지 실행되면 새 내용이 저장되고 임시 파일은 남지 않아야 합니다.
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
    # TODO: 지금은 write 직후에 꺼지면 빈 파일이 남습니다. 임시 파일을 써서 고칩니다.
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
      "`temp = name + \".tmp\"`에 먼저 쓰면 원래 파일은 건드리지 않습니다.",
      "이름을 바꾸기 전에 임시 파일을 `fsync`해야 합니다. 순서가 바뀌면 이름을 바꾼 직후에 꺼졌을 때 빈 내용이 남습니다.",
      "연산은 `write`, `fsync`, `rename` 세 번이면 됩니다.",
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
