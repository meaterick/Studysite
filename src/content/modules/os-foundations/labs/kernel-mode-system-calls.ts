import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "작은 커널의 시스템 콜 표 만들기",
    prompt: md`
시스템 콜 번호를 받아 알맞은 함수를 실행하는 작은 커널 \`Kernel\`을 완성합니다. 실제 파일 대신 메모리에 저장한 이름과 내용을 사용합니다. \`sys_read\`와 \`sys_write\`는 완성되어 있고, 나머지 세 함수를 작성합니다. 실제 \`read\`와 달리 \`sys_read\`는 읽은 바이트 수가 아니라 읽은 내용을 반환합니다.

**코드를 읽는 데 필요한 표기**

- \`class Kernel:\`은 함께 사용하는 값과 함수를 묶어 **클래스(class)**로 정의합니다. \`k = Kernel(...)\`을 실행하면 커널 하나를 만들어 \`k\`에 저장하며, 이때 \`__init__\` 함수가 실행되어 필요한 값을 준비합니다.
- \`self\`는 만들어진 커널을 가리킵니다. \`self.files\`처럼 \`self.\`이 앞에 있는 이름은 이 커널에 저장된 값이나 함수입니다. 함수를 호출할 때는 \`k.syscall(99)\`처럼 \`self\`를 뺀 나머지 인자만 전달합니다.
- \`{3: "a"}\`처럼 키와 값을 짝지어 저장한 것을 **딕셔너리(dictionary)**라 합니다. \`d[키]\`는 키와 짝지은 값이고, \`키 in d\`는 키가 있는지 확인하며, \`del d[키]\`는 키와 값을 지웁니다.

**저장된 값**

- \`self.files\`: \`{파일 이름: 내용}\`. 예: \`{"memo.txt": "hello"}\`
- \`self.fds\`: 열린 파일의 \`{fd: [파일 이름, 읽은 위치]}\`. 예: \`{3: ["memo.txt", 0]}\`
- \`self.table\`: \`{시스템 콜 번호: 함수}\`

**작성할 함수**

1. \`sys_open(name)\`: 파일을 열고 fd를 반환합니다. \`name\`이 \`self.files\`에 없으면 \`-2\`(ENOENT)를 반환합니다. 있으면 **3 이상에서 사용하지 않는 가장 작은 번호**를 fd로 정하고, \`self.fds[fd] = [name, 0]\`으로 등록한 뒤 fd를 반환합니다. 리눅스와 macOS도 같은 규칙으로 번호를 부여합니다.
2. \`sys_close(fd)\`: 파일을 닫습니다. 열려 있지 않은 fd이면 \`-9\`(EBADF)를 반환합니다. 열려 있으면 \`self.fds\`에서 지우고 \`0\`을 반환합니다.
3. \`syscall(number, *args)\`: \`self.table\`에서 \`number\`에 해당하는 함수를 찾아 나머지 인자 \`args\`를 전달해 호출하고, 그 결과를 반환합니다. 표에 없는 번호이면 \`-38\`(ENOSYS)을 반환합니다.

**예**: \`k = Kernel({"memo.txt": "hello"})\`로 만든 커널에서 차례로 호출한 결과입니다.

- \`k.syscall(2, "memo.txt")\`: 2번 \`sys_open\`으로 파일을 열고 fd \`3\`을 반환합니다.
- \`k.syscall(0, 3, 100)\`: 0번 \`sys_read\`로 fd 3에서 최대 100자를 읽어 \`"hello"\`를 반환합니다.
- \`k.syscall(3, 3)\`: 3번 \`sys_close\`로 fd 3을 닫고 \`0\`을 반환합니다.
- \`k.syscall(99)\`: 99번은 표에 없으므로 \`-38\`을 반환합니다.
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
        # TODO: 없는 파일이면 -ENOENT를, 있으면 사용하지 않는 가장 작은 fd(3 이상)를 등록하고 반환합니다.
        return 0

    def sys_close(self, fd):
        # TODO: 열려 있지 않으면 -EBADF를, 열려 있으면 self.fds에서 지우고 0을 반환합니다.
        return 0

    def syscall(self, number, *args):
        # TODO: 표에 없는 번호이면 -ENOSYS를, 있으면 그 함수를 호출한 결과를 반환합니다.
        return 0

k = Kernel({"memo.txt": "hello"})
fd = k.syscall(2, "memo.txt")
print("fd:", fd)
print("read:", k.syscall(0, fd, 100))
print("close:", k.syscall(3, fd))
print("없는 번호:", k.syscall(99))
`,
    tests: py`
@test("syscall: 번호로 함수를 찾아 호출한다")
def _():
    k = Kernel({"memo.txt": "hello"})
    fd = k.syscall(2, "memo.txt")
    assert fd == 3, f"첫 파일의 fd는 3이어야 합니다. 결과: {fd}"
    assert k.syscall(0, fd, 3) == "hel", "3바이트를 읽으면 'hel'을 반환해야 합니다"
    assert k.syscall(0, fd, 100) == "lo", "읽은 위치부터 이어서 읽어야 합니다"
    assert k.syscall(0, fd, 100) == "", "파일 끝에서는 빈 문자열을 반환해야 합니다"

@test("syscall: 표에 없는 번호는 -38")
def _():
    k = Kernel({})
    assert k.syscall(99) == -38, f"표에 없는 99번은 -38을 반환해야 합니다. 결과: {k.syscall(99)}"
    assert k.syscall(-1, "x") == -38, "표에 없는 -1번도 -38을 반환해야 합니다"

@test("sys_open: 없는 파일은 -2를 반환하고 fd를 등록하지 않는다")
def _():
    k = Kernel({"a": ""})
    assert k.syscall(2, "none") == -2, "없는 파일을 열면 -2를 반환해야 합니다"
    assert k.fds == {}, "파일을 열지 못했으면 self.fds에 등록하지 않아야 합니다"

@test("sys_close: 이미 닫은 fd를 사용하면 -9")
def _():
    k = Kernel({"a": "xyz"})
    fd = k.syscall(2, "a")
    assert k.syscall(3, fd) == 0, "열려 있는 fd를 닫으면 0을 반환해야 합니다"
    assert k.syscall(3, fd) == -9, "이미 닫은 fd를 다시 닫으면 -9를 반환해야 합니다"
    assert k.syscall(0, fd, 1) == -9, "이미 닫은 fd를 읽으면 -9를 반환해야 합니다"

@test("sys_open: 사용하지 않는 가장 작은 번호를 부여한다")
def _():
    k = Kernel({"a": "", "b": "", "c": ""})
    assert [k.syscall(2, n) for n in "abc"] == [3, 4, 5], "파일 세 개를 차례로 열면 fd는 3, 4, 5여야 합니다"
    k.syscall(3, 4)
    assert k.syscall(2, "a") == 4, "4번을 닫으면 사용하지 않는 가장 작은 번호는 4입니다"
    assert k.syscall(2, "a") == 6, "3, 4, 5번이 모두 열려 있으면 다음 번호는 6입니다"
`,
    hints: [
      "모든 시스템 콜이 `syscall`을 거치므로 `syscall`부터 작성하십시오. 번호가 `self.table`에 있는지 확인하고, 있으면 그 함수를 호출한 결과를 반환합니다. 그다음 `sys_open`, `sys_close` 순서로 작성합니다. 완성된 `sys_read`의 첫 두 줄은 열려 있지 않은 fd를 확인하는 예입니다.",
      "열린 파일의 개수로 fd를 정하면 틀립니다. 3, 4, 5번이 열려 있을 때 4번을 닫으면 개수는 2이지만 다음 번호는 4입니다. 3부터 1씩 늘리면서 `self.fds`에 없는 번호를 찾으십시오. 없는 파일을 열 때는 `self.fds`에 등록하기 전에 `-ENOENT`를 반환해야 합니다.",
      "`syscall`은 `if number not in self.table: return -ENOSYS`로 확인한 뒤 `return self.table[number](*args)`를 실행합니다. `sys_open`에서 번호를 찾는 코드는 `fd = 3`과 `while fd in self.fds: fd += 1`입니다. `while`은 조건이 참인 동안 뒤의 문장을 반복합니다. `sys_close`는 `del self.fds[fd]`로 지우고 `return 0`을 실행합니다.",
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
  {
    key: "ex2",
    lang: "c",
    optional: true,
    title: "C의 함수 포인터로 시스템 콜 표 만들기",
    prompt: md`
앞 실습의 작은 커널을 C로 작성합니다. 실제 커널의 시스템 콜 표는 **함수의 주소를 저장한 배열**이며, 시스템 콜 번호는 배열에서 원소의 위치를 나타냅니다. C를 배운 적이 없으면 [[lesson:c-language-basics]]부터 보십시오.

인자와 반환값은 모두 정수 \`long\`입니다. 표에 저장하는 함수는 형식이 같아야 하므로 매개변수가 모두 세 개이고, 사용하지 않는 \`b\`와 \`c\`는 무시합니다. 다음 세 함수를 작성합니다.

1. \`sys_open(name, b, c)\`: \`name\`은 파일 이름이 저장된 주소입니다. \`(const char *)name\`으로 바꾸어 \`files\`에서 이름이 같은 파일을 찾습니다. 없으면 \`-E_NOENT\`를 반환합니다. 있으면 \`fds\`의 3번부터 확인해 비어 있는 첫 원소에 파일과 위치 0을 저장하고 그 번호를 반환합니다. 비어 있는 원소가 없으면 \`-E_MFILE\`을 반환합니다.
2. \`sys_close(fd, b, c)\`: 열려 있지 않은 번호이면 \`-E_BADF\`를 반환합니다. 열려 있으면 \`file\`을 \`NULL\`로 바꾸고 0을 반환합니다.
3. \`do_syscall(number, a, b, c)\`: 번호가 표의 범위를 벗어나거나 그 위치의 값이 \`NULL\`이면 \`-E_NOSYS\`를 반환합니다. 아니면 그 함수를 \`a\`, \`b\`, \`c\`로 호출한 결과를 반환합니다.

Python의 딕셔너리와 달리 C의 배열은 범위를 벗어난 위치를 읽어도 오류를 알리지 않습니다. 배열을 읽기 **전에** 번호를 확인해야 합니다.

**예**: \`do_syscall(2, (long)"memo.txt", 0, 0)\`은 3, 이어서 \`do_syscall(3, 3, 0, 0)\`은 0, \`do_syscall(99, 0, 0, 0)\`은 -38을 반환합니다. 시작 코드의 \`main\`은 결과와 함께 기대하는 값을 괄호 안에 출력합니다.
`,
    starter: c`
#include <stdbool.h>
#include <stdio.h>
#include <string.h>

enum { E_NOENT = 2, E_BADF = 9, E_MFILE = 24, E_NOSYS = 38 };

#define FILE_COUNT 2
#define MAX_FD 8

typedef struct { const char *name, *data; } file_t;
typedef struct { const file_t *file; long pos; } fd_entry_t;     // 비어 있는 원소는 file이 NULL

static const file_t files[FILE_COUNT] = {{"memo.txt", "hello"}, {"todo.txt", "read"}};
static fd_entry_t fds[MAX_FD];                                   // 0~2번은 사용하지 않습니다.

static bool is_open(long fd) {
    return fd >= 0 && fd < MAX_FD && fds[fd].file != NULL;
}

long sys_read(long fd, long buf, long count) {
    if (!is_open(fd)) return -E_BADF;
    fd_entry_t *f = &fds[fd];
    long left = (long)strlen(f->file->data) - f->pos;
    long n = count < left ? count : left;
    memcpy((char *)buf, f->file->data + f->pos, (size_t)n);
    f->pos += n;
    return n;
}

long sys_open(long name, long b, long c) {
    // TODO: 이름이 같은 파일을 찾아, 3번부터 비어 있는 첫 원소에 저장하고 번호를 반환합니다.
    return 0;
}

long sys_close(long fd, long b, long c) {
    // TODO: 열려 있는지 확인하고 file을 NULL로 바꿉니다.
    return 0;
}

typedef long (*syscall_fn)(long, long, long);
static const syscall_fn table[] = {[0] = sys_read, [2] = sys_open, [3] = sys_close};   // 1번 원소는 NULL
#define TABLE_SIZE ((long)(sizeof table / sizeof table[0]))

long do_syscall(long number, long a, long b, long c) {
    // TODO: 번호를 확인한 뒤 table에 저장된 함수를 호출한 결과를 반환합니다.
    return 0;
}

int main(void) {
    char buf[16] = "";
    long fd = do_syscall(2, (long)"memo.txt", 0, 0);
    printf("open  %ld (3)\n", fd);
    printf("read  %ld (5) ", do_syscall(0, fd, (long)buf, 15));
    printf("%s (hello)\n", buf);
    printf("close %ld (0)\n", do_syscall(3, fd, 0, 0));
    printf("99번  %ld (-38)\n", do_syscall(99, 0, 0, 0));
    return 0;
}
`,
    tests: c`
static long open_file(const char *name) { return do_syscall(2, (long)name, 0, 0); }

TEST("do_syscall: 번호로 함수를 찾아 호출한다") {
    char buf[8] = "";
    CHECK_EQ(open_file("todo.txt"), 3, "do_syscall(2, \"todo.txt\")");
    CHECK_EQ(do_syscall(0, 3, (long)buf, 3), 3, "do_syscall(0, 3, buf, 3)이 읽은 바이트 수");
    CHECK_STR(buf, "rea", "읽은 내용");
    CHECK_EQ(do_syscall(0, 3, (long)buf, 7), 1, "이어서 읽은 바이트 수");
    CHECK_EQ(do_syscall(0, 3, (long)buf, 7), 0, "파일 끝에서 읽은 바이트 수");
}

TEST("do_syscall: 표에 없는 번호는 -38") {
    CHECK_EQ(do_syscall(99, 0, 0, 0), -38, "do_syscall(99)");
    CHECK_EQ(do_syscall(4, 0, 0, 0), -38, "do_syscall(4) — 표의 마지막 번호는 3");
    CHECK_EQ(do_syscall(-1, 0, 0, 0), -38, "do_syscall(-1)");
    CHECK_EQ(do_syscall(1, 0, 0, 0), -38, "do_syscall(1) — 표의 1번 원소는 NULL");
}

TEST("sys_open: 없는 파일은 -2를 반환하고 번호를 사용하지 않는다") {
    CHECK_EQ(open_file("none.txt"), -2, "없는 파일을 열었을 때");
    CHECK_EQ(open_file("memo.txt"), 3, "그다음에 연 파일의 번호");
}

TEST("sys_open: 이름의 주소가 달라도 내용이 같으면 찾는다") {
    char name[] = "memo.txt";
    CHECK_EQ(open_file(name), 3, "배열에 저장한 \"memo.txt\"를 열었을 때");
}

TEST("sys_close: 열려 있지 않은 번호는 -9") {
    long fd = open_file("memo.txt");
    CHECK_EQ(do_syscall(3, fd, 0, 0), 0, "열린 파일을 닫았을 때");
    CHECK_EQ(do_syscall(3, fd, 0, 0), -9, "같은 번호를 다시 닫았을 때");
    CHECK_EQ(do_syscall(3, 1000, 0, 0), -9, "1000번을 닫았을 때");
    CHECK_EQ(do_syscall(3, -5, 0, 0), -9, "-5번을 닫았을 때");
}

TEST("sys_open: 비어 있는 가장 작은 번호를 부여하고, 처음부터 읽는다") {
    char buf[8] = "";
    for (long want = 3; want < 6; want++) CHECK_EQ(open_file("memo.txt"), want, "차례로 연 파일의 번호");
    do_syscall(0, 4, (long)buf, 2);
    do_syscall(3, 4, 0, 0);
    CHECK_EQ(open_file("memo.txt"), 4, "4번을 닫은 뒤에 연 파일의 번호");
    CHECK_EQ(do_syscall(0, 4, (long)buf, 7), 5, "다시 연 파일에서 읽은 바이트 수");
}

TEST("sys_open: 비어 있는 번호가 없으면 -24") {
    for (long want = 3; want < MAX_FD; want++) CHECK_EQ(open_file("memo.txt"), want, "차례로 연 파일의 번호");
    CHECK_EQ(open_file("memo.txt"), -24, "파일 다섯 개가 열려 있을 때 하나 더 열면");
}
`,
    hints: [
      "모든 시스템 콜이 `do_syscall`을 거치므로 `do_syscall`부터 작성하십시오. 번호를 확인하고 `table`에 저장된 함수를 호출합니다. 그다음 `sys_close`, `sys_open` 순서로 작성합니다. `sys_open`은 이름이 같은 파일 찾기, 비어 있는 번호 찾기, 저장하기의 순서로 처리합니다.",
      "`do_syscall`은 번호가 음수인지, `TABLE_SIZE` 이상인지, 그 위치의 값이 `NULL`인지 차례로 확인합니다. 배열을 먼저 읽으면 범위를 벗어난 메모리를 읽게 됩니다. `sys_open`에서 문자열을 `==`로 비교하면 내용이 아니라 주소를 비교합니다. 내용은 `strcmp(a, b) == 0`으로 비교하십시오.",
      "`do_syscall`의 조건은 `number < 0 || number >= TABLE_SIZE || table[number] == NULL`입니다. 조건이 거짓이면 `return table[number](a, b, c);`를 실행합니다. `sys_close`는 `is_open(fd)`를 확인한 뒤 `fds[fd].file = NULL;`을 실행합니다. `sys_open`은 `fds[fd].file = &files[i];`와 `fds[fd].pos = 0;`으로 저장합니다.",
    ],
    solution: c`
#include <stdbool.h>
#include <stdio.h>
#include <string.h>

enum { E_NOENT = 2, E_BADF = 9, E_MFILE = 24, E_NOSYS = 38 };

#define FILE_COUNT 2
#define MAX_FD 8

typedef struct { const char *name, *data; } file_t;
typedef struct { const file_t *file; long pos; } fd_entry_t;     // 비어 있는 원소는 file이 NULL

static const file_t files[FILE_COUNT] = {{"memo.txt", "hello"}, {"todo.txt", "read"}};
static fd_entry_t fds[MAX_FD];                                   // 0~2번은 사용하지 않습니다.

static bool is_open(long fd) {
    return fd >= 0 && fd < MAX_FD && fds[fd].file != NULL;
}

long sys_read(long fd, long buf, long count) {
    if (!is_open(fd)) return -E_BADF;
    fd_entry_t *f = &fds[fd];
    long left = (long)strlen(f->file->data) - f->pos;
    long n = count < left ? count : left;
    memcpy((char *)buf, f->file->data + f->pos, (size_t)n);
    f->pos += n;
    return n;
}

long sys_open(long name, long b, long c) {
    for (int i = 0; i < FILE_COUNT; i++) {
        if (strcmp(files[i].name, (const char *)name) != 0) {
            continue;
        }
        for (long fd = 3; fd < MAX_FD; fd++) {
            if (fds[fd].file == NULL) {
                fds[fd] = (fd_entry_t){.file = &files[i], .pos = 0};
                return fd;
            }
        }
        return -E_MFILE;
    }
    return -E_NOENT;
}

long sys_close(long fd, long b, long c) {
    if (!is_open(fd)) {
        return -E_BADF;
    }
    fds[fd].file = NULL;
    return 0;
}

typedef long (*syscall_fn)(long, long, long);
static const syscall_fn table[] = {[0] = sys_read, [2] = sys_open, [3] = sys_close};   // 1번 원소는 NULL
#define TABLE_SIZE ((long)(sizeof table / sizeof table[0]))

long do_syscall(long number, long a, long b, long c) {
    if (number < 0 || number >= TABLE_SIZE || table[number] == NULL) {
        return -E_NOSYS;
    }
    return table[number](a, b, c);
}

int main(void) {
    char buf[16] = "";
    long fd = do_syscall(2, (long)"memo.txt", 0, 0);
    printf("open  %ld (3)\n", fd);
    printf("read  %ld (5) ", do_syscall(0, fd, (long)buf, 15));
    printf("%s (hello)\n", buf);
    printf("close %ld (0)\n", do_syscall(3, fd, 0, 0));
    printf("99번  %ld (-38)\n", do_syscall(99, 0, 0, 0));
    return 0;
}
`,
  },
]);
