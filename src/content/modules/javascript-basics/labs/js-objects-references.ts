import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "원본을 두고 수량 바꾸기",
    prompt: md`
장바구니에서 상품 하나의 수량을 바꿉니다. 되돌리기를 만들 수 있도록 **원본은 그대로 두고 새 배열을 돌려줍니다.**

- \`setCount(cart, id, count)\`: \`id\`가 같은 항목의 \`count\`만 바꾼 새 배열을 돌려줍니다.
- \`count\`가 0이면 그 항목을 뺀 새 배열을 돌려줍니다.
- 바꾸지 않은 항목은 **같은 객체를 그대로** 담습니다. 바뀐 곳만 다시 그릴 수 있게 하기 위해서입니다.
`,
    starter: js`
const cart = [
  { id: 1, name: "머그컵", count: 2 },
  { id: 2, name: "접시", count: 1 },
];

function setCount(cart, id, count) {
  // TODO: 원본의 항목을 직접 고치지 않게 바꿉니다.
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

test("setCount: 해당 항목의 수량이 바뀐다", () => {
  equal(setCount(make(), 2, 7), [
    { id: 1, name: "머그컵", count: 2 },
    { id: 2, name: "접시", count: 7 },
    { id: 3, name: "숟가락", count: 4 },
  ]);
});

test("setCount: 수량이 0이면 항목을 뺀다", () => {
  equal(setCount(make(), 1, 0).map((item) => item.id), [2, 3]);
});

test("setCount: 원본 배열과 항목이 그대로다", () => {
  const original = make();
  const [first] = original;
  setCount(original, 1, 5);
  setCount(original, 3, 0);
  equal(original, make(), "부른 뒤의 원본입니다.");
  ok(original[0] === first, "원본 배열의 항목이 다른 객체로 바뀌었습니다.");
});

test("setCount: 바꾸지 않은 항목은 같은 객체를 담는다", () => {
  const original = make();
  const next = setCount(original, 1, 5);
  ok(next !== original, "새 배열을 돌려주어야 합니다.");
  ok(next[1] === original[1] && next[2] === original[2], "바꾸지 않은 항목까지 복사했습니다.");
});

test("setCount: 없는 id이면 내용이 그대로다", () => {
  equal(setCount(make(), 9, 3), make());
  equal(setCount(make(), 9, 0), make());
});
`,
    hints: [
      "수량이 0인 경우와 아닌 경우를 나눕니다. 빼는 것은 `filter`, 바꾸는 것은 `map`이 맡습니다. 둘 다 새 배열을 만듭니다.",
      "`map` 안에서 항목을 받아 `item.count = count`로 고치면 원본의 항목이 바뀝니다. 바꿀 항목만 `{ ...item, … }`로 새로 만들고 나머지는 받은 항목을 그대로 돌려줍니다.",
      "`if (count === 0) return cart.filter((item) => item.id !== id);`와 `return cart.map((item) => (item.id === id ? { ...item, count } : item));`입니다.",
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
    title: "글 목록에서 태그 세기",
    prompt: md`
글마다 붙은 태그를 세어 객체로 돌려줍니다.

\`\`\`text
[{ title: "선택자", tags: ["CSS", "기초"] }, { title: "배열", tags: ["JS", "기초"] }]
→ { CSS: 1, 기초: 2, JS: 1 }
\`\`\`

- \`countTags(posts)\`는 태그 이름을 키로, 붙은 횟수를 값으로 담은 객체를 돌려줍니다.
- 태그가 없는 글(\`tags\` 속성이 없는 글)도 있습니다. 오류 없이 건너뜁니다.
- \`topTag(posts)\`는 가장 많이 쓰인 태그의 이름을 돌려줍니다. 횟수가 같으면 먼저 나온 태그이고, 태그가 하나도 없으면 \`null\`입니다.
`,
    starter: js`
const posts = [
  { title: "선택자", tags: ["CSS", "기초"] },
  { title: "배열", tags: ["JS", "기초"] },
  { title: "공지" },
];

function countTags(posts) {
  const counts = {};
  // TODO: 글마다, 그 글의 태그마다 하나씩 더합니다.
  return counts;
}

function topTag(posts) {
  // TODO: countTags의 결과를 Object.entries로 돌며 가장 큰 것을 찾습니다.
  return null;
}

console.log(countTags(posts), topTag(posts));
`,
    tests: js`
test("countTags: 태그마다 횟수를 센다", () => {
  equal(countTags([{ tags: ["CSS", "기초"] }, { tags: ["JS", "기초"] }]), { CSS: 1, 기초: 2, JS: 1 });
});

test("countTags: tags가 없는 글은 건너뛴다", () => {
  equal(countTags([{ title: "공지" }, { title: "글", tags: ["JS"] }]), { JS: 1 });
  equal(countTags([{ title: "공지", tags: [] }]), {});
  equal(countTags([]), {});
});

test("countTags: 부를 때마다 새로 센다", () => {
  countTags([{ tags: ["JS"] }]);
  equal(countTags([{ tags: ["JS"] }]), { JS: 1 }, "두 번째로 부른 결과입니다.");
});

test("topTag: 가장 많이 쓰인 태그", () => {
  equal(topTag([{ tags: ["CSS", "기초"] }, { tags: ["JS", "기초"] }]), "기초");
  equal(topTag([{ tags: ["보안"] }]), "보안");
});

test("topTag: 횟수가 같으면 먼저 나온 것", () => {
  equal(topTag([{ tags: ["나", "가"] }, { tags: ["다"] }]), "나");
});

test("topTag: 태그가 하나도 없으면 null", () => {
  equal(topTag([{ title: "공지" }]), null);
  equal(topTag([]), null);
});
`,
    hints: [
      "반복이 두 겹입니다. 바깥은 글, 안쪽은 그 글의 태그입니다. `countTags`를 먼저 완성하면 `topTag`는 숫자 비교만 남습니다.",
      "처음 나온 태그는 `counts[tag]`가 `undefined`라서 바로 더하면 NaN이 됩니다. 비어 있으면 0으로 바꾸어 더합니다. `tags`가 없는 글에는 빈 배열을 대신 씁니다.",
      "안쪽은 `for (const tag of post.tags ?? []) counts[tag] = (counts[tag] ?? 0) + 1;`입니다. `topTag`는 `let best = null; let most = 0;`에서 시작해 `for (const [tag, count] of Object.entries(countTags(posts)))` 안에서 `count > most`일 때만 바꿉니다.",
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
