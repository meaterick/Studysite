import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "세마포어 만들기",
    prompt: md`
값과 대기 큐를 가진 세마포어를 클래스 \`Semaphore\`로 완성합니다. 실제 스레드를 대기 상태로 바꾸는 대신, 스레드의 이름을 리스트 \`sleeping\`에 저장합니다.

클래스는 함께 사용하는 값과 함수를 묶어 정의하는 문법입니다. 시작 코드의 \`self\`는 지금 사용하는 세마포어를 나타내며, 함수를 호출할 때는 전달하지 않습니다. \`__init__\`은 세마포어를 만들 때 한 번 실행되어 두 값을 저장합니다. \`self.value\`는 세마포어의 값이고, \`self.sleeping\`은 대기 중인 스레드의 이름을 저장하는 리스트입니다.

**전달받는 값**

- \`wait(name)\`: \`name\`은 \`wait\`를 호출한 스레드의 이름입니다.
- \`signal()\`: 전달받는 값이 없습니다.

**반환하는 값과 규칙**

1. \`wait\`는 \`self.value\`가 0보다 크면 1 줄이고 \`True\`를 반환합니다.
2. \`wait\`는 \`self.value\`가 0이면 이름을 \`self.sleeping\`의 맨 뒤에 추가하고 \`False\`를 반환합니다.
3. \`signal\`은 대기 중인 이름이 있으면 **가장 먼저 추가된** 이름을 \`self.sleeping\`에서 제거하고 그 이름을 반환합니다. 이때 \`self.value\`는 늘리지 않습니다.
4. \`signal\`은 대기 중인 이름이 없으면 \`self.value\`를 1 늘리고 \`None\`을 반환합니다.

**예**: 초깃값이 2인 세마포어에서 A, B, C가 차례로 \`wait\`를 호출하면 \`True\`, \`True\`, \`False\`를 반환합니다. 이때 값은 0이고 \`sleeping\`은 \`["C"]\`입니다. 이어서 \`signal()\`을 호출하면 \`"C"\`를 반환합니다. 값은 그대로 0이고 \`sleeping\`은 \`[]\`이 됩니다.
`,
    starter: py`
class Semaphore:
    def __init__(self, value):
        self.value = value
        self.sleeping = []

    def wait(self, name):
        # TODO: 진행할 수 있으면 True, 대기해야 하면 False를 반환합니다.
        return True

    def signal(self):
        # TODO: 준비 상태로 바꾼 스레드의 이름을 반환합니다. 없으면 값을 늘립니다.
        return None

pool = Semaphore(2)
print([pool.wait(name) for name in "ABC"], pool.value, pool.sleeping)
print(pool.signal(), pool.value, pool.sleeping)
`,
    tests: py`
@test("wait: 값이 0보다 클 때만 진행한다")
def _():
    s = Semaphore(2)
    assert [s.wait(n) for n in "ABCD"] == [True, True, False, False]
    assert (s.value, s.sleeping) == (0, ["C", "D"]), f"결과: {(s.value, s.sleeping)}"

@test("signal: 먼저 대기한 스레드부터 준비 상태로 바꾸고 값은 그대로다")
def _():
    s = Semaphore(1)
    for n in "ABC":
        s.wait(n)
    assert s.signal() == "B" and s.value == 0
    assert s.signal() == "C" and s.value == 0

@test("signal: 대기 중인 스레드가 없으면 값이 늘어난다")
def _():
    s = Semaphore(0)
    assert s.signal() is None and s.value == 1
    assert s.wait("A") is True and s.value == 0, "signal로 늘어난 값을 사용해 기다리지 않고 진행해야 합니다"
`,
    hints: [
      "`wait`부터 완성합니다. `if self.value > 0:`으로 값이 0보다 큰 경우와 0인 경우를 나누고, 규칙 1과 2의 동작을 각각 작성합니다. `signal`도 같은 방법으로 `if self.sleeping:`(대기 중인 이름이 있는 경우)과 없는 경우를 나눕니다.",
      "맨 뒤에 추가하는 코드는 `self.sleeping.append(name)`입니다. `self.sleeping.pop(0)`은 가장 먼저 추가된 이름을 제거하면서 반환합니다. 괄호 안의 0을 빠뜨리면 맨 뒤의 이름이 제거됩니다. `signal`이 이름을 반환할 때는 `self.value`를 바꾸지 않습니다.",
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
생산자와 소비자가 크기가 정해진 버퍼를 함께 사용하는 프로그램을 고칩니다. 지금 \`producer\`는 버퍼가 가득 찼는지 확인하지 않고, \`consumer\`는 비었는지 한 번만 확인합니다. 두 함수를 고쳐, 어떤 순서로 실행되어도 버퍼의 크기를 넘지 않고 데이터를 잃지 않게 합니다.

**제너레이터로 스레드 재현하기**

여러 실행 순서를 검사하려고 실제 스레드 대신 제너레이터를 사용합니다. \`yield\`가 있는 함수를 호출하면 **제너레이터(generator)**가 만들어집니다. \`next(제너레이터)\`를 호출하면 다음 \`yield\`까지 실행하고, \`yield\` 뒤의 값을 반환한 다음 그 위치에서 멈춥니다. 다시 \`next\`를 호출하면 멈춘 위치의 다음 줄부터 실행합니다.

함수 \`run\`은 스케줄러의 역할을 합니다. 준비 상태의 스레드 하나를 무작위로 선택해 다음 \`yield\`까지 실행하는 일을 반복하고, 반환된 값에 따라 다음과 같이 처리합니다.

- \`yield "wait"\`: 그 스레드를 대기 상태로 바꿉니다. 다른 스레드가 알릴 때까지 실행하지 않습니다.
- \`yield "notify_all"\`: 대기 중인 스레드를 모두 준비 상태로 바꿉니다. 준비 상태가 된 스레드가 **바로 실행된다는 보장은 없습니다**.

두 \`yield\` 사이의 코드는 실행 도중에 다른 스레드로 바뀌지 않습니다. 따라서 잠금을 얻은 상태에서 실행하는 코드와 같습니다.

**전달받는 값**

- \`buffer\`: 버퍼로 사용하는 리스트
- \`capacity\`: 버퍼에 저장할 수 있는 최대 개수
- \`items\`: 생산자가 저장할 데이터
- \`count\`: 소비자가 꺼낼 데이터의 개수
- \`got\`: 소비자가 꺼낸 데이터를 저장할 리스트

**규칙**

1. 생산자는 버퍼가 가득 차 있는 동안 \`yield "wait"\`로 기다리고, 빈 공간이 있을 때만 저장합니다.
2. 소비자는 버퍼가 비어 있는 동안 \`yield "wait"\`로 기다리고, 데이터가 있을 때만 꺼냅니다.
3. 데이터를 저장하거나 꺼낸 뒤에는 \`yield "notify_all"\`로 알립니다.
4. \`run\`은 고치지 않습니다.

**예**: 시작 코드의 아래쪽은 크기가 1인 버퍼에 0, 1, 2, 3을 저장하고 소비자 둘이 두 개씩 꺼냅니다. 올바른 결과는 \`받은 데이터 [0, 1, 2, 3] 남은 스레드 0\`입니다. 고치기 전에도 이 실행 순서에서는 같은 결과가 나오지만, 채점에서는 수백 가지 순서로 실행하므로 오류가 드러납니다.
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
    return len(asleep)                # 끝까지 대기 상태로 남은 스레드의 수

def producer(buffer, capacity, items):
    for item in items:
        # TODO: 가득 차 있는 동안 기다립니다. 지금은 확인하지 않고 저장합니다.
        buffer.append(item)
        yield "notify_all"

def consumer(buffer, count, got):
    for _ in range(count):
        if not buffer:                # TODO: 대기가 끝난 뒤에도 다시 확인하게 고칩니다.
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
    """크기를 넘겨 저장하거나 빈 상태에서 꺼내면 오류를 내는 버퍼"""
    def __init__(self, capacity):
        super().__init__()
        self.capacity = capacity
    def append(self, item):
        assert len(self) < self.capacity, "가득 찬 버퍼에 저장했습니다. 저장하기 전에 빈 공간이 있는지 확인해야 합니다"
        super().append(item)
    def pop(self, *index):
        assert len(self) > 0, "빈 버퍼에서 꺼냈습니다. 대기가 끝난 뒤 조건을 다시 확인해야 합니다"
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
      "소비자부터 고칩니다. 지금은 `if not buffer:`로 한 번만 확인하므로, 대기가 끝났을 때 버퍼가 비어 있어도 꺼내려고 합니다. `if`를 `while`로 바꾸면 버퍼에 데이터가 있을 때까지 확인과 대기를 반복합니다.",
      "생산자는 데이터를 저장하기 전에 버퍼의 길이를 확인해야 합니다. `buffer.append(item)` 앞에 `while len(buffer) >= capacity:`를 작성하고, 그 아래에 들여 써서 `yield \"wait\"`를 작성합니다. 저장한 다음에 확인하면 이미 크기를 넘은 뒤입니다.",
      "저장하거나 꺼낸 다음에 있는 `yield \"notify_all\"`은 그대로 둡니다. 이 줄을 지우면 대기 중인 스레드가 준비 상태로 바뀌지 않아 끝까지 남습니다.",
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
