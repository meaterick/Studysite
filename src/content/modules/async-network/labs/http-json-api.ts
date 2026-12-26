import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "할 일 서버에 요청을 보내는 함수",
    prompt: md`
연습용 서버의 할 일을 조회, 추가, 변경, 삭제하는 함수 네 개를 완성합니다. 네 함수가 하는 일은 대부분 같으므로, 요청을 보내고 결과를 확인하는 함수 \`request(method, path, data)\`를 먼저 완성하고 네 함수에서 호출합니다.

**\`request\`가 전달받는 값**

- \`method\`: \`"GET"\`, \`"POST"\` 같은 메서드 이름
- \`path\`: 요청을 보낼 주소
- \`data\`: 본문으로 보낼 객체. 전달하지 않으면 값은 \`undefined\`입니다.

**네 함수가 보내는 요청과 반환하는 값**

| 함수 | 요청 | 반환하는 값 |
| --- | --- | --- |
| \`listTodos(done)\` | \`GET /api/todos\` | 할 일의 배열 |
| \`addTodo(title)\` | \`POST /api/todos\`, 본문 \`{ title }\` | 추가된 할 일 |
| \`setDone(id, done)\` | \`PATCH /api/todos/id\`, 본문 \`{ done }\` | 변경된 할 일 |
| \`removeTodo(id)\` | \`DELETE /api/todos/id\` | \`null\` |

주소의 \`id\`에는 전달받은 번호를 넣습니다. \`{ title }\`은 \`{ title: title }\`을 줄여 쓴 표기입니다.

**규칙**

1. \`listTodos\`에 \`done\`을 전달하면 주소 끝에 \`?done=true\` 또는 \`?done=false\`를 붙입니다. 전달하지 않으면 붙이지 않습니다.
2. 보낼 데이터가 있으면 JSON 문자열로 바꾸어 본문에 넣고, \`Content-Type\` 헤더를 \`application/json\`으로 지정합니다. 보낼 데이터가 없으면 본문과 \`Content-Type\` 헤더를 넣지 않습니다.
3. 상태 코드가 204이면 본문이 없으므로 \`null\`을 반환합니다.
4. 성공이 아닌 응답을 받으면 \`Error\`를 던집니다. 오류 메시지는 상태 코드와 서버의 안내 문장을 공백 하나로 이은 문자열입니다. 서버의 안내 문장은 응답 본문의 \`error\` 속성에 있습니다.

**예**

- \`await addTodo("청소하기")\`는 \`{ id: 4, title: "청소하기", done: false }\`를 반환합니다.
- \`await setDone(99, true)\`는 메시지가 \`404 찾는 자료가 없습니다.\`인 오류를 던집니다.
`,
    starter: js`
async function request(method, path, data) {
  // TODO: 메서드와 본문을 지정해 요청을 보냅니다. 실패하면 오류를 던지고,
  // 성공하면 본문을 읽어 반환합니다.
  const response = await fetch(path);
  return response.json();
}

// TODO: 전달받은 done과 title을 주소나 본문에 넣어 request를 호출합니다.
// 지금은 빠져 있습니다.
const listTodos = (done) => request("GET", "/api/todos");
const addTodo = (title) => request("POST", "/api/todos");
const setDone = (id, done) => request("PATCH", \`/api/todos/\${id}\`);
const removeTodo = (id) => request("DELETE", \`/api/todos/\${id}\`);

console.log(await listTodos());
`,
    tests: js`
test("listTodos: 전체 목록과 완료 여부로 걸러 낸 목록을 반환한다", async () => {
  equal((await listTodos()).map((t) => t.id), [1, 2, 3]);
  equal((await listTodos(true)).map((t) => t.id), [2], "listTodos(true)가 반환한 할 일의 id입니다.");
  equal((await listTodos(false)).map((t) => t.id), [1, 3], "listTodos(false)가 반환한 할 일의 id입니다. false를 전달해도 주소에 ?done=false를 붙여야 합니다.");
});

test("addTodo: 제목을 JSON으로 보내고 추가된 할 일을 반환한다", async () => {
  equal(await addTodo("청소하기"), { id: 4, title: "청소하기", done: false });
  const sent = server.requests.at(-1);
  equal([sent.method, sent.path, sent.body], ["POST", "/api/todos", '{"title":"청소하기"}'], "보낸 요청의 [메서드, 주소, 본문]입니다.");
});

test("setDone: 완료 여부만 변경한다", async () => {
  equal(await setDone(1, true), { id: 1, title: "장보기", done: true });
  equal(JSON.parse(server.requests.at(-1).body), { done: true }, "보낸 요청의 본문입니다.");
  equal((await setDone(1, false)).done, false, "setDone(1, false)가 반환한 할 일의 done입니다.");
});

test("removeTodo: 할 일을 삭제하고 null을 반환한다", async () => {
  equal(await removeTodo(2), null, "본문이 없는 204 응답을 받았을 때 반환한 값입니다.");
  equal(server.todos.map((t) => t.id), [1, 3], "서버에 남은 할 일의 id입니다.");
});

test("실패하면 상태 코드와 서버의 안내 문장이 들어 있는 오류를 던진다", async () => {
  await rejects(() => setDone(99, true), "404 찾는 자료가 없습니다.");
  await rejects(() => addTodo("  "), "400 title이 필요합니다.");
});

test("GET 요청에는 본문과 Content-Type 헤더를 넣지 않는다", async () => {
  await listTodos();
  const sent = server.requests.at(-1);
  equal([sent.body, sent.headers["content-type"]], [null, undefined], "보낸 요청의 [본문, Content-Type 헤더]입니다. 본문이 없으면 null, 헤더가 없으면 undefined입니다.");
});
`,
    hints: [
      "먼저 `request`를 완성합니다. `data`가 없으면 메서드만, 있으면 메서드와 헤더와 본문을 옵션으로 지정해 `fetch`를 호출합니다. 응답을 받으면 상태 코드가 204인지, 성공인지, 실패인지의 순서로 확인합니다. `request`가 완성되면 네 함수에서 알맞은 값을 전달해 호출합니다.",
      "204 응답에는 본문이 없어 `response.json()`을 호출하면 오류가 발생합니다. 본문을 읽기 전에 204인지 확인합니다. `listTodos`에서 `if (done)`으로 확인하면 `done`이 `false`일 때 주소에 값이 붙지 않습니다. `done`이 `undefined`인지 비교해야 합니다.",
      "`data === undefined`이면 옵션은 `{ method }`입니다. 아니면 `{ method, headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify(data) }`입니다. 응답을 받은 뒤 `if (response.status === 204) return null;`을 실행합니다. 그다음 `const result = await response.json();`으로 본문을 읽습니다. `response.ok`가 거짓이면 상태 코드와 `result.error`를 공백으로 이은 메시지로 `Error`를 던지고, 참이면 `result`를 반환합니다.",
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
    title: "검색 조건을 주소로 바꾸고 다시 읽기",
    prompt: md`
상품 목록 페이지의 검색 조건을 주소로 바꾸는 \`toUrl\`과, 주소에서 검색 조건을 읽는 \`fromUrl\`을 완성합니다. 검색 조건이 주소에 들어 있으면 그 주소를 전달받은 사람도 같은 목록을 볼 수 있습니다.

**\`toUrl(state)\`**

- 전달받는 값: 객체 \`{ q, page, tags }\`. \`q\`는 검색어, \`page\`는 쪽 번호, \`tags\`는 태그의 배열입니다. 시작 코드의 \`toUrl({ q, page, tags })\`는 전달받은 객체의 세 속성을 같은 이름의 변수에 저장하는 표기입니다.
- 반환하는 값: \`/products\`로 시작하는 주소 문자열

1. \`q\`는 앞뒤의 공백을 제거한 뒤 넣습니다. 제거한 결과가 빈 문자열이면 넣지 않습니다.
2. \`page\`가 1이면 넣지 않습니다.
3. \`tags\`의 태그는 \`tag\`라는 이름으로 하나씩 넣습니다. 태그가 두 개이면 \`tag\` 항목도 두 개입니다.
4. \`q\`, \`page\`, \`tag\`의 순서로 넣습니다. 넣을 값이 하나도 없으면 물음표 없이 \`/products\`를 반환합니다.

**\`fromUrl(url)\`**

- 전달받는 값: \`toUrl\`이 반환하는 것과 같은 형식의 주소 문자열
- 반환하는 값: 객체 \`{ q, page, tags }\`. \`page\`는 숫자이고 \`tags\`는 배열입니다.

1. 주소에 없는 항목의 값은 \`q\`가 \`""\`, \`page\`가 \`1\`, \`tags\`가 \`[]\`입니다.
2. \`page\`가 1 이상의 정수가 아니면 \`1\`로 취급합니다.

**예**

- \`toUrl({ q: " cup ", page: 1, tags: ["a", "b"] })\`은 \`/products?q=cup&tag=a&tag=b\`를 반환합니다.
- \`fromUrl("/products?q=cup&page=3")\`은 \`{ q: "cup", page: 3, tags: [] }\`를 반환합니다.
`,
    starter: js`
function toUrl({ q, page, tags }) {
  // TODO: URLSearchParams에 값을 추가해 쿼리 문자열을 만듭니다.
  // 직접 이어 붙이면 &가 들어 있는 값을 잘못 읽게 됩니다.
  return \`/products?q=\${q}&page=\${page}\`;
}

function fromUrl(url) {
  // TODO: 물음표 뒤의 쿼리 문자열을 읽어 객체로 반환합니다.
  return { q: "", page: 1, tags: [] };
}

console.log(toUrl({ q: "머그컵", page: 2, tags: ["할인", "신상"] }));
console.log(fromUrl("/products?q=%EB%B9%B5&tag=%ED%95%A0%EC%9D%B8"));
`,
    tests: js`
const read = (url) => [...new URLSearchParams(url.split("?")[1])];

test("toUrl: q, page, tag의 순서로 넣는다", () => {
  const url = toUrl({ q: "머그컵", page: 2, tags: ["할인", "신상"] });
  equal(url.split("?")[0], "/products");
  equal(read(url), [["q", "머그컵"], ["page", "2"], ["tag", "할인"], ["tag", "신상"]], "주소의 쿼리 문자열에 들어 있는 [이름, 값]입니다.");
});

test("toUrl: 기본값은 넣지 않는다", () => {
  equal(toUrl({ q: "  ", page: 1, tags: [] }), "/products");
  equal(read(toUrl({ q: " 컵 ", page: 1, tags: [] })), [["q", "컵"]], "q만 넣어야 하는 경우의 [이름, 값]입니다.");
});

test("toUrl: 값에 &, =, ?, #이 있어도 그대로 전달된다", () => {
  equal(read(toUrl({ q: "빵 & 우유=?", page: 1, tags: ["#1"] })), [["q", "빵 & 우유=?"], ["tag", "#1"]]);
});

test("fromUrl: 주소의 값을 알맞은 자료형으로 반환한다", () => {
  equal(fromUrl("/products?q=cup&page=3&tag=a&tag=b"), { q: "cup", page: 3, tags: ["a", "b"] });
});

test("fromUrl: 주소에 없는 항목은 기본값으로 정한다", () => {
  equal(fromUrl("/products"), { q: "", page: 1, tags: [] });
});

test("fromUrl: page가 1 이상의 정수가 아니면 1로 취급한다", () => {
  equal(["abc", "-2", "0", "1.5"].map((p) => fromUrl("/products?page=" + p).page), [1, 1, 1, 1], "page가 abc, -2, 0, 1.5인 경우입니다.");
});

test("toUrl의 결과를 fromUrl에 전달하면 원래의 검색 조건과 같다", () => {
  const state = { q: "빵 & 우유", page: 4, tags: ["할인/신상", "a+b"] };
  equal(fromUrl(toUrl(state)), state);
});
`,
    hints: [
      "먼저 `toUrl`을 완성합니다. `new URLSearchParams()`로 빈 객체를 만들고 `q`, `page`, `tags`의 순서로 조건에 맞는 값만 추가합니다. 검색어의 앞뒤 공백은 `q.trim()`으로 제거합니다. 태그는 반복문으로 하나씩 추가합니다. 이름이 같은 항목을 여러 개 넣어야 하므로 `append`를 사용합니다. `set`은 이름이 같은 기존 항목을 교체하므로 알맞지 않습니다.",
      "넣은 값이 없을 때 물음표가 남지 않아야 합니다. `params.toString()`이 빈 문자열인지 확인한 뒤 주소를 만듭니다. `fromUrl`에서 태그를 `get`으로 읽으면 첫째 태그만 반환되므로 `getAll`을 사용합니다. `get`이 반환하는 값은 문자열이므로, 쪽 번호는 `Number`로 바꾼 뒤 확인합니다.",
      "`fromUrl`에서는 `const params = new URL(url, \"https://a.example\").searchParams;`로 쿼리 문자열을 읽습니다. 둘째 인자는 `/`로 시작하는 주소를 해석할 때 필요한 기준 주소입니다. 검색어는 `params.get(\"q\") ?? \"\"`입니다. `??`는 왼쪽 값이 `null`이거나 `undefined`이면 오른쪽 값을 사용합니다. 쪽 번호는 `const page = Number(params.get(\"page\"));`로 바꿉니다. 반환할 값은 `Number.isInteger(page) && page >= 1 ? page : 1`입니다.",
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
