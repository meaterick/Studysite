import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "모든 실행 순서를 확인해 경쟁 상태 찾기",
    prompt: md`
두 스레드 A와 B가 같은 계좌에서 동시에 출금할 때 경쟁 상태가 생기는지 확인하는 함수 세 개를 완성합니다. 가능한 실행 순서를 모두 실행하고, 한 스레드씩 차례로 실행했을 때는 나올 수 없는 잔액이 있는지 찾습니다.

각 스레드는 두 단계를 차례로 실행합니다.

- **확인**: 잔액이 출금액 이상인지 확인하고 결과를 기록합니다.
- **출금**: 기록한 결과가 참이면 **지금 잔액**에서 출금액을 뺍니다. 거짓이면 아무것도 하지 않습니다.

실행 순서는 \`"ABAB"\`처럼 문자열로 나타냅니다. 각 스레드의 첫 번째 문자는 확인, 두 번째 문자는 출금입니다. \`"ABAB"\`는 A의 확인, B의 확인, A의 출금, B의 출금 순서입니다.

**완성할 함수**

1. \`orders(n, m)\`은 A의 단계 수 \`n\`과 B의 단계 수 \`m\`을 전달받습니다. 가능한 모든 실행 순서를 문자열로 만들어 리스트로 반환합니다. 같은 순서를 두 번 만들지 않습니다. 예를 들어 \`orders(1, 1)\`의 결과에는 \`"AB"\`와 \`"BA"\`가 한 번씩 있습니다.
2. \`run(order, balance, amounts)\`는 실행 순서, 출금하기 전의 잔액, 스레드별 출금액을 전달받습니다. \`amounts\`는 \`{"A": 80, "B": 50}\`처럼 출금액을 저장한 딕셔너리입니다. 순서대로 실행한 뒤의 최종 잔액을 반환합니다.
3. \`has_race(balance, amounts)\`는 출금하기 전의 잔액과 스레드별 출금액을 전달받습니다. \`orders(2, 2)\`의 모든 순서를 실행합니다. 그 결과에 \`"AABB"\`와 \`"BBAA"\`의 최종 잔액이 아닌 값이 있으면 \`True\`를, 없으면 \`False\`를 반환합니다.

**예**: 잔액 100에서 A가 80, B가 50을 출금하는 경우

- \`"AABB"\`: A가 출금해 잔액이 20이 됩니다. B의 확인 결과는 거짓이므로 최종 잔액은 20입니다.
- \`"BBAA"\`: B가 출금해 잔액이 50이 됩니다. A의 확인 결과는 거짓이므로 최종 잔액은 50입니다.
- \`"ABAB"\`: 둘 다 확인 결과가 참이므로 80과 50을 모두 뺍니다. 최종 잔액은 -30입니다.

-30은 20도 50도 아니므로 \`has_race(100, {"A": 80, "B": 50})\`은 \`True\`를 반환합니다.
`,
    starter: py`
from itertools import combinations

def orders(n, m):
    # TODO: n + m개의 자리에서 A가 실행할 n개의 자리를
    # 선택하는 모든 경우를 만듭니다.
    return []

def run(order, balance, amounts):
    step = {"A": 0, "B": 0}    # 스레드별로 끝낸 단계의 수
    enough = {}                # 스레드별 확인 결과(True 또는 False)
    for who in order:
        # TODO: step[who]가 0이면 확인 결과를 기록하고,
        # 1이면 그 결과에 따라 출금합니다.
        step[who] += 1
    return balance

def has_race(balance, amounts):
    # TODO: 모든 순서의 결과 가운데 "AABB"와 "BBAA"의 결과가 아닌
    # 값이 있는지 확인합니다.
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

@test("run: 한 스레드씩 차례로 실행하면 잔액이 부족한 두 번째 출금은 하지 않는다")
def _():
    assert run("AABB", 100, {"A": 80, "B": 50}) == 20
    assert run("BBAA", 100, {"A": 80, "B": 50}) == 50

@test("run: 둘 다 확인을 통과하면 잔액이 음수가 된다")
def _():
    got = run("ABAB", 100, {"A": 80, "B": 50})
    assert got == -30, f"둘 다 확인 결과가 참이면 80과 50을 모두 빼서 -30입니다. 결과: {got}"

@test("has_race: 두 출금 가운데 하나만 할 수 있는 잔액이면 True를 반환한다")
def _():
    assert has_race(100, {"A": 80, "B": 50}) is True
    assert has_race(100, {"A": 30, "B": 50}) is False, "둘 다 출금할 수 있으면 순서와 상관없이 20입니다"
    assert has_race(10, {"A": 80, "B": 50}) is False, "둘 다 출금할 수 없으면 순서와 상관없이 10입니다"
`,
    hints: [
      "`orders`, `run`, `has_race`의 순서로 만듭니다. `has_race`가 앞의 두 함수를 호출하기 때문입니다. `orders`는 본문의 코드에서 `combinations(range(6), 3)`의 6을 `n + m`으로, 3을 `n`으로 바꾸면 됩니다. 바로 아래 줄에서 문자열을 만드는 `range(6)`의 6도 `n + m`으로 바꿉니다. 그러면 선택된 자리에는 `\"A\"`, 나머지 자리에는 `\"B\"`가 있는 문자열이 만들어지므로, 이 문자열을 리스트에 추가합니다.",
      "`run`에서는 확인 결과를 `enough[who]`에 저장하고, 출금 단계에서 그 값을 사용합니다. 출금 단계에서 잔액을 다시 확인하면 `\"ABAB\"`의 결과가 20이 되어 경쟁 상태가 나타나지 않습니다. 출금액은 확인할 때의 잔액이 아니라 지금의 `balance`에서 뺍니다.",
      "- `run`의 확인 단계는 `enough[who] = balance >= amounts[who]`입니다. 출금 단계는 `elif enough[who]:` 아래에 `balance -= amounts[who]`를 작성합니다.\n- `has_race`에서는 먼저 `\"AABB\"`와 `\"BBAA\"`의 결과를 `serial = {첫 번째 결과, 두 번째 결과}`로 저장합니다. 중괄호 안에 값을 나열하면 중복 없이 값을 모으는 집합이 됩니다.\n- 그다음 `any(run(o, balance, amounts) not in serial for o in orders(2, 2))`를 반환합니다. `any`는 조건이 하나라도 참이면 `True`를 반환합니다.",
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
