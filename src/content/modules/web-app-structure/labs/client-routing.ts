import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "주소와 맞는 화면 찾기",
    prompt: md`
\`matchRoute(routes, path)\`는 \`path\`와 맞는 첫 번째 화면을 찾아 \`{ name, params }\`를 돌려줍니다. 맞는 것이 없으면 \`null\`입니다. \`routes\`는 \`{ pattern, name }\`의 배열입니다.

- \`:id\`처럼 콜론으로 시작하는 칸은 아무 값이나 받아 \`params\`에 담습니다. 값은 \`decodeURIComponent\`로 되돌립니다.
- **배열의 앞에 있는 것이 먼저**입니다. \`/products/new\`가 \`/products/:id\`보다 앞에 있으면 \`new\`는 id가 아닙니다.
- 끝의 \`/\`는 무시합니다. \`/products/\`와 \`/products\`는 같습니다. \`/\`는 그대로 첫 화면입니다.
- 물음표 뒤는 화면을 찾을 때 보지 않습니다.
- 되돌릴 수 없는 글자(\`%\`만 있는 경우 등)가 들어 있으면 맞지 않는 것으로 칩니다. 오류가 나면 안 됩니다.
`,
    starter: js`
const routes = [
  { pattern: "/", name: "home" },
  { pattern: "/products", name: "products" },
  { pattern: "/products/new", name: "newProduct" },
  { pattern: "/products/:id", name: "product" },
  { pattern: "/users/:user/orders/:order", name: "order" },
];

function matchRoute(routes, path) {
  // TODO: 칸마다 비교하고 :로 시작하는 칸의 값을 모읍니다.
  const route = routes.find((r) => r.pattern === path);
  return route ? { name: route.name, params: {} } : null;
}

console.log(matchRoute(routes, "/products/2"));
`,
    tests: js`
const list = [
  { pattern: "/", name: "home" },
  { pattern: "/products", name: "products" },
  { pattern: "/products/new", name: "newProduct" },
  { pattern: "/products/:id", name: "product" },
  { pattern: "/users/:user/orders/:order", name: "order" },
];

test("값이 없는 주소", () => {
  equal(matchRoute(list, "/"), { name: "home", params: {} });
  equal(matchRoute(list, "/products"), { name: "products", params: {} });
});

test(":로 시작하는 칸의 값을 모은다", () => {
  equal(matchRoute(list, "/products/2"), { name: "product", params: { id: "2" } });
  equal(matchRoute(list, "/users/minji/orders/31"), { name: "order", params: { user: "minji", order: "31" } });
});

test("앞에 있는 것이 먼저다", () => {
  equal(matchRoute(list, "/products/new"), { name: "newProduct", params: {} });
});

test("맞는 것이 없으면 null", () => {
  equal([matchRoute(list, "/about"), matchRoute(list, "/products/2/reviews"), matchRoute(list, "/users/minji")], [null, null, null], "/about, /products/2/reviews, /users/minji입니다.");
});

test("끝의 /와 물음표 뒤를 무시한다", () => {
  equal(matchRoute(list, "/products/"), { name: "products", params: {} });
  equal(matchRoute(list, "/products/2/?tab=review"), { name: "product", params: { id: "2" } });
  equal(matchRoute(list, "/?q=a"), { name: "home", params: {} });
});

test("값을 되돌리고, 되돌릴 수 없으면 null", () => {
  equal(matchRoute(list, "/products/%EB%A8%B8%EA%B7%B8%20%EC%BB%B5"), { name: "product", params: { id: "머그 컵" } });
  equal(matchRoute(list, "/products/%"), null, "주소가 /products/%인 경우입니다.");
});

test("빈 칸은 값으로 치지 않는다", () => {
  equal(matchRoute(list, "/users//orders/3"), null, "주소가 /users//orders/3인 경우입니다.");
});
`,
    hints: [
      "먼저 주소를 다듬습니다. 물음표 앞만 남기고 끝의 `/`를 없앤 뒤 `/`로 나눕니다. 그다음 화면마다 칸의 수와 칸의 내용을 비교합니다.",
      "`/`에서 끝의 `/`를 없애면 빈 글이 됩니다. 앞뒤의 `/`를 없애고 나눈 칸에서 빈 칸을 거르면 `/`는 빈 배열이 되어 자연스럽게 맞지만, `/users//orders/3`의 빈 칸까지 사라지지 않게 조심합니다.",
      "`const split = (p) => { const clean = p.split(\"?\")[0].replace(/^\\/|\\/$/g, \"\"); return clean === \"\" ? [] : clean.split(\"/\"); };`로 나눕니다. 되돌리는 부분은 `try { … decodeURIComponent(…) … } catch { return null; }`로 감싸고, 값이 빈 글이면 맞지 않는 것으로 칩니다.",
    ],
    solution: js`
const routes = [
  { pattern: "/", name: "home" },
  { pattern: "/products", name: "products" },
  { pattern: "/products/new", name: "newProduct" },
  { pattern: "/products/:id", name: "product" },
  { pattern: "/users/:user/orders/:order", name: "order" },
];

function split(path) {
  const clean = path.split("?")[0].replace(/^\/|\/$/g, "");
  return clean === "" ? [] : clean.split("/");
}

function matchPattern(pattern, have) {
  const want = split(pattern);
  if (want.length !== have.length) return null;
  const params = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(":")) {
      if (have[i] === "") return null;
      try {
        params[want[i].slice(1)] = decodeURIComponent(have[i]);
      } catch {
        return null;
      }
    } else if (want[i] !== have[i]) return null;
  }
  return params;
}

function matchRoute(routes, path) {
  const have = split(path);
  for (const { pattern, name } of routes) {
    const params = matchPattern(pattern, have);
    if (params) return { name, params };
  }
  return null;
}

console.log(matchRoute(routes, "/products/2"));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "주소에 따라 바뀌는 상품 화면",
    prompt: md`
해시 주소에 따라 화면을 바꿉니다. 메뉴의 링크는 이미 \`<a href="#/">\`, \`<a href="#/products">\`로 적혀 있습니다.

| 주소 | \`#view\`의 제목(\`<h1>\`) | 더 보여 줄 것 |
| --- | --- | --- |
| \`#/\` 또는 없음 | \`첫 화면\` | |
| \`#/products\` | \`상품\` | 상품마다 \`<a href="#/products/번호">\` 하나 |
| \`#/products/번호\` | 상품의 이름 | \`<p class="price">9,000원</p>\` |
| 그 밖의 주소, 없는 번호 | \`찾을 수 없습니다\` | |

- 주소가 바뀌면(\`hashchange\`) 화면이 바뀝니다. 처음 열 때도 지금 주소의 화면을 보여 줍니다.
- \`document.title\`은 언제나 \`<h1>\`의 글과 같습니다.
- 메뉴에서 지금 화면의 링크에만 \`aria-current="page"\`가 있습니다. 상품 하나를 보고 있을 때는 \`상품\` 링크에 붙습니다.
`,
    starter: js`
const products = [
  { id: 1, name: "머그컵", price: 9000 },
  { id: 2, name: "접시", price: 12000 },
];

const view = document.querySelector("#view");

function el(tag, text, attributes = {}) {
  const node = document.createElement(tag);
  node.textContent = text;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function render() {
  const path = location.hash.slice(1) || "/";     // "#/products/2" → "/products/2"
  // TODO: 주소에 맞는 제목과 내용을 그리고, title과 aria-current를 고칩니다.
  view.replaceChildren(el("h1", "첫 화면"));
}

// TODO: 주소가 바뀔 때와 처음 열 때 render를 부릅니다.
render();
`,
    page: {
      html: `<nav>
  <a href="#/">첫 화면</a>
  <a href="#/products">상품</a>
</nav>
<main id="view"></main>
`,
      css: `nav { display: flex; gap: 12px; }
[aria-current="page"] { font-weight: 700; text-decoration: none; }
#view a { display: block; padding: 4px 0; }
`,
    },
    tests: js`
const go = async (hash) => { location.hash = hash; await wait(30); };
const now = () => [text("#view h1"), document.title];
const current = () => $$("nav a").map((a) => a.getAttribute("aria-current"));

test("처음에는 첫 화면이다", () => {
  equal(now(), ["첫 화면", "첫 화면"], "[h1, document.title]입니다.");
  equal(current(), ["page", null], "메뉴 링크의 aria-current입니다.");
});

test("메뉴를 누르면 상품 목록이 보인다", async () => {
  await click('nav a[href="#/products"]');
  await wait(30);
  equal(now(), ["상품", "상품"]);
  equal($$("#view a").map((a) => [text(a), a.getAttribute("href")]), [["머그컵", "#/products/1"], ["접시", "#/products/2"]], "상품 링크의 [글, 주소]입니다.");
  equal(current(), [null, "page"]);
});

test("상품을 누르면 이름과 가격이 보인다", async () => {
  await go("#/products");
  await click('#view a[href="#/products/2"]');
  await wait(30);
  equal([...now(), text("#view .price")], ["접시", "접시", "12,000원"], "[h1, title, 가격]입니다.");
  equal(current(), [null, "page"], "상품 하나를 볼 때 메뉴의 aria-current입니다.");
});

test("새로 고쳐도 같은 화면이다", async () => {
  await go("#/products/1");
  await reload();
  equal(now(), ["머그컵", "머그컵"], "#/products/1에서 새로 고친 뒤입니다.");
});

test("없는 주소와 없는 번호", async () => {
  await go("#/about");
  equal(now(), ["찾을 수 없습니다", "찾을 수 없습니다"], "#/about입니다.");
  equal(current(), [null, null], "없는 주소에서 메뉴의 aria-current입니다.");
  await go("#/products/99");
  equal(text("#view h1"), "찾을 수 없습니다", "#/products/99입니다.");
});

test("앞 화면의 내용이 남지 않는다", async () => {
  await go("#/products/1");
  await go("#/");
  equal([$$("#view h1").length, $$("#view .price").length], [1, 0], "첫 화면으로 돌아온 뒤 [h1의 수, 가격의 수]입니다.");
});
`,
    hints: [
      "주소에서 화면을 정하는 부분과 그리는 부분을 나눕니다. 주소마다 `[제목, …더 보여 줄 요소]`를 돌려주는 함수를 만들면 `title`을 고치는 코드가 한 곳에 모입니다.",
      "주소의 번호는 글입니다. `products.find((p) => p.id === Number(id))`로 찾고, 없으면 '찾을 수 없습니다'로 갑니다. 메뉴는 주소가 `/products`로 시작하는지로 정하면 없는 번호와 상품 화면을 함께 처리할 수 있습니다.",
      "칸은 `const [, section, id] = path.split(\"/\");`로 나눕니다. `/`이면 `section`이 빈 글입니다. 마지막에 `view.replaceChildren(el(\"h1\", title), ...rest); document.title = title;`로 그리고, `addEventListener(\"hashchange\", render);`를 등록합니다.",
    ],
    solution: js`
const products = [
  { id: 1, name: "머그컵", price: 9000 },
  { id: 2, name: "접시", price: 12000 },
];

const view = document.querySelector("#view");

function el(tag, text, attributes = {}) {
  const node = document.createElement(tag);
  node.textContent = text;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function screen(path) {
  const [, section, id, more] = path.split("/");
  if (section === "" && id === undefined) return { menu: "#/", title: "첫 화면", rest: [] };
  if (section === "products" && id === undefined) {
    return { menu: "#/products", title: "상품", rest: products.map((p) => el("a", p.name, { href: \`#/products/\${p.id}\` })) };
  }
  const product = section === "products" && more === undefined ? products.find((p) => p.id === Number(id)) : undefined;
  if (product) {
    return { menu: "#/products", title: product.name, rest: [el("p", \`\${product.price.toLocaleString("ko-KR")}원\`, { class: "price" })] };
  }
  return { menu: null, title: "찾을 수 없습니다", rest: [] };
}

function render() {
  const { menu, title, rest } = screen(location.hash.slice(1) || "/");
  view.replaceChildren(el("h1", title), ...rest);
  document.title = title;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.getAttribute("href") === menu) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

addEventListener("hashchange", render);
render();
`,
  },
]);
