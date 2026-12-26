import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "댓글 트리의 답글 수, 깊이, 검색",
    prompt: md`
댓글에 답글이 달리고, 답글에도 다시 답글이 달리는 게시판이 있습니다. 댓글과 그 아래의 답글은 트리 구조의 데이터입니다. 이 데이터에서 답글의 수와 깊이를 구하고, 댓글을 찾는 함수 세 개를 완성합니다.

댓글 하나는 \`{ id: 1, text: "질문", replies: [ … ] }\` 형태의 객체입니다. \`replies\`는 답글의 배열이고, 답글도 댓글과 같은 형태의 객체입니다. 답글이 없으면 \`replies\`는 빈 배열입니다.

**완성할 함수**

1. \`countReplies(comment)\`: 댓글 하나를 전달받아 그 아래에 달린 답글의 수를 반환합니다. 답글의 답글도 모두 셉니다. 전달받은 댓글 자신은 세지 않습니다.
2. \`depth(comment)\`: 댓글 하나를 전달받아 그 댓글부터 가장 깊은 답글까지의 단계 수를 반환합니다. 답글이 없으면 \`1\`입니다.
3. \`findComment(comments, id)\`: 댓글의 **배열**과 찾을 \`id\`를 전달받아 \`id\`가 같은 댓글 객체를 반환합니다. 몇 단계 아래에 있어도 찾고, 없으면 \`null\`을 반환합니다.

세 함수 모두 전달받은 댓글을 변경하지 않습니다.

**예**

시작 코드의 \`thread\`는 다음과 같은 구조입니다. 각 줄의 수는 \`id\`입니다.

\`\`\`text
1 질문
├─ 2 답
│  └─ 3 고맙습니다
└─ 4 다른 답
\`\`\`

- \`countReplies(thread)\`의 결과는 \`3\`입니다. \`id\`가 2, 3, 4인 답글을 셉니다.
- \`depth(thread)\`의 결과는 \`3\`입니다. \`id\`가 1, 2, 3으로 이어지는 쪽이 가장 깊습니다.
- \`findComment([thread], 3)\`의 결과는 \`id\`가 3인 댓글 객체입니다. \`findComment([thread], 99)\`의 결과는 \`null\`입니다.
`,
    starter: js`
function countReplies(comment) {
  // TODO: 답글마다 답글 자신 1개와 그 아래에 있는 답글의 수를 더합니다.
  return comment.replies.length;
}

function depth(comment) {
  // TODO: 답글의 깊이 가운데 가장 큰 값에 1을 더합니다.
  return 1;
}

function findComment(comments, id) {
  // TODO: 이 배열에 없으면 각 댓글의 replies에서 찾습니다.
  return comments.find((comment) => comment.id === id) ?? null;
}

const thread = {
  id: 1, text: "질문", replies: [
    { id: 2, text: "답", replies: [{ id: 3, text: "고맙습니다", replies: [] }] },
    { id: 4, text: "다른 답", replies: [] },
  ],
};
console.log(countReplies(thread), depth(thread), findComment([thread], 3)?.text);
`,
    tests: js`
const node = (id, ...replies) => ({ id, text: "글 " + id, replies });
const leaf = node(1);
const thread = node(1, node(2, node(3), node(4, node(5))), node(6));

test("countReplies: 답글의 답글까지 모두 센다", () => {
  equal([countReplies(thread), countReplies(leaf), countReplies(node(1, node(2), node(3)))], [5, 0, 2]);
});

test("depth: 가장 깊은 답글까지의 단계 수를 반환한다", () => {
  equal([depth(leaf), depth(node(1, node(2))), depth(thread)], [1, 2, 4]);
});

test("depth: 얕은 답글이 뒤에 있어도 가장 깊은 쪽을 기준으로 한다", () => {
  equal([depth(node(1, node(2, node(3)), node(4))), depth(node(1, node(2), node(3, node(4))))], [3, 3]);
});

test("findComment: 몇 단계 아래에 있어도 찾는다", () => {
  equal([1, 3, 5, 6].map((id) => findComment([thread], id)?.text), ["글 1", "글 3", "글 5", "글 6"], "차례로 id가 1, 3, 5, 6인 댓글의 text입니다.");
});

test("findComment: 배열의 뒤쪽 댓글과 그 답글도 확인한다", () => {
  equal(findComment([node(10, node(11)), node(20, node(21))], 21)?.text, "글 21");
});

test("findComment: 없으면 null을 반환한다", () => {
  equal([findComment([thread], 99), findComment([], 1)], [null, null]);
});

test("전달받은 댓글을 변경하지 않는다", () => {
  const before = JSON.stringify(thread);
  countReplies(thread); depth(thread); findComment([thread], 5);
  equal(JSON.stringify(thread), before);
});
`,
    hints: [
      "함수마다 답글이 없을 때 반환할 값부터 정합니다. 이것이 종료 조건의 결과이며, `countReplies`는 0, `depth`는 1입니다. `findComment`는 배열이 비어 있을 때 `null`입니다. 그다음 답글에 대한 재귀 호출이 올바른 값을 반환한다고 가정하고, 그 값으로 지금 댓글의 결과를 만듭니다.",
      "`countReplies`는 답글 하나마다 `1 + countReplies(답글)`을 더합니다. 1은 답글 자신이고, 뒤의 값은 그 답글 아래에 있는 답글의 수입니다. `findComment`에서 안쪽 호출의 결과를 바로 반환하면 안 됩니다. 첫 댓글의 답글에서 찾지 못했을 때 함수가 끝나 뒤쪽 댓글을 확인하지 못합니다. 결과를 변수에 저장하고, 찾았을 때만 반환합니다.",
      "`depth`는 `return 1 + Math.max(0, ...comment.replies.map(depth));`로 작성합니다. `map(depth)`는 답글마다 깊이를 구한 배열을 만들고, `Math.max`는 인자 가운데 가장 큰 수를 반환합니다. 0을 함께 전달하면 답글이 없을 때 0이 되어 결과가 1입니다. `findComment`의 반복문에서는 `comment.id === id`를 먼저 확인합니다. 다르면 `const found = findComment(comment.replies, id);`로 결과를 저장하고 `if (found) return found;`를 실행합니다. 반복이 끝나면 `null`을 반환합니다.",
    ],
    solution: js`
function countReplies(comment) {
  let count = 0;
  // 답글 자신 1개와 그 아래 답글의 수
  for (const reply of comment.replies) count += 1 + countReplies(reply);
  return count;
}

function depth(comment) {
  // 답글이 없으면 1 + 0
  return 1 + Math.max(0, ...comment.replies.map(depth));
}

function findComment(comments, id) {
  for (const comment of comments) {
    if (comment.id === id) return comment;
    const found = findComment(comment.replies, id);
    if (found) return found; // 찾지 못했으면 다음 댓글을 확인합니다.
  }
  return null;
}

const thread = {
  id: 1, text: "질문", replies: [
    { id: 2, text: "답", replies: [{ id: 3, text: "고맙습니다", replies: [] }] },
    { id: 4, text: "다른 답", replies: [] },
  ],
};
console.log(countReplies(thread), depth(thread), findComment([thread], 3)?.text);
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "부모의 id가 저장된 목록을 트리로 바꾸기",
    prompt: md`
가구 분류처럼 계층이 있는 데이터를 표로 저장할 때는, 항목마다 바로 위 항목(부모)의 \`id\`를 함께 저장하는 방법을 자주 사용합니다. 데이터를 표로 저장하는 프로그램인 데이터베이스가 이런 목록을 반환하면, 화면에 표시하기 전에 트리로 바꿔야 합니다. 목록을 트리로 바꾸는 함수와, 트리를 들여쓰기한 줄로 바꾸는 함수를 완성합니다.

**1. \`buildTree(rows)\`**

- 전달받는 값: \`{ id, parentId, name }\` 객체의 배열입니다. \`parentId\`는 부모의 \`id\`이고, 맨 위 항목의 \`parentId\`는 \`null\`입니다.
- 반환하는 값: 맨 위 항목의 배열입니다. 각 항목은 \`{ id, name, children }\` 객체이고, \`children\`은 같은 형태의 자식이 든 배열입니다. 자식이 없으면 빈 배열입니다.

규칙은 다음과 같습니다.

1. 부모가 같은 항목은 \`rows\`에 나온 순서대로 놓습니다.
2. \`rows\`에서 자식이 부모보다 먼저 나올 수 있습니다.
3. 부모의 \`id\`가 \`rows\`에 없는 항목은 제외하지 않고 맨 위에 놓습니다.
4. \`rows\`와 그 안의 객체를 변경하지 않습니다.

두 항목이 서로를 부모로 지정한 데이터는 전달되지 않는다고 가정합니다.

다음은 자식이 먼저 나온 목록을 바꾼 예입니다.

\`\`\`js
buildTree([
  { id: 2, parentId: 1, name: "의자" },
  { id: 1, parentId: null, name: "가구" },
]);
// 결과:
// [
//   { id: 1, name: "가구", children: [
//     { id: 2, name: "의자", children: [] },
//   ] },
// ]
\`\`\`

**2. \`outline(tree)\`**

- 전달받는 값: \`buildTree\`가 반환한 배열입니다.
- 반환하는 값: 항목의 이름을 한 줄에 하나씩 나타낸 문자열의 배열입니다.

규칙은 다음과 같습니다.

1. 항목의 줄 바로 다음에 그 자식들의 줄을 놓습니다.
2. 한 단계 내려갈 때마다 이름 앞에 공백을 두 개씩 추가합니다. 시작 코드의 둘째 매개변수 \`indent\`는 이름 앞에 붙일 공백이며, 처음에는 빈 문자열입니다.

시작 코드의 \`rows\`를 트리로 바꾸어 \`outline\`에 전달하면 결과는 \`["가구", "  의자", "    안락의자", "  책상"]\`입니다.
`,
    starter: js`
function buildTree(rows) {
  // TODO: 부모가 같은 항목끼리 묶은 뒤, 맨 위 항목부터 재귀
  // 함수로 자식을 추가합니다.
  return rows.filter((row) => row.parentId === null).map(({ id, name }) => ({ id, name, children: [] }));
}

function outline(tree, indent = "") {
  // TODO: 항목의 줄 다음에 자식들의 줄을 추가합니다. 자식의 줄은 공백
  // 두 개를 더 들여씁니다.
  return tree.map((node) => node.name);
}

const rows = [
  { id: 1, parentId: null, name: "가구" },
  { id: 2, parentId: 1, name: "의자" },
  { id: 3, parentId: 2, name: "안락의자" },
  { id: 4, parentId: 1, name: "책상" },
];
console.log(JSON.stringify(buildTree(rows)));
console.log(outline(buildTree(rows)).join("\n"));
`,
    tests: js`
const row = (id, parentId, name) => ({ id, parentId, name });
const leaf = (id, name) => ({ id, name, children: [] });

test("buildTree: 목록을 트리로 바꾼다", () => {
  equal(buildTree([row(1, null, "가구"), row(2, 1, "의자"), row(3, 2, "안락의자"), row(4, 1, "책상")]), [
    { id: 1, name: "가구", children: [{ id: 2, name: "의자", children: [leaf(3, "안락의자")] }, leaf(4, "책상")] },
  ]);
});

test("buildTree: 자식이 부모보다 먼저 나와도 처리한다", () => {
  equal(buildTree([row(3, 2, "안락의자"), row(2, 1, "의자"), row(1, null, "가구"), row(9, null, "식기")]), [
    { id: 1, name: "가구", children: [{ id: 2, name: "의자", children: [leaf(3, "안락의자")] }] },
    leaf(9, "식기"),
  ]);
});

test("buildTree: 부모가 목록에 없는 항목은 맨 위에 놓는다", () => {
  equal(buildTree([row(1, null, "가구"), row(5, 77, "조명"), row(6, 5, "전구")]), [
    leaf(1, "가구"),
    { id: 5, name: "조명", children: [leaf(6, "전구")] },
  ]);
});

test("buildTree: 빈 목록을 처리하고, 원본을 변경하지 않는다", () => {
  equal(buildTree([]), []);
  const rows = Object.freeze([Object.freeze(row(1, null, "가구")), Object.freeze(row(2, 1, "의자"))]);
  equal(buildTree(rows)[0].children[0].name, "의자", "전달받은 목록과 항목을 변경하지 않아야 합니다.");
});

test("outline: 한 단계마다 공백 두 개씩 들여쓴다", () => {
  const tree = [{ id: 1, name: "가구", children: [{ id: 2, name: "의자", children: [leaf(3, "안락의자")] }, leaf(4, "책상")] }, leaf(9, "식기")];
  equal(outline(tree), ["가구", "  의자", "    안락의자", "  책상", "식기"]);
});

test("outline: 빈 트리는 빈 배열이 된다", () => {
  equal(outline([]), []);
});
`,
    hints: [
      "`buildTree`는 두 단계로 나누어 작성합니다. 먼저 부모가 같은 항목끼리 묶어, 부모의 `id`로 자식의 목록을 바로 찾을 수 있게 합니다. 그다음 부모의 `id`를 전달받아 그 자식들의 배열을 반환하는 재귀 함수를 만들고, 맨 위 항목부터 호출합니다.",
      "`Map.groupBy(rows, 함수)`는 함수가 반환한 값이 같은 항목끼리 배열로 묶은 Map을 만듭니다. 함수는 `parentId`를 반환하되, 부모가 목록에 없으면 `null`을 반환해 맨 위 항목과 함께 묶습니다. 목록의 모든 `id`를 Set에 저장하면 부모가 있는지 `has`로 확인할 수 있습니다. `outline`의 재귀 호출에는 `indent`에 공백 두 개를 더한 값을 전달합니다.",
      "`const ids = new Set(rows.map((r) => r.id));`로 모든 `id`를 저장합니다. `Map.groupBy(rows, (r) => (ids.has(r.parentId) ? r.parentId : null))`의 결과는 `byParent`에 저장합니다. 재귀 함수 `build(parentId)`는 `byParent.get(parentId) ?? []`로 자식의 목록을 구합니다. 자식마다 `{ id, name, children: build(id) }`를 만들어 배열로 반환합니다. `buildTree`는 `build(null)`을 반환합니다. `outline`은 `flatMap`에서 `[indent + node.name, ...outline(node.children, indent + \"  \")]`을 반환합니다.",
    ],
    solution: js`
function buildTree(rows) {
  const ids = new Set(rows.map((row) => row.id));
  const byParent = Map.groupBy(rows, (row) => (ids.has(row.parentId) ? row.parentId : null));
  const build = (parentId) =>
    (byParent.get(parentId) ?? []).map(({ id, name }) => ({ id, name, children: build(id) }));
  return build(null);
}

function outline(tree, indent = "") {
  return tree.flatMap((node) => [indent + node.name, ...outline(node.children, indent + "  ")]);
}

const rows = [
  { id: 1, parentId: null, name: "가구" },
  { id: 2, parentId: 1, name: "의자" },
  { id: 3, parentId: 2, name: "안락의자" },
  { id: 4, parentId: 1, name: "책상" },
];
console.log(JSON.stringify(buildTree(rows)));
console.log(outline(buildTree(rows)).join("\n"));
`,
  },
]);
