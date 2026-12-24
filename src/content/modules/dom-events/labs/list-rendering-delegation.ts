import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "완료하고 지울 수 있는 할 일 목록",
    prompt: md`
할 일 배열을 목록으로 그리고, 이벤트 위임으로 버튼을 처리합니다. 할 일을 추가하는 코드는 이미 있습니다.

할 일 하나는 다음 모양으로 그립니다. 완료한 할 일의 \`li\`에는 \`done\` 클래스가 붙습니다.

\`\`\`html
<li data-id="1"><span>장보기</span><button class="toggle">완료</button><button class="remove">삭제</button></li>
\`\`\`

- \`.toggle\`을 누르면 그 할 일의 완료 여부가 바뀝니다.
- \`.remove\`를 누르면 그 할 일이 지워집니다.
- \`#left\`에는 남은 일의 수를 \`2개 남음\`처럼 씁니다.
- 할 일의 글은 사용자가 쓴 것이므로 \`textContent\`로 넣습니다.
`,
    starter: js`
let todos = [
  { id: 1, text: "장보기", done: false },
  { id: 2, text: "운동하기", done: true },
  { id: 3, text: "책 읽기", done: false },
];
let nextId = 4;

const list = document.querySelector("#todos");

function render() {
  // TODO: todos를 li로 바꾸어 넣고 #left를 씁니다.
}

// TODO: list에 click을 한 번만 등록해 두 버튼을 처리합니다.

document.querySelector("#add").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = event.target.querySelector("input");
  if (input.value.trim() === "") return;
  todos = [...todos, { id: nextId++, text: input.value.trim(), done: false }];
  input.value = "";
  render();
});

render();
`,
    page: {
      html: `<form id="add"><input aria-label="새 할 일" placeholder="새 할 일"> <button>추가</button></form>
<p id="left"></p>
<ul id="todos"></ul>
`,
      css: `#todos { padding: 0; list-style: none; }
#todos li { display: flex; gap: 8px; align-items: center; padding: 6px 0; border-bottom: 1px solid gainsboro; }
#todos span { flex: 1; }
.done span { color: gray; text-decoration: line-through; }
`,
    },
    tests: js`
const texts = () => $$("#todos > li > span").map(text);
const row = (id) => '#todos > li[data-id="' + id + '"]';
const add = async (value) => { await type("#add input", value); await submit("#add"); };

test("처음 화면: 할 일마다 li를 하나씩 그린다", () => {
  equal(texts(), ["장보기", "운동하기", "책 읽기"]);
  equal($$("#todos > li").map((li) => li.dataset.id), ["1", "2", "3"], "li의 data-id를 차례로 적은 값입니다.");
  equal($$("#todos > li").map((li) => li.classList.contains("done")), [false, true, false], "li에 done이 있는지 차례로 적은 값입니다.");
  equal($$(row(1) + " button").map(text), ["완료", "삭제"], "첫 할 일에 있는 버튼의 글입니다.");
  equal(text("#left"), "2개 남음");
});

test("완료: 누른 할 일만 바뀌고 다시 누르면 돌아온다", async () => {
  await click(row(1) + " .toggle");
  ok($(row(1)).classList.contains("done"), "1번을 완료했는데 done 클래스가 없습니다.");
  ok($(row(2)).classList.contains("done"), "2번의 완료 상태가 바뀌었습니다.");
  equal(text("#left"), "1개 남음", "1번을 완료한 뒤입니다.");
  await click(row(1) + " .toggle");
  ok(!$(row(1)).classList.contains("done"), "1번을 다시 누르면 완료가 풀려야 합니다.");
  equal(text("#left"), "2개 남음", "1번의 완료를 푼 뒤입니다.");
});

test("삭제: 누른 할 일만 사라진다", async () => {
  await click(row(2) + " .remove");
  equal(texts(), ["장보기", "책 읽기"], "2번을 지운 뒤의 목록입니다.");
});

test("새로 추가한 할 일의 버튼도 동작한다", async () => {
  await add("청소하기");
  equal(texts(), ["장보기", "운동하기", "책 읽기", "청소하기"], "추가한 뒤의 목록입니다.");
  await click(row(4) + " .toggle");
  ok($(row(4)).classList.contains("done"), "새 할 일의 완료 버튼을 눌렀는데 바뀌지 않았습니다.");
  await click(row(4) + " .remove");
  equal(texts().length, 3, "새 할 일을 지운 뒤 남은 수입니다.");
});

test("버튼이 아닌 곳을 눌러도 아무 일이 없다", async () => {
  await click(row(1) + " span");
  await click("#todos");
  equal(texts().length, 3);
  equal(text("#left"), "2개 남음");
});

test("할 일에 태그를 적어도 글자로 보인다", async () => {
  await add("<i>메모</i>");
  equal(texts().at(-1), "<i>메모</i>");
});
`,
    hints: [
      "`render`부터 완성해 처음 화면을 맞춥니다. `todos.map`으로 `li`의 배열을 만들고 `list.replaceChildren(...items)`로 한꺼번에 넣습니다.",
      "등록은 `render`의 바깥에 한 번만 적습니다. 어떤 버튼을 눌렀는지는 `closest(\".toggle\")`과 `closest(\".remove\")`로 가려냅니다. `data-id`는 글이므로 비교하기 전에 수로 바꿉니다.",
      "`const li = event.target.closest(\"li\"); if (!li) return; const id = Number(li.dataset.id);` 다음에, 완료는 `todos = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));`로, 삭제는 `todos = todos.filter((t) => t.id !== id);`로 바꾸고 `render()`를 부릅니다. 버튼이 아니면 아무것도 바꾸지 않습니다.",
    ],
    solution: js`
let todos = [
  { id: 1, text: "장보기", done: false },
  { id: 2, text: "운동하기", done: true },
  { id: 3, text: "책 읽기", done: false },
];
let nextId = 4;

const list = document.querySelector("#todos");

function makeButton(name, label) {
  const button = document.createElement("button");
  button.className = name;
  button.textContent = label;
  return button;
}

function render() {
  const items = todos.map((todo) => {
    const li = document.createElement("li");
    li.dataset.id = todo.id;
    li.classList.toggle("done", todo.done);
    const span = document.createElement("span");
    span.textContent = todo.text;
    li.append(span, makeButton("toggle", "완료"), makeButton("remove", "삭제"));
    return li;
  });
  list.replaceChildren(...items);
  document.querySelector("#left").textContent = \`\${todos.filter((t) => !t.done).length}개 남음\`;
}

list.addEventListener("click", (event) => {
  const li = event.target.closest("li");
  if (!li) return;
  const id = Number(li.dataset.id);
  if (event.target.closest(".toggle")) todos = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  else if (event.target.closest(".remove")) todos = todos.filter((t) => t.id !== id);
  else return;
  render();
});

document.querySelector("#add").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = event.target.querySelector("input");
  if (input.value.trim() === "") return;
  todos = [...todos, { id: nextId++, text: input.value.trim(), done: false }];
  input.value = "";
  render();
});

render();
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "제목을 누르면 정렬되는 표",
    prompt: md`
표의 제목 버튼을 누르면 그 열을 기준으로 정렬합니다. 제목 버튼에는 \`data-key\`로 속성의 이름이 적혀 있습니다.

- 처음에는 배열의 순서대로 보입니다.
- 제목을 누르면 그 열의 **작은 것부터** 정렬합니다. 같은 제목을 다시 누르면 큰 것부터로 바뀌고, 또 누르면 작은 것부터로 돌아옵니다.
- 다른 제목을 누르면 다시 작은 것부터 시작합니다.
- 이름은 가나다순(\`localeCompare\`), 나머지는 수의 크기로 비교합니다.
- 정렬한 열의 \`th\`에는 \`aria-sort\`를 \`ascending\`(작은 것부터)이나 \`descending\`으로 적고, 다른 \`th\`에서는 이 속성을 없앱니다.
- 원본 \`products\`는 바꾸지 않습니다.
`,
    starter: js`
const products = [
  { name: "주전자", price: 32000, sold: 14 },
  { name: "머그컵", price: 9000, sold: 120 },
  { name: "접시", price: 12000, sold: 35 },
];

let sortKey = null;   // 아직 정렬하지 않았다
let ascending = true;

function render() {
  // TODO: 정렬한 사본을 만들어 tbody를 채웁니다.
  const rows = products.map((p) => {
    const tr = document.createElement("tr");
    for (const value of [p.name, p.price, p.sold]) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    }
    return tr;
  });
  document.querySelector("tbody").replaceChildren(...rows);

  // TODO: th마다 aria-sort를 정합니다.
}

// TODO: thead에 click을 등록합니다.

render();
`,
    page: {
      html: `<table>
  <thead>
    <tr>
      <th><button data-key="name">이름</button></th>
      <th><button data-key="price">가격</button></th>
      <th><button data-key="sold">판매량</button></th>
    </tr>
  </thead>
  <tbody></tbody>
</table>
`,
      css: `table { border-collapse: collapse; }
th, td { padding: 6px 12px; border: 1px solid silver; text-align: left; }
th[aria-sort="ascending"] button::after { content: " ▲"; }
th[aria-sort="descending"] button::after { content: " ▼"; }
`,
    },
    tests: js`
const names = () => $$("tbody tr").map((tr) => text(tr.children[0]));
const head = (key) => 'th button[data-key="' + key + '"]';
const sorts = () => $$("th").map((th) => th.getAttribute("aria-sort"));

test("처음에는 배열의 순서대로 보인다", () => {
  equal(names(), ["주전자", "머그컵", "접시"]);
  equal(sorts(), [null, null, null], "아직 정렬하지 않았으므로 aria-sort가 없습니다.");
});

test("가격: 수의 크기로 작은 것부터", async () => {
  await click(head("price"));
  equal(names(), ["머그컵", "접시", "주전자"], "가격을 한 번 누른 뒤입니다.");
});

test("같은 제목을 다시 누르면 거꾸로", async () => {
  await click(head("price"));
  await click(head("price"));
  equal(names(), ["주전자", "접시", "머그컵"], "가격을 두 번 누른 뒤입니다.");
  await click(head("price"));
  equal(names(), ["머그컵", "접시", "주전자"], "가격을 세 번 누른 뒤입니다.");
});

test("다른 제목을 누르면 다시 작은 것부터", async () => {
  await click(head("price"));
  await click(head("price"));
  await click(head("sold"));
  equal(names(), ["주전자", "접시", "머그컵"], "가격을 두 번, 판매량을 한 번 누른 뒤입니다.");
});

test("이름: 가나다순", async () => {
  await click(head("name"));
  equal(names(), ["머그컵", "접시", "주전자"]);
});

test("aria-sort: 정렬한 열에만 있다", async () => {
  await click(head("sold"));
  equal(sorts(), [null, null, "ascending"], "판매량을 한 번 누른 뒤입니다.");
  await click(head("sold"));
  equal(sorts(), [null, null, "descending"], "판매량을 두 번 누른 뒤입니다.");
  await click(head("name"));
  equal(sorts(), ["ascending", null, null], "이름을 누른 뒤입니다.");
});

test("원본 배열을 바꾸지 않는다", async () => {
  await click(head("price"));
  equal(products.map((p) => p.name), ["주전자", "머그컵", "접시"], "정렬한 뒤의 products입니다.");
});

test("제목 버튼이 아닌 곳을 눌러도 그대로다", async () => {
  await click("thead tr");
  equal(names(), ["주전자", "머그컵", "접시"]);
});
`,
    hints: [
      "상태는 `sortKey`와 `ascending` 두 개입니다. 누르면 상태만 바꾸고 `render`를 부릅니다. 정렬은 `render` 안에서 합니다.",
      "같은 열인지 먼저 비교합니다. 같으면 방향을 뒤집고, 다르면 열을 바꾸고 방향을 `true`로 되돌립니다. `sort`는 원본을 바꾸므로 `toSorted`를 씁니다.",
      "비교 함수는 `const diff = sortKey === \"name\" ? a.name.localeCompare(b.name, \"ko\") : a[sortKey] - b[sortKey];`를 구한 뒤 `return ascending ? diff : -diff;`입니다. `aria-sort`는 `th.setAttribute(\"aria-sort\", …)`로 적고 `th.removeAttribute(\"aria-sort\")`로 없앱니다.",
    ],
    solution: js`
const products = [
  { name: "주전자", price: 32000, sold: 14 },
  { name: "머그컵", price: 9000, sold: 120 },
  { name: "접시", price: 12000, sold: 35 },
];

let sortKey = null;
let ascending = true;

function compare(a, b) {
  const diff = sortKey === "name" ? a.name.localeCompare(b.name, "ko") : a[sortKey] - b[sortKey];
  return ascending ? diff : -diff;
}

function render() {
  const shown = sortKey === null ? products : products.toSorted(compare);
  const rows = shown.map((p) => {
    const tr = document.createElement("tr");
    for (const value of [p.name, p.price, p.sold]) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    }
    return tr;
  });
  document.querySelector("tbody").replaceChildren(...rows);

  for (const th of document.querySelectorAll("th")) {
    if (th.querySelector("button").dataset.key === sortKey) th.setAttribute("aria-sort", ascending ? "ascending" : "descending");
    else th.removeAttribute("aria-sort");
  }
}

document.querySelector("thead").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { key } = button.dataset;
  ascending = key === sortKey ? !ascending : true;
  sortKey = key;
  render();
});

render();
`,
  },
]);
