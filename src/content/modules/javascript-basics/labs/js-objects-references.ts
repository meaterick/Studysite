import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "원본을 바꾸지 않고 수량 바꾸기",
    prompt: md`
장바구니에서 상품 하나의 수량을 바꾸는 함수 \`setCount(cart, id, count)\`를 완성합니다. 나중에 변경을 취소할 수 있도록 **원본은 바꾸지 않고 새 배열을 반환**합니다.

**전달받는 값**

- \`cart\`: 상품 객체의 배열입니다. 상품 객체는 \`{ id: 1, name: "머그컵", count: 2 }\` 모양입니다.
- \`id\`: 수량을 바꿀 상품의 번호입니다.
- \`count\`: 새 수량입니다.

**반환하는 값**: 아래 규칙으로 만든 새 배열

1. \`count\`가 0이면 \`id\`가 같은 상품을 제외한 새 배열을 반환합니다.
2. \`count\`가 0이 아니면 \`id\`가 같은 상품의 \`count\`만 바꾼 새 배열을 반환합니다. 이 상품은 새 객체로 만듭니다.
3. 바꾸지 않은 상품은 복사하지 않고 **원본과 같은 객체**를 새 배열에 저장합니다. 화면을 그리는 코드가 참조를 비교해 바뀐 상품만 다시 그릴 수 있게 하기 위해서입니다.
4. \`id\`가 같은 상품이 없으면 내용이 원본과 같은 배열을 반환합니다.

아래는 1번 상품이 머그컵 2개, 2번 상품이 접시 1개인 장바구니로 호출한 예입니다.

\`\`\`text
setCount(cart, 1, 5)
→ [{ id: 1, name: "머그컵", count: 5 },
   { id: 2, name: "접시", count: 1 }]

setCount(cart, 1, 0)
→ [{ id: 2, name: "접시", count: 1 }]
\`\`\`
`,
    starter: js`
const cart = [
  { id: 1, name: "머그컵", count: 2 },
  { id: 2, name: "접시", count: 1 },
];

function setCount(cart, id, count) {
  // TODO: 아래 코드는 원본의 상품을 직접 바꿉니다.
  // 새 배열을 만들어 반환하도록 고칩니다.
  for (const item of cart) {
    if (item.id === id) item.count = count;
  }
  return cart;
}

const next = setCount(cart, 1, 5);
console.log(next);
console.log("원본:", cart);
`,
    tests: js`
const make = () => [
  { id: 1, name: "머그컵", count: 2 },
  { id: 2, name: "접시", count: 1 },
  { id: 3, name: "숟가락", count: 4 },
];

test("setCount: id가 같은 상품의 수량이 바뀐다", () => {
  equal(setCount(make(), 2, 7), [
    { id: 1, name: "머그컵", count: 2 },
    { id: 2, name: "접시", count: 7 },
    { id: 3, name: "숟가락", count: 4 },
  ]);
});

test("setCount: 수량이 0이면 그 상품을 제외한다", () => {
  equal(setCount(make(), 1, 0).map((item) => item.id), [2, 3]);
});

test("setCount: 원본 배열과 상품 객체가 바뀌지 않는다", () => {
  const original = make();
  const [first] = original;
  setCount(original, 1, 5);
  setCount(original, 3, 0);
  equal(original, make(), "setCount를 호출한 뒤의 원본입니다.");
  ok(original[0] === first, "원본 배열의 상품이 다른 객체로 바뀌었습니다.");
});

test("setCount: 바꾸지 않은 상품은 원본과 같은 객체다", () => {
  const original = make();
  const next = setCount(original, 1, 5);
  ok(next !== original, "원본이 아니라 새 배열을 반환해야 합니다.");
  ok(next[1] === original[1] && next[2] === original[2], "바꾸지 않은 상품까지 새 객체로 복사했습니다.");
});

test("setCount: id가 같은 상품이 없으면 내용이 원본과 같다", () => {
  equal(setCount(make(), 9, 3), make());
  equal(setCount(make(), 9, 0), make());
});
`,
    hints: [
      "먼저 `if`로 `count`가 0인 경우와 아닌 경우를 나눕니다. 0이면 상품을 제외해야 하므로 조건에 맞는 원소만 모으는 `filter`를 사용합니다. 0이 아니면 상품 하나를 바꾸어야 하므로 원소마다 새 값을 정하는 `map`을 사용합니다. 두 메서드 모두 원본을 바꾸지 않고 새 배열을 반환합니다.",
      "`map`에 전달한 함수 안에서 `item.count = count`를 실행하면 안 됩니다. `item`은 원본의 상품 객체를 가리키므로 원본이 바뀝니다. `id`가 같은 상품만 `{ ...item, count: count }`로 새 객체를 만들고, 나머지는 전달받은 `item`을 그대로 반환합니다. 모든 상품을 `{ ...item }`으로 복사하면 규칙 3에 맞지 않습니다.",
      "함수 안의 코드를 모두 지우고 두 줄을 작성합니다. 첫 줄은 `if (count === 0) return cart.filter((item) => item.id !== id);`입니다. 둘째 줄은 `return cart.map((item) => (item.id === id ? { ...item, count } : item));`입니다. `{ ...item, count }`는 `{ ...item, count: count }`를 짧게 작성한 것입니다.",
    ],
    solution: js`
const cart = [
  { id: 1, name: "머그컵", count: 2 },
  { id: 2, name: "접시", count: 1 },
];

function setCount(cart, id, count) {
  if (count === 0) return cart.filter((item) => item.id !== id);
  return cart.map((item) => (item.id === id ? { ...item, count } : item));
}

const next = setCount(cart, 1, 5);
console.log(next);
console.log("원본:", cart);
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "게시글 목록에서 태그 세기",
    prompt: md`
게시글에는 주제를 나타내는 단어인 태그가 붙어 있습니다. 태그마다 몇 번 쓰였는지 세는 함수와, 가장 많이 쓰인 태그를 찾는 함수를 완성합니다.

두 함수 모두 게시글 객체의 배열 \`posts\`를 전달받습니다. 게시글 객체는 \`{ title: "선택자", tags: ["CSS", "기초"] }\` 모양이며, \`tags\` 속성이 없는 게시글도 있습니다.

1. \`countTags(posts)\`는 태그의 이름을 키로, 쓰인 횟수를 값으로 저장한 객체를 반환합니다.
   - \`tags\`가 없는 게시글은 세지 않고 다음 게시글로 넘어갑니다. 오류가 나지 않아야 합니다.
   - 태그가 하나도 없으면 빈 객체 \`{}\`를 반환합니다.
2. \`topTag(posts)\`는 가장 많이 쓰인 태그의 이름을 문자열로 반환합니다.
   - 횟수가 같은 태그가 여러 개이면 먼저 나온 태그를 반환합니다.
   - 태그가 하나도 없으면 \`null\`을 반환합니다.

아래는 게시글이 두 개일 때의 예입니다.

\`\`\`text
posts            = [{ title: "선택자", tags: ["CSS", "기초"] },
                    { title: "배열", tags: ["JS", "기초"] }]
countTags(posts) → { CSS: 1, 기초: 2, JS: 1 }
topTag(posts)    → "기초"
\`\`\`
`,
    starter: js`
const posts = [
  { title: "선택자", tags: ["CSS", "기초"] },
  { title: "배열", tags: ["JS", "기초"] },
  { title: "공지" },
];

function countTags(posts) {
  const counts = {};
  // TODO: 게시글마다, 그 게시글의 태그마다 횟수에 1을 더합니다.
  return counts;
}

function topTag(posts) {
  // TODO: countTags의 결과를 Object.entries로 반복하면서 횟수가
  // 가장 큰 태그를 찾습니다.
  return null;
}

console.log(countTags(posts), topTag(posts));
`,
    tests: js`
test("countTags: 태그마다 쓰인 횟수를 센다", () => {
  equal(countTags([{ tags: ["CSS", "기초"] }, { tags: ["JS", "기초"] }]), { CSS: 1, 기초: 2, JS: 1 });
});

test("countTags: tags가 없는 게시글은 세지 않는다", () => {
  equal(countTags([{ title: "공지" }, { title: "글", tags: ["JS"] }]), { JS: 1 });
  equal(countTags([{ title: "공지", tags: [] }]), {});
  equal(countTags([]), {});
});

test("countTags: 호출할 때마다 0부터 다시 센다", () => {
  countTags([{ tags: ["JS"] }]);
  equal(countTags([{ tags: ["JS"] }]), { JS: 1 }, "두 번째로 호출한 결과입니다.");
});

test("topTag: 가장 많이 쓰인 태그를 반환한다", () => {
  equal(topTag([{ tags: ["CSS", "기초"] }, { tags: ["JS", "기초"] }]), "기초");
  equal(topTag([{ tags: ["보안"] }]), "보안");
});

test("topTag: 횟수가 같으면 먼저 나온 태그를 반환한다", () => {
  equal(topTag([{ tags: ["나", "가"] }, { tags: ["다"] }]), "나");
});

test("topTag: 태그가 하나도 없으면 null을 반환한다", () => {
  equal(topTag([{ title: "공지" }]), null);
  equal(topTag([]), null);
});
`,
    hints: [
      "`countTags`부터 완성합니다. 바깥쪽 `for`는 게시글을 하나씩, 안쪽 `for`는 그 게시글의 태그를 하나씩 처리합니다. 태그의 이름이 변수 `tag`에 저장되어 있으므로 횟수는 `counts[tag]`로 읽고 씁니다. `topTag`는 `countTags`의 결과에서 가장 큰 횟수를 찾으면 됩니다.",
      "처음 나온 태그는 `counts[tag]`가 `undefined`입니다. `undefined`에 1을 더하면 `NaN`이 되므로 `(counts[tag] ?? 0) + 1`처럼 0으로 바꾼 뒤 더합니다. `tags`가 없는 게시글은 `post.tags ?? []`로 빈 배열을 대신 사용하면 안쪽 반복이 실행되지 않습니다. `topTag`에서는 횟수가 지금까지의 최댓값보다 **클 때만** 바꿉니다. 같을 때도 바꾸면 나중에 나온 태그가 남습니다.",
      "`countTags`의 바깥쪽은 `for (const post of posts)`입니다. 안쪽은 `for (const tag of post.tags ?? []) counts[tag] = (counts[tag] ?? 0) + 1;`입니다. `topTag`는 `let best = null;`과 `let most = 0;`으로 시작합니다. `for (const [tag, count] of Object.entries(countTags(posts)))`로 반복하면서, `count > most`이면 `best = tag;`와 `most = count;`를 실행합니다. 반복이 끝나면 `best`를 반환합니다.",
    ],
    solution: js`
const posts = [
  { title: "선택자", tags: ["CSS", "기초"] },
  { title: "배열", tags: ["JS", "기초"] },
  { title: "공지" },
];

function countTags(posts) {
  const counts = {};
  for (const post of posts) {
    for (const tag of post.tags ?? []) counts[tag] = (counts[tag] ?? 0) + 1;
  }
  return counts;
}

function topTag(posts) {
  let best = null;
  let most = 0;
  for (const [tag, count] of Object.entries(countTags(posts))) {
    if (count > most) {
      best = tag;
      most = count;
    }
  }
  return best;
}

console.log(countTags(posts), topTag(posts));
`,
  },
]);
