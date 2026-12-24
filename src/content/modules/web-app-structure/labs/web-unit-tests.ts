import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "틀린 코드를 찾아내는 예 고르기",
    prompt: md`
이번에는 코드가 아니라 **테스트**를 씁니다. 배송비의 규칙은 다음과 같습니다.

- 주문 금액이 50,000원 이상이면 기본 배송비가 0원, 아니면 3,000원입니다.
- 섬 지역이면 2,500원을 **더합니다.** 기본 배송비가 0원이어도 더합니다.
- 주문 금액이 0원이면(빈 장바구니) 섬 지역이어도 배송비는 0원입니다.

배열 \`cases\`에 \`{ total, island, fee }\` 모양의 예를 넣습니다. \`fee\`는 규칙대로 구한 배송비입니다. 채점은 이렇게 합니다.

1. 규칙대로 만든 맞는 코드에서 **모든 예가 통과**해야 합니다.
2. 틀린 코드 다섯 개에서 각각 **하나 이상 실패**해야 합니다.

예는 **여섯 개를 넘지 않게** 고릅니다.
`,
    starter: js`
const cases = [
  { total: 10000, island: false, fee: 3000 },
  // TODO: 틀린 코드를 찾아낼 예를 더합니다.
];

console.log("예의 수", cases.length);
`,
    tests: js`
const right = (total, island) => (total === 0 ? 0 : (total >= 50000 ? 0 : 3000) + (island ? 2500 : 0));
const caught = (f) => cases.some((c) => f(c.total, c.island) !== c.fee);

test("맞는 코드에서는 모든 예가 통과한다", () => {
  ok(cases.length > 0, "cases가 비어 있습니다.");
  for (const c of cases) equal(c.fee, right(c.total, c.island), "금액 " + c.total + "원, " + (c.island ? "섬 지역" : "섬이 아닌 곳") + "의 fee를 규칙대로 다시 구하십시오.");
});

test("예는 여섯 개를 넘지 않는다", () => {
  ok(cases.length <= 6, "예가 " + cases.length + "개입니다.");
});

test("틀린 코드 1: 무료 배송이 아예 없다", () => {
  ok(caught((t, i) => (t === 0 ? 0 : 3000 + (i ? 2500 : 0))), "금액이 아주 커도 3,000원을 받는 코드가 모든 예를 통과했습니다.");
});

test("틀린 코드 2: 딱 50,000원일 때 무료가 아니다", () => {
  ok(caught((t, i) => (t === 0 ? 0 : (t > 50000 ? 0 : 3000) + (i ? 2500 : 0))), "이상(>=)을 초과(>)로 쓴 코드가 모든 예를 통과했습니다.");
});

test("틀린 코드 3: 무료 기준이 50,000원보다 낮다", () => {
  ok(caught((t, i) => (t === 0 ? 0 : (t >= 49000 ? 0 : 3000) + (i ? 2500 : 0))), "49,000원부터 무료인 코드가 모든 예를 통과했습니다.");
});

test("틀린 코드 4: 무료 배송이면 섬 요금도 받지 않는다", () => {
  ok(caught((t, i) => (t === 0 || t >= 50000 ? 0 : 3000 + (i ? 2500 : 0))), "두 조건이 겹친 경우를 잘못 처리한 코드가 모든 예를 통과했습니다.");
});

test("틀린 코드 5: 빈 장바구니에도 섬 요금을 받는다", () => {
  ok(caught((t, i) => (t === 0 ? (i ? 2500 : 0) : (t >= 50000 ? 0 : 3000) + (i ? 2500 : 0))), "빈 장바구니에 2,500원을 받는 코드가 모든 예를 통과했습니다.");
});
`,
    hints: [
      "규칙의 문장마다 '이 문장을 빠뜨린 코드라면 어떤 값에서 결과가 달라지는가'를 묻습니다. 그 값이 예가 됩니다.",
      "무료 배송의 기준은 바로 아래(49,999원)와 딱 그 값(50,000원)이 모두 필요합니다. 섬 지역은 무료가 아닐 때, 무료일 때, 비었을 때의 결과가 서로 다릅니다.",
      "`{ total: 49999, island: false, fee: 3000 }`, `{ total: 50000, island: false, fee: 0 }`, `{ total: 50000, island: true, fee: 2500 }`, `{ total: 0, island: true, fee: 0 }`을 더합니다.",
    ],
    solution: js`
const cases = [
  { total: 10000, island: false, fee: 3000 },
  { total: 49999, island: false, fee: 3000 },
  { total: 50000, island: false, fee: 0 },
  { total: 10000, island: true, fee: 5500 },
  { total: 50000, island: true, fee: 2500 },
  { total: 0, island: true, fee: 0 },
];

console.log("예의 수", cases.length);
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "작은 테스트 도구 만들기",
    prompt: md`
테스트를 실행하고 결과를 모으는 \`run(tests)\`를 만듭니다. \`tests\`는 \`{ name, fn }\`의 배열이고, \`fn\`은 \`async\` 함수일 수도 있습니다.

\`run(tests)\`는 다음 모양의 객체로 이행되는 \`Promise\`를 돌려줍니다.

\`\`\`js
{
  passed: 1,
  failed: 1,
  results: [
    { name: "더하기", ok: true },
    { name: "빼기", ok: false, message: "2 (기대한 값 1)" },
  ],
}
\`\`\`

- 테스트를 **배열의 순서대로 하나씩** 실행합니다. 앞의 것이 끝난 다음에 시작합니다.
- 오류를 던지거나 거부되면 실패입니다. \`message\`에는 오류의 \`message\`를 넣습니다. 통과한 결과에는 \`message\`를 넣지 않습니다.
- 하나가 실패해도 **나머지를 끝까지** 실행합니다.
`,
    starter: js`
async function run(tests) {
  const results = [];
  // TODO: 하나씩 실행해 결과를 모읍니다.
  return { passed: 0, failed: 0, results };
}

const report = await run([
  { name: "더하기", fn: () => { if (1 + 1 !== 2) throw new Error("더하기가 틀림"); } },
  { name: "빼기", fn: async () => { throw new Error("2 (기대한 값 1)"); } },
]);
console.log(report);
`,
    tests: js`
const pass = (name) => ({ name, fn: () => {} });

test("통과한 테스트를 센다", async () => {
  equal(await run([pass("가"), pass("나")]), { passed: 2, failed: 0, results: [{ name: "가", ok: true }, { name: "나", ok: true }] });
});

test("실패한 까닭을 적고 나머지를 계속한다", async () => {
  const report = await run([{ name: "가", fn: () => { throw new Error("틀림"); } }, pass("나")]);
  equal(report, { passed: 1, failed: 1, results: [{ name: "가", ok: false, message: "틀림" }, { name: "나", ok: true }] });
});

test("async 테스트가 끝날 때까지 기다린다", async () => {
  clock.start();
  let report = null;
  run([{ name: "느린 실패", fn: async () => { await new Promise((r) => setTimeout(r, 1000)); throw new Error("늦은 오류"); } }]).then((r) => { report = r; });
  await clock.tick(500);
  equal(report, null, "0.5초가 지났을 때의 결과입니다. 테스트는 1초가 걸립니다.");
  await clock.tick(500);
  equal(report?.results, [{ name: "느린 실패", ok: false, message: "늦은 오류" }]);
});

test("하나씩 차례로 실행한다", async () => {
  clock.start();
  const log = [];
  const slow = (name, ms) => ({ name, fn: async () => { log.push(name + " 시작"); await new Promise((r) => setTimeout(r, ms)); log.push(name + " 끝"); } });
  run([slow("가", 300), slow("나", 100)]);
  await clock.tick(1000);
  equal(log, ["가 시작", "가 끝", "나 시작", "나 끝"]);
});

test("테스트가 없어도 결과를 준다", async () => {
  equal(await run([]), { passed: 0, failed: 0, results: [] });
});
`,
    hints: [
      "반복문 안에서 테스트마다 `try/catch`를 씁니다. 반복문 전체를 감싸면 첫 실패에서 모두 멈춥니다.",
      "`fn()`만 부르면 `async` 함수의 실패를 놓칩니다. `await`를 붙이면 보통 함수와 `async` 함수를 모두 처리합니다. 순서를 지키려면 `forEach`나 `Promise.all`이 아니라 `for…of`를 씁니다.",
      "`for (const { name, fn } of tests) { try { await fn(); results.push({ name, ok: true }); } catch (error) { results.push({ name, ok: false, message: error.message }); } }`를 적고, `passed`는 `results.filter((r) => r.ok).length`로 셉니다.",
    ],
    solution: js`
async function run(tests) {
  const results = [];
  for (const { name, fn } of tests) {
    try {
      await fn();
      results.push({ name, ok: true });
    } catch (error) {
      results.push({ name, ok: false, message: error.message });
    }
  }
  const passed = results.filter((r) => r.ok).length;
  return { passed, failed: results.length - passed, results };
}

const report = await run([
  { name: "더하기", fn: () => { if (1 + 1 !== 2) throw new Error("더하기가 틀림"); } },
  { name: "빼기", fn: async () => { throw new Error("2 (기대한 값 1)"); } },
]);
console.log(report);
`,
  },
]);
