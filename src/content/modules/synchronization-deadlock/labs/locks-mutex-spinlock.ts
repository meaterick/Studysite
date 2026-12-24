import { c, defineExercises, md, py } from "../../../kit";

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
  {
    key: "ex2",
    lang: "c",
    optional: true,
    title: "C11 원자적 연산으로 스핀락 만들기",
    prompt: md`
C11의 \`<stdatomic.h>\`에는 본문의 원자적 명령이 함수로 들어 있습니다. \`atomic_flag_test_and_set(&flag)\`은 옛 값을 돌려주면서 1을 쓰고, \`atomic_flag_clear(&flag)\`는 0으로 되돌립니다. C가 처음이면 [[lesson:c-language-basics]]부터 보십시오.

1. \`spin_trylock(lock)\`: 잠금을 얻었으면 \`true\`, 이미 잠겨 있으면 기다리지 않고 \`false\`를 돌려줍니다.
2. \`spin_lock(lock)\`: 잠금을 얻을 때까지 되풀이합니다. 실패할 때마다 \`cpu_relax()\`를 한 번 부릅니다.
3. \`spin_unlock(lock)\`: 잠금을 놓습니다.
4. \`add_with_cas(target, n)\`: 잠금 없이 \`cas()\`가 성공할 때까지 되풀이해 \`n\`을 더하고, **더하기 전의 값**을 돌려줍니다.

브라우저에서는 스레드를 만들 수 없으므로 \`cpu_relax()\`와 \`cas()\`가 다른 스레드의 움직임을 흉내 냅니다. \`cas(target, &expected, desired)\`는 실패하면 \`expected\`에 **지금 값**을 넣어 줍니다.
`,
    starter: c`
#include <stdatomic.h>
#include <stdbool.h>
#include <stdio.h>

typedef struct { atomic_flag flag; } spinlock_t;

// ── 다른 스레드 흉내: 고치지 않습니다 ───────────────────────
static spinlock_t *held_by_other;    // 다른 스레드가 쥔 잠금
static int turns_left, relaxed;      // 그 스레드가 놓기까지 남은 횟수, cpu_relax가 불린 횟수
static int intrusions;               // cas 직전에 끼어들어 100을 더할 횟수

void cpu_relax(void) {
    relaxed++;
    if (held_by_other && --turns_left == 0) atomic_flag_clear(&held_by_other->flag);
}

bool cas(atomic_int *target, int *expected, int desired) {
    if (intrusions > 0) {
        intrusions--;
        atomic_fetch_add(target, 100);
    }
    return atomic_compare_exchange_strong(target, expected, desired);
}
// ────────────────────────────────────────────────────────────

bool spin_trylock(spinlock_t *lock) {
    // TODO: test-and-set의 반환값이 뜻하는 것을 생각합니다.
    return false;
}

void spin_lock(spinlock_t *lock) {
    // TODO: 얻을 때까지 되풀이하면서 cpu_relax()를 부릅니다.
}

void spin_unlock(spinlock_t *lock) {
    // TODO: 0으로 되돌립니다.
}

int add_with_cas(atomic_int *target, int n) {
    // TODO: 값을 읽고, cas가 성공할 때까지 되풀이합니다.
    return 0;
}

int main(void) {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    printf("첫 시도 %d (1), ", spin_trylock(&lock));
    printf("두 번째 시도 %d (0)\n", spin_trylock(&lock));
    spin_unlock(&lock);
    printf("놓은 뒤 %d (1)\n", spin_trylock(&lock));

    atomic_int counter = 10;
    intrusions = 1;                  // 다른 스레드가 한 번 끼어들어 100을 더합니다.
    int before = add_with_cas(&counter, 5);
    printf("더하기 전 %d (110), 더한 뒤 %d (115)\n", before, atomic_load(&counter));
    return 0;
}
`,
    tests: c`
TEST("spin_trylock: 비어 있으면 true, 잠겨 있으면 false") {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    CHECK(spin_trylock(&lock), "비어 있는 잠금이므로 true를 돌려주어야 합니다. 옛 값이 0이면 내가 잠근 것입니다.");
    CHECK(!spin_trylock(&lock), "이미 잠겨 있으므로 false를 돌려주어야 합니다.");
    CHECK_EQ(relaxed, 0, "spin_trylock이 cpu_relax를 부른 횟수(기다리지 않으므로 0)");
}

TEST("spin_unlock: 놓은 잠금은 다시 얻을 수 있다") {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    CHECK(spin_trylock(&lock), "비어 있는 잠금이므로 true를 돌려주어야 합니다.");
    spin_unlock(&lock);
    CHECK(spin_trylock(&lock), "spin_unlock을 부른 뒤이므로 true를 돌려주어야 합니다.");
}

TEST("spin_lock: 비어 있으면 기다리지 않고 얻는다") {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    spin_lock(&lock);
    CHECK_EQ(relaxed, 0, "cpu_relax가 불린 횟수");
    CHECK(!spin_trylock(&lock), "spin_lock이 끝났으면 잠겨 있어야 합니다.");
}

TEST("spin_lock: 다른 스레드가 놓을 때까지 cpu_relax를 부르며 기다린다") {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    atomic_flag_test_and_set(&lock.flag);
    held_by_other = &lock;
    turns_left = 3;
    spin_lock(&lock);
    CHECK_EQ(relaxed, 3, "다른 스레드가 세 번째에 놓을 때 cpu_relax가 불린 횟수");
    CHECK(!spin_trylock(&lock), "spin_lock이 끝났으면 내가 잠근 상태여야 합니다.");
}

TEST("add_with_cas: 10에 5를 더하면 15이고 10을 돌려준다") {
    atomic_int counter = 10;
    CHECK_EQ(add_with_cas(&counter, 5), 10, "add_with_cas(&counter, 5)의 반환값");
    CHECK_EQ(atomic_load(&counter), 15, "더한 뒤의 counter");
}

TEST("add_with_cas: 다른 스레드가 두 번 끼어들어도 모두 더해진다") {
    atomic_int counter = 10;
    intrusions = 2;
    CHECK_EQ(add_with_cas(&counter, 5), 210, "끼어든 100이 두 번 더해진 뒤이므로, 반환값");
    CHECK_EQ(atomic_load(&counter), 215, "더한 뒤의 counter(10 + 100 + 100 + 5)");
}
`,
    hints: [
      "`atomic_flag_test_and_set`이 돌려주는 것은 **옛 값**입니다. 옛 값이 0(거짓)이면 비어 있던 잠금을 내가 잠근 것이므로, 얻었는지는 반환값의 반대입니다.",
      "`add_with_cas`는 반복문 밖에서 값을 한 번 읽습니다. `cas`가 실패하면 `expected`가 지금 값으로 바뀌므로, 더할 값은 **반복할 때마다** `expected + n`으로 다시 계산해야 합니다.",
      "`int expected = atomic_load(target);` 다음에 `while (!cas(target, &expected, expected + n)) { }`를 쓰고 `return expected;`를 실행합니다.",
    ],
    solution: c`
#include <stdatomic.h>
#include <stdbool.h>
#include <stdio.h>

typedef struct { atomic_flag flag; } spinlock_t;

// ── 다른 스레드 흉내: 고치지 않습니다 ───────────────────────
static spinlock_t *held_by_other;    // 다른 스레드가 쥔 잠금
static int turns_left, relaxed;      // 그 스레드가 놓기까지 남은 횟수, cpu_relax가 불린 횟수
static int intrusions;               // cas 직전에 끼어들어 100을 더할 횟수

void cpu_relax(void) {
    relaxed++;
    if (held_by_other && --turns_left == 0) atomic_flag_clear(&held_by_other->flag);
}

bool cas(atomic_int *target, int *expected, int desired) {
    if (intrusions > 0) {
        intrusions--;
        atomic_fetch_add(target, 100);
    }
    return atomic_compare_exchange_strong(target, expected, desired);
}
// ────────────────────────────────────────────────────────────

bool spin_trylock(spinlock_t *lock) {
    return !atomic_flag_test_and_set(&lock->flag);
}

void spin_lock(spinlock_t *lock) {
    while (!spin_trylock(lock)) {
        cpu_relax();
    }
}

void spin_unlock(spinlock_t *lock) {
    atomic_flag_clear(&lock->flag);
}

int add_with_cas(atomic_int *target, int n) {
    int expected = atomic_load(target);
    while (!cas(target, &expected, expected + n)) {
        // 실패하면 expected가 지금 값으로 바뀌어 있다
    }
    return expected;
}

int main(void) {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    printf("첫 시도 %d (1), ", spin_trylock(&lock));
    printf("두 번째 시도 %d (0)\n", spin_trylock(&lock));
    spin_unlock(&lock);
    printf("놓은 뒤 %d (1)\n", spin_trylock(&lock));

    atomic_int counter = 10;
    intrusions = 1;                  // 다른 스레드가 한 번 끼어들어 100을 더합니다.
    int before = add_with_cas(&counter, 5);
    printf("더하기 전 %d (110), 더한 뒤 %d (115)\n", before, atomic_load(&counter));
    return 0;
}
`,
  },
]);
