import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "가장 많이 쓴 단어",
    prompt: md`
글에 나온 단어를 셉니다. 단어는 모든 언어의 글자와 숫자가 이어진 부분이고, 영문의 대소문자는 구분하지 않습니다.

- \`countWords(text)\`: 단어를 키, 나온 수를 값으로 담은 \`Map\`을 돌려줍니다. 키는 소문자이고 처음 나온 순서입니다.
- \`topWords(text, n)\`: 많이 나온 단어 \`n\`개를 \`[단어, 수]\`의 배열로 돌려줍니다. 수가 같으면 먼저 나온 단어가 앞입니다.

단어는 \`text.toLowerCase().match(/[\p{L}\p{N}]+/gu)\`로 찾습니다. 단어가 없으면 \`null\`이 나옵니다.
`,
    starter: js`
function countWords(text) {
  const counts = new Map();
  // TODO: 단어를 찾아 하나씩 셉니다.
  return counts;
}

function topWords(text, n) {
  // TODO: 배열로 바꿔 정렬하고 앞의 n개를 고릅니다.
  return [];
}

const text = "사과와 배, 사과 그리고 Apple! apple? 사과";
console.log(countWords(text));
console.log(topWords(text, 2));
`,
    tests: js`
test("countWords: Map에 단어의 수를 담는다", () => {
  const counts = countWords("사과와 배, 사과 그리고 Apple! apple? 사과");
  ok(counts instanceof Map, "Map을 돌려줍니다.");
  equal([...counts], [["사과와", 1], ["배", 1], ["사과", 2], ["그리고", 1], ["apple", 2]]);
});

test("countWords: 숫자 모양의 단어도 처음 나온 순서다", () => {
  equal([...countWords("2027 b 7 a 7")], [["2027", 1], ["b", 1], ["7", 2], ["a", 1]]);
});

test("countWords: 객체가 물려받은 이름과 같은 단어", () => {
  equal([...countWords("constructor toString constructor")], [["constructor", 2], ["tostring", 1]]);
});

test("countWords: 단어가 없으면 빈 Map", () => {
  equal([countWords("").size, countWords(" !? ").size], [0, 0]);
});

test("topWords: 많이 나온 순서", () => {
  equal(topWords("가 나 다 다 나 다", 2), [["다", 3], ["나", 2]]);
});

test("topWords: 수가 같으면 먼저 나온 단어", () => {
  equal(topWords("나 가 다 라 라", 3), [["라", 2], ["나", 1], ["가", 1]]);
});

test("topWords: n보다 단어가 적으면 있는 만큼", () => {
  equal([topWords("가 나", 5), topWords("", 3), topWords("가 나", 0)], [[["가", 1], ["나", 1]], [], []]);
});
`,
    hints: [
      "`countWords`를 먼저 완성하면 `topWords`는 그 결과를 배열로 바꿔 정렬하는 일만 남습니다.",
      "`match`가 `null`일 때를 처리합니다. `toSorted`는 비교한 값이 같으면 원래 순서를 지키고, Map은 처음 나온 순서를 지키므로 수가 같은 단어를 따로 비교할 필요가 없습니다.",
      "`for (const word of text.toLowerCase().match(/[\\p{L}\\p{N}]+/gu) ?? []) counts.set(word, (counts.get(word) ?? 0) + 1);`로 세고, `[...countWords(text)].toSorted((a, b) => b[1] - a[1]).slice(0, n)`으로 고릅니다.",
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
- \`compareLists(registered, attended)\`: 이름의 배열 두 개를 받아 \`{ present, absent, walkIn }\`을 돌려줍니다. 셋 다 배열이고 같은 이름은 한 번만 넣습니다.
  - \`present\`: 신청하고 온 사람. 신청한 순서입니다.
  - \`absent\`: 신청하고 오지 않은 사람. 신청한 순서입니다.
  - \`walkIn\`: 신청하지 않고 온 사람. 온 순서입니다.
- \`attachNames(orders, products)\`: 주문마다 상품의 이름을 붙인 **새 배열**을 돌려줍니다. \`products\`를 \`id\`로 찾는 \`Map\`으로 바꿔 씁니다. 없는 상품이면 \`name\`은 \`"없는 상품"\`입니다.
  - 주문은 \`{ no: 1, productId: 10 }\`, 상품은 \`{ id: 10, name: "컵" }\`이고, 결과는 \`{ no: 1, productId: 10, name: "컵" }\`입니다.
  - 상품은 한 번만 훑습니다. 주문마다 \`products\`를 처음부터 찾지 않습니다.
`,
    starter: js`
function compareLists(registered, attended) {
  // TODO: Set으로 바꿔 있는지 확인합니다.
  return { present: [], absent: [], walkIn: [] };
}

function attachNames(orders, products) {
  // TODO: id로 상품을 찾는 Map을 만듭니다.
  return orders;
}

console.log(compareLists(["하나", "두리", "세찬", "하나"], ["두리", "나래", "하나"]));
console.log(attachNames([{ no: 1, productId: 10 }], [{ id: 10, name: "컵" }]));
`,
    tests: js`
test("compareLists: 세 목록으로 나눈다", () => {
  equal(compareLists(["하나", "두리", "세찬"], ["두리", "나래", "하나"]), { present: ["하나", "두리"], absent: ["세찬"], walkIn: ["나래"] });
});

test("compareLists: 같은 이름은 한 번만", () => {
  equal(compareLists(["하나", "하나", "두리", "두리"], ["하나", "하나", "나래", "나래"]), { present: ["하나"], absent: ["두리"], walkIn: ["나래"] });
});

test("compareLists: 빈 목록", () => {
  equal([compareLists([], []), compareLists(["하나"], []), compareLists([], ["하나"])], [{ present: [], absent: [], walkIn: [] }, { present: [], absent: ["하나"], walkIn: [] }, { present: [], absent: [], walkIn: ["하나"] }]);
});

test("compareLists: 받은 배열은 그대로다", () => {
  const registered = Object.freeze(["하나", "두리"]), attended = Object.freeze(["두리"]);
  equal(compareLists(registered, attended).present, ["두리"]);
});

const products = [{ id: 10, name: "컵" }, { id: 7, name: "접시" }];

test("attachNames: 이름을 붙이고 순서를 지킨다", () => {
  equal(attachNames([{ no: 1, productId: 7 }, { no: 2, productId: 10 }, { no: 3, productId: 7 }], products), [{ no: 1, productId: 7, name: "접시" }, { no: 2, productId: 10, name: "컵" }, { no: 3, productId: 7, name: "접시" }]);
});

test("attachNames: 없는 상품", () => {
  equal(attachNames([{ no: 1, productId: 99 }], products), [{ no: 1, productId: 99, name: "없는 상품" }]);
  equal(attachNames([], products), []);
});

test("attachNames: 주문 객체를 바꾸지 않는다", () => {
  const order = Object.freeze({ no: 1, productId: 10 });
  equal(attachNames([order], products)[0].name, "컵");
  equal(order, { no: 1, productId: 10 });
});

test("attachNames: 상품을 한 번만 훑는다", () => {
  let reads = 0;
  const watched = Array.from({ length: 50 }, (_, i) => ({ get id() { reads++; return i; }, name: "상품 " + i }));
  const result = attachNames(Array.from({ length: 50 }, (_, i) => ({ no: i, productId: 49 - i })), watched);
  equal(result[0].name, "상품 49");
  ok(reads <= 150, "상품 50개의 id를 " + reads + "번 읽었습니다. 주문마다 처음부터 찾고 있는지 확인하십시오.");
});
`,
    hints: [
      "두 문제 모두 \"찾는 쪽\"을 먼저 Set이나 Map으로 바꾸고, \"보여 줄 순서\"를 가진 배열을 앞에서부터 봅니다.",
      "`new Set(배열)`은 중복을 없애면서 처음 나온 순서를 지킵니다. 배열의 메서드를 쓰려면 `[...집합]`으로 바꿉니다. Map을 만들 때는 `[키, 값]`의 배열을 넘깁니다.",
      "`const come = new Set(attended), signed = new Set(registered);`를 만들고 `[...signed].filter((name) => come.has(name))`처럼 고릅니다. 이름은 `const nameOf = new Map(products.map((p) => [p.id, p.name]));` 뒤에 `orders.map((o) => ({ ...o, name: nameOf.get(o.productId) ?? \"없는 상품\" }))`로 붙입니다.",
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
