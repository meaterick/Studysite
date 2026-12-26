import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "장바구니 리듀서",
    prompt: md`
장바구니의 다음 상태를 계산하는 리듀서 \`cartReducer(state, action)\`을 완성합니다.

**전달받는 값**

- \`state\`: 장바구니에 담긴 상품의 배열입니다. 상품은 \`{ id, name, price, count }\` 객체이고, \`count\`는 수량입니다.
- \`action\`: 아래 표에 있는 액션 객체입니다.

**반환하는 값**: 액션을 처리한 뒤의 상품 배열입니다.

| 액션 | 처리 방법 |
| --- | --- |
| \`{ type: "added", product: { id, name, price } }\` | 같은 id의 상품이 있으면 그 상품의 수량을 1 늘립니다. 없으면 수량을 1로 정해 배열의 끝에 추가합니다. |
| \`{ type: "countChanged", id, count }\` | 그 id의 상품의 수량을 \`count\`로 바꿉니다. \`count\`가 0 이하이면 상품을 삭제합니다. |
| \`{ type: "removed", id }\` | 그 id의 상품을 삭제합니다. |
| \`{ type: "cleared" }\` | 빈 배열을 반환합니다. |

**규칙**

1. 전달받은 \`state\`와 그 안의 상품 객체를 직접 변경하지 않고 새 배열을 반환합니다.
2. 바뀌지 않은 상품은 복사하지 않고 **같은 객체를 그대로** 사용합니다.
3. 표에 없는 액션이면 \`모르는 동작: \` 뒤에 \`action.type\`을 붙인 메시지로 오류를 던집니다. 예를 들어 \`type\`이 \`"remove"\`이면 메시지는 \`모르는 동작: remove\`입니다.

**예**: 시작 코드는 빈 장바구니에 머그컵, 접시, 머그컵을 차례로 추가합니다. 완성하면 머그컵의 \`count\`는 2, 접시의 \`count\`는 1인 배열이 출력됩니다.
`,
    starter: js`
function cartReducer(state, action) {
  switch (action.type) {
    // TODO: 표의 네 가지 액션을 case로 나누어 처리합니다.
    // default는 오류를 던지도록 바꿉니다.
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

test("added: 없으면 추가하고 있으면 수량을 늘린다", () => {
  const product = { id: 3, name: "그릇", price: 7000 };
  equal(cartReducer(start(), { type: "added", product }).at(-1), { id: 3, name: "그릇", price: 7000, count: 1 }, "장바구니에 없던 상품을 추가한 뒤 마지막 상품입니다.");
  equal(counts(cartReducer(start(), { type: "added", product: { id: 1, name: "머그컵", price: 9000 } })), [[1, 3], [2, 1]], "장바구니에 있던 상품을 추가한 뒤의 [id, 수량]입니다.");
});

test("countChanged: 수량을 바꾸고 0 이하이면 삭제한다", () => {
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

test("전달받은 상태를 변경하지 않고, 바뀌지 않은 상품은 같은 객체를 사용한다", () => {
  const state = start();
  const next = cartReducer(state, { type: "countChanged", id: 1, count: 9 });
  equal(state[0].count, 2, "처리한 뒤 전달받은 상태에 있는 머그컵의 수량입니다. 바뀌면 안 됩니다.");
  ok(next !== state, "전달받은 배열이 아니라 새 배열을 반환해야 합니다.");
  ok(next[1] === state[1], "수량이 바뀌지 않은 접시까지 새 객체로 만들었습니다.");
});
`,
    hints: [
      "액션을 한 종류씩 완성하고 실행합니다. 가장 간단한 `cleared`와 `removed`부터 작성합니다. `cleared`는 빈 배열을 반환하고, `removed`는 그 id가 아닌 상품만 남긴 배열을 반환합니다. `case`마다 `return`으로 끝내면 다음 `case`로 넘어가지 않습니다.",
      "`added`는 같은 id의 상품이 있는지 `some`으로 먼저 확인합니다. `state.some((x) => 조건)`은 조건이 참인 원소가 하나라도 있으면 `true`를 반환합니다. `added` 액션의 상품은 `product`에 들어 있으므로 조건은 `x.id === action.product.id`입니다. `countChanged`에서 수량이 0 이하이면 `removed`와 같은 방법으로 삭제합니다. 시작 코드의 `default`는 상태를 반환하므로 오류를 던지는 코드로 바꾸어야 합니다.",
      "상품이 없으면 `[...state, { ...action.product, count: 1 }]`을 반환합니다. 상품이 있으면 `state.map(…)`으로 id가 같은 상품만 `{ ...x, count: x.count + 1 }`로 바꿉니다. id가 다른 상품은 `x`를 그대로 반환해야 같은 객체가 유지됩니다.\n\n`case \"added\": { … }`처럼 중괄호로 감싸면 그 안에서 `const`로 변수를 선언할 수 있습니다. 오류는 본문의 코드처럼 `throw new Error(…)`로 던집니다.",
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
    title: "리듀서에 실행 취소 추가하기",
    prompt: md`
리듀서를 전달받아 실행 취소 기능이 추가된 새 리듀서를 반환하는 함수 \`undoable(reducer, limit = 50)\`을 완성합니다. 시작 코드처럼 \`undoable\`은 \`return function (state, action) { … }\`으로 함수를 반환합니다. 반환하는 함수의 첫 줄은 \`state\`의 세 속성을 이름이 같은 변수에 저장하는 코드입니다.

**전달받는 값**

- \`reducer\`: 원래 리듀서입니다. 현재 상태와 액션을 전달받아 다음 상태를 반환합니다.
- \`limit\`: \`past\`에 보관할 상태의 최대 개수입니다. 전달하지 않으면 50입니다.

**반환하는 값**: \`(state, action)\`을 전달받는 새 리듀서입니다. 새 리듀서의 상태는 \`{ past, present, future }\` 객체입니다. \`past\`에는 오래된 상태부터, \`future\`에는 가장 먼저 다시 실행할 상태부터 저장합니다.

**새 리듀서의 규칙**

1. \`{ type: "undo" }\`이면 \`present\`를 \`future\`의 맨 앞에 추가하고, \`past\`의 마지막 상태를 \`present\`로 옮깁니다. \`past\`가 비어 있으면 전달받은 \`state\`를 그대로 반환합니다.
2. \`{ type: "redo" }\`이면 \`present\`를 \`past\`의 끝에 추가하고, \`future\`의 첫 상태를 \`present\`로 옮깁니다. \`future\`가 비어 있으면 전달받은 \`state\`를 그대로 반환합니다.
3. 그 밖의 액션이면 \`reducer(present, action)\`으로 다음 상태를 계산합니다.
   - 결과가 \`present\`와 같으면(\`===\`) 기록하지 않고 전달받은 \`state\`를 그대로 반환합니다.
   - 결과가 다르면 \`present\`를 \`past\`의 끝에 추가하고, 결과를 \`present\`에 저장하고, \`future\`를 비웁니다.
4. \`past\`의 상태가 \`limit\`개를 넘으면 오래된 상태부터 버립니다.
5. 전달받은 \`state\`와 그 안의 배열을 직접 변경하지 않습니다.

**예**: 시작 코드의 \`counter\`는 수 하나를 상태로 사용하고, \`add\` 액션을 전달받으면 \`amount\`를 더하는 리듀서입니다. \`step\`은 \`undoable(counter)\`가 반환한 새 리듀서이며 \`step(state, action)\`으로 호출합니다. 0에서 시작해 액션을 처리하면 상태는 다음과 같이 바뀝니다.

| 액션 | \`past\` | \`present\` | \`future\` |
| --- | --- | --- | --- |
| 5를 더함 | \`[0]\` | 5 | \`[]\` |
| 3을 더함 | \`[0, 5]\` | 8 | \`[]\` |
| \`undo\` | \`[0]\` | 5 | \`[8]\` |
`,
    starter: js`
function undoable(reducer, limit = 50) {
  return function (state, action) {
    const { past, present, future } = state;
    // TODO: action.type이 undo인 경우, redo인 경우, 그 밖의
    // 경우로 나누어 처리합니다.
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

test("변경하면 지난 상태를 past에 기록한다", () => {
  equal(play([add(5), add(3)]), { past: [0, 5], present: 8, future: [] });
});

test("undo로 되돌리고 redo로 다시 실행한다", () => {
  equal(play([add(5), add(3), undo]), { past: [0], present: 5, future: [8] });
  equal(play([add(5), add(3), undo, undo]), { past: [], present: 0, future: [5, 8] }, "undo를 두 번 처리한 뒤입니다.");
  equal(play([add(5), add(3), undo, undo, redo]), { past: [0], present: 5, future: [8] }, "undo를 두 번, redo를 한 번 처리한 뒤입니다.");
});

test("undo한 뒤 새로 변경하면 future를 비운다", () => {
  equal(play([add(5), add(3), undo, add(1)]), { past: [0, 5], present: 6, future: [] });
});

test("되돌리거나 다시 실행할 상태가 없으면 state를 그대로 반환한다", () => {
  const f = undoable(adder);
  const s = { past: [], present: 0, future: [] };
  ok(f(s, undo) === s, "past가 비어 있을 때 undo의 결과가 전달받은 state와 다른 객체입니다.");
  ok(f(s, redo) === s, "future가 비어 있을 때 redo의 결과가 전달받은 state와 다른 객체입니다.");
});

test("바뀐 것이 없으면 기록하지 않는다", () => {
  equal(play([add(5), { type: "모르는 것" }, add(0)]), { past: [0], present: 5, future: [] });
  equal(play([add(5), undo, { type: "모르는 것" }]).future, [5], "바뀐 것이 없는 액션을 처리한 뒤의 future입니다. 비우지 않아야 합니다.");
});

test("limit을 넘으면 오래된 상태부터 버린다", () => {
  equal(play([add(1), add(1), add(1), add(1)], 2), { past: [2, 3], present: 4, future: [] });
  equal(play(Array.from({ length: 60 }, () => add(1))).past.length, 50, "limit을 전달하지 않고 60번 변경한 뒤 past의 길이입니다.");
});

test("전달받은 상태를 변경하지 않는다", () => {
  const f = undoable(adder);
  const s = Object.freeze({ past: Object.freeze([0]), present: 5, future: Object.freeze([8]) });
  equal([f(s, undo).present, f(s, redo).present, f(s, add(1)).present], [0, 8, 6]);
});
`,
    hints: [
      "먼저 `action.type`에 따라 `undo`, `redo`, 그 밖의 액션으로 나눕니다. 본문의 표와 세 규칙을 보고 경우마다 `past`, `present`, `future`의 새 값을 정합니다. 정한 값은 `{ past: …, present: …, future: … }` 모양의 새 객체로 반환합니다.",
      "`pop`과 `push`는 전달받은 배열을 변경하므로 사용하지 않습니다. 대신 새 배열을 만드는 `slice`와 `[...]`을 사용합니다. `past.slice(0, -1)`은 마지막 원소를 제외한 배열이고, `future.slice(1)`은 첫 원소를 제외한 배열입니다.\n\n되돌릴 상태가 있는지는 `past.length === 0`으로 확인합니다. `if (past.at(-1))`로 확인하면 보관한 상태가 `0`일 때 조건이 거짓이 되어 되돌릴 상태가 없다고 잘못 판정합니다.",
      "`undo`의 새 값은 `past: past.slice(0, -1)`, `present: past.at(-1)`, `future: [present, ...future]`입니다. `redo`의 새 값은 `past: [...past, present]`, `present: future[0]`, `future: future.slice(1)`입니다.\n\n그 밖의 액션은 `const next = reducer(present, action);`으로 결과를 구하고, `next === present`이면 `state`를 반환합니다. 다르면 `past`를 `[...past, present].slice(-limit)`으로 만듭니다. `slice(-limit)`은 끝에서 `limit`개만 남긴 새 배열을 반환합니다.",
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
