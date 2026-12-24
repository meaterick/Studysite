import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "주문 한 줄 만들기",
    prompt: md`
상품 이름, 가격, 수량을 받아 주문서에 넣을 글을 만듭니다.

- \`orderLine("머그컵", 12000, 3)\`은 \`"머그컵 3개 36,000원"\`을 돌려줍니다.
- 금액은 가격과 수량을 곱한 값이고, 세 자리마다 쉼표를 넣습니다.
- \`return\` 뒤에 템플릿 문자열을 씁니다. 글자와 빈칸이 정확히 같아야 합니다.
`,
    starter: js`
function orderLine(name, price, count) {
  const total = 0;  // TODO: 금액을 계산합니다.

  return "";        // TODO: 템플릿 문자열로 글을 만듭니다.
}

console.log(orderLine("머그컵", 12000, 3));
`,
    tests: js`
test("orderLine: 본문의 예", () => {
  equal(orderLine("머그컵", 12000, 3), "머그컵 3개 36,000원");
});

test("orderLine: 다른 상품과 수량", () => {
  equal(orderLine("접시", 8500, 1), "접시 1개 8,500원");
});

test("orderLine: 천 원보다 작으면 쉼표가 없다", () => {
  equal(orderLine("스티커", 300, 2), "스티커 2개 600원");
});

test("orderLine: 백만 원이 넘으면 쉼표가 두 개다", () => {
  equal(orderLine("책상", 450000, 3), "책상 3개 1,350,000원");
});
`,
    hints: [
      "금액을 먼저 계산해 `total`에 넣고, 그다음 글을 만듭니다. 한 줄에 다 쓰지 않아도 됩니다.",
      "쉼표는 직접 넣지 않습니다. 수의 `toLocaleString(\"ko-KR\")`이 쉼표가 든 글을 돌려줍니다. 템플릿 문자열은 따옴표가 아니라 백틱으로 감쌉니다.",
      "`return` 뒤는 `` `${name} ${count}개 ${total.toLocaleString(\"ko-KR\")}원` ``입니다.",
    ],
    solution: js`
function orderLine(name, price, count) {
  const total = price * count;

  return \`\${name} \${count}개 \${total.toLocaleString("ko-KR")}원\`;
}

console.log(orderLine("머그컵", 12000, 3));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "입력 칸의 값으로 합계 구하기",
    prompt: md`
결제할 금액을 계산합니다. \`price\`, \`count\`, \`shipping\`은 입력 칸에서 읽었으므로 **모두 문자열**입니다.

- 결과는 \`가격 × 수량 + 배송비 - 쿠폰\`이고 자료형은 수입니다.
- \`coupon\`은 수이거나, 쿠폰이 없으면 \`undefined\` 또는 \`null\`입니다. 없으면 0으로 계산합니다.
- 배송비 칸을 비워 두면(\`""\`) 0원입니다.

지금 코드는 \`"12000"\`, \`"2"\`, \`"3000"\`에서 \`240003000\`을 돌려줍니다.
`,
    starter: js`
function payment(price, count, shipping, coupon) {
  // TODO: 문자열을 수로 바꾸고, 쿠폰이 없는 경우를 처리합니다.
  return price * count + shipping;
}

console.log(payment("12000", "2", "3000", 1000));
`,
    tests: js`
test("payment: 문자열로 받은 값을 더한다", () => {
  equal(payment("12000", "2", "3000", 0), 27000);
});

test("payment: 쿠폰을 뺀다", () => {
  equal(payment("12000", "2", "3000", 1000), 26000);
});

test("payment: 쿠폰이 없으면 0으로 계산한다", () => {
  equal(payment("5000", "1", "2500", undefined), 7500, "coupon이 undefined일 때입니다.");
  equal(payment("5000", "1", "2500", null), 7500, "coupon이 null일 때입니다.");
});

test("payment: 배송비 칸이 비어 있으면 0원이다", () => {
  equal(payment("5000", "3", "", 500), 14500);
});
`,
    hints: [
      "먼저 `price * count`와 `shipping`의 자료형을 각각 생각합니다. 곱셈의 결과는 수인데 배송비는 아직 문자열입니다.",
      "빼기는 문자열을 수로 바꾸지만 `undefined`는 NaN으로 만듭니다. 쿠폰은 계산하기 전에 대신할 값을 정해야 합니다.",
      "`return Number(price) * Number(count) + Number(shipping) - (coupon ?? 0);`입니다. `??`를 다른 연산자와 함께 쓸 때는 괄호로 묶습니다.",
    ],
    solution: js`
function payment(price, count, shipping, coupon) {
  return Number(price) * Number(count) + Number(shipping) - (coupon ?? 0);
}

console.log(payment("12000", "2", "3000", 1000));
`,
  },
]);
