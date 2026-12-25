import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "댓글 나무 살펴보기",
    prompt: md`
댓글은 \`{ id: 1, text: "질문", replies: [ … ] }\` 모양이고, \`replies\`에는 같은 모양의 답글이 들어 있습니다. 답글이 없으면 \`replies\`는 빈 배열입니다.

- \`countReplies(comment)\`: 아래에 달린 답글의 수입니다. 답글의 답글도 모두 셉니다. 자기 자신은 세지 않습니다.
- \`depth(comment)\`: 몇 겹인지 돌려줍니다. 답글이 없으면 \`1\`입니다.
- \`findComment(comments, id)\`: 댓글의 **배열**에서 \`id\`가 같은 댓글을 찾습니다. 몇 겹 아래에 있어도 찾고, 없으면 \`null\`입니다.
`,
    starter: js`
function countReplies(comment) {
  // TODO: 답글마다 자신과 그 아래를 더합니다.
  return comment.replies.length;
}

function depth(comment) {
  // TODO: 가장 깊은 답글보다 한 겹 깊습니다.
  return 1;
}

function findComment(comments, id) {
  // TODO: 이 층에 없으면 아래 층에서 찾습니다.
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

test("countReplies: 모든 겹의 답글을 센다", () => {
  equal([countReplies(thread), countReplies(leaf), countReplies(node(1, node(2), node(3)))], [5, 0, 2]);
});

test("depth: 가장 깊은 곳까지의 겹", () => {
  equal([depth(leaf), depth(node(1, node(2))), depth(thread)], [1, 2, 4]);
});

test("depth: 얕은 답글이 뒤에 있어도 깊은 쪽을 고른다", () => {
  equal([depth(node(1, node(2, node(3)), node(4))), depth(node(1, node(2), node(3, node(4))))], [3, 3]);
});

test("findComment: 어느 겹에 있어도 찾는다", () => {
  equal([1, 3, 5, 6].map((id) => findComment([thread], id)?.text), ["글 1", "글 3", "글 5", "글 6"], "차례로 id가 1, 3, 5, 6인 댓글의 글입니다.");
});

test("findComment: 배열의 뒤쪽 댓글도 본다", () => {
  equal(findComment([node(10, node(11)), node(20, node(21))], 21)?.text, "글 21");
});

test("findComment: 없으면 null", () => {
  equal([findComment([thread], 99), findComment([], 1)], [null, null]);
});

test("원본을 바꾸지 않는다", () => {
  const before = JSON.stringify(thread);
  countReplies(thread); depth(thread); findComment([thread], 5);
  equal(JSON.stringify(thread), before);
});
`,
    hints: [
      "함수마다 \"답글이 없을 때의 답\"을 먼저 정합니다. 그다음 답글들의 답이 이미 맞게 돌아왔다고 보고 한 층의 일만 적습니다.",
      "`countReplies`는 답글 하나마다 답글 자신 1개와 그 아래의 수를 더합니다. `findComment`에서 안쪽의 결과를 바로 돌려주면 뒤쪽 댓글을 보지 못합니다.",
      "`depth`는 `1 + Math.max(0, ...comment.replies.map(depth))`입니다. `findComment`의 반복 안에서는 `const found = findComment(comment.replies, id); if (found) return found;`를 쓰고 반복이 끝난 뒤 `null`을 돌려줍니다.",
    ],
    solution: js`
function countReplies(comment) {
  let count = 0;
  for (const reply of comment.replies) count += 1 + countReplies(reply);
  return count;
}

function depth(comment) {
  return 1 + Math.max(0, ...comment.replies.map(depth));
}

function findComment(comments, id) {
  for (const comment of comments) {
    if (comment.id === id) return comment;
    const found = findComment(comment.replies, id);
    if (found) return found;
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
    title: "평평한 목록으로 나무 만들기",
    prompt: md`
데이터베이스는 나무를 \`{ id, parentId, name }\`의 평평한 목록으로 돌려줍니다. 맨 위 항목의 \`parentId\`는 \`null\`입니다.

- \`buildTree(rows)\`: \`{ id, name, children }\`이 겹친 배열로 바꿉니다. 같은 층의 순서는 목록의 순서입니다. 자식이 부모보다 먼저 나올 수 있습니다. 부모가 목록에 없는 항목은 빼놓지 않고 맨 위에 둡니다.
- \`outline(tree)\`: 나무를 글로 그린 줄의 배열을 돌려줍니다. 한 겹마다 빈칸 두 개를 앞에 넣습니다. 예: \`["가구", "  의자", "    안락의자", "  책상"]\`

순환하는 자료(서로가 서로의 부모)는 들어오지 않습니다.
`,
    starter: js`
function buildTree(rows) {
  // TODO: 부모마다 자식을 모은 뒤 맨 위부터 만듭니다.
  return rows.filter((row) => row.parentId === null).map(({ id, name }) => ({ id, name, children: [] }));
}

function outline(tree, indent = "") {
  // TODO: 자신의 줄 다음에 자식의 줄을 잇습니다.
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

test("buildTree: 겹친 나무로 바꾼다", () => {
  equal(buildTree([row(1, null, "가구"), row(2, 1, "의자"), row(3, 2, "안락의자"), row(4, 1, "책상")]), [
    { id: 1, name: "가구", children: [{ id: 2, name: "의자", children: [leaf(3, "안락의자")] }, leaf(4, "책상")] },
  ]);
});

test("buildTree: 자식이 부모보다 먼저 나와도 된다", () => {
  equal(buildTree([row(3, 2, "안락의자"), row(2, 1, "의자"), row(1, null, "가구"), row(9, null, "식기")]), [
    { id: 1, name: "가구", children: [{ id: 2, name: "의자", children: [leaf(3, "안락의자")] }] },
    leaf(9, "식기"),
  ]);
});

test("buildTree: 부모가 없는 항목은 맨 위에 둔다", () => {
  equal(buildTree([row(1, null, "가구"), row(5, 77, "떠돌이"), row(6, 5, "그 자식")]), [
    leaf(1, "가구"),
    { id: 5, name: "떠돌이", children: [leaf(6, "그 자식")] },
  ]);
});

test("buildTree: 빈 목록과 원본", () => {
  equal(buildTree([]), []);
  const rows = Object.freeze([Object.freeze(row(1, null, "가구")), Object.freeze(row(2, 1, "의자"))]);
  equal(buildTree(rows)[0].children[0].name, "의자", "받은 목록과 항목은 바꾸지 않습니다.");
});

test("outline: 겹마다 두 칸씩 들여쓴다", () => {
  const tree = [{ id: 1, name: "가구", children: [{ id: 2, name: "의자", children: [leaf(3, "안락의자")] }, leaf(4, "책상")] }, leaf(9, "식기")];
  equal(outline(tree), ["가구", "  의자", "    안락의자", "  책상", "식기"]);
});

test("outline: 빈 나무", () => {
  equal(outline([]), []);
});
`,
    hints: [
      "부모의 `id`로 자식을 바로 찾을 수 있으면 \"이 부모의 자식들\"을 만드는 재귀가 짧아집니다. 먼저 묶습니다.",
      "`Map.groupBy`로 `parentId`마다 묶습니다. 목록에 없는 부모는 `null`과 같은 묶음에 넣습니다. 목록에 있는 `id`를 Set에 담아 두면 확인하기 쉽습니다.",
      "`const byParent = Map.groupBy(rows, (r) => (ids.has(r.parentId) ? r.parentId : null));`로 묶고, `const build = (parentId) => (byParent.get(parentId) ?? []).map(({ id, name }) => ({ id, name, children: build(id) }));`를 `build(null)`로 부릅니다. `outline`은 `flatMap`으로 `[indent + node.name, ...outline(node.children, indent + \"  \")]`을 잇습니다.",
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
