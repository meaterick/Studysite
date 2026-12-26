import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "요소를 만드는 함수 h",
    prompt: md`
본문의 함수 \`h\`를 보완합니다. 본문의 \`h\`는 \`disabled: false\`를 전달해도 \`disabled\` 속성을 추가해 버튼을 비활성화합니다. 자식으로 배열을 전달하면 안의 요소도 제대로 추가하지 못합니다. 아래 규칙을 모두 처리하는 \`h(tag, props, ...children)\`을 완성합니다.

**전달받는 값**

- \`tag\`: 태그 이름 문자열입니다.
- \`props\`: HTML 속성과 이벤트 리스너를 \`이름: 값\`으로 저장한 객체입니다. 없으면 \`null\`을 전달받습니다.
- \`children\`: 셋째 인자부터 전달된 자식을 모은 배열입니다.

**반환하는 값**: 속성과 자식을 추가한 요소입니다.

**\`props\`의 규칙**

1. 이름이 \`on\`으로 시작하고 값이 함수이면 이벤트 리스너로 등록합니다. \`onClick\`은 \`click\` 이벤트, \`onInput\`은 \`input\` 이벤트입니다.
2. 이름이 \`aria-\`로 시작하면 값이 \`true\`나 \`false\`여도 문자열로 지정합니다. \`"aria-expanded": false\`는 \`aria-expanded="false"\`가 됩니다.
3. 그 밖의 속성은 값이 \`false\`, \`null\`, \`undefined\`이면 추가하지 않습니다. \`disabled\`는 값과 상관없이 속성이 있기만 하면 버튼을 비활성화하기 때문입니다.
4. 값이 \`true\`이면 빈 문자열을 값으로 지정합니다. \`disabled: true\`는 \`disabled=""\`가 됩니다.
5. 나머지는 \`setAttribute\`로 값을 그대로 지정합니다.

**\`children\`의 규칙**

1. 문자열과 수는 텍스트로 추가합니다. 태그가 들어 있어도 해석하지 않습니다.
2. 배열이 들어 있으면 그 안의 원소를 차례로 추가합니다. 배열 안에 배열이 있어도 마찬가지입니다. 이렇게 하면 \`todos.map(…)\`의 결과를 그대로 전달할 수 있습니다.
3. \`null\`, \`undefined\`, \`true\`, \`false\`는 추가하지 않습니다. \`isNew\`가 \`false\`이면 \`isNew && h(…)\`의 값도 \`false\`이므로, 조건에 맞을 때만 자식을 추가할 수 있습니다.
4. \`0\`은 텍스트로 추가합니다.

**예**: \`h("button", { disabled: false, "aria-pressed": true }, "담기 ", 1, "개")\`는 \`<button aria-pressed="true">담기 1개</button>\`를 반환합니다.
`,
    starter: js`
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  // TODO: props의 속성을 규칙대로 지정하고, children을 규칙대로 걸러서 추가합니다.
  el.append(...children);
  return el;
}

const tags = ["할인", "신상"];
document.querySelector("#app").append(
  h("article", { class: "card" },
    h("h3", null, "머그컵"),
    h("ul", null, tags.map((tag) => h("li", null, tag))),
    h("button", { onClick: () => console.log("담았다"), disabled: false }, "담기 ", 1, "개")),
);
`,
    page: {
      html: `<div id="app"></div>
`,
      css: `.card { width: 200px; padding: 12px; border: 1px solid silver; border-radius: 8px; }
`,
    },
    tests: js`
test("속성을 지정하고, props가 null이어도 동작한다", () => {
  const el = h("a", { href: "#x", class: "link", "data-id": 3 }, "글");
  equal([el.tagName, el.getAttribute("href"), el.className, el.dataset.id, el.textContent], ["A", "#x", "link", "3", "글"]);
  equal(h("p", null, "글").outerHTML, "<p>글</p>", "props가 null인 경우입니다.");
});

test("이름이 on으로 시작하는 함수는 이벤트 리스너로 등록한다", () => {
  const log = [];
  const el = h("input", { onClick: () => log.push("click"), onInput: () => log.push("input") });
  el.click();
  el.dispatchEvent(new Event("input"));
  equal(log, ["click", "input"]);
  equal(el.hasAttribute("onclick"), false, "요소에 onclick 속성이 있는지 확인한 결과입니다.");
});

test("값이 true·false·null·undefined인 속성", () => {
  const off = h("button", { disabled: false, title: null, hidden: undefined }, "가");
  equal([off.disabled, off.hasAttribute("title"), off.hidden], [false, false, false], "disabled: false, title: null, hidden: undefined를 전달했을 때의 결과입니다.");
  equal(h("button", { disabled: true }, "가").disabled, true, "disabled: true를 전달했을 때의 결과입니다.");
});

test("aria- 속성은 true와 false도 문자열로 지정한다", () => {
  equal(h("button", { "aria-expanded": false, "aria-pressed": true }).outerHTML, '<button aria-expanded="false" aria-pressed="true"></button>');
});

test("자식: 배열의 원소를 차례로 추가하고 null·undefined·true·false는 추가하지 않는다", () => {
  const el = h("ul", null, ["가", "나"].map((x) => h("li", null, x)), false && h("li", null, "다"), null, undefined, true, [[h("li", null, "라")]]);
  equal(el.innerHTML, "<li>가</li><li>나</li><li>라</li>");
  equal(h("p", null, "수량 ", 0).textContent, "수량 0", "0은 텍스트로 추가해야 합니다.");
});

test("문자열 안의 태그는 해석하지 않는다", () => {
  const el = h("p", null, '<img src=x onerror="alert(1)">');
  equal(el.children.length, 0, "문자열 안의 태그로 만들어진 요소의 수입니다.");
});

test("시작 코드의 화면이 그려진다", async () => {
  equal($$(".card li").map(text), ["할인", "신상"]);
  equal(text(".card button"), "담기 1개");
  await click(".card button");
  equal(output(), "담았다", "버튼을 누른 뒤 출력입니다.");
});
`,
    hints: [
      "먼저 `Object.entries(props ?? {})`를 `for`로 반복하면서 속성을 하나씩 처리합니다. `if … else if …`로 다섯 경우를 차례로 확인합니다. 이벤트 리스너인지, 이름이 `aria-`로 시작하는지, 추가하지 않을 값인지, 값이 `true`인지, 나머지인지입니다. 속성을 모두 처리한 다음 자식을 처리합니다.",
      "이름이 `aria-`로 시작하는지는 값이 `false`인지보다 먼저 확인합니다. 순서가 바뀌면 `\"aria-expanded\": false`가 추가되지 않습니다. 자식은 배열 안에 배열이 있을 수 있으므로 `children.flat(Infinity)`를 먼저 호출합니다. 이 메서드는 안쪽 배열의 원소까지 모두 한 배열로 모아 반환합니다. 그다음 추가하지 않을 값을 걸러 냅니다.",
      "이벤트 리스너는 `name.startsWith(\"on\") && typeof value === \"function\"`으로 확인합니다. 이벤트 이름은 앞의 두 문자를 뺀 `name.slice(2).toLowerCase()`입니다. 값이 `true`이면 `el.setAttribute(name, \"\")`를 호출합니다. 자식은 `children.flat(Infinity)`의 결과에 `filter`를 호출해 거릅니다. 남기는 조건은 `c !== null && c !== undefined && typeof c !== \"boolean\"`입니다.",
    ],
    solution: js`
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props ?? {})) {
    if (name.startsWith("on") && typeof value === "function") el.addEventListener(name.slice(2).toLowerCase(), value);
    else if (name.startsWith("aria-")) el.setAttribute(name, value);
    else if (value === false || value === null || value === undefined) continue;
    else el.setAttribute(name, value === true ? "" : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && typeof c !== "boolean"));
  return el;
}

const tags = ["할인", "신상"];
document.querySelector("#app").append(
  h("article", { class: "card" },
    h("h3", null, "머그컵"),
    h("ul", null, tags.map((tag) => h("li", null, tag))),
    h("button", { onClick: () => console.log("담았다"), disabled: false }, "담기 ", 1, "개")),
);
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "상품 카드와 장바구니",
    prompt: md`
상품 카드 \`ProductCard\`, 장바구니 \`Cart\`, 둘을 포함하는 \`App\`을 완성합니다. 요소를 만드는 \`h\`와, 수량을 바꾸고 화면을 다시 그리는 \`setCount(id, count)\`는 시작 코드에 완성되어 있습니다.

상태 \`counts\`는 상품의 id를 이름으로, 수량을 값으로 저장한 객체입니다. \`{ 1: 2 }\`는 id가 1인 머그컵을 두 개 담았다는 뜻입니다. 담은 적이 없는 상품의 id는 들어 있지 않습니다.

**\`ProductCard({ product, count, onAdd, onRemove })\`**: 카드 하나를 반환합니다. \`count\`는 담은 수량이고, \`onAdd\`와 \`onRemove\`는 버튼을 누르면 호출할 함수입니다.

1. \`<article class="card">\` 안에 상품의 이름을 표시하는 \`<h3>\`와 \`<button class="add">담기</button>\`를 만듭니다.
2. \`count\`가 1 이상이면 \`<span class="count">2개 담음</span>\`과 \`<button class="less">빼기</button>\`도 만듭니다. 0이면 둘 다 만들지 않습니다.
3. 담기 버튼을 누르면 \`onAdd\`를, 빼기 버튼을 누르면 \`onRemove\`를 호출합니다. 카드에서 상태를 직접 바꾸지 않습니다.

**\`Cart({ items })\`**: 장바구니를 반환합니다. \`items\`는 상품과 수량을 묶은 객체의 배열 \`[{ product, count }]\`입니다.

1. \`items\`가 비어 있으면 \`<p class="empty">장바구니가 비었습니다</p>\`만 반환합니다.
2. 비어 있지 않으면 \`<p class="total">\`에 합계를 \`합계 21,000원\`처럼 표시합니다. 합계는 상품마다 가격과 수량을 곱해 모두 더한 값입니다.

**\`App()\`**: 상태 \`counts\`를 읽어 모든 상품의 카드와 장바구니를 포함한 요소를 반환합니다.

1. 카드마다 상품, 현재 수량, \`setCount\`를 호출하는 함수 두 개를 전달합니다.
2. \`Cart\`에는 수량이 1 이상인 상품만 전달합니다. 카드의 수량과 합계는 항상 맞아야 합니다.

**예**: 머그컵(9,000원)을 두 번, 접시(12,000원)를 한 번 담으면 카드에는 \`2개 담음\`과 \`1개 담음\`이, 장바구니에는 \`합계 30,000원\`이 표시됩니다.
`,
    starter: js`
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props ?? {})) {
    if (name.startsWith("on")) el.addEventListener(name.slice(2).toLowerCase(), value);
    else el.setAttribute(name, value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && typeof c !== "boolean"));
  return el;
}

const products = [
  { id: 1, name: "머그컵", price: 9000 },
  { id: 2, name: "접시", price: 12000 },
];
let counts = {};            // 상품 id마다 담은 수량. { 1: 2 }는 머그컵 두 개

function setCount(id, count) {
  counts = { ...counts, [id]: count };
  render();
}

function ProductCard({ product, count, onAdd, onRemove }) {
  // TODO: 이름과 담기 버튼을 만들고, count가 1 이상이면 담은 수와 빼기 버튼도 만듭니다.
  return h("article", { class: "card" }, h("h3", null, product.name));
}

function Cart({ items }) {
  // TODO: items가 비어 있으면 안내를, 아니면 합계를 반환합니다.
  return h("p", { class: "empty" }, "장바구니가 비었습니다");
}

function App() {
  // TODO: counts에서 수량을 읽어 두 컴포넌트에 전달합니다.
  return h("div", null, products.map((product) => ProductCard({ product, count: 0 })), Cart({ items: [] }));
}

function render() {
  document.querySelector("#app").replaceChildren(App());
}

render();
`,
    page: {
      html: `<div id="app"></div>
`,
      css: `.card { display: flex; gap: 8px; align-items: center; padding: 8px; border-bottom: 1px solid gainsboro; }
.card h3 { flex: 1; margin: 0; font-size: 16px; }
.total { font-weight: 700; }
`,
    },
    tests: js`
const card = (n) => "#app .card:nth-of-type(" + n + ")";

test("ProductCard: 수량이 0이면 이름과 담기 버튼만 있다", () => {
  const el = ProductCard({ product: { id: 9, name: "컵", price: 100 }, count: 0, onAdd() {}, onRemove() {} });
  equal([text(el.querySelector("h3")), text(el.querySelector(".add"))], ["컵", "담기"]);
  equal([el.querySelector(".count"), el.querySelector(".less")], [null, null], "수량이 0일 때의 [.count, .less]입니다. 둘 다 없어야 합니다.");
});

test("ProductCard: 수량이 1 이상이면 담은 수와 빼기 버튼도 있다", () => {
  const el = ProductCard({ product: { id: 9, name: "컵", price: 100 }, count: 2, onAdd() {}, onRemove() {} });
  equal([text(el.querySelector(".count")), text(el.querySelector(".less"))], ["2개 담음", "빼기"]);
});

test("ProductCard: 버튼을 누르면 전달받은 함수를 호출하기만 한다", () => {
  const log = [];
  const el = ProductCard({ product: { id: 9, name: "컵", price: 100 }, count: 1, onAdd: () => log.push("담기"), onRemove: () => log.push("빼기") });
  el.querySelector(".add").click();
  el.querySelector(".less").click();
  equal(log, ["담기", "빼기"]);
  equal(text(el.querySelector(".count")), "1개 담음", "버튼을 눌러도 이미 만든 카드의 .count는 그대로여야 합니다. 수량은 부모가 바꿉니다.");
});

test("Cart: 합계를 표시하고, 비어 있으면 안내만 표시한다", () => {
  const find = (el, selector) => (el.matches(selector) ? el : el.querySelector(selector));
  const full = Cart({ items: [{ product: { price: 9000 }, count: 1 }, { product: { price: 12000 }, count: 2 }] });
  equal(find(full, ".total")?.textContent, "합계 33,000원", "9,000원짜리 1개와 12,000원짜리 2개를 담았을 때 .total의 텍스트입니다.");
  const empty = Cart({ items: [] });
  equal(find(empty, ".empty")?.textContent, "장바구니가 비었습니다", "비어 있을 때 .empty의 텍스트입니다.");
  ok(!find(empty, ".total"), "비어 있는데 .total이 있습니다.");
});

test("App: 담고 빼면 카드와 합계가 함께 바뀐다", async () => {
  ok(visible("#app .empty"), "처음에는 장바구니가 비어 있어야 합니다.");
  await click(card(1) + " .add");
  await click(card(1) + " .add");
  await click(card(2) + " .add");
  equal([text(card(1) + " .count"), text(card(2) + " .count"), text("#app .total")], ["2개 담음", "1개 담음", "합계 30,000원"], "머그컵 2개와 접시 1개를 담은 뒤의 [머그컵 수량, 접시 수량, 합계]입니다.");
  await click(card(1) + " .less");
  equal([text(card(1) + " .count"), text("#app .total")], ["1개 담음", "합계 21,000원"], "머그컵 1개를 뺀 뒤의 [머그컵 수량, 합계]입니다.");
});

test("App: 모두 빼면 처음 화면으로 돌아온다", async () => {
  await click(card(2) + " .add");
  await click(card(2) + " .less");
  equal($$("#app .count").length, 0, ".count가 남아 있는 카드의 수입니다.");
  ok(visible("#app .empty"), "장바구니가 비었다는 안내가 없습니다.");
});
`,
    hints: [
      "다른 컴포넌트를 사용하지 않는 `ProductCard`와 `Cart`부터 만들고, `App`은 마지막에 만듭니다. 두 컴포넌트는 전달받은 속성만 사용하므로 따로 호출해 확인할 수 있습니다. 예를 들어 `ProductCard({ product: products[0], count: 2 })`를 호출하면 두 개 담은 카드가 반환됩니다.",
      "`counts`에는 담은 적이 없는 상품의 id가 없습니다. 그래서 값이 없으면 0을 사용하도록 `counts[product.id] ?? 0`으로 읽습니다. 모두 뺀 상품의 수량은 0으로 남아 있습니다. 수량이 1 이상인 상품만 `Cart`에 전달해야, 모두 뺐을 때 비었다는 안내가 나옵니다.",
      "수량은 `const count = counts[product.id] ?? 0;`으로 구합니다. 카드에는 `onAdd: () => setCount(product.id, count + 1)`을 전달하고, `onRemove`에서는 `count - 1`을 전달합니다. 조건이 있는 자식은 `count > 0 && h(\"span\", { class: \"count\" }, count, \"개 담음\")`으로 작성합니다. `Cart`에 전달할 배열은 `products.map((product) => ({ product, count: counts[product.id] ?? 0 }))`으로 만든 뒤, `filter`로 `count`가 1 이상인 것만 남깁니다. 합계는 `items.reduce((sum, { product, count }) => sum + product.price * count, 0)`으로 구합니다.",
    ],
    solution: js`
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props ?? {})) {
    if (name.startsWith("on")) el.addEventListener(name.slice(2).toLowerCase(), value);
    else el.setAttribute(name, value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && typeof c !== "boolean"));
  return el;
}

const products = [
  { id: 1, name: "머그컵", price: 9000 },
  { id: 2, name: "접시", price: 12000 },
];
let counts = {};            // 상품 id마다 담은 수량. { 1: 2 }는 머그컵 두 개

function setCount(id, count) {
  counts = { ...counts, [id]: count };
  render();
}

function ProductCard({ product, count, onAdd, onRemove }) {
  return h("article", { class: "card" },
    h("h3", null, product.name),
    count > 0 && h("span", { class: "count" }, count, "개 담음"),
    count > 0 && h("button", { class: "less", onClick: onRemove }, "빼기"),
    h("button", { class: "add", onClick: onAdd }, "담기"));
}

function Cart({ items }) {
  if (items.length === 0) return h("p", { class: "empty" }, "장바구니가 비었습니다");
  const total = items.reduce((sum, { product, count }) => sum + product.price * count, 0);
  return h("p", { class: "total" }, \`합계 \${total.toLocaleString("ko-KR")}원\`);
}

function App() {
  const items = products
    .map((product) => ({ product, count: counts[product.id] ?? 0 }))
    .filter(({ count }) => count > 0);
  return h("div", null,
    products.map((product) => {
      const count = counts[product.id] ?? 0;
      return ProductCard({
        product,
        count,
        onAdd: () => setCount(product.id, count + 1),
        onRemove: () => setCount(product.id, count - 1),
      });
    }),
    Cart({ items }));
}

function render() {
  document.querySelector("#app").replaceChildren(App());
}

render();
`,
  },
]);
