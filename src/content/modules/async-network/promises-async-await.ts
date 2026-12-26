import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/promises-async-await";

export default defineLesson({
  id: "promises-async-await",
  title: "Promise와 async/await",
  tier: "core",
  requires: ["event-loop-timers", "js-errors-debugging"],
  goal: "Promise의 세 상태를 구별하고, async 함수와 await로 실행 순서와 오류를 처리하며, 서로 관계없는 작업은 함께 시작해 전체 시간을 줄인다.",
  why: "화면 하나를 표시하려고 서버에서 자료 여섯 가지를 받을 때가 있다. 하나를 받은 뒤 다음 것을 요청하면 2초가 걸리지만, 여섯 가지를 함께 요청하면 0.4초에 끝날 수 있다. 반대로 앞의 결과가 있어야 보낼 수 있는 요청을 먼저 보내면 잘못된 결과를 받는다. 그래서 무엇을 기다리고 무엇을 함께 시작할지 코드로 정해야 한다.",
  body: md`
### 결과가 나중에 준비되는 작업

서버에 자료를 요청하면 응답이 도착할 때까지 시간이 걸린다. 응답을 기다리느라 코드를 멈추면 그동안 화면도 멈춘다. 그래서 JavaScript는 작업을 두 방식으로 실행한다.

- **동기(synchronous)**: 앞의 작업이 끝난 뒤 다음 문장을 실행하는 방식이다. \`1 + 2\` 같은 계산이 여기에 해당한다.
- **비동기(asynchronous)**: 작업이 끝나기를 기다리지 않고 다음 문장을 실행한 뒤, 결과가 준비되면 처리하는 방식이다. 타이머와 네트워크 요청이 여기에 해당한다.

비동기 작업을 시작하는 함수는 호출한 순간에 결과를 반환할 수 없다. 그래서 대부분 결과 대신 **Promise(프로미스)**를 반환한다. Promise는 비동기 작업의 상태와 결과를 나타내는 객체다. 다음 세 상태 가운데 하나이며, 상태에 따라 할 수 있는 일이 다르다.

| 상태 | 뜻 | 결과를 받는 방법 |
| --- | --- | --- |
| **대기(pending)** | 결과가 아직 정해지지 않았다 | 정해질 때까지 기다린다 |
| **이행(fulfilled)** | 작업이 성공해 결과 값이 있다 | \`then\`이나 \`await\`로 값을 받는다 |
| **거부(rejected)** | 작업이 실패해 오류가 있다 | \`catch\`나 \`try\`/\`catch\`로 오류를 받는다 |

대기 상태는 이행이나 거부로 한 번만 바뀐다. 그 뒤에는 상태와 결과가 바뀌지 않는다.

다음 코드는 20밀리초 뒤에 이행되는 Promise를 만들어, 이행되기 전과 후를 각각 출력한다. 처음 나오는 문법은 세 가지다.

- \`new Promise(함수)\`: Promise를 만들고 전달한 함수를 바로 실행한다. 이 함수는 \`resolve\`라는 함수를 전달받으며, \`resolve(값)\`을 호출하면 Promise가 그 값으로 이행된다.
- \`wait(ms)\`: 이 코드에서 만든 함수다. \`ms\`밀리초 뒤에 \`resolve\`를 호출하는 Promise를 반환한다.
- \`promise.then(함수)\`: Promise가 이행되면 그 값을 전달해 함수를 호출하도록 등록한다. 함수가 반환한 값으로 이행되는 새 Promise를 반환한다.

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

\`console.log(job)\`은 20밀리초가 지나기 전에 실행되므로 대기 상태의 Promise를 출력한다. 이 사이트는 Promise를 \`Promise { … }\`로 표시하고, 브라우저의 개발자 도구는 \`Promise {<pending>}\`처럼 상태도 표시한다. 20밀리초 뒤 \`job\`이 "완료"로 이행되면, 마지막 줄에서 등록한 함수가 그 값을 전달받아 출력한다.

### async 함수와 await

\`then\`을 여러 번 이어 쓴 코드는 실행 순서를 읽기 어렵다. 다음 두 문법을 쓰면 같은 처리를 동기 코드처럼 위에서 아래로 작성할 수 있다.

- **async 함수(async function)**: \`function\` 앞에 \`async\`를 붙여 선언한 함수다. 화살표 함수는 \`async (n) => n * 2\`처럼 매개변수 앞에 붙인다. 언제나 Promise를 반환하며, \`return\`한 값은 그 Promise가 이행되는 값이 된다.
- **await**: 뒤에 작성한 Promise의 결과가 정해질 때까지 **\`await\`가 있는 함수**의 실행을 멈추는 연산자다. Promise가 이행되면 그 값이 \`await\` 식의 값이 된다.

\`await\`는 async 함수 안에서 쓴다. 이 사이트의 코드 실행에서는 함수 바깥에서도 쓸 수 있다.

다음 코드의 \`loadNotice\`는 서버에서 공지를 받는 함수를 대신한다. 실제 요청 대신 \`wait(20)\`으로 20밀리초를 기다린다. 이 함수가 기다리는 동안 바깥의 코드가 실행되는지 확인한다.

\`\`\`js-run
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function loadNotice() {
  console.log("요청을 보낸다");
  await wait(20);
  console.log("응답을 받았다");
  return "점검 안내";
}

const notice = loadNotice();
console.log("기다리는 동안 다른 코드를 실행한다");
console.log(await notice);
\`\`\`

\`\`\`output
요청을 보낸다
기다리는 동안 다른 코드를 실행한다
응답을 받았다
점검 안내
\`\`\`

| 순서 | 실행되는 코드 | 출력 |
| --- | --- | --- |
| 1 | 호출한 \`loadNotice\`의 첫 줄 | 요청을 보낸다 |
| 2 | 함수가 \`await\`에서 멈춘 뒤, 바깥의 다음 줄 | 기다리는 동안 다른 코드를 실행한다 |
| 3 | 20밀리초 뒤, 함수의 \`await\` 다음 줄 | 응답을 받았다 |
| 4 | \`return\`한 값을 받은 \`await notice\` | 점검 안내 |

함수가 \`await\`에서 멈추면 바깥의 코드는 대기 상태의 Promise를 반환받아 \`notice\`에 저장하고 계속 실행된다. 멈추는 것은 \`loadNotice\`뿐이므로 화면과 다른 코드는 멈추지 않는다.

\`await\`한 Promise가 거부되면 그 자리에서 오류가 발생한다. 동기 코드와 똑같이 \`try\`/\`catch\`로 처리한다. 다음 코드의 \`throw\`는 오류를 발생시키는 문장이다. async 함수 안에서 발생한 오류를 처리하지 않으면 그 함수가 반환한 Promise가 거부된다.

\`\`\`js-run
async function loadUser(id) {
  if (id !== 1) throw new Error("없는 사용자");
  return { name: "민지" };
}

try {
  const user = await loadUser(2);
  console.log(user.name);
} catch (error) {
  console.log("실패:", error.message);
}
\`\`\`

\`\`\`output
실패: 없는 사용자
\`\`\`

\`loadUser(2)\`가 거부되어 \`await\`한 줄에서 오류가 발생했다. \`try\`의 나머지 줄은 실행되지 않고 \`catch\`의 코드가 실행된다.

:::warn 흔한 오해: await를 빠뜨리면 오류가 난다
대부분 오류 없이 잘못된 값으로 계속 실행된다. \`const user = loadUser(1);\`의 \`user\`는 사용자 정보가 아니라 Promise이므로 \`user.name\`은 \`undefined\`다. \`if (isValid())\`에서 \`isValid\`가 async 함수이면 조건은 언제나 참이다. JavaScript는 조건에 쓴 객체를 참으로 취급하고, Promise도 객체이기 때문이다. 화면에 \`[object Promise]\`나 \`Promise { … }\`가 표시되면 \`await\`를 빠뜨렸는지 확인한다.
:::

### 순차 실행과 동시 실행

여러 작업을 하나씩 기다리는지 함께 시작하는지에 따라 전체 시간이 달라진다. **순차 실행(sequential execution)**은 앞의 작업이 끝난 뒤 다음 작업을 시작하는 방식이다. **동시 실행(concurrent execution)**은 여러 작업을 함께 시작해 기다리는 시간을 겹치게 하는 방식이다. 이때도 JavaScript 코드는 한 번에 하나씩 실행된다.

사용자, 게시글, 태그를 받는 데 각각 300, 400, 300밀리초가 걸리는 경우를 비교한다. 다음은 순차 실행이다. \`await\`마다 끝날 때까지 기다리므로 300 + 400 + 300 = 1,000밀리초가 걸린다.

\`\`\`js
const user = await loadUser();
const posts = await loadPosts();
const tags = await loadTags();
\`\`\`

세 작업은 서로의 결과가 필요 없으므로 함께 시작할 수 있다. \`Promise.all(배열)\`은 배열의 Promise가 모두 이행되면 그 값을 모은 배열로 이행되는 Promise를 반환한다. 전체 시간은 가장 오래 걸리는 작업의 400밀리초다.

\`\`\`js
const [user, posts, tags] = await Promise.all([loadUser(), loadPosts(), loadTags()]);
\`\`\`

\`const [user, posts, tags] = …\`는 배열의 원소를 순서대로 세 변수에 저장하는 구조 분해 문법이다. 작업은 **함수를 호출할 때** 시작되고, \`await\`는 시작된 작업의 결과를 기다릴 뿐이다. 이 코드는 배열을 만들면서 세 함수를 모두 호출하므로 세 작업이 함께 진행된다.

앞의 결과가 필요한 작업은 함께 시작할 수 없다. 이런 작업들을 async 함수 하나로 묶으면, 관계없는 다른 작업과는 함께 실행할 수 있다. 다음 코드는 게시글을 받은 뒤 그 번호로 댓글을 요청하고, 태그는 처음부터 함께 요청한다.

\`\`\`js
async function loadPostWithComments() {
  const post = await loadPost();
  const comments = await loadComments(post.id);
  return { post, comments };
}
const [detail, tags] = await Promise.all([loadPostWithComments(), loadTags()]);
\`\`\`

\`{ post, comments }\`는 \`{ post: post, comments: comments }\`를 줄여 쓴 표기다. 게시글 100, 댓글 200, 태그 250밀리초가 걸리면 묶은 함수는 100 + 200 = 300밀리초가 걸린다. 전체 시간은 300과 250 가운데 큰 300밀리초다.

그림에서 요청 여섯 개를 보내는 방법에 따라 전체 시간이 어떻게 달라지는지 확인한다.

[[diagram:web-request-timeline]]

### 여러 Promise를 함께 기다리는 메서드

다음 네 메서드는 Promise의 배열을 전달받아 Promise 하나를 반환한다. 반환한 Promise의 결과가 정해지는 때가 서로 다르다.

| 메서드 | 결과가 정해지는 때 | 사용하는 경우 |
| --- | --- | --- |
| \`Promise.all\` | 모두 이행되거나 **하나라도 거부**될 때 | 모든 결과가 있어야 화면을 표시할 수 있을 때 |
| \`Promise.allSettled\` | 이행이든 거부든 모두 끝났을 때 | 성공한 결과만이라도 표시할 때 |
| \`Promise.race\` | 이행이든 거부든 하나가 가장 먼저 끝났을 때 | 요청과 제한 시간의 타이머 가운데 먼저 끝난 것을 쓸 때 |
| \`Promise.any\` | 하나가 가장 먼저 **이행**될 때 | 여러 서버 가운데 먼저 성공한 응답을 쓸 때 |

- \`Promise.all\`은 끝난 순서와 상관없이 **전달한 순서대로** 값을 모은다. 하나가 거부되면 그 오류로 바로 거부된다. 나머지 작업은 취소되지 않고 계속 진행되지만 그 결과는 받을 수 없다.
- \`Promise.allSettled\`는 결과를 객체의 배열로 모은다. 이행된 작업은 \`{ status: "fulfilled", value: 값 }\`, 거부된 작업은 \`{ status: "rejected", reason: 오류 }\`다.

실패해도 되는 작업에는 \`catch\`를 붙인다. \`promise.catch(함수)\`는 Promise가 거부되면 함수를 호출하고, 그 함수가 반환한 값으로 이행되는 새 Promise를 반환한다. \`loadWeather().catch(() => null)\`을 \`Promise.all\`에 전달하면, 날씨 요청이 실패해도 날씨의 값이 \`null\`이 될 뿐 전체가 거부되지 않는다.

### 배열의 항목마다 await 쓰기

배열의 메서드 \`forEach\`는 콜백이 반환한 Promise를 기다리지 않는다. 콜백 안에 \`await\`를 써도 모든 항목의 작업을 시작하기만 하고 다음 줄로 넘어간다. 항목을 하나씩 처리하려면 \`for…of\`를, 함께 처리하려면 \`map\`과 \`Promise.all\`을 쓴다. \`map\`은 항목마다 반환된 Promise를 모아 새 배열을 만든다.

\`\`\`js
for (const item of items) {
  await save(item);                                   // 하나를 저장한 뒤 다음 항목으로 넘어간다
}

await Promise.all(items.map((item) => save(item)));   // 모든 항목을 함께 저장한다
\`\`\`

요청이 수백 개이면 한꺼번에 보내지 않고 동시에 진행하는 수를 제한한다. 서버와 브라우저가 한 번에 처리할 양이 많아지면 응답이 늦어지거나 실패할 수 있기 때문이다.
`,
  experiment: {
    title: "요청 여섯 개를 보내는 네 가지 방법",
    diagram: "web-request-timeline",
    instructions: md`
1. 응답 시간을 "시간이 비슷함"으로 두고 "차례로 await"를 선택합니다. 여섯 요청의 시간을 더해 전체 시간을 구하고 그림과 비교합니다.
2. "Promise.all"을 선택하고, 전체 시간이 여섯 요청 가운데 어느 요청의 시간과 같은지 확인합니다.
3. 응답 시간을 "하나만 느림"으로 바꿉니다. "한 번에 2개"와 "한 번에 3개"의 전체 시간이 얼마나 줄어드는지 비교합니다.
`,
    expected: md`
- "차례로 await"의 전체 시간은 300 + 400 + 300 + 400 + 300 + 300 = 2,000밀리초다.
- "Promise.all"의 전체 시간은 가장 느린 요청의 시간인 400밀리초다.
- 요청 하나가 1,200밀리초로 느리면, 동시에 보내는 수를 늘려도 전체 시간은 1,200밀리초보다 짧아지지 않는다. 이때는 느린 요청의 처리 시간을 줄이거나, 먼저 도착한 응답부터 화면에 표시한다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "async 함수 `check`는 음수를 전달받으면 오류를 발생시킵니다. 출력되는 네 줄을 순서대로 입력하십시오.",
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
      explanation: "`check(4)`는 4에 2를 곱한 8로 이행된다. `check(-1)`은 거부되므로 `await`한 자리에서 오류가 발생하고, `try`의 나머지 줄을 건너뛰어 `catch`가 오류 메시지 \"음수\"를 출력한다. `Promise.allSettled`는 거부된 작업이 있어도 모두 끝날 때까지 기다려 결과를 객체의 배열로 모은다. 첫 객체의 `value`는 1에 2를 곱한 2이고, 두 객체의 `status`는 차례로 fulfilled와 rejected다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "화면을 열 때 서버에서 네 가지 자료를 받는다. 사용자는 200밀리초, 사용자의 팀은 300밀리초, 공지는 400밀리초, 날씨는 500밀리초가 걸린다. 팀은 사용자의 `teamId`가 있어야 요청할 수 있고, 날씨는 실패해도 나머지를 표시해야 한다. 가장 빨리 끝나도록 요청을 시작하는 순서를 정하고, 전체 시간을 구하고, 날씨 요청이 실패할 때의 처리 방법을 설명하라.",
      answer: md`
사용자, 공지, 날씨는 서로의 결과가 필요 없으므로 함께 시작한다. 팀은 사용자의 \`teamId\`가 있어야 하므로 사용자를 받은 뒤 시작한다.

사용자와 팀을 차례로 받는 데 200 + 300 = 500밀리초, 공지는 400밀리초, 날씨는 500밀리초가 걸린다. 함께 진행되므로 전체 시간은 이 가운데 가장 긴 **500밀리초**다. 하나씩 기다리면 200 + 300 + 400 + 500 = 1,400밀리초가 걸린다.

\`Promise.all\`에 전달한 날씨 요청이 거부되면 전체가 거부된다. 날씨에만 \`.catch(() => null)\`을 붙여 실패하면 \`null\`로 이행되게 하거나 \`Promise.allSettled\`를 쓴다. 화면에서는 날씨를 표시할 자리에만 받지 못했다고 안내한다.
`,
      keyPoints: [
        "사용자, 공지, 날씨를 함께 시작한다고 설명했다.",
        "팀은 사용자를 받은 뒤에 시작한다고 설명했다.",
        "전체 시간을 500밀리초로 구했다.",
        "날씨 요청이 실패해도 나머지 자료를 표시하는 방법을 설명했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`async function load() { return 7; }`로 선언한 함수를 `load()`로 호출했다. 이 호출이 반환하는 값은?",
      choices: [
        "7로 이행되는 Promise",
        "숫자 7",
        "`undefined`",
        "없음. `await`가 없어 `SyntaxError`가 발생한다.",
      ],
      answer: 0,
      explanation: "async 함수는 언제나 Promise를 반환하고, `return`한 7은 그 Promise가 이행되는 값이 된다. 그래서 숫자 7이나 `undefined`가 바로 반환되지 않는다. 7을 쓰려면 `await load()`로 받거나 `then`에 함수를 전달한다. async 함수 안에 `await`가 없어도 문법 오류가 아니다.",
    },
    {
      key: "c2",
      question: "서로 관계없는 두 요청 `f()`와 `g()`는 각각 200밀리초와 500밀리초가 걸린다. 지금은 `const a = await f(); const b = await g();`로 받는다. 두 요청을 함께 시작하면 전체 시간은 어떻게 바뀌는가?",
      choices: [
        "500밀리초에서 200밀리초로 줄어든다.",
        "700밀리초에서 350밀리초로 줄어든다.",
        "700밀리초에서 500밀리초로 줄어든다.",
        "바뀌지 않는다.",
      ],
      answer: 2,
      explanation: "지금은 하나씩 기다리므로 200 + 500 = 700밀리초가 걸린다. 함께 시작하면 더 오래 걸리는 `g()`가 끝날 때 모두 끝나므로 500밀리초다. 200밀리초가 지났을 때는 `g()`의 결과가 아직 없다. 두 요청이 한 작업을 나누어 처리하는 것이 아니므로 절반인 350밀리초가 되지도 않는다.",
    },
    {
      key: "c3",
      question: "요청 다섯 개의 Promise를 배열로 묶어 `Promise.all`에 전달했다. 그 가운데 하나가 거부되면 어떻게 되는가?",
      choices: [
        "성공한 네 개의 값을 모은 배열로 이행된다.",
        "거부된 요청의 위치에 `undefined`가 있는 배열로 이행된다.",
        "나머지 네 요청이 취소된다.",
        "그 오류로 거부되고, 나머지 요청은 계속 진행된다.",
      ],
      answer: 3,
      explanation: "`Promise.all`은 하나라도 거부되면 그 오류로 바로 거부된다. 배열로 이행되지 않으므로 성공한 네 개의 값도 받을 수 없다. 이미 시작한 요청은 취소되지 않고 계속 진행된다. 성공한 결과만이라도 쓰려면 `Promise.allSettled`를 쓴다.",
    },
    {
      key: "c4",
      question: "모든 항목을 저장한 뒤 \"모두 저장\"을 출력하려고 `items.forEach(async (item) => { await save(item); }); console.log(\"모두 저장\");`을 작성했다. 이 코드의 문제는?",
      choices: [
        "`forEach`의 콜백 안에서는 `await`를 쓸 수 없어 문법 오류가 발생한다.",
        "저장이 끝나기 전에 \"모두 저장\"이 출력된다.",
        "첫 항목만 저장하고 멈춘다.",
        "항목을 순서대로 하나씩 저장하므로 느리다.",
      ],
      answer: 1,
      explanation: "`forEach`는 콜백이 반환한 Promise를 기다리지 않는다. 모든 항목의 저장을 시작하기만 하고 다음 줄을 실행하므로, 첫 항목만 저장하거나 하나씩 저장하는 것이 아니다. 콜백이 async 함수이므로 `await`를 써도 문법 오류가 아니다. `for…of` 안에서 `await`하거나 `await Promise.all(items.map((item) => save(item)))`으로 기다린다.",
    },
    {
      key: "c5",
      question: "로그인 여부를 확인하는 `isLoggedIn`은 async 함수다. `if (isLoggedIn()) showPage();`를 실행했더니 로그인하지 않았는데도 페이지가 표시되었다. 그 이유는?",
      choices: [
        "`false`로 이행되는 Promise는 `undefined`가 되기 때문이다.",
        "async 함수는 `true`만 반환할 수 있기 때문이다.",
        "조건문은 Promise가 이행될 때까지 자동으로 기다리기 때문이다.",
        "Promise는 객체이므로 조건에서 언제나 참으로 취급되기 때문이다.",
      ],
      answer: 3,
      explanation: "`await`를 빠뜨려 조건에 `true`나 `false`가 아니라 Promise가 쓰였다. Promise는 객체이므로 `false`로 이행되더라도 조건에서는 참으로 취급된다. 조건문은 Promise를 기다리지 않으므로 `if (await isLoggedIn())`으로 고친다. async 함수는 어떤 값이든 반환할 수 있으며, 그 값은 Promise가 이행되는 값이 된다.",
    },
  ],
  references: [
    { title: "MDN · Promise 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Using_promises", note: "`then`을 이어 쓰는 방법과 오류 처리" },
    { title: "MDN · async function", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Statements/async_function", note: "`await`의 동작과 async 함수가 반환하는 값" },
    { title: "MDN · Promise.all()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Promise/all", note: "여러 Promise를 함께 기다리는 방법과 거부될 때의 규칙" },
  ],
});
