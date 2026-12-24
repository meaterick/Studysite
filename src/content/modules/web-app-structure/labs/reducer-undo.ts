import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "장바구니 리듀서",
    prompt: md`
장바구니의 상태는 \`[{ id, name, price, count }]\`입니다. \`cartReducer(state, action)\`을 완성합니다.

| 액션 | 하는 일 |
| --- | --- |
| \`{ type: "added", product: { id, name, price } }\` | 이미 있으면 수량을 1 늘리고, 없으면 수량 1로 끝에 넣습니다. |
| \`{ type: "countChanged", id, count }\` | 그 상품의 수량을 바꿉니다. \`count\`가 0 이하이면 뺍니다. |
| \`{ type: "removed", id }\` | 뺍니다. |
| \`{ type: "cleared" }\` | 빈 배열로 바꿉니다. |

- 받은 상태를 고치지 않고 새 배열을 돌려줍니다. 바뀌지 않은 상품은 **같은 객체를 그대로** 씁니다.
- 모르는 액션이면 \`모르는 동작: …\`이라는 오류를 던집니다.
`,
    starter: js`
function cartReducer(state, action) {
  switch (action.type) {
    // TODO: 네 가지 액션을 처리합니다.
    default:
      return state;
  }
}

const cup = { id: 1, name: "머그컵", price: 9000 };
const plate = { id: 2, name: "접시", price: 12000 };
const actions = [
  { type: "added", product: cup },
  { type: "added", product: plate },
  { type: "added", product: cup },
];
console.log(actions.reduce(cartReducer, []));
`,
    tests: js`
const deepFreeze = (state) => Object.freeze(state.map((x) => Object.freeze({ ...x })));
const start = () => deepFreeze([{ id: 1, name: "머그컵", price: 9000, count: 2 }, { id: 2, name: "접시", price: 12000, count: 1 }]);
const counts = (state) => state.map((x) => [x.id, x.count]);

test("added: 없으면 넣고 있으면 늘린다", () => {
  const product = { id: 3, name: "그릇", price: 7000 };
  equal(cartReducer(start(), { type: "added", product }).at(-1), { id: 3, name: "그릇", price: 7000, count: 1 }, "없던 상품을 넣은 뒤 마지막 상품입니다.");
  equal(counts(cartReducer(start(), { type: "added", product: { id: 1, name: "머그컵", price: 9000 } })), [[1, 3], [2, 1]], "있던 상품을 넣은 뒤의 [id, 수량]입니다.");
});

test("countChanged: 수량을 바꾸고 0 이하이면 뺀다", () => {
  equal(counts(cartReducer(start(), { type: "countChanged", id: 2, count: 5 })), [[1, 2], [2, 5]]);
  equal(counts(cartReducer(start(), { type: "countChanged", id: 1, count: 1 })), [[1, 1], [2, 1]], "수량을 1로 바꾼 뒤입니다.");
  equal(counts(cartReducer(start(), { type: "countChanged", id: 1, count: 0 })), [[2, 1]], "수량을 0으로 바꾼 뒤입니다.");
  equal(counts(cartReducer(start(), { type: "countChanged", id: 1, count: -1 })), [[2, 1]], "수량을 -1로 바꾼 뒤입니다.");
});

test("removed와 cleared", () => {
  equal(counts(cartReducer(start(), { type: "removed", id: 1 })), [[2, 1]]);
  equal(cartReducer(start(), { type: "cleared" }), []);
});

test("모르는 액션은 오류를 던진다", () => {
  throws(() => cartReducer(start(), { type: "remove", id: 1 }), "모르는 동작: remove");
});

test("받은 상태를 고치지 않고 바뀌지 않은 상품은 그대로 쓴다", () => {
  const state = start();
  const next = cartReducer(state, { type: "countChanged", id: 1, count: 9 });
  equal(state[0].count, 2, "받은 상태의 수량입니다.");
  ok(next !== state, "새 배열을 돌려주어야 합니다.");
  ok(next[1] === state[1], "바뀌지 않은 접시까지 새 객체로 만들었습니다.");
});
`,
    hints: [
      "한 액션씩 완성하고 실행합니다. `removed`와 `cleared`가 가장 쉽습니다. `case`마다 `return`으로 끝내면 `break`가 필요 없습니다.",
      "`added`는 먼저 그 상품이 있는지 `some`이나 `find`로 확인합니다. `countChanged`에서 수량이 0 이하인 경우는 `removed`와 결과가 같습니다. 마지막 `default`는 상태를 돌려주지 말고 던집니다.",
      "있으면 `state.map((x) => (x.id === action.product.id ? { ...x, count: x.count + 1 } : x))`, 없으면 `[...state, { ...action.product, count: 1 }]`을 돌려줍니다. 다른 상품은 `: x`로 그대로 두어야 같은 객체가 유지됩니다.",
    ],
    solution: js`
function cartReducer(state, action) {
  switch (action.type) {
    case "added": {
      const { product } = action;
      if (!state.some((x) => x.id === product.id)) return [...state, { ...product, count: 1 }];
      return state.map((x) => (x.id === product.id ? { ...x, count: x.count + 1 } : x));
    }
    case "countChanged":
      if (action.count <= 0) return state.filter((x) => x.id !== action.id);
      return state.map((x) => (x.id === action.id ? { ...x, count: action.count } : x));
    case "removed":
      return state.filter((x) => x.id !== action.id);
    case "cleared":
      return [];
    default:
      throw new Error(\`모르는 동작: \${action.type}\`);
  }
}

const cup = { id: 1, name: "머그컵", price: 9000 };
const plate = { id: 2, name: "접시", price: 12000 };
const actions = [
  { type: "added", product: cup },
  { type: "added", product: plate },
  { type: "added", product: cup },
];
console.log(actions.reduce(cartReducer, []));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "어떤 리듀서에도 붙는 실행 취소",
    prompt: md`
리듀서를 받아 실행 취소가 되는 리듀서를 돌려주는 \`undoable(reducer, limit = 50)\`을 만듭니다. 새 리듀서의 상태는 \`{ past, present, future }\`입니다. \`past\`는 오래된 것부터, \`future\`는 가장 먼저 다시 실행할 것부터 담습니다.

- \`{ type: "undo" }\`: 지금 상태를 \`future\`의 앞에 넣고 \`past\`의 마지막으로 돌아갑니다. 되돌릴 것이 없으면 받은 상태를 그대로 돌려줍니다.
- \`{ type: "redo" }\`: 그 반대입니다. 다시 실행할 것이 없으면 그대로 돌려줍니다.
- 그 밖의 액션: \`reducer(present, action)\`으로 다음 상태를 구합니다.
  - 결과가 지금 상태와 같은 것(\`===\`)이면 기록하지 않고 그대로 돌려줍니다.
  - 달라졌으면 지금 상태를 \`past\`의 끝에 넣고 \`future\`를 비웁니다.
- \`past\`가 \`limit\`개를 넘으면 오래된 것부터 버립니다.
`,
    starter: js`
function undoable(reducer, limit = 50) {
  return function (state, action) {
    const { past, present, future } = state;
    // TODO: undo, redo, 그 밖의 액션을 처리합니다.
    return { past, present: reducer(present, action), future };
  };
}

const counter = (n, action) => (action.type === "add" ? n + action.amount : n);
const step = undoable(counter);
let state = { past: [], present: 0, future: [] };
for (const action of [{ type: "add", amount: 5 }, { type: "add", amount: 3 }, { type: "undo" }]) state = step(state, action);
console.log(state);
`,
    tests: js`
const adder = (n, action) => (action.type === "add" ? n + action.amount : n);
const add = (amount) => ({ type: "add", amount });
const undo = { type: "undo" };
const redo = { type: "redo" };
const play = (actions, limit) => { const f = limit === undefined ? undoable(adder) : undoable(adder, limit); return actions.reduce((s, a) => f(s, a), { past: [], present: 0, future: [] }); };

test("바꾸면 지난 상태를 기록한다", () => {
  equal(play([add(5), add(3)]), { past: [0, 5], present: 8, future: [] });
});

test("undo와 redo로 오간다", () => {
  equal(play([add(5), add(3), undo]), { past: [0], present: 5, future: [8] });
  equal(play([add(5), add(3), undo, undo]), { past: [], present: 0, future: [5, 8] }, "두 번 되돌린 뒤입니다.");
  equal(play([add(5), add(3), undo, undo, redo]), { past: [0], present: 5, future: [8] }, "두 번 되돌리고 한 번 다시 실행한 뒤입니다.");
});

test("새로 바꾸면 다시 실행할 것을 버린다", () => {
  equal(play([add(5), add(3), undo, add(1)]), { past: [0, 5], present: 6, future: [] });
});

test("되돌릴 것이 없으면 그대로 돌려준다", () => {
  const f = undoable(adder);
  const s = { past: [], present: 0, future: [] };
  ok(f(s, undo) === s, "past가 비었을 때 undo의 결과가 받은 상태와 다릅니다.");
  ok(f(s, redo) === s, "future가 비었을 때 redo의 결과가 받은 상태와 다릅니다.");
});

test("바뀐 것이 없으면 기록하지 않는다", () => {
  equal(play([add(5), { type: "모르는 것" }, add(0)]), { past: [0], present: 5, future: [] });
  equal(play([add(5), undo, { type: "모르는 것" }]).future, [5], "바뀐 것이 없으면 다시 실행할 것도 남겨 둡니다.");
});

test("limit을 넘으면 오래된 것부터 버린다", () => {
  equal(play([add(1), add(1), add(1), add(1)], 2), { past: [2, 3], present: 4, future: [] });
  equal(play(Array.from({ length: 60 }, () => add(1))).past.length, 50, "limit을 적지 않고 60번 바꾼 뒤 past의 길이입니다.");
});

test("받은 상태를 고치지 않는다", () => {
  const f = undoable(adder);
  const s = Object.freeze({ past: Object.freeze([0]), present: 5, future: Object.freeze([8]) });
  equal([f(s, undo).present, f(s, redo).present, f(s, add(1)).present], [0, 8, 6]);
});
`,
    hints: [
      "표의 한 줄씩 옮깁니다. `undo`는 `past`의 마지막이 지금이 되고, 지금은 `future`의 앞으로 갑니다. 세 경우를 모두 새 객체로 돌려줍니다.",
      "`pop`과 `push`는 받은 배열을 바꾸므로 `slice`와 `[...]`을 씁니다. 되돌릴 값이 `0`일 수 있으므로 `if (past.at(-1))`이 아니라 길이로 확인합니다.",
      "되돌리기는 `{ past: past.slice(0, -1), present: past.at(-1), future: [present, ...future] }`, 다시 실행은 `{ past: [...past, present], present: future[0], future: future.slice(1) }`입니다. 새로 바꿀 때는 `past: [...past, present].slice(-limit)`으로 한도를 지킵니다.",
    ],
    solution: js`
function undoable(reducer, limit = 50) {
  return function (state, action) {
    const { past, present, future } = state;
    if (action.type === "undo") {
      if (past.length === 0) return state;
      return { past: past.slice(0, -1), present: past.at(-1), future: [present, ...future] };
    }
    if (action.type === "redo") {
      if (future.length === 0) return state;
      return { past: [...past, present], present: future[0], future: future.slice(1) };
    }
    const next = reducer(present, action);
    if (next === present) return state;
    return { past: [...past, present].slice(-limit), present: next, future: [] };
  };
}

const counter = (n, action) => (action.type === "add" ? n + action.amount : n);
const step = undoable(counter);
let state = { past: [], present: 0, future: [] };
for (const action of [{ type: "add", amount: 5 }, { type: "add", amount: 3 }, { type: "undo" }]) state = step(state, action);
console.log(state);
`,
  },
]);
