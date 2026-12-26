import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "저장된 설정을 안전하게 읽는 함수",
    prompt: md`
웹 사이트가 사용자의 설정을 브라우저에 JSON 문자열로 저장해 두었습니다. 저장된 문자열의 형식이 잘못되었어도 화면은 기본 설정으로 표시되어야 합니다. 저장된 문자열을 설정 객체로 변환하는 함수 \`readSettings(text)\`를 완성합니다.

**전달받는 값**

- \`text\`: \`'{"theme":"dark","fontSize":18}'\` 같은 JSON 문자열입니다. 설정을 저장한 적이 없으면 \`null\`입니다.

**반환하는 값**

- \`theme\`(화면 테마)과 \`fontSize\`(글자 크기) 속성이 있는 객체입니다.

**규칙**

1. 기본값은 \`{ theme: "light", fontSize: 16 }\`이며, 시작 코드의 \`DEFAULTS\`에 저장되어 있습니다.
2. 저장된 설정에 없는 속성은 기본값으로 채웁니다.
3. \`text\`를 JSON으로 변환할 수 없으면 기본값을 반환합니다.
4. 변환한 결과가 \`{ … }\` 모양의 객체가 아니면 기본값을 반환합니다. 예를 들어 \`5\`, \`"dark"\`, \`null\`이나 \`[1]\` 같은 배열은 객체로 인정하지 않습니다.
5. 기본값을 반환할 때는 \`DEFAULTS\`의 사본을 반환합니다. 반환받은 객체를 수정해도 다음 호출의 결과는 바뀌지 않아야 합니다.
6. **어떤 문자열을 전달받아도 예외 때문에 멈추지 않아야 합니다.**

**예**

- \`readSettings('{"theme":"dark"}')\`는 \`{ theme: "dark", fontSize: 16 }\`을 반환합니다.
- \`readSettings("{ theme: dark")\`는 JSON이 아니므로 \`{ theme: "light", fontSize: 16 }\`을 반환합니다.
- \`readSettings("5")\`는 변환한 결과가 객체가 아니므로 \`{ theme: "light", fontSize: 16 }\`을 반환합니다.
`,
    starter: js`
const DEFAULTS = { theme: "light", fontSize: 16 };

function readSettings(text) {
  // TODO: JSON으로 변환할 수 없는 문자열과 객체가 아닌 결과를 처리합니다.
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

test("readSettings: JSON으로 변환할 수 없으면 기본값을 반환한다", () => {
  equal(readSettings("{ theme: dark"), { theme: "light", fontSize: 16 });
  equal(readSettings(""), { theme: "light", fontSize: 16 }, "빈 문자열을 전달한 결과입니다.");
});

test("readSettings: 저장한 적이 없으면(null) 기본값을 반환한다", () => {
  equal(readSettings(null), { theme: "light", fontSize: 16 });
});

test("readSettings: 변환한 결과가 객체가 아니면 기본값을 반환한다", () => {
  equal(readSettings("5"), { theme: "light", fontSize: 16 }, "변환한 결과가 5일 때 반환한 값입니다.");
  equal(readSettings('"dark"'), { theme: "light", fontSize: 16 }, '변환한 결과가 "dark"일 때 반환한 값입니다.');
  equal(readSettings("null"), { theme: "light", fontSize: 16 }, "변환한 결과가 null일 때 반환한 값입니다.");
  equal(readSettings("[1]"), { theme: "light", fontSize: 16 }, "변환한 결과가 [1]일 때 반환한 값입니다.");
});

test("readSettings: 반환받은 객체를 수정해도 다음 결과는 바뀌지 않는다", () => {
  readSettings(null).theme = "고침";
  equal(readSettings(null).theme, "light", "앞에서 반환받은 객체의 theme을 수정한 뒤 다시 호출한 결과입니다. DEFAULTS의 사본을 반환했는지 확인하십시오.");
});
`,
    hints: [
      "먼저 예외가 발생할 수 있는 줄을 찾습니다. 여기서는 `JSON.parse(text)` 한 줄입니다. 이 줄을 `try`로 감싸고, `catch`에서는 기본값의 사본을 반환합니다. 그다음 변환한 결과가 객체인지 확인하고, 마지막으로 기본값과 저장된 값을 한 객체로 합칩니다.",
      "`JSON.parse(\"5\")`는 예외 없이 5를 반환하고, `JSON.parse(null)`은 `null`을 반환합니다. 그래서 변환에 성공해도 결과가 객체인지 확인해야 합니다. `typeof`로 확인할 때는 `null`과 배열도 `\"object\"`가 되는 점에 주의합니다. `null`은 `===`로 비교하고, 배열은 배열일 때 `true`를 반환하는 `Array.isArray(값)`으로 확인합니다.",
      "`try` 앞에서 `let saved;`를 선언하고, `try` 안에서 `saved = JSON.parse(text);`를 실행합니다. `catch`에서는 `return { ...DEFAULTS };`를 실행합니다. 그 아래에서 `saved === null || typeof saved !== \"object\" || Array.isArray(saved)`가 참이면 여기서도 `return { ...DEFAULTS };`를 실행합니다. 마지막 줄은 `return { ...DEFAULTS, ...saved };`입니다. 뒤에 쓴 `saved`의 속성이 기본값 대신 사용됩니다.",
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
동료가 작성한 영수증 함수 \`receipt(orders)\`가 틀린 결과를 반환합니다. 이 코드에서 **실수 네 곳**을 찾아 고칩니다. 함수를 새로 작성하지 말고, 중간값을 출력해 틀린 줄을 찾으십시오.

**전달받는 값**

- \`orders\`: 주문 객체의 배열입니다. 주문 객체는 \`{ price: "12000", count: 2 }\`처럼 가격 \`price\`와 수량 \`count\`로 이루어집니다. 가격은 문자열이고 수량은 수입니다.

**반환하는 값**

- \`{ count, total, shipping }\` 객체입니다. \`count\`는 계산에 포함한 주문의 수, \`total\`은 합계, \`shipping\`은 배송비입니다.

**규칙**

1. 수량이 1 이상인 주문만 계산에 포함합니다.
2. 주문마다 \`가격 × 수량\`을 계산하고 모두 더해 \`total\`을 구합니다. \`total\`의 자료형은 수입니다.
3. 합계가 50,000원 **이상**이면 배송비는 0원이고, 아니면 3,000원입니다.
4. 원본 배열 \`orders\`는 변경하지 않습니다.

**예**

- 시작 코드의 주문 세 건을 전달하면 \`{ count: 2, total: 50000, shipping: 0 }\`을 반환해야 합니다. 수량이 0인 주문은 계산에 포함하지 않습니다.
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
test("receipt: 수량이 1인 주문도 계산에 포함한다", () => {
  equal(receipt([{ price: "7000", count: 1 }]).total, 7000);
});

test("receipt: total은 문자열이 아니라 수로 계산한다", () => {
  equal(receipt([{ price: "12000", count: 2 }, { price: "3000", count: 3 }]).total, 33000);
  equal(receipt([]).total, 0, "주문이 없을 때의 합계입니다.");
});

test("receipt: 합계가 정확히 50,000원이면 배송비가 0원이다", () => {
  equal(receipt([{ price: "25000", count: 2 }]).shipping, 0);
  equal(receipt([{ price: "49900", count: 1 }]).shipping, 3000);
});

test("receipt: count는 계산에 포함한 주문의 수다", () => {
  equal(receipt([{ price: "1000", count: 2 }, { price: "500", count: 0 }]).count, 1);
});

test("receipt: 원본 배열을 변경하지 않는다", () => {
  const orders = [{ price: "9000", count: 2 }, { price: "100", count: 5 }];
  receipt(orders);
  equal(orders, [{ price: "9000", count: 2 }, { price: "100", count: 5 }]);
});
`,
    hints: [
      "먼저 `filter` 다음 줄에서 `valid`를 출력해 수량이 1 이상인 주문이 모두 있는지 확인합니다. 빠진 주문이 있으면 원인은 `filter`의 조건입니다. 맞으면 그 아래의 `total`, `shipping`, `return`을 차례로 확인합니다. 한 번에 한 곳만 고치고 다시 채점합니다.",
      "`total`은 값과 함께 `typeof total`도 출력합니다. '이상'이 있는 규칙은 기준이 되는 값, 곧 수량 1과 합계 50,000원으로 확인합니다. 반환하는 `count`가 어느 배열의 길이인지도 확인합니다. `valid.sort`는 `filter`가 만든 새 배열의 순서만 바꾸므로 고칠 곳이 아닙니다.",
      "`o.count > 1`은 `o.count >= 1`로 고칩니다. `let total = \"\"`는 `let total = 0`으로 고칩니다. `total > 50000`은 `total >= 50000`으로 고칩니다. `count: orders.length`는 `count: valid.length`로 고칩니다.",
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
