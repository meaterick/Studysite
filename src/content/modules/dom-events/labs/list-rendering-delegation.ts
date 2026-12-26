import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "완료하고 지울 수 있는 할 일 목록",
    prompt: md`
할 일 배열을 목록으로 그리고, 버튼을 누르면 완료 여부를 바꾸거나 할 일을 삭제하는 화면을 완성합니다. 새 할 일을 추가하는 코드는 이미 작성되어 있습니다.

**사용하는 값**

- \`todos\`: 할 일 객체의 배열입니다. 객체의 \`id\`는 번호, \`text\`는 내용, \`done\`은 완료 여부(\`true\` 또는 \`false\`)입니다.
- \`list\`: 항목을 넣을 \`ul\` 요소입니다.

**목록 그리기**: \`render()\`를 완성합니다.

1. \`todos\`의 할 일마다 \`li\`를 하나씩 만들어 \`list\`의 이전 항목과 모두 바꿉니다.
2. \`li\`의 \`data-id\`에는 할 일의 번호를 저장합니다. 완료한 할 일의 \`li\`에는 \`done\` 클래스를 추가합니다.
3. 할 일의 내용은 \`span\`의 \`textContent\`에 대입합니다. 그래야 사용자가 입력한 HTML 태그가 문자 그대로 표시됩니다.
4. \`#left\`에는 완료하지 않은 할 일의 수를 \`2개 남음\`처럼 표시합니다.

**버튼 처리**: \`list\`에 \`click\` 리스너를 한 번만 등록합니다.

1. \`.toggle\` 버튼을 누르면 그 할 일의 완료 여부를 반대로 바꿉니다.
2. \`.remove\` 버튼을 누르면 그 할 일을 삭제합니다.
3. 버튼이 아닌 곳을 누르면 아무것도 바꾸지 않습니다.

예를 들어 \`{ id: 1, text: "장보기", done: false }\`는 다음 요소로 표시합니다.

\`\`\`html
<li data-id="1">
  <span>장보기</span>
  <button class="toggle">완료</button>
  <button class="remove">삭제</button>
</li>
\`\`\`

처음 화면의 \`#left\`는 \`2개 남음\`입니다. 1번 할 일의 완료 버튼을 누르면 \`1개 남음\`이 되고, 다시 누르면 \`2개 남음\`으로 돌아옵니다.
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
  // TODO: todos의 할 일마다 li를 만들어 list에 넣고, #left에 남은
  // 할 일의 수를 표시합니다.
}

// TODO: list에 click 리스너를 한 번만 등록해 완료 버튼과
// 삭제 버튼을 처리합니다.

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
  equal($$("#todos > li").map((li) => li.dataset.id), ["1", "2", "3"], "각 li의 data-id를 위에서부터 나열한 값입니다.");
  equal($$("#todos > li").map((li) => li.classList.contains("done")), [false, true, false], "각 li에 done 클래스가 있는지를 위에서부터 나열한 값입니다.");
  equal($$(row(1) + " button").map(text), ["완료", "삭제"], "첫 번째 할 일에 있는 버튼의 텍스트입니다.");
  equal(text("#left"), "2개 남음");
});

test("완료: 누른 할 일만 바뀌고, 다시 누르면 원래 상태로 돌아온다", async () => {
  await click(row(1) + " .toggle");
  ok($(row(1)).classList.contains("done"), "1번의 완료 버튼을 눌렀는데 li에 done 클래스가 없습니다.");
  ok($(row(2)).classList.contains("done"), "누르지 않은 2번의 완료 상태가 바뀌었습니다.");
  equal(text("#left"), "1개 남음", "1번의 완료 버튼을 한 번 누른 뒤입니다.");
  await click(row(1) + " .toggle");
  ok(!$(row(1)).classList.contains("done"), "1번의 완료 버튼을 다시 누르면 done 클래스가 없어야 합니다.");
  equal(text("#left"), "2개 남음", "1번의 완료 버튼을 두 번 누른 뒤입니다.");
});

test("삭제: 누른 할 일만 목록에서 제거된다", async () => {
  await click(row(2) + " .remove");
  equal(texts(), ["장보기", "책 읽기"], "2번을 삭제한 뒤의 목록입니다.");
});

test("새로 추가한 할 일의 버튼도 동작한다", async () => {
  await add("청소하기");
  equal(texts(), ["장보기", "운동하기", "책 읽기", "청소하기"], "추가한 뒤의 목록입니다.");
  await click(row(4) + " .toggle");
  ok($(row(4)).classList.contains("done"), "새로 추가한 할 일의 완료 버튼을 눌렀는데 li에 done 클래스가 없습니다.");
  await click(row(4) + " .remove");
  equal(texts().length, 3, "새로 추가한 할 일을 삭제한 뒤 남은 할 일의 수입니다.");
});

test("버튼이 아닌 곳을 누르면 목록이 바뀌지 않는다", async () => {
  await click(row(1) + " span");
  await click("#todos");
  equal(texts().length, 3);
  equal(text("#left"), "2개 남음");
});

test("할 일에 입력한 HTML 태그는 문자 그대로 표시된다", async () => {
  await add("<i>메모</i>");
  equal(texts().at(-1), "<i>메모</i>");
});
`,
    hints: [
      "`render`부터 완성해 처음 화면을 맞춥니다. `todos.map(…)`에 전달하는 함수에서 `li`, `span`, 버튼 두 개를 만듭니다. `li.append(…)`로 `span`과 두 버튼을 `li`에 추가한 뒤 `li`를 반환합니다. 이렇게 만든 `li`의 배열 `items`를 `list.replaceChildren(...items)`로 목록에 넣습니다.",
      "`list`의 리스너는 `render` 바깥에서 한 번만 등록합니다. `render` 안에서 등록하면 다시 그릴 때마다 리스너가 하나씩 늘어납니다. 누른 버튼의 종류는 `event.target.closest(\".toggle\")`과 `event.target.closest(\".remove\")`로 구분합니다. `data-id`의 값은 문자열이므로 비교하기 전에 `Number()`로 변환합니다.",
      "`render`에서 `li.classList.toggle(\"done\", todo.done)`은 둘째 값이 참이면 클래스를 추가하고 거짓이면 제거합니다. 남은 할 일의 수는 `todos.filter((t) => !t.done).length`입니다.\n\n리스너에서는 `const li = event.target.closest(\"li\");`로 항목을 찾고, `if (!li) return;`으로 항목 바깥을 누른 경우를 끝냅니다. 번호는 `const id = Number(li.dataset.id);`로 구합니다.\n\n완료 버튼이면 `todos = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));`를 실행합니다. `{ ...t, done: !t.done }`은 `t`의 속성을 모두 복사하고 `done`만 반대로 바꾼 새 객체입니다. 삭제 버튼이면 `todos = todos.filter((t) => t.id !== id);`를 실행합니다. 배열을 바꾼 뒤에는 `render()`를 호출합니다.",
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
    title: "열 제목을 누르면 정렬되는 표",
    prompt: md`
상품 표의 열 제목을 누르면 그 열을 기준으로 정렬하는 화면을 완성합니다. HTML의 표에서 \`thead\`는 제목 부분, \`tbody\`는 내용 부분입니다. \`tr\`은 행, \`th\`는 제목 셀, \`td\`는 내용 셀입니다. 열 제목은 \`thead\` 안의 버튼입니다. 버튼의 \`data-key\`에는 정렬에 사용할 속성 이름(\`name\`, \`price\`, \`sold\`)이 저장되어 있습니다.

**사용하는 값**

- \`products\`: 상품 객체의 배열입니다. 객체의 \`name\`은 이름, \`price\`는 가격, \`sold\`는 판매량입니다.
- \`sortKey\`: 정렬 기준인 속성 이름입니다. 아직 정렬하지 않았으면 \`null\`입니다.
- \`ascending\`: 작은 것부터 정렬하면 \`true\`, 큰 것부터 정렬하면 \`false\`입니다.

**규칙**

1. 처음에는 \`products\`의 순서대로 표시합니다.
2. 열 제목을 누르면 그 열의 **작은 것부터** 정렬합니다. 같은 열 제목을 다시 누르면 큰 것부터, 또 누르면 다시 작은 것부터 정렬합니다.
3. 다른 열 제목을 누르면 그 열의 작은 것부터 정렬합니다.
4. 이름은 \`localeCompare\`로 가나다순으로 비교하고, 가격과 판매량은 수의 크기로 비교합니다.
5. 정렬한 열의 \`th\`에는 \`aria-sort\` 속성을 지정합니다. 작은 것부터이면 \`ascending\`, 큰 것부터이면 \`descending\`입니다. 다른 \`th\`에서는 이 속성을 제거합니다.
6. 원본 \`products\`의 순서는 바꾸지 않습니다.

\`aria-sort\`는 화면의 내용을 음성으로 읽는 프로그램에 정렬 방향을 알리는 속성입니다. 이 실습에서는 이 속성에 맞추어 열 제목 옆에 ▲나 ▼도 표시됩니다.

예를 들어 가격을 한 번 누르면 머그컵(9000), 접시(12000), 주전자(32000)의 순서가 됩니다. 한 번 더 누르면 주전자, 접시, 머그컵의 순서가 됩니다.
`,
    starter: js`
const products = [
  { name: "주전자", price: 32000, sold: 14 },
  { name: "머그컵", price: 9000, sold: 120 },
  { name: "접시", price: 12000, sold: 35 },
];

// 정렬 기준인 속성 이름입니다. null이면 아직 정렬하지 않은 상태입니다.
let sortKey = null;
// true이면 작은 것부터, false이면 큰 것부터 정렬합니다.
let ascending = true;

function render() {
  // TODO: products를 정렬한 새 배열을 만들고, 아래의 products 대신
  // 그 배열로 행을 만듭니다.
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

  // TODO: 정렬한 열의 th에는 aria-sort를 지정하고,
  // 다른 th에서는 제거합니다.
}

// TODO: thead에 click 리스너를 등록해 sortKey와 ascending을
// 바꾸고 render를 호출합니다.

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

test("처음에는 배열의 순서대로 표시한다", () => {
  equal(names(), ["주전자", "머그컵", "접시"]);
  equal(sorts(), [null, null, null], "아직 정렬하지 않았으므로 어느 th에도 aria-sort가 없어야 합니다.");
});

test("가격: 수의 크기로 비교해 작은 것부터 정렬한다", async () => {
  await click(head("price"));
  equal(names(), ["머그컵", "접시", "주전자"], "가격을 한 번 누른 뒤입니다.");
});

test("같은 열 제목을 다시 누르면 정렬 방향이 반대로 바뀐다", async () => {
  await click(head("price"));
  await click(head("price"));
  equal(names(), ["주전자", "접시", "머그컵"], "가격을 두 번 누른 뒤입니다.");
  await click(head("price"));
  equal(names(), ["머그컵", "접시", "주전자"], "가격을 세 번 누른 뒤입니다.");
});

test("다른 열 제목을 누르면 그 열의 작은 것부터 정렬한다", async () => {
  await click(head("price"));
  await click(head("price"));
  await click(head("sold"));
  equal(names(), ["주전자", "접시", "머그컵"], "가격을 두 번, 판매량을 한 번 누른 뒤입니다.");
});

test("이름: 가나다순으로 정렬한다", async () => {
  await click(head("name"));
  equal(names(), ["머그컵", "접시", "주전자"]);
});

test("aria-sort: 정렬한 열의 th에만 지정한다", async () => {
  await click(head("sold"));
  equal(sorts(), [null, null, "ascending"], "판매량을 한 번 누른 뒤입니다.");
  await click(head("sold"));
  equal(sorts(), [null, null, "descending"], "판매량을 두 번 누른 뒤입니다.");
  await click(head("name"));
  equal(sorts(), ["ascending", null, null], "이름을 누른 뒤입니다.");
});

test("원본 배열의 순서를 바꾸지 않는다", async () => {
  await click(head("price"));
  equal(products.map((p) => p.name), ["주전자", "머그컵", "접시"], "정렬한 뒤 products에 있는 상품의 순서입니다.");
});

test("열 제목 버튼이 아닌 곳을 누르면 순서가 바뀌지 않는다", async () => {
  await click("thead tr");
  equal(names(), ["주전자", "머그컵", "접시"]);
});
`,
    hints: [
      "화면은 `sortKey`(정렬할 열)와 `ascending`(정렬 방향) 두 변수에 따라 정해집니다. 열 제목을 누르면 리스너에서 두 변수만 바꾸고 `render`를 호출합니다. 정렬은 `render` 안에서 합니다. 먼저 `thead`에 리스너를 등록하고, 누른 버튼의 `dataset.key`를 출력해 확인합니다.",
      "누른 열이 `sortKey`와 같은지 먼저 비교합니다. 같으면 `ascending`을 반대로 바꾸고, 다르면 `true`로 바꿉니다. `sortKey`는 비교를 마친 뒤에 바꿉니다. 먼저 바꾸면 항상 같은 열로 판정합니다.\n\n`render`에서는 `sortKey`가 `null`이면 `products`를 그대로 사용합니다. 정렬할 때는 `sort` 대신 `toSorted`를 사용합니다. `sort`는 원본 배열의 순서를 바꾸고, `toSorted`는 정렬한 새 배열을 반환합니다.",
      "`toSorted`에는 두 상품 `a`와 `b`를 비교하는 함수를 전달합니다. 함수가 음수를 반환하면 `a`가 앞에, 양수를 반환하면 `b`가 앞에 놓입니다. 이름은 `a.name.localeCompare(b.name, \"ko\")`, 나머지는 `a[sortKey] - b[sortKey]`로 비교합니다. `a[sortKey]`는 `sortKey`에 저장된 이름의 속성을 읽는 표기입니다.\n\n비교 결과를 `diff`에 저장하고 `return ascending ? diff : -diff;`로 반환하면 두 방향을 모두 처리합니다. `aria-sort`는 `document.querySelectorAll(\"th\")`로 찾은 `th`를 하나씩 반복하면서 처리합니다. 안에 있는 버튼의 `dataset.key`가 `sortKey`와 같으면 `th.setAttribute(\"aria-sort\", \"ascending\")`처럼 정렬 방향을 지정합니다. 다르면 `th.removeAttribute(\"aria-sort\")`로 제거합니다.",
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
