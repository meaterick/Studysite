import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "필터가 있는 할 일 목록",
    prompt: md`
상태 하나로 필터가 있는 할 일 목록을 만듭니다. 상태는 \`{ todos, filter }\`이고 \`filter\`는 \`"all"\`, \`"active"\`(남은 일), \`"done"\`(끝낸 일) 가운데 하나입니다.

\`render()\`는 상태만 보고 다음을 그립니다.

- 필터에 맞는 할 일마다 \`<li data-id="…">\` 하나. 끝낸 일에는 \`done\` 클래스가 붙습니다.
- \`#left\`에 \`2개 남음\`처럼 **필터와 상관없이** 남은 일의 수.
- 고른 필터 버튼만 \`aria-pressed="true"\`, 나머지는 \`"false"\`.
- 보여 줄 할 일이 없으면 \`#empty\`가 보이고, 있으면 숨깁니다(\`hidden\`).

이벤트는 상태만 바꿉니다. 필터 버튼을 누르면 필터가 바뀌고, 할 일(\`li\`)을 누르면 완료 여부가 바뀝니다. "남은 일"을 보다가 할 일을 끝내면 그 할 일은 목록에서 사라집니다.
`,
    starter: js`
let state = {
  todos: [
    { id: 1, text: "장보기", done: false },
    { id: 2, text: "운동하기", done: true },
    { id: 3, text: "책 읽기", done: false },
  ],
  filter: "all",
};

function setState(changes) {
  state = { ...state, ...changes };
  render();
}

function render() {
  // TODO: 상태에서 보여 줄 할 일과 남은 수를 계산해 그립니다.
}

// TODO: #filters와 #todos에 click을 등록합니다. 화면은 고치지 않고 setState만 부릅니다.

render();
`,
    page: {
      html: `<div id="filters" role="group" aria-label="보기">
  <button data-filter="all">전체</button>
  <button data-filter="active">남은 일</button>
  <button data-filter="done">끝낸 일</button>
</div>
<p id="left"></p>
<ul id="todos"></ul>
<p id="empty" hidden>보여 줄 할 일이 없습니다</p>
`,
      css: `#filters button { padding: 6px 12px; border: 1px solid silver; border-radius: 16px; background: white; font: inherit; }
#filters [aria-pressed="true"] { border-color: royalblue; background: royalblue; color: white; }
#todos { padding: 0; list-style: none; }
#todos li { padding: 8px 0; border-bottom: 1px solid gainsboro; cursor: pointer; }
.done { color: gray; text-decoration: line-through; }
`,
    },
    tests: js`
const items = () => $$("#todos li").map(text);
const filter = (name) => click('#filters [data-filter="' + name + '"]');
const item = (id) => '#todos li[data-id="' + id + '"]';
const pressed = () => $$("#filters button").map((b) => b.getAttribute("aria-pressed"));

test("처음 화면: 전체와 남은 수", () => {
  equal(items(), ["장보기", "운동하기", "책 읽기"]);
  equal($$("#todos li").map((li) => li.classList.contains("done")), [false, true, false], "li에 done이 있는지입니다.");
  equal(text("#left"), "2개 남음");
  equal(pressed(), ["true", "false", "false"], "필터 버튼의 aria-pressed입니다.");
});

test("필터: 맞는 할 일만 보이고 남은 수는 그대로다", async () => {
  await filter("active");
  equal(items(), ["장보기", "책 읽기"], "남은 일을 고른 뒤입니다.");
  await filter("done");
  equal(items(), ["운동하기"], "끝낸 일을 고른 뒤입니다.");
  ok(!visible("#empty"), "할 일이 하나 보이는데 안내도 보입니다.");
  equal(text("#left"), "2개 남음", "끝낸 일을 보고 있을 때의 #left입니다.");
  equal(pressed(), ["false", "false", "true"], "끝낸 일을 고른 뒤 필터 버튼의 aria-pressed입니다.");
});

test("완료: 누른 할 일만 바뀌고 다시 누르면 돌아온다", async () => {
  await click(item(1));
  ok($(item(1)).classList.contains("done"), "1번을 눌렀는데 done이 붙지 않았습니다.");
  equal(text("#left"), "1개 남음");
  await click(item(1));
  equal(text("#left"), "2개 남음", "1번을 다시 누른 뒤입니다.");
});

test("남은 일에서 끝내면 목록에서 사라진다", async () => {
  await filter("active");
  await click(item(3));
  equal(items(), ["장보기"]);
  await filter("done");
  equal(items(), ["운동하기", "책 읽기"], "끝낸 일로 옮긴 뒤입니다.");
});

test("보여 줄 것이 없으면 안내가 보인다", async () => {
  ok(!visible("#empty"), "할 일이 있는데 안내가 보입니다.");
  await filter("active");
  await click(item(1));
  await click(item(3));
  ok(visible("#empty"), "남은 일이 없는데 안내가 보이지 않습니다.");
  await filter("all");
  ok(!visible("#empty"), "전체로 돌아왔는데 안내가 남아 있습니다.");
});

test("빈 곳을 눌러도 오류가 나지 않는다", async () => {
  await click("#filters");
  await click("#todos");
  equal(items().length, 3);
});
`,
    hints: [
      "`render`를 먼저 완성하고, `state.filter`를 직접 `\"done\"`으로 바꿔 실행해 화면이 맞는지 확인합니다. 이벤트는 그다음에 붙입니다.",
      "남은 수는 걸러진 목록이 아니라 `state.todos` 전체에서 셉니다. 숨길지 보일지도 매번 정해야 합니다. 보이게 하는 코드만 있으면 한 번 나타난 안내가 사라지지 않습니다.",
      "걸러낼 때는 `state.todos.filter((t) => state.filter === \"all\" || t.done === (state.filter === \"done\"))`을 씁니다. 완료를 바꿀 때는 `setState({ todos: state.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })`를 부릅니다.",
    ],
    solution: js`
let state = {
  todos: [
    { id: 1, text: "장보기", done: false },
    { id: 2, text: "운동하기", done: true },
    { id: 3, text: "책 읽기", done: false },
  ],
  filter: "all",
};

function setState(changes) {
  state = { ...state, ...changes };
  render();
}

function render() {
  const shown = state.todos.filter((t) => state.filter === "all" || t.done === (state.filter === "done"));
  const left = state.todos.filter((t) => !t.done).length;

  document.querySelector("#todos").replaceChildren(...shown.map((todo) => {
    const li = document.createElement("li");
    li.dataset.id = todo.id;
    li.textContent = todo.text;
    li.classList.toggle("done", todo.done);
    return li;
  }));
  document.querySelector("#left").textContent = \`\${left}개 남음\`;
  document.querySelector("#empty").hidden = shown.length > 0;
  for (const button of document.querySelectorAll("#filters button")) {
    button.setAttribute("aria-pressed", button.dataset.filter === state.filter);
  }
}

document.querySelector("#filters").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) setState({ filter: button.dataset.filter });
});

document.querySelector("#todos").addEventListener("click", (event) => {
  const li = event.target.closest("li");
  if (!li) return;
  const id = Number(li.dataset.id);
  setState({ todos: state.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) });
});

render();
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "상태에서 화면에 쓸 값 계산하기",
    prompt: md`
상품 목록 화면의 상태는 \`{ products, query, sort, page }\`입니다. 화면에 그릴 값을 모두 계산하는 \`view(state)\`를 완성합니다.

돌려주는 값은 \`{ rows, page, pageCount, message }\`입니다. 한 쪽에는 상품 **세 개**가 들어갑니다.

- 이름에 \`query\`가 들어 있는 상품만 남깁니다. 앞뒤 빈칸과 대소문자는 구별하지 않습니다.
- \`sort\`가 \`"price"\`이면 싼 것부터, \`"name"\`이면 가나다순(\`localeCompare\`)으로 놓습니다.
- \`pageCount\`는 쪽의 수입니다. 상품이 없어도 1입니다.
- \`page\`는 상태의 쪽 번호를 **1과 \`pageCount\` 사이로** 맞춘 값입니다. 3쪽을 보다가 검색해서 한 쪽만 남으면 1쪽을 보여 줍니다.
- \`rows\`는 그 쪽에 들어갈 상품의 배열입니다.
- \`message\`는 상품이 없으면 \`"결과가 없습니다"\`, 있으면 \`"5개 중 4~5번째"\`처럼 적습니다.
- 상태는 바꾸지 않습니다.
`,
    starter: js`
const PAGE_SIZE = 3;

function view({ products, query, sort, page }) {
  // TODO: 걸러내고, 정렬하고, 쪽 번호를 맞추고, 잘라 냅니다.
  return { rows: products, page, pageCount: 1, message: "" };
}

const products = [
  { name: "주전자", price: 32000 },
  { name: "머그컵", price: 9000 },
  { name: "접시", price: 12000 },
  { name: "유리컵", price: 5000 },
  { name: "Tea 컵", price: 15000 },
];
console.log(view({ products, query: "컵", sort: "price", page: 1 }));
`,
    tests: js`
const list = [
  { name: "주전자", price: 32000 },
  { name: "머그컵", price: 9000 },
  { name: "접시", price: 12000 },
  { name: "유리컵", price: 5000 },
  { name: "Tea 컵", price: 15000 },
];
const make = (changes) => view({ products: list, query: "", sort: "price", page: 1, ...changes });
const names = (v) => v.rows.map((p) => p.name);

test("검색어로 걸러낸다", () => {
  equal(names(make({ query: "컵" })), ["유리컵", "머그컵", "Tea 컵"]);
  equal(names(make({ query: " tea " })), ["Tea 컵"], "검색어가 ' tea '인 경우입니다.");
});

test("정렬: 싼 것부터, 가나다순", () => {
  equal(names(make({ sort: "price" })), ["유리컵", "머그컵", "접시"]);
  equal(names(make({ sort: "name", query: "컵" })), ["Tea 컵", "머그컵", "유리컵"].toSorted((a, b) => a.localeCompare(b)), "sort가 name인 경우입니다.");
});

test("쪽을 나눈다", () => {
  const second = make({ page: 2 });
  equal([names(second), second.page, second.pageCount], [["Tea 컵", "주전자"], 2, 2], "2쪽의 [상품, page, pageCount]입니다.");
  equal(make({ products: list.slice(0, 3) }).pageCount, 1, "상품이 세 개일 때의 쪽 수입니다.");
});

test("쪽 번호가 넘치면 맞춘다", () => {
  const v = make({ query: "컵", page: 3 });
  equal([v.page, names(v).length], [1, 3], "3쪽을 보다가 결과가 한 쪽으로 준 경우의 [page, 상품 수]입니다.");
  equal(make({ page: 0 }).page, 1, "page가 0인 경우입니다.");
});

test("안내의 글", () => {
  equal(make({}).message, "5개 중 1~3번째");
  equal(make({ page: 2 }).message, "5개 중 4~5번째");
});

test("결과가 없을 때", () => {
  equal(make({ query: "없는 것", page: 2 }), { rows: [], page: 1, pageCount: 1, message: "결과가 없습니다" });
});

test("상태를 바꾸지 않는다", () => {
  const before = list.map((p) => p.name);
  make({ sort: "price" });
  equal(list.map((p) => p.name), before, "view를 부른 뒤 products의 순서입니다.");
});
`,
    hints: [
      "차례가 중요합니다. 걸러내기 → 정렬 → 쪽 수 → 쪽 번호 맞추기 → 잘라 내기입니다. 쪽 수는 걸러낸 뒤의 개수로 구합니다.",
      "쪽 수는 올림(`Math.ceil`)이고 0이 되지 않게 합니다. 정렬은 `filter`가 만든 새 배열에 하므로 원본이 바뀌지 않지만, `products.sort`를 직접 부르면 바뀝니다.",
      "`const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE)); const now = Math.min(Math.max(1, page), pageCount); const start = (now - 1) * PAGE_SIZE; const rows = found.slice(start, start + PAGE_SIZE);`로 구합니다. 안내는 `start + 1`부터 `start + rows.length`까지입니다.",
    ],
    solution: js`
const PAGE_SIZE = 3;

function view({ products, query, sort, page }) {
  const word = query.trim().toLowerCase();
  const found = products
    .filter((p) => p.name.toLowerCase().includes(word))
    .toSorted((a, b) => (sort === "price" ? a.price - b.price : a.name.localeCompare(b.name)));

  const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const now = Math.min(Math.max(1, page), pageCount);
  const start = (now - 1) * PAGE_SIZE;
  const rows = found.slice(start, start + PAGE_SIZE);
  const message = found.length === 0 ? "결과가 없습니다" : \`\${found.length}개 중 \${start + 1}~\${start + rows.length}번째\`;
  return { rows, page: now, pageCount, message };
}

const products = [
  { name: "주전자", price: 32000 },
  { name: "머그컵", price: 9000 },
  { name: "접시", price: 12000 },
  { name: "유리컵", price: 5000 },
  { name: "Tea 컵", price: 15000 },
];
console.log(view({ products, query: "컵", sort: "price", page: 1 }));
`,
  },
]);
