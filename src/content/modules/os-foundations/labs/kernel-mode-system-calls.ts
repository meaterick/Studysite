import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "작은 커널의 시스템 콜 표 만들기",
    prompt: md`
파일을 메모리의 딕셔너리로 흉내 낸 \`Kernel\` 클래스가 있습니다. \`self.files\`는 \`{파일 이름: 내용}\`, \`self.fds\`는 열린 파일을 담은 \`{fd: [파일 이름, 읽은 위치]}\`입니다. \`sys_read\`와 \`sys_write\`는 완성되어 있습니다. 나머지를 완성합니다.

1. \`sys_open(name)\`: 파일이 없으면 \`-2\`(ENOENT)를 돌려줍니다. 있으면 **3 이상에서 비어 있는 가장 작은 번호**를 fd로 골라 \`self.fds[fd] = [name, 0]\`으로 등록하고 fd를 돌려줍니다. 가장 작은 빈 번호를 주는 것은 유닉스의 실제 규칙입니다.
2. \`sys_close(fd)\`: 열려 있지 않은 fd이면 \`-9\`(EBADF), 열려 있으면 지우고 \`0\`을 돌려줍니다.
3. \`syscall(number, *args)\`: \`self.table\`에서 번호에 맞는 함수를 찾아 인자를 넘겨 부르고 그 결과를 돌려줍니다. 표에 없는 번호이면 \`-38\`(ENOSYS)을 돌려줍니다.
`,
    starter: py`
ENOENT, EBADF, ENOSYS = 2, 9, 38

class Kernel:
    def __init__(self, files):
        self.files = dict(files)
        self.fds = {}
        self.table = {0: self.sys_read, 1: self.sys_write, 2: self.sys_open, 3: self.sys_close}

    def sys_read(self, fd, count):
        if fd not in self.fds:
            return -EBADF
        name, pos = self.fds[fd]
        data = self.files[name][pos:pos + count]
        self.fds[fd][1] += len(data)
        return data

    def sys_write(self, fd, text):
        if fd not in self.fds:
            return -EBADF
        self.files[self.fds[fd][0]] += text
        return len(text)

    def sys_open(self, name):
        # TODO: 없는 파일이면 -ENOENT, 있으면 가장 작은 빈 fd(3 이상)를 등록하고 돌려줍니다.
        return 0

    def sys_close(self, fd):
        # TODO: 열려 있지 않으면 -EBADF, 열려 있으면 지우고 0을 돌려줍니다.
        return 0

    def syscall(self, number, *args):
        # TODO: 표에 없는 번호는 -ENOSYS, 있으면 함수를 불러 결과를 돌려줍니다.
        return 0

k = Kernel({"memo.txt": "hello"})
fd = k.syscall(2, "memo.txt")
print("fd:", fd)
print("read:", k.syscall(0, fd, 100))
print("close:", k.syscall(3, fd))
print("없는 번호:", k.syscall(99))
`,
    tests: py`
@test("syscall: 번호로 함수를 찾아 부른다")
def _():
    k = Kernel({"memo.txt": "hello"})
    fd = k.syscall(2, "memo.txt")
    assert fd == 3, f"첫 파일의 fd는 3이어야 합니다. 결과: {fd}"
    assert k.syscall(0, fd, 3) == "hel"
    assert k.syscall(0, fd, 100) == "lo", "읽은 위치부터 이어서 읽어야 합니다"
    assert k.syscall(0, fd, 100) == "", "파일 끝에서는 빈 문자열이어야 합니다"

@test("syscall: 표에 없는 번호는 -38")
def _():
    k = Kernel({})
    assert k.syscall(99) == -38, f"결과: {k.syscall(99)}"
    assert k.syscall(-1, "x") == -38

@test("sys_open: 없는 파일은 -2이고 fd를 쓰지 않는다")
def _():
    k = Kernel({"a": ""})
    assert k.syscall(2, "none") == -2
    assert k.fds == {}, "실패한 open이 fd를 등록하면 안 됩니다"

@test("sys_close: 닫은 fd를 다시 쓰면 -9")
def _():
    k = Kernel({"a": "xyz"})
    fd = k.syscall(2, "a")
    assert k.syscall(3, fd) == 0
    assert k.syscall(3, fd) == -9, "두 번 닫으면 EBADF입니다"
    assert k.syscall(0, fd, 1) == -9

@test("sys_open: 비어 있는 가장 작은 번호를 다시 쓴다")
def _():
    k = Kernel({"a": "", "b": "", "c": ""})
    assert [k.syscall(2, n) for n in "abc"] == [3, 4, 5]
    k.syscall(3, 4)
    assert k.syscall(2, "a") == 4, "닫힌 4번이 비어 있는 가장 작은 번호입니다"
    assert k.syscall(2, "a") == 6
`,
    hints: [
      "가장 작은 빈 번호는 `fd = 3`에서 시작해 `while fd in self.fds: fd += 1`로 찾습니다.",
      "`syscall`에서는 먼저 `if number not in self.table: return -ENOSYS`로 거르고, `return self.table[number](*args)`로 부릅니다.",
      "`sys_close`에서 fd를 지울 때는 `del self.fds[fd]`를 씁니다.",
    ],
    solution: py`
ENOENT, EBADF, ENOSYS = 2, 9, 38

class Kernel:
    def __init__(self, files):
        self.files = dict(files)
        self.fds = {}
        self.table = {0: self.sys_read, 1: self.sys_write, 2: self.sys_open, 3: self.sys_close}

    def sys_read(self, fd, count):
        if fd not in self.fds:
            return -EBADF
        name, pos = self.fds[fd]
        data = self.files[name][pos:pos + count]
        self.fds[fd][1] += len(data)
        return data

    def sys_write(self, fd, text):
        if fd not in self.fds:
            return -EBADF
        self.files[self.fds[fd][0]] += text
        return len(text)

    def sys_open(self, name):
        if name not in self.files:
            return -ENOENT
        fd = 3
        while fd in self.fds:
            fd += 1
        self.fds[fd] = [name, 0]
        return fd

    def sys_close(self, fd):
        if fd not in self.fds:
            return -EBADF
        del self.fds[fd]
        return 0

    def syscall(self, number, *args):
        if number not in self.table:
            return -ENOSYS
        return self.table[number](*args)

k = Kernel({"memo.txt": "hello"})
fd = k.syscall(2, "memo.txt")
print("fd:", fd)
print("read:", k.syscall(0, fd, 100))
print("close:", k.syscall(3, fd))
print("없는 번호:", k.syscall(99))
`,
  },
]);
