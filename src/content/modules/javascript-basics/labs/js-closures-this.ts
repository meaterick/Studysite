import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "한 번만 실행되는 결제 함수",
    prompt: md`
결제 버튼을 빠르게 두 번 눌러도 결제는 한 번만 되어야 합니다. 함수를 감싸 **처음 한 번만 실행하는 함수**를 만듭니다.

- \`once(action)\`은 새 함수를 돌려줍니다.
- 새 함수를 처음 부르면 받은 인자를 모두 \`action\`에 넘겨 실행하고 그 결과를 돌려줍니다.
- 두 번째부터는 \`action\`을 부르지 않고 **처음의 결과**를 다시 돌려줍니다. 처음의 결과가 \`undefined\`나 \`0\`이어도 마찬가지입니다.
`,
    starter: js`
function once(action) {
  // TODO: 실행했는지와 처음의 결과를 기억할 변수를 만듭니다.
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
test("once: 처음에는 인자를 넘겨 실행하고 결과를 돌려준다", () => {
  const calls = [];
  const add = once((a, b) => { calls.push([a, b]); return a + b; });
  equal(add(2, 3), 5);
  equal(calls, [[2, 3]], "action이 받은 인자입니다.");
});

test("once: 두 번째부터는 실행하지 않는다", () => {
  let count = 0;
  const pay = once(() => { count++; return "영수증"; });
  pay(); pay(); pay();
  equal(count, 1, "action이 실행된 횟수입니다.");
});

test("once: 두 번째부터는 처음의 결과를 돌려준다", () => {
  const pay = once((n) => "영수증 " + n);
  pay(1);
  equal(pay(2), "영수증 1");
});

test("once: 결과가 undefined나 0이어도 한 번만", () => {
  let count = 0;
  const log = once(() => { count++; });
  log(); log();
  equal(count, 1, "결과가 undefined인 함수를 두 번 불렀습니다.");
  let zero = 0;
  const free = once(() => { zero++; return 0; });
  free();
  equal(free(), 0);
  equal(zero, 1, "결과가 0인 함수를 두 번 불렀습니다.");
});

test("once: 만든 함수마다 따로 기억한다", () => {
  const a = once(() => "가");
  const b = once(() => "나");
  a();
  equal(b(), "나");
});
`,
    hints: [
      "기억할 것이 두 가지입니다. 이미 실행했는지, 그리고 처음의 결과가 무엇이었는지입니다. 두 변수는 돌려주는 함수의 바깥, `once`의 안에 둡니다.",
      "결과가 있는지로 실행 여부를 판단하면 결과가 `undefined`나 0일 때 다시 실행됩니다. 실행했는지는 `true`와 `false`로 따로 기억합니다.",
      "`let done = false; let result;`를 두고, 안쪽 함수에서 `if (!done) { done = true; result = action(...args); }` 다음에 `return result;`를 씁니다.",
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
    title: "안을 고칠 수 없는 지갑",
    prompt: md`
잔액을 **밖에서 직접 바꿀 수 없는** 지갑을 만듭니다. \`makeWallet(start)\`는 함수 네 개를 담은 객체를 돌려줍니다.

- \`balance()\`: 지금 잔액을 돌려줍니다.
- \`deposit(amount)\`: 잔액에 더하고 새 잔액을 돌려줍니다.
- \`withdraw(amount)\`: 잔액이 충분하면 빼고 \`true\`를, 모자라면 그대로 두고 \`false\`를 돌려줍니다.
- \`history()\`: 지금까지 성공한 입금과 출금을 \`[5000, -3000]\`처럼 차례로 담은 배열을 돌려줍니다. 받은 쪽이 이 배열을 고쳐도 지갑의 기록은 바뀌지 않아야 합니다.

네 함수는 객체에서 꺼내 따로 불러도 동작해야 합니다. \`this\`를 쓰지 않으면 됩니다.
`,
    starter: js`
function makeWallet(start = 0) {
  const wallet = {
    money: start,   // TODO: 밖에서 고칠 수 없는 곳으로 옮깁니다.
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
test("balance, deposit: 더하고 새 잔액을 돌려준다", () => {
  const w = makeWallet(10000);
  equal(w.balance(), 10000);
  equal(w.deposit(5000), 15000);
  equal(w.balance(), 15000);
  equal(makeWallet().balance(), 0, "시작 금액을 주지 않은 지갑입니다.");
});

test("withdraw: 충분하면 빼고 모자라면 그대로 둔다", () => {
  const w = makeWallet(3000);
  equal(w.withdraw(5000), false);
  equal(w.balance(), 3000, "실패한 뒤의 잔액입니다.");
  equal(w.withdraw(3000), true, "잔액과 같은 금액은 뺄 수 있습니다.");
  equal(w.balance(), 0);
});

test("history: 성공한 것만 차례로 남는다", () => {
  const w = makeWallet(1000);
  w.deposit(5000);
  w.withdraw(99999);
  w.withdraw(3000);
  equal(w.history(), [5000, -3000]);
});

test("history: 받은 배열을 고쳐도 기록은 그대로다", () => {
  const w = makeWallet(1000);
  w.deposit(500);
  w.history().push(777);
  equal(w.history(), [500]);
});

test("잔액을 밖에서 바꿀 수 없다", () => {
  const w = makeWallet(1000);
  for (const key of Object.keys(w)) {
    if (typeof w[key] !== "function") w[key] = 99999999;
  }
  equal(w.balance(), 1000, "객체의 속성을 모두 바꾼 뒤의 잔액입니다.");
});

test("함수를 꺼내 따로 불러도 동작하고, 지갑마다 따로 센다", () => {
  const { deposit, balance } = makeWallet(100);
  const other = makeWallet(7);
  deposit(50);
  equal(balance(), 150);
  equal(other.balance(), 7);
});
`,
    hints: [
      "잔액과 기록을 객체의 속성이 아니라 `makeWallet` 안의 변수로 옮깁니다. 돌려주는 객체에는 함수만 담습니다.",
      "기록 배열을 그대로 돌려주면 받은 쪽이 고칠 수 있습니다. 사본을 만들어 돌려줍니다. 실패한 출금은 기록하지 않습니다.",
      "`let money = start; const log = [];`을 두고 `return { balance: () => money, … };`처럼 화살표 함수를 담습니다. `history`는 `() => [...log]`입니다. `withdraw`는 `if (amount > money) return false;`로 시작합니다.",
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
