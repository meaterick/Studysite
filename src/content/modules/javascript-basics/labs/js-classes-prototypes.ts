import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "바뀌면 알려 주는 저장소",
    prompt: md`
값 하나를 담고, 바뀔 때마다 등록된 함수를 부르는 클래스 \`Store\`를 만듭니다.

- \`new Store(value)\`: 처음 값을 담습니다. 값은 클래스 밖에서 속성으로 보이지 않습니다.
- \`get()\`: 지금 값을 돌려줍니다.
- \`subscribe(listener)\`: 함수를 등록하고 **해제하는 함수**를 돌려줍니다. 해제한 뒤에는 불리지 않습니다.
- \`set(next)\`: 값을 바꾸고 등록된 함수를 등록한 순서로 모두 부릅니다. 함수에는 새 값과 이전 값을 넘깁니다. 이전 값과 \`===\`로 같으면 아무것도 하지 않습니다.
`,
    starter: js`
class Store {
  // TODO: 값과 등록된 함수의 목록을 #으로 시작하는 속성에 담습니다.

  constructor(value) {
  }

  get() {
  }

  // TODO: 등록하고, 해제하는 함수를 돌려줍니다.
  subscribe(listener) {
    return () => {};
  }

  // TODO: 값이 달라졌을 때만 바꾸고 알립니다.
  set(next) {
  }
}

const theme = new Store("light");
const stop = theme.subscribe((now, before) => console.log(before, "→", now));
theme.set("dark");
stop();
theme.set("light");
console.log(theme.get());
`,
    tests: js`
test("Store: 처음 값을 담고 바꾼다", () => {
  const s = new Store(1);
  equal(s.get(), 1);
  s.set(5);
  equal(s.get(), 5);
});

test("subscribe: 등록한 순서로 새 값과 이전 값을 넘긴다", () => {
  const s = new Store("가");
  const log = [];
  s.subscribe((now, before) => log.push(["첫째", now, before]));
  s.subscribe((now, before) => log.push(["둘째", now, before]));
  s.set("나");
  equal(log, [["첫째", "나", "가"], ["둘째", "나", "가"]]);
});

test("set: 같은 값이면 알리지 않는다", () => {
  const s = new Store(3);
  let called = 0;
  s.subscribe(() => called++);
  s.set(3);
  equal(called, 0, "같은 값으로 바꾼 뒤 불린 횟수입니다.");
});

test("subscribe: 돌려받은 함수로 해제한다", () => {
  const s = new Store(0);
  const log = [];
  const stopA = s.subscribe(() => log.push("A"));
  s.subscribe(() => log.push("B"));
  stopA();
  s.set(1);
  equal(log, ["B"], "A를 해제한 뒤 불린 함수입니다.");
  stopA();
  s.set(2);
  equal(log, ["B", "B"], "A를 두 번 해제한 뒤에도 B는 불려야 합니다.");
});

test("Store마다 따로 알린다", () => {
  const a = new Store(0);
  const b = new Store(0);
  let called = 0;
  a.subscribe(() => called++);
  b.set(1);
  equal(called, 0);
});

test("값은 밖에서 속성으로 보이지 않는다", () => {
  const s = new Store("비밀");
  equal(Object.keys(s), [], "객체에 드러난 속성의 이름입니다.");
});
`,
    hints: [
      "먼저 `#value`를 두고 `get`과 `set`을 완성합니다. 그다음 `#listeners` 배열을 두고 등록과 알림을 붙이고, 해제는 마지막에 만듭니다.",
      "이전 값은 바꾸기 전에 따로 담아 두어야 합니다. 해제할 때 번호로 빼면 두 번 부르는 경우 다른 함수가 빠질 수 있으므로, 같은 함수인지 비교해 거릅니다.",
      "`subscribe`는 `this.#listeners.push(listener);` 다음에 `return () => { this.#listeners = this.#listeners.filter((l) => l !== listener); };`를 씁니다. `set`은 `if (next === this.#value) return;`으로 시작합니다.",
    ],
    solution: js`
class Store {
  #value;
  #listeners = [];

  constructor(value) {
    this.#value = value;
  }

  get() {
    return this.#value;
  }

  subscribe(listener) {
    this.#listeners.push(listener);
    return () => {
      this.#listeners = this.#listeners.filter((l) => l !== listener);
    };
  }

  set(next) {
    if (next === this.#value) return;
    const before = this.#value;
    this.#value = next;
    for (const listener of this.#listeners) listener(next, before);
  }
}

const theme = new Store("light");
const stop = theme.subscribe((now, before) => console.log(before, "→", now));
theme.set("dark");
stop();
theme.set("light");
console.log(theme.get());
`,
  },
]);
