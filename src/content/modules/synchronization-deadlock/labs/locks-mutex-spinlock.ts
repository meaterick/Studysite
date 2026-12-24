import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "원자적 명령으로 안전한 덧셈 만들기",
    prompt: md`
브라우저에서는 실제 스레드를 만들 수 없으므로 제너레이터로 흉내 냅니다. 스레드 함수의 \`yield\`가 **다른 스레드로 바뀔 수 있는 지점**입니다. \`yield\`가 없는 함수는 중간에 끊기지 않으므로 원자적 명령처럼 동작합니다. \`run_threads\`는 스레드를 무작위 순서로 한 걸음씩 진행합니다.

\`unsafe_add\`는 읽기와 쓰기 사이에서 바뀔 수 있어 틀린 결과를 냅니다. 다음 네 함수를 완성합니다.

1. \`test_and_set(mem)\`: \`mem["lock"]\`의 옛 값을 돌려주면서 1로 바꿉니다.
2. \`compare_and_swap(mem, key, old, new)\`: \`mem[key]\`가 \`old\`와 같으면 \`new\`로 바꾸고 \`True\`를, 아니면 그대로 두고 \`False\`를 돌려줍니다.
3. \`locked_add(mem, times)\`: \`unsafe_add\`의 읽기부터 쓰기까지를 스핀락으로 감쌉니다. 기다릴 때마다 \`yield\`합니다.
4. \`cas_add(mem, times)\`: 잠금 없이 \`compare_and_swap\`이 성공할 때까지 되풀이해 1씩 더합니다. 읽은 다음에는 반드시 \`yield\`합니다.
`,
    starter: py`
import random

def run_threads(threads, seed):
    rng, alive = random.Random(seed), list(threads)
    while alive:
        thread = rng.choice(alive)
        try:
            next(thread)              # 다음 yield까지 진행한다
        except StopIteration:
            alive.remove(thread)

def unsafe_add(mem, times):
    for _ in range(times):
        value = mem["counter"]        # 읽기
        yield                         # 여기서 다른 스레드로 바뀔 수 있다
        mem["counter"] = value + 1    # 쓰기

def test_and_set(mem):
    # TODO: 옛 값을 기억해 두고 1을 쓴 뒤 옛 값을 돌려줍니다.
    return 0

def compare_and_swap(mem, key, old, new):
    # TODO: 기대한 값과 같을 때만 바꿉니다.
    return False

def locked_add(mem, times):
    for _ in range(times):
        # TODO: 잠금을 얻을 때까지 기다립니다.
        value = mem["counter"]
        yield
        mem["counter"] = value + 1
        # TODO: 잠금을 놓습니다.

def cas_add(mem, times):
    for _ in range(times):
        # TODO: 읽고, yield하고, compare_and_swap이 성공하면 끝냅니다.
        yield

for add in (unsafe_add, locked_add):
    mem = {"lock": 0, "counter": 0}
    run_threads([add(mem, 5) for _ in range(3)], seed=0)
    print(add.__name__, mem["counter"], "/ 15")
`,
    tests: py`
@test("test_and_set: 옛 값을 돌려주고 1을 쓴다")
def _():
    mem = {"lock": 0, "counter": 0}
    assert test_and_set(mem) == 0 and mem["lock"] == 1
    assert test_and_set(mem) == 1 and mem["lock"] == 1

@test("compare_and_swap: 기대한 값일 때만 바꾼다")
def _():
    mem = {"counter": 5}
    assert compare_and_swap(mem, "counter", 5, 6) is True and mem["counter"] == 6
    assert compare_and_swap(mem, "counter", 5, 9) is False and mem["counter"] == 6

@test("locked_add: 순서를 200가지로 바꾸어도 15다")
def _():
    for seed in range(200):
        mem = {"lock": 0, "counter": 0}
        run_threads([locked_add(mem, 5) for _ in range(3)], seed)
        assert mem["counter"] == 15, f"seed={seed}: {mem['counter']}"
        assert mem["lock"] == 0, "끝난 뒤에는 잠금이 풀려 있어야 합니다"

@test("cas_add: 잠금 없이도 15다")
def _():
    for seed in range(200):
        mem = {"lock": 0, "counter": 0}
        run_threads([cas_add(mem, 5) for _ in range(3)], seed)
        assert mem["counter"] == 15, f"seed={seed}: {mem['counter']}"
        assert mem["lock"] == 0, "cas_add는 잠금을 쓰지 않습니다"

@test("cas_add: 읽은 뒤에 다른 스레드로 바뀔 수 있다")
def _():
    mem = {"lock": 0, "counter": 0}
    a, b = cas_add(mem, 1), cas_add(mem, 1)
    next(a); next(b)
    assert mem["counter"] == 0, "읽은 다음 곧바로 yield해야 합니다"
`,
    hints: [
      "`test_and_set`은 `old = mem[\"lock\"]`, `mem[\"lock\"] = 1`, `return old`의 세 줄입니다.",
      "잠금을 얻는 부분은 `while test_and_set(mem): yield`입니다. 놓을 때는 `mem[\"lock\"] = 0`입니다.",
      "`cas_add`의 안쪽은 `while True:` 안에서 `old = mem[\"counter\"]`, `yield`, `if compare_and_swap(mem, \"counter\", old, old + 1): break` 순서입니다.",
    ],
    solution: py`
import random

def run_threads(threads, seed):
    rng, alive = random.Random(seed), list(threads)
    while alive:
        thread = rng.choice(alive)
        try:
            next(thread)
        except StopIteration:
            alive.remove(thread)

def unsafe_add(mem, times):
    for _ in range(times):
        value = mem["counter"]
        yield
        mem["counter"] = value + 1

def test_and_set(mem):
    old = mem["lock"]
    mem["lock"] = 1
    return old

def compare_and_swap(mem, key, old, new):
    if mem[key] == old:
        mem[key] = new
        return True
    return False

def locked_add(mem, times):
    for _ in range(times):
        while test_and_set(mem):
            yield
        value = mem["counter"]
        yield
        mem["counter"] = value + 1
        mem["lock"] = 0

def cas_add(mem, times):
    for _ in range(times):
        while True:
            old = mem["counter"]
            yield
            if compare_and_swap(mem, "counter", old, old + 1):
                break

for add in (unsafe_add, locked_add, cas_add):
    mem = {"lock": 0, "counter": 0}
    run_threads([add(mem, 5) for _ in range(3)], seed=0)
    print(add.__name__, mem["counter"], "/ 15")
`,
  },
]);
