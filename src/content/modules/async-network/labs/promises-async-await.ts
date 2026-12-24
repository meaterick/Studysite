import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "함께 받고, 되는 것만이라도 보여 주기",
    prompt: md`
대시보드에 쓸 자료를 받는 함수를 완성합니다. \`api\`의 함수는 모두 \`Promise\`를 돌려줍니다.

\`loadDashboard(api)\`는 \`{ user, team, notices, weather }\`를 돌려줍니다.

- \`api.user()\`: 사용자 객체입니다. \`teamId\`가 들어 있습니다.
- \`api.team(teamId)\`: 사용자의 팀입니다. **사용자를 받은 다음**에 부릅니다.
- \`api.notices()\`: 공지 배열입니다.
- \`api.weather()\`: 날씨입니다. 실패하면 \`null\`로 둡니다.

기다릴 필요가 없는 요청은 **함께 시작**해 가장 짧은 시간에 끝나야 합니다. 사용자, 팀, 공지 가운데 하나라도 실패하면 \`loadDashboard\`도 그 오류로 실패합니다.
`,
    starter: js`
async function loadDashboard(api) {
  // TODO: 차례로 기다리지 않고 함께 받을 수 있는 것은 함께 받습니다.
  const user = await api.user();
  const team = await api.team(user.teamId);
  const notices = await api.notices();
  const weather = await api.weather();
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

test("네 가지 자료를 모아 돌려준다", async () => {
  clock.start();
  equal(await finish(fake(), 2000), { user: { name: "민지", teamId: 10 }, team: { id: 10, name: "디자인팀" }, notices: ["점검"], weather: "맑음" });
});

test("팀은 사용자를 받은 뒤 teamId로 부른다", async () => {
  clock.start();
  const api = fake({ user: () => after(200, { name: "준호", teamId: 20 }) });
  const begin = Date.now();
  await finish(api, 2000);
  const call = api.calls.find((c) => c[0] === "team");
  equal(call?.[2], 20, "team에 넣은 값입니다.");
  equal(call[1] - begin, 200, "team을 부른 때(시작하고 지난 밀리초)입니다. 사용자는 200밀리초에 옵니다.");
});

test("함께 시작해 500밀리초에 끝난다", async () => {
  clock.start();
  const result = await finish(fake(), 500);
  ok(result.weather === "맑음", "사용자 200 + 팀 300, 공지 400, 날씨 500이므로 500밀리초면 끝나야 합니다. 지금은 " + (typeof result === "string" ? result : "값이 빠져 있음") + "입니다.");
});

test("날씨가 실패해도 나머지를 준다", async () => {
  clock.start();
  const result = await finish(fake({ weather: () => after(100, new Error("날씨 서버 점검")) }), 2000);
  equal([result.weather, result.notices, result.team?.name], [null, ["점검"], "디자인팀"], "[weather, notices, team.name]입니다.");
});

test("공지가 실패하면 그 오류로 실패한다", async () => {
  clock.start();
  equal(await finish(fake({ notices: () => after(100, new Error("공지를 읽지 못함")) }), 2000), "실패: 공지를 읽지 못함");
});
`,
    hints: [
      "네 가지 가운데 앞의 결과가 있어야 하는 것은 하나뿐입니다. 사용자와 팀을 하나의 이어진 일로 묶고, 나머지와 함께 기다립니다.",
      "함수를 부르는 순간 요청이 시작됩니다. `await` 없이 먼저 부르고, `Promise.all`로 한꺼번에 기다립니다. 날씨의 실패는 `Promise.all`에 넣기 전에 `catch`로 바꾸어 둡니다.",
      "`const userAndTeam = async () => { const user = await api.user(); return [user, await api.team(user.teamId)]; };`를 만들고 `const [[user, team], notices, weather] = await Promise.all([userAndTeam(), api.notices(), api.weather().catch(() => null)]);`로 받습니다.",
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
    title: "한 번에 몇 개까지만 보내기",
    prompt: md`
사진 300장을 한꺼번에 올리면 서버와 휴대폰이 모두 힘들어합니다. **동시에 정한 수까지만** 실행하는 함수를 만듭니다.

\`mapLimit(items, limit, work)\`은 항목마다 \`work(item)\`을 불러 결과의 배열로 이행됩니다.

- 동시에 진행 중인 \`work\`는 \`limit\`개를 넘지 않습니다.
- 하나가 끝나면 **기다리지 않고 바로** 다음 항목을 시작합니다. 한 묶음이 모두 끝나기를 기다리지 않습니다.
- 결과는 끝난 순서가 아니라 \`items\`의 순서입니다.
- \`work\`가 하나라도 실패하면 \`mapLimit\`도 그 오류로 실패합니다.
`,
    starter: js`
async function mapLimit(items, limit, work) {
  const results = [];
  // TODO: 동시에 limit개까지만 실행하고 결과를 items의 순서로 모읍니다.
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

test("결과를 items의 순서로 모은다", async () => {
  const { result } = await run([300, 100, 200], 3);
  equal(result, [600, 200, 400], "300, 100, 200밀리초 걸리는 일의 결과입니다. 끝나는 순서와 다릅니다.");
});

test("동시에 limit개를 넘지 않는다", async () => {
  const { most, result } = await run([100, 100, 100, 100, 100], 2);
  equal(result?.length, 5, "결과의 수입니다.");
  equal(most, 2, "limit이 2일 때 동시에 진행된 가장 큰 수입니다.");
});

test("하나가 끝나면 바로 다음을 시작한다", async () => {
  const { starts, took } = await run([400, 100, 100, 100], 2);
  equal(starts, [0, 0, 100, 200], "limit이 2일 때 항목마다 시작한 때입니다. 400밀리초 걸리는 첫 일을 기다리지 않습니다.");
  equal(took, 400, "모두 끝난 때입니다.");
});

test("limit이 항목보다 많거나 항목이 없어도 된다", async () => {
  equal((await run([100, 100], 10)).result, [200, 200], "항목 2개, limit 10입니다.");
  equal((await run([], 3)).result, [], "항목이 없는 경우입니다.");
});

test("하나라도 실패하면 그 오류로 실패한다", async () => {
  const failing = async (n) => { if (n === 2) throw new Error(n + "번 실패"); return n; };
  await rejects(() => mapLimit([1, 2, 3], 2, failing), "2번 실패");
});
`,
    hints: [
      "일꾼 `limit`명이 같은 목록에서 하나씩 가져가 처리한다고 보면 됩니다. 일꾼 하나는 '남은 것이 있는 동안 다음 항목을 가져와 처리한다'를 되풀이하는 `async` 함수입니다.",
      "다음 항목의 자리(`next`)는 일꾼이 함께 쓰는 변수입니다. `await` 앞에서 자리를 정하고 1을 늘려야 두 일꾼이 같은 항목을 가져가지 않습니다. 결과는 `push`가 아니라 그 자리에 넣습니다.",
      "`const worker = async () => { while (next < items.length) { const i = next++; results[i] = await work(items[i]); } };`를 만들고 `await Promise.all(Array.from({ length: limit }, worker));`로 모두 기다립니다.",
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
