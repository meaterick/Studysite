import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "요소를 만드는 함수 h",
    prompt: md`
본문의 \`h\`를 실제로 쓸 수 있게 다듬습니다. \`h(tag, props, ...children)\`은 요소를 만들어 돌려줍니다.

**속성(\`props\`)** — 없으면 \`null\`을 넘깁니다.
- 이름이 \`on\`으로 시작하고 값이 함수이면 이벤트로 등록합니다. \`onClick\`은 \`click\`, \`onInput\`은 \`input\`입니다.
- 값이 \`true\`이면 빈 속성을 넣고, \`false\`나 \`null\`이나 \`undefined\`이면 넣지 않습니다. \`disabled: false\`인데 막히면 안 됩니다.
- 나머지는 \`setAttribute\`로 넣습니다. \`aria-\`로 시작하는 이름은 \`true\`와 \`false\`도 글로 넣습니다.

**자식(\`children\`)**
- 글과 수는 글자로 들어갑니다. 태그가 들어 있어도 해석하지 않습니다.
- 배열이 들어 있으면 안의 것을 차례로 넣습니다. \`todos.map(…)\`을 그대로 적을 수 있게 됩니다.
- \`null\`, \`undefined\`, \`true\`, \`false\`는 건너뜁니다. \`isNew && h(…)\`로 조건을 적을 수 있게 됩니다. \`0\`은 넣습니다.
`,
    starter: js`
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  // TODO: 속성과 자식을 규칙대로 넣습니다.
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
test("속성을 넣고 null도 받는다", () => {
  const el = h("a", { href: "#x", class: "link", "data-id": 3 }, "글");
  equal([el.tagName, el.getAttribute("href"), el.className, el.dataset.id, el.textContent], ["A", "#x", "link", "3", "글"]);
  equal(h("p", null, "글").outerHTML, "<p>글</p>", "props가 null인 경우입니다.");
});

test("on으로 시작하면 이벤트로 등록한다", () => {
  const log = [];
  const el = h("input", { onClick: () => log.push("click"), onInput: () => log.push("input") });
  el.click();
  el.dispatchEvent(new Event("input"));
  equal(log, ["click", "input"]);
  equal(el.hasAttribute("onclick"), false, "onclick 속성이 남아 있는지입니다.");
});

test("참·거짓 속성", () => {
  const off = h("button", { disabled: false, title: null, hidden: undefined }, "가");
  equal([off.disabled, off.hasAttribute("title"), off.hidden], [false, false, false], "disabled: false, title: null, hidden: undefined입니다.");
  equal(h("button", { disabled: true }, "가").disabled, true, "disabled: true입니다.");
});

test("aria- 속성은 참·거짓도 글로 넣는다", () => {
  equal(h("button", { "aria-expanded": false, "aria-pressed": true }).outerHTML, '<button aria-expanded="false" aria-pressed="true"></button>');
});

test("자식: 배열을 펼치고 빈 값은 건너뛴다", () => {
  const el = h("ul", null, ["가", "나"].map((x) => h("li", null, x)), false && h("li", null, "다"), null, undefined, true, [[h("li", null, "라")]]);
  equal(el.innerHTML, "<li>가</li><li>나</li><li>라</li>");
  equal(h("p", null, "수량 ", 0).textContent, "수량 0", "0은 건너뛰지 않습니다.");
});

test("글에 든 태그는 해석하지 않는다", () => {
  const el = h("p", null, '<img src=x onerror="alert(1)">');
  equal(el.children.length, 0, "글로 만든 요소의 수입니다.");
});

test("시작 코드의 화면이 그려진다", async () => {
  equal($$(".card li").map(text), ["할인", "신상"]);
  equal(text(".card button"), "담기 1개");
  await click(".card button");
  equal(output(), "담았다", "버튼을 누른 뒤 출력입니다.");
});
`,
    hints: [
      "속성을 하나씩 돌며 `if … else if …`로 네 경우를 나눕니다. 이벤트인지, aria인지, 넣지 않을 값인지, 나머지인지를 차례로 묻습니다.",
      "`aria-` 확인을 거짓 값을 거르는 것보다 앞에 둡니다. 자식은 배열 안에 배열이 있을 수 있으므로 `children.flat(Infinity)`로 모두 펼친 다음 거릅니다.",
      "속성은 `name.startsWith(\"on\") && typeof value === \"function\"`이면 `el.addEventListener(name.slice(2).toLowerCase(), value)`, 자식은 `children.flat(Infinity).filter((c) => c !== null && c !== undefined && typeof c !== \"boolean\")`입니다. 값이 `true`이면 `el.setAttribute(name, \"\")`를 부릅니다.",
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
\`h\`는 완성되어 있습니다. 상품 카드와 장바구니를 컴포넌트로 만들어 잇습니다.

**\`ProductCard({ product, count, onAdd, onRemove })\`**
- \`<article class="card">\` 안에 이름을 \`<h3>\`로, \`<button class="add">담기</button>\`를 넣습니다.
- \`count\`가 1 이상이면 \`<span class="count">2개 담음</span>\`과 \`<button class="less">빼기</button>\`도 넣습니다. 0이면 둘 다 없습니다.
- 누르면 받은 함수를 부릅니다. 상태를 직접 바꾸지 않습니다.

**\`Cart({ items })\`** — \`items\`는 \`[{ product, count }]\`입니다.
- \`<p class="total">\`에 합계를 \`합계 21,000원\`처럼 적습니다. 비어 있으면 \`<p class="empty">장바구니가 비었습니다</p>\`만 돌려줍니다.

**\`App()\`** 은 상태 \`counts\`(상품 id → 수량)를 보고 카드 전부와 장바구니를 그립니다. 카드의 수량과 합계는 언제나 맞아야 합니다.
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
let counts = {};            // { 1: 2 }는 머그컵 두 개

function setCount(id, count) {
  counts = { ...counts, [id]: count };
  render();
}

function ProductCard({ product, count, onAdd, onRemove }) {
  // TODO: 이름, 담기 버튼, 담은 수와 빼기 버튼을 그립니다.
  return h("article", { class: "card" }, h("h3", null, product.name));
}

function Cart({ items }) {
  // TODO: 합계나 비었다는 안내를 그립니다.
  return h("p", { class: "empty" }, "장바구니가 비었습니다");
}

function App() {
  // TODO: 상태를 꺼내 두 컴포넌트에 넘깁니다.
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

test("ProductCard: 담지 않았으면 이름과 담기만", () => {
  const el = ProductCard({ product: { id: 9, name: "컵", price: 100 }, count: 0, onAdd() {}, onRemove() {} });
  equal([text(el.querySelector("h3")), text(el.querySelector(".add"))], ["컵", "담기"]);
  equal([el.querySelector(".count"), el.querySelector(".less")], [null, null], "담은 수가 0일 때의 [.count, .less]입니다.");
});

test("ProductCard: 담았으면 수와 빼기 버튼", () => {
  const el = ProductCard({ product: { id: 9, name: "컵", price: 100 }, count: 2, onAdd() {}, onRemove() {} });
  equal([text(el.querySelector(".count")), text(el.querySelector(".less"))], ["2개 담음", "빼기"]);
});

test("ProductCard: 누르면 받은 함수를 부르기만 한다", () => {
  const log = [];
  const el = ProductCard({ product: { id: 9, name: "컵", price: 100 }, count: 1, onAdd: () => log.push("담기"), onRemove: () => log.push("빼기") });
  el.querySelector(".add").click();
  el.querySelector(".less").click();
  equal(log, ["담기", "빼기"]);
  equal(text(el.querySelector(".count")), "1개 담음", "카드가 스스로 수를 바꾸면 안 됩니다.");
});

test("Cart: 합계와 비었을 때", () => {
  const find = (el, selector) => (el.matches(selector) ? el : el.querySelector(selector));
  const full = Cart({ items: [{ product: { price: 9000 }, count: 1 }, { product: { price: 12000 }, count: 2 }] });
  equal(find(full, ".total")?.textContent, "합계 33,000원", "9,000원짜리 하나와 12,000원짜리 둘을 담았을 때 .total의 글입니다.");
  const empty = Cart({ items: [] });
  equal(find(empty, ".empty")?.textContent, "장바구니가 비었습니다", "비었을 때 .empty의 글입니다.");
  ok(!find(empty, ".total"), "비었을 때 .total이 남아 있습니다.");
});

test("App: 담고 빼면 카드와 합계가 함께 바뀐다", async () => {
  ok(visible("#app .empty"), "처음에는 장바구니가 비어 있어야 합니다.");
  await click(card(1) + " .add");
  await click(card(1) + " .add");
  await click(card(2) + " .add");
  equal([text(card(1) + " .count"), text(card(2) + " .count"), text("#app .total")], ["2개 담음", "1개 담음", "합계 30,000원"], "머그컵 둘, 접시 하나를 담은 뒤입니다.");
  await click(card(1) + " .less");
  equal([text(card(1) + " .count"), text("#app .total")], ["1개 담음", "합계 21,000원"], "머그컵 하나를 뺀 뒤입니다.");
});

test("App: 모두 빼면 처음 화면으로 돌아온다", async () => {
  await click(card(2) + " .add");
  await click(card(2) + " .less");
  equal($$("#app .count").length, 0, "담은 수가 남아 있는 카드의 수입니다.");
  ok(visible("#app .empty"), "장바구니가 비었다는 안내가 없습니다.");
});
`,
    hints: [
      "작은 부품부터 만듭니다. `ProductCard`와 `Cart`는 상태를 모르므로 `ProductCard({ product: products[0], count: 2 })`처럼 직접 불러 확인할 수 있습니다.",
      "`counts`에는 담은 적이 없는 상품이 없으므로 `counts[id] ?? 0`으로 읽습니다. 장바구니에는 수량이 1 이상인 것만 넘겨야 모두 뺐을 때 비었다고 나옵니다.",
      "`App`에서 `const count = counts[product.id] ?? 0;`을 구해 `onAdd: () => setCount(product.id, count + 1)`, `onRemove: () => setCount(product.id, count - 1)`을 넘깁니다. 조건이 있는 자식은 `count > 0 && h(\"span\", { class: \"count\" }, count, \"개 담음\")`으로 적습니다.",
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
let counts = {};            // { 1: 2 }는 머그컵 두 개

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
