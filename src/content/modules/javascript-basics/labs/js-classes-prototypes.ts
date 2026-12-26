import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "값이 바뀌면 등록된 함수를 호출하는 저장소",
    prompt: md`
값 하나를 저장하고, 값이 바뀔 때마다 등록된 함수를 호출하는 클래스 \`Store\`를 완성합니다. 화면의 색상 설정처럼 값 하나가 바뀔 때 여러 코드가 실행되어야 하는 경우에 사용합니다.

**생성자와 메서드**

| 형식 | 전달받는 값 | 하는 일 | 반환값 |
| --- | --- | --- | --- |
| \`new Store(value)\` | 초깃값 | 초깃값을 저장합니다 | 새 인스턴스 |
| \`get()\` | 없음 | 현재 값을 읽습니다 | 현재 값 |
| \`subscribe(listener)\` | 값이 바뀔 때 호출할 함수 | 함수를 등록합니다 | 등록을 **해제하는 함수** |
| \`set(next)\` | 새 값 | 값을 바꾸고 등록된 함수를 모두 호출합니다 | 없음 |

**규칙**

1. 값은 클래스 밖에서 속성으로 읽을 수 없어야 합니다. \`#\`으로 시작하는 비공개 필드에 저장합니다.
2. \`set\`은 등록된 함수를 등록한 순서대로 호출하면서 새 값과 이전 값을 차례로 전달합니다.
3. 새 값과 이전 값을 \`===\`로 비교해 같으면 \`set\`은 아무것도 하지 않습니다.
4. \`subscribe\`가 반환한 함수를 호출하면 등록했던 함수가 더는 호출되지 않습니다. 이 함수를 두 번 호출해도 다른 함수의 등록은 유지되어야 합니다.

**예**

\`const theme = new Store("light");\`로 만든 저장소의 결과는 다음과 같습니다.

| 순서 | 코드 | 결과 |
| --- | --- | --- |
| 1 | \`const stop = theme.subscribe((now, before) => console.log(before, "→", now));\` | 함수를 등록합니다 |
| 2 | \`theme.set("dark");\` | \`light → dark\`가 출력됩니다 |
| 3 | \`stop();\` | 등록을 해제합니다 |
| 4 | \`theme.set("light");\` | 값만 바뀌고 출력은 없습니다 |
| 5 | \`theme.get()\` | \`"light"\`를 반환합니다 |
`,
    starter: js`
class Store {
  // TODO: 값과 등록된 함수의 배열을 저장할 비공개 필드를 선언합니다.

  constructor(value) {
  }

  get() {
  }

  // TODO: listener를 등록하고, 등록을 해제하는 함수를 반환합니다.
  subscribe(listener) {
    return () => {};
  }

  // TODO: 값이 달라졌을 때만 값을 바꾸고 등록된 함수를 호출합니다.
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
test("Store: 첫 값을 저장하고 새 값으로 바꾼다", () => {
  const s = new Store(1);
  equal(s.get(), 1);
  s.set(5);
  equal(s.get(), 5);
});

test("subscribe: 등록한 순서대로 새 값과 이전 값을 전달한다", () => {
  const s = new Store("가");
  const log = [];
  s.subscribe((now, before) => log.push(["첫째", now, before]));
  s.subscribe((now, before) => log.push(["둘째", now, before]));
  s.set("나");
  equal(log, [["첫째", "나", "가"], ["둘째", "나", "가"]]);
});

test("set: 같은 값이면 등록된 함수를 호출하지 않는다", () => {
  const s = new Store(3);
  let called = 0;
  s.subscribe(() => called++);
  s.set(3);
  equal(called, 0, "같은 값을 전달한 뒤 등록된 함수가 호출된 횟수입니다.");
});

test("subscribe: 반환받은 함수로 등록을 해제한다", () => {
  const s = new Store(0);
  const log = [];
  const stopA = s.subscribe(() => log.push("A"));
  s.subscribe(() => log.push("B"));
  stopA();
  s.set(1);
  equal(log, ["B"], "A를 해제한 뒤 호출된 함수입니다.");
  stopA();
  s.set(2);
  equal(log, ["B", "B"], "A를 두 번 해제한 뒤에도 B는 호출되어야 합니다.");
});

test("Store: 인스턴스마다 등록된 함수가 다르다", () => {
  const a = new Store(0);
  const b = new Store(0);
  let called = 0;
  a.subscribe(() => called++);
  b.set(1);
  equal(called, 0);
});

test("Store: 값을 클래스 밖에서 속성으로 읽을 수 없다", () => {
  const s = new Store("비밀");
  equal(Object.keys(s), [], "클래스 밖에서 확인한 속성의 이름입니다.");
});
`,
    hints: [
      "한 번에 만들지 않고 세 단계로 나눕니다. 먼저 비공개 필드 `#value`를 선언하고 생성자, `get`, `set`에서 값을 저장하고 읽습니다. 그다음 비공개 필드 `#listeners`에 빈 배열을 저장하고, `subscribe`에서 함수를 추가하고 `set`에서 호출합니다. 해제하는 함수는 마지막에 만듭니다.",
      "`#value`에 새 값을 저장하면 이전 값이 없어집니다. 바꾸기 전에 이전 값을 다른 변수에 저장해 둡니다. 해제할 때 배열의 위치 번호로 제거하면, 두 번 해제했을 때 다른 함수가 제거될 수 있습니다. 등록한 함수와 같은지 비교해 그 함수만 제외합니다.",
      "`subscribe`는 `this.#listeners.push(listener);`로 등록한 뒤 화살표 함수를 반환합니다. 그 함수에서는 `this.#listeners = this.#listeners.filter((l) => l !== listener);`를 실행합니다. `set`은 `if (next === this.#value) return;`으로 시작합니다. 이어서 이전 값을 `const before = this.#value;`로 저장하고, 값을 바꾼 다음 `listener(next, before)`를 차례로 호출합니다.",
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
