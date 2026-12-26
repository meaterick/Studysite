import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "주소에 맞는 화면 찾기",
    prompt: md`
주소에 맞는 화면을 찾는 함수 \`matchRoute(routes, path)\`를 완성합니다. 본문의 \`match\`에 여러 규칙을 추가한 함수입니다.

**전달받는 값**

- \`routes\`: \`{ pattern, name }\` 객체의 배열입니다. \`pattern\`은 \`/products/:id\` 같은 경로의 형식이고, \`name\`은 화면의 이름입니다.
- \`path\`: \`/products/2\` 같은 주소 문자열입니다.

**반환하는 값**: 맞는 화면이 있으면 \`{ name, params }\`를 반환합니다. \`params\`는 주소에서 읽은 값을 저장한 객체입니다. 맞는 화면이 없으면 \`null\`을 반환합니다.

**규칙**

1. 형식과 주소를 \`/\`로 나누어 같은 위치의 조각끼리 비교합니다. \`:id\`처럼 콜론으로 시작하는 조각은 어떤 값과도 맞으며, 그 값을 \`decodeURIComponent\`로 변환해 \`params\`에 저장합니다.
2. \`routes\`의 **앞에 있는 형식부터** 확인해 처음 맞는 화면을 반환합니다. \`/products/new\`가 \`/products/:id\`보다 앞에 있으므로 \`new\`를 id로 취급하지 않습니다.
3. 주소의 끝에 있는 \`/\`는 무시합니다. \`/products/\`와 \`/products\`는 같습니다. 주소가 \`/\`이면 첫 화면입니다.
4. 물음표와 그 뒤의 문자열은 무시합니다. \`/products?sort=price\`는 \`/products\`와 같습니다.
5. 콜론으로 시작하는 조각의 위치에 값이 없으면 맞지 않는 것으로 처리합니다. \`/users//orders/3\`은 \`:user\`의 값이 빈 문자열이므로 \`null\`입니다.
6. \`/products/%\`처럼 \`decodeURIComponent\`로 변환할 수 없는 값이면 오류를 던지지 않고 맞지 않는 것으로 처리합니다.

**예**

| \`path\` | 반환하는 값 |
| --- | --- |
| \`/products/2\` | \`{ name: "product", params: { id: "2" } }\` |
| \`/products/new\` | \`{ name: "newProduct", params: {} }\` |
| \`/about\` | \`null\` |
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
  // TODO: 조각끼리 비교하고, :로 시작하는 조각의 값을 params에 저장합니다.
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

test("콜론으로 시작하는 조각이 없는 주소", () => {
  equal(matchRoute(list, "/"), { name: "home", params: {} });
  equal(matchRoute(list, "/products"), { name: "products", params: {} });
});

test(":로 시작하는 조각의 값을 params에 저장한다", () => {
  equal(matchRoute(list, "/products/2"), { name: "product", params: { id: "2" } });
  equal(matchRoute(list, "/users/minji/orders/31"), { name: "order", params: { user: "minji", order: "31" } });
});

test("배열의 앞에 있는 형식을 먼저 확인한다", () => {
  equal(matchRoute(list, "/products/new"), { name: "newProduct", params: {} });
});

test("맞는 화면이 없으면 null을 반환한다", () => {
  equal([matchRoute(list, "/about"), matchRoute(list, "/products/2/reviews"), matchRoute(list, "/users/minji")], [null, null, null], "주소가 /about, /products/2/reviews, /users/minji인 경우입니다.");
});

test("끝의 /와 물음표 뒤의 문자열을 무시한다", () => {
  equal(matchRoute(list, "/products/"), { name: "products", params: {} });
  equal(matchRoute(list, "/products/2/?tab=review"), { name: "product", params: { id: "2" } });
  equal(matchRoute(list, "/?q=a"), { name: "home", params: {} });
});

test("값을 원래 문자로 변환하고, 변환할 수 없으면 null을 반환한다", () => {
  equal(matchRoute(list, "/products/%EB%A8%B8%EA%B7%B8%20%EC%BB%B5"), { name: "product", params: { id: "머그 컵" } });
  equal(matchRoute(list, "/products/%"), null, "주소가 /products/%인 경우입니다.");
});

test("빈 조각은 값으로 취급하지 않는다", () => {
  equal(matchRoute(list, "/users//orders/3"), null, "주소가 /users//orders/3인 경우입니다.");
});
`,
    hints: [
      "먼저 문자열을 조각의 배열로 바꾸는 함수를 따로 만듭니다. 물음표 앞부분만 남기고, 맨 앞과 맨 끝의 `/`를 제거하고, `/`로 나누는 순서입니다. 형식과 주소에 같은 함수를 사용합니다. 그다음 `routes`를 앞에서부터 반복하며 조각의 수와 각 조각의 내용을 비교합니다.",
      "주소가 `/`이면 앞뒤의 `/`를 제거했을 때 빈 문자열이 됩니다. `\"\".split(\"/\")`는 빈 배열이 아니라 `[\"\"]`이므로, 빈 문자열이면 빈 배열을 반환하도록 따로 처리합니다.\n\n`filter`로 빈 조각을 모두 제거하면 안 됩니다. `/users//orders/3`의 가운데 빈 조각까지 없어져 값이 없다는 것을 확인할 수 없습니다. `decodeURIComponent`는 변환할 수 없는 값에 오류를 던지므로 `try`와 `catch`로 처리합니다.",
      "`path.split(\"?\")[0]`은 물음표 앞부분입니다. 여기에 `.replace(/^\\/|\\/$/g, \"\")`를 이어 쓰면 맨 앞과 맨 끝의 `/`가 제거됩니다. 첫 `/`와 마지막 `/g` 사이에 쓴 것은 찾을 문자열의 형식을 나타내는 정규 표현식(regular expression)입니다. `^\\/`는 맨 앞의 `/`, `\\/$`는 맨 끝의 `/`, `|`는 \"또는\", `g`는 맞는 부분을 모두 바꾸라는 뜻입니다.\n\n콜론으로 시작하는 조각에서는 주소의 조각이 `\"\"`이면 `null`을 반환합니다. 변환은 `try { params[이름] = decodeURIComponent(값); } catch { return null; }`로 작성합니다.",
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
    title: "주소에 따라 상품 화면 표시하기",
    prompt: md`
해시 방식으로 화면을 바꾸는 상품 앱을 완성합니다. 주소의 해시를 읽어 \`<main id="view">\` 안에 알맞은 화면을 표시합니다. 메뉴의 두 링크 \`<a href="#/">\`와 \`<a href="#/products">\`는 HTML에 이미 있습니다.

| 해시 | \`#view\` 안의 제목(\`<h1>\`) | 제목 아래에 표시할 요소 |
| --- | --- | --- |
| \`#/\` 또는 해시가 없음 | \`첫 화면\` | 없음 |
| \`#/products\` | \`상품\` | 상품마다 링크 \`<a href="#/products/번호">상품의 이름</a>\` |
| \`#/products/번호\` | 상품의 이름 | 가격 \`<p class="price">9,000원</p>\` |
| 그 밖의 주소, 없는 상품의 번호 | \`찾을 수 없습니다\` | 없음 |

**규칙**

1. 해시가 바뀌면(\`hashchange\` 이벤트) 화면을 바꿉니다. 페이지를 처음 열거나 새로고침했을 때도 현재 해시에 맞는 화면을 표시합니다.
2. \`document.title\`은 항상 \`<h1>\`의 텍스트와 같습니다.
3. 메뉴에서 현재 화면의 링크에만 \`aria-current="page"\`를 지정합니다. 상품 하나를 표시할 때는 \`상품\` 링크에 지정합니다. \`#/about\`처럼 없는 주소에서는 두 링크 모두에서 이 속성을 제거합니다.
4. 이전 화면의 요소는 남기지 않습니다.

**예**: 메뉴의 \`상품\`을 누르고 \`접시\`를 누르면 해시는 \`#/products/2\`가 됩니다. 제목과 \`document.title\`은 \`접시\`, 가격은 \`12,000원\`입니다.

시작 코드의 \`el(tag, text, attributes)\`는 텍스트와 속성을 지정한 새 요소를 반환하는 함수입니다. 예를 들어 \`el("a", "접시", { href: "#/products/2" })\`는 2번 상품의 링크를 만듭니다. \`location.hash\`는 현재 주소의 해시이며 \`#\`을 포함한 문자열입니다. 해시가 없으면 빈 문자열이므로, 시작 코드는 이때 \`path\`에 \`"/"\`를 저장합니다.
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
  // "#/products/2" → "/products/2"
  const path = location.hash.slice(1) || "/";
  // TODO: path에 맞는 제목과 요소를 표시하고, document.title과 메뉴의
  // aria-current를 바꿉니다.
  view.replaceChildren(el("h1", "첫 화면"));
}

// TODO: 해시가 바뀔 때도 render를 호출합니다. 아래 줄은
// 처음 열 때의 호출입니다.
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

test("해시가 없으면 첫 화면을 표시한다", () => {
  equal(now(), ["첫 화면", "첫 화면"], "[h1, document.title]입니다.");
  equal(current(), ["page", null], "메뉴 링크의 aria-current입니다.");
});

test("메뉴의 상품을 누르면 상품 목록을 표시한다", async () => {
  await click('nav a[href="#/products"]');
  await wait(30);
  equal(now(), ["상품", "상품"]);
  equal($$("#view a").map((a) => [text(a), a.getAttribute("href")]), [["머그컵", "#/products/1"], ["접시", "#/products/2"]], "상품 링크의 [텍스트, href]입니다.");
  equal(current(), [null, "page"]);
});

test("상품 링크를 누르면 이름과 가격을 표시한다", async () => {
  await go("#/products");
  await click('#view a[href="#/products/2"]');
  await wait(30);
  equal([...now(), text("#view .price")], ["접시", "접시", "12,000원"], "[h1, document.title, 가격]입니다.");
  equal(current(), [null, "page"], "상품 하나를 표시할 때 메뉴 링크의 aria-current입니다.");
});

test("새로고침해도 같은 화면을 표시한다", async () => {
  await go("#/products/1");
  await reload();
  equal(now(), ["머그컵", "머그컵"], "#/products/1에서 새로고침한 뒤입니다.");
});

test("없는 주소와 없는 상품의 번호", async () => {
  await go("#/about");
  equal(now(), ["찾을 수 없습니다", "찾을 수 없습니다"], "해시가 #/about인 경우입니다.");
  equal(current(), [null, null], "해시가 #/about일 때 메뉴 링크의 aria-current입니다.");
  await go("#/products/99");
  equal(text("#view h1"), "찾을 수 없습니다", "해시가 #/products/99인 경우입니다.");
});

test("이전 화면의 요소가 남지 않는다", async () => {
  await go("#/products/1");
  await go("#/");
  equal([$$("#view h1").length, $$("#view .price").length], [1, 0], "첫 화면으로 돌아온 뒤 [h1의 수, 가격의 수]입니다.");
});
`,
    hints: [
      "주소에서 화면을 정하는 코드와 화면에 표시하는 코드를 나눕니다. 먼저 경로를 전달받아 제목, 제목 아래의 요소 배열, 현재 메뉴의 `href`를 객체 하나로 반환하는 함수를 만듭니다. 예를 들어 경로가 `/`이면 `{ title: \"첫 화면\", rest: [], menu: \"#/\" }`를 반환합니다. `render`는 이 함수의 결과를 화면, `document.title`, 메뉴에 반영합니다. 이렇게 나누면 `document.title`을 바꾸는 코드를 한 번만 작성합니다.",
      "경로는 `const [, section, id] = path.split(\"/\");`로 나눕니다. 경로가 `/`이면 `section`은 빈 문자열이고, `/products`이면 `id`는 `undefined`입니다. 주소의 번호는 문자열이므로 `products.find((p) => p.id === Number(id))`로 찾습니다. 찾은 상품이 없으면 `찾을 수 없습니다` 화면을 반환합니다.\n\n가격에 쉼표를 넣으려면 `price.toLocaleString(\"ko-KR\")`을 사용합니다. 9000이 `9,000`으로 바뀝니다.",
      "`view.replaceChildren(el(\"h1\", title), ...rest);`는 이전 요소를 모두 제거하고 제목과 배열 `rest`의 요소를 추가합니다. 이어서 `document.title = title;`을 실행합니다.\n\n메뉴는 `document.querySelectorAll(\"nav a\")`의 링크를 반복하며 `link.getAttribute(\"href\")`를 현재 메뉴의 `href`와 비교합니다. `link.href`는 `#/products`가 아니라 페이지의 주소까지 포함한 전체 주소를 반환하므로 비교에 사용하지 않습니다. 현재 메뉴이면 `setAttribute(\"aria-current\", \"page\")`, 아니면 `removeAttribute(\"aria-current\")`를 호출합니다. 마지막으로 `window.addEventListener(\"hashchange\", render);`를 추가합니다. `hashchange`는 요소가 아니라 브라우저 창을 나타내는 `window`에서 발생합니다.",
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
