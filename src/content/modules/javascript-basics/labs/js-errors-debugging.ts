import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "깨진 설정에도 멈추지 않는 화면",
    prompt: md`
브라우저에 저장해 둔 설정 글을 읽습니다. 글이 깨져 있어도 화면은 기본값으로 열려야 합니다.

\`readSettings(text)\`는 \`{ theme, fontSize }\` 객체를 돌려줍니다.

- \`text\`는 \`'{"theme":"dark","fontSize":18}'\` 같은 JSON 글입니다. 저장한 적이 없으면 \`null\`입니다.
- 기본값은 \`{ theme: "light", fontSize: 16 }\`입니다. 저장된 값에 없는 속성은 기본값으로 채웁니다.
- JSON으로 읽을 수 없거나, 읽은 결과가 객체가 아니면(\`5\`, \`"dark"\`, \`null\`, \`[1]\`) 기본값을 그대로 돌려줍니다.
- 이 함수는 **어떤 글을 받아도 오류를 던지지 않습니다.**
`,
    starter: js`
const DEFAULTS = { theme: "light", fontSize: 16 };

function readSettings(text) {
  // TODO: 읽지 못하는 글과 객체가 아닌 결과를 처리합니다.
  const saved = JSON.parse(text);
  return saved;
}

console.log(readSettings('{"theme":"dark","fontSize":18}'));
`,
    tests: js`
test("readSettings: 저장된 값을 읽는다", () => {
  equal(readSettings('{"theme":"dark","fontSize":18}'), { theme: "dark", fontSize: 18 });
});

test("readSettings: 없는 속성은 기본값으로 채운다", () => {
  equal(readSettings('{"theme":"dark"}'), { theme: "dark", fontSize: 16 });
  equal(readSettings("{}"), { theme: "light", fontSize: 16 });
});

test("readSettings: 깨진 글이면 기본값", () => {
  equal(readSettings("{ theme: dark"), { theme: "light", fontSize: 16 });
  equal(readSettings(""), { theme: "light", fontSize: 16 }, "빈 글입니다.");
});

test("readSettings: 저장한 적이 없으면 기본값", () => {
  equal(readSettings(null), { theme: "light", fontSize: 16 });
});

test("readSettings: 객체가 아닌 JSON이면 기본값", () => {
  equal(readSettings("5"), { theme: "light", fontSize: 16 }, "글이 5입니다.");
  equal(readSettings('"dark"'), { theme: "light", fontSize: 16 }, '글이 "dark"입니다.');
  equal(readSettings("null"), { theme: "light", fontSize: 16 }, "글이 null입니다.");
  equal(readSettings("[1]"), { theme: "light", fontSize: 16 }, "글이 [1]입니다.");
});

test("readSettings: 돌려받은 객체를 고쳐도 다음 결과는 그대로다", () => {
  readSettings(null).theme = "고침";
  equal(readSettings(null).theme, "light", "앞에서 돌려받은 객체를 고친 뒤 다시 불렀습니다.");
});
`,
    hints: [
      "오류가 날 수 있는 줄은 `JSON.parse` 하나입니다. 그 줄을 `try`로 감싸고, `catch`에서는 기본값을 돌려줍니다.",
      "`JSON.parse(\"5\")`는 오류 없이 5를 돌려줍니다. 읽은 결과의 자료형도 확인해야 합니다. `typeof null`과 `typeof [1]`은 모두 `\"object\"`이므로 따로 걸러야 합니다.",
      "`try` 안에서 읽은 다음 `if (saved === null || typeof saved !== \"object\" || Array.isArray(saved)) return { ...DEFAULTS };`로 거르고 `return { ...DEFAULTS, ...saved };`로 채웁니다. `catch`에서도 `{ ...DEFAULTS }`를 돌려줍니다.",
    ],
    solution: js`
const DEFAULTS = { theme: "light", fontSize: 16 };

function readSettings(text) {
  let saved;
  try {
    saved = JSON.parse(text);
  } catch {
    return { ...DEFAULTS };
  }
  if (saved === null || typeof saved !== "object" || Array.isArray(saved)) return { ...DEFAULTS };
  return { ...DEFAULTS, ...saved };
}

console.log(readSettings('{"theme":"dark","fontSize":18}'));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "영수증 함수의 실수 네 곳 고치기",
    prompt: md`
동료가 쓴 \`receipt(orders)\`가 틀린 결과를 냅니다. **실수 네 곳**을 찾아 고칩니다. 다시 쓰지 말고 중간의 값을 출력해 좁혀 가십시오.

원래 하려던 일은 다음과 같습니다.

1. 수량(\`count\`)이 1 이상인 주문만 남깁니다.
2. \`가격 × 수량\`을 더해 \`total\`을 구합니다. 가격은 \`"12000"\`처럼 글로 들어 있습니다.
3. 합계가 50,000원 **이상**이면 배송비가 0원, 아니면 3,000원입니다.
4. \`{ count, total, shipping }\`을 돌려줍니다. \`count\`는 남은 주문의 수입니다.
5. 원본 \`orders\`는 바꾸지 않습니다.
`,
    starter: js`
// TODO: 실수 네 곳을 찾아 고칩니다.
function receipt(orders) {
  const valid = orders.filter((o) => o.count > 1);

  valid.sort((a, b) => a.price - b.price);
  let total = "";
  for (const o of valid) {
    total += o.price * o.count;
  }

  const shipping = total > 50000 ? 0 : 3000;
  return { count: orders.length, total, shipping };
}

console.log(receipt([
  { price: "12000", count: 2 },
  { price: "26000", count: 1 },
  { price: "9000", count: 0 },
]));
`,
    tests: js`
test("receipt: 수량이 1인 주문도 남긴다", () => {
  equal(receipt([{ price: "7000", count: 1 }]).total, 7000);
});

test("receipt: total은 수로 더한다", () => {
  equal(receipt([{ price: "12000", count: 2 }, { price: "3000", count: 3 }]).total, 33000);
  equal(receipt([]).total, 0, "주문이 없을 때의 합계입니다.");
});

test("receipt: 정확히 50,000원이면 배송비가 0원", () => {
  equal(receipt([{ price: "25000", count: 2 }]).shipping, 0);
  equal(receipt([{ price: "49900", count: 1 }]).shipping, 3000);
});

test("receipt: count는 남은 주문의 수", () => {
  equal(receipt([{ price: "1000", count: 2 }, { price: "500", count: 0 }]).count, 1);
});

test("receipt: 원본을 바꾸지 않는다", () => {
  const orders = [{ price: "9000", count: 2 }, { price: "100", count: 5 }];
  receipt(orders);
  equal(orders, [{ price: "9000", count: 2 }, { price: "100", count: 5 }]);
});
`,
    hints: [
      "먼저 `valid`를 출력해 걸러진 주문이 맞는지 봅니다. 맞지 않으면 원인은 그 줄이고, 맞으면 그 아래입니다. 한 번에 한 곳만 고치고 다시 채점합니다.",
      "`total`은 값뿐 아니라 `typeof`도 출력합니다. '이상'이 적힌 조건은 경계의 값에서 확인합니다. 돌려주는 객체의 `count`가 무엇을 세는지도 봅니다.",
      "`o.count > 1`은 `o.count >= 1`로, `let total = \"\"`는 `let total = 0`으로, `total > 50000`은 `total >= 50000`으로, `orders.length`는 `valid.length`로 고칩니다.",
    ],
    solution: js`
function receipt(orders) {
  const valid = orders.filter((o) => o.count >= 1);

  valid.sort((a, b) => a.price - b.price);
  let total = 0;
  for (const o of valid) {
    total += o.price * o.count;
  }

  const shipping = total >= 50000 ? 0 : 3000;
  return { count: valid.length, total, shipping };
}

console.log(receipt([
  { price: "12000", count: 2 },
  { price: "26000", count: 1 },
  { price: "9000", count: 0 },
]));
`,
  },
]);
