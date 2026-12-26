import { c, defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "원자적 명령으로 안전한 덧셈 만들기",
    prompt: md`
원자적 명령 두 개를 함수로 만들고, 이 함수를 사용해 여러 스레드가 함께 실행해도 결과가 맞는 덧셈 두 가지를 완성합니다.

브라우저에서는 실제 스레드를 만들 수 없으므로 제너레이터(generator)로 스레드를 모의 실행합니다. \`yield\`가 있는 함수를 호출하면 코드가 바로 실행되지 않고 제너레이터가 만들어집니다. \`next(제너레이터)\`를 호출하면 \`yield\`까지 실행하고 멈춥니다. 다시 \`next\`를 호출하면 멈춘 위치의 다음 줄부터 계속 실행합니다. 따라서 \`yield\`는 **다른 스레드로 바뀔 수 있는 지점**입니다. \`yield\`가 없는 함수는 중간에 멈추지 않으므로 원자적 명령처럼 동작합니다.

시작 코드에는 다음 두 함수가 있습니다. 두 함수는 고치지 않습니다.

- \`run_threads(threads, seed)\`: 끝나지 않은 스레드 가운데 하나를 무작위로 선택해 다음 \`yield\`까지 실행합니다. 모든 스레드가 끝날 때까지 이 일을 반복합니다. \`seed\`는 무작위 순서를 정하는 수입니다.
- \`unsafe_add(mem, times)\`: 읽기와 쓰기 사이에 \`yield\`가 있어 다른 스레드의 갱신이 사라질 수 있습니다.

\`mem\`은 공유 메모리를 나타내는 딕셔너리입니다. \`mem["lock"]\`은 잠금이며 0이면 아무도 보유하지 않은 상태, 1이면 보유한 상태입니다. \`mem["counter"]\`는 모든 스레드가 더하는 공유 변수입니다.

**완성할 함수**

1. \`test_and_set(mem)\`: \`mem["lock"]\`에 1을 저장하고, 저장하기 전의 값을 반환합니다.
2. \`compare_and_swap(mem, key, old, new)\`: \`mem[key]\`가 \`old\`와 같으면 \`new\`를 저장하고 \`True\`를 반환합니다. 다르면 값을 바꾸지 않고 \`False\`를 반환합니다.
3. \`locked_add(mem, times)\`: \`mem["counter"]\`에 1을 \`times\`번 더합니다. 더할 때마다 잠금을 얻은 뒤 읽기, \`yield\`, 쓰기를 실행하고 잠금을 반납합니다. 잠금을 얻지 못하면 \`yield\`한 뒤 다시 시도합니다.
4. \`cas_add(mem, times)\`: 잠금을 쓰지 않고 \`mem["counter"]\`에 1을 \`times\`번 더합니다. 더할 때마다 값을 읽고, \`yield\`한 뒤, \`compare_and_swap\`을 호출합니다. 실패하면 값을 다시 읽는 것부터 반복합니다.

**예**: \`mem["lock"]\`이 0일 때 \`test_and_set(mem)\`을 두 번 호출하면 차례로 0과 1을 반환합니다. 스레드 세 개가 1을 5번씩 더하면 \`locked_add\`와 \`cas_add\`의 결과는 언제나 15입니다. 시작 코드의 \`unsafe_add\`는 같은 일을 해도 7이 됩니다.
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
    # TODO: mem["lock"]의 이전 값을 변수에 저장하고, 1을 쓴 뒤 이전 값을 반환합니다.
    return 0

def compare_and_swap(mem, key, old, new):
    # TODO: mem[key]가 old와 같을 때만 new로 바꾸고 True를 반환합니다.
    return False

def locked_add(mem, times):
    for _ in range(times):
        # TODO: 잠금을 얻을 때까지 yield하고 다시 시도합니다.
        value = mem["counter"]
        yield
        mem["counter"] = value + 1
        # TODO: 잠금을 반납합니다.

def cas_add(mem, times):
    for _ in range(times):
        # TODO: 읽기, yield, compare_and_swap을 성공할 때까지 반복합니다.
        yield

for add in (unsafe_add, locked_add):
    mem = {"lock": 0, "counter": 0}
    run_threads([add(mem, 5) for _ in range(3)], seed=0)
    print(add.__name__, mem["counter"], "/ 15")
`,
    tests: py`
@test("test_and_set: 이전 값을 반환하고 1을 쓴다")
def _():
    mem = {"lock": 0, "counter": 0}
    assert test_and_set(mem) == 0 and mem["lock"] == 1
    assert test_and_set(mem) == 1 and mem["lock"] == 1

@test("compare_and_swap: 기대한 값일 때만 바꾼다")
def _():
    mem = {"counter": 5}
    assert compare_and_swap(mem, "counter", 5, 6) is True and mem["counter"] == 6
    assert compare_and_swap(mem, "counter", 5, 9) is False and mem["counter"] == 6

@test("locked_add: 무작위 순서 200가지에서 모두 15다")
def _():
    for seed in range(200):
        mem = {"lock": 0, "counter": 0}
        run_threads([locked_add(mem, 5) for _ in range(3)], seed)
        assert mem["counter"] == 15, f"seed={seed}: {mem['counter']}"
        assert mem["lock"] == 0, "끝난 뒤에는 잠금을 반납해 값이 0이어야 합니다"

@test("cas_add: 잠금을 쓰지 않아도 15다")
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
    assert mem["counter"] == 0, "읽은 다음 쓰기 전에 yield해야 합니다"
`,
    hints: [
      "`test_and_set`과 `compare_and_swap`을 먼저 만듭니다. `locked_add`는 `test_and_set`을, `cas_add`는 `compare_and_swap`을 호출하기 때문입니다. `test_and_set`에서는 `mem[\"lock\"]`의 값을 다른 변수에 저장한 다음 1을 씁니다. 1을 먼저 쓰면 이전 값이 남지 않아 언제나 1을 반환합니다.",
      "`locked_add`에서는 `test_and_set(mem)`이 1을 반환하는 동안 `yield`를 반복합니다. `yield` 없이 반복하면 잠금을 보유한 스레드가 실행되지 못해 프로그램이 끝나지 않습니다. 쓰기를 마치면 `mem[\"lock\"]`에 0을 저장해 반납합니다. `cas_add`에서는 실패할 때마다 `mem[\"counter\"]`를 다시 읽어야 합니다. 한 번 읽은 값을 계속 쓰면 다시 성공할 수 없습니다.",
      "- 잠금을 얻는 부분은 `while test_and_set(mem):` 아래에 `yield`를 들여 쓴 두 줄입니다.\n- `cas_add`의 반복문 안에는 `while True:`를 작성하고, 그 안에서 세 가지를 차례로 실행합니다. 먼저 `old = mem[\"counter\"]`로 읽고, 다음 줄에서 `yield`합니다.\n- 마지막으로 `if compare_and_swap(mem, \"counter\", old, old + 1):` 아래에 `break`를 작성합니다. `break`는 가장 안쪽 반복을 끝냅니다.",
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
C의 원자적 명령으로 스핀락을 만들고, 잠금 없이 값을 더하는 함수를 완성하는 선택 실습입니다. C가 처음이면 [[lesson:c-language-basics]]부터 보십시오. C11은 2011년에 정해진 C 언어의 표준이며, 본문의 원자적 명령을 \`<stdatomic.h>\`의 함수로 제공합니다.

- \`atomic_flag_test_and_set(&flag)\`: \`flag\`에 1을 저장하고 이전 값을 반환합니다.
- \`atomic_flag_clear(&flag)\`: \`flag\`에 0을 저장합니다.
- \`atomic_load(target)\`: 주소 \`target\`에 저장된 값을 읽어 반환합니다.

브라우저에서는 스레드를 만들 수 없으므로, 시작 코드의 두 함수가 다른 스레드의 동작을 모의 실행합니다. 두 함수는 고치지 않습니다.

- \`cpu_relax()\`: 잠금을 얻지 못했을 때 호출하는 함수입니다. 정해진 횟수만큼 호출되면 다른 스레드가 잠금을 반납합니다.
- \`cas(target, &expected, desired)\`: 주소 \`target\`의 값이 \`expected\`와 같으면 \`desired\`를 저장하고 \`true\`를 반환합니다. 다르면 \`expected\`에 **지금 값**을 저장하고 \`false\`를 반환합니다.

**완성할 함수**: \`lock\`은 스핀락의 주소입니다. 그 안에 있는 \`flag\`는 \`lock->flag\`로 쓰고, 주소는 \`&lock->flag\`로 씁니다.

1. \`spin_trylock(lock)\`: 잠금을 얻으면 \`true\`를 반환합니다. 이미 보유한 스레드가 있으면 기다리지 않고 \`false\`를 반환합니다.
2. \`spin_lock(lock)\`: 잠금을 얻을 때까지 반복합니다. 실패할 때마다 \`cpu_relax()\`를 한 번 호출합니다. 반환하는 값은 없습니다.
3. \`spin_unlock(lock)\`: 잠금을 반납합니다. 반환하는 값은 없습니다.
4. \`add_with_cas(target, n)\`: 잠금을 쓰지 않고 주소 \`target\`의 값에 \`n\`을 더합니다. \`cas()\`가 성공할 때까지 반복하고, **더하기 전의 값**을 반환합니다.

**예**: 아무도 보유하지 않은 잠금에 \`spin_trylock\`을 두 번 호출하면 차례로 \`true\`와 \`false\`를 반환합니다. \`counter\`가 10일 때 \`add_with_cas(&counter, 5)\`를 호출하고, \`cas\` 직전에 다른 스레드가 100을 더했다고 가정합니다. 이때 반환값은 110이고 \`counter\`는 115가 됩니다.
`,
    starter: c`
#include <stdatomic.h>
#include <stdbool.h>
#include <stdio.h>

typedef struct { atomic_flag flag; } spinlock_t;

// ── 다른 스레드의 동작을 모의 실행합니다: 고치지 않습니다 ──
static spinlock_t *held_by_other;    // 다른 스레드가 보유한 잠금
static int turns_left, relaxed;      // 그 스레드가 반납하기까지 남은 횟수, cpu_relax가 호출된 횟수
static int intrusions;               // cas 직전에 다른 스레드가 100을 더할 횟수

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
    // TODO: test-and-set이 반환한 이전 값으로 잠금을 얻었는지 판단합니다.
    return false;
}

void spin_lock(spinlock_t *lock) {
    // TODO: 잠금을 얻을 때까지 반복하고, 실패할 때마다 cpu_relax()를 호출합니다.
}

void spin_unlock(spinlock_t *lock) {
    // TODO: flag에 0을 저장해 잠금을 반납합니다.
}

int add_with_cas(atomic_int *target, int n) {
    // TODO: 값을 읽고, cas가 성공할 때까지 반복합니다.
    return 0;
}

int main(void) {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    printf("첫 시도 %d (1), ", spin_trylock(&lock));
    printf("두 번째 시도 %d (0)\n", spin_trylock(&lock));
    spin_unlock(&lock);
    printf("반납한 뒤 %d (1)\n", spin_trylock(&lock));

    atomic_int counter = 10;
    intrusions = 1;                  // cas 직전에 다른 스레드가 100을 한 번 더합니다.
    int before = add_with_cas(&counter, 5);
    printf("더하기 전 %d (110), 더한 뒤 %d (115)\n", before, atomic_load(&counter));
    return 0;
}
`,
    tests: c`
TEST("spin_trylock: 아무도 보유하지 않으면 true, 보유한 스레드가 있으면 false") {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    CHECK(spin_trylock(&lock), "아무도 보유하지 않은 잠금이므로 true를 반환해야 합니다. 이전 값이 0이면 잠금을 얻은 것입니다.");
    CHECK(!spin_trylock(&lock), "이미 보유한 잠금이므로 false를 반환해야 합니다.");
    CHECK_EQ(relaxed, 0, "spin_trylock이 cpu_relax를 호출한 횟수(기다리지 않으므로 0)");
}

TEST("spin_unlock: 반납한 잠금은 다시 얻을 수 있다") {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    CHECK(spin_trylock(&lock), "아무도 보유하지 않은 잠금이므로 true를 반환해야 합니다.");
    spin_unlock(&lock);
    CHECK(spin_trylock(&lock), "spin_unlock을 호출한 뒤이므로 true를 반환해야 합니다.");
}

TEST("spin_lock: 아무도 보유하지 않으면 기다리지 않고 얻는다") {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    spin_lock(&lock);
    CHECK_EQ(relaxed, 0, "cpu_relax가 호출된 횟수");
    CHECK(!spin_trylock(&lock), "spin_lock이 끝났으면 잠금을 보유한 상태여야 합니다.");
}

TEST("spin_lock: 다른 스레드가 반납할 때까지 cpu_relax를 호출하며 기다린다") {
    spinlock_t lock = {ATOMIC_FLAG_INIT};
    atomic_flag_test_and_set(&lock.flag);
    held_by_other = &lock;
    turns_left = 3;
    spin_lock(&lock);
    CHECK_EQ(relaxed, 3, "다른 스레드가 세 번째 호출에서 반납할 때 cpu_relax가 호출된 횟수");
    CHECK(!spin_trylock(&lock), "spin_lock이 끝났으면 다시 잠금을 보유한 상태여야 합니다.");
}

TEST("add_with_cas: 10에 5를 더하면 15이고 10을 반환한다") {
    atomic_int counter = 10;
    CHECK_EQ(add_with_cas(&counter, 5), 10, "add_with_cas(&counter, 5)의 반환값");
    CHECK_EQ(atomic_load(&counter), 15, "더한 뒤의 counter");
}

TEST("add_with_cas: 다른 스레드가 두 번 먼저 더해도 모든 덧셈이 반영된다") {
    atomic_int counter = 10;
    intrusions = 2;
    CHECK_EQ(add_with_cas(&counter, 5), 210, "다른 스레드가 100을 두 번 더한 뒤의 반환값");
    CHECK_EQ(atomic_load(&counter), 215, "더한 뒤의 counter(10 + 100 + 100 + 5)");
}
`,
    hints: [
      "`spin_trylock`부터 만듭니다. `spin_lock`에서 이 함수를 호출할 수 있기 때문입니다. `atomic_flag_test_and_set(&lock->flag)`이 반환하는 것은 **이전 값**입니다. 이전 값이 거짓(0)이면 잠금을 얻은 것이고, 참(1)이면 얻지 못한 것입니다. 따라서 `spin_trylock`은 이 값의 반대를 반환합니다. C에서는 값 앞에 `!`를 붙이면 참과 거짓이 바뀝니다.",
      "`add_with_cas`에서는 반복문 밖에서 `target`의 값을 한 번 읽어 `expected`에 저장합니다. `cas`가 실패하면 `expected`가 지금 값으로 바뀝니다. 그래서 새 값은 **반복할 때마다** `expected + n`으로 다시 계산해야 합니다. 반복문 밖에서 한 번만 계산하면 다른 스레드가 더한 값이 사라집니다.",
      "- `spin_lock`은 `while (!spin_trylock(lock)) { cpu_relax(); }` 한 줄로 작성할 수 있습니다.\n- `add_with_cas`에서는 먼저 `int expected = atomic_load(target);`으로 값을 읽습니다.\n- 다음 줄에 `while (!cas(target, &expected, expected + n)) { }`를 작성합니다. 실패하는 동안 반복한다는 뜻입니다.\n- 반복이 끝나면 `expected`에 더하기 전의 값이 있으므로 `return expected;`를 실행합니다.",
    ],
    solution: c`
#include <stdatomic.h>
#include <stdbool.h>
#include <stdio.h>

typedef struct { atomic_flag flag; } spinlock_t;

// ── 다른 스레드의 동작을 모의 실행합니다: 고치지 않습니다 ──
static spinlock_t *held_by_other;    // 다른 스레드가 보유한 잠금
static int turns_left, relaxed;      // 그 스레드가 반납하기까지 남은 횟수, cpu_relax가 호출된 횟수
static int intrusions;               // cas 직전에 다른 스레드가 100을 더할 횟수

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
        // 실패하면 cas가 expected에 지금 값을 저장한다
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
    intrusions = 1;                  // cas 직전에 다른 스레드가 100을 한 번 더합니다.
    int before = add_with_cas(&counter, 5);
    printf("더하기 전 %d (110), 더한 뒤 %d (115)\n", before, atomic_load(&counter));
    return 0;
}
`,
  },
]);
