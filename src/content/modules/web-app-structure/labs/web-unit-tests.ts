import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "틀린 코드를 찾는 예 선택하기",
    prompt: md`
배송비를 계산하는 함수를 테스트할 예를 선택해 배열 \`cases\`에 추가합니다. 함수는 채점할 때 제공되므로 작성하지 않습니다. 예 하나는 함수에 전달할 값과 기대한 결과를 묶은 객체입니다.

**배송비의 규칙**

1. 주문 금액이 50,000원 이상이면 기본 배송비는 0원이고, 아니면 3,000원입니다.
2. 섬 지역이면 기본 배송비에 2,500원을 더합니다. 기본 배송비가 0원이어도 더합니다.
3. 주문 금액이 0원이면(빈 장바구니) 섬 지역이어도 배송비는 0원입니다.

**예의 모양**: \`{ total, island, fee }\`

- \`total\`: 주문 금액(원)입니다.
- \`island\`: 섬 지역이면 \`true\`, 아니면 \`false\`입니다.
- \`fee\`: 위의 규칙대로 계산한 배송비(원)입니다.

시작 코드의 \`{ total: 10000, island: false, fee: 3000 }\`은 섬이 아닌 지역에서 10,000원을 주문하면 배송비가 3,000원인지 확인하는 예입니다.

**채점 기준**

1. 규칙대로 작성한 맞는 함수에서 모든 예가 통과해야 합니다. \`fee\`를 맞게 계산하면 통과합니다.
2. 규칙을 한 가지씩 틀리게 작성한 함수가 다섯 개 있습니다. 함수마다 하나 이상의 예가 실패해야 합니다.
3. 예는 여섯 개 이하여야 합니다.
`,
    starter: js`
const cases = [
  { total: 10000, island: false, fee: 3000 },
  // TODO: 틀린 코드에서 실패할 예를 추가합니다.
];

console.log("예의 수", cases.length);
`,
    tests: js`
const right = (total, island) => (total === 0 ? 0 : (total >= 50000 ? 0 : 3000) + (island ? 2500 : 0));
const caught = (f) => cases.some((c) => f(c.total, c.island) !== c.fee);

test("맞는 코드에서는 모든 예가 통과한다", () => {
  ok(cases.length > 0, "cases가 비어 있습니다.");
  for (const c of cases) equal(c.fee, right(c.total, c.island), "금액 " + c.total + "원, " + (c.island ? "섬 지역" : "섬이 아닌 곳") + "의 fee를 규칙대로 다시 계산하십시오.");
});

test("예는 여섯 개를 넘지 않는다", () => {
  ok(cases.length <= 6, "예가 " + cases.length + "개입니다. 여섯 개 이하로 줄이십시오.");
});

test("틀린 코드 1: 50,000원 이상이어도 배송비를 받는다", () => {
  ok(caught((t, i) => (t === 0 ? 0 : 3000 + (i ? 2500 : 0))), "금액과 관계없이 기본 배송비 3,000원을 받는 코드가 모든 예를 통과했습니다.");
});

test("틀린 코드 2: 정확히 50,000원일 때 무료가 아니다", () => {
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
      "규칙을 하나씩 읽으며, 그 규칙을 빠뜨리거나 틀리게 작성한 코드라면 어떤 입력에서 결과가 달라지는지 생각합니다. 결과가 달라지는 입력이 추가할 예입니다. 무료 배송의 기준 금액부터 시작합니다.",
      "무료 배송의 기준은 바로 아래 금액(49,999원)과 기준 금액(50,000원)이 모두 필요합니다. 섬 지역은 기본 배송비가 0원일 때와 빈 장바구니일 때를 따로 확인합니다. 앞의 경우는 2,500원을 받고, 뒤의 경우는 받지 않습니다.",
      "기준 금액을 확인하는 예는 `{ total: 49999, island: false, fee: 3000 }`과 `{ total: 50000, island: false, fee: 0 }`입니다. 무료 배송이면서 섬 지역인 예는 `{ total: 50000, island: true, fee: 2500 }`입니다. 빈 장바구니의 예는 `{ total: 0, island: true, fee: 0 }`입니다. 네 개를 `cases`에 추가하고 객체 사이에 쉼표를 입력합니다.",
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
여러 테스트를 차례로 실행하고 결과를 모으는 함수 \`run(tests)\`를 완성합니다.

**전달받는 값**: \`tests\`는 \`{ name, fn }\` 모양의 객체가 저장된 배열입니다.

- \`name\`: 테스트의 이름입니다.
- \`fn\`: 확인할 내용을 작성한 함수입니다. \`async\` 함수일 수도 있습니다.

**반환하는 값**: 다음 모양의 객체입니다. \`run\`은 \`async\` 함수이므로, 호출한 쪽에서는 \`await run(tests)\`로 이 객체를 받습니다.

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

- \`passed\`, \`failed\`: 통과한 테스트와 실패한 테스트의 개수입니다.
- \`results\`: 테스트마다 결과를 하나씩 저장한 배열입니다. 통과하면 \`ok\`가 \`true\`, 실패하면 \`false\`입니다.

**규칙**

1. 테스트를 배열의 순서대로 하나씩 실행합니다. 앞의 테스트가 끝난 뒤에 다음 테스트를 시작합니다.
2. \`fn\`에서 오류가 발생하면 그 테스트는 실패입니다. \`async\` 함수가 나중에 실패한 경우도 같습니다.
3. 실패한 결과의 \`message\`에는 발생한 오류의 \`message\`를 저장합니다. 통과한 결과에는 \`message\`를 추가하지 않습니다.
4. 테스트 하나가 실패해도 나머지 테스트를 모두 실행합니다.
5. \`tests\`가 빈 배열이면 두 개수는 0이고 \`results\`는 빈 배열입니다.

시작 코드의 두 테스트('더하기'는 통과, '빼기'는 실패)를 실행하면 위와 같은 객체가 출력되어야 합니다.
`,
    starter: js`
async function run(tests) {
  const results = [];
  // TODO: 테스트를 하나씩 실행하고 결과를 results에 추가합니다.
  // TODO: 0 대신 통과한 개수와 실패한 개수를 구해 반환합니다.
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

test("통과한 테스트의 개수를 구한다", async () => {
  equal(await run([pass("가"), pass("나")]), { passed: 2, failed: 0, results: [{ name: "가", ok: true }, { name: "나", ok: true }] });
});

test("실패한 이유를 저장하고 나머지 테스트를 실행한다", async () => {
  const report = await run([{ name: "가", fn: () => { throw new Error("틀림"); } }, pass("나")]);
  equal(report, { passed: 1, failed: 1, results: [{ name: "가", ok: false, message: "틀림" }, { name: "나", ok: true }] });
});

test("async 테스트가 끝날 때까지 기다린다", async () => {
  clock.start();
  let report = null;
  run([{ name: "느린 실패", fn: async () => { await new Promise((r) => setTimeout(r, 1000)); throw new Error("늦은 오류"); } }]).then((r) => { report = r; });
  await clock.tick(500);
  equal(report, null, "0.5초가 지났을 때 받은 결과입니다. 테스트가 1초 뒤에 끝나므로 아직 결과가 없어야 합니다.");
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

test("빈 배열이면 개수가 0인 결과를 반환한다", async () => {
  equal(await run([]), { passed: 0, failed: 0, results: [] });
});
`,
    hints: [
      "`for…of` 반복문으로 테스트를 하나씩 실행합니다. 반복할 때마다 `try` 안에서 `fn`을 호출하고, 오류가 없으면 통과한 결과를 `results`에 추가합니다. `catch` 안에서는 실패한 결과를 추가합니다. 반복이 끝나면 통과한 개수와 실패한 개수를 구합니다.",
      "`try/catch`는 반복문 안에 작성합니다. 반복문 전체를 `try`로 감싸면 첫 실패에서 반복이 끝납니다. `fn()`만 호출하면 `async` 함수의 실패를 놓치므로 `await fn()`으로 작성합니다. `forEach`는 앞의 테스트가 끝나기를 기다리지 않고, `Promise.all`은 테스트를 동시에 진행합니다. 순서를 지키려면 `for…of`를 사용합니다.",
      "반복문은 `for (const { name, fn } of tests) { … }`입니다. `{ name, fn }`은 객체의 두 속성을 같은 이름의 변수에 저장하는 문법입니다. `try`에는 `await fn();`과 `results.push({ name, ok: true });`를 작성합니다. `catch (error)`에는 `results.push({ name, ok: false, message: error.message });`를 작성합니다. 통과한 개수는 `results.filter((r) => r.ok).length`이고, 실패한 개수는 `results.length`에서 통과한 개수를 뺀 값입니다.",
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
