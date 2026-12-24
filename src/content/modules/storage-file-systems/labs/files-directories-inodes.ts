import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "경로 따라가기와 권한 확인",
    prompt: md`
inode는 \`{"type": "dir", "mode": 0o755, "entries": {이름: 번호}}\` 또는 \`{"type": "file", "mode": 0o644}\`입니다. 루트의 번호는 2입니다.

1. \`allowed(mode, who, want)\`: \`who\`는 \`"owner"\`, \`"group"\`, \`"other"\`, \`want\`는 \`"r"\`, \`"w"\`, \`"x"\`입니다. 권한이 있으면 \`True\`를 돌려줍니다.
2. \`resolve(inodes, path, who)\`: 경로의 inode 번호를 돌려줍니다. 이름 하나를 찾을 때마다 다음을 차례로 확인합니다.
   - 지금 위치가 디렉터리가 아니면 \`NotADirectoryError\`
   - 지금 디렉터리의 실행 권한(\`x\`)이 없으면 \`PermissionError\`
   - 목록에 이름이 없으면 \`FileNotFoundError\`

\`"/"\`의 결과는 2입니다.
`,
    starter: py`
SHIFT = {"owner": 6, "group": 3, "other": 0}
BIT = {"r": 4, "w": 2, "x": 1}

def allowed(mode, who, want):
    # TODO: who의 세 비트를 꺼내 want의 비트가 켜져 있는지 확인합니다.
    return True

def resolve(inodes, path, who):
    number = 2
    for name in [part for part in path.split("/") if part]:
        node = inodes[number]
        # TODO: 세 가지를 차례로 확인한 뒤 다음 번호로 옮깁니다.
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
    raise AssertionError(f"{path}: {kind.__name__}가 일어나야 하는데 {got}을 돌려주었습니다")

@test("allowed: 자리마다 세 비트를 확인한다")
def _():
    assert allowed(0o640, "owner", "w") and allowed(0o640, "group", "r")
    assert not allowed(0o640, "group", "w") and not allowed(0o640, "other", "r")
    assert allowed(0o751, "other", "x") and not allowed(0o751, "group", "w")

@test("resolve: 이름을 따라 inode 번호를 찾는다")
def _():
    assert resolve(INODES, "/home/kim/a.txt", "owner") == 40
    assert resolve(INODES, "/", "other") == 2
    assert resolve(INODES, "/home/", "other") == 11

@test("resolve: 없는 이름과 디렉터리가 아닌 파일")
def _():
    assert fails(FileNotFoundError, "/home/lee/a.txt")
    assert fails(NotADirectoryError, "/home/kim/a.txt/b")

@test("resolve: 실행 권한이 없는 디렉터리는 지나갈 수 없다")
def _():
    assert fails(PermissionError, "/home/kim/a.txt", "other")
    assert fails(PermissionError, "/etc/passwd", "group"), "읽기 권한만으로는 안의 파일에 닿지 못합니다"
    assert resolve(INODES, "/home/kim", "other") == 25, "디렉터리 자신을 찾는 데에는 그 디렉터리의 권한이 필요 없습니다"
`,
    hints: [
      "`(mode >> SHIFT[who]) & BIT[want]`가 0이 아니면 권한이 있습니다. `bool(...)`로 감쌉니다.",
      "확인 순서는 `node[\"type\"] != \"dir\"`, `not allowed(node[\"mode\"], who, \"x\")`, `name not in node[\"entries\"]`입니다.",
      "세 확인을 지나면 `number = node[\"entries\"][name]`으로 옮깁니다.",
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
    title: "링크 수로 공간 돌려받기",
    prompt: md`
디렉터리 하나만 있는 작은 파일 시스템을 완성합니다. \`self.names\`는 \`{이름: inode 번호}\`, \`self.inodes\`는 \`{번호: {"links": 링크 수, "opened": 열린 횟수, "blocks": 블록 수}}\`입니다.

1. \`link(old, new)\`: \`old\`와 같은 inode를 가리키는 이름 \`new\`를 만들고 링크 수를 늘립니다.
2. \`unlink(name)\`: 이름을 지우고 링크 수를 줄입니다.
3. \`open(name)\`은 inode 번호를 돌려주며 열린 횟수를 늘리고, \`close(number)\`는 줄입니다.
4. 링크 수와 열린 횟수가 모두 0이 되면 **그 순간** inode를 지우고 블록을 \`self.free\`에 돌려줍니다. \`unlink\`와 \`close\`가 함께 쓰는 \`_release\`에 작성합니다.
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
        # TODO: 링크 수와 열린 횟수가 모두 0이면 블록을 돌려주고 inode를 지웁니다.
        pass

    def link(self, old, new):
        # TODO: 같은 번호를 가리키는 이름을 만들고 링크 수를 늘립니다.
        self.create(new, 0)

    def unlink(self, name):
        # TODO: 이름을 지우고 링크 수를 줄인 뒤 _release를 부릅니다.
        self.names.pop(name)

    def open(self, name):
        number = self.names[name]
        self.inodes[number]["opened"] += 1
        return number

    def close(self, number):
        # TODO: 열린 횟수를 줄인 뒤 _release를 부릅니다.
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
@test("unlink: 이름이 하나뿐이면 바로 비운다")
def _():
    fs = TinyFS(100)
    fs.create("a", 30)
    assert fs.free == 70
    fs.unlink("a")
    assert fs.free == 100 and fs.names == {} and fs.inodes == {}, f"free={fs.free}, inodes={fs.inodes}"

@test("link: 이름이 남아 있으면 비우지 않는다")
def _():
    fs = TinyFS(100)
    fs.create("a", 30)
    fs.link("a", "b")
    assert fs.names["a"] == fs.names["b"] and fs.inodes[fs.names["b"]]["links"] == 2
    fs.unlink("a")
    assert fs.free == 70 and "b" in fs.names
    fs.unlink("b")
    assert fs.free == 100

@test("open: 열려 있으면 닫을 때 비운다")
def _():
    fs = TinyFS(100)
    fs.create("log", 40)
    first, second = fs.open("log"), fs.open("log")
    fs.unlink("log")
    assert fs.free == 60 and "log" not in fs.names
    fs.close(first)
    assert fs.free == 60, "아직 한 프로그램이 열고 있습니다"
    fs.close(second)
    assert fs.free == 100 and fs.inodes == {}

@test("close: 이름이 남아 있으면 비우지 않는다")
def _():
    fs = TinyFS(100)
    fs.create("a", 10)
    fs.close(fs.open("a"))
    assert fs.free == 90 and "a" in fs.names
`,
    hints: [
      "`_release`에서는 `node = self.inodes[number]`를 얻고 `if node[\"links\"] == 0 and node[\"opened\"] == 0:`일 때 `self.free += node[\"blocks\"]`와 `del self.inodes[number]`를 실행합니다.",
      "`link`는 `number = self.names[old]`를 `self.names[new]`에 넣고 `self.inodes[number][\"links\"] += 1`입니다. 새 inode를 만들지 않습니다.",
      "`unlink`에서는 `number = self.names.pop(name)`으로 번호를 얻은 뒤 링크 수를 줄입니다.",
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
