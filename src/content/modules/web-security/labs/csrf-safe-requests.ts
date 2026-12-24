import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "주문 API의 문지기",
    prompt: md`
주문을 다루는 서버의 \`handle(request)\`를 완성합니다. \`request\`는 \`{ method, path, origin, user }\`입니다. \`user\`는 세션에서 찾은 사용자 \`{ id, role }\`이고, 로그인하지 않았으면 \`null\`입니다. 주문 자료 \`orders\`는 이미 있습니다.

결과는 \`{ status }\`이거나 \`{ status, order }\`입니다. **위에서부터** 차례로 확인합니다.

1. 메서드가 \`GET\`이 아닌데 \`origin\`이 \`https://shop.example\`이 아니면 403입니다.
2. 로그인하지 않았으면 401입니다.
3. 주소가 \`/orders/번호\`가 아니면 404입니다. 번호는 숫자만 됩니다.
4. 주문이 없거나, **남의 주문이면** 404입니다. 남의 주문이 있다는 것도 알리지 않습니다. 단, \`role\`이 \`"admin"\`인 사용자는 모든 주문을 볼 수 있습니다.
5. \`GET\`이면 200과 그 주문을 돌려줍니다.
6. \`DELETE\`이면 이미 보낸 주문(\`shipped\`가 참)은 409, 아니면 지우고 204입니다. 관리자도 **남의 주문을 지울 수는 없습니다.** 이때는 403입니다.
7. 그 밖의 메서드는 405입니다.
`,
    starter: js`
let orders = [
  { id: 1, userId: 7, item: "머그컵", shipped: false },
  { id: 2, userId: 7, item: "접시", shipped: true },
  { id: 3, userId: 8, item: "그릇", shipped: false },
];

function handle({ method, path, origin, user }) {
  const id = Number(path.split("/")[2]);
  const order = orders.find((o) => o.id === id);
  // TODO: 순서대로 확인합니다. 지금은 아무나 모든 주문을 보고 지울 수 있습니다.
  if (method === "DELETE") {
    orders = orders.filter((o) => o !== order);
    return { status: 204 };
  }
  return { status: 200, order };
}

const minji = { id: 7, role: "user" };
console.log(handle({ method: "GET", path: "/orders/1", user: minji }));
console.log(handle({ method: "GET", path: "/orders/3", user: minji }));
`,
    tests: js`
const SHOP = "https://shop.example";
const user7 = { id: 7, role: "user" };
const user8 = { id: 8, role: "user" };
const admin = { id: 1, role: "admin" };
const call = (method, path, user, origin = SHOP) => handle({ method, path, user, origin });
const status = (...args) => call(...args).status;

test("내 주문을 본다", () => {
  equal(call("GET", "/orders/1", user7), { status: 200, order: { id: 1, userId: 7, item: "머그컵", shipped: false } });
  equal(status("GET", "/orders/1", user7, undefined), 200, "GET은 origin이 없어도 됩니다.");
  equal(handle({ method: "GET", path: "/orders/1", user: user7, origin: "https://other.example" }).status, 200, "GET은 출처를 확인하지 않습니다.");
});

test("남의 주문과 없는 주문은 구별되지 않는다", () => {
  equal([call("GET", "/orders/3", user7), call("GET", "/orders/99", user7)], [{ status: 404 }, { status: 404 }], "[남의 주문, 없는 주문]입니다.");
  equal(status("DELETE", "/orders/3", user7), 404, "남의 주문을 지우려 한 경우입니다.");
  equal(status("GET", "/orders/3", user8), 200, "지우려 한 뒤에도 주인은 볼 수 있어야 합니다.");
});

test("로그인하지 않으면 401", () => {
  equal([status("GET", "/orders/1", null), status("DELETE", "/orders/1", null), status("GET", "/orders/99", null)], [401, 401, 401]);
});

test("다른 출처가 시킨 바꾸는 요청은 막는다", () => {
  equal(status("DELETE", "/orders/1", user7, "https://event.example"), 403);
  equal(status("DELETE", "/orders/1", user7, "https://shop.example.evil.com"), 403, "비슷한 출처입니다.");
  equal(handle({ method: "DELETE", path: "/orders/1", user: user7 }).status, 403, "origin이 없는 DELETE입니다.");
  equal(status("POST", "/orders/1", null, "https://event.example"), 403, "로그인보다 출처를 먼저 확인합니다.");
  equal(status("GET", "/orders/1", user7), 200, "막은 뒤에도 주문이 남아 있어야 합니다.");
});

test("주소가 이상하면 404", () => {
  equal(["/orders/", "/orders/1/items", "/orders/abc", "/orders/1e0", "/users/1", "/orders/%31"].map((path) => status("GET", path, user7)), [404, 404, 404, 404, 404, 404]);
});

test("지울 수 있을 때만 지운다", () => {
  equal(status("DELETE", "/orders/2", user7), 409, "이미 보낸 주문입니다.");
  equal(status("GET", "/orders/2", user7), 200, "409를 답했으면 주문이 남아 있어야 합니다.");
  equal(call("DELETE", "/orders/1", user7), { status: 204 });
  equal(status("GET", "/orders/1", user7), 404, "지운 주문입니다.");
});

test("관리자는 볼 수만 있다", () => {
  equal(status("GET", "/orders/3", admin), 200);
  equal(status("DELETE", "/orders/3", admin), 403);
  equal(status("GET", "/orders/3", user8), 200, "관리자가 지우려 한 뒤에도 남아 있어야 합니다.");
});

test("그 밖의 메서드는 405", () => {
  equal(status("PUT", "/orders/1", user7), 405);
  equal(status("PUT", "/orders/3", user7), 404, "남의 주문이면 메서드보다 먼저 404입니다.");
});
`,
    hints: [
      "번호 하나에 `if` 하나씩, 통과하지 못하면 바로 `return`합니다. 순서가 곧 규칙입니다. 자료를 바꾸는 코드는 모든 확인을 지난 뒤에 둡니다.",
      "주소는 `/^\\/orders\\/(\\d+)$/`로 확인합니다. `Number(\"1e0\")`은 1이고 `Number(\"\")`은 0이라 `Number`만으로는 걸러지지 않습니다. 주인인지(`mine`)와 볼 수 있는지(`mine || admin`)를 변수로 나누어 둡니다.",
      "`const mine = order?.userId === user.id; if (!order || !(mine || user.role === \"admin\")) return { status: 404 };`까지 온 뒤에 메서드를 나눕니다. `DELETE`에서는 `if (!mine) return { status: 403 };`을 먼저 봅니다.",
    ],
    solution: js`
let orders = [
  { id: 1, userId: 7, item: "머그컵", shipped: false },
  { id: 2, userId: 7, item: "접시", shipped: true },
  { id: 3, userId: 8, item: "그릇", shipped: false },
];

function handle({ method, path, origin, user }) {
  if (method !== "GET" && origin !== "https://shop.example") return { status: 403 };
  if (!user) return { status: 401 };

  const match = /^\/orders\/(\d+)$/.exec(path);
  if (!match) return { status: 404 };

  const order = orders.find((o) => o.id === Number(match[1]));
  const mine = order?.userId === user.id;
  if (!order || !(mine || user.role === "admin")) return { status: 404 };

  if (method === "GET") return { status: 200, order };
  if (method === "DELETE") {
    if (!mine) return { status: 403 };
    if (order.shipped) return { status: 409 };
    orders = orders.filter((o) => o !== order);
    return { status: 204 };
  }
  return { status: 405 };
}

const minji = { id: 7, role: "user" };
console.log(handle({ method: "GET", path: "/orders/1", user: minji }));
console.log(handle({ method: "GET", path: "/orders/3", user: minji }));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "믿을 수 있는 값만 저장하기",
    prompt: md`
주문을 받는 \`createOrder(body, user, products)\`를 완성합니다. \`body\`는 사용자가 보낸 값이라 무엇이든 들어 있을 수 있습니다. \`products\`는 서버의 상품 \`[{ id, name, price, stock }]\`입니다.

성공하면 \`{ status: 201, order }\`를 돌려줍니다. \`order\`의 칸은 정확히 \`{ userId, productId, count, total, memo }\`입니다.

- \`userId\`는 \`user.id\`입니다. \`body.userId\`는 보지 않습니다.
- \`total\`은 **서버의 가격**으로 계산합니다. \`body.price\`와 \`body.total\`은 보지 않습니다.
- \`memo\`는 앞뒤 빈칸을 없앤 글이고 100자까지만 남깁니다. 없거나 글이 아니면 \`""\`입니다.
- \`body\`에 다른 칸이 있어도 주문에 넣지 않습니다.

다음은 \`{ status: 400, field }\`를 돌려줍니다. 위에서부터 확인합니다.

| 조건 | \`field\` |
| --- | --- |
| \`body\`가 객체가 아니다(\`null\`, 배열, 글 등) | \`"body"\` |
| \`productId\`에 맞는 상품이 없다. 자료형까지 같아야 한다 | \`"productId"\` |
| \`count\`가 1 이상의 정수가 아니다 | \`"count"\` |

수량이 재고(\`stock\`)보다 많으면 \`{ status: 409 }\`입니다. \`products\`는 고치지 않습니다.
`,
    starter: js`
const products = [
  { id: 1, name: "머그컵", price: 9000, stock: 5 },
  { id: 2, name: "접시", price: 12000, stock: 2 },
];

function createOrder(body, user, products) {
  // TODO: 받은 값을 확인하고 필요한 칸만 고릅니다.
  return { status: 201, order: { userId: user.id, ...body } };
}

console.log(createOrder({ productId: 1, count: 2, price: 1 }, { id: 7 }, products));
`,
    tests: js`
const goods = Object.freeze([{ id: 1, name: "머그컵", price: 9000, stock: 5 }, { id: 2, name: "접시", price: 12000, stock: 2 }].map(Object.freeze));
const order = (body) => createOrder(body, { id: 7, role: "user" }, goods);

test("정상 주문", () => {
  equal(order({ productId: 1, count: 2, memo: " 문 앞에 놓아 주세요 " }), { status: 201, order: { userId: 7, productId: 1, count: 2, total: 18000, memo: "문 앞에 놓아 주세요" } });
});

test("가격과 사용자는 서버의 값을 쓴다", () => {
  const { order: made } = order({ productId: 2, count: 1, price: 1, total: 1, userId: 8 });
  equal([made?.total, made?.userId], [12000, 7], "price: 1, total: 1, userId: 8을 보낸 주문의 [합계, 사용자]입니다.");
});

test("모르는 칸은 넣지 않는다", () => {
  equal(Object.keys(order({ productId: 1, count: 1, status: "paid", role: "admin" }).order ?? {}).sort(), ["count", "memo", "productId", "total", "userId"], "주문에 들어 있는 칸입니다.");
});

test("메모: 없으면 빈 글, 길면 자른다", () => {
  const memo = (value) => order({ productId: 1, count: 1, memo: value }).order?.memo;
  equal([memo(undefined), memo(3), memo({ a: 1 }), memo("  ")], ["", "", "", ""]);
  equal(memo("가".repeat(150)).length, 100, "150자를 보낸 메모의 길이입니다.");
  equal(memo("<b>메모</b>"), "<b>메모</b>", "태그는 쓴 그대로 저장하고 보여 줄 때 처리합니다.");
});

test("body가 객체가 아니면 400", () => {
  for (const body of [null, undefined, "글", 3, [], [{ productId: 1 }]]) equal(order(body), { status: 400, field: "body" }, "body가 " + JSON.stringify(body) + "인 경우입니다.");
});

test("상품과 수량을 확인한다", () => {
  for (const productId of [99, "1", undefined, null]) equal(order({ productId, count: 1 }), { status: 400, field: "productId" }, "productId가 " + JSON.stringify(productId) + "인 경우입니다.");
  for (const count of [0, -1, 1.5, "2", NaN, Infinity, undefined]) equal(order({ productId: 1, count }), { status: 400, field: "count" }, "count가 " + String(count) + " (" + typeof count + ")인 경우입니다.");
});

test("재고보다 많으면 409", () => {
  equal(order({ productId: 2, count: 3 }), { status: 409 });
  equal(order({ productId: 2, count: 2 }).status, 201, "재고와 똑같은 수량입니다.");
});
`,
    hints: [
      "순서대로 확인하고 바로 돌려줍니다. 마지막에 `order`를 만들 때는 `...body`를 쓰지 말고 다섯 칸을 하나씩 적습니다. 적지 않은 칸은 들어갈 수 없습니다.",
      "`typeof null`은 `\"object\"`이고 배열도 그렇습니다. 객체인지는 세 가지를 함께 봅니다. 수량은 `Number.isInteger`로 확인하면 글과 `NaN`, `Infinity`가 모두 걸러집니다.",
      "`if (typeof body !== \"object\" || body === null || Array.isArray(body)) return { status: 400, field: \"body\" };`로 시작합니다. 메모는 `typeof body.memo === \"string\" ? body.memo.trim().slice(0, 100) : \"\"`입니다.",
    ],
    solution: js`
const products = [
  { id: 1, name: "머그컵", price: 9000, stock: 5 },
  { id: 2, name: "접시", price: 12000, stock: 2 },
];

function createOrder(body, user, products) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { status: 400, field: "body" };

  const product = products.find((p) => p.id === body.productId);
  if (!product) return { status: 400, field: "productId" };

  const { count } = body;
  if (!Number.isInteger(count) || count < 1) return { status: 400, field: "count" };
  if (count > product.stock) return { status: 409 };

  const memo = typeof body.memo === "string" ? body.memo.trim().slice(0, 100) : "";
  return { status: 201, order: { userId: user.id, productId: product.id, count, total: product.price * count, memo } };
}

console.log(createOrder({ productId: 1, count: 2, price: 1 }, { id: 7 }, products));
`,
  },
]);
