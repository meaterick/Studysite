import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "경로로 inode 찾기와 권한 확인",
    prompt: md`
권한을 확인하면서 절대 경로로 inode 번호를 찾는 함수 두 개를 완성합니다.

**전달받는 값**

- \`mode\`: \`0o640\`처럼 8진수로 쓴 권한
- \`who\`: 사용자의 구분. \`"owner"\`(소유자), \`"group"\`(그룹), \`"other"\`(나머지) 가운데 하나입니다.
- \`want\`: 확인할 권한. \`"r"\`(읽기), \`"w"\`(쓰기), \`"x"\`(실행) 가운데 하나입니다.
- \`path\`: \`/\`로 시작하는 절대 경로
- \`inodes\`: inode 번호마다 정보를 저장한 딕셔너리. 디렉터리와 파일의 형식은 아래와 같습니다.

\`\`\`text
디렉터리  {"type": "dir", "mode": 0o755, "entries": {이름: inode 번호}}
파일      {"type": "file", "mode": 0o644}
\`\`\`

**함수와 반환하는 값**

1. \`allowed(mode, who, want)\`: 권한이 있으면 \`True\`, 없으면 \`False\`를 반환합니다.
2. \`resolve(inodes, path, who)\`: 경로가 가리키는 inode 번호를 반환합니다. 루트 디렉터리의 번호인 2에서 시작하며, \`"/"\`의 결과는 2입니다.

**\`resolve\`의 규칙**

이름 하나를 찾을 때마다 지금 inode를 다음 순서로 확인하고, 문제가 있으면 해당하는 오류를 일으킵니다.

1. 디렉터리가 아니면 \`NotADirectoryError\`
2. 디렉터리에 실행 권한(\`x\`)이 없으면 \`PermissionError\`
3. 목록에 이름이 없으면 \`FileNotFoundError\`

\`raise PermissionError(path)\`처럼 작성하면 함수의 실행을 멈추고 호출한 코드에 오류를 알립니다. 마지막에 찾은 대상 자신의 권한은 확인하지 않습니다.

**예**

- \`allowed(0o640, "group", "r")\`는 \`True\`, \`allowed(0o640, "other", "r")\`는 \`False\`입니다.
- 시작 코드의 \`inodes\`에서 \`/home/kim/a.txt\`를 소유자로 찾으면 40입니다. \`"other"\`로 찾으면 \`kim\`의 권한이 \`700\`이므로 \`PermissionError\`가 발생합니다.
`,
    starter: py`
SHIFT = {"owner": 6, "group": 3, "other": 0}
BIT = {"r": 4, "w": 2, "x": 1}

def allowed(mode, who, want):
    # TODO: mode에서 who의 비트 3개를 구하고, want에 해당하는
    # 비트가 1인지 확인합니다.
    return True

def resolve(inodes, path, who):
    number = 2
    for name in [part for part in path.split("/") if part]:
        node = inodes[number]
        # TODO: 규칙 세 가지를 차례로 확인한 뒤, number를 name의
        # inode 번호로 바꿉니다.
    return number

inodes = {
    2: {"type": "dir", "mode": 0o755, "entries": {"home": 11}},
    11: {"type": "dir", "mode": 0o755, "entries": {"kim": 25}},
    25: {"type": "dir", "mode": 0o700, "entries": {"a.txt": 40}},
    40: {"type": "file", "mode": 0o644},
}
print(allowed(0o640, "group", "r"), allowed(0o640, "other", "r"))
print(resolve(inodes, "/home/kim/a.txt", "owner"))
`,
    tests: py`
INODES = {
    2: {"type": "dir", "mode": 0o755, "entries": {"home": 11, "etc": 12}},
    11: {"type": "dir", "mode": 0o755, "entries": {"kim": 25}},
    12: {"type": "dir", "mode": 0o744, "entries": {"passwd": 41}},
    25: {"type": "dir", "mode": 0o700, "entries": {"a.txt": 40}},
    40: {"type": "file", "mode": 0o644},
    41: {"type": "file", "mode": 0o644},
}

def fails(kind, path, who="owner"):
    try:
        got = resolve(INODES, path, who)
    except kind:
        return True
    except Exception as error:
        raise AssertionError(f"{path}: {kind.__name__}가 일어나야 하는데 {type(error).__name__}가 일어났습니다")
    raise AssertionError(f"{path}: {kind.__name__}가 일어나야 하는데 {got}을 반환했습니다")

@test("allowed: 소유자, 그룹, 나머지의 권한을 구분해 확인한다")
def _():
    assert allowed(0o640, "owner", "w") and allowed(0o640, "group", "r")
    assert not allowed(0o640, "group", "w") and not allowed(0o640, "other", "r")
    assert allowed(0o751, "other", "x") and not allowed(0o751, "group", "w")

@test("resolve: 경로의 이름을 차례로 찾아 inode 번호를 반환한다")
def _():
    assert resolve(INODES, "/home/kim/a.txt", "owner") == 40
    assert resolve(INODES, "/", "other") == 2
    assert resolve(INODES, "/home/", "other") == 11

@test("resolve: 이름이 없는 경우와 디렉터리가 아닌 경우를 구분한다")
def _():
    assert fails(FileNotFoundError, "/home/lee/a.txt")
    assert fails(NotADirectoryError, "/home/kim/a.txt/b")

@test("resolve: 실행 권한이 없는 디렉터리 안의 파일에는 접근할 수 없다")
def _():
    assert fails(PermissionError, "/home/kim/a.txt", "other")
    assert fails(PermissionError, "/etc/passwd", "group"), "디렉터리에 읽기 권한만 있으면 안의 파일에 접근할 수 없습니다"
    assert resolve(INODES, "/home/kim", "other") == 25, "마지막에 찾은 디렉터리 자신의 권한은 확인하지 않습니다"
`,
    hints: [
      "`allowed`부터 작성합니다. 8진수의 한 자리는 비트 3개이므로, 소유자의 권한은 오른쪽 비트 6개를 버리고 그룹의 권한은 3개를 버리면 맨 오른쪽에 옵니다. 버릴 비트의 수는 `SHIFT`에, 권한마다 확인할 비트는 `BIT`에 있습니다. `resolve`에서는 지금 inode인 `node`를 세 규칙의 순서대로 확인합니다. 문제가 없으면 목록에서 다음 번호를 읽습니다.",
      "틀리기 쉬운 점은 확인하는 순서입니다. 파일에는 `entries`가 없으므로, 디렉터리인지 먼저 확인하지 않고 목록을 읽으면 `KeyError`가 발생합니다. 실행 권한은 이름을 찾는 디렉터리의 것을 확인합니다. 찾은 대상의 권한까지 확인하면 `/home/kim`을 `\"other\"`로 찾을 때 잘못된 오류가 발생합니다.",
      "`allowed`는 `bool((mode >> SHIFT[who]) & BIT[want])`를 반환합니다. `resolve`의 첫 조건은 `node[\"type\"] != \"dir\"`입니다. 둘째 조건은 `not allowed(node[\"mode\"], who, \"x\")`, 셋째 조건은 `name not in node[\"entries\"]`입니다. 조건마다 `raise 오류이름(path)`를 실행합니다. 세 조건에 모두 해당하지 않으면 `number = node[\"entries\"][name]`을 실행합니다.",
    ],
    solution: py`
SHIFT = {"owner": 6, "group": 3, "other": 0}
BIT = {"r": 4, "w": 2, "x": 1}

def allowed(mode, who, want):
    return bool((mode >> SHIFT[who]) & BIT[want])

def resolve(inodes, path, who):
    number = 2
    for name in [part for part in path.split("/") if part]:
        node = inodes[number]
        if node["type"] != "dir":
            raise NotADirectoryError(path)
        if not allowed(node["mode"], who, "x"):
            raise PermissionError(path)
        if name not in node["entries"]:
            raise FileNotFoundError(path)
        number = node["entries"][name]
    return number

inodes = {
    2: {"type": "dir", "mode": 0o755, "entries": {"home": 11}},
    11: {"type": "dir", "mode": 0o755, "entries": {"kim": 25}},
    25: {"type": "dir", "mode": 0o700, "entries": {"a.txt": 40}},
    40: {"type": "file", "mode": 0o644},
}
print(allowed(0o640, "group", "r"), allowed(0o640, "other", "r"))
print(resolve(inodes, "/home/kim/a.txt", "owner"))
`,
  },
  {
    key: "ex2",
    title: "링크 수로 파일의 공간 반납하기",
    prompt: md`
파일을 지우고 닫을 때 블록을 반납하는 작은 파일 시스템 \`TinyFS\`를 완성합니다. 디렉터리는 하나만 있습니다. \`class\`는 데이터와 함수를 묶어 정의하는 문법이고, 함수 안의 \`self\`는 지금 사용하는 파일 시스템을 가리킵니다. \`__init__\`은 \`TinyFS(free=100)\`처럼 파일 시스템을 새로 만들 때 실행되는 함수입니다.

**저장된 값**

- \`self.free\`: 빈 블록의 수, \`self.next\`: 다음에 만들 inode의 번호
- \`self.names\`: 디렉터리의 목록. 이름마다 inode 번호를 저장한 딕셔너리입니다.
- \`self.inodes\`: inode 번호마다 정보를 저장한 딕셔너리. 정보는 \`links\`(링크 수), \`opened\`(열린 횟수), \`blocks\`(사용하는 블록 수)입니다.

**함수와 규칙**

1. \`link(old, new)\`: \`old\`와 같은 inode를 가리키는 이름 \`new\`를 추가하고 링크 수를 1 늘립니다. 새 inode를 만들지 않으며 빈 블록의 수도 바뀌지 않습니다.
2. \`unlink(name)\`: 이름을 제거하고 링크 수를 1 줄입니다.
3. \`close(number)\`: \`number\`번 inode의 열린 횟수를 1 줄입니다. \`open(name)\`은 이미 작성되어 있으며, 열린 횟수를 1 늘리고 inode 번호를 반환합니다.
4. \`_release(number)\`: 링크 수와 열린 횟수가 **모두 0**이면 사용하던 블록 수를 \`self.free\`에 더하고 inode를 삭제합니다. \`unlink\`와 \`close\`가 마지막에 이 함수를 호출합니다.

**예**

빈 블록이 100개일 때 블록 40개를 쓰는 \`app.log\`를 만들고 열면 다음과 같이 바뀝니다.

| 실행 | 링크 수 | 열린 횟수 | 빈 블록 |
| --- | ---: | ---: | ---: |
| \`fd = fs.open("app.log")\` | 1 | 1 | 60 |
| \`fs.unlink("app.log")\` | 0 | 1 | 60 |
| \`fs.close(fd)\` | 0 | 0 | 100 |
`,
    starter: py`
class TinyFS:
    def __init__(self, free):
        self.free, self.names, self.inodes, self.next = free, {}, {}, 1

    def create(self, name, blocks):
        self.names[name] = self.next
        self.inodes[self.next] = {"links": 1, "opened": 0, "blocks": blocks}
        self.free -= blocks
        self.next += 1

    def _release(self, number):
        # TODO: 링크 수와 열린 횟수가 모두 0이면 블록 수를 self.free에
        # 더하고 inode를 삭제합니다.
        pass

    def link(self, old, new):
        # TODO: 아래 줄을 지우고, old와 같은 번호를 가리키는 이름 new를
        # 추가해 링크 수를 늘립니다.
        self.create(new, 0)

    def unlink(self, name):
        # TODO: 아래 줄이 반환하는 inode 번호로
        # 링크 수를 줄인 뒤 _release를 호출합니다.
        self.names.pop(name)

    def open(self, name):
        number = self.names[name]
        self.inodes[number]["opened"] += 1
        return number

    def close(self, number):
        # TODO: 열린 횟수를 줄인 뒤 _release를 호출합니다.
        pass

fs = TinyFS(free=100)
fs.create("app.log", 40)
fd = fs.open("app.log")
fs.unlink("app.log")
print("지운 뒤", fs.free)
fs.close(fd)
print("닫은 뒤", fs.free)
`,
    tests: py`
@test("unlink: 이름이 하나뿐인 파일을 지우면 블록을 바로 반납한다")
def _():
    fs = TinyFS(100)
    fs.create("a", 30)
    assert fs.free == 70
    fs.unlink("a")
    assert fs.free == 100 and fs.names == {} and fs.inodes == {}, f"free={fs.free}, inodes={fs.inodes}"

@test("link: 다른 이름이 남아 있으면 블록을 반납하지 않는다")
def _():
    fs = TinyFS(100)
    fs.create("a", 30)
    fs.link("a", "b")
    assert fs.names["a"] == fs.names["b"] and fs.inodes[fs.names["b"]]["links"] == 2
    fs.unlink("a")
    assert fs.free == 70 and "b" in fs.names
    fs.unlink("b")
    assert fs.free == 100

@test("open: 열려 있는 파일을 지우면 모두 닫힐 때 블록을 반납한다")
def _():
    fs = TinyFS(100)
    fs.create("log", 40)
    first, second = fs.open("log"), fs.open("log")
    fs.unlink("log")
    assert fs.free == 60 and "log" not in fs.names
    fs.close(first)
    assert fs.free == 60, "두 번 열고 한 번만 닫았으므로 블록을 반납하지 않아야 합니다"
    fs.close(second)
    assert fs.free == 100 and fs.inodes == {}

@test("close: 이름이 남아 있으면 닫아도 블록을 반납하지 않는다")
def _():
    fs = TinyFS(100)
    fs.create("a", 10)
    fs.close(fs.open("a"))
    assert fs.free == 90 and "a" in fs.names
`,
    hints: [
      "`_release`부터 작성합니다. `number`로 inode의 정보를 읽어 링크 수와 열린 횟수를 확인하고, 두 값이 모두 0일 때만 블록을 반납합니다. 그다음 `unlink`와 `close`를 작성합니다. 두 함수는 각각 링크 수와 열린 횟수를 1 줄인 뒤 `_release`를 호출합니다. `link`는 `self.names`에 이름을 추가하고 링크 수만 늘립니다.",
      "틀리기 쉬운 점은 두 가지입니다. 첫째, `_release`에서 inode를 먼저 삭제하면 반납할 블록 수를 읽을 수 없으므로, `self.free`에 더하는 일을 먼저 합니다. 둘째, `unlink`에서 이름을 제거하면 그 이름으로 inode 번호를 찾을 수 없습니다. `self.names.pop(name)`은 이름을 제거하면서 번호를 반환하므로 그 값을 변수에 저장합니다.",
      "`_release`는 `node = self.inodes[number]`로 정보를 읽습니다. 조건 `node[\"links\"] == 0 and node[\"opened\"] == 0`이 참이면 두 줄을 실행합니다. 먼저 `self.free += node[\"blocks\"]`, 그다음 `del self.inodes[number]`입니다. `link`는 `number = self.names[old]`와 `self.names[new] = number`를 실행한 뒤 `self.inodes[number][\"links\"] += 1`을 실행합니다. `unlink`는 `number = self.names.pop(name)`으로 시작합니다.",
    ],
    solution: py`
class TinyFS:
    def __init__(self, free):
        self.free, self.names, self.inodes, self.next = free, {}, {}, 1

    def create(self, name, blocks):
        self.names[name] = self.next
        self.inodes[self.next] = {"links": 1, "opened": 0, "blocks": blocks}
        self.free -= blocks
        self.next += 1

    def _release(self, number):
        node = self.inodes[number]
        if node["links"] == 0 and node["opened"] == 0:
            self.free += node["blocks"]
            del self.inodes[number]

    def link(self, old, new):
        number = self.names[old]
        self.names[new] = number
        self.inodes[number]["links"] += 1

    def unlink(self, name):
        number = self.names.pop(name)
        self.inodes[number]["links"] -= 1
        self._release(number)

    def open(self, name):
        number = self.names[name]
        self.inodes[number]["opened"] += 1
        return number

    def close(self, number):
        self.inodes[number]["opened"] -= 1
        self._release(number)

fs = TinyFS(free=100)
fs.create("app.log", 40)
fd = fs.open("app.log")
fs.unlink("app.log")
print("지운 뒤", fs.free)
fs.close(fd)
print("닫은 뒤", fs.free)
`,
  },
]);
