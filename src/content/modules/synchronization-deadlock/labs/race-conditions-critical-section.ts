import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "모든 실행 순서로 경쟁 상태 찾기",
    prompt: md`
두 스레드 A와 B가 같은 계좌에서 출금합니다. 각 스레드는 두 단계를 차례로 실행합니다.

- **확인**: 잔액이 출금액 이상인지 기록합니다.
- **출금**: 확인할 때 충분했으면 **지금 잔액**에서 출금액을 뺍니다.

1. \`orders(n, m)\`: A의 단계 \`n\`개와 B의 단계 \`m\`개가 섞이는 모든 순서를 \`"AABB"\` 같은 문자열 리스트로 돌려줍니다.
2. \`run(order, balance, amounts)\`: 순서대로 실행한 최종 잔액을 돌려줍니다. \`amounts\`는 \`{"A": 금액, "B": 금액}\`입니다.
3. \`has_race(balance, amounts)\`: 섞어 실행한 결과 가운데, 한 스레드를 끝까지 실행한 뒤 다른 스레드를 실행해서는 나올 수 없는 값이 있으면 \`True\`를 돌려줍니다.
`,
    starter: py`
from itertools import combinations

def orders(n, m):
    # TODO: n + m칸 가운데 A가 들어갈 n칸을 고르는 모든 경우를 만듭니다.
    return []

def run(order, balance, amounts):
    step = {"A": 0, "B": 0}
    enough = {}
    for who in order:
        # TODO: 첫 번째 단계면 확인하고, 두 번째 단계면 출금합니다.
        step[who] += 1
    return balance

def has_race(balance, amounts):
    # TODO: "AABB"와 "BBAA"의 결과에 없는 값이 나오는지 확인합니다.
    return False

print(orders(2, 2))
print({order: run(order, 100, {"A": 80, "B": 50}) for order in orders(2, 2)})
print(has_race(100, {"A": 80, "B": 50}), has_race(100, {"A": 30, "B": 50}))
`,
    tests: py`
@test("orders: 순서가 빠지거나 겹치지 않는다")
def _():
    assert sorted(orders(2, 2)) == ["AABB", "ABAB", "ABBA", "BAAB", "BABA", "BBAA"], f"결과: {orders(2, 2)}"
    assert len(set(orders(3, 3))) == 20
    assert orders(1, 0) == ["A"]

@test("run: 차례로 실행하면 두 번째 출금이 거절된다")
def _():
    assert run("AABB", 100, {"A": 80, "B": 50}) == 20
    assert run("BBAA", 100, {"A": 80, "B": 50}) == 50

@test("run: 둘 다 확인을 통과하면 잔액이 음수가 된다")
def _():
    got = run("ABAB", 100, {"A": 80, "B": 50})
    assert got == -30, f"둘 다 통과한 뒤 차례로 빼면 -30입니다. 결과: {got}"

@test("has_race: 잔액이 모자랄 때만 문제가 드러난다")
def _():
    assert has_race(100, {"A": 80, "B": 50}) is True
    assert has_race(100, {"A": 30, "B": 50}) is False, "둘 다 출금할 수 있으면 순서와 상관없이 20입니다"
    assert has_race(10, {"A": 80, "B": 50}) is False, "둘 다 거절되면 순서와 상관없이 10입니다"
`,
    hints: [
      "본문의 `combinations(range(n + m), n)`을 그대로 쓸 수 있습니다. 고른 칸에는 `\"A\"`, 나머지에는 `\"B\"`를 넣습니다.",
      "`step[who]`가 0이면 `enough[who] = balance >= amounts[who]`를, 1이면 `if enough[who]: balance -= amounts[who]`를 실행합니다.",
      "`serial = {run(\"AABB\", ...), run(\"BBAA\", ...)}`를 구하고, `any(run(o, ...) not in serial for o in orders(2, 2))`를 돌려줍니다.",
    ],
    solution: py`
from itertools import combinations

def orders(n, m):
    result = []
    for spots in combinations(range(n + m), n):
        result.append("".join("A" if i in spots else "B" for i in range(n + m)))
    return result

def run(order, balance, amounts):
    step = {"A": 0, "B": 0}
    enough = {}
    for who in order:
        if step[who] == 0:
            enough[who] = balance >= amounts[who]
        elif enough[who]:
            balance -= amounts[who]
        step[who] += 1
    return balance

def has_race(balance, amounts):
    serial = {run("AABB", balance, amounts), run("BBAA", balance, amounts)}
    return any(run(order, balance, amounts) not in serial for order in orders(2, 2))

print(orders(2, 2))
print({order: run(order, 100, {"A": 80, "B": 50}) for order in orders(2, 2)})
print(has_race(100, {"A": 80, "B": 50}), has_race(100, {"A": 30, "B": 50}))
`,
  },
]);
