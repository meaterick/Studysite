import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "깊게 고정하기와 읽기 전용으로 보여 주기",
    prompt: md`
- \`deepFreeze(value)\`: 객체나 배열의 **안쪽까지 모두** 고정하고 받은 값을 그대로 돌려줍니다. 수나 글처럼 객체가 아닌 값은 그대로 돌려줍니다. 서로를 가리키는 객체에서도 끝나야 합니다.
- \`readonlyView(object)\`: \`object\`는 고정하지 않고, 읽을 수만 있는 Proxy를 돌려줍니다.
  - 값을 쓰거나 지우려 하면 \`TypeError\`를 내고 안내는 \`"읽기 전용입니다."\`입니다. 안쪽 객체와 배열도 마찬가지입니다.
  - 원본을 바꾸면 보이는 값도 바뀝니다.
`,
    starter: js`
function deepFreeze(value) {
  // TODO: 안쪽의 객체까지 고정합니다.
  return Object.freeze(value);
}

function readonlyView(object) {
  // TODO: set과 deleteProperty를 막고, get에서 안쪽 객체도 감쌉니다.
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
  equal(deepFreeze(value) === value, true, "받은 객체를 그대로 돌려줍니다.");
  equal([value, value.a, value.a.b, value.list, value.list[0]].map(Object.isFrozen), [true, true, true, true, true], "차례로 바깥, a, a.b, list, list[0]이 고정됐는지입니다.");
});

test("deepFreeze: 객체가 아닌 값", () => {
  equal([deepFreeze(3), deepFreeze("글"), deepFreeze(null), deepFreeze(undefined)], [3, "글", null, undefined]);
});

test("deepFreeze: 서로를 가리켜도 끝난다", () => {
  const a = { name: "가" }, b = { name: "나", a };
  a.b = b;
  deepFreeze(a);
  equal([Object.isFrozen(a), Object.isFrozen(b)], [true, true]);
});

test("deepFreeze: 겉만 고정된 객체의 안쪽도", () => {
  const value = Object.freeze({ inner: { x: 1 } });
  deepFreeze(value);
  equal(Object.isFrozen(value.inner), true);
});

const make = () => ({ user: { name: "하나", tags: ["가", "나"] }, count: 1 });
const errorOf = (work) => { try { work(); } catch (error) { return error; } return null; };

test("readonlyView: 그대로 읽는다", () => {
  const view = readonlyView(make());
  equal([view.count, view.user.name, view.user.tags.length, view.user.tags.join("·"), view.없는이름], [1, "하나", 2, "가·나", undefined]);
  equal(JSON.stringify(view), JSON.stringify(make()));
});

test("readonlyView: 쓰거나 지우면 오류", () => {
  const data = make(), view = readonlyView(data);
  for (const [label, change] of [["count에 쓰기", () => { view.count = 2; }], ["새 속성 만들기", () => { view.extra = 1; }], ["count 지우기", () => { delete view.count; }]]) {
    const error = errorOf(change);
    ok(error !== null, label + ": 오류를 던져야 하는데 그대로 끝났습니다.");
    equal([error instanceof TypeError, error.message], [true, "읽기 전용입니다."], label + ": 차례로 TypeError인지와 안내입니다.");
  }
  equal(data, make(), "원본은 그대로입니다.");
});

test("readonlyView: 안쪽 객체와 배열도 막는다", () => {
  const data = make(), view = readonlyView(data);
  for (const [label, change] of [["user.name에 쓰기", () => { view.user.name = "두리"; }], ["tags에 넣기", () => { view.user.tags.push("다"); }], ["user.name 지우기", () => { delete view.user.name; }]]) {
    ok(errorOf(change) instanceof TypeError, label + ": TypeError를 던져야 합니다.");
  }
  equal(data, make(), "원본은 그대로입니다.");
});

test("readonlyView: 원본은 바꿀 수 있고 바뀐 값이 보인다", () => {
  const data = make(), view = readonlyView(data);
  data.count = 5; data.user.tags.push("다");
  equal([view.count, view.user.tags.length], [5, 3]);
});
`,
    hints: [
      "`deepFreeze`는 자신을 먼저 고정하고 안쪽으로 내려갑니다. 순서를 바꾸면 서로를 가리키는 객체에서 끝나지 않습니다.",
      "이미 지나온 객체인지 알아야 끝낼 수 있습니다. 겉만 고정된 객체가 들어올 수 있으므로 `isFrozen`만으로는 부족합니다. 지나온 객체를 Set에 담아 넘깁니다. `typeof null`은 `\"object\"`입니다.",
      "`function deepFreeze(value, seen = new Set()) { if (typeof value !== \"object\" || value === null || seen.has(value)) return value; seen.add(value); Object.freeze(value); for (const v of Object.values(value)) deepFreeze(v, seen); return value; }`입니다. `readonlyView`의 `get`은 값이 객체이면 `readonlyView(값)`을, 아니면 값을 돌려줍니다.",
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
    title: "바뀐 곳을 알려 주는 상태",
    prompt: md`
\`observe(target, onChange)\`는 객체를 감싼 Proxy를 돌려줍니다. Proxy를 거쳐 값이 바뀌면 \`onChange(path, value, old)\`를 부릅니다.

- \`path\`는 바뀐 자리를 점으로 이은 글입니다. \`state.user.name\`을 바꾸면 \`"user.name"\`, \`state.items[0].done\`을 바꾸면 \`"items.0.done"\`입니다.
- \`onChange\`를 부를 때 상태에는 **이미 새 값**이 들어 있어야 합니다.
- 같은 값을 다시 쓰면 부르지 않습니다.
- 속성을 지우면 \`value\`가 \`undefined\`입니다. 없는 속성을 지우면 부르지 않습니다.
`,
    starter: js`
function observe(target, onChange, parent = "") {
  return new Proxy(target, {
    // TODO: get에서 안쪽 객체를 감싸고, set과 deleteProperty에서 알립니다.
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

test("바뀐 이름, 새 값, 옛 값을 알린다", () => {
  const { state, calls } = start({ count: 0 });
  state.count++;
  state.title = "제목";
  equal(calls, [["count", 1, 0], ["title", "제목", undefined]]);
});

test("안쪽 객체와 배열의 자리를 점으로 잇는다", () => {
  const { state, calls } = start({ user: { name: "하나", home: { city: "부산" } }, items: [{ done: false }] });
  state.user.name = "두리";
  state.user.home.city = "서울";
  state.items[0].done = true;
  equal(calls.map((c) => c[0]), ["user.name", "user.home.city", "items.0.done"]);
});

test("같은 값을 쓰면 알리지 않는다", () => {
  const { state, calls } = start({ count: 1, ratio: NaN, user: { name: "하나" } });
  state.count = 1; state.ratio = NaN; state.user.name = "하나";
  equal(calls, []);
});

test("알릴 때 상태에는 새 값이 들어 있다", () => {
  let shown = null;
  const state = observe({ user: { name: "하나" } }, () => { shown = state.user.name; });
  state.user.name = "두리";
  equal(shown, "두리");
});

test("push는 넣은 항목 하나로 알린다", () => {
  const { state, calls } = start({ items: ["가"] });
  state.items.push("나");
  equal([calls, state.items.length], [[["items.1", "나", undefined]], 2]);
});

test("지우면 알리고, 없는 속성이면 알리지 않는다", () => {
  const { state, calls } = start({ a: 1, inner: { b: 2 } });
  delete state.a; delete state.inner.b; delete state.none;
  equal(calls, [["a", undefined, 1], ["inner.b", undefined, 2]]);
  equal(Object.keys(state), ["inner"]);
});

test("나중에 넣은 객체의 안쪽도 알린다", () => {
  const { state, calls } = start({});
  state.user = { name: "하나" };
  state.user.name = "두리";
  equal(calls.map((c) => c[0]), ["user", "user.name"]);
});

test("원본에도 같은 값이 써진다", () => {
  const target = { user: { name: "하나" } };
  start(target).state.user.name = "두리";
  equal(target, { user: { name: "두리" } });
});
`,
    hints: [
      "안쪽 객체를 감쌀 때 지금까지의 자리에 이름과 점을 붙여 넘기면, 안쪽에서는 자기 이름만 더하면 됩니다.",
      "옛 값은 쓰기 전에 읽어 둡니다. `NaN`은 자기 자신과 같지 않으므로 `Object.is`로 비교합니다. `push`가 `length`를 쓸 때는 번호를 넣으면서 길이가 이미 바뀌어 있어 같은 값이 됩니다.",
      "`get`은 값이 객체이면 ``observe(value, onChange, `${parent}${key}.`)``를 돌려줍니다. `set`은 `const old = object[key]; const done = Reflect.set(object, key, value, receiver); if (!Object.is(old, value)) onChange(parent + key, value, old); return done;`입니다. `deleteProperty`는 `Object.hasOwn(object, key)`를 먼저 확인합니다.",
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
