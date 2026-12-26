import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "남은 시간을 보여 주는 타이머",
    prompt: md`
시험 시간처럼 남은 시간을 1초마다 알리는 함수 \`countdown(seconds, onTick, onDone)\`을 완성합니다.

**전달받는 값**

- \`seconds\`: 전체 시간을 초로 나타낸 수입니다.
- \`onTick\`: 1초마다 호출할 함수입니다. \`onTick(남은 초)\`처럼 남은 초를 전달합니다.
- \`onDone\`: 시간이 끝났을 때 호출할 함수입니다.

**반환하는 값**

- 타이머를 **멈추는 함수**입니다. 이 함수를 호출하면 그 뒤로 \`onTick\`과 \`onDone\`을 호출하지 않습니다.

**규칙**

1. \`countdown\`을 호출하면 바로 \`onTick(seconds)\`를 한 번 호출합니다.
2. 그 뒤 1초가 지날 때마다 남은 초를 구해 \`onTick(남은 초)\`를 호출합니다.
3. 남은 초는 콜백이 실행된 횟수가 아니라 시작한 시각과 \`Date.now()\`의 차이로 구합니다. 1초보다 작은 부분은 \`Math.ceil\`로 올림합니다. 남은 시간이 1.5초이면 2입니다.
4. 화면이 멈춰 콜백이 늦게 실행되어도 남은 초는 0보다 작아지지 않습니다.
5. 남은 초가 0이면 \`onTick(0)\`을 호출한 뒤 \`onDone()\`을 **한 번** 호출하고 반복을 멈춥니다.

**예**: \`seconds\`가 3이면 \`onTick\`이 바로 3을 전달받고, 1초마다 2, 1, 0을 차례로 전달받습니다. 0을 전달받은 다음 \`onDone\`이 호출됩니다.
`,
    starter: js`
function countdown(seconds, onTick, onDone) {
  onTick(seconds);
  // TODO: 1초마다 남은 초를 구해 onTick에 전달합니다.
  // 0이 되면 반복을 멈추고 onDone을 호출합니다.
  // TODO: 타이머를 멈추는 함수를 반환합니다.
}

const stop = countdown(3, (left) => console.log("남은 시간", left), () => console.log("끝"));
`,
    tests: js`
test("시작하면 바로 한 번, 그 뒤 1초마다 한 번씩 onTick을 호출한다", async () => {
  clock.start();
  const ticks = [];
  countdown(3, (left) => ticks.push(left), () => ticks.push("끝"));
  equal(ticks, [3], "countdown을 호출한 직후 onTick이 전달받은 값입니다.");
  await clock.tick(1000);
  equal(ticks, [3, 2], "1초가 지날 때까지 onTick이 전달받은 값입니다.");
  await clock.tick(1000);
  equal(ticks, [3, 2, 1], "2초가 지날 때까지 onTick이 전달받은 값입니다.");
});

test("남은 초가 0이 되면 onDone을 한 번 호출하고 멈춘다", async () => {
  clock.start();
  const ticks = [];
  countdown(2, (left) => ticks.push(left), () => ticks.push("끝"));
  await clock.tick(2000);
  equal(ticks, [2, 1, 0, "끝"], "2초가 지난 뒤입니다. onTick(0)을 호출한 다음 onDone을 호출해야 합니다.");
  await clock.tick(5000);
  equal(ticks, [2, 1, 0, "끝"], "끝난 뒤 5초가 더 지났을 때입니다. onTick과 onDone을 다시 호출하지 않아야 합니다.");
});

test("멈추는 함수를 호출하면 onTick과 onDone을 더 호출하지 않는다", async () => {
  clock.start();
  const ticks = [];
  const stop = countdown(5, (left) => ticks.push(left), () => ticks.push("끝"));
  equal(typeof stop, "function", "countdown이 반환한 값의 자료형입니다.");
  await clock.tick(1000);
  stop();
  await clock.tick(10000);
  equal(ticks, [5, 4], "1초 뒤에 멈추고 10초가 더 지났을 때입니다.");
});

test("콜백이 늦게 실행되어도 실제 시각으로 계산한다", async () => {
  clock.start();
  const ticks = [];
  const realNow = Date.now;
  let late = 0;
  Date.now = () => realNow() + late;   // 화면이 멈춘 동안 시각만 바뀐 경우를 재현한다
  try {
    countdown(5, (left) => ticks.push(left), () => ticks.push("끝"));
    late = 2500;
    await clock.tick(1000);
    equal(ticks, [5, 2], "시작하고 3.5초가 지난 뒤에 콜백이 처음 실행된 경우입니다. 남은 1.5초를 올림하면 2입니다.");
    late = 60000;
    await clock.tick(1000);
    equal(ticks, [5, 2, 0, "끝"], "1분이 지난 뒤에 콜백이 실행된 경우입니다. 남은 초는 0입니다.");
  } finally {
    Date.now = realNow;
  }
});
`,
    hints: [
      "먼저 끝나는 시각을 구해 변수 `end`에 저장합니다. 시작할 때의 `Date.now()`에 전체 시간을 밀리초로 바꾼 `seconds * 1000`을 더한 값입니다. 그다음 `setInterval`로 1초마다 실행할 콜백을 예약합니다. 콜백에서는 `end`와 현재 시각의 차이로 남은 초를 구해 `onTick`에 전달하고, 0이면 끝냅니다.",
      "콜백이 늦게 실행되면 남은 시간이 음수가 될 수 있습니다. `Math.max(0, 값)`은 두 수 가운데 큰 수를 반환하므로 음수를 0으로 바꿉니다. 0이 되면 `clearInterval`을 `onDone`보다 먼저 호출합니다. 그래야 `onDone`에서 오류가 발생해도 반복이 멈춥니다. 마지막에는 `clearInterval`을 바로 호출하지 않고, `clearInterval`을 호출하는 함수를 반환합니다.",
      "콜백의 첫 줄은 `const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));`입니다. 이어서 `onTick(left);`를 실행합니다. `left === 0`이면 `clearInterval(timer);`와 `onDone();`을 차례로 실행합니다. `timer`는 `const timer = setInterval(…, 1000);`으로 저장한 번호입니다. `countdown`의 마지막 줄은 `return () => clearInterval(timer);`입니다.",
    ],
    solution: js`
function countdown(seconds, onTick, onDone) {
  const end = Date.now() + seconds * 1000;
  onTick(seconds);
  const timer = setInterval(() => {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    onTick(left);
    if (left === 0) {
      clearInterval(timer);
      onDone();
    }
  }, 1000);
  return () => clearInterval(timer);
}

const stop = countdown(3, (left) => console.log("남은 시간", left), () => console.log("끝"));
`,
  },
  {
    key: "ex2",
    lang: "javascript",
    title: "오래 걸리는 계산을 나누어 처리하기",
    prompt: md`
많은 항목을 처리하는 동안 화면이 멈추지 않도록 항목을 \`size\`개씩 나누어 처리합니다. 이 일을 하는 함수 \`processInChunks(items, work, onDone, size = 100)\`를 완성합니다. 한 번에 처리하는 항목들을 묶음이라 합니다.

**전달받는 값**

- \`items\`: 처리할 항목의 배열입니다.
- \`work\`: 항목 하나를 처리하는 함수입니다. \`work(item)\`으로 호출합니다.
- \`onDone\`: 모두 처리한 뒤 호출할 함수입니다.
- \`size\`: 한 묶음의 항목 수입니다. \`size = 100\`은 값을 전달하지 않으면 100을 쓴다는 뜻입니다.

**반환하는 값**: 없습니다. 처리가 끝난 것은 \`onDone\`을 호출해 알립니다.

**규칙**

1. 항목마다 배열의 순서대로 \`work(item)\`을 한 번씩 호출합니다.
2. 첫 묶음은 \`processInChunks\`를 호출한 즉시 처리합니다.
3. 한 묶음을 처리한 뒤 남은 항목이 있으면 \`setTimeout(…, 0)\`으로 **나머지를 예약**합니다. 묶음 사이에 브라우저가 다른 작업을 실행할 수 있어야 합니다.
4. 모두 처리하면 \`onDone()\`을 한 번 호출합니다. 항목이 하나도 없어도 호출합니다.
5. 배열 \`items\`는 변경하지 않습니다.

**예**: 항목이 250개이고 \`size\`가 100이면 100개, 100개, 50개의 세 묶음으로 나누어 처리합니다. 시작 코드는 1부터 250까지 더합니다. 완성하면 "첫 묶음만 끝난 때의 합계 5050"이 먼저, "합계 31375"가 나중에 출력됩니다.
`,
    starter: js`
function processInChunks(items, work, onDone, size = 100) {
  // TODO: 지금은 한 번에 모두 처리합니다. size개씩 처리하고 나머지는
  // setTimeout으로 예약합니다.
  for (const item of items) work(item);
  onDone();
}

// 1부터 250까지의 수가 든 배열입니다. 항목을 처리할 때마다 sum에 더합니다.
const numbers = Array.from({ length: 250 }, (_, i) => i + 1);
let sum = 0;
processInChunks(numbers, (n) => { sum += n; }, () => console.log("합계", sum));
console.log("첫 묶음만 끝난 때의 합계", sum);
`,
    tests: js`
const range = (n) => Array.from({ length: n }, (_, i) => i);

test("모든 항목을 차례대로 한 번씩 처리한다", async () => {
  clock.start();
  const seen = [];
  processInChunks(range(25), (x) => seen.push(x), () => {}, 10);
  await clock.tick(100);
  equal(seen, range(25));
});

test("size개씩 나누어 처리한다", async () => {
  clock.start();
  const seen = [];
  processInChunks(range(25), (x) => seen.push(x), () => {}, 10);
  equal(seen.length, 10, "호출한 직후 처리한 항목의 수입니다. 첫 묶음만 처리해야 합니다.");
});

test("묶음 사이에 다른 작업이 실행될 수 있다", async () => {
  clock.start();
  const log = [];
  processInChunks(range(30), (x) => { if (x % 10 === 0) log.push("묶음 " + x); }, () => log.push("끝"), 10);
  setTimeout(() => log.push("클릭"), 0);
  await clock.tick(100);
  ok(log.indexOf("클릭") >= 0 && log.indexOf("클릭") < log.indexOf("끝"), "첫 묶음을 처리한 뒤 onDone을 호출하기 전에 다른 작업이 실행되어야 합니다. 실행 순서: " + log.join(", "));
});

test("모두 처리하면 onDone을 한 번 호출한다", async () => {
  clock.start();
  let done = 0;
  const seen = [];
  processInChunks(range(20), (x) => seen.push(x), () => { done += 1; equal(seen.length, 20, "onDone을 호출할 때까지 처리한 항목의 수입니다."); }, 10);
  equal(done, 0, "모두 처리하기 전에 onDone을 호출한 횟수입니다.");
  await clock.tick(100);
  equal(done, 1, "모두 처리한 뒤 onDone을 호출한 횟수입니다.");
});

test("항목이 없어도 onDone을 호출한다", async () => {
  clock.start();
  let done = 0;
  processInChunks([], () => {}, () => { done += 1; });
  await clock.tick(100);
  equal(done, 1);
});

test("size를 전달하지 않으면 100개씩 처리하고 원본 배열은 변경하지 않는다", async () => {
  clock.start();
  const items = range(150);
  let count = 0;
  processInChunks(items, () => { count += 1; }, () => {});
  equal(count, 100, "호출한 직후 처리한 항목의 수입니다.");
  await clock.tick(100);
  equal(items.length, 150, "처리가 끝난 뒤 items의 길이입니다.");
});
`,
    hints: [
      "다음에 처리할 항목의 인덱스를 변수 `start`에 저장합니다. 처음에는 0입니다. 그다음 `processInChunks` 안에 한 묶음을 처리하는 함수 `next`를 만듭니다. 마지막에 `next()`를 직접 호출하면 첫 묶음이 바로 처리됩니다.",
      "`next`는 한 묶음을 처리한 뒤 `start`를 `size`만큼 늘리고, 남은 항목이 있는지 확인합니다. `start`가 `items.length`보다 작으면 `next`를 다시 예약하고, 아니면 `onDone()`을 호출합니다. 항목이 없을 때도 이 규칙을 그대로 쓸 수 있습니다. 예약할 때 `setTimeout(next(), 0)`처럼 괄호를 붙이면 `next`가 바로 호출되므로 `setTimeout(next, 0)`으로 작성합니다.",
      "한 묶음은 `items.slice(start, start + size)`로 구합니다. `slice`는 원본을 변경하지 않고 그 범위의 새 배열을 반환합니다. `for (const item of items.slice(start, start + size)) work(item);`으로 처리한 뒤 `start += size;`를 실행합니다. 이어서 `if (start < items.length) setTimeout(next, 0);`과 `else onDone();`을 작성합니다.",
    ],
    solution: js`
function processInChunks(items, work, onDone, size = 100) {
  let start = 0;
  function next() {
    for (const item of items.slice(start, start + size)) work(item);
    start += size;
    if (start < items.length) setTimeout(next, 0);
    else onDone();
  }
  next();
}

const numbers = Array.from({ length: 250 }, (_, i) => i + 1);
let sum = 0;
processInChunks(numbers, (n) => { sum += n; }, () => console.log("합계", sum));
console.log("첫 묶음만 끝난 때의 합계", sum);
`,
  },
]);
