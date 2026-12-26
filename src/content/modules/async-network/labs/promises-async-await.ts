import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "네 가지 자료를 함께 요청하기",
    prompt: md`
대시보드는 여러 정보를 한 화면에 모아 표시하는 페이지입니다. 대시보드에 쓸 자료 네 가지를 받는 async 함수 \`loadDashboard(api)\`를 완성합니다.

**전달받는 값**

\`api\`는 자료를 요청하는 함수 네 개를 담은 객체입니다. 네 함수는 모두 Promise를 반환합니다.

- \`api.user()\`: 사용자 객체로 이행됩니다. 이 객체의 \`teamId\`는 팀의 번호입니다.
- \`api.team(teamId)\`: 번호가 \`teamId\`인 팀 객체로 이행됩니다.
- \`api.notices()\`: 공지의 배열로 이행됩니다.
- \`api.weather()\`: 날씨로 이행됩니다.

**반환하는 값**

- \`{ user, team, notices, weather }\` 객체로 이행되는 Promise입니다. async 함수에서 이 객체를 \`return\`하면 됩니다.

**규칙**

1. \`api.team\`은 **사용자를 받은 다음** 사용자의 \`teamId\`를 전달해 호출합니다.
2. 서로의 결과가 필요 없는 요청은 **함께 시작**해 가장 짧은 시간에 끝나게 합니다.
3. 날씨 요청이 실패하면 \`weather\`를 \`null\`로 하고 나머지는 그대로 반환합니다.
4. 사용자, 팀, 공지 가운데 하나라도 실패하면 \`loadDashboard\`가 반환한 Promise도 그 오류로 거부됩니다.

**예**: 사용자 200, 팀 300, 공지 400, 날씨 500밀리초가 걸리면 전체는 500밀리초에 끝나야 합니다. 시작 코드처럼 하나씩 기다리면 1,400밀리초가 걸립니다.
`,
    starter: js`
async function loadDashboard(api) {
  // TODO: 지금은 네 요청을 하나씩 기다립니다. 서로의 결과가 필요 없는
  // 요청은 함께 시작합니다.
  // TODO: 날씨 요청이 실패하면 weather를 null로 합니다.
  const user = await api.user();
  const team = await api.team(user.teamId);
  const notices = await api.notices();
  const weather = await api.weather();
  return { user, team, notices, weather };
}

// 서버의 응답을 대신하는 함수입니다. ms밀리초 뒤에 value로
// 이행되는 Promise를 반환합니다.
const later = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));
const api = {
  user: () => later(20, { name: "민지", teamId: 10 }),
  team: (id) => later(30, { id, name: "디자인팀" }),
  notices: () => later(40, ["점검 안내"]),
  weather: () => later(50, "맑음"),
};

const start = Date.now();
console.log(await loadDashboard(api));
console.log("걸린 시간(밀리초)", Date.now() - start);
`,
    tests: js`
const after = (ms, value) => new Promise((resolve, reject) => setTimeout(() => (value instanceof Error ? reject(value) : resolve(value)), ms));
const fake = (changes = {}) => {
  const calls = [];
  const log = (name, make) => (...args) => { calls.push([name, Date.now(), ...args]); return make(...args); };
  return { calls, user: log("user", changes.user ?? (() => after(200, { name: "민지", teamId: 10 }))), team: log("team", changes.team ?? ((id) => after(300, { id, name: "디자인팀" }))), notices: log("notices", changes.notices ?? (() => after(400, ["점검"]))), weather: log("weather", changes.weather ?? (() => after(500, "맑음"))) };
};
const finish = async (api, ms) => {
  let result = "아직 끝나지 않음";
  loadDashboard(api).then((v) => { result = v; }, (e) => { result = "실패: " + e.message; });
  await clock.tick(ms);
  return result;
};

test("네 가지 자료를 모아 반환한다", async () => {
  clock.start();
  equal(await finish(fake(), 2000), { user: { name: "민지", teamId: 10 }, team: { id: 10, name: "디자인팀" }, notices: ["점검"], weather: "맑음" });
});

test("사용자를 받은 뒤 teamId로 팀을 요청한다", async () => {
  clock.start();
  const api = fake({ user: () => after(200, { name: "준호", teamId: 20 }) });
  const begin = Date.now();
  await finish(api, 2000);
  const call = api.calls.find((c) => c[0] === "team");
  equal(call?.[2], 20, "api.team에 전달한 값입니다.");
  equal(call[1] - begin, 200, "api.team을 호출한 때(시작한 뒤 지난 밀리초)입니다. 사용자는 200밀리초 뒤에 도착합니다.");
});

test("관계없는 요청을 함께 시작해 500밀리초에 끝난다", async () => {
  clock.start();
  const result = await finish(fake(), 500);
  ok(result.weather === "맑음", "사용자 200 + 팀 300, 공지 400, 날씨 500이므로 500밀리초에 끝나야 합니다. 500밀리초가 지났을 때의 상태: " + (typeof result === "string" ? result : "값이 빠져 있음") + ".");
});

test("날씨 요청이 실패해도 나머지를 반환한다", async () => {
  clock.start();
  const result = await finish(fake({ weather: () => after(100, new Error("날씨 서버 점검")) }), 2000);
  equal([result.weather, result.notices, result.team?.name], [null, ["점검"], "디자인팀"], "[weather, notices, team.name]입니다.");
});

test("공지 요청이 실패하면 loadDashboard도 그 오류로 거부된다", async () => {
  clock.start();
  equal(await finish(fake({ notices: () => after(100, new Error("공지를 읽지 못함")) }), 2000), "실패: 공지를 읽지 못함");
});
`,
    hints: [
      "네 요청 가운데 앞의 결과가 필요한 것은 팀뿐입니다. 먼저 사용자를 받은 뒤 팀을 받는 async 함수를 하나 만들어 두 요청을 묶습니다. 그다음 이 함수의 호출, 공지 요청, 날씨 요청을 `Promise.all`에 전달해 함께 기다립니다.",
      "요청은 함수를 호출하는 순간 시작됩니다. 호출할 때마다 `await`를 쓰면 다음 요청이 늦게 시작되므로, `Promise.all`에 전달하는 배열 안에서는 `await` 없이 호출합니다. `Promise.all`은 하나라도 거부되면 전체가 거부됩니다. 날씨에는 `catch`를 붙여 실패를 `null`로 바꾼 뒤 전달합니다.",
      "두 요청을 묶는 함수는 `const userAndTeam = async () => { … };`입니다. 안에서 `const user = await api.user();`를 실행하고 `return [user, await api.team(user.teamId)];`로 두 값을 배열에 담아 반환합니다. `Promise.all`에는 `[userAndTeam(), api.notices(), api.weather().catch(() => null)]`을 전달합니다. 결과는 `const [[user, team], notices, weather] = await Promise.all(…);`로 받습니다. 첫 결과가 배열이므로 대괄호를 한 번 더 씁니다.",
    ],
    solution: js`
async function loadDashboard(api) {
  const userAndTeam = async () => {
    const user = await api.user();
    return [user, await api.team(user.teamId)];
  };
  const [[user, team], notices, weather] = await Promise.all([
    userAndTeam(),
    api.notices(),
    api.weather().catch(() => null),
  ]);
  return { user, team, notices, weather };
}

const later = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));
const api = {
  user: () => later(20, { name: "민지", teamId: 10 }),
  team: (id) => later(30, { id, name: "디자인팀" }),
  notices: () => later(40, ["점검 안내"]),
  weather: () => later(50, "맑음"),
};

const start = Date.now();
console.log(await loadDashboard(api));
console.log("걸린 시간(밀리초)", Date.now() - start);
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "동시에 진행하는 작업의 수 제한하기",
    prompt: md`
사진 300장의 업로드를 한꺼번에 시작하면 서버와 휴대폰이 한 번에 처리할 양이 많아져 느려지거나 실패할 수 있습니다. 동시에 진행하는 작업의 수를 제한하는 async 함수 \`mapLimit(items, limit, work)\`을 완성합니다.

**전달받는 값**

- \`items\`: 처리할 항목의 배열입니다.
- \`limit\`: 동시에 진행할 수 있는 작업의 최대 개수입니다.
- \`work\`: 항목 하나를 처리하는 함수입니다. \`work(item)\`은 결과로 이행되는 Promise를 반환합니다.

**반환하는 값**

- 항목마다 \`work(item)\`의 결과를 모은 배열로 이행되는 Promise입니다.

**규칙**

1. 동시에 진행 중인 \`work\`는 \`limit\`개를 넘지 않습니다.
2. 하나가 끝나면 **바로** 다음 항목을 시작합니다. 함께 시작한 다른 작업이 끝나기를 기다리지 않습니다.
3. 결과의 순서는 끝난 순서가 아니라 \`items\`의 순서입니다.
4. \`work\`가 하나라도 실패하면 \`mapLimit\`이 반환한 Promise도 그 오류로 거부됩니다.

**예**: 걸리는 시간이 400, 100, 100, 100밀리초인 항목 네 개를 \`limit\` 2로 처리합니다. 첫째와 둘째를 0밀리초에 함께 시작합니다. 둘째가 끝나는 100밀리초에 셋째를, 셋째가 끝나는 200밀리초에 넷째를 시작합니다. 모든 작업은 400밀리초에 끝납니다.
`,
    starter: js`
async function mapLimit(items, limit, work) {
  const results = [];
  // TODO: work를 동시에 limit개까지만 실행하고, 결과를 items의 순서대로
  // results에 저장합니다.
  return results;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// 업로드를 대신하는 함수입니다. 20밀리초 뒤에 파일 이름으로 이행됩니다.
const upload = async (name) => {
  console.log("시작", name);
  await wait(20);
  return name + ".jpg";
};

console.log(await mapLimit(["a", "b", "c"], 2, upload));
`,
    tests: js`
const run = async (times, limit) => {
  clock.start();
  const begin = Date.now();
  let now = 0;
  let most = 0;
  const starts = [];
  const work = (ms) => new Promise((resolve) => {
    now += 1;
    most = Math.max(most, now);
    starts.push(Date.now() - begin);
    setTimeout(() => { now -= 1; resolve(ms * 2); }, ms);
  });
  let result = null;
  let took = null;
  mapLimit(times, limit, work).then((v) => { result = v; took = Date.now() - begin; });
  await clock.tick(5000);
  return { result, most, starts, took };
};

test("결과를 items의 순서대로 모은다", async () => {
  const { result } = await run([300, 100, 200], 3);
  equal(result, [600, 200, 400], "300, 100, 200밀리초가 걸리는 작업의 결과입니다. 끝난 순서가 아니라 items의 순서여야 합니다.");
});

test("동시에 limit개를 넘지 않는다", async () => {
  const { most, result } = await run([100, 100, 100, 100, 100], 2);
  equal(result?.length, 5, "결과 배열의 길이입니다.");
  equal(most, 2, "limit이 2일 때 동시에 진행된 작업의 최대 개수입니다.");
});

test("하나가 끝나면 바로 다음 항목을 시작한다", async () => {
  const { starts, took } = await run([400, 100, 100, 100], 2);
  equal(starts, [0, 0, 100, 200], "limit이 2일 때 항목마다 시작한 때(밀리초)입니다. 400밀리초가 걸리는 첫 작업을 기다리지 않아야 합니다.");
  equal(took, 400, "모든 작업이 끝난 때(밀리초)입니다.");
});

test("limit이 항목보다 많거나 항목이 없어도 된다", async () => {
  equal((await run([100, 100], 10)).result, [200, 200], "항목 2개, limit 10입니다.");
  equal((await run([], 3)).result, [], "항목이 없는 경우입니다.");
});

test("작업이 하나라도 실패하면 mapLimit도 그 오류로 거부된다", async () => {
  const failing = async (n) => { if (n === 2) throw new Error(n + "번 실패"); return n; };
  await rejects(() => mapLimit([1, 2, 3], 2, failing), "2번 실패");
});
`,
    hints: [
      "먼저 항목을 하나씩 처리하는 async 함수 `worker`를 만듭니다. `worker`는 남은 항목이 있는 동안 다음 항목의 `work`를 호출하고, 끝나기를 기다려 결과를 저장하는 일을 반복합니다. 이 함수를 `limit`번 호출해 함께 실행합니다. `worker` 하나는 한 번에 한 항목만 처리하므로 동시에 진행되는 작업은 `limit`개를 넘지 않습니다.",
      "다음에 처리할 항목의 인덱스 `next`는 `worker` 바깥에 선언해 모든 `worker`가 함께 씁니다. `await`에서 멈춘 동안 다른 `worker`가 실행되므로, `await`보다 앞에서 인덱스를 `i`에 저장하고 `next`를 1 늘립니다. 그래야 같은 항목을 두 번 처리하지 않습니다. `push`로 추가하면 끝난 순서대로 저장되므로 결과는 `results[i]`에 저장합니다.",
      "`const i = next++;`는 `next`의 값을 `i`에 저장한 뒤 `next`를 1 늘립니다. `worker`는 `while (next < items.length)` 안에서 이 줄과 `results[i] = await work(items[i]);`를 반복합니다. `Array.from({ length: limit }, worker)`는 `worker`를 `limit`번 호출하고, 반환된 Promise를 모은 배열을 만듭니다. 이 배열을 `await Promise.all(…)`에 전달해 모두 기다린 뒤 `results`를 반환합니다.",
    ],
    solution: js`
async function mapLimit(items, limit, work) {
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await work(items[i]);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const upload = async (name) => {
  console.log("시작", name);
  await wait(20);
  return name + ".jpg";
};

console.log(await mapLimit(["a", "b", "c"], 2, upload));
`,
  },
]);
