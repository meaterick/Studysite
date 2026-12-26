import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "안쪽까지 고정하기와 읽기 전용 Proxy",
    prompt: md`
객체가 바뀌지 않도록 보호하는 함수 두 개를 완성합니다. 하나는 객체를 안쪽까지 고정하고, 다른 하나는 원본은 그대로 두고 읽기만 가능한 Proxy를 만듭니다. 시작 코드의 \`Object.isFrozen(객체)\`는 객체가 고정되어 있으면 \`true\`를 반환합니다.

**1. \`deepFreeze(value)\`**

- 전달받는 값: 객체나 배열, 또는 수·문자열처럼 객체가 아닌 값입니다.
- 반환하는 값: 전달받은 값을 그대로 반환합니다. 새 객체를 만들지 않습니다.
- 규칙:
  1. 객체나 배열이면 그 안에 있는 객체와 배열까지 모두 \`Object.freeze\`로 고정합니다.
  2. 바깥 객체가 이미 고정되어 있어도 안쪽 객체를 확인해 고정합니다.
  3. 수, 문자열, \`null\`, \`undefined\`는 고정하지 않고 그대로 반환합니다.
  4. \`a.b\`가 \`b\`이고 \`b.a\`가 \`a\`인 것처럼 두 객체가 서로를 참조해도 함수가 끝나야 합니다.

**2. \`readonlyView(object)\`**

- 전달받는 값: 객체 \`object\`입니다. 이 객체는 고정하지 않습니다.
- 반환하는 값: \`object\`를 감싼 읽기 전용 Proxy입니다.
- 규칙:
  1. 속성을 읽으면 원본의 현재 값이 나옵니다. 원본을 바꾸면 Proxy로 읽은 값도 바뀝니다.
  2. 속성에 대입하거나 속성을 삭제하면 메시지가 \`"읽기 전용입니다."\`인 \`TypeError\`를 던집니다.
  3. 안쪽 객체와 배열에도 규칙 1과 2를 똑같이 적용합니다.

다음은 \`data\`가 \`{ user: { name: "하나" } }\`이고 \`view\`가 \`readonlyView(data)\`일 때의 예입니다. 위에서부터 차례로 실행합니다.

| 실행하는 코드 | 결과 |
| --- | --- |
| \`view.user.name\` | \`"하나"\` |
| \`view.user.name = "두리"\` | \`TypeError\`가 발생하고 원본은 그대로입니다. |
| \`data.user.name = "두리"\` | 원본이 바뀝니다. |
| \`view.user.name\` | \`"두리"\` |
`,
    starter: js`
function deepFreeze(value) {
  // TODO: 지금은 바깥 객체만 고정합니다. 안쪽 객체와 배열까지 고정합니다.
  return Object.freeze(value);
}

function readonlyView(object) {
  // TODO: Proxy를 반환합니다. set과 deleteProperty는 오류를 던지고,
  // get은 안쪽 객체도 감싸 반환합니다.
  return object;
}

const config = deepFreeze({ theme: { color: "blue" }, tags: ["가"] });
console.log(Object.isFrozen(config.theme), Object.isFrozen(config.tags));

const data = { user: { name: "하나" } };
const view = readonlyView(data);
data.user.name = "두리";
console.log(view.user.name);
`,
    tests: js`
test("deepFreeze: 안쪽의 객체와 배열까지", () => {
  const value = { a: { b: { c: 1 } }, list: [{ id: 1 }], none: null, n: 3 };
  equal(deepFreeze(value) === value, true, "전달받은 객체를 그대로 반환해야 합니다.");
  equal([value, value.a, value.a.b, value.list, value.list[0]].map(Object.isFrozen), [true, true, true, true, true], "차례로 바깥 객체, a, a.b, list, list[0]이 고정되었는지 확인한 결과입니다.");
});

test("deepFreeze: 객체가 아닌 값은 그대로 반환한다", () => {
  equal([deepFreeze(3), deepFreeze("글"), deepFreeze(null), deepFreeze(undefined)], [3, "글", null, undefined]);
});

test("deepFreeze: 두 객체가 서로를 참조해도 끝난다", () => {
  const a = { name: "가" }, b = { name: "나", a };
  a.b = b;
  deepFreeze(a);
  equal([Object.isFrozen(a), Object.isFrozen(b)], [true, true]);
});

test("deepFreeze: 바깥 객체만 이미 고정된 경우에도 안쪽을 고정한다", () => {
  const value = Object.freeze({ inner: { x: 1 } });
  deepFreeze(value);
  equal(Object.isFrozen(value.inner), true);
});

const make = () => ({ user: { name: "하나", tags: ["가", "나"] }, count: 1 });
const errorOf = (work) => { try { work(); } catch (error) { return error; } return null; };

test("readonlyView: 원본의 값을 읽는다", () => {
  const view = readonlyView(make());
  equal([view.count, view.user.name, view.user.tags.length, view.user.tags.join("·"), view.없는이름], [1, "하나", 2, "가·나", undefined]);
  equal(JSON.stringify(view), JSON.stringify(make()));
});

test("readonlyView: 대입하거나 삭제하면 오류를 던진다", () => {
  const data = make(), view = readonlyView(data);
  for (const [label, change] of [["count에 대입", () => { view.count = 2; }], ["새 속성 추가", () => { view.extra = 1; }], ["count 삭제", () => { delete view.count; }]]) {
    const error = errorOf(change);
    ok(error !== null, label + ": TypeError를 던져야 하는데 오류 없이 끝났습니다.");
    equal([error instanceof TypeError, error.message], [true, "읽기 전용입니다."], label + ": 차례로 TypeError인지 확인한 결과와 오류의 메시지입니다.");
  }
  equal(data, make(), "원본은 그대로입니다.");
});

test("readonlyView: 안쪽 객체와 배열을 바꿔도 오류를 던진다", () => {
  const data = make(), view = readonlyView(data);
  for (const [label, change] of [["user.name에 대입", () => { view.user.name = "두리"; }], ["tags에 push", () => { view.user.tags.push("다"); }], ["user.name 삭제", () => { delete view.user.name; }]]) {
    ok(errorOf(change) instanceof TypeError, label + ": TypeError를 던져야 합니다.");
  }
  equal(data, make(), "원본은 그대로입니다.");
});

test("readonlyView: 원본을 바꾸면 Proxy로 읽은 값도 바뀐다", () => {
  const data = make(), view = readonlyView(data);
  data.count = 5; data.user.tags.push("다");
  equal([view.count, view.user.tags.length], [5, 3]);
});
`,
    hints: [
      "`deepFreeze`부터 작성합니다. 먼저 값이 객체인지 확인하고, 객체가 아니면 바로 반환합니다. 객체이면 `Object.freeze`로 고정한 뒤, `Object.values(value)`로 안쪽 값을 하나씩 읽어 `deepFreeze`를 재귀로 호출합니다. `readonlyView`는 `get`, `set`, `deleteProperty`가 있는 `handler`로 Proxy를 만들어 반환합니다.",
      "두 객체가 서로를 참조하면 재귀가 끝나지 않으므로, 이미 처리한 객체를 Set에 저장하고 다시 나오면 바로 반환합니다. 이미 처리했는지를 `Object.isFrozen`으로 확인하면 바깥만 고정된 객체의 안쪽을 처리하지 못합니다. `typeof null`은 `\"object\"`이므로 객체인지 확인할 때 `null`을 따로 제외합니다. `readonlyView`에서는 `get`이 안쪽 객체를 그대로 반환하면 안쪽을 바꿀 수 있으므로, 안쪽 객체도 감싸 반환합니다.",
      "처리한 객체를 전달하도록 `function deepFreeze(value, seen = new Set())`으로 정의합니다. 첫 줄은 `if (typeof value !== \"object\" || value === null || seen.has(value)) return value;`입니다. 이어서 `seen.add(value); Object.freeze(value);`를 실행합니다. 안쪽은 `for (const v of Object.values(value)) deepFreeze(v, seen);`으로 처리하고 `value`를 반환합니다. `readonlyView`의 `get`은 `Reflect.get(target, key, receiver)`의 결과가 객체이면 `readonlyView(결과)`를, 아니면 결과를 그대로 반환합니다. `set`과 `deleteProperty`는 `throw new TypeError(\"읽기 전용입니다.\");`를 실행합니다.",
    ],
    solution: js`
const isObject = (value) => typeof value === "object" && value !== null;

function deepFreeze(value, seen = new Set()) {
  if (!isObject(value) || seen.has(value)) return value;
  seen.add(value);
  Object.freeze(value);
  for (const inner of Object.values(value)) deepFreeze(inner, seen);
  return value;
}

function readonlyView(object) {
  const refuse = () => {
    throw new TypeError("읽기 전용입니다.");
  };
  return new Proxy(object, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      return isObject(value) ? readonlyView(value) : value;
    },
    set: refuse,
    deleteProperty: refuse,
  });
}

const config = deepFreeze({ theme: { color: "blue" }, tags: ["가"] });
console.log(Object.isFrozen(config.theme), Object.isFrozen(config.tags));

const data = { user: { name: "하나" } };
const view = readonlyView(data);
data.user.name = "두리";
console.log(view.user.name);
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "변경된 속성의 경로를 알리는 Proxy",
    prompt: md`
객체의 값이 바뀔 때마다 정해 둔 함수를 호출하는 \`observe(target, onChange)\`를 완성합니다.

**전달받는 값**

- \`target\`: 변경을 확인할 원본 객체입니다.
- \`onChange(path, value, old)\`: 값이 바뀔 때 호출할 함수입니다.
  - \`path\`: 바뀐 속성까지의 이름을 점으로 이은 문자열입니다. 배열이면 인덱스를 이름으로 씁니다.
  - \`value\`: 새 값입니다.
  - \`old\`: 바뀌기 전의 값입니다. 새로 추가한 속성이면 \`undefined\`입니다.

시작 코드의 셋째 매개변수 \`parent\`는 안쪽 객체를 감쌀 때 그 객체까지의 경로를 전달하는 데 씁니다. 처음 호출할 때는 빈 문자열입니다.

**반환하는 값**: \`target\`을 감싼 Proxy입니다.

**규칙**

1. Proxy로 속성의 값을 바꾸면 \`onChange\`를 호출합니다. 안쪽 객체와 배열, 나중에 추가한 객체의 안쪽을 바꿀 때도 호출합니다.
2. 원본에 **새 값을 먼저 쓴 뒤** \`onChange\`를 호출합니다.
3. 이전 값과 같은 값을 대입하면 호출하지 않습니다. \`NaN\`인 속성에 \`NaN\`을 대입할 때도 같은 값으로 봅니다.
4. 속성을 삭제하면 \`value\`에 \`undefined\`를 전달합니다. 없는 속성을 삭제하면 호출하지 않습니다.

다음은 \`state\`가 \`observe({ count: 0, user: { name: "하나" }, items: [{ done: false }] }, onChange)\`일 때의 예입니다. 위에서부터 차례로 실행합니다.

| 실행하는 코드 | \`onChange\`에 전달하는 값 |
| --- | --- |
| \`state.count++\` | \`"count"\`, \`1\`, \`0\` |
| \`state.user.name = "두리"\` | \`"user.name"\`, \`"두리"\`, \`"하나"\` |
| \`state.items[0].done = true\` | \`"items.0.done"\`, \`true\`, \`false\` |
| \`delete state.count\` | \`"count"\`, \`undefined\`, \`1\` |
`,
    starter: js`
function observe(target, onChange, parent = "") {
  return new Proxy(target, {
    // TODO: get을 추가해 안쪽 객체를 감싸고,
    // deleteProperty를 추가합니다.
    // TODO: 아래 set은 값을 쓰기 전에 onChange를 호출합니다.
    // 순서를 바꾸고 이전 값도 전달합니다.
    set(object, key, value, receiver) {
      onChange(parent + key, value);
      return Reflect.set(object, key, value, receiver);
    },
  });
}

const state = observe({ count: 0, user: { name: "하나" } }, (path, value, old) => {
  console.log(path + ":", old, "→", value);
});
state.count++;
state.user.name = "두리";
state.user.name = "두리";
`,
    tests: js`
function start(target) {
  const calls = [];
  const state = observe(target, (path, value, old) => calls.push([path, value, old]));
  return { state, calls };
}

test("바뀐 속성의 이름, 새 값, 이전 값을 전달한다", () => {
  const { state, calls } = start({ count: 0 });
  state.count++;
  state.title = "제목";
  equal(calls, [["count", 1, 0], ["title", "제목", undefined]]);
});

test("안쪽 객체와 배열은 경로를 점으로 이어 전달한다", () => {
  const { state, calls } = start({ user: { name: "하나", home: { city: "부산" } }, items: [{ done: false }] });
  state.user.name = "두리";
  state.user.home.city = "서울";
  state.items[0].done = true;
  equal(calls.map((c) => c[0]), ["user.name", "user.home.city", "items.0.done"]);
});

test("같은 값을 대입하면 호출하지 않는다", () => {
  const { state, calls } = start({ count: 1, ratio: NaN, user: { name: "하나" } });
  state.count = 1; state.ratio = NaN; state.user.name = "하나";
  equal(calls, []);
});

test("onChange를 호출할 때 새 값이 이미 저장되어 있다", () => {
  let shown = null;
  const state = observe({ user: { name: "하나" } }, () => { shown = state.user.name; });
  state.user.name = "두리";
  equal(shown, "두리");
});

test("push로 원소 하나를 추가하면 한 번만 호출한다", () => {
  const { state, calls } = start({ items: ["가"] });
  state.items.push("나");
  equal([calls, state.items.length], [[["items.1", "나", undefined]], 2]);
});

test("삭제하면 호출하고, 없는 속성이면 호출하지 않는다", () => {
  const { state, calls } = start({ a: 1, inner: { b: 2 } });
  delete state.a; delete state.inner.b; delete state.none;
  equal(calls, [["a", undefined, 1], ["inner.b", undefined, 2]]);
  equal(Object.keys(state), ["inner"]);
});

test("나중에 추가한 객체의 안쪽을 바꿔도 호출한다", () => {
  const { state, calls } = start({});
  state.user = { name: "하나" };
  state.user.name = "두리";
  equal(calls.map((c) => c[0]), ["user", "user.name"]);
});

test("원본에도 새 값이 저장된다", () => {
  const target = { user: { name: "하나" } };
  start(target).state.user.name = "두리";
  equal(target, { user: { name: "두리" } });
});
`,
    hints: [
      "`get`부터 추가합니다. 읽은 값이 객체이면 `observe`를 다시 호출해 감싼 Proxy를 반환하고, 아니면 값을 그대로 반환합니다. 다시 호출할 때 셋째 인자로 `parent`에 속성 이름과 점을 이은 문자열을 전달합니다. 그러면 안쪽의 `set`은 `parent + key`만으로 전체 경로를 만들 수 있습니다.",
      "이전 값은 원본에 새 값을 쓰기 **전에** 읽어 변수에 저장합니다. `NaN === NaN`은 `false`이므로 값이 같은지는 `Object.is(이전 값, 새 값)`으로 확인합니다. `push`는 인덱스에 쓴 다음 `length`에도 쓰지만, 인덱스에 쓸 때 배열의 길이가 이미 늘어났으므로 `length`의 이전 값과 새 값이 같습니다. 그래서 따로 처리하지 않아도 한 번만 호출됩니다.",
      "`get`은 값이 객체이면 ``observe(value, onChange, `${parent}${key}.`)``를 반환합니다. `set`은 `const old = object[key];`로 이전 값을 읽고, `const done = Reflect.set(object, key, value, receiver);`로 새 값을 씁니다. 이어서 `if (!Object.is(old, value)) onChange(parent + key, value, old);`를 실행하고 `done`을 반환합니다. `deleteProperty`는 삭제하기 전에 `Object.hasOwn(object, key)`로 속성이 있는지 확인하고 이전 값을 읽습니다. 그다음 `Reflect.deleteProperty(object, key)`로 삭제합니다. 속성이 있었던 경우에만 `onChange(parent + key, undefined, old)`를 호출하고, 삭제한 결과를 반환합니다.",
    ],
    solution: js`
function observe(target, onChange, parent = "") {
  return new Proxy(target, {
    get(object, key, receiver) {
      const value = Reflect.get(object, key, receiver);
      if (typeof value !== "object" || value === null) return value;
      return observe(value, onChange, \`\${parent}\${String(key)}.\`);
    },
    set(object, key, value, receiver) {
      const old = object[key];
      const done = Reflect.set(object, key, value, receiver);
      if (!Object.is(old, value)) onChange(parent + key, value, old);
      return done;
    },
    deleteProperty(object, key) {
      const had = Object.hasOwn(object, key);
      const old = object[key];
      const done = Reflect.deleteProperty(object, key);
      if (had) onChange(parent + key, undefined, old);
      return done;
    },
  });
}

const state = observe({ count: 0, user: { name: "하나" } }, (path, value, old) => {
  console.log(path + ":", old, "→", value);
});
state.count++;
state.user.name = "두리";
state.user.name = "두리";
`,
  },
]);
