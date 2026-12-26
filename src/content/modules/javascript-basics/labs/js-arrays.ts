import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "상품 목록 거르고 정렬하기",
    prompt: md`
상품 목록에서 화면에 표시할 상품의 이름만 가격순으로 반환하는 함수 \`listNames(products, max)\`를 완성합니다.

**전달받는 값**

- \`products\`: 상품 객체를 저장한 배열입니다. 상품마다 이름(\`name\`), 가격(\`price\`), 재고 수량(\`stock\`)이 있습니다.
- \`max\`: 표시할 상품의 최고 가격입니다.

**반환하는 값**: 상품 이름을 저장한 배열입니다. 조건에 맞는 상품이 없으면 빈 배열 \`[]\`입니다.

**규칙**

1. 재고가 1개 이상이고 가격이 \`max\` **이하**인 상품만 남깁니다.
2. 남은 상품을 **가격이 낮은 것부터** 정렬합니다.
3. 정렬한 순서대로 이름만 모아 반환합니다.
4. 원본 \`products\`의 순서를 변경하지 않습니다. 다른 화면에서도 같은 배열을 사용하기 때문입니다.

시작 코드의 \`products\`로 \`listNames(products, 20000)\`을 호출하면 \`["숟가락", "머그컵"]\`을 반환합니다. 주전자는 가격이 20000원보다 높고 접시는 재고가 없으므로 제외합니다.
`,
    starter: js`
const products = [
  { name: "주전자", price: 32000, stock: 2 },
  { name: "머그컵", price: 12000, stock: 3 },
  { name: "접시", price: 8000, stock: 0 },
  { name: "숟가락", price: 3000, stock: 12 },
];

function listNames(products, max) {
  // TODO: 조건에 맞는 상품을 남기고, 가격순으로 정렬한 뒤, 이름만 모읍니다.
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

test("listNames: 재고가 있고 가격이 max 이하인 상품만 남긴다", () => {
  equal(listNames(shop(), 12000).toSorted(), ["머그컵", "숟가락", "컵받침"], "순서와 관계없이 남은 상품을 비교합니다.");
});

test("listNames: 가격이 낮은 상품부터 정렬한다", () => {
  equal(listNames(shop(), 50000), ["숟가락", "컵받침", "머그컵", "주전자"]);
});

test("listNames: 조건에 맞는 상품이 없으면 빈 배열을 반환한다", () => {
  equal(listNames(shop(), 1000), []);
  equal(listNames([], 1000), []);
});

test("listNames: 원본 배열의 순서를 변경하지 않는다", () => {
  const original = shop();
  listNames(original, 50000);
  equal(original.map((p) => p.name), ["주전자", "머그컵", "접시", "숟가락", "컵받침"], "함수를 호출한 뒤의 원본 배열입니다.");
});
`,
    hints: [
      "규칙의 순서대로 메서드를 하나씩 연결합니다. 먼저 `filter`로 두 조건에 모두 맞는 상품만 남깁니다. 그다음 `toSorted`로 정렬하고, 마지막에 `map`으로 이름만 모읍니다. 메서드를 하나 추가할 때마다 `console.log`로 결과를 출력하면 틀린 단계를 찾기 쉽습니다.",
      "정렬은 이름만 모으기 **전에** 해야 합니다. 이름만 남은 배열에는 비교할 가격이 없습니다. 비교 함수에서는 상품 객체가 아니라 `a.price`와 `b.price`를 뺍니다. `products.sort(…)`를 바로 호출하면 원본의 순서가 바뀌므로 `toSorted`를 사용합니다. `filter`가 만든 새 배열에 `sort`를 호출하는 것은 원본을 변경하지 않으므로 괜찮습니다.",
      "`return products` 뒤에 세 호출을 차례로 연결합니다. 첫째는 `.filter((p) => p.stock > 0 && p.price <= max)`입니다. 둘째는 `.toSorted((a, b) => a.price - b.price)`입니다. 셋째는 `.map((p) => p.name)`입니다.",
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
장바구니의 합계를 구하고, 모두 무료인지 확인하고, 가장 비싼 상품을 찾는 함수 세 개를 완성합니다.

**전달받는 값**: 세 함수는 모두 장바구니 배열 \`cart\`를 전달받습니다. 원소 하나는 \`{ name: "머그컵", price: 12000, count: 2 }\`와 같은 객체입니다. \`name\`은 상품 이름, \`price\`는 한 개의 가격, \`count\`는 수량입니다.

**반환하는 값과 규칙**

1. \`totalPrice(cart)\`: 원소마다 가격과 수량을 곱해 모두 더한 수를 반환합니다. 빈 배열이면 0입니다.
2. \`allFree(cart)\`: 모든 원소의 가격이 0이면 \`true\`, 아니면 \`false\`를 반환합니다. 빈 배열이면 \`true\`입니다.
3. \`mostExpensive(cart)\`: 한 개의 가격이 가장 높은 상품의 **이름**을 반환합니다. 가격이 같으면 배열에서 앞에 있는 상품을 선택합니다. 빈 배열이면 값이 없다는 뜻의 \`null\`을 반환합니다.

시작 코드의 \`cart\`를 전달한 결과는 다음과 같습니다.

| 호출 | 반환값 | 이유 |
| --- | --- | --- |
| \`totalPrice(cart)\` | \`56000\` | \`12000 * 2 + 32000 * 1\`의 값입니다 |
| \`allFree(cart)\` | \`false\` | 가격이 0이 아닌 상품이 있습니다 |
| \`mostExpensive(cart)\` | \`"주전자"\` | 32000이 12000보다 큽니다 |
`,
    starter: js`
const cart = [
  { name: "머그컵", price: 12000, count: 2 },
  { name: "주전자", price: 32000, count: 1 },
];

// TODO: reduce로 합계를 구합니다. 둘째 인자로 초깃값을 전달합니다.
function totalPrice(cart) {
  return 0;
}

// TODO: every로 모든 원소의 가격이 0인지 확인합니다.
function allFree(cart) {
  return false;
}

// TODO: 지금까지 찾은 가장 비싼 상품을 변수에 저장하고,
// 다음 상품과 가격을 비교합니다.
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

test("totalPrice: 빈 장바구니의 합계는 0이다", () => {
  equal(totalPrice([]), 0);
});

test("allFree: 모든 상품의 가격이 0일 때만 true를 반환한다", () => {
  equal(allFree([{ name: "견본", price: 0, count: 1 }, { name: "안내서", price: 0, count: 3 }]), true);
  equal(allFree([{ name: "견본", price: 0, count: 1 }, { name: "컵", price: 100, count: 1 }]), false);
  equal(allFree([]), true, "빈 장바구니입니다.");
});

test("mostExpensive: 가장 비싼 상품의 이름을 반환한다", () => {
  equal(mostExpensive([{ name: "컵", price: 12000, count: 9 }, { name: "솥", price: 32000, count: 1 }, { name: "종", price: 9000, count: 1 }]), "솥");
  equal(mostExpensive([{ name: "견본", price: 0, count: 1 }]), "견본", "가격이 0인 상품 하나만 있는 장바구니입니다.");
});

test("mostExpensive: 가격이 같으면 앞에 있는 상품을 선택한다", () => {
  equal(mostExpensive([{ name: "가", price: 500, count: 1 }, { name: "나", price: 900, count: 1 }, { name: "다", price: 900, count: 1 }]), "나");
});

test("mostExpensive: 빈 장바구니이면 null을 반환한다", () => {
  equal(mostExpensive([]), null);
});
`,
    hints: [
      "세 함수를 하나씩 완성합니다. 먼저 빈 배열일 때 반환할 값을 확인합니다. `totalPrice`는 0을 반환해야 하므로 `reduce`의 초깃값이 0입니다. `mostExpensive`는 `null`을 반환해야 하므로, 가장 비싼 상품을 저장할 변수에 처음에는 `null`을 대입합니다.",
      "`every`는 빈 배열에서 `true`를 반환하므로 빈 장바구니를 따로 처리하지 않아도 됩니다. 가장 비싼 상품을 찾을 때는 이름이 아니라 상품 객체 전체를 변수에 저장합니다. 이름만 저장하면 다음 상품과 가격을 비교할 수 없습니다. 가격이 같을 때 앞의 상품을 유지하려면 `>=`가 아니라 `>`로 비교합니다.",
      "`totalPrice`는 `cart.reduce((sum, item) => sum + item.price * item.count, 0)`을 반환합니다. `allFree`는 `cart.every((item) => item.price === 0)`을 반환합니다. `mostExpensive`는 `let best = null;`을 선언하고 `for (const item of cart)`로 상품을 하나씩 읽습니다. 반복할 때마다 `if (best === null || item.price > best.price) best = item;`을 실행합니다. 반복이 끝나면 `best`가 `null`일 때는 `null`을, 아니면 `best.name`을 반환합니다.",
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
