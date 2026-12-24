import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "도착 순서를 지키는 읽기-쓰기 잠금",
    prompt: md`
실제로 잠드는 대신, 기다리는 요청을 줄에 적는 읽기-쓰기 잠금을 만듭니다. \`mode\`는 \`"읽기"\`나 \`"쓰기"\`입니다.

1. \`acquire(name, mode)\`: 들어가면 \`True\`, 줄을 서면 \`False\`를 돌려줍니다. 들어갈 수 있는 경우는 두 가지입니다. 아무도 갖고 있지 않고 줄도 비었을 때, 또는 읽는 중이고 요청도 읽기이며 **줄이 비었을 때**입니다.
2. \`release(name)\`: 잠금을 놓고, 새로 들어간 이름의 리스트를 돌려줍니다. 잠금을 가진 스레드가 남아 있으면 빈 리스트입니다. 아무도 남지 않았으면 줄의 맨 앞을 들여보냅니다. 맨 앞이 읽기라면 **이어지는 읽기를 모두** 함께 들여보냅니다.
`,
    starter: py`
class RWLock:
    def __init__(self):
        self.mode = None       # 지금 잠금의 종류: "읽기", "쓰기", None
        self.holders = []      # 잠금을 가진 이름
        self.queue = []        # 기다리는 (이름, 종류), 먼저 온 순서

    def acquire(self, name, mode):
        # TODO: 들어갈 수 있는 두 경우를 확인하고, 아니면 줄을 세웁니다.
        return True

    def release(self, name):
        self.holders.remove(name)
        # TODO: 아무도 남지 않았으면 줄의 앞에서부터 들여보냅니다.
        return []

lock = RWLock()
print([lock.acquire(n, m) for n, m in [("R1", "읽기"), ("R2", "읽기"), ("W", "쓰기"), ("R3", "읽기")]])
print(lock.holders, lock.queue)
`,
    tests: py`
def after(*requests):
    lock = RWLock()
    return lock, [lock.acquire(n, m) for n, m in requests]

@test("acquire: 읽기끼리는 겹치고 쓰기는 혼자다")
def _():
    lock, got = after(("R1", "읽기"), ("R2", "읽기"), ("W", "쓰기"))
    assert got == [True, True, False], f"결과: {got}"
    lock, got = after(("W1", "쓰기"), ("R1", "읽기"), ("W2", "쓰기"))
    assert got == [True, False, False], f"결과: {got}"

@test("acquire: 기다리는 쓰기를 앞지르지 않는다")
def _():
    lock, got = after(("R1", "읽기"), ("W", "쓰기"), ("R2", "읽기"))
    assert got == [True, False, False], "R2는 W 뒤에 줄을 서야 합니다"
    assert lock.holders == ["R1"] and lock.queue == [("W", "쓰기"), ("R2", "읽기")]

@test("release: 마지막 읽기가 놓아야 쓰기가 들어간다")
def _():
    lock, _got = after(("R1", "읽기"), ("R2", "읽기"), ("W", "쓰기"), ("R3", "읽기"))
    assert lock.release("R1") == []
    assert lock.release("R2") == ["W"], "읽기가 모두 끝나면 맨 앞의 W만 들어갑니다"
    assert lock.mode == "쓰기" and lock.queue == [("R3", "읽기")]

@test("release: 이어지는 읽기를 함께 들여보낸다")
def _():
    lock, _got = after(("W1", "쓰기"), ("R1", "읽기"), ("R2", "읽기"), ("W2", "쓰기"), ("R3", "읽기"))
    assert lock.release("W1") == ["R1", "R2"], "W2 앞에 있는 읽기만 함께 들어갑니다"
    assert lock.queue == [("W2", "쓰기"), ("R3", "읽기")]

@test("release: 줄이 비면 처음 상태로 돌아간다")
def _():
    lock, _got = after(("W1", "쓰기"))
    assert lock.release("W1") == [] and lock.mode is None
    assert lock.acquire("W2", "쓰기") is True
`,
    hints: [
      "두 경우를 합치면 `if not self.queue and (self.mode is None or self.mode == mode == \"읽기\"):`입니다.",
      "`release`에서 `if self.holders: return []`로 먼저 돌아가고, 아니면 `self.mode = None`으로 되돌립니다.",
      "맨 앞을 꺼내 들여보낸 뒤 종류가 읽기이면 `while self.queue and self.queue[0][1] == \"읽기\":`로 이어서 들여보냅니다.",
    ],
    solution: py`
class RWLock:
    def __init__(self):
        self.mode = None
        self.holders = []
        self.queue = []

    def acquire(self, name, mode):
        if not self.queue and (self.mode is None or self.mode == mode == "읽기"):
            self.mode = mode
            self.holders.append(name)
            return True
        self.queue.append((name, mode))
        return False

    def release(self, name):
        self.holders.remove(name)
        if self.holders:
            return []
        self.mode = None
        if not self.queue:
            return []
        first, self.mode = self.queue.pop(0)
        self.holders.append(first)
        if self.mode == "읽기":
            while self.queue and self.queue[0][1] == "읽기":
                self.holders.append(self.queue.pop(0)[0])
        return list(self.holders)

lock = RWLock()
print([lock.acquire(n, m) for n, m in [("R1", "읽기"), ("R2", "읽기"), ("W", "쓰기"), ("R3", "읽기")]])
print(lock.holders, lock.queue)
`,
  },
]);
