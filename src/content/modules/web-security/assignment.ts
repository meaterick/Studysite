import { css, defineAssignment, html, js, md } from "../../kit";

export default defineAssignment({
  key: "web-todo-app",
  kind: "module",
  title: "할 일 앱",
  summary: md`
이 트랙에서 배운 HTML, CSS, 상태와 이벤트, 안전한 출력을 묶어 할 일 앱을 만듭니다. 파일은 다섯 개이고, 모든 파일을 합친 화면이 바로 아래에 나타납니다.

**핵심** 단계 세 개(화면의 뼈대, 상태의 규칙, 그리기와 이벤트)를 차례로 완료하면 쓸 수 있는 앱이 됩니다. **보충** 단계에서 새로 고쳐도 남게 저장하고 설계를 설명합니다.
`,
  requirements: [
    "마우스 없이 키보드만으로 할 일을 추가하고, 끝내고, 지울 수 있다.",
    "상태를 바꾸는 규칙은 `reducer` 하나에 있고, 화면은 언제나 상태에서 그린다.",
    "할 일에 태그를 적으면 태그의 글자가 그대로 보이고 코드로 실행되지 않는다.",
    "너비 320px에서도 옆으로 넘치지 않는다.",
    "모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "markup",
      title: "화면의 뼈대와 모양",
      tier: "core",
      instructions: md`
\`index.html\`을 뜻에 맞는 요소로 고치고([[lesson:html-structure-semantics]], [[lesson:forms-validation]]), \`style.css\`로 배치합니다([[lesson:css-flex-grid]], [[lesson:css-responsive]]). \`id\`는 뒤 단계에서 쓰므로 바꾸지 않습니다.

**index.html**
- 제목 \`할 일\`은 \`<h1>\`입니다.
- \`#add-form\`은 \`<form>\`이고, 안의 버튼은 \`type="submit"\`입니다.
- \`#new-todo\`에는 \`<label>\`로 이름을 붙입니다. 이름표의 글은 화면에 보여야 합니다.
- \`#filters\`에 \`role="group"\`과 \`aria-label="보기"\`, \`#summary\`에 \`role="status"\`를 적습니다.

**style.css**
- \`#new-todo\`와 추가 버튼은 한 줄에 놓이고, 입력 칸이 남는 너비를 차지합니다.
- 모든 버튼의 높이는 44px 이상입니다.
- \`#todos\`의 각 줄에서 삭제 버튼은 오른쪽 끝에 있습니다. 띄어쓰기 없는 긴 글도 줄을 바꾸어, 너비 320px에서 옆으로 넘치지 않습니다.
- 줄에 \`done\` 클래스가 있으면 글(\`span\`)에 취소선을 긋습니다.

목록에는 모양을 볼 예시가 하나 들어 있습니다. 셋째 단계에서 \`app.js\`가 상태로 바꾸어 그립니다.
`,
      cells: [
        {
          kind: "code",
          id: "markup-html",
          label: "index.html",
          lang: "html",
          starter: html`
<main>
  <!-- TODO: 제목을 h1로 바꿉니다. -->
  <div>할 일</div>

  <!-- TODO: form으로 바꾸고, 입력 칸에 보이는 이름표를 붙이고, 버튼을 만듭니다. -->
  <div id="add-form" class="row">
    <input id="new-todo" type="text" maxlength="100" autocomplete="off">
    <div>추가</div>
  </div>

  <!-- TODO: 묶음의 역할과 이름을 적습니다. -->
  <div id="filters" class="row">
    <button type="button" data-filter="all">모두</button>
    <button type="button" data-filter="active">남은 것</button>
    <button type="button" data-filter="done">끝낸 것</button>
  </div>

  <!-- TODO: 바뀔 때마다 낭독기가 읽도록 역할을 적습니다. -->
  <p id="summary"></p>

  <ul id="todos">
    <li class="done">
      <label><input type="checkbox" checked> <span>모양을 볼 예시</span></label>
      <button type="button" aria-label="모양을 볼 예시 삭제">삭제</button>
    </li>
  </ul>
  <p id="empty" hidden>보여 줄 할 일이 없습니다.</p>
</main>
`,
        },
        {
          kind: "code",
          id: "markup-css",
          label: "style.css",
          lang: "css",
          starter: css`
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; line-height: 1.5; }
main { max-width: 560px; margin: 0 auto; padding: 16px; }
input, button { font: inherit; }
#todos { padding: 0; list-style: none; }

/* TODO: .row의 요소를 한 줄에 놓고 8px씩 띄웁니다. 좁으면 다음 줄로 넘깁니다. */

/* TODO: 입력 칸이 남는 너비를 차지하게 합니다. */

/* TODO: 버튼의 높이를 44px 이상으로 합니다. */

/* TODO: 목록의 줄을 배치하고, 긴 글의 줄을 바꾸고, 끝낸 일에 취소선을 긋습니다. */
`,
        },
      ],
    },
    {
      id: "state",
      title: "상태를 바꾸는 규칙",
      tier: "core",
      instructions: md`
화면과 관계없는 규칙을 순수 함수 세 개로 완성합니다([[lesson:state-driven-render]], [[lesson:pure-functions-modules]]). 상태는 \`{ todos: [{ id, text, done }], filter }\`이고 \`filter\`는 \`"all"\`, \`"active"\`, \`"done"\` 가운데 하나입니다.

\`reducer(state, action)\`은 받은 상태를 고치지 않고 다음 상태를 돌려줍니다.

| 액션 | 하는 일 |
| --- | --- |
| \`{ type: "added", id, text }\` | 앞뒤 빈칸을 없앤 글로 끝에 넣습니다. 빈 글이면 **받은 상태를 그대로** 돌려줍니다. |
| \`{ type: "toggled", id }\` | \`done\`을 반대로 바꿉니다. |
| \`{ type: "removed", id }\` | 뺍니다. |
| \`{ type: "filterChanged", filter }\` | 보기를 바꿉니다. |
| \`{ type: "loaded", todos }\` | 할 일 전체를 바꿉니다. 보기는 그대로입니다. |
| 그 밖의 것 | \`모르는 동작: …\`이라는 오류를 던집니다. |

- \`visibleTodos(state)\`: 보기에 맞는 할 일의 배열입니다.
- \`summaryText(state)\`: 할 일이 없으면 \`""\`, 모두 끝냈으면 \`"모두 끝냈습니다."\`, 나머지는 \`"전체 3개 가운데 2개 남았습니다."\`처럼 적습니다. **보기와 관계없이** 전체를 셉니다.
`,
      cells: [
        {
          kind: "code",
          id: "state-code",
          label: "state.js",
          lang: "javascript",
          starter: js`
const initialState = { todos: [], filter: "all" };

function reducer(state, action) {
  // TODO: 액션의 종류마다 다음 상태를 만듭니다.
  return state;
}

function visibleTodos(state) {
  // TODO: 보기에 맞는 것만 고릅니다.
  return state.todos;
}

function summaryText(state) {
  // TODO: 남은 수를 셉니다.
  return "";
}

console.log(reducer(initialState, { type: "added", id: 1, text: " 장보기 " }));
`,
        },
      ],
    },
    {
      id: "view",
      title: "상태에서 그리고 이벤트로 바꾸기",
      tier: "core",
      instructions: md`
\`app.js\`가 상태를 화면에 그리고, 이벤트를 액션으로 바꿉니다([[lesson:ui-components]], [[lesson:list-rendering-delegation]]). 상태는 \`dispatch(action)\`으로만 바꿉니다.

**그리기**
- \`visibleTodos\`의 할 일마다 \`#todos\`에 예시와 같은 모양의 \`<li>\`를 넣습니다. 끝낸 일의 \`<li>\`에는 \`done\` 클래스가 있고 체크되어 있습니다.
- 글은 \`<span>\`에 **쓴 그대로** 보입니다([[lesson:xss-escaping]]). 삭제 버튼의 \`aria-label\`은 \`장보기 삭제\`처럼 할 일의 글을 담습니다.
- \`#summary\`에 요약을 적고, 보여 줄 것이 없을 때만 \`#empty\`를 보입니다(\`hidden\`).
- 고른 보기의 버튼만 \`aria-pressed="true"\`이고 나머지는 \`"false"\`입니다.

**이벤트**
- 폼을 제출하면 추가하고, 입력 칸을 비우고, 초점을 입력 칸에 둡니다. 새로 고쳐지면 안 됩니다.
- 체크 상자를 누르면 끝냄을 바꾸고, 삭제 버튼을 누르면 지운 뒤 초점을 입력 칸에 둡니다.
- 보기 버튼을 누르면 보기를 바꿉니다.
- 할 일의 \`id\`는 서로 겹치지만 않으면 됩니다.
`,
      cells: [
        {
          kind: "code",
          id: "view-code",
          label: "app.js",
          lang: "javascript",
          starter: js`
let state = initialState;
const listeners = [];                       // 상태가 바뀔 때마다 부를 함수(저장에 씁니다)

function dispatch(action) {
  state = reducer(state, action);
  render();
  for (const listen of listeners) listen(state);
}

function TodoItem(todo) {
  const li = document.createElement("li");
  // TODO: 체크 상자, 글, 삭제 버튼을 만들어 넣습니다.
  return li;
}

function render() {
  // TODO: 목록, 요약, 빈 안내, 보기 버튼을 상태에 맞춥니다.
}

// TODO: 폼, 목록, 보기 버튼의 이벤트를 등록합니다.

render();
`,
        },
      ],
    },
    {
      id: "storage",
      title: "저장하고 설계 설명하기",
      tier: "supplement",
      instructions: md`
\`storage.js\`가 할 일을 \`localStorage\`에 저장합니다([[lesson:browser-storage]]). \`app.js\`는 고치지 않습니다. 상태가 바뀔 때마다 부를 함수를 \`listeners\`에 넣고, 불러온 것은 \`dispatch\`로 전합니다.

- 저장하는 모양은 \`{ "version": 1, "todos": [{ "id", "text", "done" }] }\`이고 키는 \`web-todo-app\`입니다. 보기는 저장하지 않습니다.
- \`load()\`는 할 일의 배열을 돌려줍니다. 저장된 것이 없거나, JSON으로 읽을 수 없거나, \`version\`이 1이 아니거나, \`todos\`가 배열이 아니면 빈 배열입니다.
- 배열 안에서도 \`id\`가 없거나, \`text\`가 글이 아니거나, \`done\`이 참·거짓이 아닌 것은 버립니다.
- 새로 고친 뒤 추가한 할 일의 \`id\`가 저장된 것과 겹치지 않아야 합니다. 겹치면 \`app.js\`에서 번호를 만드는 방법을 고칩니다.
`,
      cells: [
        {
          kind: "code",
          id: "storage-code",
          label: "storage.js",
          lang: "javascript",
          starter: js`
const STORAGE_KEY = "web-todo-app";

function load() {
  // TODO: 저장된 것을 읽고 모양을 확인합니다.
  return [];
}

function save({ todos }) {
  // TODO: 버전과 함께 저장합니다.
}

// TODO: 저장된 할 일을 불러오고, 바뀔 때마다 저장합니다.
`,
        },
        {
          kind: "text",
          id: "storage-answer",
          prompt: "(1) 상태에 두지 않고 계산해서 보여 준 값 두 가지와 그렇게 한 까닭, (2) 할 일에 `<img src=x onerror=…>`를 적어도 실행되지 않는 까닭을 코드의 어느 줄에서 막았는지 짚어 설명, (3) 체크 상자를 키보드로 누르면 화면을 다시 그리면서 초점이 사라지는 까닭과 고치는 방법을 설명해 주십시오.",
          minChars: 250,
          template: "1. 계산해서 보여 준 값:\n\n2. 태그가 실행되지 않는 까닭:\n\n3. 초점이 사라지는 까닭과 고치는 방법:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "화면의 뼈대와 모양", points: 20, guide: "뜻에 맞는 요소와 이름표를 쓰고, 좁은 화면과 긴 글에서도 배치가 유지된다." },
    { id: "r2", label: "상태의 규칙", points: 25, guide: "모든 액션을 순수 함수로 처리하고, 보기와 요약을 상태에서 계산한다." },
    { id: "r3", label: "그리기와 이벤트", points: 30, guide: "화면이 언제나 상태와 같고, 키보드로 모든 일을 할 수 있으며, 적은 글이 코드로 실행되지 않는다." },
    { id: "r4", label: "저장", points: 10, guide: "새로 고쳐도 할 일이 남고, 깨지거나 모양이 다른 자료가 있어도 앱이 열린다." },
    { id: "r5", label: "설계 설명", points: 15, guide: "계산한 값의 까닭, 태그를 막은 자리, 초점이 사라지는 까닭과 고치는 방법을 자기 코드에 기대어 구체적으로 쓴다." },
  ],
  autoTests: [
    {
      id: "t-markup",
      taskId: "markup",
      title: "제목, 폼, 이름표, 역할",
      code: js`
equal($$("h1").map(text), ["할 일"], "h1의 글입니다.");
equal($("#add-form").tagName, "FORM", "#add-form의 요소입니다.");
equal($("#add-form button").type, "submit", "추가 버튼의 type입니다.");
equal($$("#add-form button").map(text), ["추가"]);
const label = $("#new-todo").labels[0];
ok(label && text(label) !== "" && visible(label), "입력 칸에 연결된, 보이는 이름표가 없습니다.");
equal([$("#filters").getAttribute("role"), $("#filters").getAttribute("aria-label")], ["group", "보기"], "#filters의 [role, aria-label]입니다.");
equal($("#summary").getAttribute("role"), "status", "#summary의 role입니다.");
`,
      hint: "이름표는 `<label for=\"new-todo\">`로 연결합니다. 요소의 이름을 바꿀 때는 닫는 태그도 함께 바꿉니다.",
    },
    {
      id: "t-style",
      taskId: "markup",
      title: "배치와 좁은 화면",
      code: js`
const sample = document.createElement("div");
sample.innerHTML = '<ul id="todos"><li class="done"><label><input type="checkbox"> <span></span></label><button type="button">삭제</button></li></ul>';
sample.querySelector("span").textContent = "longwordwithoutspaces".repeat(8);
$("#todos").replaceWith(sample.firstChild);
for (const width of [600, 320]) {
  await resize(width);
  ok(document.documentElement.scrollWidth <= width, "너비 " + width + "px에서 화면이 옆으로 넘칩니다. 내용의 너비: " + document.documentElement.scrollWidth + "px");
  const input = box("#new-todo");
  const add = box("#add-form button");
  ok(add.top < input.bottom && add.bottom > input.top && add.left >= input.right, "너비 " + width + "px에서 입력 칸과 추가 버튼이 한 줄이 아닙니다.");
  ok(input.width > add.width * 1.5, "너비 " + width + "px에서 입력 칸이 남는 너비를 차지하지 않습니다.");
  ok(box("#todos").right - box("#todos li button").right < 24, "너비 " + width + "px에서 삭제 버튼이 오른쪽 끝에 있지 않습니다.");
}
ok($$("button").every((b) => b.getBoundingClientRect().height >= 44), "높이가 44px보다 작은 버튼이 있습니다.");
ok(css("#todos li.done span", "text-decoration-line").includes("line-through"), "끝낸 일에 취소선이 없습니다.");
`,
      hint: "줄을 바꾸려면 `overflow-wrap: anywhere`가, flex 안에서 줄어들려면 `min-width: 0`이 필요합니다. 이름표를 폼 안에 두었다면 `flex-basis: 100%`로 한 줄을 차지하게 합니다.",
    },
    {
      id: "t-reducer",
      taskId: "state",
      title: "reducer: 추가, 끝냄, 삭제, 보기, 불러오기",
      code: js`
const freeze = (s) => Object.freeze({ ...s, todos: Object.freeze(s.todos.map(Object.freeze)) });
const s = freeze({ todos: [{ id: 1, text: "장보기", done: false }, { id: 2, text: "운동하기", done: true }], filter: "all" });
equal(reducer(s, { type: "added", id: 3, text: "  책 읽기 " }).todos.at(-1), { id: 3, text: "책 읽기", done: false });
ok(reducer(s, { type: "added", id: 3, text: "   " }) === s, "빈 글을 추가하면 받은 상태를 그대로 돌려주어야 합니다.");
equal(reducer(s, { type: "toggled", id: 2 }).todos.map((t) => t.done), [false, false], "2번을 바꾼 뒤의 done입니다.");
equal(reducer(s, { type: "removed", id: 1 }).todos.map((t) => t.id), [2]);
equal(reducer(s, { type: "filterChanged", filter: "done" }), { todos: s.todos, filter: "done" });
equal(reducer({ ...s, filter: "active" }, { type: "loaded", todos: [] }), { todos: [], filter: "active" }, "loaded는 보기를 바꾸지 않습니다.");
throws(() => reducer(s, { type: "add" }), "모르는 동작: add");
`,
      hint: "받은 상태는 얼려 두었으므로 `push`나 `todo.done = …`은 오류가 납니다. `{ ...state, todos: … }`로 새 상태를 만듭니다.",
    },
    {
      id: "t-derive",
      taskId: "state",
      title: "visibleTodos와 summaryText",
      code: js`
const todos = [{ id: 1, text: "가", done: false }, { id: 2, text: "나", done: true }, { id: 3, text: "다", done: false }];
const ids = (filter) => visibleTodos({ todos, filter }).map((t) => t.id);
equal([ids("all"), ids("active"), ids("done")], [[1, 2, 3], [1, 3], [2]], "[모두, 남은 것, 끝낸 것]의 id입니다.");
equal(summaryText({ todos, filter: "done" }), "전체 3개 가운데 2개 남았습니다.", "보기가 done이어도 전체를 셉니다.");
equal(summaryText({ todos: todos.filter((t) => t.done), filter: "all" }), "모두 끝냈습니다.");
equal(summaryText({ todos: [], filter: "all" }), "");
`,
      hint: "`summaryText`에서는 `visibleTodos`가 아니라 `state.todos`를 셉니다. 할 일이 없는 경우를 먼저 확인합니다.",
    },
    {
      id: "t-add",
      taskId: "view",
      title: "추가하고 이어서 쓰기",
      code: js`
equal($$("#todos li").length, 0, "처음에는 예시가 지워지고 빈 목록이어야 합니다.");
ok(visible("#empty"), "할 일이 없을 때 안내가 보이지 않습니다.");
await type("#new-todo", "장보기");
await press("#new-todo", "Enter");
ok(!left(), "폼을 제출할 때 페이지가 새로 열립니다.");
equal([$("#new-todo").value, document.activeElement === $("#new-todo")], ["", true], "추가한 뒤 [입력 칸의 글, 초점이 입력 칸에 있는가]입니다.");
await type("#new-todo", "   ");
await submit("#add-form");
await type("#new-todo", "운동하기");
await click("#add-form button");
equal($$("#todos li span").map(text), ["장보기", "운동하기"]);
equal(text("#summary"), "전체 2개 가운데 2개 남았습니다.");
ok(!visible("#empty"), "할 일이 있는데 빈 안내가 보입니다.");
`,
      hint: "폼의 `submit` 이벤트에서 `event.preventDefault()`를 먼저 부릅니다. 버튼의 `click`에 등록하면 Enter로는 추가되지 않습니다.",
    },
    {
      id: "t-change",
      taskId: "view",
      title: "끝내기와 지우기",
      code: js`
for (const value of ["장보기", "운동하기", "책 읽기"]) { await type("#new-todo", value); await submit("#add-form"); }
const shown = () => $$("#todos li").map((li) => [text(li.querySelector("span")), li.querySelector("input").checked, li.classList.contains("done")]);
await click("#todos li:nth-child(2) input");
equal(shown(), [["장보기", false, false], ["운동하기", true, true], ["책 읽기", false, false]], "운동하기를 끝낸 뒤 [글, 체크, done 클래스]입니다.");
equal(text("#summary"), "전체 3개 가운데 2개 남았습니다.");
await click('#todos button[aria-label="장보기 삭제"]');
equal(shown().map((x) => x[0]), ["운동하기", "책 읽기"], "장보기를 지운 뒤입니다.");
ok(document.activeElement === $("#new-todo"), "지운 뒤 초점이 입력 칸에 없습니다.");
await click("#todos li:nth-child(1) input");
equal(shown()[0], ["운동하기", false, false], "한 번 더 누르면 되돌아와야 합니다.");
`,
      hint: "줄마다 이벤트를 등록하거나, `#todos`에 한 번 등록하고 `li.dataset.id`로 어느 할 일인지 찾습니다. `dataset`의 값은 글입니다.",
    },
    {
      id: "t-filter",
      taskId: "view",
      title: "보기 바꾸기",
      code: js`
for (const value of ["가", "나", "다"]) { await type("#new-todo", value); await submit("#add-form"); }
await click("#todos li:nth-child(1) input");
const pressed = () => $$("#filters button").map((b) => b.getAttribute("aria-pressed"));
const names = () => $$("#todos li span").map(text);
equal(pressed(), ["true", "false", "false"], "처음의 aria-pressed입니다.");
await click('[data-filter="active"]');
equal([names(), pressed()], [["나", "다"], ["false", "true", "false"]], "남은 것을 볼 때 [글, aria-pressed]입니다.");
await click("#todos li:nth-child(1) input");
equal(names(), ["다"], "남은 것을 보면서 하나를 끝내면 목록에서 빠져야 합니다.");
await click('[data-filter="done"]');
equal(names(), ["가", "나"]);
equal(text("#summary"), "전체 3개 가운데 1개 남았습니다.");
await click("#todos li:nth-child(1) button");
await click("#todos li:nth-child(1) button");
ok(visible("#empty"), "끝낸 것을 모두 지웠을 때 빈 안내가 보이지 않습니다.");
`,
      hint: "`render`에서 버튼마다 `button.setAttribute(\"aria-pressed\", String(button.dataset.filter === state.filter))`를 부릅니다.",
    },
    {
      id: "t-safe",
      taskId: "view",
      title: "적은 글을 그대로 보여 주기",
      code: js`
const evil = '<img src=x onerror="window.hacked=1">"\'<b>굵게</b>&amp;';
await type("#new-todo", evil);
await submit("#add-form");
await wait(120);
equal(window.hacked, undefined, "할 일에 적은 코드가 실행되었습니다.");
equal($("#todos li span").textContent, evil, "화면에 보이는 글입니다.");
equal($("#todos li button").getAttribute("aria-label"), evil + " 삭제", "삭제 버튼의 이름입니다.");
equal($$("#todos img, #todos b").length, 0);
`,
      hint: "`innerHTML`로 줄을 만들지 말고 `document.createElement`와 `textContent`, `setAttribute`를 씁니다.",
    },
    {
      id: "t-state-view",
      taskId: "view",
      title: "화면은 언제나 상태와 같다",
      code: js`
dispatch({ type: "loaded", todos: [{ id: 7, text: "불러온 일", done: true }, { id: 9, text: "남은 일", done: false }] });
equal($$("#todos li").map((li) => [text(li.querySelector("span")), li.querySelector("input").checked]), [["불러온 일", true], ["남은 일", false]], "dispatch로 상태를 바꾼 뒤의 화면입니다.");
await click("#todos li:nth-child(1) input");
equal(state.todos, [{ id: 7, text: "불러온 일", done: false }, { id: 9, text: "남은 일", done: false }], "체크 상자를 누른 뒤의 상태입니다.");
dispatch({ type: "loaded", todos: [] });
equal([$$("#todos li").length, text("#summary"), visible("#empty")], [0, "", true], "빈 상태의 [줄의 수, 요약, 빈 안내]입니다.");
`,
      hint: "이벤트에서 화면을 직접 고치지 말고 `dispatch`만 부릅니다. 화면은 `render`가 상태에서 그립니다.",
    },
    {
      id: "t-save",
      taskId: "storage",
      title: "새로 고쳐도 남는다",
      code: js`
for (const value of ["장보기", "운동하기"]) { await type("#new-todo", value); await submit("#add-form"); }
await click("#todos li:nth-child(2) input");
const saved = JSON.parse(storage.getItem("web-todo-app"));
equal([saved?.version, saved?.todos?.map((t) => [t.text, t.done])], [1, [["장보기", false], ["운동하기", true]]], "저장한 [version, 할 일]입니다.");
await reload();
equal($$("#todos li").map((li) => [text(li.querySelector("span")), li.querySelector("input").checked]), [["장보기", false], ["운동하기", true]], "새로 고친 뒤의 화면입니다.");
for (const value of ["가", "나", "다"]) { await type("#new-todo", value); await submit("#add-form"); }
await click("#todos li:nth-child(5) input");
equal($$("#todos li input").map((el) => el.checked), [false, true, false, false, true], "새로 고친 뒤 추가한 마지막 할 일만 끝낸 화면입니다. 다른 것도 바뀌었으면 id가 겹친 것입니다.");
`,
      hint: "`listeners.push(save)`로 등록하고 `dispatch({ type: \"loaded\", todos: load() })`로 전합니다. id는 `crypto.randomUUID()`나 지금 있는 가장 큰 번호보다 1 큰 수로 만듭니다.",
    },
    {
      id: "t-broken",
      taskId: "storage",
      title: "깨진 자료가 있어도 열린다",
      code: js`
const good = { id: 1, text: "남길 것", done: false };
for (const value of ["{깨진 글", "null", "[]", '{"version":2,"todos":[]}', '{"version":1,"todos":"글"}']) {
  storage.setItem("web-todo-app", value);
  equal(load(), [], "저장된 글이 " + value + "일 때 load()의 결과입니다.");
}
storage.removeItem("web-todo-app");
equal(load(), [], "저장된 것이 없을 때입니다.");
storage.setItem("web-todo-app", JSON.stringify({ version: 1, todos: [good, null, { id: 2, text: 3, done: false }, { text: "id 없음", done: true }, { id: 4, text: "done 없음" }] }));
equal(load().map((t) => t.text), ["남길 것"], "모양이 맞는 것만 남겨야 합니다.");
await reload();
equal($$("#todos li span").map(text), ["남길 것"], "새로 고친 뒤의 화면입니다.");
`,
      hint: "`JSON.parse`는 `try`로 감쌉니다. `null`도 올바른 JSON이므로 `saved?.version`처럼 읽습니다. 배열 안의 `null`도 `t?.id`로 확인합니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      lang: "javascript",
      title: "찾은 글자를 안전하게 강조하기",
      prompt: md`
검색어와 맞는 부분을 \`<mark>\`로 감싸 보여 주는 \`highlight(element, text, query)\`를 만듭니다. \`element\`의 내용을 바꿉니다.

- 대소문자를 구별하지 않고, 화면에는 **원래 글자**를 보여 줍니다. 여러 번 나오면 모두 감쌉니다.
- \`query\`의 앞뒤 빈칸은 없앱니다. 빈 글이면 강조 없이 글만 보여 줍니다.
- 검색어의 \`.\`, \`*\`, \`(\` 같은 글자도 글자 그대로 찾습니다.
- 글과 검색어에 든 태그는 글자로 보입니다. \`<mark>\` 말고 다른 요소가 생기면 안 됩니다.
`,
      starter: js`
function highlight(element, text, query) {
  // TODO: 글자 조각과 <mark>를 차례로 넣습니다.
  element.innerHTML = text.replace(query, "<mark>" + query + "</mark>");
}

const input = document.querySelector("#q");
const show = () => highlight(document.querySelector("#result"), "JavaScript와 Java는 다른 언어이다. <b>java</b>", input.value);
input.addEventListener("input", show);
show();
`,
      page: {
        html: `<label>찾을 글 <input id="q" value="java"></label>
<p id="result"></p>
`,
        css: `mark { background: gold; }
`,
      },
      tests: js`
const p = document.createElement("p");
document.body.append(p);
const go = (textValue, query) => { highlight(p, textValue, query); return [p.textContent, [...p.querySelectorAll("mark")].map((m) => m.textContent)]; };

test("맞는 부분을 모두 감싼다", () => {
  equal(go("사과와 풋사과", "사과"), ["사과와 풋사과", ["사과", "사과"]], "[글 전체, 강조한 글자]입니다.");
  equal(go("사과", "배"), ["사과", []]);
});

test("대소문자를 구별하지 않고 원래 글자를 보여 준다", () => {
  equal(go("JavaScript와 java", "JAVA"), ["JavaScript와 java", ["Java", "java"]]);
});

test("빈 검색어", () => {
  equal([go("사과", ""), go("사과", "   ")], [["사과", []], ["사과", []]]);
  equal(go("사과", " 사 "), ["사과", ["사"]], "앞뒤에 빈칸이 있는 검색어입니다.");
});

test("특별한 글자도 글자 그대로 찾는다", () => {
  equal(go("a.b a+b (c) $&", "."), ["a.b a+b (c) $&", ["."]]);
  equal(go("a.b a+b (c) $&", "(c"), ["a.b a+b (c) $&", ["(c"]]);
  equal(go("a.b a+b (c) $&", "$&"), ["a.b a+b (c) $&", ["$&"]]);
});

test("태그를 만들지 않는다", async () => {
  equal(go('<img src=x onerror="window.bad=1">', "img"), ['<img src=x onerror="window.bad=1">', ["img"]]);
  equal(go("a<b>c", "<b>"), ["a<b>c", ["<b>"]]);
  await wait(100);
  equal([window.bad, p.querySelectorAll(":not(mark)").length], [undefined, 0], "[실행된 흔적, mark가 아닌 요소의 수]입니다.");
});

test("입력할 때마다 화면이 바뀐다", async () => {
  await type("#q", "다른");
  equal($$("#result mark").map(text), ["다른"]);
});
`,
      hints: [
        "HTML을 글로 이어 붙이지 않으면 태그 문제가 사라집니다. 글을 앞에서부터 읽으며 '맞지 않은 조각'과 '맞은 조각'으로 나누고, 앞의 것은 글자 노드로, 뒤의 것은 `mark` 요소로 넣습니다.",
        "맞는 자리는 둘 다 소문자로 바꾸어 `indexOf(query, 시작 자리)`로 찾고, 자를 때는 원래 글을 씁니다. `indexOf`는 특별한 글자도 글자 그대로 찾습니다. 검색어가 비었으면 `indexOf`가 언제나 찾으므로 먼저 끝냅니다.",
        "`const parts = []; let from = 0; let at; while ((at = lower.indexOf(q, from)) >= 0) { parts.push(text.slice(from, at), mark(text.slice(at, at + q.length))); from = at + q.length; }` 뒤에 `element.replaceChildren(...parts, text.slice(from));`을 부릅니다. `replaceChildren`은 글을 글자 노드로 넣습니다.",
      ],
      solution: js`
function highlight(element, text, query) {
  const q = query.trim().toLowerCase();
  if (q === "") {
    element.textContent = text;
    return;
  }
  const lower = text.toLowerCase();
  const parts = [];
  let from = 0;
  let at;
  while ((at = lower.indexOf(q, from)) >= 0) {
    const mark = document.createElement("mark");
    mark.textContent = text.slice(at, at + q.length);
    parts.push(text.slice(from, at), mark);
    from = at + q.length;
  }
  element.replaceChildren(...parts, text.slice(from));
}

const input = document.querySelector("#q");
const show = () => highlight(document.querySelector("#result"), "JavaScript와 Java는 다른 언어이다. <b>java</b>", input.value);
input.addEventListener("input", show);
show();
`,
    },
    {
      key: "ch2",
      lang: "javascript",
      title: "먼저 바꾸고 실패하면 되돌리기",
      prompt: md`
서버에 저장되기를 기다리지 않고 화면을 먼저 바꾸는 저장소 \`createTodoStore(todos, api, onError)\`를 만듭니다. \`todos\`는 \`[{ id, text, done }]\`이고 받은 배열과 객체는 고치지 않습니다.

- \`list()\`: 지금의 할 일 배열입니다.
- \`toggle(id)\`: \`done\`을 **바로** 바꾸고 \`api.save(id, { done })\`을 부릅니다.
- \`remove(id)\`: **바로** 빼고 \`api.remove(id)\`를 부릅니다.
- \`api\`의 함수는 프로미스를 돌려줍니다. 거절되면 **그 변경만** 되돌리고 \`onError(오류)\`를 부릅니다. 기다리는 동안 한 다른 변경은 남아야 합니다.
  - 끝냄은 원래의 \`done\`으로 되돌립니다. 그동안 그 할 일이 지워졌으면 다시 만들지 않습니다.
  - 지운 것은 **원래 자리**에 다시 넣습니다. 앞에 있던 것이 그동안 지워졌으면 목록에 맞게 당겨도 됩니다.
- \`toggle\`과 \`remove\`는 서버의 답을 처리한 뒤 끝나는 프로미스를 돌려주고, 실패해도 거절되지 않습니다. 없는 \`id\`이면 \`api\`를 부르지 않습니다.
`,
      starter: js`
function createTodoStore(todos, api, onError) {
  let items = todos;
  return {
    list: () => items,
    async toggle(id) {
      // TODO: 먼저 바꾸고 저장합니다. 실패하면 이 변경만 되돌립니다.
    },
    async remove(id) {
      // TODO: 먼저 빼고 지웁니다. 실패하면 원래 자리에 넣습니다.
    },
  };
}

const api = { save: async () => {}, remove: async () => { throw new Error("서버가 거절했습니다."); } };
const store = createTodoStore([{ id: 1, text: "장보기", done: false }], api, (error) => console.log("되돌림:", error.message));
await store.toggle(1);
await store.remove(1);
console.log(store.list());
`,
      tests: js`
const start = () => Object.freeze([1, 2, 3].map((id) => Object.freeze({ id, text: "일" + id, done: false })));
const setup = () => {
  const calls = [];
  const errors = [];
  const make = (name) => (...args) => new Promise((resolve, reject) => { calls.push({ name, args, ok: () => resolve(), fail: () => reject(new Error(name + " 실패")) }); });
  const store = createTodoStore(start(), { save: make("save"), remove: make("remove") }, (error) => errors.push(error.message));
  return { store, calls, errors, view: () => store.list().map((t) => t.id + (t.done ? "끝" : "")).join(" ") };
};

test("toggle: 기다리지 않고 바꾼다", async () => {
  const { store, calls, view } = setup();
  const done = store.toggle(2);
  equal(view(), "1 2끝 3", "서버가 답하기 전의 목록입니다.");
  equal([calls.length, calls[0]?.args], [1, [2, { done: true }]], "[부른 횟수, api.save가 받은 값]입니다.");
  calls[0].ok();
  await done;
  equal(view(), "1 2끝 3");
});

test("remove: 기다리지 않고 뺀다", async () => {
  const { store, calls, view } = setup();
  const done = store.remove(1);
  equal([view(), calls[0]?.name, calls[0]?.args], ["2 3", "remove", [1]]);
  calls[0].ok();
  await done;
  equal(view(), "2 3");
});

test("실패하면 되돌리고 알린다", async () => {
  const { store, calls, errors, view } = setup();
  const a = store.toggle(2);
  calls[0].fail();
  await a;
  equal([view(), errors], ["1 2 3", ["save 실패"]], "끝내기에 실패한 뒤입니다.");
  const b = store.remove(2);
  calls[1].fail();
  await b;
  equal([view(), errors], ["1 2 3", ["save 실패", "remove 실패"]], "지우기에 실패한 뒤입니다. 원래 자리에 있어야 합니다.");
});

test("그동안 한 다른 변경은 남긴다", async () => {
  const { store, calls, view } = setup();
  const a = store.toggle(1);
  const b = store.toggle(3);
  const c = store.remove(2);
  equal(view(), "1끝 3끝");
  calls[0].fail();
  calls[1].ok();
  calls[2].fail();
  await Promise.all([a, b, c]);
  equal(view(), "1 2 3끝", "1번 끝내기와 2번 지우기만 실패한 뒤입니다.");
});

test("그동안 지운 것을 다시 만들지 않는다", async () => {
  const { store, calls, view } = setup();
  const a = store.toggle(2);
  const b = store.remove(2);
  calls[1].ok();
  await b;
  calls[0].fail();
  await a;
  equal(view(), "1 3");
});

test("없는 id이면 부르지 않는다", async () => {
  const { store, calls, errors, view } = setup();
  await store.toggle(99);
  await store.remove(99);
  equal([calls.length, errors.length, view()], [0, 0, "1 2 3"]);
});
`,
      hints: [
        "되돌릴 때 '바꾸기 전의 목록 전체'를 넣으면 그동안 한 다른 변경까지 사라집니다. 지금 목록에서 그 할 일 하나만 고칩니다.",
        "`toggle`은 바꾸기 전의 `done`을, `remove`는 지운 객체와 자리를 기억해 둡니다. `api`를 부르기 전에 목록을 바꾸고, `await`는 `try` 안에 둡니다.",
        "되돌리는 코드는 `items = items.map((t) => (t.id === id ? { ...t, done: before } : t));`와 `items = items.toSpliced(index, 0, removed);`입니다. 지워진 할 일은 `map`에서 만나지 않으므로 다시 생기지 않습니다.",
      ],
      solution: js`
function createTodoStore(todos, api, onError) {
  let items = todos;
  return {
    list: () => items,
    async toggle(id) {
      const target = items.find((t) => t.id === id);
      if (!target) return;
      const setDone = (done) => { items = items.map((t) => (t.id === id ? { ...t, done } : t)); };
      setDone(!target.done);
      try {
        await api.save(id, { done: !target.done });
      } catch (error) {
        setDone(target.done);
        onError(error);
      }
    },
    async remove(id) {
      const index = items.findIndex((t) => t.id === id);
      if (index < 0) return;
      const removed = items[index];
      items = items.toSpliced(index, 1);
      try {
        await api.remove(id);
      } catch (error) {
        items = items.toSpliced(index, 0, removed);
        onError(error);
      }
    },
  };
}

const api = { save: async () => {}, remove: async () => { throw new Error("서버가 거절했습니다."); } };
const store = createTodoStore([{ id: 1, text: "장보기", done: false }], api, (error) => console.log("되돌림:", error.message));
await store.toggle(1);
await store.remove(1);
console.log(store.list());
`,
    },
  ],
  gradingNotes: md`
- 자동 테스트가 확인하지 않는 것: 초점이 있는 요소의 테두리가 보이는지, 글자와 배경의 대비, 코드의 이름과 나눔.
- 키보드만으로 추가(Tab, Enter), 끝내기(Space), 삭제(Enter)를 해 봅니다. 체크 상자를 누른 뒤 초점이 사라지는 것은 감점하지 않되, 설계 설명의 3번에서 까닭을 알고 있는지 봅니다.
- 설계 설명 1번의 예: 남은 수, 보기에 맞는 목록, 빈 안내의 표시 여부. 상태에 함께 두면 둘이 어긋날 수 있다는 까닭이 있어야 합니다.
- 설계 설명 2번은 \`textContent\`와 \`setAttribute\`를 쓴 줄을 짚어야 합니다. "태그를 지웠다"는 답은 틀린 이해입니다.
- 설계 설명 3번은 요소를 새로 만들어 넣는 것이 원인이라는 설명과, 그린 뒤 초점을 되돌리거나 key로 같은 요소를 다시 쓰는 방법 가운데 하나가 있으면 됩니다.
`,
});
