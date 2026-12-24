import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "네 가지 상태를 보여 주는 목록",
    prompt: md`
\`GET /api/todos\`로 할 일을 받아 \`#view\`에 보여 줍니다. 상태마다 보여 줄 것은 다음과 같습니다.

| 상태 | \`#view\`에 보여 줄 것 |
| --- | --- |
| 불러오는 중 | \`불러오는 중…\` |
| 성공 | \`<ul>\` 안에 할 일마다 \`<li>\` 하나(제목만) |
| 빈 배열 | \`할 일이 없습니다\` |
| 실패 | \`불러오지 못했습니다\`와 글이 \`다시 시도\`인 \`<button class="retry">\` |

- 페이지를 열 때, \`#refresh\`를 누를 때, \`.retry\`를 누를 때 불러옵니다. 셋 다 같은 함수를 씁니다.
- 서버가 오류로 답한 경우와 연결이 끊긴 경우를 모두 실패로 칩니다.
- 새로 불러올 때는 앞에 보이던 것이 남지 않습니다.
`,
    starter: js`
const view = document.querySelector("#view");

async function load() {
  // TODO: 네 가지 상태를 모두 보여 줍니다. 지금은 성공만 처리합니다.
  const response = await fetch("/api/todos");
  const todos = await response.json();
  const ul = document.createElement("ul");
  for (const todo of todos) {
    const li = document.createElement("li");
    li.textContent = todo.title;
    ul.append(li);
  }
  view.append(ul);
}

document.querySelector("#refresh").addEventListener("click", load);

load();
`,
    page: {
      html: `<button id="refresh">새로 고침</button>
<div id="view" aria-live="polite"></div>
`,
      css: `#view { min-height: 80px; margin-top: 8px; }
.retry { display: block; margin-top: 8px; }
`,
    },
    tests: js`
const items = () => $$("#view li").map(text);
const opened = async () => { clock.start(); await clock.tick(100); };

test("처음 열면 불러와 보여 준다", async () => {
  await opened();
  equal(items(), ["장보기", "운동하기", "책 읽기"]);
});

test("불러오는 동안 안내만 보여 준다", async () => {
  await opened();
  server.on("GET /api/todos", { json: [{ id: 1, title: "새 할 일", done: false }], delay: 1000 });
  await click("#refresh");
  equal(text("#view"), "불러오는 중…", "새로 고침을 누른 직후의 #view입니다.");
  await clock.tick(1000);
  equal(items(), ["새 할 일"], "답이 온 뒤의 목록입니다. 앞의 목록이나 안내가 남아 있으면 안 됩니다.");
  ok(!text("#view").includes("불러오는 중"), "답이 온 뒤에도 '불러오는 중…'이 남아 있습니다.");
});

test("비어 있으면 없다고 알린다", async () => {
  await opened();
  server.on("GET /api/todos", { json: [] });
  await click("#refresh");
  await clock.tick(100);
  equal(text("#view"), "할 일이 없습니다");
});

test("서버가 500으로 답하면 다시 시도 버튼이 있다", async () => {
  await opened();
  server.on("GET /api/todos", { status: 500, json: { error: "점검 중" } });
  await click("#refresh");
  await clock.tick(100);
  ok(text("#view").includes("불러오지 못했습니다"), "500을 받은 뒤 #view의 글: " + text("#view"));
  equal(text("#view button.retry"), "다시 시도");
});

test("연결이 끊겨도 같은 안내를 보여 준다", async () => {
  await opened();
  server.on("GET /api/todos", { offline: true });
  await click("#refresh");
  await clock.tick(100);
  ok(text("#view").includes("불러오지 못했습니다"), "연결이 끊긴 뒤 #view의 글: " + text("#view"));
  ok(visible(".retry"), "다시 시도 버튼이 보이지 않습니다.");
});

test("다시 시도하면 불러온다", async () => {
  await opened();
  server.on("GET /api/todos", [{ status: 500, json: {} }, { json: [{ id: 9, title: "살아났다", done: false }], delay: 300 }]);
  await click("#refresh");
  await clock.tick(100);
  await click(".retry");
  equal(text("#view"), "불러오는 중…", "다시 시도를 누른 직후입니다.");
  await clock.tick(300);
  equal(items(), ["살아났다"]);
  equal($$(".retry").length, 0, "성공한 뒤 남은 다시 시도 버튼의 수입니다.");
});
`,
    hints: [
      "`load`를 시작하자마자 안내를 쓰고, 요청과 읽기를 `try`로 감쌉니다. 성공하면 배열의 길이로 '비어 있음'을 나눕니다.",
      "`fetch`는 500에서 오류를 던지지 않으므로 `response.ok`를 확인해 직접 던져야 `catch`로 갑니다. `append`는 앞의 것을 남기므로 `replaceChildren`이나 `textContent`로 바꿉니다.",
      "실패에서는 `const button = document.createElement(\"button\"); button.className = \"retry\"; button.textContent = \"다시 시도\"; button.addEventListener(\"click\", load); view.replaceChildren(\"불러오지 못했습니다\", button);`을 실행합니다.",
    ],
    solution: js`
const view = document.querySelector("#view");

function showList(todos) {
  if (todos.length === 0) {
    view.textContent = "할 일이 없습니다";
    return;
  }
  const ul = document.createElement("ul");
  for (const todo of todos) {
    const li = document.createElement("li");
    li.textContent = todo.title;
    ul.append(li);
  }
  view.replaceChildren(ul);
}

function showError() {
  const button = document.createElement("button");
  button.className = "retry";
  button.textContent = "다시 시도";
  button.addEventListener("click", load);
  view.replaceChildren("불러오지 못했습니다", button);
}

async function load() {
  view.textContent = "불러오는 중…";
  let todos;
  try {
    const response = await fetch("/api/todos");
    if (!response.ok) throw new Error(\`요청 실패: \${response.status}\`);
    todos = await response.json();
  } catch (error) {
    console.error(error);
    showError();
    return;
  }
  showList(todos);
}

document.querySelector("#refresh").addEventListener("click", load);

load();
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "두 번 눌러도 하나만 저장되는 폼",
    prompt: md`
할 일을 서버에 저장하는 폼을 완성합니다. 제출하면 \`POST /api/todos\`에 \`{ title }\`을 JSON으로 보냅니다.

- 보내는 동안 버튼은 눌리지 않고(\`disabled\`) 글은 \`저장하는 중…\`입니다. 끝나면 성공이든 실패든 \`추가\`로 돌아옵니다.
- **성공하면** 서버가 돌려준 할 일의 제목을 \`#todos\`의 끝에 \`<li>\`로 더하고 입력 칸을 비웁니다.
- **서버가 거절하면** 본문의 \`error\`를 \`#error\`에 씁니다.
- **연결이 끊기면** \`#error\`에 \`연결을 확인하고 다시 시도해 주세요.\`라고 씁니다.
- 실패하면 입력한 글을 그대로 둡니다. 다시 보낼 때는 이전 안내를 먼저 지웁니다.
`,
    starter: js`
const form = document.querySelector("#add");
const input = document.querySelector("#title");
const button = document.querySelector("#add button");
const error = document.querySelector("#error");

function showTodo(todo) {
  const li = document.createElement("li");
  li.textContent = todo.title;
  document.querySelector("#todos").append(li);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  // TODO: 보내는 동안의 버튼, 성공, 두 종류의 실패를 처리합니다.
});
`,
    page: {
      html: `<form id="add">
  <label for="title">새 할 일</label><br>
  <input id="title" name="title" aria-describedby="error">
  <button>추가</button>
</form>
<p id="error" role="alert"></p>
<ul id="todos"></ul>
`,
      css: `#error { min-height: 20px; color: firebrick; }
`,
    },
    tests: js`
const send = async (title) => { await type("#title", title); await click("#add button"); };
const posts = () => server.requests.filter((r) => r.method === "POST");
const button = () => [$("#add button").disabled, text("#add button")];

test("성공: 보내고, 목록에 더하고, 칸을 비운다", async () => {
  clock.start();
  await send("청소하기");
  await clock.tick(100);
  equal(posts().map((r) => [r.path, r.body]), [["/api/todos", '{"title":"청소하기"}']], "보낸 [주소, 본문]입니다.");
  equal($$("#todos li").map(text), ["청소하기"]);
  equal($("#title").value, "", "성공한 뒤 입력 칸의 값입니다.");
});

test("서버가 돌려준 제목을 쓴다", async () => {
  clock.start();
  await send("  빨래  ");
  await clock.tick(100);
  equal($$("#todos li").map(text), ["빨래"], "서버는 앞뒤의 빈칸을 없애 저장합니다.");
});

test("보내는 동안 버튼이 막히고 끝나면 돌아온다", async () => {
  clock.start();
  server.on("POST /api/todos", { status: 201, json: { id: 4, title: "청소하기", done: false }, delay: 1000 });
  await send("청소하기");
  equal(button(), [true, "저장하는 중…"], "보내는 동안의 [disabled, 글]입니다.");
  await clock.tick(1000);
  equal(button(), [false, "추가"], "끝난 뒤의 [disabled, 글]입니다.");
});

test("빠르게 여러 번 눌러도 한 번만 보낸다", async () => {
  clock.start();
  await send("청소하기");
  await click("#add button");
  await click("#add button");
  await clock.tick(200);
  equal(posts().length, 1, "세 번 눌렀을 때 보낸 요청의 수입니다.");
});

test("서버가 거절하면 안내를 보여 주고 글을 남긴다", async () => {
  clock.start();
  server.on("POST /api/todos", { status: 400, json: { error: "제목이 너무 깁니다." } });
  await send("아주 긴 제목");
  await clock.tick(100);
  equal(text("#error"), "제목이 너무 깁니다.");
  equal($("#title").value, "아주 긴 제목", "실패한 뒤 입력 칸의 값입니다.");
  equal([$$("#todos li").length, ...button()], [0, false, "추가"], "[목록의 수, disabled, 버튼의 글]입니다.");
});

test("연결이 끊기면 다시 시도하라고 알린다", async () => {
  clock.start();
  server.on("POST /api/todos", { offline: true });
  await send("청소하기");
  await clock.tick(100);
  equal(text("#error"), "연결을 확인하고 다시 시도해 주세요.");
  equal(button(), [false, "추가"], "실패한 뒤의 [disabled, 글]입니다.");
});

test("다시 보내면 이전 안내를 지운다", async () => {
  clock.start();
  server.on("POST /api/todos", [{ offline: true }, { status: 201, json: { id: 4, title: "청소하기", done: false }, delay: 500 }]);
  await send("청소하기");
  await clock.tick(100);
  await click("#add button");
  equal(text("#error"), "", "다시 보내는 동안의 안내입니다.");
  await clock.tick(500);
  equal($$("#todos li").map(text), ["청소하기"]);
});
`,
    hints: [
      "처리의 틀은 '버튼 막기, 안내 지우기 → `try`에서 보내기 → `catch`에서 안내 → `finally`에서 버튼 풀기'입니다. 틀을 먼저 적고 안을 채웁니다.",
      "연결이 끊기면 `fetch` 자체가 던지고, 서버가 거절하면 `response.ok`가 거짓입니다. 두 경우의 안내가 다르므로 `fetch`에서 난 오류인지 구별해야 합니다.",
      "거절은 `const result = await response.json(); if (!response.ok) { error.textContent = result.error; return; }`로 처리합니다. `return`해도 `finally`는 실행됩니다. 이렇게 하면 `catch`로 오는 것은 연결이 끊긴 경우입니다.",
    ],
    solution: js`
const form = document.querySelector("#add");
const input = document.querySelector("#title");
const button = document.querySelector("#add button");
const error = document.querySelector("#error");

function showTodo(todo) {
  const li = document.createElement("li");
  li.textContent = todo.title;
  document.querySelector("#todos").append(li);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  button.textContent = "저장하는 중…";
  error.textContent = "";
  try {
    const response = await fetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: input.value }),
    });
    const result = await response.json();
    if (!response.ok) {
      error.textContent = result.error;
      return;
    }
    showTodo(result);
    input.value = "";
  } catch (cause) {
    console.error(cause);
    error.textContent = "연결을 확인하고 다시 시도해 주세요.";
  } finally {
    button.disabled = false;
    button.textContent = "추가";
  }
});
`,
  },
]);
