import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "주문 내용을 문자열로 만들기",
    prompt: md`
상품 이름, 가격, 수량을 전달받아 주문 내용을 나타내는 문자열을 만드는 함수 \`orderLine\`을 완성합니다.

- \`orderLine("머그컵", 12000, 3)\`의 결과는 \`"머그컵 3개 36,000원"\`이어야 합니다.
- 금액은 가격과 수량을 곱한 값이고, 세 자리마다 쉼표를 넣습니다. 쉼표는 본문의 \`toLocaleString("ko-KR")\`으로 넣습니다.
- 이름과 수량 사이, 수량과 금액 사이에 공백이 하나씩 있습니다. 문자와 공백이 예와 정확히 같아야 합니다.

\`TODO\`라고 적힌 두 곳을 수정합니다. \`total\`에는 금액을 계산하는 식을, \`return\` 뒤에는 템플릿 문자열을 적습니다.
`,
    starter: js`
function orderLine(name, price, count) {
  const total = 0;  // TODO: 가격과 수량을 곱합니다.

  return "";        // TODO: 템플릿 문자열을 적습니다.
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
      "두 단계로 나누어 작성합니다. 먼저 `price`와 `count`를 곱해 `total`에 저장하고, 그다음 `return` 뒤에 결과 문자열을 적습니다.",
      "쉼표는 `total.toLocaleString(\"ko-KR\")`이 자동으로 넣습니다. 템플릿 문자열은 따옴표가 아니라 백틱으로 감싸야 하며, 따옴표로 감싸면 `${name}`이라는 글자가 그대로 출력됩니다.",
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
    title: "입력 칸에서 읽은 문자열로 결제 금액 계산하기",
    prompt: md`
상품의 가격, 수량, 배송비, 쿠폰 금액을 전달받아 결제할 금액을 계산하는 함수 \`payment\`를 완성합니다.

- 결제 금액은 \`가격 × 수량 + 배송비 - 쿠폰\`이고, 결과의 자료형은 수(\`number\`)여야 합니다.
- \`price\`, \`count\`, \`shipping\`은 입력 칸에서 읽은 값이므로 **모두 문자열**입니다.
- \`shipping\`이 빈 문자열(\`""\`)이면 배송비는 0원입니다.
- \`coupon\`은 수입니다. 쿠폰이 없으면 \`undefined\`나 \`null\`이 전달되며, 이때는 0원으로 계산합니다.

지금 코드는 \`payment("12000", "2", "3000", 1000)\`의 결과가 \`"240003000"\`입니다. 곱한 결과 24000에 문자열 \`"3000"\`을 이어 붙였기 때문입니다. 올바른 결과는 \`26000\`입니다.
`,
    starter: js`
function payment(price, count, shipping, coupon) {
  // TODO: 문자열을 수로 변환하고, 쿠폰이 없는 경우를 처리합니다.
  return price * count + shipping;
}

console.log(payment("12000", "2", "3000", 1000));
`,
    tests: js`
test("payment: 문자열로 전달받은 값을 수로 계산한다", () => {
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
      "식의 각 부분이 어떤 자료형인지 먼저 확인합니다. `price * count`는 두 문자열을 수로 변환해 곱하므로 결과가 수입니다. `shipping`은 문자열이므로 `+`가 이어 붙이기로 동작합니다. `Number(shipping)`으로 변환합니다.",
      "쿠폰이 없을 때 `undefined`를 그대로 빼면 결과가 NaN이 됩니다. 계산하기 전에 본문의 `값 ?? 기본값`으로 `undefined`와 `null`을 0으로 대신합니다.",
      "`return Number(price) * Number(count) + Number(shipping) - (coupon ?? 0);`입니다. `??`를 다른 연산자와 함께 사용할 때는 먼저 계산되도록 괄호로 묶습니다.",
    ],
    solution: js`
function payment(price, count, shipping, coupon) {
  return Number(price) * Number(count) + Number(shipping) - (coupon ?? 0);
}

console.log(payment("12000", "2", "3000", 1000));
`,
  },
]);
