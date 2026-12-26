import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "도착 순서 정책을 쓰는 읽기-쓰기 잠금",
    prompt: md`
도착 순서 정책을 쓰는 읽기-쓰기 잠금을 클래스 \`RWLock\`으로 완성합니다. 실제 스레드를 대기 상태로 바꾸는 대신, 기다리는 요청을 리스트에 저장합니다. 시작 코드의 \`__init__\`은 잠금을 만들 때 다음 세 값을 저장합니다.

- \`self.mode\`: 지금 잠금의 종류입니다. \`"읽기"\`, \`"쓰기"\` 가운데 하나이며, 잠금을 가진 스레드가 없으면 \`None\`입니다.
- \`self.holders\`: 잠금을 가진 스레드의 이름을 저장한 리스트입니다.
- \`self.queue\`: 대기 큐입니다. 기다리는 요청을 \`(이름, 종류)\`로 묶어 도착한 순서대로 저장합니다.

**전달받는 값**

- \`name\`: 스레드의 이름
- \`mode\`: 요청의 종류인 \`"읽기"\` 또는 \`"쓰기"\`

**반환하는 값과 규칙**

1. \`acquire(name, mode)\`는 잠금을 얻으면 \`True\`, 기다려야 하면 \`False\`를 반환합니다.
2. 대기 큐가 **비어 있고** 잠금을 가진 스레드가 없으면 잠금을 얻습니다. 대기 큐가 **비어 있고** 지금 종류와 요청이 모두 \`"읽기"\`일 때도 얻습니다.
3. 그 밖의 요청은 대기 큐의 맨 뒤에 추가합니다.
4. \`release(name)\`은 잠금을 반납하고, 그 결과 새로 잠금을 얻은 이름의 리스트를 반환합니다. 잠금을 가진 스레드가 남아 있거나 대기 큐가 비어 있으면 빈 리스트를 반환합니다.
5. 잠금을 가진 스레드가 남지 않았으면 대기 큐의 맨 앞 요청이 잠금을 얻습니다. 맨 앞이 읽기이면 **바로 뒤에 이어지는 읽기 요청도 모두** 함께 얻습니다.

**예**: R1(읽기), R2(읽기), W(쓰기), R3(읽기)의 순서로 \`acquire\`를 호출하면 \`True\`, \`True\`, \`False\`, \`False\`를 반환합니다. \`release("R1")\`은 R2가 남아 있으므로 \`[]\`를, \`release("R2")\`는 W가 잠금을 얻으므로 \`["W"]\`를 반환합니다.
`,
    starter: py`
class RWLock:
    def __init__(self):
        # 지금 잠금의 종류: "읽기", "쓰기", None(가진 스레드 없음)
        self.mode = None
        self.holders = []  # 잠금을 가진 스레드의 이름
        self.queue = []    # 대기 큐: (이름, 종류)를 도착한 순서로 저장

    def acquire(self, name, mode):
        # TODO: 잠금을 얻을 수 있는 두 경우를 확인하고, 아니면
        # 대기 큐에 추가합니다.
        return True

    def release(self, name):
        self.holders.remove(name)
        # TODO: 가진 스레드가 없으면 대기 큐의 맨 앞
        # 요청부터 잠금을 얻게 합니다.
        return []

lock = RWLock()
print([lock.acquire(n, m) for n, m in [("R1", "읽기"), ("R2", "읽기"), ("W", "쓰기"), ("R3", "읽기")]])
print(lock.holders, lock.queue)
`,
    tests: py`
def after(*requests):
    lock = RWLock()
    return lock, [lock.acquire(n, m) for n, m in requests]

@test("acquire: 읽기는 여러 개를, 쓰기는 하나만 허용한다")
def _():
    lock, got = after(("R1", "읽기"), ("R2", "읽기"), ("W", "쓰기"))
    assert got == [True, True, False], f"결과: {got}"
    lock, got = after(("W1", "쓰기"), ("R1", "읽기"), ("W2", "쓰기"))
    assert got == [True, False, False], f"결과: {got}"

@test("acquire: 대기 중인 쓰기보다 나중에 온 읽기를 먼저 허용하지 않는다")
def _():
    lock, got = after(("R1", "읽기"), ("W", "쓰기"), ("R2", "읽기"))
    assert got == [True, False, False], "R2는 대기 큐에서 W 뒤에 추가되어야 합니다"
    assert lock.holders == ["R1"] and lock.queue == [("W", "쓰기"), ("R2", "읽기")]

@test("release: 읽는 스레드가 모두 반납해야 쓰기가 잠금을 얻는다")
def _():
    lock, _got = after(("R1", "읽기"), ("R2", "읽기"), ("W", "쓰기"), ("R3", "읽기"))
    assert lock.release("R1") == []
    assert lock.release("R2") == ["W"], "읽는 스레드가 모두 반납하면 맨 앞의 W만 잠금을 얻습니다"
    assert lock.mode == "쓰기" and lock.queue == [("R3", "읽기")]

@test("release: 이어지는 읽기 요청이 함께 잠금을 얻는다")
def _():
    lock, _got = after(("W1", "쓰기"), ("R1", "읽기"), ("R2", "읽기"), ("W2", "쓰기"), ("R3", "읽기"))
    assert lock.release("W1") == ["R1", "R2"], "W2 앞에 있는 읽기 요청만 함께 잠금을 얻습니다"
    assert lock.queue == [("W2", "쓰기"), ("R3", "읽기")]

@test("release: 대기 큐가 비어 있으면 처음 상태로 돌아간다")
def _():
    lock, _got = after(("W1", "쓰기"))
    assert lock.release("W1") == [] and lock.mode is None
    assert lock.acquire("W2", "쓰기") is True
`,
    hints: [
      "`acquire`부터 완성합니다. 잠금을 얻는 두 경우는 모두 대기 큐가 비어 있어야 하므로 이 조건을 먼저 확인합니다. 그다음 가진 스레드가 없는지, 또는 지금 종류와 요청이 모두 읽기인지 확인합니다. 한 줄로 쓰면 `if not self.queue and (self.mode is None or self.mode == mode == \"읽기\"):`입니다. `a == b == c`는 세 값이 모두 같은지 확인합니다.",
      "잠금을 얻으면 `self.mode`와 `self.holders`를 모두 바꿔야 합니다. `release`에서는 `if self.holders: return []`로 남은 스레드가 있는 경우를 먼저 처리합니다. 남은 스레드가 없으면 `self.mode = None`으로 바꾸고, 대기 큐도 비어 있으면 빈 리스트를 반환합니다.",
      "`self.queue.pop(0)`으로 맨 앞 요청을 꺼내 이름은 `self.holders`에 추가하고 종류는 `self.mode`에 저장합니다. 종류가 읽기이면 `while self.queue and self.queue[0][1] == \"읽기\":` 동안 맨 앞 요청을 계속 꺼내 추가합니다. `self.queue[0][1]`은 맨 앞 요청의 둘째 값인 종류입니다. 쓰기 요청이 맨 앞에 오면 멈춰야 합니다.",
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
