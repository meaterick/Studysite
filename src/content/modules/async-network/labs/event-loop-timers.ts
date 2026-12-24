import { defineExercises, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "javascript",
    title: "남은 시간을 보여 주는 타이머",
    prompt: md`
시작한 시각을 기준으로 남은 시간을 구하는 타이머를 만듭니다. \`countdown(seconds, onTick, onDone)\`은 다음과 같이 동작합니다.

- 부르자마자 \`onTick(seconds)\`를 한 번 부릅니다.
- 1초가 지날 때마다 \`onTick(남은 초)\`를 부릅니다. 남은 초가 0이 되면 \`onTick(0)\`을 부른 뒤 \`onDone()\`을 **한 번** 부르고 멈춥니다.
- 남은 초는 콜백이 불린 횟수가 아니라 \`Date.now()\`와 시작한 시각의 차이로 구합니다. 올림(\`Math.ceil\`)을 씁니다. 화면이 멈춰 콜백이 늦게 불려도 0보다 작아지지 않습니다.
- **멈추는 함수**를 돌려줍니다. 부르면 그 뒤로 \`onTick\`과 \`onDone\`이 불리지 않습니다.
`,
    starter: js`
function countdown(seconds, onTick, onDone) {
  onTick(seconds);
  // TODO: 1초마다 남은 초를 구해 onTick을 부르고, 끝나면 onDone을 부릅니다.
  // TODO: 멈추는 함수를 돌려줍니다.
}

const stop = countdown(3, (left) => console.log("남은 시간", left), () => console.log("끝"));
`,
    tests: js`
test("시작하자마자 한 번, 1초마다 한 번씩 부른다", async () => {
  clock.start();
  const ticks = [];
  countdown(3, (left) => ticks.push(left), () => ticks.push("끝"));
  equal(ticks, [3], "부른 직후입니다.");
  await clock.tick(1000);
  equal(ticks, [3, 2], "1초 뒤입니다.");
  await clock.tick(1000);
  equal(ticks, [3, 2, 1], "2초 뒤입니다.");
});

test("0이 되면 onDone을 한 번 부르고 멈춘다", async () => {
  clock.start();
  const ticks = [];
  countdown(2, (left) => ticks.push(left), () => ticks.push("끝"));
  await clock.tick(2000);
  equal(ticks, [2, 1, 0, "끝"], "2초 뒤입니다.");
  await clock.tick(5000);
  equal(ticks, [2, 1, 0, "끝"], "끝나고 5초가 더 지난 뒤입니다.");
});

test("멈추면 더 부르지 않는다", async () => {
  clock.start();
  const ticks = [];
  const stop = countdown(5, (left) => ticks.push(left), () => ticks.push("끝"));
  equal(typeof stop, "function", "countdown이 돌려준 값의 자료형입니다.");
  await clock.tick(1000);
  stop();
  await clock.tick(10000);
  equal(ticks, [5, 4], "1초 뒤에 멈추고 10초가 지난 뒤입니다.");
});

test("콜백이 늦게 불려도 실제 시각을 따른다", async () => {
  clock.start();
  const ticks = [];
  const realNow = Date.now;
  let late = 0;
  Date.now = () => realNow() + late;   // 화면이 멈춘 동안 시각만 흐른 경우를 만든다
  try {
    countdown(5, (left) => ticks.push(left), () => ticks.push("끝"));
    late = 2500;
    await clock.tick(1000);
    equal(ticks, [5, 2], "시작하고 3.5초가 지났는데 콜백은 처음 불린 경우입니다. 남은 1.5초를 올립니다.");
    late = 60000;
    await clock.tick(1000);
    equal(ticks, [5, 2, 0, "끝"], "1분이 지난 뒤 불린 경우입니다. 남은 초는 0입니다.");
  } finally {
    Date.now = realNow;
  }
});
`,
    hints: [
      "시작할 때 `Date.now()`를 변수에 적어 둡니다. 콜백마다 지금 시각과의 차이로 남은 밀리초를 구하고, 1000으로 나누어 올립니다.",
      "늦게 불리면 남은 시간이 음수가 될 수 있습니다. `Math.max(0, …)`로 막습니다. `onDone`을 부르기 전에 `clearInterval`을 불러야 다시 불리지 않습니다.",
      "콜백 안에서 `const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); onTick(left); if (left === 0) { clearInterval(timer); onDone(); }`을 실행합니다. `end`는 시작할 때의 `Date.now() + seconds * 1000`입니다. 마지막에 `return () => clearInterval(timer);`를 적습니다.",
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
    title: "긴 일을 나누어 처리하기",
    prompt: md`
\`processInChunks(items, work, onDone, size = 100)\`를 완성합니다. 많은 항목을 처리하는 동안 화면이 멈추지 않게 \`size\`개씩 나누어 합니다.

- 항목마다 차례대로 \`work(item)\`을 부릅니다.
- \`size\`개를 처리할 때마다 \`setTimeout(…, 0)\`으로 **나머지를 예약**해 브라우저가 다른 일을 할 틈을 줍니다. 첫 묶음은 부르자마자 처리합니다.
- 모두 끝나면 \`onDone()\`을 한 번 부릅니다. 항목이 하나도 없어도 부릅니다.
- \`items\`는 바꾸지 않습니다.
`,
    starter: js`
function processInChunks(items, work, onDone, size = 100) {
  // TODO: size개씩 처리하고 나머지는 예약합니다. 지금은 한 번에 모두 처리합니다.
  for (const item of items) work(item);
  onDone();
}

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

test("size개씩 끊어 처리한다", async () => {
  clock.start();
  const seen = [];
  processInChunks(range(25), (x) => seen.push(x), () => {}, 10);
  equal(seen.length, 10, "부른 직후 처리한 수입니다. 첫 묶음만 처리되어야 합니다.");
});

test("묶음 사이에 다른 일이 끼어들 수 있다", async () => {
  clock.start();
  const log = [];
  processInChunks(range(30), (x) => { if (x % 10 === 0) log.push("묶음 " + x); }, () => log.push("끝"), 10);
  setTimeout(() => log.push("클릭"), 0);
  await clock.tick(100);
  ok(log.indexOf("클릭") >= 0 && log.indexOf("클릭") < log.indexOf("끝"), "첫 묶음과 끝 사이에 다른 태스크가 실행되지 못했습니다. 실행 순서: " + log.join(", "));
});

test("끝나면 onDone을 한 번 부른다", async () => {
  clock.start();
  let done = 0;
  const seen = [];
  processInChunks(range(20), (x) => seen.push(x), () => { done += 1; equal(seen.length, 20, "onDone을 부를 때까지 처리한 수입니다."); }, 10);
  equal(done, 0, "아직 다 처리하지 않았는데 onDone을 부른 횟수입니다.");
  await clock.tick(100);
  equal(done, 1, "모두 끝난 뒤 onDone을 부른 횟수입니다.");
});

test("항목이 없어도 onDone을 부른다", async () => {
  clock.start();
  let done = 0;
  processInChunks([], () => {}, () => { done += 1; });
  await clock.tick(100);
  equal(done, 1);
});

test("size를 적지 않으면 100개씩, 원본은 그대로", async () => {
  clock.start();
  const items = range(150);
  let count = 0;
  processInChunks(items, () => { count += 1; }, () => {});
  equal(count, 100, "부른 직후 처리한 수입니다.");
  await clock.tick(100);
  equal(items.length, 150, "처리가 끝난 뒤 items의 길이입니다.");
});
`,
    hints: [
      "다음에 처리할 자리를 변수 `start`에 두고, 한 묶음을 처리하는 안쪽 함수 `next`를 만듭니다. 처음에 `next()`를 직접 부릅니다.",
      "한 묶음을 끝낼 때마다 남은 것이 있는지 확인합니다. 있으면 `setTimeout(next, 0)`, 없으면 `onDone()`입니다. 항목이 없을 때도 이 규칙이 그대로 맞습니다.",
      "`next` 안은 `for (const item of items.slice(start, start + size)) work(item); start += size; if (start < items.length) setTimeout(next, 0); else onDone();`입니다.",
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
