import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "마지막 검색어의 결과만 남기기",
    prompt: md`
입력하는 동안 결과를 보여 주는 검색을 완성합니다. 주소는 \`GET /api/search?q=검색어\`이고, 답은 낱말의 배열입니다. 검색어에 \`&\`나 \`#\`이 있어도 그대로 전해져야 합니다.

- 입력이 멈추고 **200밀리초가 지나면** 한 번만 보냅니다.
- 결과는 \`#results\`에 낱말마다 \`<li>\` 하나로, 수는 \`#status\`에 \`2개\`처럼 씁니다.
- 새 검색을 보낼 때 앞의 요청이 끝나지 않았으면 **취소합니다.** 늦게 온 답이 새 결과를 덮으면 안 됩니다.
- 칸을 비우면(빈칸만 있을 때도) **바로** 결과와 상태를 비우고, 기다리던 검색과 보낸 요청을 모두 취소합니다. 빈 검색어는 보내지 않습니다.
- 실패하면 \`#status\`에 \`검색하지 못했습니다\`라고 씁니다. 취소한 것은 실패로 알리지 않습니다.
`,
    starter: js`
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

async function search(word) {
  const response = await fetch(\`/api/search?q=\${encodeURIComponent(word)}\`);
  show(await response.json());
}

// TODO: 멈춘 뒤에 보내고, 앞의 요청을 취소하고, 빈 칸과 실패를 처리합니다.
input.addEventListener("input", () => search(input.value));
`,
    page: {
      html: `<label for="q">낱말 찾기</label><br>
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

test("멈추고 200밀리초 뒤에 한 번만 보낸다", async () => {
  clock.start();
  await type("#q", "가위바");
  await clock.tick(199);
  equal(sent(), [], "마지막 글자를 치고 199밀리초까지 보낸 검색어입니다.");
  await clock.tick(1);
  equal(sent(), ["가위바"], "200밀리초가 지난 뒤 보낸 검색어입니다.");
});

test("검색어의 &와 #도 그대로 전한다", async () => {
  clock.start();
  await type("#q", "C# & 웹");
  await clock.tick(1000);
  equal(sent(), ["C# & 웹"], "서버가 받은 검색어입니다.");
});

test("결과와 수를 보여 준다", async () => {
  clock.start();
  await type("#q", "가위");
  await clock.tick(1000);
  equal(words(), ["가위", "가위바위보"]);
  equal(text("#status"), "2개");
});

test("늦게 온 앞의 답이 새 결과를 덮지 않는다", async () => {
  clock.start();
  server.on("GET /api/search", (req) => (req.path.endsWith(encodeURIComponent("가")) ? { json: ["가방", "가위"], delay: 2000 } : { json: ["가위"], delay: 100 }));
  await type("#q", "가");
  await clock.tick(200);
  await type("#q", "가위");
  await clock.tick(5000);
  equal(sent(), ["가", "가위"], "보낸 검색어입니다.");
  equal(words(), ["가위"], "'가'의 답이 '가위'의 답보다 늦게 온 경우입니다.");
});

test("취소는 실패로 알리지 않는다", async () => {
  clock.start();
  server.on("GET /api/search", { json: ["가위"], delay: 1000 });
  await type("#q", "가");
  await clock.tick(200);
  await type("#q", "가위");
  await clock.tick(300);
  ok(!text("#status").includes("검색하지 못했습니다"), "앞의 요청을 취소했을 뿐인데 실패 안내가 나왔습니다.");
});

test("칸을 비우면 바로 비우고 보내지 않는다", async () => {
  clock.start();
  await type("#q", "가위");
  await clock.tick(1000);
  await type("#q", " ");
  equal([words(), text("#status")], [[], ""], "칸에 빈칸만 남은 직후의 [결과, 상태]입니다.");
  await clock.tick(1000);
  equal(sent(), ["가위"], "보낸 검색어입니다.");
});

test("비우면 기다리던 검색과 보낸 요청도 나타나지 않는다", async () => {
  clock.start();
  await type("#q", "나");
  await type("#q", "");
  await clock.tick(1000);
  equal(sent(), [], "보내기 전에 비운 경우 보낸 검색어입니다.");
  server.on("GET /api/search", { json: ["나무"], delay: 1000 });
  await type("#q", "나");
  await clock.tick(300);
  await type("#q", "");
  await clock.tick(2000);
  equal([words(), text("#status")], [[], ""], "답이 오기 전에 비운 경우의 [결과, 상태]입니다.");
});

test("실패하면 알린다", async () => {
  clock.start();
  server.on("GET /api/search", { status: 500, json: [] });
  await type("#q", "가위");
  await clock.tick(1000);
  equal(text("#status"), "검색하지 못했습니다", "서버가 500으로 답한 경우입니다.");
});
`,
    hints: [
      "타이머 하나와 `AbortController` 하나를 `input` 처리기의 바깥에 둡니다. 입력이 있을 때마다 둘 다 취소하고, 빈 칸인지 확인한 뒤 타이머를 새로 맞춥니다.",
      "보낼 때 취소하면 늦습니다. 입력이 있는 순간 취소해야 칸을 비운 경우까지 한 번에 처리됩니다. 처음에는 취소할 것이 없으므로 `controller?.abort()`로 적습니다.",
      "처리기는 `clearTimeout(timer); controller?.abort(); const word = input.value.trim(); if (word === \"\") { results.replaceChildren(); status.textContent = \"\"; return; } timer = setTimeout(() => search(word), 200);`입니다. `search`에서는 새 `AbortController`를 만들어 `signal`을 넘기고, `catch`에서 `AbortError`이면 그냥 돌아갑니다.",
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
읽기 요청이 잠깐 실패해도 다시 보내는 \`getJson(path, times = 3)\`을 만듭니다.

- \`GET\`으로 요청해 성공하면 본문을 JSON으로 읽어 돌려줍니다.
- **연결 실패**, **5xx**, **429**이면 다시 보냅니다. 처음 보내는 것까지 모두 \`times\`번을 넘지 않습니다.
- 다시 보내기 전에 200, 400, 800밀리초처럼 두 배씩 늘려 기다립니다. 마지막 실패 뒤에는 기다리지 않습니다.
- 그 밖의 실패(400, 404 등)는 다시 보내지 않고 바로 던집니다.
- 던지는 오류의 글은 상태 코드가 있으면 \`요청 실패: 500\`처럼 적고, 연결 실패면 \`fetch\`가 던진 오류를 그대로 던집니다.
`,
    starter: js`
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(path, times = 3) {
  // TODO: 실패의 종류를 나누고, 다시 보낼 것만 간격을 늘려 다시 보냅니다.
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

test("성공하면 한 번만 보내고 본문을 준다", async () => {
  clock.start();
  const { result, at } = await run("/api/users/1");
  equal(result, { id: 1, name: "민지", teamId: 10 });
  equal(at.length, 1, "보낸 횟수입니다.");
});

test("5xx면 200, 400밀리초를 기다려 다시 보낸다", async () => {
  clock.start();
  server.on("GET /api/news", [{ status: 503, json: {}, delay: 0 }, { status: 500, json: {}, delay: 0 }, { json: ["새 소식"], delay: 0 }]);
  const { result, at } = await run("/api/news");
  equal(result, ["새 소식"], "두 번 실패하고 세 번째에 성공한 경우입니다.");
  equal(at, [0, 200, 600], "요청을 보낸 때(밀리초)입니다.");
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

test("times번까지만 보내고 마지막 뒤에는 기다리지 않는다", async () => {
  clock.start();
  server.on("GET /api/news", { status: 500, json: {}, delay: 0 });
  const { result, at, took } = await run("/api/news", 4);
  equal(at, [0, 200, 600, 1400], "times가 4일 때 보낸 때입니다.");
  equal(result, "Error 요청 실패: 500");
  equal(took, 1400, "실패를 알린 때입니다.");
});

test("끝까지 연결되지 않으면 fetch의 오류를 던진다", async () => {
  clock.start();
  server.on("GET /api/news", { offline: true, delay: 0 });
  const { result, at } = await run("/api/news", 2);
  equal([at.length, result], [2, "TypeError Failed to fetch"], "[보낸 횟수, 던진 오류]입니다.");
});
`,
    hints: [
      "몇 번째인지 세는 반복문 안에서 요청합니다. 한 번의 결과는 '성공', '다시 보낼 실패', '바로 던질 실패' 셋 중 하나입니다. 이 셋을 나누는 것부터 합니다.",
      "바로 던질 404도 `try` 안에서 던지면 `catch`에 잡혀 다시 보내게 됩니다. 다시 보낼지를 변수에 적어 두거나, 404는 `try` 밖에서 던집니다. 마지막 차례인지는 기다리기 **전에** 확인합니다.",
      "반복마다 `let error; let again = true;`로 시작합니다. `try` 안에서 성공이면 돌려주고, 아니면 `error`에 새 오류를 담고 `again = response.status >= 500 || response.status === 429;`로 정합니다. `catch`에서는 `error`만 채웁니다. 그다음 `if (!again || turn >= times) throw error; await wait(200 * 2 ** (turn - 1));`을 적습니다. `turn`은 1부터 셉니다.",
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
