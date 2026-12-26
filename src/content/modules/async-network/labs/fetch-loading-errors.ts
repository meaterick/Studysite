import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "네 가지 상태를 표시하는 할 일 목록",
    prompt: md`
\`GET /api/todos\`로 할 일 목록을 요청하고, 요청의 상태에 따라 \`#view\`의 내용을 바꾸는 함수 \`load()\`를 완성합니다. \`load\`는 전달받는 값도 반환하는 값도 없습니다. 결과는 화면에 표시합니다.

**상태마다 \`#view\`에 표시할 내용**

| 상태 | 표시할 내용 |
| --- | --- |
| 불러오는 중 | 문장 \`불러오는 중…\`. \`…\`는 점 세 개가 아니라 문자 하나이므로 복사해 씁니다. |
| 성공 | \`<ul>\` 하나. 그 안에 할 일마다 제목만 들어 있는 \`<li>\`를 하나씩 넣습니다. |
| 비어 있음(빈 배열) | 문장 \`할 일이 없습니다\` |
| 실패 | 문장 \`불러오지 못했습니다\`와 \`<button class="retry">\` 하나. 버튼의 텍스트는 \`다시 시도\`입니다. |

**규칙**

1. 페이지를 열었을 때, \`새로고침\` 버튼(\`#refresh\`)을 눌렀을 때, \`다시 시도\` 버튼(\`.retry\`)을 눌렀을 때 모두 \`load\`를 호출합니다. 앞의 두 경우를 처리하는 코드는 시작 코드에 있습니다.
2. 서버가 실패로 응답한 경우와 연결이 끊긴 경우를 모두 실패로 처리합니다.
3. 새로 불러올 때는 앞에 표시한 목록이나 안내를 남기지 않습니다.

**예**

서버가 상태 코드 500으로 응답하면 \`불러오지 못했습니다\`와 \`다시 시도\` 버튼이 표시됩니다. 이 버튼을 누르면 바로 \`불러오는 중…\`으로 바뀌고, 응답에 성공하면 목록이 표시됩니다.
`,
    starter: js`
const view = document.querySelector("#view");

async function load() {
  // TODO: 네 가지 상태를 모두 표시합니다. 지금은 성공한 경우만 처리합니다.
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
      html: `<button id="refresh">새로고침</button>
<div id="view" aria-live="polite"></div>
`,
      css: `#view { min-height: 80px; margin-top: 8px; }
.retry { display: block; margin-top: 8px; }
`,
    },
    tests: js`
const items = () => $$("#view li").map(text);
const opened = async () => { clock.start(); await clock.tick(100); };

test("페이지를 열면 할 일 목록을 표시한다", async () => {
  await opened();
  equal(items(), ["장보기", "운동하기", "책 읽기"]);
});

test("응답을 기다리는 동안 안내 문장만 표시한다", async () => {
  await opened();
  server.on("GET /api/todos", { json: [{ id: 1, title: "새 할 일", done: false }], delay: 1000 });
  await click("#refresh");
  equal(text("#view"), "불러오는 중…", "새로고침 버튼을 누른 직후 #view의 텍스트입니다.");
  await clock.tick(1000);
  equal(items(), ["새 할 일"], "응답이 도착한 뒤의 목록입니다. 앞의 목록이나 안내가 남아 있으면 안 됩니다.");
  ok(!text("#view").includes("불러오는 중"), "응답이 도착한 뒤에도 '불러오는 중…'이 남아 있습니다.");
});

test("빈 배열을 받으면 할 일이 없다고 표시한다", async () => {
  await opened();
  server.on("GET /api/todos", { json: [] });
  await click("#refresh");
  await clock.tick(100);
  equal(text("#view"), "할 일이 없습니다");
});

test("서버가 500으로 응답하면 실패 안내와 다시 시도 버튼을 표시한다", async () => {
  await opened();
  server.on("GET /api/todos", { status: 500, json: { error: "점검 중" } });
  await click("#refresh");
  await clock.tick(100);
  ok(text("#view").includes("불러오지 못했습니다"), "500 응답을 받은 뒤 #view의 텍스트: " + text("#view"));
  equal(text("#view button.retry"), "다시 시도");
});

test("연결이 끊겨도 실패 안내와 다시 시도 버튼을 표시한다", async () => {
  await opened();
  server.on("GET /api/todos", { offline: true });
  await click("#refresh");
  await clock.tick(100);
  ok(text("#view").includes("불러오지 못했습니다"), "연결이 끊긴 뒤 #view의 텍스트: " + text("#view"));
  ok(visible(".retry"), "다시 시도 버튼이 보이지 않습니다.");
});

test("다시 시도 버튼을 누르면 목록을 다시 불러온다", async () => {
  await opened();
  server.on("GET /api/todos", [{ status: 500, json: {} }, { json: [{ id: 9, title: "빨래하기", done: false }], delay: 300 }]);
  await click("#refresh");
  await clock.tick(100);
  await click(".retry");
  equal(text("#view"), "불러오는 중…", "다시 시도 버튼을 누른 직후 #view의 텍스트입니다.");
  await clock.tick(300);
  equal(items(), ["빨래하기"], "다시 시도에 성공한 뒤의 목록입니다.");
  equal($$(".retry").length, 0, "성공한 뒤 남아 있는 다시 시도 버튼의 수입니다.");
});
`,
    hints: [
      "`load`의 첫 줄에서 `#view`의 텍스트를 `불러오는 중…`으로 바꿉니다. 그다음 요청을 보내고 본문을 읽는 줄을 `try` 안에 작성하고, 실패는 `catch`에서 처리합니다. 성공하면 배열의 길이가 0인지 확인해 '비어 있음'과 '성공'을 나눕니다.",
      "`fetch`는 상태 코드가 500이어도 오류를 발생시키지 않습니다. `response.ok`가 거짓이면 `throw`로 오류를 직접 발생시켜야 `catch`로 이동합니다. `append`는 앞의 내용을 지우지 않고 뒤에 추가하므로 이전 안내가 남습니다. 내용을 교체하려면 `replaceChildren`이나 `textContent`를 사용합니다.",
      "실패 화면은 버튼을 만드는 것부터 시작합니다. `const button = document.createElement(\"button\");`을 실행합니다. `button.className = \"retry\";`와 `button.textContent = \"다시 시도\";`로 클래스와 텍스트를 지정합니다. `button.addEventListener(\"click\", load);`를 실행하면 버튼을 누를 때 `load`가 호출됩니다. 마지막으로 `view.replaceChildren(\"불러오지 못했습니다\", button);`으로 `#view`의 내용을 안내와 버튼으로 교체합니다.",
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
    title: "여러 번 눌러도 한 번만 저장하는 폼",
    prompt: md`
할 일을 서버에 저장하는 폼을 완성합니다. 폼을 제출하면 입력한 제목을 \`POST /api/todos\`로 보내고, 결과에 따라 화면을 바꿉니다. 시작 코드의 \`submit\` 이벤트 리스너 안을 작성합니다. 시작 코드의 변수 \`error\`는 \`#error\` 요소입니다. \`catch (error)\`로 작성하면 \`catch\` 안의 \`error\`가 오류 객체를 가리켜 안내가 표시되지 않으므로, \`catch (cause)\`처럼 다른 이름을 씁니다.

**보내는 데이터**

본문은 \`{ title: 입력한 제목 }\`을 JSON으로 바꾼 문자열이고, \`Content-Type\` 헤더는 \`application/json\`입니다.

**규칙**

1. 요청을 보내는 동안 버튼을 누를 수 없게 하고(\`disabled\`), 버튼의 텍스트를 \`저장하는 중…\`으로 바꿉니다. \`…\`는 문자 하나입니다. \`#error\`에 남아 있는 이전 안내도 이때 지웁니다.
2. **성공하면** 서버가 응답한 할 일을 \`showTodo\`에 전달해 목록의 끝에 추가하고, 입력 칸을 비웁니다.
3. **서버가 거절하면**, 곧 \`response.ok\`가 거짓이면 응답 본문의 \`error\` 값을 \`#error\`에 표시합니다. 이 값은 사용자에게 표시하도록 서버가 보낸 안내 문장입니다.
4. **연결이 끊기면** \`#error\`에 \`연결을 확인하고 다시 시도해 주세요.\`를 표시합니다.
5. 실패한 두 경우에는 입력한 제목을 지우지 않습니다.
6. 성공과 실패 어느 경우에도 요청이 끝나면 버튼을 다시 누를 수 있게 하고, 텍스트를 \`추가\`로 되돌립니다.

**예**

\`청소하기\`를 입력하고 \`추가\`를 누르면 버튼이 \`저장하는 중…\`으로 바뀝니다. 응답에 성공하면 목록에 \`청소하기\`가 추가되고, 입력 칸이 비워지고, 버튼이 \`추가\`로 돌아옵니다.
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
  // TODO: 요청을 보냅니다.
  // 보내는 동안의 버튼, 성공한 경우, 두 종류의 실패를 처리합니다.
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

test("성공하면 목록에 추가하고 입력 칸을 비운다", async () => {
  clock.start();
  await send("청소하기");
  await clock.tick(100);
  equal(posts().map((r) => [r.path, r.body]), [["/api/todos", '{"title":"청소하기"}']], "보낸 요청의 [주소, 본문]입니다.");
  equal($$("#todos li").map(text), ["청소하기"]);
  equal($("#title").value, "", "성공한 뒤 입력 칸의 값입니다.");
});

test("서버가 응답한 제목을 표시한다", async () => {
  clock.start();
  await send("  빨래  ");
  await clock.tick(100);
  equal($$("#todos li").map(text), ["빨래"], "서버는 제목 앞뒤의 공백을 제거해 저장합니다. 응답에 있는 제목을 표시해야 합니다.");
});

test("보내는 동안 버튼을 비활성화하고, 끝나면 되돌린다", async () => {
  clock.start();
  server.on("POST /api/todos", { status: 201, json: { id: 4, title: "청소하기", done: false }, delay: 1000 });
  await send("청소하기");
  equal(button(), [true, "저장하는 중…"], "보내는 동안 버튼의 [disabled, 텍스트]입니다.");
  await clock.tick(1000);
  equal(button(), [false, "추가"], "요청이 끝난 뒤 버튼의 [disabled, 텍스트]입니다.");
});

test("버튼을 빠르게 여러 번 눌러도 요청을 한 번만 보낸다", async () => {
  clock.start();
  await send("청소하기");
  await click("#add button");
  await click("#add button");
  await clock.tick(200);
  equal(posts().length, 1, "버튼을 세 번 눌렀을 때 보낸 요청의 수입니다.");
});

test("서버가 거절하면 안내를 표시하고 입력한 제목을 지우지 않는다", async () => {
  clock.start();
  server.on("POST /api/todos", { status: 400, json: { error: "제목이 너무 깁니다." } });
  await send("아주 긴 제목");
  await clock.tick(100);
  equal(text("#error"), "제목이 너무 깁니다.");
  equal($("#title").value, "아주 긴 제목", "실패한 뒤 입력 칸의 값입니다.");
  equal([$$("#todos li").length, ...button()], [0, false, "추가"], "[목록의 항목 수, 버튼의 disabled, 버튼의 텍스트]입니다.");
});

test("연결이 끊기면 다시 시도하라는 안내를 표시한다", async () => {
  clock.start();
  server.on("POST /api/todos", { offline: true });
  await send("청소하기");
  await clock.tick(100);
  equal(text("#error"), "연결을 확인하고 다시 시도해 주세요.");
  equal(button(), [false, "추가"], "실패한 뒤 버튼의 [disabled, 텍스트]입니다.");
});

test("다시 보내면 이전 안내를 지운다", async () => {
  clock.start();
  server.on("POST /api/todos", [{ offline: true }, { status: 201, json: { id: 4, title: "청소하기", done: false }, delay: 500 }]);
  await send("청소하기");
  await clock.tick(100);
  await click("#add button");
  equal(text("#error"), "", "다시 보내는 동안 #error의 텍스트입니다.");
  await clock.tick(500);
  equal($$("#todos li").map(text), ["청소하기"]);
});
`,
    hints: [
      "먼저 전체 순서를 작성합니다. 버튼을 비활성화하고 이전 안내를 지운 뒤, `try`에서 요청을 보내고, `catch`에서 연결 실패를 안내하고, `finally`에서 버튼을 되돌립니다. 그다음 `try` 안에서 성공한 경우와 서버가 거절한 경우를 나눕니다.",
      "연결이 끊기면 `fetch`의 Promise가 거부되어 `catch`로 이동합니다. 서버가 거절하면 오류가 발생하지 않고 `response.ok`가 거짓입니다. 두 경우의 안내가 다르므로 서버가 거절한 경우는 `try` 안에서 처리합니다. 입력 칸을 비우는 줄은 성공한 경우에만 실행되어야 합니다.",
      "`try` 안에서 `const result = await response.json();`으로 본문을 읽습니다. 바로 아래에 `if (!response.ok) { error.textContent = result.error; return; }`를 작성해 거절을 처리합니다. `return`을 실행해도 `finally`는 실행되므로 버튼은 되돌아갑니다. 그 아래에는 성공한 경우의 `showTodo(result);`와 `input.value = \"\";`를 작성합니다. 이렇게 나누면 `catch`에서는 연결이 끊긴 경우의 안내만 표시하면 됩니다.",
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
