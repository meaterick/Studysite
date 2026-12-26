import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "수의 범위와 묶음 만들기",
    prompt: md`
일정한 간격의 수를 내보내는 객체를 만드는 \`range\`와, 여러 항목을 정해진 개수씩 묶는 제너레이터 \`chunk\`를 완성합니다.

**\`range(from, to, step)\`**

- 전달받는 값: 시작하는 수 \`from\`, 마지막 수 \`to\`, 간격 \`step\`. \`step\`을 생략하면 1입니다.
- 반환하는 값: \`from\`부터 \`to\`까지 \`step\`씩 늘어나는 수를 내보내는 반복 가능한 객체

1. \`to\`도 범위에 **포함**됩니다. \`from\`이 \`to\`보다 크면 아무 수도 내보내지 않습니다.
2. 반환한 객체는 **여러 번 반복해도** 매번 처음부터 같은 수를 내보내야 합니다.

**\`chunk(iterable, size)\`**

- 전달받는 값: 배열, Set, 문자열, 제너레이터가 반환한 반복자 같은 반복 가능한 객체 \`iterable\`과 묶음의 크기 \`size\`
- 내보내는 값: 항목을 앞에서부터 \`size\`개씩 담은 배열

1. 마지막 묶음은 \`size\`개보다 적을 수 있습니다.
2. 빈 묶음은 내보내지 않습니다.
3. 끝이 없는 반복자를 전달해도 앞의 묶음을 얻을 수 있어야 합니다. 그래서 \`iterable\`을 먼저 배열로 바꾸면 안 됩니다.

**예**

| 코드 | 결과 |
| --- | --- |
| \`[...range(1, 9, 2)]\` | \`[1, 3, 5, 7, 9]\` |
| \`[...range(5, 1)]\` | \`[]\` |
| \`[...chunk([1, 2, 3, 4, 5], 2)]\` | \`[[1, 2], [3, 4], [5]]\` |
`,
    starter: js`
function range(from, to, step = 1) {
  return {
    *[Symbol.iterator]() {
      // TODO: from부터 to까지 step씩 늘리면서 yield로 내보냅니다.
      yield from;
    },
  };
}

function* chunk(iterable, size) {
  // TODO: 항목을 배열에 모으다가 size개가 되면 그 배열을 내보냅니다.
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

test("range: 수가 하나이거나 없는 범위", () => {
  equal([[...range(3, 3)], [...range(5, 1)]], [[3], []]);
});

test("range: 여러 번 반복해도 처음부터", () => {
  const r = range(1, 3);
  equal([[...r], [...r], Math.max(...r)], [[1, 2, 3], [1, 2, 3], 3]);
});

test("range: 중첩해서 반복해도 서로 영향을 주지 않는다", () => {
  const r = range(1, 2), pairs = [];
  for (const a of r) for (const b of r) pairs.push(a + "-" + b);
  equal(pairs, ["1-1", "1-2", "2-1", "2-2"]);
});

test("chunk: size개씩 묶고 남은 것도 내보낸다", () => {
  equal([[...chunk([1, 2, 3, 4, 5], 2)], [...chunk("가나다", 3)], [...chunk(new Set([1, 2]), 5)]], [[[1, 2], [3, 4], [5]], [["가", "나", "다"]], [[1, 2]]]);
});

test("chunk: 항목이 없으면 아무것도 내보내지 않는다", () => {
  equal([[...chunk([], 3)], [...chunk([1, 2, 3, 4], 2)].length], [[], 2]);
});

test("chunk: 묶음마다 다른 배열이다", () => {
  const all = [...chunk([1, 2, 3, 4], 2)];
  all[0].push(99);
  equal(all[1], [3, 4], "첫 묶음을 바꾼 뒤의 둘째 묶음입니다.");
});

test("chunk: 끝이 없는 반복자에서 필요한 만큼만 얻는다", () => {
  let made = 0;
  function* endless() { while (made < 1000) yield ++made; throw new Error("항목을 1,000개 넘게 요청했습니다. iterable을 먼저 배열로 바꾸고 있는지 확인하십시오."); }
  equal(chunk(endless(), 3).next().value, [1, 2, 3]);
  equal(made, 3, "묶음 하나를 얻을 때까지 요청한 항목의 수입니다.");
});
`,
    hints: [
      "`range`부터 완성합니다. `[Symbol.iterator]` 메서드 안에서 `for` 문으로 `from`부터 `to`까지 `step`씩 늘리면서 `yield`로 내보냅니다. 이 메서드는 반복을 시작할 때마다 새로 호출됩니다. 그래서 메서드 안에서 선언한 변수는 매번 초깃값부터 시작합니다.",
      "`chunk`는 `for...of`로 항목을 하나씩 얻어 배열 `group`에 추가하고, `size`개가 되면 내보냅니다. 내보낸 뒤에는 `group = []`로 새 배열을 만듭니다. `group.length = 0`으로 비우면 이미 내보낸 배열도 같은 배열이므로 함께 비워집니다. 반복이 끝난 뒤 `group`에 남은 항목이 있는지도 확인합니다.",
      "`range`의 메서드 안은 `for (let n = from; n <= to; n += step) yield n;`입니다. `chunk`는 `let group = [];`로 시작합니다. `for (const item of iterable)` 안에서 `group.push(item);`을 실행합니다. 이어서 `if (group.length === size) { yield group; group = []; }`를 실행합니다. 반복문이 끝난 뒤에는 `if (group.length > 0) yield group;`을 실행합니다.",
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
게시판의 게시글이 여러 쪽에 나뉘어 있습니다. 쪽을 읽는 데 시간이 오래 걸리므로, **필요한 쪽만** 읽어 조건에 맞는 게시글을 찾는 두 함수를 완성합니다.

쪽을 읽는 함수 \`readPage(쪽 번호)\`는 시작 코드에 있습니다. 쪽 번호는 1부터 시작합니다. 이 함수는 \`{ items: ["공지", "질문 1"], hasNext: true }\` 같은 객체를 반환합니다. \`items\`는 그 쪽의 게시글 배열이고, \`hasNext\`는 다음 쪽이 있는지를 나타냅니다. 마지막 쪽이면 \`hasNext\`가 \`false\`입니다.

**\`allItems(readPage)\`**

- 전달받는 값: 쪽을 읽는 함수 \`readPage\`
- 내보내는 값: 첫 쪽부터 마지막 쪽까지의 게시글입니다. \`allItems\`는 제너레이터이며, 한 번에 게시글 하나를 내보냅니다.

1. 다음 쪽은 지금 쪽의 게시글을 모두 내보낸 뒤, 게시글을 더 요청받았을 때 읽습니다.
2. 게시글이 없는 빈 쪽이 있어도 \`hasNext\`가 \`true\`이면 다음 쪽을 읽습니다.

**\`firstMatches(iterable, test, n)\`**

- 전달받는 값: 반복 가능한 객체 \`iterable\`, 항목을 검사해 참이나 거짓을 반환하는 함수 \`test\`, 찾을 개수 \`n\`
- 반환하는 값: \`test(항목)\`이 참인 항목을 앞에서부터 \`n\`개까지 담은 배열

1. \`n\`개를 찾으면 항목을 더 요청하지 않습니다. \`n\`이 0이면 한 번도 요청하지 않습니다.
2. 조건에 맞는 항목이 \`n\`개보다 적으면 찾은 만큼만 담습니다.

**예**

| 코드 | 결과 |
| --- | --- |
| \`firstMatches([5, 2, 8, 3, 6], (x) => x % 2 === 0, 2)\` | \`[2, 8]\` |
| \`firstMatches([1, 2], (x) => x > 1, 5)\` | \`[2]\` |

시작 코드의 마지막 줄은 제목이 "질문"으로 시작하는 게시글 두 개를 찾습니다. 완성하면 1쪽과 2쪽만 읽고 \`["질문 1", "질문 2"]\`를 출력합니다.
`,
    starter: js`
const PAGES = [["공지", "질문 1"], ["후기", "질문 2"], ["질문 3", "질문 4"]];
function readPage(no) {
  console.log("읽음:", no + "쪽");
  return { items: PAGES[no - 1], hasNext: no < PAGES.length };
}

function* allItems(readPage) {
  // TODO: hasNext가 true인 동안 다음 쪽을 읽고 게시글을 내보냅니다.
  yield* readPage(1).items;
}

function firstMatches(iterable, test, n) {
  // TODO: 항목을 하나씩 검사하다가 n개를 찾으면 반복을 끝냅니다.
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

test("allItems: 모든 쪽의 게시글을 차례로", () => {
  const b = board(["가", "나"], ["다"], ["라", "마"]);
  equal([...allItems(b.read)], ["가", "나", "다", "라", "마"]);
  equal(b.reads, [1, 2, 3], "읽은 쪽의 번호입니다.");
});

test("allItems: 빈 쪽이 있어도 이어서 읽는다", () => {
  equal([[...allItems(board(["가"], [], ["나"]).read)], [...allItems(board([]).read)]], [["가", "나"], []]);
});

test("allItems: 게시글을 요청하기 전에는 읽지 않는다", () => {
  const b = board(["가", "나"], ["다"]);
  const items = allItems(b.read);
  equal(b.reads, [], "allItems를 호출하기만 했을 때 읽은 쪽입니다.");
  items.next(); items.next();
  equal(b.reads, [1], "첫 쪽의 게시글 두 개를 얻었을 때까지 읽은 쪽입니다.");
  items.next();
  equal(b.reads, [1, 2], "셋째 게시글을 얻었을 때까지 읽은 쪽입니다.");
});

test("firstMatches: 앞에서부터 n개", () => {
  equal(firstMatches([5, 2, 8, 3, 6], (x) => x % 2 === 0, 2), [2, 8]);
});

test("firstMatches: 모자라면 찾은 만큼", () => {
  equal([firstMatches([1, 2], (x) => x > 1, 5), firstMatches([], () => true, 3)], [[2], []]);
});

test("firstMatches: 다 찾으면 더 요청하지 않는다", () => {
  let made = 0;
  function* numbers() { while (made < 100) yield ++made; }
  equal(firstMatches(numbers(), (x) => x % 2 === 0, 2), [2, 4]);
  equal(made, 4, "요청한 항목의 수입니다.");
});

test("firstMatches: 0개이면 하나도 요청하지 않는다", () => {
  let made = 0;
  function* numbers() { while (made < 100) yield ++made; }
  equal([firstMatches(numbers(), () => true, 0), made], [[], 0], "차례로 결과와 요청한 항목의 수입니다.");
});

test("둘을 함께: 필요한 쪽까지만 읽는다", () => {
  const b = board(["공지", "질문 1"], ["후기", "질문 2"], ["질문 3"]);
  equal(firstMatches(allItems(b.read), (t) => t.startsWith("질문"), 2), ["질문 1", "질문 2"]);
  equal(b.reads, [1, 2], "읽은 쪽의 번호입니다.");
});
`,
    hints: [
      "`allItems`부터 완성합니다. 쪽 번호를 1부터 늘리면서 `readPage`로 한 쪽을 읽고, `yield*`로 그 쪽의 `items`를 내보냅니다. `yield*`에서 실행이 멈추므로 다음 쪽을 읽는 코드가 그 뒤에 있으면 필요할 때만 읽습니다. 내보낸 뒤 `hasNext`가 `false`이면 끝냅니다.",
      "`firstMatches`는 `for...of`로 항목을 하나씩 검사해 배열에 추가합니다. 개수는 **추가한 바로 다음에** 확인합니다. 반복문의 시작 부분에서 확인하면 이미 항목을 하나 더 요청한 뒤입니다. `n`이 0인 경우는 반복문을 시작하기 전에 빈 배열을 반환해 처리합니다.",
      "`allItems`는 `for (let no = 1; ; no++)`로 반복합니다. 조건의 자리를 비우면 `return`이나 `break`를 만날 때까지 반복합니다. 반복문 안에서는 `const { items, hasNext } = readPage(no);`, `yield* items;`, `if (!hasNext) return;`을 차례로 실행합니다. `firstMatches`의 반복문 안은 `if (test(item)) { found.push(item); if (found.length === n) break; }`입니다.",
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
