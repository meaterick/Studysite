import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "새로고침해도 유지되는 테마",
    prompt: md`
버튼을 누르면 화면이 어두운 색과 밝은 색으로 번갈아 바뀌고, 새로고침해도 마지막에 선택한 색이 유지되는 페이지를 완성합니다. 화면의 색 구성을 테마라고 합니다. 이 페이지의 테마는 \`"light"\`(밝은 색)와 \`"dark"\`(어두운 색) 두 가지입니다.

버튼(\`#theme\`)과 CSS는 완성되어 있습니다. \`<body>\`의 \`data-theme\` 속성이 \`dark\`이면 CSS가 어두운 색을 적용합니다. 시작 코드의 \`render\` 함수가 변수 \`theme\`의 값을 이 속성에 저장합니다.

1. 페이지를 열면 \`localStorage\`에 \`theme\`이라는 이름으로 저장된 값을 읽어 첫 테마로 씁니다.
2. 저장된 값이 없거나 \`"light"\`와 \`"dark"\`가 아닌 값이면 \`"light"\`로 시작합니다.
3. 버튼을 누르면 테마를 바꾸고, 바꾼 테마를 \`localStorage\`의 \`theme\`에 저장합니다.
4. 버튼에는 다음에 바뀔 테마를 표시합니다. 어두운 테마일 때는 \`밝게\`, 밝은 테마일 때는 \`어둡게\`입니다.

예: 저장된 값이 없으면 밝은 테마로 열리고 버튼에는 \`어둡게\`가 표시됩니다. 버튼을 누르면 \`data-theme\`과 저장된 값이 \`dark\`가 되고, 버튼은 \`밝게\`로 바뀝니다. 새로고침해도 \`data-theme\`은 \`dark\`, 버튼은 \`밝게\`입니다.
`,
    starter: js`
const button = document.querySelector("#theme");

// TODO: localStorage에 저장된 theme을 검사해 첫 테마를 정합니다.
let theme = "light";

function render() {
  document.body.dataset.theme = theme;
  // TODO: 버튼에 표시할 텍스트를 theme에 맞게 정합니다.
}

button.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  // TODO: 바꾼 theme을 localStorage에 저장합니다.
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
test("저장된 값이 없으면 light로 시작하고 버튼은 '어둡게'다", () => {
  equal(document.body.dataset.theme, "light", "처음 열었을 때의 data-theme입니다.");
  equal(text("#theme"), "어둡게", "처음 열었을 때 버튼의 텍스트입니다.");
});

test("버튼을 누르면 테마와 버튼의 텍스트가 바뀐다", async () => {
  await click("#theme");
  equal(document.body.dataset.theme, "dark", "한 번 누른 뒤의 data-theme입니다.");
  equal(text("#theme"), "밝게", "한 번 누른 뒤 버튼의 텍스트입니다.");
  await click("#theme");
  equal(document.body.dataset.theme, "light", "두 번 누른 뒤의 data-theme입니다.");
});

test("새로고침해도 선택한 테마가 유지된다", async () => {
  await click("#theme");
  equal(storage.getItem("theme"), "dark", "한 번 누른 뒤 localStorage에 저장된 theme입니다.");
  await reload();
  equal(document.body.dataset.theme, "dark", "새로고침한 뒤의 data-theme입니다.");
  equal(text("#theme"), "밝게", "새로고침한 뒤 버튼의 텍스트입니다.");
});

test("새로고침한 뒤에 바꾼 테마도 저장된다", async () => {
  await click("#theme");
  await reload();
  await click("#theme");
  await reload();
  equal(document.body.dataset.theme, "light", "dark로 변경 → 새로고침 → light로 변경 → 새로고침한 뒤의 data-theme입니다.");
});

test("저장된 값이 light도 dark도 아니면 light로 시작한다", async () => {
  storage.setItem("theme", "blue");
  await reload();
  equal(document.body.dataset.theme, "light", "저장된 값이 blue일 때의 data-theme입니다.");
});
`,
    hints: [
      "세 곳을 차례로 완성합니다. 먼저 `render`에서 버튼의 텍스트를 정합니다. 다음으로 버튼을 누를 때 실행되는 함수에서 `theme`을 저장하고, `console.log(localStorage.getItem(\"theme\"))`으로 저장된 값을 확인합니다. 마지막으로 맨 위에서 저장된 값을 읽어 `theme`의 초깃값으로 씁니다.",
      "저장된 값을 검사하지 않고 쓰면, 값이 없을 때의 `null`이나 `blue` 같은 잘못된 값이 그대로 `data-theme`에 저장됩니다. 저장된 값이 `\"dark\"`와 같은지만 비교합니다. 같으면 `\"dark\"`, 같지 않으면 `\"light\"`로 정하면 값이 없는 경우와 잘못된 경우가 함께 처리됩니다.",
      "`조건 ? 값1 : 값2`는 조건이 참이면 값1, 거짓이면 값2가 되는 식입니다. `theme`의 초깃값은 `localStorage.getItem(\"theme\") === \"dark\" ? \"dark\" : \"light\"`입니다. 버튼을 누를 때 실행되는 함수에는 `localStorage.setItem(\"theme\", theme);`을 추가합니다. `render`에는 `button.textContent = theme === \"dark\" ? \"밝게\" : \"어둡게\";`를 추가합니다.",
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
    title: "작성 중인 게시글 임시 저장",
    prompt: md`
글쓰기 화면에 임시 저장 기능을 추가합니다. 입력한 제목과 본문을 \`localStorage\`에 저장하고, 페이지를 다시 열면 저장한 내용을 입력 칸에 표시합니다. HTML은 완성되어 있습니다. 폼은 \`#write\`, 제목 입력 칸은 \`#title\`, 본문 입력 칸은 \`#body\`, 안내 문장을 표시할 요소는 \`#note\`입니다.

**저장하는 값**: 이름은 \`draft\`이고, 값은 객체 \`{ version: 1, title: 제목, body: 본문 }\`을 JSON 문자열로 바꾼 것입니다.

**완성할 함수**: \`saveDraft()\`는 두 입력 칸의 현재 값을 저장하며, 반환하는 값은 없습니다. \`loadDraft()\`는 저장된 값을 객체로 되돌려 반환하고, 쓸 수 없는 값이면 \`null\`을 반환합니다.

1. 제목이나 본문을 입력할 때마다 저장합니다. 저장하는 내용이 짧으므로 이 실습에서는 디바운스를 쓰지 않습니다.
2. 페이지를 열 때 쓸 수 있는 값이 저장되어 있으면 두 입력 칸에 채우고, \`#note\`에 \`쓰던 글을 불러왔습니다\`를 표시합니다.
3. 저장된 값이 없거나, JSON으로 읽을 수 없거나, \`version\`이 1이 아니면 쓸 수 없는 값입니다. 이때는 오류 없이 페이지가 열리고, 입력 칸과 \`#note\`는 비어 있어야 합니다.
4. 폼을 제출하면 페이지를 새로 여는 기본 동작을 막습니다. 저장된 값을 지우고 \`#note\`에 \`올렸습니다\`를 표시합니다.

예: 제목에 \`여행\`, 본문에 \`부산에 갔다\`를 입력하면 \`{"version":1,"title":"여행","body":"부산에 갔다"}\`가 저장됩니다. 새로고침하면 두 입력 칸에 같은 내용이 표시되고 \`#note\`에 안내 문장이 나타납니다.
`,
    starter: js`
const form = document.querySelector("#write");
const title = document.querySelector("#title");
const body = document.querySelector("#body");
const note = document.querySelector("#note");

function loadDraft() {
  // TODO: draft에 저장된 값을 객체로 되돌려 반환합니다.
  // 쓸 수 없는 값이면 null을 반환합니다.
  return null;
}

function saveDraft() {
  // TODO: 두 입력 칸의 현재 값을 draft에 저장합니다.
}

const draft = loadDraft();
if (draft) {
  // TODO: 두 입력 칸에 저장된 값을 채우고 안내 문장을 표시합니다.
}

form.addEventListener("input", saveDraft);
form.addEventListener("submit", (event) => {
  // TODO: 기본 동작을 막고, 저장된 값을 지운 뒤 안내 문장을 표시합니다.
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

test("저장된 값이 없으면 입력 칸과 안내가 비어 있다", () => {
  equal(values(), ["", ""], "처음 열었을 때 제목과 본문의 값입니다.");
  equal(text("#note"), "", "처음 열었을 때 #note의 텍스트입니다.");
});

test("입력하면 version, title, body를 JSON으로 저장한다", async () => {
  await type("#title", "여행");
  await type("#body", "부산에 갔다");
  equal(JSON.parse(storage.getItem("draft")), { version: 1, title: "여행", body: "부산에 갔다" }, "draft에 저장된 JSON 문자열을 객체로 되돌린 값입니다.");
});

test("새로고침하면 저장한 내용이 다시 표시된다", async () => {
  await type("#title", "여행");
  await type("#body", "부산에 갔다");
  await reload();
  equal(values(), ["여행", "부산에 갔다"], "새로고침한 뒤 제목과 본문의 값입니다.");
  equal(text("#note"), "쓰던 글을 불러왔습니다", "새로고침한 뒤 #note의 텍스트입니다.");
});

test("JSON으로 읽을 수 없는 값이 저장되어 있어도 오류 없이 열린다", async () => {
  storage.setItem("draft", "{ version: 1,");
  await reload();
  equal(values(), ["", ""], "JSON으로 읽을 수 없는 값이 저장되어 있을 때 제목과 본문의 값입니다.");
  equal(text("#note"), "");
});

test("version이 1이 아니면 저장된 값을 쓰지 않는다", async () => {
  storage.setItem("draft", JSON.stringify({ version: 2, headline: "새 모양" }));
  await reload();
  equal(values(), ["", ""], "version이 2인 값이 저장되어 있을 때 제목과 본문의 값입니다.");
  equal(text("#note"), "");
});

test("제출하면 저장된 값이 지워진다", async () => {
  await type("#title", "여행");
  await submit("#write");
  equal(left(), false, "브라우저의 기본 동작으로 폼이 제출되었습니다. 기본 동작을 막았는지 확인합니다.");
  equal(storage.getItem("draft"), null, "제출한 뒤 localStorage에 저장된 draft입니다.");
  equal(text("#note"), "올렸습니다", "제출한 뒤 #note의 텍스트입니다.");
  await reload();
  equal(text("#note"), "", "제출하고 새로고침한 뒤 #note의 텍스트입니다.");
});
`,
    hints: [
      "저장, 읽기, 제출의 순서로 완성합니다. 먼저 `saveDraft`에서 두 입력 칸의 값으로 객체를 만들고, JSON 문자열로 바꾸어 저장합니다. `console.log(localStorage.getItem(\"draft\"))`로 저장된 문자열을 확인합니다. 다음으로 `loadDraft`에서 그 문자열을 객체로 되돌려 반환하고, `if (draft)` 안에서 입력 칸을 채웁니다. 마지막으로 폼의 제출을 처리합니다.",
      "틀리기 쉬운 점은 세 가지입니다. 첫째, 변수 `title`과 `body`는 입력 칸 요소입니다. 입력된 값은 `title.value`와 `body.value`로 읽습니다. 둘째, 저장한 적이 없으면 `JSON.parse`의 결과는 `null`입니다. `null`의 속성을 읽으면 오류가 발생하므로 `saved?.version`으로 읽습니다. 셋째, 제출할 때 제목과 본문만 빈 문자열로 바꾸어 저장하면 `version`이 1인 객체가 남습니다. 그러면 다음에 열 때 안내 문장이 다시 표시됩니다. `removeItem`으로 `draft`를 지웁니다.",
      "`saveDraft`에서 저장할 값은 `JSON.stringify({ version: 1, title: title.value, body: body.value })`입니다. `loadDraft`의 `try`에서는 `const saved = JSON.parse(localStorage.getItem(\"draft\"));`로 읽습니다. 다음 줄에 `return saved?.version === 1 ? saved : null;`을 쓰고, `catch`에는 `return null;`을 씁니다. 제출할 때 실행되는 함수에서는 `event.preventDefault();`와 `localStorage.removeItem(\"draft\");`를 호출합니다.",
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
