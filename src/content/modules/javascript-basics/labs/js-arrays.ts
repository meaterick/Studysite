import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "상품 목록 거르고 정렬하기",
    prompt: md`
\`listNames(products, max)\`는 상품 목록에서 화면에 보여 줄 이름만 돌려줍니다.

1. 재고(\`stock\`)가 1개 이상이고 가격(\`price\`)이 \`max\` **이하**인 상품만 남깁니다.
2. **싼 것부터** 늘어놓습니다.
3. 이름만 담은 배열을 돌려줍니다.

원본 \`products\`의 순서는 바뀌면 안 됩니다. 다른 화면에서도 같은 배열을 씁니다.
`,
    starter: js`
const products = [
  { name: "주전자", price: 32000, stock: 2 },
  { name: "머그컵", price: 12000, stock: 3 },
  { name: "접시", price: 8000, stock: 0 },
  { name: "숟가락", price: 3000, stock: 12 },
];

function listNames(products, max) {
  // TODO: 거르고, 정렬하고, 이름으로 바꿉니다.
  return [];
}

console.log(listNames(products, 20000));
`,
    tests: js`
const shop = () => [
  { name: "주전자", price: 32000, stock: 2 },
  { name: "머그컵", price: 12000, stock: 3 },
  { name: "접시", price: 8000, stock: 0 },
  { name: "숟가락", price: 3000, stock: 12 },
  { name: "컵받침", price: 9000, stock: 1 },
];

test("listNames: 재고가 있고 가격이 max 이하인 것만", () => {
  equal(listNames(shop(), 12000).toSorted(), ["머그컵", "숟가락", "컵받침"], "순서와 관계없이 남은 상품을 비교합니다.");
});

test("listNames: 싼 것부터 늘어놓는다", () => {
  equal(listNames(shop(), 50000), ["숟가락", "컵받침", "머그컵", "주전자"]);
});

test("listNames: 맞는 상품이 없으면 빈 배열", () => {
  equal(listNames(shop(), 1000), []);
  equal(listNames([], 1000), []);
});

test("listNames: 원본의 순서를 바꾸지 않는다", () => {
  const original = shop();
  listNames(original, 50000);
  equal(original.map((p) => p.name), ["주전자", "머그컵", "접시", "숟가락", "컵받침"], "부른 뒤의 원본입니다.");
});
`,
    hints: [
      "문제의 번호 순서대로 메서드를 하나씩 잇습니다. 한 단계씩 결과를 출력하면 어디가 틀렸는지 바로 보입니다.",
      "정렬은 가격을 비교하므로 이름으로 바꾸기 **전에** 해야 합니다. `sort`는 원본을 바꿀 수 있지만, `filter`가 만든 새 배열에 쓰면 원본은 그대로입니다.",
      "`return products.filter((p) => p.stock > 0 && p.price <= max).toSorted((a, b) => a.price - b.price).map((p) => p.name);`입니다.",
    ],
    solution: js`
const products = [
  { name: "주전자", price: 32000, stock: 2 },
  { name: "머그컵", price: 12000, stock: 3 },
  { name: "접시", price: 8000, stock: 0 },
  { name: "숟가락", price: 3000, stock: 12 },
];

function listNames(products, max) {
  return products
    .filter((p) => p.stock > 0 && p.price <= max)
    .toSorted((a, b) => a.price - b.price)
    .map((p) => p.name);
}

console.log(listNames(products, 20000));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "장바구니의 합계와 가장 비싼 상품",
    prompt: md`
장바구니의 항목은 \`{ name, price, count }\` 모양입니다. 함수 세 개를 만듭니다.

1. \`totalPrice(cart)\`: 가격과 수량을 곱해 모두 더한 값을 돌려줍니다. 비어 있으면 0입니다.
2. \`allFree(cart)\`: 모든 항목의 가격이 0이면 \`true\`를 돌려줍니다. 비어 있어도 \`true\`입니다.
3. \`mostExpensive(cart)\`: 가격이 가장 비싼 항목의 **이름**을 돌려줍니다. 가격이 같으면 앞에 있는 것을 고르고, 비어 있으면 \`null\`을 돌려줍니다.
`,
    starter: js`
const cart = [
  { name: "머그컵", price: 12000, count: 2 },
  { name: "주전자", price: 32000, count: 1 },
];

// TODO: reduce를 씁니다. 시작값을 잊지 않습니다.
function totalPrice(cart) {
  return 0;
}

// TODO: every를 씁니다.
function allFree(cart) {
  return false;
}

// TODO: 지금까지 가장 비싼 항목을 기억하며 하나씩 비교합니다.
function mostExpensive(cart) {
  return null;
}

console.log(totalPrice(cart), allFree(cart), mostExpensive(cart));
`,
    tests: js`
test("totalPrice: 가격과 수량을 곱해 더한다", () => {
  equal(totalPrice([{ name: "컵", price: 12000, count: 2 }, { name: "솥", price: 32000, count: 1 }]), 56000);
  equal(totalPrice([{ name: "컵", price: 500, count: 7 }]), 3500);
});

test("totalPrice: 빈 장바구니는 0", () => {
  equal(totalPrice([]), 0);
});

test("allFree: 모두 0원일 때만 true", () => {
  equal(allFree([{ name: "견본", price: 0, count: 1 }, { name: "안내서", price: 0, count: 3 }]), true);
  equal(allFree([{ name: "견본", price: 0, count: 1 }, { name: "컵", price: 100, count: 1 }]), false);
  equal(allFree([]), true, "빈 장바구니입니다.");
});

test("mostExpensive: 가장 비싼 항목의 이름", () => {
  equal(mostExpensive([{ name: "컵", price: 12000, count: 9 }, { name: "솥", price: 32000, count: 1 }, { name: "종", price: 9000, count: 1 }]), "솥");
  equal(mostExpensive([{ name: "견본", price: 0, count: 1 }]), "견본", "가격이 0인 항목 하나만 있습니다.");
});

test("mostExpensive: 가격이 같으면 앞의 것", () => {
  equal(mostExpensive([{ name: "가", price: 500, count: 1 }, { name: "나", price: 900, count: 1 }, { name: "다", price: 900, count: 1 }]), "나");
});

test("mostExpensive: 빈 장바구니는 null", () => {
  equal(mostExpensive([]), null);
});
`,
    hints: [
      "세 함수를 하나씩 완성합니다. 빈 배열에서 무엇을 돌려주어야 하는지 먼저 확인하면 시작값이 정해집니다.",
      "`every`는 빈 배열에서 `true`를 돌려주므로 따로 처리하지 않아도 됩니다. 가장 비싼 항목을 찾을 때는 이름이 아니라 항목 전체를 기억해야 가격을 비교할 수 있습니다.",
      "`cart.reduce((sum, item) => sum + item.price * item.count, 0)`과 `cart.every((item) => item.price === 0)`을 씁니다. 마지막 함수는 `let best = null;`에서 시작해 `if (best === null || item.price > best.price) best = item;`을 되풀이하고, 끝에서 `best`가 null인지 확인합니다.",
    ],
    solution: js`
const cart = [
  { name: "머그컵", price: 12000, count: 2 },
  { name: "주전자", price: 32000, count: 1 },
];

function totalPrice(cart) {
  return cart.reduce((sum, item) => sum + item.price * item.count, 0);
}

function allFree(cart) {
  return cart.every((item) => item.price === 0);
}

function mostExpensive(cart) {
  let best = null;
  for (const item of cart) {
    if (best === null || item.price > best.price) best = item;
  }
  return best === null ? null : best.name;
}

console.log(totalPrice(cart), allFree(cart), mostExpensive(cart));
`,
  },
]);
