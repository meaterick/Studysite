import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "순수하지 않은 함수 고치기",
    prompt: md`
시작 코드의 네 함수는 동작하지만 순수 함수가 아닙니다. 전달받은 배열을 바꾸거나, 현재 시각과 \`localStorage\`를 직접 읽습니다. 계산하는 내용은 그대로 두고 네 함수를 순수 함수로 고칩니다.

**전달받는 값**

- \`todo\`: 할 일 객체입니다. \`due\`는 마감 시각, \`done\`은 끝냈는지 여부입니다.
- \`todos\`: 할 일의 배열입니다.
- \`now\`: 현재 시각입니다. \`due\`와 \`now\`는 모두 밀리초 단위의 수입니다.
- \`lang\`: 표시할 언어입니다. \`"en"\`이면 영어, 그 밖에는 한국어로 표시합니다.

**반환하는 값**

| 함수 | 반환하는 값 |
| --- | --- |
| \`addTodo(todos, todo)\` | \`todo\`를 끝에 추가한 새 배열 |
| \`byDue(todos)\` | 마감(\`due\`)이 이른 것부터 정렬한 새 배열 |
| \`isOverdue(todo, now)\` | 끝내지 않았고 마감이 \`now\`보다 앞이면 \`true\`, 아니면 \`false\` |
| \`label(todo, now, lang)\` | 마감이 지났으면 \`"지남"\`, 아니면 \`"3일 남음"\`처럼 남은 날수. 영어이면 \`"Overdue"\`와 \`"3 days left"\` |

**규칙**

1. 전달받은 배열과 객체를 바꾸지 않습니다.
2. 함수 안에서 \`Date.now()\`와 \`localStorage\`를 쓰지 않습니다. 필요한 값은 **인자로 받습니다.**
3. 남은 날수는 소수점 아래를 올림합니다. 2.5일이 남았으면 \`"3일 남음"\`입니다.

**예**: 마감이 \`now\`보다 3일 뒤인 할 일이면 \`label(todo, now, "ko")\`는 \`"3일 남음"\`을 반환합니다. \`now\`가 마감보다 1밀리초라도 뒤이면 \`"지남"\`을 반환합니다.
`,
    starter: js`
const DAY = 24 * 60 * 60 * 1000;

// TODO: 네 함수를 순수 함수로 고칩니다. isOverdue와 label에는
// 필요한 매개변수도 추가합니다.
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

test("addTodo: 새 배열을 반환하고 원래 배열은 그대로다", () => {
  const todos = freeze([{ id: 1 }]);
  equal(addTodo(todos, { id: 2 }), [{ id: 1 }, { id: 2 }]);
  equal(todos.length, 1, "addTodo를 호출한 뒤 원래 배열의 길이입니다.");
});

test("byDue: 마감이 이른 것부터 정렬하고 원래 배열은 그대로다", () => {
  const todos = [{ id: 1, due: 30 }, { id: 2, due: 10 }, { id: 3, due: 20 }];
  equal(byDue(todos).map((t) => t.id), [2, 3, 1]);
  equal(todos.map((t) => t.id), [1, 2, 3], "byDue를 호출한 뒤 원래 배열의 순서입니다.");
});

test("isOverdue: 전달받은 now로 판정한다", () => {
  const todo = { due: T, done: false };
  equal([isOverdue(todo, T - 1), isOverdue(todo, T), isOverdue(todo, T + 1)], [false, false, true], "now가 마감보다 1밀리초 앞일 때, 마감과 같을 때, 1밀리초 뒤일 때의 결과입니다.");
  equal(isOverdue({ due: T, done: true }, T + 1), false, "끝낸 할 일은 마감이 지나도 false여야 합니다.");
});

test("label: 남은 날수는 올림한다", () => {
  const todo = { due: T, done: false };
  equal([label(todo, T - 3 * DAY, "ko"), label(todo, T - 2.5 * DAY, "ko"), label(todo, T - 1, "ko")], ["3일 남음", "3일 남음", "1일 남음"], "마감 3일 전, 2.5일 전, 1밀리초 전의 결과입니다.");
  equal(label(todo, T + 1, "ko"), "지남");
});

test("label: 언어도 인자로 받는다", () => {
  const todo = { due: T, done: false };
  storage.setItem("lang", "ko");
  equal([label(todo, T - 3 * DAY, "en"), label(todo, T + 1, "en")], ["3 days left", "Overdue"], "저장소에는 ko가 있고 인자는 en인 경우입니다.");
});

test("현재 시각을 직접 읽지 않는다", () => {
  const real = Date.now;
  Date.now = () => { throw new Error("Date.now()를 호출했습니다. 현재 시각은 인자 now로 받습니다."); };
  try {
    isOverdue({ due: T, done: false }, T);
    label({ due: T, done: false }, T, "ko");
  } finally {
    Date.now = real;
  }
});
`,
    hints: [
      "함수마다 두 가지를 확인합니다. 전달받은 배열을 바꾸는지, 인자가 아닌 값을 읽는지입니다. `addTodo`와 `byDue`는 전달받은 배열을 바꿉니다. `isOverdue`와 `label`은 현재 시각과 저장소를 직접 읽습니다. 앞의 두 함수부터 새 배열을 반환하게 고칩니다.",
      "`label` 안에서 호출하는 `isOverdue`에도 `now`를 전달해야 합니다. 전달하지 않으면 `now`는 `undefined`이고, 수와 `undefined`를 `<`로 비교한 결과는 항상 `false`입니다. 그러면 마감이 지난 할 일도 지나지 않은 것으로 판정합니다.",
      "`push` 대신 `[...todos, todo]`를, `sort` 대신 새 배열을 반환하는 `toSorted`를 사용합니다. 매개변수는 `isOverdue(todo, now)`와 `label(todo, now, lang)`으로 늘립니다. 함수 안의 `Date.now()`는 `now`로 바꿉니다. `localStorage.getItem(\"lang\") === \"en\"`은 `lang === \"en\"`으로 바꿉니다.",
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
    title: "상태를 관리하는 저장소 만들기",
    prompt: md`
상태를 한곳에 저장하고, 상태가 바뀌면 등록된 함수를 호출하는 객체를 **저장소(store)**라 합니다. 본문에서 다룬 \`localStorage\`와는 다릅니다. 이 저장소를 만드는 함수 \`createStore(initial)\`을 완성합니다. 상태가 바뀔 때 호출할 함수를 등록하는 것을 **구독(subscribe)**이라 합니다. 화면을 다시 그리는 함수를 구독해 두면 상태가 바뀔 때마다 화면도 바뀝니다.

**전달받는 값**: \`initial\`은 상태의 초깃값입니다. 수나 객체 등 어떤 값이든 전달할 수 있습니다.

**반환하는 값**: 함수 세 개가 있는 객체 \`{ get, update, subscribe }\`입니다. 상태를 저장한 변수는 \`createStore\` 안에 있으므로, 밖에서는 이 세 함수로만 상태를 읽고 바꿀 수 있습니다.

**규칙**

1. \`get()\`은 현재 상태를 반환합니다.
2. \`update(fn)\`은 \`fn(현재 상태)\`를 호출하고, 반환된 값을 새 상태로 저장합니다. 그다음 구독한 함수를 **구독한 순서대로** 호출하면서 새 상태를 인자로 전달합니다.
3. \`fn\`이 반환한 값이 현재 상태와 같으면(\`===\`) 구독한 함수를 호출하지 않습니다.
4. \`subscribe(listener)\`는 함수 \`listener\`를 등록하고, **구독을 취소하는 함수**를 반환합니다. 반환된 함수를 호출한 뒤에는 \`listener\`를 호출하지 않습니다.
5. 구독한 함수가 실행되는 중에 자신의 구독을 취소해도 나머지 함수는 빠짐없이 호출합니다.

**예**: 다음 코드는 \`상태 2\`를 한 번만 출력합니다.

\`\`\`js
const store = createStore(1);
const stop = store.subscribe((s) => console.log("상태", s));
store.update((s) => s + 1);  // 상태가 2로 바뀌어 "상태 2"를 출력합니다
stop();                      // 구독을 취소합니다
store.update((s) => s + 1);  // 상태는 3이 되지만 아무것도 출력하지 않습니다
\`\`\`
`,
    starter: js`
function createStore(initial) {
  let state = initial;
  // TODO: 구독한 함수를 저장할 배열이나 Set을 만들고, update와
  // subscribe를 완성합니다.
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

test("상태가 바뀌면 구독한 순서대로 새 상태를 전달해 호출한다", () => {
  const s = createStore(1);
  const log = [];
  s.subscribe((x) => log.push("가" + x));
  s.subscribe((x) => log.push("나" + x));
  s.update((x) => x + 1);
  equal(log, ["가2", "나2"]);
});

test("반환된 값이 현재 상태와 같으면 호출하지 않는다", () => {
  const s = createStore({ count: 0 });
  let calls = 0;
  s.subscribe(() => { calls += 1; });
  s.update((x) => x);
  equal(calls, 0, "update(x => x)를 호출한 뒤 구독한 함수가 호출된 횟수입니다.");
});

test("구독을 취소하면 호출하지 않는다", () => {
  const s = createStore(0);
  const log = [];
  const stop = s.subscribe((x) => log.push("가" + x));
  s.subscribe((x) => log.push("나" + x));
  s.update((x) => x + 1);
  equal(typeof stop, "function", "subscribe가 반환한 값의 자료형입니다.");
  stop();
  s.update((x) => x + 1);
  equal(log, ["가1", "나1", "나2"]);
});

test("실행 중에 자신의 구독을 취소해도 나머지 함수를 호출한다", () => {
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
  equal([a.get(), b.get(), calls], [5, 0, 0], "a만 바꾼 뒤의 [a의 상태, b의 상태, b에 구독한 함수가 호출된 횟수]입니다.");
});
`,
    hints: [
      "먼저 구독한 함수를 저장할 배열이나 `Set`을 `state` 변수 아래에 만듭니다. `Set`은 같은 값을 한 번만 저장하는 자료 구조이며, `const listeners = new Set();`으로 만듭니다. `createStore`를 호출할 때마다 새로 만들어지므로 저장소끼리 섞이지 않습니다. 그다음 `subscribe`, `update` 순서로 완성합니다.",
      "배열을 반복하는 도중에 원소를 삭제하면 뒤의 원소가 한 자리씩 앞으로 이동해 다음 함수가 호출되지 않습니다. 함수를 호출하기 전에 `[...listeners]`로 복사본을 만들고 복사본을 반복합니다. 현재 상태와 같은지는 새 값을 저장하기 전에 비교합니다.",
      "`update`는 `const next = fn(state);`로 새 값을 구하고, `if (next === state) return;`으로 같은 값이면 끝냅니다. 다르면 `state = next;`로 저장하고 `for (const listener of [...listeners]) listener(state);`로 호출합니다. `listeners`가 `Set`이면 `subscribe`는 `listeners.add(listener);`로 함수를 등록합니다. 그다음 `return () => listeners.delete(listener);`로 구독을 취소하는 함수를 반환합니다.",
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
