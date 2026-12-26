import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "가장 많이 나온 단어 찾기",
    prompt: md`
문장에 나온 단어의 횟수를 세고, 많이 나온 단어를 순서대로 구하는 함수 두 개를 완성합니다. 단어는 문자와 숫자가 이어진 부분입니다. 공백과 문장 부호는 단어에 포함하지 않습니다.

\`countWords(text)\`: 단어마다 나온 횟수를 셉니다.

- **전달받는 값**: 문자열 \`text\`
- **반환하는 값**: 단어가 키이고 횟수가 값인 \`Map\`

1. 영문의 대문자와 소문자를 구분하지 않으며, 키는 소문자로 저장합니다.
2. 키의 순서는 단어가 처음 나온 순서입니다.
3. 단어가 없으면 빈 \`Map\`을 반환합니다.

\`topWords(text, n)\`: 많이 나온 단어를 구합니다.

- **전달받는 값**: 문자열 \`text\`, 구할 단어의 개수 \`n\`
- **반환하는 값**: \`[단어, 횟수]\` 배열을 많이 나온 순서로 모은 배열

1. 횟수가 같으면 먼저 나온 단어가 앞에 옵니다.
2. 단어가 \`n\`개보다 적으면 있는 단어만 반환합니다.

단어는 \`text.toLowerCase().match(/[\p{L}\p{N}]+/gu)\`로 찾습니다. \`\p{L}\`은 모든 언어의 문자 하나, \`\p{N}\`은 숫자 하나를 뜻합니다. 결과는 단어의 배열이며, 단어가 없으면 \`null\`입니다.

**예**: \`text\`가 \`"사과와 배, 사과 그리고 Apple! apple? 사과"\`일 때

- \`countWords(text)\` → \`사과와\` 1, \`배\` 1, \`사과\` 2, \`그리고\` 1, \`apple\` 2가 저장된 Map
- \`topWords(text, 2)\` → \`[["사과", 2], ["apple", 2]]\`
`,
    starter: js`
function countWords(text) {
  const counts = new Map();
  // TODO: 단어의 배열을 구하고, 단어마다 counts의 횟수를 1 늘립니다.
  return counts;
}

function topWords(text, n) {
  // TODO: countWords의 결과를 배열로 바꿔 횟수가 많은 순서로 정렬하고,
  // 앞의 n개를 반환합니다.
  return [];
}

const text = "사과와 배, 사과 그리고 Apple! apple? 사과";
console.log(countWords(text));
console.log(topWords(text, 2));
`,
    tests: js`
test("countWords: Map에 단어의 횟수를 저장한다", () => {
  const counts = countWords("사과와 배, 사과 그리고 Apple! apple? 사과");
  ok(counts instanceof Map, "객체나 배열이 아니라 Map을 반환해야 합니다.");
  equal([...counts], [["사과와", 1], ["배", 1], ["사과", 2], ["그리고", 1], ["apple", 2]]);
});

test("countWords: 숫자로 된 단어도 처음 나온 순서를 유지한다", () => {
  equal([...countWords("2027 b 7 a 7")], [["2027", 1], ["b", 1], ["7", 2], ["a", 1]]);
});

test("countWords: 객체가 상속받은 속성과 이름이 같은 단어도 센다", () => {
  equal([...countWords("constructor toString constructor")], [["constructor", 2], ["tostring", 1]]);
});

test("countWords: 단어가 없으면 빈 Map", () => {
  equal([countWords("").size, countWords(" !? ").size], [0, 0]);
});

test("topWords: 많이 나온 순서로 반환한다", () => {
  equal(topWords("가 나 다 다 나 다", 2), [["다", 3], ["나", 2]]);
});

test("topWords: 횟수가 같으면 먼저 나온 단어가 앞에 온다", () => {
  equal(topWords("나 가 다 라 라", 3), [["라", 2], ["나", 1], ["가", 1]]);
});

test("topWords: 단어가 n개보다 적으면 있는 단어만 반환한다", () => {
  equal([topWords("가 나", 5), topWords("", 3), topWords("가 나", 0)], [[["가", 1], ["나", 1]], [], []]);
});
`,
    hints: [
      "`countWords`를 먼저 완성합니다. 단어의 배열을 구하고, 반복문에서 단어마다 지금까지의 횟수를 `get`으로 읽어 1을 더한 뒤 `set`으로 저장합니다. `topWords`는 `countWords`의 결과를 배열로 바꾸고, 횟수로 정렬하고, 앞의 `n`개를 선택합니다.",
      "단어가 없으면 `match`의 결과가 `null`이므로 `?? []`로 빈 배열을 대신 씁니다. 처음 나온 단어는 `get`의 결과가 `undefined`이므로 `?? 0`으로 0부터 셉니다. `toSorted`는 비교한 값이 같으면 원래 순서를 유지합니다. Map도 처음 나온 순서를 유지하므로 횟수가 같은 단어의 순서를 따로 비교하지 않아도 됩니다.",
      "단어의 배열은 `const words = text.toLowerCase().match(/[\\p{L}\\p{N}]+/gu) ?? [];`로 구합니다. `for (const word of words)` 안에서 `counts.set(word, (counts.get(word) ?? 0) + 1);`을 실행합니다. `topWords`는 `[...countWords(text)].toSorted((a, b) => b[1] - a[1]).slice(0, n)`을 반환합니다. `slice(0, n)`은 앞에서부터 `n`개를 선택합니다.",
    ],
    solution: js`
function countWords(text) {
  const counts = new Map();
  for (const word of text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return counts;
}

function topWords(text, n) {
  return [...countWords(text)].toSorted((a, b) => b[1] - a[1]).slice(0, n);
}

const text = "사과와 배, 사과 그리고 Apple! apple? 사과";
console.log(countWords(text));
console.log(topWords(text, 2));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "신청자와 참석자 비교하기",
    prompt: md`
행사의 신청자 명단과 참석자 명단을 비교하는 함수와, 주문 기록에 상품의 이름을 추가하는 함수를 완성합니다. 두 함수 모두 전달받은 배열과 객체를 바꾸지 않습니다.

\`compareLists(registered, attended)\`: 두 명단을 비교합니다.

- **전달받는 값**: 신청자 이름의 배열 \`registered\`, 참석자 이름의 배열 \`attended\`
- **반환하는 값**: 배열 세 개가 있는 객체 \`{ present, absent, walkIn }\`

1. \`present\`는 신청하고 참석한 사람이며, 신청한 순서입니다.
2. \`absent\`는 신청하고 참석하지 않은 사람이며, 신청한 순서입니다.
3. \`walkIn\`은 신청하지 않고 참석한 사람이며, 참석한 순서입니다.
4. 같은 이름이 여러 번 있어도 결과에는 한 번만 넣습니다.

\`attachNames(orders, products)\`: 주문마다 상품의 이름을 추가합니다.

- **전달받는 값**: 주문의 배열 \`orders\`, 상품의 배열 \`products\`
- **반환하는 값**: 주문의 속성에 \`name\`을 추가한 새 객체의 배열. 순서는 \`orders\`와 같습니다.

1. 주문의 \`productId\`와 상품의 \`id\`가 같으면 그 상품의 \`name\`을 추가합니다.
2. 같은 \`id\`의 상품이 없으면 \`name\`은 \`"없는 상품"\`입니다.
3. \`products\`는 처음에 한 번만 읽어 \`id\`가 키인 \`Map\`으로 바꿉니다. 주문마다 \`products\`를 처음부터 찾지 않습니다.

**예**

- \`compareLists(["하나", "두리", "세찬"], ["두리", "나래", "하나"])\` → \`{ present: ["하나", "두리"], absent: ["세찬"], walkIn: ["나래"] }\`
- 주문 \`{ no: 1, productId: 10 }\`과 상품 \`{ id: 10, name: "컵" }\` → \`{ no: 1, productId: 10, name: "컵" }\`
`,
    starter: js`
function compareLists(registered, attended) {
  // TODO: 두 명단을 Set으로 바꾸고, has로 있는지
  // 확인해 세 배열을 만듭니다.
  return { present: [], absent: [], walkIn: [] };
}

function attachNames(orders, products) {
  // TODO: 상품의 id가 키이고 name이 값인 Map을 만들고, 주문마다 이름을
  // 추가한 새 객체를 만듭니다.
  return orders;
}

console.log(compareLists(["하나", "두리", "세찬", "하나"], ["두리", "나래", "하나"]));
console.log(attachNames([{ no: 1, productId: 10 }], [{ id: 10, name: "컵" }]));
`,
    tests: js`
test("compareLists: 세 목록으로 나눈다", () => {
  equal(compareLists(["하나", "두리", "세찬"], ["두리", "나래", "하나"]), { present: ["하나", "두리"], absent: ["세찬"], walkIn: ["나래"] });
});

test("compareLists: 같은 이름은 한 번만 넣는다", () => {
  equal(compareLists(["하나", "하나", "두리", "두리"], ["하나", "하나", "나래", "나래"]), { present: ["하나"], absent: ["두리"], walkIn: ["나래"] });
});

test("compareLists: 명단이 비어 있어도 배열 세 개를 반환한다", () => {
  equal([compareLists([], []), compareLists(["하나"], []), compareLists([], ["하나"])], [{ present: [], absent: [], walkIn: [] }, { present: [], absent: ["하나"], walkIn: [] }, { present: [], absent: [], walkIn: ["하나"] }]);
});

test("compareLists: 전달받은 배열을 바꾸지 않는다", () => {
  const registered = Object.freeze(["하나", "두리"]), attended = Object.freeze(["두리"]);
  equal(compareLists(registered, attended).present, ["두리"]);
});

const products = [{ id: 10, name: "컵" }, { id: 7, name: "접시" }];

test("attachNames: 이름을 추가하고 주문의 순서를 유지한다", () => {
  equal(attachNames([{ no: 1, productId: 7 }, { no: 2, productId: 10 }, { no: 3, productId: 7 }], products), [{ no: 1, productId: 7, name: "접시" }, { no: 2, productId: 10, name: "컵" }, { no: 3, productId: 7, name: "접시" }]);
});

test("attachNames: 상품이 없으면 '없는 상품'을 추가한다", () => {
  equal(attachNames([{ no: 1, productId: 99 }], products), [{ no: 1, productId: 99, name: "없는 상품" }]);
  equal(attachNames([], products), []);
});

test("attachNames: 주문 객체를 바꾸지 않는다", () => {
  const order = Object.freeze({ no: 1, productId: 10 });
  equal(attachNames([order], products)[0].name, "컵");
  equal(order, { no: 1, productId: 10 });
});

test("attachNames: 상품 배열을 한 번만 읽는다", () => {
  let reads = 0;
  const watched = Array.from({ length: 50 }, (_, i) => ({ get id() { reads++; return i; }, name: "상품 " + i }));
  const result = attachNames(Array.from({ length: 50 }, (_, i) => ({ no: i, productId: 49 - i })), watched);
  equal(result[0].name, "상품 49");
  ok(reads <= 150, "상품 50개의 id를 " + reads + "번 읽었습니다. 주문마다 처음부터 찾고 있는지 확인하십시오.");
});
`,
    hints: [
      "두 함수 모두 값을 찾을 자료를 먼저 Set이나 Map으로 바꿉니다. `compareLists`는 두 명단을 각각 Set으로 바꾼 뒤, 신청자를 앞에서부터 읽으며 참석자 Set에 있는지 확인합니다. `walkIn`은 참석자를 읽으며 신청자 Set에 없는지 확인합니다. `attachNames`는 상품의 Map을 만든 뒤 주문을 `map`으로 하나씩 바꿉니다.",
      "`new Set(배열)`은 중복을 없애면서 처음 나온 순서를 유지합니다. Set에는 `filter`가 없으므로 `[...집합]`으로 배열을 만든 뒤 호출합니다. Map을 만들 때는 `[키, 값]` 배열을 모은 배열을 전달합니다. 전달받은 주문 객체에 `name`을 대입하면 원본이 바뀌므로 `{ ...order, name: … }`로 새 객체를 만듭니다.",
      "`const signed = new Set(registered);`와 `const come = new Set(attended);`를 만듭니다. `present`는 `[...signed].filter((name) => come.has(name))`이고, `absent`는 조건 앞에 `!`를 붙입니다. `walkIn`은 `[...come].filter((name) => !signed.has(name))`입니다. 상품의 Map은 `const nameOf = new Map(products.map((p) => [p.id, p.name]));`로 만듭니다. 주문은 `orders.map((o) => ({ ...o, name: nameOf.get(o.productId) ?? \"없는 상품\" }))`로 바꿉니다.",
    ],
    solution: js`
function compareLists(registered, attended) {
  const signed = new Set(registered);
  const come = new Set(attended);
  return {
    present: [...signed].filter((name) => come.has(name)),
    absent: [...signed].filter((name) => !come.has(name)),
    walkIn: [...come].filter((name) => !signed.has(name)),
  };
}

function attachNames(orders, products) {
  const nameOf = new Map(products.map((product) => [product.id, product.name]));
  return orders.map((order) => ({ ...order, name: nameOf.get(order.productId) ?? "없는 상품" }));
}

console.log(compareLists(["하나", "두리", "세찬", "하나"], ["두리", "나래", "하나"]));
console.log(attachNames([{ no: 1, productId: 10 }], [{ id: 10, name: "컵" }]));
`,
  },
]);
