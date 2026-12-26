import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "마지막 검색어의 결과만 남기기",
    prompt: md`
입력하는 동안 결과를 보여 주는 검색 화면을 완성합니다. 시작 코드는 입력이 있을 때마다 요청을 보내고, 앞의 요청을 취소하지 않으며, 실패도 처리하지 않습니다.

**전달받는 값**

- \`#q\`: 검색어를 입력하는 칸입니다.
- \`GET /api/search?q=검색어\`: 이 주소로 요청하면 서버가 단어의 배열로 응답합니다. 예: \`["가위", "가위바위보"]\`

**화면에 표시하는 값**

- \`#results\`: 단어마다 \`<li>\` 하나를 표시합니다.
- \`#status\`: 결과의 개수를 \`2개\`처럼 표시합니다. 이 두 가지는 시작 코드의 \`show(words)\`가 처리합니다.

**규칙**

1. 입력이 멈추고 **200밀리초가 지나면** 요청을 한 번만 보냅니다.
2. 검색어에 \`&\`나 \`#\`이 있어도 서버에 그대로 전달되어야 합니다.
3. 검색어가 바뀌면 아직 끝나지 않은 앞의 요청을 **취소합니다.** 늦게 도착한 앞의 응답이 새 결과를 바꾸면 안 됩니다.
4. 입력 칸이 비거나 공백만 남으면 **바로** \`#results\`와 \`#status\`를 비웁니다. 예약한 검색과 보낸 요청도 모두 취소합니다. 빈 검색어는 보내지 않습니다.
5. 연결에 실패하거나 서버가 500처럼 실패로 응답하면 \`#results\`를 비우고 \`#status\`에 \`검색하지 못했습니다\`를 표시합니다. 취소한 요청은 실패로 알리지 않습니다.

**예**

- \`가위\`를 입력하고 200밀리초가 지나면 요청을 보냅니다. 응답이 도착하면 \`가위\`와 \`가위바위보\`가 목록에, \`2개\`가 \`#status\`에 표시됩니다.
- \`가\`의 응답이 오기 전에 \`가위\`로 바꾸면 \`가위\`의 결과만 표시됩니다.
`,
    starter: js`
const input = document.querySelector("#q");
const results = document.querySelector("#results");
const status = document.querySelector("#status");

function show(words) {  // 단어의 배열을 전달받아 목록과 개수를 표시합니다.
  results.replaceChildren(...words.map((word) => {
    const li = document.createElement("li");
    li.textContent = word;
    return li;
  }));
  status.textContent = \`\${words.length}개\`;
}

async function search(word) {
  const response = await fetch(\`/api/search?q=\${encodeURIComponent(word)}\`);
  show(await response.json());
}

// TODO: 입력이 멈춘 뒤에 보내고, 앞의 요청을 취소하고,
// 빈 검색어와 실패를 처리합니다.
input.addEventListener("input", () => search(input.value));
`,
    page: {
      html: `<label for="q">단어 찾기</label><br>
<input id="q" autocomplete="off" placeholder="가위">
<p id="status" role="status"></p>
<ul id="results"></ul>
`,
      css: `#status { min-height: 20px; color: dimgray; }
`,
    },
    tests: js`
const sent = () => server.requests.map((r) => new URL(r.path, "https://a.example").searchParams.get("q"));
const words = () => $$("#results li").map(text);

test("입력이 멈추고 200밀리초가 지나면 한 번만 보낸다", async () => {
  clock.start();
  await type("#q", "가위바");
  await clock.tick(199);
  equal(sent(), [], "마지막으로 입력하고 199밀리초가 지날 때까지 보낸 검색어입니다.");
  await clock.tick(1);
  equal(sent(), ["가위바"], "200밀리초가 지난 뒤 보낸 검색어입니다.");
});

test("검색어의 &와 #도 그대로 전달한다", async () => {
  clock.start();
  await type("#q", "C# & 웹");
  await clock.tick(1000);
  equal(sent(), ["C# & 웹"], "서버가 받은 검색어입니다.");
});

test("결과 목록과 개수를 표시한다", async () => {
  clock.start();
  await type("#q", "가위");
  await clock.tick(1000);
  equal(words(), ["가위", "가위바위보"]);
  equal(text("#status"), "2개");
});

test("늦게 도착한 앞의 응답이 새 결과를 바꾸지 않는다", async () => {
  clock.start();
  server.on("GET /api/search", (req) => (req.path.endsWith(encodeURIComponent("가")) ? { json: ["가방", "가위"], delay: 2000 } : { json: ["가위"], delay: 100 }));
  await type("#q", "가");
  await clock.tick(200);
  await type("#q", "가위");
  await clock.tick(5000);
  equal(sent(), ["가", "가위"], "보낸 검색어입니다.");
  equal(words(), ["가위"], "'가'의 응답이 '가위'의 응답보다 늦게 도착한 경우의 결과 목록입니다.");
});

test("취소한 요청은 실패로 알리지 않는다", async () => {
  clock.start();
  server.on("GET /api/search", { json: ["가위"], delay: 1000 });
  await type("#q", "가");
  await clock.tick(200);
  await type("#q", "가위");
  await clock.tick(300);
  ok(!text("#status").includes("검색하지 못했습니다"), "앞의 요청을 취소한 것인데 실패 안내가 표시되었습니다.");
});

test("입력 칸을 비우면 결과를 바로 비우고 요청을 보내지 않는다", async () => {
  clock.start();
  await type("#q", "가위");
  await clock.tick(1000);
  await type("#q", " ");
  equal([words(), text("#status")], [[], ""], "입력 칸에 공백만 남은 직후의 [결과, 상태]입니다.");
  await clock.tick(1000);
  equal(sent(), ["가위"], "보낸 검색어입니다.");
});

test("입력 칸을 비우면 예약한 검색과 보낸 요청도 취소한다", async () => {
  clock.start();
  await type("#q", "나");
  await type("#q", "");
  await clock.tick(1000);
  equal(sent(), [], "요청을 보내기 전에 비운 경우, 서버로 보낸 검색어입니다.");
  server.on("GET /api/search", { json: ["나무"], delay: 1000 });
  await type("#q", "나");
  await clock.tick(300);
  await type("#q", "");
  await clock.tick(2000);
  equal([words(), text("#status")], [[], ""], "응답이 오기 전에 비운 경우의 [결과, 상태]입니다.");
});

test("실패하면 알린다", async () => {
  clock.start();
  server.on("GET /api/search", { status: 500, json: [] });
  await type("#q", "가위");
  await clock.tick(1000);
  equal(text("#status"), "검색하지 못했습니다", "서버가 500으로 응답한 경우의 상태입니다.");
});
`,
    hints: [
      "입력이 있을 때마다 할 일을 순서대로 정합니다. 먼저 예약한 타이머와 앞의 요청을 모두 취소합니다. 그다음 검색어가 비었는지 확인합니다. 비었으면 결과와 상태를 비우고 끝내고, 아니면 타이머를 새로 예약합니다. 다음 입력에서도 취소할 수 있도록 `timer`와 `controller`는 함수 바깥에 선언합니다.",
      "틀리기 쉬운 점은 세 가지입니다. 첫째, 요청을 보낼 때 취소하면 입력 칸을 비운 경우에 앞의 요청이 남습니다. 입력이 있는 순간에 취소합니다. 둘째, 본문의 `debounce()`를 그대로 쓰면 예약한 검색을 바깥에서 취소할 수 없으므로 타이머를 직접 다룹니다. 셋째, `fetch`는 500 응답을 받아도 거부되지 않으므로 `response.ok`를 확인합니다.",
      "`input` 이벤트의 함수는 `clearTimeout(timer); controller?.abort();`로 시작합니다. 그다음 `const word = input.value.trim();`으로 앞뒤 공백을 제거합니다. `word === \"\"`이면 `results.replaceChildren();`과 `status.textContent = \"\";`로 비우고 `return`합니다. 아니면 `timer = setTimeout(() => search(word), 200);`으로 예약합니다. `search`는 `controller = new AbortController();`로 시작합니다. `fetch`의 두 번째 인자로 `{ signal: controller.signal }`을 전달합니다. `response.ok`가 거짓이면 오류를 던집니다. `catch`에서는 `AbortError`이면 `return`하고, 아니면 결과를 비우고 실패 안내를 표시합니다.",
    ],
    solution: js`
const input = document.querySelector("#q");
const results = document.querySelector("#results");
const status = document.querySelector("#status");

function show(words) {
  results.replaceChildren(...words.map((word) => {
    const li = document.createElement("li");
    li.textContent = word;
    return li;
  }));
  status.textContent = \`\${words.length}개\`;
}

let timer;
let controller = null;

async function search(word) {
  controller = new AbortController();
  try {
    const response = await fetch(\`/api/search?q=\${encodeURIComponent(word)}\`, { signal: controller.signal });
    if (!response.ok) throw new Error(\`요청 실패: \${response.status}\`);
    show(await response.json());
  } catch (error) {
    if (error.name === "AbortError") return;
    results.replaceChildren();
    status.textContent = "검색하지 못했습니다";
  }
}

input.addEventListener("input", () => {
  clearTimeout(timer);
  controller?.abort();
  const word = input.value.trim();
  if (word === "") {
    results.replaceChildren();
    status.textContent = "";
    return;
  }
  timer = setTimeout(() => search(word), 200);
});
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "간격을 늘려 다시 보내기",
    prompt: md`
일시적으로 실패한 읽기 요청을 간격을 늘려 가며 다시 보내는 함수 \`getJson(path, times = 3)\`을 완성합니다.

**전달받는 값**

- \`path\`: 요청할 주소입니다.
- \`times\`: 처음 요청까지 포함해 요청을 보낼 수 있는 최대 횟수입니다. \`times = 3\`은 값을 전달하지 않으면 3을 쓴다는 뜻입니다.

**반환하는 값**

- 성공하면 응답의 본문을 JSON으로 읽은 값을 반환합니다. 끝까지 실패하면 오류를 던집니다.

**규칙**

1. \`GET\`으로 요청합니다. 성공하면 다시 보내지 않습니다.
2. **연결 실패**, **5xx**(500~599), **429**이면 다시 보냅니다. 요청은 모두 \`times\`번을 넘지 않습니다.
3. 다시 보내기 전에 200, 400, 800밀리초처럼 두 배씩 늘려 기다립니다. 429도 같은 간격으로 기다리며, \`Retry-After\` 헤더는 확인하지 않습니다. 마지막 요청이 실패하면 기다리지 않고 바로 오류를 던집니다.
4. 그 밖의 실패(400, 404 등)는 다시 보내지 않고 바로 오류를 던집니다.
5. 응답을 받았으면 오류의 메시지는 \`요청 실패: 500\`처럼 상태 코드를 포함합니다. 연결 실패이면 \`fetch\`가 던진 오류를 그대로 던집니다.

**예**

- 503, 500, 성공의 순서로 응답을 받으면 요청을 0, 200, 600밀리초에 보내고 세 번째 응답의 본문을 반환합니다. 첫 실패 뒤 200밀리초, 두 번째 실패 뒤 400밀리초를 기다리기 때문입니다.
- 404를 받으면 한 번만 보내고 메시지가 \`요청 실패: 404\`인 오류를 던집니다.
`,
    starter: js`
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(path, times = 3) {
  // TODO: 실패의 종류를 구분하고, 다시 보낼 실패이면 간격을
  // 늘려 가며 다시 보냅니다.
  const response = await fetch(path);
  return response.json();
}

console.log(await getJson("/api/users/1"));
`,
    tests: js`
const run = async (path, times, ms = 10000) => {
  const begin = Date.now();
  const at = [];
  const real = fetch;
  globalThis.fetch = (...args) => { at.push(Date.now() - begin); return real(...args); };
  let result = "아직 끝나지 않음";
  let took = null;
  const finish = (value) => { result = value; took = Date.now() - begin; };
  getJson(path, times).then(finish, (e) => finish(e.name + " " + e.message));
  await clock.tick(ms);
  globalThis.fetch = real;
  return { result, at, took };
};

test("성공하면 한 번만 보내고 본문을 반환한다", async () => {
  clock.start();
  const { result, at } = await run("/api/users/1");
  equal(result, { id: 1, name: "민지", teamId: 10 });
  equal(at.length, 1, "보낸 횟수입니다.");
});

test("5xx이면 200, 400밀리초를 차례로 기다린 뒤 다시 보낸다", async () => {
  clock.start();
  server.on("GET /api/news", [{ status: 503, json: {}, delay: 0 }, { status: 500, json: {}, delay: 0 }, { json: ["새 소식"], delay: 0 }]);
  const { result, at } = await run("/api/news");
  equal(result, ["새 소식"], "두 번 실패하고 세 번째에 성공한 경우입니다.");
  equal(at, [0, 200, 600], "요청을 보낸 시각(밀리초)입니다.");
});

test("연결 실패와 429도 다시 보낸다", async () => {
  clock.start();
  server.on("GET /api/news", [{ offline: true, delay: 0 }, { status: 429, json: {}, delay: 0 }, { json: ["새 소식"], delay: 0 }]);
  equal((await run("/api/news")).result, ["새 소식"]);
});

test("404와 400은 다시 보내지 않는다", async () => {
  clock.start();
  const missing = await run("/api/users/99");
  equal([missing.at.length, missing.result], [1, "Error 요청 실패: 404"], "404를 받은 경우의 [보낸 횟수, 던진 오류]입니다.");
  server.on("GET /api/news", { status: 400, json: {} });
  equal((await run("/api/news")).at.length, 1, "400을 받은 경우의 보낸 횟수입니다.");
});

test("times번까지만 보내고 마지막 실패 뒤에는 기다리지 않는다", async () => {
  clock.start();
  server.on("GET /api/news", { status: 500, json: {}, delay: 0 });
  const { result, at, took } = await run("/api/news", 4);
  equal(at, [0, 200, 600, 1400], "times가 4일 때 요청을 보낸 시각(밀리초)입니다.");
  equal(result, "Error 요청 실패: 500");
  equal(took, 1400, "오류를 던진 시각(밀리초)입니다.");
});

test("끝까지 연결에 실패하면 fetch의 오류를 그대로 던진다", async () => {
  clock.start();
  server.on("GET /api/news", { offline: true, delay: 0 });
  const { result, at } = await run("/api/news", 2);
  equal([at.length, result], [2, "TypeError Failed to fetch"], "[보낸 횟수, 던진 오류]입니다.");
});
`,
    hints: [
      "요청 한 번의 결과를 세 가지로 구분하는 것부터 합니다. 성공이면 본문을 반환합니다. 연결 실패, 5xx, 429이면 기다렸다가 다시 보냅니다. 그 밖의 실패이면 바로 오류를 던집니다. 이 과정을 반복문 안에 작성하고, 몇 번째 요청인지 변수로 셉니다.",
      "404일 때 `try` 안에서 오류를 던지면 바로 아래의 `catch`가 그 오류를 처리해 다시 보내게 됩니다. 다시 보낼지를 변수에 저장하고, 오류는 `try`와 `catch`가 끝난 뒤에 던집니다. 마지막 요청인지는 기다리기 **전에** 확인합니다. 기다린 뒤에 확인하면 오류를 늦게 던집니다.",
      "`for (let turn = 1; ; turn++)`로 반복합니다. 가운데 조건을 비우면 `return`이나 `throw`를 실행할 때까지 반복합니다. 반복할 때마다 `let error; let again = true;`로 시작합니다. `try`에서 요청하고, 성공이면 `return await response.json();`을 실행합니다. 실패이면 `error`에 새 오류를 저장합니다. 이어서 `again = response.status >= 500 || response.status === 429;`로 다시 보낼지 정합니다. `catch (cause)`에서는 `error = cause;`만 실행합니다. 그 뒤에 `if (!again || turn >= times) throw error;`와 `await wait(200 * 2 ** (turn - 1));`을 차례로 작성합니다.",
    ],
    solution: js`
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(path, times = 3) {
  for (let turn = 1; ; turn++) {
    let error;
    let again = true;
    try {
      const response = await fetch(path);
      if (response.ok) return await response.json();
      error = new Error(\`요청 실패: \${response.status}\`);
      again = response.status >= 500 || response.status === 429;
    } catch (cause) {
      error = cause;
    }
    if (!again || turn >= times) throw error;
    await wait(200 * 2 ** (turn - 1));
  }
}

console.log(await getJson("/api/users/1"));
`,
  },
]);
