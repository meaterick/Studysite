import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "범위와 묶음 만들기",
    prompt: md`
- \`range(from, to, step)\`: \`from\`부터 \`to\`**까지**(\`to\` 포함) \`step\`씩 늘어나는 수를 도는 객체를 돌려줍니다. \`step\`을 생략하면 1입니다. 돌려준 객체는 **몇 번을 돌아도** 처음부터 같은 수가 나와야 합니다.
- \`chunk(iterable, size)\`: 반복할 수 있는 값의 항목을 \`size\`개씩 배열로 묶어 하나씩 내보내는 제너레이터입니다. 마지막 묶음은 더 짧을 수 있고, 빈 묶음은 내보내지 않습니다.

\`chunk\`는 배열뿐 아니라 Set, 문자열, 끝이 없는 제너레이터에도 쓸 수 있어야 합니다. 먼저 모두 배열로 바꾸면 끝이 없는 값에서 멈추지 않습니다.
`,
    starter: js`
function range(from, to, step = 1) {
  return {
    *[Symbol.iterator]() {
      // TODO: from부터 to까지 내보냅니다.
      yield from;
    },
  };
}

function* chunk(iterable, size) {
  // TODO: 항목을 모으다가 size개가 되면 내보냅니다.
  yield [...iterable];
}

const odd = range(1, 9, 2);
console.log([...odd], [...odd]);
console.log([...chunk("가나다라마", 2)]);
`,
    tests: js`
test("range: to까지 step씩", () => {
  equal([[...range(1, 5)], [...range(1, 9, 2)], [...range(1, 8, 3)], [...range(-2, 1)]], [[1, 2, 3, 4, 5], [1, 3, 5, 7, 9], [1, 4, 7], [-2, -1, 0, 1]]);
});

test("range: 하나이거나 없는 범위", () => {
  equal([[...range(3, 3)], [...range(5, 1)]], [[3], []]);
});

test("range: 여러 번 돌아도 처음부터", () => {
  const r = range(1, 3);
  equal([[...r], [...r], Math.max(...r)], [[1, 2, 3], [1, 2, 3], 3]);
});

test("range: 겹쳐 돌아도 서로 영향을 주지 않는다", () => {
  const r = range(1, 2), pairs = [];
  for (const a of r) for (const b of r) pairs.push(a + "-" + b);
  equal(pairs, ["1-1", "1-2", "2-1", "2-2"]);
});

test("chunk: size개씩 묶고 남은 것도 내보낸다", () => {
  equal([[...chunk([1, 2, 3, 4, 5], 2)], [...chunk("가나다", 3)], [...chunk(new Set([1, 2]), 5)]], [[[1, 2], [3, 4], [5]], [["가", "나", "다"]], [[1, 2]]]);
});

test("chunk: 빈 값에서는 아무것도 내보내지 않는다", () => {
  equal([[...chunk([], 3)], [...chunk([1, 2, 3, 4], 2)].length], [[], 2]);
});

test("chunk: 묶음마다 다른 배열이다", () => {
  const all = [...chunk([1, 2, 3, 4], 2)];
  all[0].push(99);
  equal(all[1], [3, 4], "첫 묶음을 바꾼 뒤의 둘째 묶음입니다.");
});

test("chunk: 끝이 없는 값에서 필요한 만큼만 꺼낸다", () => {
  let made = 0;
  function* endless() { while (made < 1000) yield ++made; throw new Error("1,000개를 넘게 꺼냈습니다. 먼저 배열로 바꾸고 있는지 확인하십시오."); }
  equal(chunk(endless(), 3).next().value, [1, 2, 3]);
  equal(made, 3, "꺼낸 항목의 수입니다.");
});
`,
    hints: [
      "`range`는 돌 때마다 `[Symbol.iterator]`가 새로 불리므로, 안에서 만든 변수도 매번 처음부터 시작합니다.",
      "`chunk`는 `for...of`로 하나씩 받습니다. 묶음을 내보낸 뒤 `length = 0`으로 비우면 이미 내보낸 배열도 비므로 새 배열을 만듭니다. 반복이 끝난 뒤 남은 묶음을 확인합니다.",
      "`range`는 `for (let n = from; n <= to; n += step) yield n;`입니다. `chunk`는 `let group = []; for (const item of iterable) { group.push(item); if (group.length === size) { yield group; group = []; } } if (group.length > 0) yield group;`입니다.",
    ],
    solution: js`
function range(from, to, step = 1) {
  return {
    *[Symbol.iterator]() {
      for (let n = from; n <= to; n += step) yield n;
    },
  };
}

function* chunk(iterable, size) {
  let group = [];
  for (const item of iterable) {
    group.push(item);
    if (group.length === size) {
      yield group;
      group = [];
    }
  }
  if (group.length > 0) yield group;
}

const odd = range(1, 9, 2);
console.log([...odd], [...odd]);
console.log([...chunk("가나다라마", 2)]);
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "필요한 쪽만 읽기",
    prompt: md`
게시판의 글은 한 쪽씩 읽습니다. \`readPage(1)\`은 \`{ items: [글, …], hasNext: true }\`를 돌려줍니다. 쪽 번호는 1부터이고 \`hasNext\`가 \`false\`이면 마지막 쪽입니다. 쪽을 읽는 일은 오래 걸리므로 **필요한 쪽만** 읽어야 합니다.

- \`allItems(readPage)\`: 모든 쪽의 글을 차례로 하나씩 내보내는 제너레이터입니다. 다음 쪽은 앞쪽의 글을 다 쓴 뒤에 읽습니다.
- \`firstMatches(iterable, test, n)\`: \`test(항목)\`이 참인 항목을 앞에서부터 \`n\`개까지 담은 배열을 돌려줍니다. \`n\`개를 찾으면 더 꺼내지 않습니다. 모자라면 찾은 만큼만 담습니다.
`,
    starter: js`
const PAGES = [["공지", "질문 1"], ["후기", "질문 2"], ["질문 3", "질문 4"]];
function readPage(no) {
  console.log("읽음:", no + "쪽");
  return { items: PAGES[no - 1], hasNext: no < PAGES.length };
}

function* allItems(readPage) {
  // TODO: hasNext가 참인 동안 다음 쪽을 읽습니다.
  yield* readPage(1).items;
}

function firstMatches(iterable, test, n) {
  // TODO: n개를 찾으면 멈춥니다.
  return [...iterable].filter(test).slice(0, n);
}

console.log(firstMatches(allItems(readPage), (title) => title.startsWith("질문"), 2));
`,
    tests: js`
function board(...pages) {
  const reads = [];
  const read = (no) => {
    if (no < 1 || no > pages.length) throw new Error("없는 쪽을 읽었습니다: " + no);
    reads.push(no);
    return { items: pages[no - 1], hasNext: no < pages.length };
  };
  return { read, reads };
}

test("allItems: 모든 쪽의 글을 차례로", () => {
  const b = board(["가", "나"], ["다"], ["라", "마"]);
  equal([...allItems(b.read)], ["가", "나", "다", "라", "마"]);
  equal(b.reads, [1, 2, 3], "읽은 쪽의 번호입니다.");
});

test("allItems: 빈 쪽이 있어도 이어서 읽는다", () => {
  equal([[...allItems(board(["가"], [], ["나"]).read)], [...allItems(board([]).read)]], [["가", "나"], []]);
});

test("allItems: 쓰기 전에는 읽지 않는다", () => {
  const b = board(["가", "나"], ["다"]);
  const items = allItems(b.read);
  equal(b.reads, [], "만들기만 한 뒤에 읽은 쪽입니다.");
  items.next(); items.next();
  equal(b.reads, [1], "첫 쪽의 두 글을 꺼낸 뒤에 읽은 쪽입니다.");
  items.next();
  equal(b.reads, [1, 2], "셋째 글을 꺼낸 뒤에 읽은 쪽입니다.");
});

test("firstMatches: 앞에서부터 n개", () => {
  equal(firstMatches([5, 2, 8, 3, 6], (x) => x % 2 === 0, 2), [2, 8]);
});

test("firstMatches: 모자라면 찾은 만큼", () => {
  equal([firstMatches([1, 2], (x) => x > 1, 5), firstMatches([], () => true, 3)], [[2], []]);
});

test("firstMatches: 다 찾으면 더 꺼내지 않는다", () => {
  let made = 0;
  function* numbers() { while (made < 100) yield ++made; }
  equal(firstMatches(numbers(), (x) => x % 2 === 0, 2), [2, 4]);
  equal(made, 4, "꺼낸 항목의 수입니다.");
});

test("firstMatches: 0개면 하나도 꺼내지 않는다", () => {
  let made = 0;
  function* numbers() { while (made < 100) yield ++made; }
  equal([firstMatches(numbers(), () => true, 0), made], [[], 0], "차례로 결과와 꺼낸 항목의 수입니다.");
});

test("둘을 함께: 필요한 쪽까지만 읽는다", () => {
  const b = board(["공지", "질문 1"], ["후기", "질문 2"], ["질문 3"]);
  equal(firstMatches(allItems(b.read), (t) => t.startsWith("질문"), 2), ["질문 1", "질문 2"]);
  equal(b.reads, [1, 2], "읽은 쪽의 번호입니다.");
});
`,
    hints: [
      "`allItems`에서 `yield`나 `yield*`를 만나면 멈추므로, 다음 쪽을 읽는 코드를 그 뒤에 두면 필요할 때만 읽습니다.",
      "`firstMatches`는 항목을 꺼낸 다음이 아니라 **담은 바로 다음에** 개수를 확인해야 한 개를 더 꺼내지 않습니다. `n`이 0인 경우는 반복을 시작하기 전에 처리합니다.",
      "`let no = 1, page; do { page = readPage(no++); yield* page.items; } while (page.hasNext);`로 읽습니다. `firstMatches`는 `for...of` 안에서 `if (test(item)) { found.push(item); if (found.length === n) break; }`를 씁니다.",
    ],
    solution: js`
const PAGES = [["공지", "질문 1"], ["후기", "질문 2"], ["질문 3", "질문 4"]];
function readPage(no) {
  console.log("읽음:", no + "쪽");
  return { items: PAGES[no - 1], hasNext: no < PAGES.length };
}

function* allItems(readPage) {
  for (let no = 1; ; no++) {
    const { items, hasNext } = readPage(no);
    yield* items;
    if (!hasNext) return;
  }
}

function firstMatches(iterable, test, n) {
  const found = [];
  if (n === 0) return found;
  for (const item of iterable) {
    if (!test(item)) continue;
    found.push(item);
    if (found.length === n) break;
  }
  return found;
}

console.log(firstMatches(allItems(readPage), (title) => title.startsWith("질문"), 2));
`,
  },
]);
