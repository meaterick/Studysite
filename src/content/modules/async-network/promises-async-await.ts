import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/promises-async-await";

export default defineLesson({
  id: "promises-async-await",
  title: "Promise와 async/await",
  tier: "core",
  requires: ["event-loop-timers", "js-errors-debugging"],
  goal: "Promise의 세 상태를 구별하고 async/await로 순서와 오류를 다루며, 서로 상관없는 일은 함께 시작해 시간을 줄인다.",
  why: "요청 여섯 개를 하나씩 기다리면 2초, 함께 보내면 0.4초인 화면이 있다. 반대로 순서가 필요한 일을 함께 보내면 결과가 뒤섞인다.",
  body: md`
### 아직 없는 값

네트워크 요청은 바로 답하지 못한다. 그래서 값 대신 **나중에 결과를 알려 주겠다는 객체**를 돌려준다. 이것이 \`Promise\`다.

| 상태 | 뜻 | 다음에 하는 일 |
| --- | --- | --- |
| 대기(pending) | 아직 끝나지 않았다 | 기다린다 |
| 이행(fulfilled) | 성공했고 값이 있다 | \`then\`이나 \`await\`로 받는다 |
| 거부(rejected) | 실패했고 오류가 있다 | \`catch\`나 \`try/catch\`로 받는다 |

한 번 이행되거나 거부되면 다시 바뀌지 않는다.

\`\`\`js-run
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const job = wait(20).then(() => "완료");
console.log(job);                       // 아직 값이 없다
job.then((value) => console.log(value));
\`\`\`

\`\`\`output
Promise { … }
완료
\`\`\`

브라우저의 개발자 도구에서는 첫 줄이 \`Promise {<pending>}\`으로 보인다. pending은 대기 중이라는 뜻이다.

### await는 이 함수만 멈춘다

\`async\` 함수 안에서 \`await\`를 쓰면 결과가 나올 때까지 **그 함수**가 멈추고, 화면과 다른 코드는 계속 실행된다. \`async\` 함수는 언제나 \`Promise\`를 돌려준다.

\`\`\`js-run
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function brew() {
  console.log("물을 끓인다");
  await wait(20);
  console.log("차를 우린다");
  return "차";
}

const tea = brew();
console.log("그동안 책을 읽는다");
console.log(await tea);
\`\`\`

\`\`\`output
물을 끓인다
그동안 책을 읽는다
차를 우린다
차
\`\`\`

거부된 \`Promise\`를 \`await\`하면 그 자리에서 오류가 던져진다. 동기 코드와 똑같이 \`try/catch\`로 잡고, 잡지 않으면 이 함수가 돌려준 \`Promise\`도 거부된다.

:::warn 흔한 오해: await를 빠뜨리면 오류가 난다
오류 없이 조용히 틀린다. \`const user = loadUser();\`의 \`user\`는 값이 아니라 \`Promise\`이고, \`user.name\`은 \`undefined\`다. \`if (isValid())\`는 \`Promise\`가 참으로 치는 객체라 언제나 참이다. \`[object Promise]\`나 \`Promise { … }\`이 보이면 \`await\`를 찾는다.
:::

### 차례로 할 것과 함께 할 것

\`await\`를 적을 때마다 끝날 때까지 다음 줄로 가지 않는다. 앞의 결과가 있어야 하는 일이면 맞지만, 상관없는 일이면 시간을 버린다.

\`\`\`js
// 차례로: 300 + 400 + 300 = 1000밀리초
const user = await loadUser();
const posts = await loadPosts();
const tags = await loadTags();

// 함께: 가장 느린 400밀리초
const [user, posts, tags] = await Promise.all([loadUser(), loadPosts(), loadTags()]);
\`\`\`

[[diagram:web-request-timeline]]

일은 **함수를 부를 때 시작한다.** \`await\`가 시작하는 것이 아니다. 그래서 먼저 모두 부르고 나중에 기다리면 함께 진행된다.

| 메서드 | 끝나는 때 | 쓰임 |
| --- | --- | --- |
| \`Promise.all\` | 모두 이행, 또는 **하나라도 거부** | 모두 있어야 화면을 그릴 수 있을 때 |
| \`Promise.allSettled\` | 모두 끝남(성공·실패 상관없음) | 되는 것만이라도 보여 줄 때 |
| \`Promise.race\` | 가장 먼저 끝난 하나 | 시간 제한을 둘 때 |
| \`Promise.any\` | 가장 먼저 **이행된** 하나 | 여러 곳 중 빠른 곳을 쓸 때 |

\`Promise.all\`은 끝난 순서와 상관없이 **넣은 순서대로** 결과를 준다. 하나가 거부되어도 나머지 일이 취소되지는 않는다. 결과를 받지 못할 뿐이다.

### 배열과 await

\`forEach\`의 콜백에 \`await\`를 쓰면 \`forEach\`는 기다리지 않고 다음 줄로 간다. 차례로 하려면 \`for…of\`를, 함께 하려면 \`Promise.all(items.map(…))\`을 쓴다. 요청이 수백 개면 한꺼번에 보내지 말고 몇 개씩 나누어 보낸다.
`,
  experiment: {
    title: "요청 여섯 개를 보내는 네 가지 방법",
    diagram: "web-request-timeline",
    instructions: md`
1. 응답 시간이 "시간이 비슷함"일 때 "차례로 await"의 전체 시간을 더해서 구하고 그림과 비교합니다.
2. "Promise.all"의 전체 시간은 무엇이 정하는지 확인합니다.
3. "하나만 느림"으로 바꾸고, "한 번에 2개"와 "한 번에 3개"의 전체 시간이 얼마나 줄어드는지 비교합니다.
`,
    expected: md`
- 차례로 기다리면 300 + 400 + 300 + 400 + 300 + 300 = 2,000밀리초다.
- 함께 보내면 가장 느린 요청의 시간인 400밀리초다.
- 하나만 1,200밀리초로 느리면 함께 보내도 1,200밀리초 아래로는 줄지 않는다. 동시에 보내는 수를 늘려도 가장 느린 요청이 바닥이 된다. 이때는 느린 요청 하나를 고치거나, 온 것부터 먼저 보여 준다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 네 줄을 순서대로 적으십시오.",
      code: js`
async function check(n) {
  if (n < 0) throw new Error("음수");
  return n * 2;
}

try {
  console.log(await check(4));
  console.log(await check(-1));
  console.log("여기는 오지 않는다");
} catch (error) {
  console.log(error.message);
}

const results = await Promise.allSettled([check(1), check(-2)]);
console.log(results[0].value);
console.log(results.map((r) => r.status).join(" "));
`,
      expected: "8\n음수\n2\nfulfilled rejected",
      explanation: "`async` 함수가 던진 오류는 `await`한 자리에서 다시 던져져 `catch`로 간다. `allSettled`는 실패가 있어도 끝까지 기다려 상태와 값을 모두 준다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "화면을 열 때 사용자(200ms), 사용자의 팀(사용자의 `teamId`가 필요, 300ms), 공지(400ms), 날씨(500ms, 실패해도 괜찮음)를 받는다. 가장 빨리 끝나는 순서를 정하고 걸리는 시간을 구하라. 날씨가 실패하는 경우의 처리도 쓰라.",
      answer: md`
사용자, 공지, 날씨는 서로 상관없으므로 함께 시작한다. 팀은 사용자의 결과가 있어야 하므로 사용자 다음이다. 사용자와 팀을 이은 길은 200 + 300 = 500ms이고 공지는 400ms, 날씨는 500ms이므로 전체는 **500ms**다. 차례로 하면 1,400ms다.

날씨가 거부되면 \`Promise.all\` 전체가 거부된다. 날씨에만 \`.catch(() => null)\`을 붙여 실패하면 \`null\`이 되게 하거나 \`Promise.allSettled\`를 쓰고, 화면에서는 날씨 자리만 비운다.
`,
      keyPoints: [
        "사용자, 공지, 날씨를 함께 시작한다고 썼다.",
        "팀은 사용자 다음에 시작한다고 설명했다.",
        "전체 시간을 500ms로 구했다.",
        "날씨의 실패가 나머지를 막지 않게 하는 방법을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`async function load() { return 7; }`을 부른 `load()`의 값은?",
      choices: [
        "7로 이행되는 Promise",
        "수 7",
        "`undefined`",
        "`await`가 없어 `SyntaxError`",
      ],
      answer: 0,
      explanation: "`async` 함수는 돌려준 값을 언제나 Promise로 감싼다. 값을 쓰려면 `await`하거나 `then`을 쓴다. `async` 함수 안에 `await`가 없어도 문법 오류는 아니다.",
    },
    {
      key: "c2",
      question: "200ms와 500ms 걸리는 두 요청을 `const a = await f(); const b = await g();`로 받았다. 상관없는 요청이다. 함께 받으면 얼마나 빨라지는가?",
      choices: [
        "500ms에서 200ms로",
        "700ms에서 350ms로",
        "700ms에서 500ms로",
        "빨라지지 않는다.",
      ],
      answer: 2,
      explanation: "차례로 기다리면 더한 값 700ms, 함께 시작하면 느린 쪽인 500ms다. 서로 나누어 하는 것이 아니므로 평균이 되지는 않는다.",
    },
    {
      key: "c3",
      question: "`Promise.all`에 넣은 요청 다섯 개 중 하나가 거부되었다. 결과는?",
      choices: [
        "성공한 네 개의 배열을 준다.",
        "거부된 자리에 `undefined`가 든 배열을 준다.",
        "나머지 네 요청을 취소한다.",
        "그 오류로 거부되고 나머지 요청은 계속 진행된다.",
      ],
      answer: 3,
      explanation: "하나라도 거부되면 전체가 거부된다. 이미 시작한 요청은 취소되지 않고 결과만 버려진다. 되는 것만 쓰려면 `allSettled`를 쓴다.",
    },
    {
      key: "c4",
      question: "`items.forEach(async (item) => { await save(item); }); console.log(\"모두 저장\");`의 문제는?",
      choices: [
        "`forEach` 안에서는 `await`를 쓸 수 없어 문법 오류가 난다.",
        "저장이 끝나기 전에 \"모두 저장\"이 출력된다.",
        "첫 항목만 저장하고 멈춘다.",
        "항목을 차례대로 하나씩 저장해 느리다.",
      ],
      answer: 1,
      explanation: "`forEach`는 콜백이 돌려준 Promise를 기다리지 않는다. `for…of`에서 `await`하거나 `await Promise.all(items.map(save))`로 기다린다. 콜백이 `async`이므로 문법은 맞다.",
    },
    {
      key: "c5",
      question: "`if (isLoggedIn()) showPage();`에서 `isLoggedIn`은 `async` 함수다. 로그인하지 않았는데 페이지가 보이는 까닭은?",
      choices: [
        "`false`로 이행되는 Promise는 `undefined`가 되기 때문이다.",
        "`async` 함수는 `true`만 돌려줄 수 있기 때문이다.",
        "조건에서는 Promise가 저절로 풀리기 때문이다.",
        "Promise는 객체라서 조건에서 언제나 참이기 때문이다.",
      ],
      answer: 3,
      explanation: "`await`를 빠뜨렸다. 결과가 `false`여도 Promise 객체 자체는 참으로 친다. `if (await isLoggedIn())`으로 고친다. 조건문이 Promise를 풀어 주지는 않는다.",
    },
  ],
  references: [
    { title: "MDN · Promise 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Using_promises", note: "then으로 잇기와 오류 처리" },
    { title: "MDN · async function", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Statements/async_function", note: "await의 동작과 돌려주는 값" },
    { title: "MDN · Promise.all()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Promise/all", note: "함께 기다리기와 거부될 때의 규칙" },
  ],
});
