import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "할 일 서버와 이야기하는 함수들",
    prompt: md`
연습용 서버의 \`/api/todos\`를 쓰는 함수 네 개를 완성합니다.

| 함수 | 요청 | 돌려주는 값 |
| --- | --- | --- |
| \`listTodos(done)\` | \`GET /api/todos\`. \`done\`이 있으면 \`?done=true\`나 \`?done=false\`를 붙입니다. | 할 일의 배열 |
| \`addTodo(title)\` | \`POST /api/todos\`, 본문 \`{ title }\` | 새 할 일 |
| \`setDone(id, done)\` | \`PATCH /api/todos/id\`, 본문 \`{ done }\` | 바뀐 할 일 |
| \`removeTodo(id)\` | \`DELETE /api/todos/id\` | \`null\` |

네 함수 모두 서버의 답이 성공이 아니면 \`Error\`를 던집니다. 오류의 글은 상태 코드와 서버의 안내를 이은 \`404 찾는 자료가 없습니다.\` 모양입니다. 서버의 안내는 본문의 \`error\` 속성에 있습니다.

같은 일을 네 번 적지 말고, 요청을 보내고 결과를 확인하는 함수 \`request(method, path, data)\`를 만들어 함께 씁니다.
`,
    starter: js`
async function request(method, path, data) {
  // TODO: 요청을 보내고, 실패면 던지고, 본문이 있으면 읽어 돌려줍니다.
  const response = await fetch(path);
  return response.json();
}

const listTodos = (done) => request("GET", "/api/todos");
const addTodo = (title) => request("POST", "/api/todos");
const setDone = (id, done) => request("PATCH", \`/api/todos/\${id}\`);
const removeTodo = (id) => request("DELETE", \`/api/todos/\${id}\`);

console.log(await listTodos());
`,
    tests: js`
test("listTodos: 모든 할 일과 완료 여부로 거른 할 일", async () => {
  equal((await listTodos()).map((t) => t.id), [1, 2, 3]);
  equal((await listTodos(true)).map((t) => t.id), [2], "완료한 할 일의 id입니다.");
  equal((await listTodos(false)).map((t) => t.id), [1, 3], "listTodos(false)로 얻은 id입니다. false도 '있는' 값입니다.");
});

test("addTodo: JSON으로 보내고 새 할 일을 받는다", async () => {
  equal(await addTodo("청소하기"), { id: 4, title: "청소하기", done: false });
  const sent = server.requests.at(-1);
  equal([sent.method, sent.path, sent.body], ["POST", "/api/todos", '{"title":"청소하기"}'], "[메서드, 주소, 본문]입니다.");
});

test("setDone: 완료 여부만 바꾼다", async () => {
  equal(await setDone(1, true), { id: 1, title: "장보기", done: true });
  equal(JSON.parse(server.requests.at(-1).body), { done: true }, "보낸 본문입니다.");
  equal((await setDone(1, false)).done, false, "다시 false로 바꾼 뒤입니다.");
});

test("removeTodo: 지우고 null을 준다", async () => {
  equal(await removeTodo(2), null, "본문이 없는 204를 받았을 때 돌려준 값입니다.");
  equal(server.todos.map((t) => t.id), [1, 3], "서버에 남은 할 일의 id입니다.");
});

test("실패하면 상태 코드와 서버의 안내로 던진다", async () => {
  await rejects(() => setDone(99, true), "404 찾는 자료가 없습니다.");
  await rejects(() => addTodo("  "), "400 title이 필요합니다.");
});

test("GET에는 본문과 Content-Type을 보내지 않는다", async () => {
  await listTodos();
  const sent = server.requests.at(-1);
  equal([sent.body, sent.headers["content-type"]], [null, undefined], "[본문, Content-Type]입니다.");
});
`,
    hints: [
      "`request`부터 완성합니다. 메서드를 넘기고, 자료가 있을 때만 헤더와 본문을 넣습니다. 돌아온 답은 204인지, 성공인지, 실패인지의 차례로 나눕니다.",
      "204에는 본문이 없어 `response.json()`을 부르면 오류가 납니다. `done`이 `false`일 때도 주소에 붙여야 하므로 `if (done)`이 아니라 `undefined`인지 비교합니다.",
      "옵션은 `data === undefined ? { method } : { method, headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify(data) }`입니다. 받은 뒤 `if (response.status === 204) return null; const result = await response.json(); if (!response.ok) throw new Error(…); return result;`의 차례로 적습니다.",
    ],
    solution: js`
async function request(method, path, data) {
  const options = data === undefined
    ? { method }
    : { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) };
  const response = await fetch(path, options);
  if (response.status === 204) return null;
  const result = await response.json();
  if (!response.ok) throw new Error(\`\${response.status} \${result.error}\`);
  return result;
}

const listTodos = (done) => request("GET", done === undefined ? "/api/todos" : \`/api/todos?done=\${done}\`);
const addTodo = (title) => request("POST", "/api/todos", { title });
const setDone = (id, done) => request("PATCH", \`/api/todos/\${id}\`, { done });
const removeTodo = (id) => request("DELETE", \`/api/todos/\${id}\`);

console.log(await listTodos());
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "검색 주소 만들고 읽기",
    prompt: md`
목록 화면의 상태를 주소에 담는 두 함수를 만듭니다. 주소를 복사해 보내면 받은 사람도 같은 화면을 봅니다.

**\`toUrl(state)\`** 는 \`{ q, page, tags }\`를 주소로 바꿉니다.
- \`q\`는 앞뒤의 빈칸을 없애고, 비어 있으면 넣지 않습니다.
- \`page\`는 1이면 넣지 않습니다.
- \`tags\`는 배열이고, 태그마다 \`tag\`라는 이름으로 하나씩 넣습니다.
- 넣는 차례는 \`q\`, \`page\`, \`tag\`입니다. 넣을 것이 없으면 물음표 없이 \`/products\`입니다.

**\`fromUrl(url)\`** 은 주소를 \`{ q, page, tags }\`로 되돌립니다. 없는 값은 각각 \`""\`, \`1\`, \`[]\`입니다. \`page\`가 1 이상의 정수가 아니면 1로 칩니다.
`,
    starter: js`
function toUrl({ q, page, tags }) {
  // TODO: URLSearchParams로 값을 모읍니다. 직접 이어 붙이면 &나 빈칸에서 깨집니다.
  return \`/products?q=\${q}&page=\${page}\`;
}

function fromUrl(url) {
  // TODO: 물음표 뒤의 값을 읽어 되돌립니다.
  return { q: "", page: 1, tags: [] };
}

console.log(toUrl({ q: "머그컵", page: 2, tags: ["할인", "신상"] }));
console.log(fromUrl("/products?q=%EB%B9%B5&tag=%ED%95%A0%EC%9D%B8"));
`,
    tests: js`
const read = (url) => [...new URLSearchParams(url.split("?")[1])];

test("toUrl: 차례대로 넣는다", () => {
  const url = toUrl({ q: "머그컵", page: 2, tags: ["할인", "신상"] });
  equal(url.split("?")[0], "/products");
  equal(read(url), [["q", "머그컵"], ["page", "2"], ["tag", "할인"], ["tag", "신상"]], "주소에 든 [이름, 값]입니다.");
});

test("toUrl: 기본값은 넣지 않는다", () => {
  equal(toUrl({ q: "  ", page: 1, tags: [] }), "/products");
  equal(read(toUrl({ q: " 컵 ", page: 1, tags: [] })), [["q", "컵"]], "q만 있는 경우입니다.");
});

test("toUrl: 특별한 글자도 깨지지 않는다", () => {
  equal(read(toUrl({ q: "빵 & 우유=?", page: 1, tags: ["#1"] })), [["q", "빵 & 우유=?"], ["tag", "#1"]]);
});

test("fromUrl: 값을 알맞은 자료형으로 되돌린다", () => {
  equal(fromUrl("/products?q=cup&page=3&tag=a&tag=b"), { q: "cup", page: 3, tags: ["a", "b"] });
});

test("fromUrl: 없는 값은 기본값", () => {
  equal(fromUrl("/products"), { q: "", page: 1, tags: [] });
});

test("fromUrl: 이상한 page는 1", () => {
  equal(["abc", "-2", "0", "1.5"].map((p) => fromUrl("/products?page=" + p).page), [1, 1, 1, 1], "page가 abc, -2, 0, 1.5인 경우입니다.");
});

test("주소로 바꾸었다 되돌리면 같다", () => {
  const state = { q: "빵 & 우유", page: 4, tags: ["할인/신상", "a+b"] };
  equal(fromUrl(toUrl(state)), state);
});
`,
    hints: [
      "`toUrl`은 빈 `URLSearchParams`에 조건에 맞는 값만 하나씩 넣습니다. 이름이 같은 값을 여러 개 넣으려면 `set`이 아니라 `append`를 씁니다.",
      "넣을 것이 없을 때 물음표가 남지 않게 합니다. `params.toString()`이 빈 글인지 확인합니다. 되돌릴 때 `get`은 하나만, `getAll`은 모두 줍니다.",
      "되돌릴 때는 `const params = new URL(url, \"https://a.example\").searchParams;`로 읽습니다. 쪽 번호는 `const page = Number(params.get(\"page\"));`로 바꾼 뒤 `Number.isInteger(page) && page >= 1 ? page : 1`로 정합니다.",
    ],
    solution: js`
function toUrl({ q, page, tags }) {
  const params = new URLSearchParams();
  if (q.trim() !== "") params.append("q", q.trim());
  if (page !== 1) params.append("page", page);
  for (const tag of tags) params.append("tag", tag);
  const query = params.toString();
  return query === "" ? "/products" : \`/products?\${query}\`;
}

function fromUrl(url) {
  const params = new URL(url, "https://a.example").searchParams;
  const page = Number(params.get("page"));
  return {
    q: params.get("q") ?? "",
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    tags: params.getAll("tag"),
  };
}

console.log(toUrl({ q: "머그컵", page: 2, tags: ["할인", "신상"] }));
console.log(fromUrl("/products?q=%EB%B9%B5&tag=%ED%95%A0%EC%9D%B8"));
`,
  },
]);
