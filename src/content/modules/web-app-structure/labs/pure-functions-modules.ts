import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "순수하지 않은 함수 고치기",
    prompt: md`
시작 코드의 네 함수는 동작하지만 순수하지 않습니다. 하는 일은 그대로 두고 순수 함수로 고칩니다. 필요한 바깥의 값은 **인자로 받습니다.**

| 함수 | 하는 일 |
| --- | --- |
| \`addTodo(todos, todo)\` | \`todo\`를 끝에 더한 새 배열을 돌려줍니다. |
| \`byDue(todos)\` | 마감(\`due\`)이 이른 것부터 놓은 새 배열을 돌려줍니다. |
| \`isOverdue(todo, now)\` | 끝내지 않았고 마감이 \`now\`보다 앞이면 \`true\`입니다. |
| \`label(todo, now, lang)\` | 마감이 지났으면 \`"지남"\`, 아니면 남은 날수로 \`"3일 남음"\`입니다. \`lang\`이 \`"en"\`이면 \`"Overdue"\`와 \`"3 days left"\`입니다. |

\`due\`와 \`now\`는 밀리초입니다. 남은 날수는 올림합니다.
`,
    starter: js`
const DAY = 24 * 60 * 60 * 1000;

// TODO: 네 함수를 순수 함수로 고칩니다.
function addTodo(todos, todo) {
  todos.push(todo);
  return todos;
}

function byDue(todos) {
  return todos.sort((a, b) => a.due - b.due);
}

function isOverdue(todo) {
  return !todo.done && todo.due < Date.now();
}

function label(todo) {
  const en = localStorage.getItem("lang") === "en";
  if (isOverdue(todo)) return en ? "Overdue" : "지남";
  const days = Math.ceil((todo.due - Date.now()) / DAY);
  return en ? \`\${days} days left\` : \`\${days}일 남음\`;
}

const now = Date.now();
console.log(label({ text: "보고서", due: now + 3 * DAY, done: false }, now, "ko"));
`,
    tests: js`
const T = Date.UTC(2030, 0, 10);
const freeze = (list) => Object.freeze(list.map(Object.freeze));

test("addTodo: 새 배열을 돌려주고 원본은 그대로다", () => {
  const todos = freeze([{ id: 1 }]);
  equal(addTodo(todos, { id: 2 }), [{ id: 1 }, { id: 2 }]);
  equal(todos.length, 1, "addTodo를 부른 뒤 원본의 길이입니다.");
});

test("byDue: 이른 것부터, 원본은 그대로다", () => {
  const todos = [{ id: 1, due: 30 }, { id: 2, due: 10 }, { id: 3, due: 20 }];
  equal(byDue(todos).map((t) => t.id), [2, 3, 1]);
  equal(todos.map((t) => t.id), [1, 2, 3], "byDue를 부른 뒤 원본의 순서입니다.");
});

test("isOverdue: 넘겨받은 now로 판단한다", () => {
  const todo = { due: T, done: false };
  equal([isOverdue(todo, T - 1), isOverdue(todo, T), isOverdue(todo, T + 1)], [false, false, true], "now가 마감보다 1 앞, 같음, 1 뒤인 경우입니다.");
  equal(isOverdue({ due: T, done: true }, T + 1), false, "끝낸 할 일입니다.");
});

test("label: 남은 날수는 올림한다", () => {
  const todo = { due: T, done: false };
  equal([label(todo, T - 3 * DAY, "ko"), label(todo, T - 2.5 * DAY, "ko"), label(todo, T - 1, "ko")], ["3일 남음", "3일 남음", "1일 남음"], "사흘 전, 이틀 반 전, 1밀리초 전입니다.");
  equal(label(todo, T + 1, "ko"), "지남");
});

test("label: 언어도 인자로 받는다", () => {
  const todo = { due: T, done: false };
  storage.setItem("lang", "ko");
  equal([label(todo, T - 3 * DAY, "en"), label(todo, T + 1, "en")], ["3 days left", "Overdue"], "저장소에는 ko가 있고 인자는 en인 경우입니다.");
});

test("지금 시각을 스스로 읽지 않는다", () => {
  const real = Date.now;
  Date.now = () => { throw new Error("Date.now()를 불렀습니다. now를 인자로 받아 씁니다."); };
  try {
    isOverdue({ due: T, done: false }, T);
    label({ due: T, done: false }, T, "ko");
  } finally {
    Date.now = real;
  }
});
`,
    hints: [
      "함수마다 두 가지를 봅니다. 받은 것을 바꾸는가, 인자가 아닌 것을 읽는가. 앞의 두 함수는 첫째, 뒤의 두 함수는 둘째 문제입니다.",
      "`label`이 부르는 `isOverdue`에도 `now`를 넘겨야 합니다. 빠뜨리면 `undefined`와 비교해 언제나 `false`가 됩니다.",
      "`push` 대신 `[...todos, todo]`, `sort` 대신 `toSorted`를 씁니다. 나머지는 `isOverdue(todo, now)`와 `label(todo, now, lang)`으로 인자를 늘리고 `Date.now()`를 `now`로, 저장소를 `lang`으로 바꿉니다.",
    ],
    solution: js`
const DAY = 24 * 60 * 60 * 1000;

function addTodo(todos, todo) {
  return [...todos, todo];
}

function byDue(todos) {
  return todos.toSorted((a, b) => a.due - b.due);
}

function isOverdue(todo, now) {
  return !todo.done && todo.due < now;
}

function label(todo, now, lang) {
  const en = lang === "en";
  if (isOverdue(todo, now)) return en ? "Overdue" : "지남";
  const days = Math.ceil((todo.due - now) / DAY);
  return en ? \`\${days} days left\` : \`\${days}일 남음\`;
}

const now = Date.now();
console.log(label({ text: "보고서", due: now + 3 * DAY, done: false }, now, "ko"));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "상태를 맡는 저장소 만들기",
    prompt: md`
상태를 한곳에 두고, 바뀌면 알려 주는 \`createStore(initial)\`을 만듭니다. 상태를 담은 변수는 바깥에서 직접 바꿀 수 없고 다음 세 함수로만 다룹니다.

- \`get()\`: 지금의 상태를 돌려줍니다.
- \`update(fn)\`: \`fn(지금 상태)\`가 돌려준 값을 새 상태로 삼고, 구독한 함수를 **구독한 순서대로** \`함수(새 상태)\`로 부릅니다. 돌려준 값이 지금 상태와 같은 것(\`===\`)이면 아무도 부르지 않습니다.
- \`subscribe(listener)\`: 상태가 바뀔 때 부를 함수를 등록하고, **그만 듣게 하는 함수**를 돌려줍니다.

구독한 함수가 불리는 중에 스스로 그만두어도 나머지 함수는 빠짐없이 불립니다.
`,
    starter: js`
function createStore(initial) {
  let state = initial;
  // TODO: 구독한 함수들을 담을 곳을 만들고 세 함수를 완성합니다.
  return {
    get() { return state; },
    update(fn) { state = fn(state); },
    subscribe(listener) { },
  };
}

const store = createStore({ count: 0 });
store.subscribe((s) => console.log("바뀜", s.count));
store.update((s) => ({ ...s, count: s.count + 1 }));
console.log(store.get());
`,
    tests: js`
test("get과 update: 상태를 읽고 바꾼다", () => {
  const s = createStore({ count: 0 });
  s.update((x) => ({ ...x, count: x.count + 1 }));
  s.update((x) => ({ ...x, count: x.count + 1 }));
  equal(s.get(), { count: 2 });
});

test("바뀌면 구독한 순서대로 새 상태로 부른다", () => {
  const s = createStore(1);
  const log = [];
  s.subscribe((x) => log.push("가" + x));
  s.subscribe((x) => log.push("나" + x));
  s.update((x) => x + 1);
  equal(log, ["가2", "나2"]);
});

test("같은 값이면 부르지 않는다", () => {
  const s = createStore({ count: 0 });
  let calls = 0;
  s.subscribe(() => { calls += 1; });
  s.update((x) => x);
  equal(calls, 0, "update(x => x)를 부른 뒤 구독 함수가 불린 횟수입니다.");
});

test("구독을 그만두면 부르지 않는다", () => {
  const s = createStore(0);
  const log = [];
  const stop = s.subscribe((x) => log.push("가" + x));
  s.subscribe((x) => log.push("나" + x));
  s.update((x) => x + 1);
  equal(typeof stop, "function", "subscribe가 돌려준 값의 자료형입니다.");
  stop();
  s.update((x) => x + 1);
  equal(log, ["가1", "나1", "나2"]);
});

test("불리는 중에 스스로 그만두어도 나머지를 부른다", () => {
  const s = createStore(0);
  const log = [];
  const stop = s.subscribe((x) => { log.push("가" + x); stop(); });
  s.subscribe((x) => log.push("나" + x));
  s.subscribe((x) => log.push("다" + x));
  s.update((x) => x + 1);
  s.update((x) => x + 1);
  equal(log, ["가1", "나1", "다1", "나2", "다2"]);
});

test("저장소마다 상태가 따로 있다", () => {
  const a = createStore(0);
  const b = createStore(0);
  let calls = 0;
  b.subscribe(() => { calls += 1; });
  a.update((x) => x + 5);
  equal([a.get(), b.get(), calls], [5, 0, 0], "a만 바꾼 뒤의 [a, b, b의 구독 함수가 불린 횟수]입니다.");
});
`,
    hints: [
      "구독한 함수를 담을 배열이나 `Set`을 `state` 옆에 둡니다. `createStore`를 부를 때마다 새로 생기므로 저장소끼리 섞이지 않습니다.",
      "반복하는 도중에 배열에서 빼면 다음 함수를 건너뜁니다. 부르기 전에 복사본을 만들어 돌거나, 뺄 때 새 배열로 바꿉니다.",
      "`update`는 `const next = fn(state); if (next === state) return; state = next; for (const listener of [...listeners]) listener(state);`입니다. `subscribe`는 `listeners.add(listener); return () => listeners.delete(listener);`입니다.",
    ],
    solution: js`
function createStore(initial) {
  let state = initial;
  const listeners = new Set();
  return {
    get() { return state; },
    update(fn) {
      const next = fn(state);
      if (next === state) return;
      state = next;
      for (const listener of [...listeners]) listener(state);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const store = createStore({ count: 0 });
store.subscribe((s) => console.log("바뀜", s.count));
store.update((s) => ({ ...s, count: s.count + 1 }));
console.log(store.get());
`,
  },
]);
