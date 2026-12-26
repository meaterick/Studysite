import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "주문 요청의 출처와 권한 확인하기",
    prompt: md`
주문을 조회하고 삭제하는 서버의 함수 \`handle(request)\`를 완성합니다. 요청의 출처, 로그인 여부, 주문의 주인을 차례로 확인하고, 허용할 수 없는 요청은 알맞은 상태 코드로 거절합니다.

**전달받는 값**: \`request\`는 다음 네 속성이 있는 객체입니다.

- \`method\`: 요청의 메서드입니다. 예: \`"GET"\`, \`"DELETE"\`
- \`path\`: 요청한 주소의 경로입니다. 예: \`"/orders/1"\`
- \`origin\`: \`Origin\` 헤더의 값입니다. 헤더가 없으면 \`undefined\`입니다.
- \`user\`: 세션에서 찾은 사용자 \`{ id, role }\`입니다. 로그인하지 않았으면 \`null\`입니다.

주문 자료 \`orders\`는 시작 코드에 있습니다. 주문마다 주문 번호 \`id\`, 주인의 사용자 번호 \`userId\`, 상품 이름 \`item\`, 발송 여부 \`shipped\`가 있습니다.

**반환하는 값**: \`{ status }\` 또는 \`{ status, order }\`입니다. \`status\`는 상태 코드입니다.

**규칙**: 1번부터 차례로 확인하고, 해당하는 규칙이 있으면 바로 반환합니다.

1. 메서드가 \`GET\`이 아닌데 \`origin\`이 \`https://shop.example\`과 똑같지 않으면 403입니다.
2. 로그인하지 않았으면 401입니다.
3. 경로가 \`/orders/번호\` 형식이 아니면 404입니다. 번호에는 숫자만 쓸 수 있습니다.
4. 주문이 없거나 **다른 사용자의 주문이면** 404입니다. 두 경우에 똑같이 응답해, 다른 사용자의 주문이 있다는 사실을 알리지 않습니다. 단, \`role\`이 \`"admin"\`인 관리자에게는 주문이 없을 때만 404입니다.
5. \`GET\`이면 200과 그 주문을 반환합니다.
6. \`DELETE\`이면 다음 순서로 처리합니다. 관리자가 **다른 사용자의 주문을** 삭제하려는 요청은 403입니다. 이미 발송한 주문(\`shipped\`가 \`true\`)은 409입니다. 나머지는 \`orders\`에서 삭제하고 204(처리했고 본문이 없음)를 반환합니다.
7. 그 밖의 메서드는 405입니다.

**예**: 7번 사용자가 \`origin\`을 \`https://shop.example\`로 보낸 결과입니다.

| 요청 | 결과 | 적용한 규칙 |
| --- | --- | --- |
| \`GET /orders/1\` | \`{ status: 200, order: { id: 1, … } }\` | 5번 |
| \`GET /orders/3\` | \`{ status: 404 }\` | 4번. 8번 사용자의 주문 |
| \`DELETE /orders/2\` | \`{ status: 409 }\` | 6번. 이미 발송한 주문 |
| \`DELETE /orders/1\` | \`{ status: 204 }\` | 6번 |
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
  // TODO: 규칙 1번부터 차례로 확인합니다. 지금은 누구나 모든 주문을
  // 조회하고 삭제할 수 있습니다.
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

test("자기 주문을 조회한다", () => {
  equal(call("GET", "/orders/1", user7), { status: 200, order: { id: 1, userId: 7, item: "머그컵", shipped: false } });
  equal(status("GET", "/orders/1", user7, undefined), 200, "GET은 origin이 없어도 됩니다.");
  equal(handle({ method: "GET", path: "/orders/1", user: user7, origin: "https://other.example" }).status, 200, "GET은 출처를 확인하지 않습니다.");
});

test("다른 사용자의 주문과 없는 주문에 똑같이 응답한다", () => {
  equal([call("GET", "/orders/3", user7), call("GET", "/orders/99", user7)], [{ status: 404 }, { status: 404 }], "[다른 사용자의 주문, 없는 주문]을 조회한 결과입니다.");
  equal(status("DELETE", "/orders/3", user7), 404, "다른 사용자의 주문을 삭제하려는 요청입니다.");
  equal(status("GET", "/orders/3", user8), 200, "삭제 요청을 거절한 뒤에도 주인은 주문을 조회할 수 있어야 합니다.");
});

test("로그인하지 않으면 401", () => {
  equal([status("GET", "/orders/1", null), status("DELETE", "/orders/1", null), status("GET", "/orders/99", null)], [401, 401, 401]);
});

test("다른 출처에서 시작된 변경 요청은 거절한다", () => {
  equal(status("DELETE", "/orders/1", user7, "https://event.example"), 403);
  equal(status("DELETE", "/orders/1", user7, "https://shop.example.evil.com"), 403, "앞부분만 같은 다른 출처입니다.");
  equal(handle({ method: "DELETE", path: "/orders/1", user: user7 }).status, 403, "origin이 없는 DELETE 요청입니다.");
  equal(status("POST", "/orders/1", null, "https://event.example"), 403, "로그인 여부보다 출처를 먼저 확인합니다.");
  equal(status("GET", "/orders/1", user7), 200, "요청을 거절한 뒤에도 주문이 남아 있어야 합니다.");
});

test("경로가 정해진 형식이 아니면 404", () => {
  equal(["/orders/", "/orders/1/items", "/orders/abc", "/orders/1e0", "/users/1", "/orders/%31"].map((path) => status("GET", path, user7)), [404, 404, 404, 404, 404, 404]);
});

test("발송하지 않은 자기 주문만 삭제한다", () => {
  equal(status("DELETE", "/orders/2", user7), 409, "이미 발송한 주문입니다.");
  equal(status("GET", "/orders/2", user7), 200, "409로 응답했으면 주문이 남아 있어야 합니다.");
  equal(call("DELETE", "/orders/1", user7), { status: 204 });
  equal(status("GET", "/orders/1", user7), 404, "삭제한 주문을 다시 조회한 결과입니다.");
});

test("관리자는 다른 사용자의 주문을 조회만 할 수 있다", () => {
  equal(status("GET", "/orders/3", admin), 200);
  equal(status("DELETE", "/orders/3", admin), 403);
  equal(status("GET", "/orders/3", user8), 200, "관리자의 삭제 요청을 거절한 뒤에도 주문이 남아 있어야 합니다.");
});

test("그 밖의 메서드는 405", () => {
  equal(status("PUT", "/orders/1", user7), 405);
  equal(status("PUT", "/orders/3", user7), 404, "다른 사용자의 주문이면 메서드를 확인하기 전에 404를 반환합니다.");
});
`,
    hints: [
      "규칙마다 `if` 문을 하나씩 순서대로 작성하고, 조건에 해당하면 바로 `return`합니다. 먼저 규칙 1번을 작성합니다. `method`가 `\"GET\"`이 아니고 `origin`이 `\"https://shop.example\"`과 다르면 `{ status: 403 }`을 반환합니다. 다음은 `user`가 없는지 확인하는 규칙 2번입니다. 주문을 삭제하는 코드는 모든 확인이 끝난 뒤에 둡니다.",
      "시작 코드처럼 `Number`로만 번호를 읽으면 잘못된 경로가 통과합니다. `Number(\"1e0\")`은 1이고 `Number(\"\")`은 0이기 때문입니다. 경로는 문자열의 형식을 나타내는 정규 표현식 `/^\\/orders\\/(\\d+)$/`로 확인합니다. `^`는 문자열의 처음, `$`는 끝, `\\/`는 `/` 문자, `\\d+`는 숫자 한 개 이상을 뜻합니다. `/^\\/orders\\/(\\d+)$/.exec(path)`는 형식이 맞지 않으면 `null`을 반환합니다. 맞으면 배열을 반환하며, 그 배열의 `[1]`이 괄호 안의 번호입니다. 이 번호는 문자열이므로 `Number`로 바꾼 뒤 주문의 `id`와 비교합니다.",
      "주문을 찾은 뒤 주인인지를 변수에 저장합니다.\n\n`const mine = order?.userId === user.id;`\n\n`order?.userId`는 `order`가 `undefined`일 때 오류를 내지 않고 `undefined`가 됩니다. 규칙 4번은 다음과 같습니다. 주문이 없거나, 주인도 관리자도 아니면 404를 반환합니다.\n\n`if (!order || !(mine || user.role === \"admin\")) return { status: 404 };`\n\n그다음 메서드에 따라 처리합니다. `DELETE`에서는 `if (!mine) return { status: 403 };`을 `shipped`보다 먼저 확인합니다.",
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
    title: "서버가 확인한 값만 주문에 저장하기",
    prompt: md`
주문 요청을 받아 새 주문을 만드는 서버의 함수 \`createOrder(body, user, products)\`를 완성합니다. 요청의 본문은 보내는 사람이 마음대로 바꿀 수 있으므로, 값을 확인한 뒤 필요한 것만 사용합니다.

**전달받는 값**

- \`body\`: 요청의 본문입니다. 정상 주문이면 \`{ productId, count, memo }\`이지만, 다른 값이 올 수도 있습니다.
- \`user\`: 세션에서 찾은 사용자입니다. 사용자 번호는 \`user.id\`입니다.
- \`products\`: 서버에 저장된 상품의 배열 \`[{ id, name, price, stock }]\`입니다. \`price\`는 가격, \`stock\`은 재고입니다. 이 배열은 변경하지 않습니다.

**반환하는 값**: 성공하면 \`{ status: 201, order }\`입니다. 201은 자료를 새로 만들었다는 상태 코드입니다. 실패하면 \`{ status: 400, field }\` 또는 \`{ status: 409 }\`입니다. 400은 요청의 값이 잘못되었다는 상태 코드이고, \`field\`는 잘못된 값의 이름입니다.

**확인하는 순서**: 위에서부터 확인하고, 해당하면 바로 반환합니다.

| 순서 | 조건 | 반환하는 값 |
| --- | --- | --- |
| 1 | \`body\`가 객체가 아니다(\`null\`, 배열, 문자열 등) | \`{ status: 400, field: "body" }\` |
| 2 | \`id\`가 \`productId\`와 같은 상품이 없다. 자료형까지 같아야 한다 | \`{ status: 400, field: "productId" }\` |
| 3 | \`count\`가 1 이상의 정수가 아니다 | \`{ status: 400, field: "count" }\` |
| 4 | \`count\`가 재고 \`stock\`보다 많다 | \`{ status: 409 }\` |

**주문의 내용**: \`order\`에는 다음 다섯 속성만 저장합니다. \`body\`에 다른 속성이 있어도 저장하지 않습니다.

1. \`userId\`: \`user.id\`입니다. \`body.userId\`는 사용하지 않습니다.
2. \`productId\`: 상품의 번호입니다.
3. \`count\`: 주문한 수량입니다.
4. \`total\`: **서버에 저장된 가격**에 수량을 곱한 값입니다. \`body.price\`와 \`body.total\`은 사용하지 않습니다.
5. \`memo\`: 앞뒤 공백을 없앤 뒤 앞에서부터 100자까지만 저장합니다. 값이 없거나 문자열이 아니면 빈 문자열 \`""\`입니다.

**예**: 7번 사용자가 \`{ productId: 1, count: 2, price: 1 }\`을 보냈고 서버의 가격이 9,000원이면, \`order\`는 \`{ userId: 7, productId: 1, count: 2, total: 18000, memo: "" }\`입니다.
`,
    starter: js`
const products = [
  { id: 1, name: "머그컵", price: 9000, stock: 5 },
  { id: 2, name: "접시", price: 12000, stock: 2 },
];

function createOrder(body, user, products) {
  // TODO: 받은 값을 확인하고 필요한 속성만 저장합니다.
  // 지금은 body의 속성을 모두 저장합니다.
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

test("가격과 사용자 번호는 서버의 값을 사용한다", () => {
  const { order: made } = order({ productId: 2, count: 1, price: 1, total: 1, userId: 8 });
  equal([made?.total, made?.userId], [12000, 7], "price: 1, total: 1, userId: 8을 보낸 주문의 [합계, 사용자 번호]입니다.");
});

test("정해진 다섯 속성만 저장한다", () => {
  equal(Object.keys(order({ productId: 1, count: 1, status: "paid", role: "admin" }).order ?? {}).sort(), ["count", "memo", "productId", "total", "userId"], "주문에 저장된 속성의 이름입니다.");
});

test("메모: 없으면 빈 문자열, 길면 100자까지만 저장한다", () => {
  const memo = (value) => order({ productId: 1, count: 1, memo: value }).order?.memo;
  equal([memo(undefined), memo(3), memo({ a: 1 }), memo("  ")], ["", "", "", ""]);
  equal(memo("가".repeat(150)).length, 100, "150자를 보냈을 때 저장된 메모의 길이입니다.");
  equal(memo("<b>메모</b>"), "<b>메모</b>", "태그는 입력한 그대로 저장하고, 화면에 표시할 때 이스케이프합니다.");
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
  equal(order({ productId: 2, count: 2 }).status, 201, "재고와 같은 수량입니다.");
});
`,
    hints: [
      "표의 순서대로 `if` 문을 작성하고, 조건에 해당하면 바로 반환합니다. 먼저 `body`가 객체인지 확인합니다. 모든 확인을 통과하면 마지막에 `order`를 만듭니다. 이때 `...body`를 쓰지 않고 다섯 속성을 하나씩 작성합니다. 그러면 `body`에 있던 다른 속성은 저장되지 않습니다.",
      "`typeof null`과 `typeof []`는 모두 `\"object\"`입니다. 그래서 `body`가 객체인지 확인하려면 `typeof`, `null`, 배열의 세 가지를 모두 확인합니다. 배열인지는 `Array.isArray(body)`로 확인합니다. 수량은 `Number.isInteger(count)`로 확인합니다. 이 함수는 값이 정수일 때만 `true`를 반환하므로 문자열, `NaN`, `Infinity`, 1.5는 모두 `false`입니다.",
      "첫 확인은 다음과 같습니다.\n\n`if (typeof body !== \"object\" || body === null || Array.isArray(body))`\n\n상품은 `products.find((p) => p.id === body.productId)`로 찾습니다. 메모는 다음 식으로 만듭니다. `조건 ? 값1 : 값2`는 조건이 참이면 값1, 거짓이면 값2가 되는 식입니다. `trim()`은 앞뒤 공백을 없애고, `slice(0, 100)`은 앞의 100자만 추출합니다.\n\n`typeof body.memo === \"string\" ? body.memo.trim().slice(0, 100) : \"\"`",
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
