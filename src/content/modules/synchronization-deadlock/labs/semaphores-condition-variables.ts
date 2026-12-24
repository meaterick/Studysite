import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "세마포어 만들기",
    prompt: md`
값과 대기 줄을 가진 세마포어를 만듭니다. 실제로 잠드는 대신, 스레드 이름을 대기 줄에 적습니다.

- \`wait(name)\`: 값이 0보다 크면 1 줄이고 \`True\`를 돌려줍니다. 0이면 이름을 줄의 맨 뒤에 넣고 \`False\`를 돌려줍니다.
- \`signal()\`: 잠든 스레드가 있으면 **가장 먼저 잠든** 스레드를 깨워 그 이름을 돌려줍니다. 이때 값은 늘리지 않습니다. 없으면 값을 1 늘리고 \`None\`을 돌려줍니다.
`,
    starter: py`
class Semaphore:
    def __init__(self, value):
        self.value = value
        self.sleeping = []

    def wait(self, name):
        # TODO: 지나가면 True, 잠들면 False를 돌려줍니다.
        return True

    def signal(self):
        # TODO: 깨운 스레드의 이름을 돌려줍니다. 없으면 값을 늘립니다.
        return None

pool = Semaphore(2)
print([pool.wait(name) for name in "ABC"], pool.value, pool.sleeping)
print(pool.signal(), pool.value, pool.sleeping)
`,
    tests: py`
@test("wait: 값이 있는 만큼만 지나간다")
def _():
    s = Semaphore(2)
    assert [s.wait(n) for n in "ABCD"] == [True, True, False, False]
    assert (s.value, s.sleeping) == (0, ["C", "D"]), f"결과: {(s.value, s.sleeping)}"

@test("signal: 먼저 잠든 스레드부터 깨우고 값은 그대로다")
def _():
    s = Semaphore(1)
    for n in "ABC":
        s.wait(n)
    assert s.signal() == "B" and s.value == 0
    assert s.signal() == "C" and s.value == 0

@test("signal: 잠든 스레드가 없으면 값이 늘어난다")
def _():
    s = Semaphore(0)
    assert s.signal() is None and s.value == 1
    assert s.wait("A") is True and s.value == 0, "기억해 둔 신호로 곧바로 지나가야 합니다"
`,
    hints: [
      "`wait`는 `if self.value > 0:`일 때와 아닐 때로 나눕니다.",
      "`self.sleeping.pop(0)`은 가장 먼저 들어온 이름을 꺼냅니다.",
    ],
    solution: py`
class Semaphore:
    def __init__(self, value):
        self.value = value
        self.sleeping = []

    def wait(self, name):
        if self.value > 0:
            self.value -= 1
            return True
        self.sleeping.append(name)
        return False

    def signal(self):
        if self.sleeping:
            return self.sleeping.pop(0)
        self.value += 1
        return None

pool = Semaphore(2)
print([pool.wait(name) for name in "ABC"], pool.value, pool.sleeping)
print(pool.signal(), pool.value, pool.sleeping)
`,
  },
  {
    key: "ex2",
    title: "크기가 정해진 버퍼를 조건 변수로 보호하기",
    prompt: md`
제너레이터로 스레드를 흉내 냅니다. \`yield\` 사이의 코드는 잠금을 쥔 것처럼 끊기지 않고 실행됩니다. 스케줄러 \`run\`은 스레드가 내보내는 값에 따라 다음과 같이 동작합니다.

- \`yield "wait"\`: 그 스레드를 재웁니다. 누군가 알릴 때까지 실행하지 않습니다.
- \`yield "notify_all"\`: 잠든 스레드를 모두 깨웁니다. 깨어난 스레드가 **곧바로 실행된다는 보장은 없습니다**.

지금 코드는 조건을 한 번만 확인해서 가끔 오류가 납니다. \`producer\`와 \`consumer\`를 고쳐 어떤 순서에서도 버퍼의 크기를 지키고 데이터를 잃지 않게 합니다.
`,
    starter: py`
import random

def run(threads, seed):
    rng = random.Random(seed)
    ready, asleep = list(threads), []
    while ready:
        thread = rng.choice(ready)
        try:
            action = next(thread)
        except StopIteration:
            ready.remove(thread)
            continue
        if action == "wait":
            ready.remove(thread)
            asleep.append(thread)
        elif action == "notify_all":
            ready += asleep
            asleep.clear()
    return len(asleep)                # 끝까지 깨어나지 못한 스레드의 수

def producer(buffer, capacity, items):
    for item in items:
        # TODO: 가득 차 있는 동안 기다립니다. 지금은 확인하지 않고 넣습니다.
        buffer.append(item)
        yield "notify_all"

def consumer(buffer, count, got):
    for _ in range(count):
        if not buffer:                # TODO: 깨어난 뒤에도 다시 확인하게 고칩니다.
            yield "wait"
        got.append(buffer.pop(0))
        yield "notify_all"

buffer, got = [], []
try:
    left = run([producer(buffer, 1, range(4)), consumer(buffer, 2, got), consumer(buffer, 2, got)], seed=1)
    print("받은 데이터", got, "남은 스레드", left)
except IndexError:
    print("빈 버퍼에서 꺼내려고 했습니다")
`,
    tests: py`
class Watched(list):
    """크기를 넘거나 빈 상태에서 꺼내면 알려 주는 버퍼"""
    def __init__(self, capacity):
        super().__init__()
        self.capacity = capacity
    def append(self, item):
        assert len(self) < self.capacity, "가득 찬 버퍼에 넣었습니다"
        super().append(item)
    def pop(self, *index):
        assert len(self) > 0, "빈 버퍼에서 꺼냈습니다. 깨어난 뒤 조건을 다시 확인해야 합니다"
        return super().pop(*index)

def trial(capacity, producers, consumers, seed):
    buffer, got = Watched(capacity), []
    threads = [producer(buffer, capacity, range(i * 10, i * 10 + 6)) for i in range(producers)]
    threads += [consumer(buffer, producers * 6 // consumers, got) for _ in range(consumers)]
    return run(threads, seed), got

@test("생산자 하나, 소비자 하나")
def _():
    for seed in range(100):
        left, got = trial(2, 1, 1, seed)
        assert left == 0 and got == list(range(6)), f"seed={seed}: 남은 스레드 {left}, 받은 데이터 {got}"

@test("소비자가 여럿이어도 빈 버퍼에서 꺼내지 않는다")
def _():
    for seed in range(200):
        left, got = trial(1, 1, 3, seed)
        assert left == 0 and sorted(got) == list(range(6)), f"seed={seed}: 남은 스레드 {left}, 받은 데이터 {got}"

@test("생산자와 소비자가 여럿이어도 데이터를 잃지 않는다")
def _():
    for seed in range(200):
        left, got = trial(2, 2, 3, seed)
        assert left == 0 and sorted(got) == [*range(6), *range(10, 16)], f"seed={seed}: 남은 스레드 {left}, 받은 데이터 {got}"
`,
    hints: [
      "소비자의 `if`를 `while`로 바꾸면 깨어난 뒤에 버퍼를 다시 확인합니다.",
      "생산자에는 넣기 전에 `while len(buffer) >= capacity: yield \"wait\"`를 넣습니다.",
      "넣거나 꺼낸 다음에는 상태가 바뀌었으므로 `yield \"notify_all\"`을 그대로 둡니다.",
    ],
    solution: py`
import random

def run(threads, seed):
    rng = random.Random(seed)
    ready, asleep = list(threads), []
    while ready:
        thread = rng.choice(ready)
        try:
            action = next(thread)
        except StopIteration:
            ready.remove(thread)
            continue
        if action == "wait":
            ready.remove(thread)
            asleep.append(thread)
        elif action == "notify_all":
            ready += asleep
            asleep.clear()
    return len(asleep)

def producer(buffer, capacity, items):
    for item in items:
        while len(buffer) >= capacity:
            yield "wait"
        buffer.append(item)
        yield "notify_all"

def consumer(buffer, count, got):
    for _ in range(count):
        while not buffer:
            yield "wait"
        got.append(buffer.pop(0))
        yield "notify_all"

buffer, got = [], []
left = run([producer(buffer, 1, range(4)), consumer(buffer, 2, got), consumer(buffer, 2, got)], seed=1)
print("받은 데이터", got, "남은 스레드", left)
`,
  },
]);
