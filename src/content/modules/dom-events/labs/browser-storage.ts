import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "새로 고쳐도 남는 테마",
    prompt: md`
테마 버튼을 누르면 화면이 어두워지고, 새로 고쳐도 고른 테마가 유지되게 합니다.

- 테마는 \`"light"\`와 \`"dark"\` 두 가지입니다. \`<body>\`의 \`data-theme\`에 적으면 CSS가 색을 바꿉니다.
- 버튼을 누르면 테마가 바뀌고 \`localStorage\`의 \`theme\`에 저장됩니다.
- 버튼의 글은 어두울 때 \`밝게\`, 밝을 때 \`어둡게\`입니다.
- 처음 열면 저장된 테마를 씁니다. 저장된 값이 없거나 두 가지가 아니면 \`"light"\`로 시작합니다.
`,
    starter: js`
const button = document.querySelector("#theme");

// TODO: 저장된 값을 확인해 처음 테마를 정합니다.
let theme = "light";

function render() {
  document.body.dataset.theme = theme;
  // TODO: 버튼의 글을 정합니다.
}

button.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  // TODO: 저장합니다.
  render();
});

render();
`,
    page: {
      html: `<button id="theme">테마</button>
<p>읽기 편한 색으로 바꿔 보십시오.</p>
`,
      css: `body { transition: background 0.2s; }
[data-theme="dark"] { background: #1c1f26; color: #f2f3f5; }
`,
    },
    tests: js`
test("처음에는 light이고 버튼은 '어둡게'다", () => {
  equal(document.body.dataset.theme, "light");
  equal(text("#theme"), "어둡게");
});

test("누르면 바뀌고 버튼의 글도 바뀐다", async () => {
  await click("#theme");
  equal(document.body.dataset.theme, "dark", "한 번 누른 뒤의 data-theme입니다.");
  equal(text("#theme"), "밝게", "한 번 누른 뒤의 버튼입니다.");
  await click("#theme");
  equal(document.body.dataset.theme, "light", "두 번 누른 뒤의 data-theme입니다.");
});

test("새로 고쳐도 고른 테마가 유지된다", async () => {
  await click("#theme");
  equal(storage.getItem("theme"), "dark", "localStorage의 theme입니다.");
  await reload();
  equal(document.body.dataset.theme, "dark", "새로 고친 뒤의 data-theme입니다.");
  equal(text("#theme"), "밝게", "새로 고친 뒤의 버튼입니다.");
});

test("새로 고친 뒤 되돌려도 저장된다", async () => {
  await click("#theme");
  await reload();
  await click("#theme");
  await reload();
  equal(document.body.dataset.theme, "light", "어둡게 → 새로 고침 → 밝게 → 새로 고침의 결과입니다.");
});

test("저장된 값이 이상하면 light로 시작한다", async () => {
  storage.setItem("theme", "blue");
  await reload();
  equal(document.body.dataset.theme, "light", "저장된 값이 blue일 때입니다.");
});
`,
    hints: [
      "저장하는 곳과 읽는 곳을 하나씩 만듭니다. 먼저 누를 때 저장하고, 브라우저의 저장소에 값이 들어갔는지 `console.log(localStorage.getItem(\"theme\"))`로 확인합니다.",
      "저장된 값을 그대로 쓰면 `null`이나 `blue`가 `data-theme`에 들어갑니다. 'dark인지'만 확인하면 나머지는 모두 light가 됩니다.",
      "`let theme = localStorage.getItem(\"theme\") === \"dark\" ? \"dark\" : \"light\";`로 시작하고, 누를 때 `localStorage.setItem(\"theme\", theme);`을 부릅니다. 버튼의 글은 `button.textContent = theme === \"dark\" ? \"밝게\" : \"어둡게\";`입니다.",
    ],
    solution: js`
const button = document.querySelector("#theme");

let theme = localStorage.getItem("theme") === "dark" ? "dark" : "light";

function render() {
  document.body.dataset.theme = theme;
  button.textContent = theme === "dark" ? "밝게" : "어둡게";
}

button.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", theme);
  render();
});

render();
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "쓰던 글 되살리기",
    prompt: md`
글쓰기 화면에 임시 저장을 넣습니다. 저장소의 이름은 \`draft\`이고, \`{ version: 1, title, body }\`를 JSON으로 저장합니다.

- 제목(\`#title\`)이나 본문(\`#body\`)을 입력할 때마다 저장합니다.
- 화면을 열 때 저장된 글이 있으면 두 칸에 채우고 \`#note\`에 \`쓰던 글을 불러왔습니다\`라고 씁니다. 없으면 \`#note\`는 비워 둡니다.
- 저장된 글을 읽을 수 없거나 \`version\`이 1이 아니면 없는 것으로 칩니다. 오류가 나면 안 됩니다.
- 폼을 제출하면 페이지를 새로 받지 않고, 저장된 글을 지우고 \`#note\`에 \`올렸습니다\`라고 씁니다.
`,
    starter: js`
const form = document.querySelector("#write");
const title = document.querySelector("#title");
const body = document.querySelector("#body");
const note = document.querySelector("#note");

function loadDraft() {
  // TODO: 저장된 글을 읽습니다. 쓸 수 없으면 null을 돌려줍니다.
  return null;
}

function saveDraft() {
  // TODO: 지금 입력한 값을 저장합니다.
}

const draft = loadDraft();
if (draft) {
  // TODO: 두 칸을 채우고 안내를 씁니다.
}

form.addEventListener("input", saveDraft);
form.addEventListener("submit", (event) => {
  // TODO: 제출을 처리합니다.
});
`,
    page: {
      html: `<form id="write">
  <p><label>제목<br><input id="title"></label></p>
  <p><label>본문<br><textarea id="body" rows="4"></textarea></label></p>
  <button>올리기</button>
</form>
<p id="note" role="status"></p>
`,
      css: `input, textarea { box-sizing: border-box; width: 100%; max-width: 360px; padding: 8px; font: inherit; }
`,
    },
    tests: js`
const values = () => [$("#title").value, $("#body").value];

test("처음에는 비어 있고 안내가 없다", () => {
  equal(values(), ["", ""], "제목과 본문의 값입니다.");
  equal(text("#note"), "");
});

test("입력하면 정한 모양으로 저장한다", async () => {
  await type("#title", "여행");
  await type("#body", "부산에 갔다");
  equal(JSON.parse(storage.getItem("draft")), { version: 1, title: "여행", body: "부산에 갔다" }, "저장된 글을 되돌린 값입니다.");
});

test("새로 고치면 되살아난다", async () => {
  await type("#title", "여행");
  await type("#body", "부산에 갔다");
  await reload();
  equal(values(), ["여행", "부산에 갔다"], "새로 고친 뒤 제목과 본문의 값입니다.");
  equal(text("#note"), "쓰던 글을 불러왔습니다");
});

test("깨진 글이 저장되어 있어도 열린다", async () => {
  storage.setItem("draft", "{ version: 1,");
  await reload();
  equal(values(), ["", ""], "읽을 수 없는 글이 저장되어 있을 때입니다.");
  equal(text("#note"), "");
});

test("version이 다르면 불러오지 않는다", async () => {
  storage.setItem("draft", JSON.stringify({ version: 2, headline: "새 모양" }));
  await reload();
  equal(values(), ["", ""], "version이 2인 글이 저장되어 있을 때입니다.");
  equal(text("#note"), "");
});

test("올리면 저장된 글이 지워진다", async () => {
  await type("#title", "여행");
  await submit("#write");
  equal(left(), false, "폼이 브라우저의 기본 방식으로 제출되었습니다.");
  equal(storage.getItem("draft"), null, "제출한 뒤 localStorage의 draft입니다.");
  equal(text("#note"), "올렸습니다");
  await reload();
  equal(text("#note"), "", "제출하고 새로 고친 뒤의 안내입니다.");
});
`,
    hints: [
      "`saveDraft`를 먼저 완성해 저장된 글을 `console.log`로 확인합니다. 그다음 `loadDraft`, 마지막으로 제출을 처리합니다.",
      "저장한 적이 없으면 `JSON.parse(null)`의 결과인 `null`에서 `version`을 읽으려다 오류가 납니다. `?.`을 쓰면 `null`이어도 멈추지 않습니다. 제출할 때는 지우는 것이지 빈 글을 저장하는 것이 아닙니다.",
      "`try { const saved = JSON.parse(localStorage.getItem(\"draft\")); return saved?.version === 1 ? saved : null; } catch { return null; }`로 읽습니다. 제출에서는 `localStorage.removeItem(\"draft\");`를 부릅니다.",
    ],
    solution: js`
const form = document.querySelector("#write");
const title = document.querySelector("#title");
const body = document.querySelector("#body");
const note = document.querySelector("#note");

function loadDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem("draft"));
    return saved?.version === 1 ? saved : null;
  } catch {
    return null;
  }
}

function saveDraft() {
  localStorage.setItem("draft", JSON.stringify({ version: 1, title: title.value, body: body.value }));
}

const draft = loadDraft();
if (draft) {
  title.value = draft.title;
  body.value = draft.body;
  note.textContent = "쓰던 글을 불러왔습니다";
}

form.addEventListener("input", saveDraft);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  localStorage.removeItem("draft");
  note.textContent = "올렸습니다";
});
`,
  },
]);
