import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "필터가 있는 할 일 목록",
    prompt: md`
할 일 목록을 그리는 \`render()\`와, 버튼과 할 일을 눌렀을 때 실행할 이벤트 리스너를 완성합니다. 필터 버튼을 누르면 조건에 맞는 할 일만 보이고, 할 일을 누르면 완료 여부가 바뀝니다.

**사용하는 상태**: \`state\`는 \`{ todos, filter }\`입니다.

- \`todos\`: 할 일의 배열입니다. 할 일은 \`{ id, text, done }\`이고, \`done\`이 \`true\`이면 끝낸 일입니다.
- \`filter\`: \`"all"\`(전체), \`"active"\`(남은 일), \`"done"\`(끝낸 일) 가운데 하나입니다.

**\`render()\`의 규칙**: 상태만 읽어 다음 네 가지를 그립니다.

1. \`#todos\`에 필터에 맞는 할 일마다 \`<li data-id="…">\`를 하나씩 만듭니다. \`data-id\`에는 할 일의 \`id\`를, 내용에는 \`text\`를 지정합니다. 끝낸 일의 \`li\`에는 \`done\` 클래스를 추가합니다.
2. \`#left\`에 남은 일의 수를 \`2개 남음\`처럼 표시합니다. **필터와 상관없이** 전체 할 일에서 셉니다.
3. 선택한 필터의 버튼은 \`aria-pressed\`를 \`"true"\`로, 나머지 버튼은 \`"false"\`로 지정합니다. \`aria-pressed\`는 버튼이 눌린 상태인지 스크린 리더에 알리는 속성입니다.
4. 보여 줄 할 일이 없으면 \`#empty\`를 표시하고, 있으면 숨깁니다. 요소의 \`hidden\` 속성이 \`true\`이면 숨겨집니다.

**이벤트 리스너의 규칙**: 화면을 직접 고치지 않고 \`setState\`만 호출합니다. 시작 코드의 \`setState(changes)\`는 전달한 속성만 바꾼 새 상태를 저장하고 \`render()\`를 호출합니다.

1. 필터 버튼을 누르면 \`filter\`를 그 버튼의 \`data-filter\` 값으로 바꿉니다.
2. 할 일(\`li\`)을 누르면 그 할 일의 \`done\`을 반대로 바꿉니다.
3. 버튼이나 할 일이 아닌 빈 공간을 누르면 아무것도 바꾸지 않습니다.

**예**: 처음 화면에서 \`남은 일\` 버튼을 누르면 장보기와 책 읽기가 보입니다. 이때 장보기를 누르면 끝낸 일이 되므로 목록에서 사라지고, \`#left\`는 \`1개 남음\`이 됩니다.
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
  // TODO: state만 읽어 목록, 남은 일의 수,
  // 필터 버튼, 안내 문구를 그립니다.
}

// TODO: #filters와 #todos에 click 이벤트 리스너를 등록합니다.
// 화면을 직접 고치지 않고 setState만 호출합니다.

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

test("처음 화면: 할 일 전체와 남은 일의 수", () => {
  equal(items(), ["장보기", "운동하기", "책 읽기"]);
  equal($$("#todos li").map((li) => li.classList.contains("done")), [false, true, false], "할 일마다 li에 done 클래스가 있는지 확인한 결과입니다.");
  equal(text("#left"), "2개 남음");
  equal(pressed(), ["true", "false", "false"], "필터 버튼 세 개의 aria-pressed 값입니다.");
});

test("필터: 조건에 맞는 할 일만 보이고 남은 일의 수는 그대로다", async () => {
  await filter("active");
  equal(items(), ["장보기", "책 읽기"], "'남은 일' 버튼을 누른 뒤의 목록입니다.");
  await filter("done");
  equal(items(), ["운동하기"], "'끝낸 일' 버튼을 누른 뒤의 목록입니다.");
  ok(!visible("#empty"), "할 일이 하나 보이는데 안내도 보입니다.");
  equal(text("#left"), "2개 남음", "'끝낸 일' 버튼을 누른 뒤 #left의 내용입니다.");
  equal(pressed(), ["false", "false", "true"], "'끝낸 일' 버튼을 누른 뒤 필터 버튼 세 개의 aria-pressed 값입니다.");
});

test("완료: 누른 할 일만 바뀌고 다시 누르면 원래대로 바뀐다", async () => {
  await click(item(1));
  ok($(item(1)).classList.contains("done"), "id가 1인 할 일을 눌렀는데 done 클래스가 추가되지 않았습니다.");
  equal(text("#left"), "1개 남음");
  await click(item(1));
  equal(text("#left"), "2개 남음", "id가 1인 할 일을 다시 누른 뒤 #left의 내용입니다.");
});

test("남은 일에서 끝내면 목록에서 사라진다", async () => {
  await filter("active");
  await click(item(3));
  equal(items(), ["장보기"]);
  await filter("done");
  equal(items(), ["운동하기", "책 읽기"], "'끝낸 일' 버튼을 누른 뒤의 목록입니다.");
});

test("보여 줄 할 일이 없으면 안내가 보인다", async () => {
  ok(!visible("#empty"), "할 일이 있는데 안내가 보입니다.");
  await filter("active");
  await click(item(1));
  await click(item(3));
  ok(visible("#empty"), "남은 일이 없는데 안내가 보이지 않습니다.");
  await filter("all");
  ok(!visible("#empty"), "'전체' 버튼을 눌러 할 일이 다시 보이는데 안내가 숨겨지지 않았습니다.");
});

test("버튼이나 할 일이 아닌 곳을 눌러도 오류가 나지 않는다", async () => {
  await click("#filters");
  await click("#todos");
  equal(items().length, 3);
});
`,
    hints: [
      "먼저 `render()`만 완성합니다. 보여 줄 할 일과 남은 일의 수를 계산한 다음 목록, 남은 일의 수, 필터 버튼, 안내 문구를 차례로 그립니다. 시작 코드의 `filter: \"all\"`을 `\"done\"`으로 바꾸어 실행하면 이벤트 리스너 없이도 `render()`가 맞는지 확인할 수 있습니다. 이벤트 리스너는 그다음에 등록합니다.",
      "틀리기 쉬운 점은 세 가지입니다. 첫째, 남은 일의 수는 필터에 맞는 목록이 아니라 `state.todos` 전체에서 셉니다. 둘째, `#empty`의 `hidden`에는 매번 `true`나 `false`를 대입합니다. 표시하는 코드만 있으면 한 번 나타난 안내가 다시 숨겨지지 않습니다. 셋째, `li.dataset.id`는 문자열이므로 `Number(li.dataset.id)`로 바꾸어야 할 일의 `id`와 비교할 수 있습니다.",
      "보여 줄 할 일은 필터가 `\"active\"`이면 `state.todos.filter((t) => !t.done)`입니다. `\"done\"`이면 `state.todos.filter((t) => t.done)`이고, `\"all\"`이면 `state.todos`입니다. 이 배열을 `items`에 저장했다면, 안내는 `document.querySelector(\"#empty\").hidden = items.length > 0;`으로 숨기거나 표시합니다. 필터 버튼은 `document.querySelectorAll(\"#filters button\")`으로 모두 찾습니다. 버튼마다 `button.setAttribute(\"aria-pressed\", button.dataset.filter === state.filter)`를 호출합니다. 할 일을 누르면 `state.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t))`로 새 배열을 만듭니다. 이 코드는 누른 할 일만 복사해 `done`을 반대로 바꿉니다. 새 배열은 `setState({ todos: 새 배열 })`로 전달합니다.",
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

function shownTodos() {
  if (state.filter === "active") return state.todos.filter((t) => !t.done);
  if (state.filter === "done") return state.todos.filter((t) => t.done);
  return state.todos;
}

function render() {
  const shown = shownTodos();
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
상품 목록 화면에 표시할 값을 상태에서 모두 계산하는 함수 \`view(state)\`를 완성합니다. 이 화면은 상품을 **세 개**씩 나누어 보여 주며, 나눈 한 묶음을 '쪽'이라 합니다.

**전달받는 값**: 속성이 네 개인 상태 객체입니다.

- \`products\`: 상품의 배열입니다. 상품은 \`{ name, price }\`입니다.
- \`query\`: 검색어 문자열입니다. 빈 문자열이면 모든 상품을 남깁니다.
- \`sort\`: 정렬 기준입니다. \`"price"\`나 \`"name"\`입니다.
- \`page\`: 사용자가 보고 있던 쪽의 번호입니다.

**반환하는 값**: 속성이 네 개인 객체 \`{ rows, page, pageCount, message }\`입니다. 규칙은 다음과 같습니다.

1. 이름에 \`query\`가 들어 있는 상품만 남깁니다. \`query\`의 앞뒤 공백은 제거하고, 영문 대소문자는 구별하지 않습니다.
2. \`sort\`가 \`"price"\`이면 가격이 낮은 것부터, \`"name"\`이면 가나다순으로 정렬합니다. 가나다순은 두 문자열의 순서를 비교하는 메서드 \`localeCompare\`로 정합니다.
3. \`pageCount\`는 검색 결과를 세 개씩 나눈 전체 쪽 수입니다. 검색 결과가 없어도 1입니다.
4. 반환하는 \`page\`는 전달받은 쪽 번호를 **1 이상 \`pageCount\` 이하로** 맞춘 값입니다. 3쪽을 보다가 검색 결과가 한 쪽으로 줄면 1이 됩니다.
5. \`rows\`는 그 쪽에 표시할 상품의 배열입니다.
6. \`message\`는 검색 결과가 없으면 \`"결과가 없습니다"\`입니다. 있으면 \`"5개 중 4~5번째"\`처럼 검색 결과의 전체 개수와 그 쪽에 있는 상품의 순서를 나타냅니다.
7. 전달받은 상태와 \`products\` 배열은 바꾸지 않습니다.

**예**: 시작 코드의 상품 다섯 개를 가격순으로 정렬하면 결과는 다음과 같습니다.

| \`query\` | 전달한 \`page\` | \`rows\`의 상품 | 반환한 \`page\` | \`pageCount\` | \`message\` |
| --- | --- | --- | --- | --- | --- |
| \`""\` | 2 | Tea 컵, 주전자 | 2 | 2 | \`"5개 중 4~5번째"\` |
| \`"컵"\` | 3 | 유리컵, 머그컵, Tea 컵 | 1 | 1 | \`"3개 중 1~3번째"\` |
| \`"없는 것"\` | 2 | 없음 | 1 | 1 | \`"결과가 없습니다"\` |
`,
    starter: js`
const PAGE_SIZE = 3;

function view({ products, query, sort, page }) {
  // TODO: 검색어로 거르기 → 정렬 → 쪽 번호 맞추기 → 그 쪽의 상품
  // 추출하기 순서로 작성합니다.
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

test("검색어가 들어 있는 상품만 남긴다", () => {
  equal(names(make({ query: "컵" })), ["유리컵", "머그컵", "Tea 컵"]);
  equal(names(make({ query: " tea " })), ["Tea 컵"], "검색어가 ' tea '일 때 남은 상품입니다.");
});

test("정렬: 가격이 낮은 순, 가나다순", () => {
  equal(names(make({ sort: "price" })), ["유리컵", "머그컵", "접시"]);
  equal(names(make({ sort: "name", query: "컵" })), ["Tea 컵", "머그컵", "유리컵"].toSorted((a, b) => a.localeCompare(b)), "sort가 name인 경우입니다.");
});

test("상품을 세 개씩 쪽으로 나눈다", () => {
  const second = make({ page: 2 });
  equal([names(second), second.page, second.pageCount], [["Tea 컵", "주전자"], 2, 2], "2쪽의 [상품, page, pageCount]입니다.");
  equal(make({ products: list.slice(0, 3) }).pageCount, 1, "상품이 세 개일 때의 쪽 수입니다.");
});

test("쪽 번호가 범위를 벗어나면 맞춘다", () => {
  const v = make({ query: "컵", page: 3 });
  equal([v.page, names(v).length], [1, 3], "3쪽을 보다가 결과가 한 쪽으로 줄어든 경우의 [page, 상품 수]입니다.");
  equal(make({ page: 0 }).page, 1, "page가 0인 경우입니다.");
});

test("안내 문구", () => {
  equal(make({}).message, "5개 중 1~3번째");
  equal(make({ page: 2 }).message, "5개 중 4~5번째");
});

test("결과가 없을 때", () => {
  equal(make({ query: "없는 것", page: 2 }), { rows: [], page: 1, pageCount: 1, message: "결과가 없습니다" });
});

test("상태를 바꾸지 않는다", () => {
  const before = list.map((p) => p.name);
  make({ sort: "price" });
  equal(list.map((p) => p.name), before, "view를 호출한 뒤 products의 순서입니다.");
});
`,
    hints: [
      "단계마다 결과를 변수에 저장하면서 순서대로 계산합니다. 순서는 검색어로 거르기, 정렬하기, 전체 쪽 수 구하기, 쪽 번호 맞추기, 그 쪽의 상품 추출하기, 안내 문구 만들기입니다. 쪽 수는 검색어로 거른 뒤의 상품 수로 구합니다. 한 단계를 작성할 때마다 `console.log`로 결과를 확인합니다.",
      "틀리기 쉬운 점은 세 가지입니다. 첫째, 쪽 수는 상품 수를 3으로 나누어 올림(`Math.ceil`)한 값이며, 상품이 없을 때도 1이어야 합니다. 둘째, 쪽 번호가 1보다 작은 경우와 `pageCount`보다 큰 경우를 모두 처리합니다. 셋째, `products.sort`는 원래 배열의 순서를 바꾸므로, 정렬한 새 배열을 반환하는 `toSorted`를 사용합니다.",
      "검색어는 `query.trim().toLowerCase()`로 바꾸고, `p.name.toLowerCase().includes(word)`로 확인합니다. 정렬할 때는 `toSorted`에 비교 함수를 전달합니다. 가격순이면 `(a, b) => a.price - b.price`, 가나다순이면 `(a, b) => a.name.localeCompare(b.name)`입니다. 거르고 정렬한 배열이 `found`이면 쪽 수는 `Math.max(1, Math.ceil(found.length / PAGE_SIZE))`입니다. `Math.max`는 큰 값을, `Math.min`은 작은 값을 반환하므로 쪽 번호는 `Math.min(Math.max(1, page), pageCount)`로 맞춥니다. 맞춘 번호를 `now`라 하면 그 쪽의 시작 위치 `start`는 `(now - 1) * PAGE_SIZE`입니다. 상품은 `found.slice(start, start + PAGE_SIZE)`로 추출합니다. 안내 문구에는 `start + 1`부터 `start + rows.length`까지 표시합니다.",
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
