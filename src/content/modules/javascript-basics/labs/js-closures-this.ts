import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "한 번만 실행되는 결제 함수",
    prompt: md`
결제 버튼을 빠르게 두 번 눌러도 결제는 한 번만 실행되어야 합니다. 함수를 전달받아 **처음 한 번만 실행하는 새 함수**를 반환하는 \`once(action)\`을 완성합니다.

**전달받는 값**

- \`action\`: 한 번만 실행할 함수입니다. 인자는 몇 개든 전달받을 수 있습니다.

**반환하는 값**

- 아래 규칙대로 동작하는 새 함수를 반환합니다.

**새 함수의 규칙**

1. 처음 호출하면 전달받은 인자를 모두 \`action\`에 전달해 실행하고, \`action\`의 결과를 반환합니다.
2. 두 번째 호출부터는 \`action\`을 실행하지 않고 **처음의 결과**를 다시 반환합니다.
3. 처음의 결과가 \`undefined\`나 \`0\`이어도 두 번째부터는 실행하지 않습니다.
4. \`once\`를 여러 번 호출해 만든 함수들은 서로 영향을 주지 않습니다.

**예**

\`const add = once((a, b) => a + b);\`로 만든 함수의 결과는 다음과 같습니다.

| 순서 | 호출 | 반환값 | \`action\`의 실행 여부 |
| --- | --- | --- | --- |
| 1 | \`add(2, 3)\` | \`5\` | 실행합니다 |
| 2 | \`add(10, 20)\` | \`5\` | 실행하지 않습니다 |
`,
    starter: js`
function once(action) {
  // TODO: 이미 실행했는지와 처음의 결과를 저장할 변수 두 개를 선언합니다.
  return (...args) => {
    return action(...args);
  };
}

const pay = once((amount) => {
  console.log(amount, "원 결제");
  return "영수증";
});

console.log(pay(12000));
console.log(pay(12000));
`,
    tests: js`
test("once: 처음 호출하면 인자를 전달해 실행하고 결과를 반환한다", () => {
  const calls = [];
  const add = once((a, b) => { calls.push([a, b]); return a + b; });
  equal(add(2, 3), 5);
  equal(calls, [[2, 3]], "action이 전달받은 인자입니다.");
});

test("once: 두 번째부터는 실행하지 않는다", () => {
  let count = 0;
  const pay = once(() => { count++; return "영수증"; });
  pay(); pay(); pay();
  equal(count, 1, "action이 실행된 횟수입니다.");
});

test("once: 두 번째부터는 처음의 결과를 반환한다", () => {
  const pay = once((n) => "영수증 " + n);
  pay(1);
  equal(pay(2), "영수증 1");
});

test("once: 결과가 undefined나 0이어도 한 번만 실행한다", () => {
  let count = 0;
  const log = once(() => { count++; });
  log(); log();
  equal(count, 1, "결과가 undefined인 함수를 두 번 호출했을 때 action이 실행된 횟수입니다.");
  let zero = 0;
  const free = once(() => { zero++; return 0; });
  free();
  equal(free(), 0);
  equal(zero, 1, "결과가 0인 함수를 두 번 호출했을 때 action이 실행된 횟수입니다.");
});

test("once: 만든 함수마다 실행 여부와 결과를 따로 저장한다", () => {
  const a = once(() => "가");
  const b = once(() => "나");
  a();
  equal(b(), "나");
});
`,
    hints: [
      "저장할 값은 두 가지입니다. 하나는 이미 실행했는지를 나타내는 값이고, 다른 하나는 처음의 결과입니다. 호출이 끝난 뒤에도 값이 유지되어야 하므로, 두 변수는 `once`의 안, 반환하는 함수의 바깥에 선언합니다.",
      "결과가 있는지로 실행 여부를 판단하면 안 됩니다. 처음의 결과가 `undefined`나 `0`이면 아직 실행하지 않은 것으로 판단해 다시 실행하게 됩니다. 실행 여부는 `true`나 `false`를 저장하는 변수로 따로 관리합니다.",
      "`once`의 첫 부분에 `let done = false;`와 `let result;`를 작성합니다. 반환하는 함수에서는 `if (!done) { done = true; result = action(...args); }`로 처음에만 실행합니다. `if` 다음 줄에 `return result;`를 작성하면 언제나 처음의 결과를 반환합니다.",
    ],
    solution: js`
function once(action) {
  let done = false;
  let result;
  return (...args) => {
    if (!done) {
      done = true;
      result = action(...args);
    }
    return result;
  };
}

const pay = once((amount) => {
  console.log(amount, "원 결제");
  return "영수증";
});

console.log(pay(12000));
console.log(pay(12000));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "잔액을 직접 바꿀 수 없는 지갑",
    prompt: md`
바깥 코드가 잔액을 **직접 바꿀 수 없는** 지갑을 만듭니다. 시작 코드는 잔액을 객체의 속성 \`money\`에 저장하므로 \`wallet.money = 99999999\`로 바꿀 수 있습니다. 이 문제가 없도록 \`makeWallet(start)\`를 완성합니다.

**전달받는 값**

- \`start\`: 처음 잔액입니다. 전달하지 않으면 0입니다.

**반환하는 값**

아래 함수 네 개를 담은 객체를 반환합니다.

| 함수 | 하는 일 | 반환값 |
| --- | --- | --- |
| \`balance()\` | 잔액을 확인합니다 | 현재 잔액 |
| \`deposit(amount)\` | 잔액에 \`amount\`를 더합니다 | 더한 뒤의 잔액 |
| \`withdraw(amount)\` | 잔액이 \`amount\` 이상이면 뺍니다 | 뺐으면 \`true\`, 잔액이 모자라면 \`false\` |
| \`history()\` | 입금과 출금의 기록을 확인합니다 | 기록을 담은 배열 |

**규칙**

1. 잔액이 모자라 출금하지 못하면 잔액을 바꾸지 않고 기록도 남기지 않습니다.
2. 기록은 성공한 순서대로 저장합니다. 입금은 양수로, 출금은 음수로 저장합니다.
3. \`history()\`가 반환한 배열을 바꿔도 지갑의 기록은 바뀌지 않아야 합니다.
4. \`const deposit = wallet.deposit; deposit(500);\`처럼 함수를 변수에 저장해 호출해도 동작해야 합니다. \`this\`를 쓰지 않으면 이 조건을 만족합니다.

**예**

\`const w = makeWallet(1000);\`으로 만든 지갑의 결과는 다음과 같습니다.

| 순서 | 호출 | 반환값 |
| --- | --- | --- |
| 1 | \`w.deposit(5000)\` | \`6000\` |
| 2 | \`w.withdraw(99999)\` | \`false\` |
| 3 | \`w.withdraw(3000)\` | \`true\` |
| 4 | \`w.balance()\` | \`3000\` |
| 5 | \`w.history()\` | \`[5000, -3000]\` |
`,
    starter: js`
function makeWallet(start = 0) {
  const wallet = {
    // TODO: 바깥 코드가 바꿀 수 없도록 makeWallet 안의 변수로 옮깁니다.
    money: start,
    balance() {
      return this.money;
    },
  };
  // TODO: deposit, withdraw, history를 만듭니다.
  return wallet;
}

const wallet = makeWallet(10000);
console.log(wallet.balance());
`,
    tests: js`
test("balance, deposit: 금액을 더하고 새 잔액을 반환한다", () => {
  const w = makeWallet(10000);
  equal(w.balance(), 10000);
  equal(w.deposit(5000), 15000);
  equal(w.balance(), 15000);
  equal(makeWallet().balance(), 0, "처음 잔액을 전달하지 않은 지갑입니다.");
});

test("withdraw: 잔액이 충분하면 빼고 모자라면 바꾸지 않는다", () => {
  const w = makeWallet(3000);
  equal(w.withdraw(5000), false);
  equal(w.balance(), 3000, "출금에 실패한 뒤의 잔액입니다.");
  equal(w.withdraw(3000), true, "잔액과 같은 금액은 뺄 수 있습니다.");
  equal(w.balance(), 0);
});

test("history: 성공한 입금과 출금만 순서대로 저장한다", () => {
  const w = makeWallet(1000);
  w.deposit(5000);
  w.withdraw(99999);
  w.withdraw(3000);
  equal(w.history(), [5000, -3000]);
});

test("history: 반환받은 배열을 바꿔도 기록은 바뀌지 않는다", () => {
  const w = makeWallet(1000);
  w.deposit(500);
  w.history().push(777);
  equal(w.history(), [500]);
});

test("바깥 코드가 잔액을 직접 바꿀 수 없다", () => {
  const w = makeWallet(1000);
  for (const key of Object.keys(w)) {
    if (typeof w[key] !== "function") w[key] = 99999999;
  }
  equal(w.balance(), 1000, "객체의 속성을 모두 바꾼 뒤의 잔액입니다.");
});

test("함수를 변수에 저장해 호출해도 동작하고, 지갑마다 잔액이 다르다", () => {
  const { deposit, balance } = makeWallet(100);
  const other = makeWallet(7);
  deposit(50);
  equal(balance(), 150);
  equal(other.balance(), 7);
});
`,
    hints: [
      "잔액과 기록을 객체의 속성이 아니라 `makeWallet` 안의 변수로 선언합니다. 잔액은 수를, 기록은 빈 배열을 저장하는 변수입니다. 반환하는 객체에는 이 변수를 사용하는 함수 네 개만 담습니다.",
      "기록 배열을 그대로 반환하면 바깥 코드가 같은 배열을 바꿀 수 있습니다. 배열의 사본을 만들어 반환합니다. `withdraw`에서는 잔액이 모자란 경우를 먼저 검사해 `false`를 반환해야 실패한 출금이 기록되지 않습니다.",
      "`makeWallet`의 첫 부분에 `let money = start;`와 `const log = [];`를 작성합니다. 그다음 `return { balance: () => money, … };`처럼 화살표 함수를 담은 객체를 반환합니다. `history`는 `() => [...log]`입니다. `withdraw`는 `if (amount > money) return false;`로 시작하고, 이어서 잔액을 줄이고 `log.push(-amount);`로 기록합니다.",
    ],
    solution: js`
function makeWallet(start = 0) {
  let money = start;
  const log = [];
  return {
    balance: () => money,
    deposit: (amount) => {
      money += amount;
      log.push(amount);
      return money;
    },
    withdraw: (amount) => {
      if (amount > money) return false;
      money -= amount;
      log.push(-amount);
      return true;
    },
    history: () => [...log],
  };
}

const wallet = makeWallet(10000);
console.log(wallet.balance());
`,
  },
]);
