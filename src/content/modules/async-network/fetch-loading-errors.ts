import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/fetch-loading-errors";

export default defineLesson({
  id: "fetch-loading-errors",
  title: "불러오는 중과 실패를 보여 주는 화면",
  tier: "core",
  requires: ["http-json-api", "list-rendering-delegation", "forms-validation"],
  goal: "요청의 진행과 결과에 따라 불러오는 중, 성공, 비어 있음, 실패의 네 가지 화면을 표시하고, 실패한 뒤에도 사용자가 다시 시도할 수 있게 만든다.",
  why: "지하철에서 인터넷 연결이 끊겼을 때 어떤 앱은 빈 화면만 계속 표시하고, 어떤 앱은 안내 문장과 \"다시 시도\" 버튼을 표시한다. 빈 화면만 나오는 앱은 데이터를 받는 데 성공한 경우의 화면만 만든 것이다. 사용자는 기다려야 하는지, 다시 시도해야 하는지 알 수 없다.",
  body: md`
### 화면에 표시할 네 가지 상태

서버에서 데이터를 받는 데는 시간이 걸리고, 요청이 실패할 수도 있다. 그래서 받은 데이터를 표시하는 화면은 성공한 경우만이 아니라 다음 네 가지 상태를 모두 처리해야 한다. 여기서 상태는 요청이 아직 진행 중인지, 어떤 결과로 끝났는지를 나타낸다.

| 상태 | 화면에 표시할 내용 | 표시하지 않으면 생기는 문제 |
| --- | --- | --- |
| 불러오는 중 | "불러오는 중…"이라는 문장, 또는 내용이 표시될 자리를 나타내는 회색 영역 | 사용자가 페이지가 멈춘 것으로 판단해 버튼을 여러 번 누른다 |
| 성공 | 받은 데이터 | 데이터를 볼 수 없다 |
| 비어 있음 | "할 일이 없습니다"라는 문장과, 다음에 할 수 있는 일 | 사용자가 빈 화면을 고장으로 판단한다 |
| 실패 | 실패했다는 문장과 **다시 시도** 버튼 | 사용자가 할 수 있는 일이 없다 |

"비어 있음"은 요청에는 성공했지만 받은 배열에 원소가 하나도 없는 상태다. 실패와 구분해야 한다.

네 가지 가운데 하나라도 빠뜨리지 않으려면, 현재 상태를 객체 하나로 나타내고 그 객체에 따라 화면을 바꾸는 함수를 하나만 만든다. 다음 코드에서는 \`show\`가 그 함수다. 전달하는 객체의 \`status\` 속성에 따라 표시하는 내용이 달라진다.

| \`show\`에 전달하는 객체 | 표시하는 상태 |
| --- | --- |
| \`{ status: "loading" }\` | 불러오는 중 |
| \`{ status: "error" }\` | 실패 |
| \`{ status: "ready", users: 배열 }\` | 배열이 비어 있으면 비어 있음, 아니면 성공 |

아래 코드는 연습용 서버의 \`/api/users\`에서 사용자 목록을 받아 이름을 표시한다. \`load\`가 요청을 보내면서 어느 시점에 \`show\`를 호출하는지 확인한다.

\`\`\`html-run
<div id="view" aria-live="polite"></div>

<script>
  const view = document.querySelector("#view");

  function show(state) {
    if (state.status === "loading") view.textContent = "불러오는 중…";
    else if (state.status === "error") view.textContent = "불러오지 못했습니다.";
    else if (state.users.length === 0) view.textContent = "아직 사용자가 없습니다.";
    else view.textContent = state.users.map((user) => user.name).join(", ");
  }

  async function load() {
    show({ status: "loading" });
    let users;
    try {
      const response = await fetch("/api/users");
      if (!response.ok) throw new Error(\`요청 실패: \${response.status}\`);
      users = await response.json();
      if (!Array.isArray(users)) throw new Error("받은 데이터가 배열이 아닙니다.");
    } catch (error) {
      console.error(error);          // 개발자가 확인할 원인을 콘솔에 남긴다
      show({ status: "error" });     // 사용자에게 실패를 알린다
      return;
    }
    show({ status: "ready", users });
  }

  load();
</script>
\`\`\`

\`load\`는 다음 순서로 실행된다.

1. 요청을 보내기 전에 \`show({ status: "loading" })\`이 "불러오는 중…"을 표시한다.
2. \`try\` 안에서 요청을 보내고 본문을 읽는다. \`response.ok\`가 거짓이거나 받은 데이터가 배열이 아니면 \`throw\`로 오류를 발생시킨다. \`Array.isArray(값)\`은 값이 배열이면 \`true\`를 반환하는 함수다.
3. \`try\` 안에서 오류가 발생하면 \`catch\`로 이동한다. \`console.error\`로 원인을 개발자 도구의 콘솔에 남기고, 실패를 표시한 뒤 \`return\`으로 함수를 끝낸다.
4. 오류가 없으면 마지막 줄에서 받은 배열을 \`show\`에 전달한다. \`{ status: "ready", users }\`의 \`users\`는 \`users: users\`를 줄여 쓴 표기다.

\`map(…).join(", ")\`은 이름만 모은 배열을 만들고, 쉼표로 이어 문자열 하나로 바꾼다. \`aria-live="polite"\`는 이 요소의 내용이 바뀌면 스크린 리더가 바뀐 내용을 읽게 하는 속성이다.

코드의 \`/api/users\`를 \`/api/broken\`으로 바꾸어 실행하면 실패 화면이 표시된다. \`/api/slow\`로 바꾸면 응답이 도착할 때까지 3초 동안 "불러오는 중…"이 표시된다. 이 주소는 배열이 아닌 객체로 응답하므로, 그 뒤에는 실패 화면으로 바뀐다. 다시 시도 버튼은 이 레슨의 실습에서 추가한다.

### 실패의 세 종류

요청이 실패하는 원인은 하나가 아니다. 원인에 따라 코드에서 나타나는 결과와 사용자에게 안내할 내용이 다르다. 다음 표는 세 종류의 실패를 비교한다.

| 실패 | 코드에서 나타나는 결과 | 사용자에게 안내할 내용 |
| --- | --- | --- |
| 연결되지 않음 | 응답이 없으므로 \`fetch\`의 Promise가 거부된다(\`TypeError\`) | 인터넷 연결을 확인하고 다시 시도하라고 안내한다 |
| 서버가 실패로 응답함 | \`fetch\`의 Promise는 이행되지만 \`response.ok\`가 거짓이다 | 4xx이면 고쳐야 할 내용을, 5xx이면 잠시 뒤에 다시 시도하라고 안내한다 |
| 본문이 예상한 형식이 아님 | \`response.json()\`의 Promise가 거부된다(\`SyntaxError\`) | 잠시 뒤에 다시 시도하라고 안내한다. 원인은 개발자가 고쳐야 한다 |

셋째 실패는 JSON을 받을 것으로 예상했는데 HTML 페이지를 받은 경우 등에 발생한다. 상태 코드가 200이어도 발생할 수 있으므로 \`response.ok\`만 확인해서는 알 수 없다. 그래서 본문을 읽는 \`response.json()\`도 \`try\` 안에 작성한다.

"Failed to fetch"나 "500"처럼 오류 객체에 들어 있는 문장이나 상태 코드를 화면에 그대로 표시하지 않는다. 사용자는 그것만 보고 무엇을 해야 하는지 알 수 없다. 화면에는 사용자가 **할 수 있는 일**을 안내하고, 원인은 콘솔에 남긴다.

:::warn 흔한 오해: try 안에서 난 오류는 모두 통신 오류다
\`catch\`는 \`try\` 안에서 발생한 오류를 원인과 관계없이 모두 처리한다. 화면을 바꾸는 코드까지 \`try\` 안에 작성하면, 속성 이름의 오타로 발생한 \`TypeError\`도 "연결을 확인하십시오"로 안내된다.

그래서 가능하면 \`try\`에는 요청을 보내고 본문을 읽는 줄만 작성한다. \`catch\`에서는 \`console.error\`로 오류를 반드시 기록하고, 개발하는 동안에는 콘솔에서 오류의 이름과 발생한 줄을 확인한다.
:::

### 데이터를 보내는 화면

할 일을 저장하거나 주문하는 화면에서는 두 가지를 더 처리해야 한다. 첫째, 응답을 기다리는 동안 사용자가 버튼을 다시 누르면 같은 데이터가 두 번 저장될 수 있다. 둘째, 실패했을 때 입력한 내용이 지워지면 사용자가 처음부터 다시 입력해야 한다.

다음은 할 일을 추가하는 폼에서 이 두 가지를 처리하는 코드다. 코드에 정의가 없는 이름은 다음과 같다고 가정한다.

- \`addTodo(title)\`: 서버에 할 일을 추가하고, 추가된 할 일을 반환하는 함수
- \`render()\`: 배열 \`todos\`의 내용을 화면에 표시하는 함수
- \`form\`, \`button\`, \`input\`, \`message\`: 폼, 버튼, 입력 칸, 안내 문장을 표시하는 요소

\`\`\`js
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;                  // 보내는 동안 버튼을 누를 수 없게 한다
  message.textContent = "";                // 이전 안내를 지운다
  try {
    const todo = await addTodo(input.value);
    todos = [...todos, todo];              // 서버가 저장한 할 일을 추가한다
    render();
    input.value = "";                      // 성공한 뒤에만 입력 칸을 비운다
  } catch (error) {
    console.error(error);
    message.textContent = "저장하지 못했습니다. 다시 시도해 주세요.";
  } finally {
    button.disabled = false;               // 성공과 실패 모두에서 실행된다
  }
});
\`\`\`

- \`button.disabled = true\`는 버튼을 비활성화한다. 비활성화된 버튼은 눌러도 폼이 제출되지 않는다.
- \`[...todos, todo]\`는 \`todos\`의 원소를 모두 복사하고 끝에 \`todo\`를 추가한 새 배열이다. 입력한 제목 대신 서버가 반환한 \`todo\`를 추가하는 이유는 서버가 지정한 \`id\`가 들어 있기 때문이다.
- \`finally\` 안의 코드는 성공과 실패 어느 경우에도 마지막에 실행된다. \`try\`나 \`catch\`에서 \`return\`을 실행해도, \`finally\`의 코드를 먼저 실행한 뒤 함수가 끝난다. 버튼을 다시 활성화하는 줄을 \`try\`의 끝에 두면, 실패했을 때 그 줄이 실행되지 않아 버튼을 계속 누를 수 없다.
- \`input.value = ""\`는 \`addTodo\`가 성공한 뒤의 줄에 있다. 실패하면 이 줄을 건너뛰므로 입력한 제목이 그대로 남는다.

### 화면을 먼저 바꾸고 실패하면 되돌리기

"좋아요"를 눌렀을 때 서버의 응답을 기다린 뒤 화면을 바꾸면, 누른 결과가 늦게 표시된다. 이런 작업에서는 요청이 성공할 것으로 가정하고 화면을 먼저 바꾼다. 요청이 실패하면 원래 상태로 되돌리고 실패를 안내한다. 이 방법을 **낙관적 업데이트(optimistic update)**라 한다.

다음은 할 일을 삭제할 때 화면에서 먼저 제거하는 코드다. \`id\`는 삭제할 할 일의 번호이고, \`removeTodo(id)\`는 서버에 삭제를 요청하는 함수라고 가정한다. \`filter\`는 조건이 참인 원소만 모은 새 배열을 반환한다. 그래서 \`todos\`에는 \`id\`가 다른 할 일만 남는다.

\`\`\`js
const before = todos;                      // 1. 바꾸기 전의 상태를 저장한다
todos = todos.filter((todo) => todo.id !== id);
render();                                  // 2. 응답을 기다리지 않고 화면을 바꾼다
try {
  await removeTodo(id);                    // 3. 서버에 요청을 보낸다
} catch (error) {
  console.error(error);
  todos = before;                          // 4. 실패하면 저장해 둔 상태로 되돌린다
  render();
  message.textContent = "삭제하지 못했습니다. 다시 시도해 주세요.";
}
\`\`\`

낙관적 업데이트는 실패하는 경우가 드물고, 실패해도 되돌리면 피해가 없는 작업에 쓴다. 결제나 송금처럼 잘못된 결과를 표시하면 피해가 생기는 작업에는 쓰지 않는다. 사용자가 "송금했습니다"라는 문장을 보고 페이지를 닫으면, 나중에 요청이 실패해도 그 사실을 알 수 없다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "`load`는 전달받은 주소로 요청을 보내고, 받은 데이터가 배열이면 `\"목록\"`을, 아니면 `\"하나\"`를 반환합니다. 도중에 오류가 발생하면 오류의 이름(`error.name`)을 반환합니다. 연습용 서버는 `/api/users/1`에 사용자 한 명의 객체를 JSON으로 응답하고, `/api/page`에 HTML 페이지를 상태 코드 200으로 응답합니다. 출력되는 네 줄을 순서대로 작성하십시오.",
      code: js`
async function load(path) {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    return Array.isArray(data) ? "목록" : "하나";
  } catch (error) {
    return error.name;
  } finally {
    console.log("끝", path);
  }
}

console.log(await load("/api/users/1"));
console.log(await load("/api/page"));    // HTML로 응답하는 주소
`,
      expected: "끝 /api/users/1\n하나\n끝 /api/page\nSyntaxError",
      explanation: "`return`을 실행해도 함수가 값을 반환하기 전에 `finally`가 먼저 실행된다. 그래서 두 번 모두 \"끝\"과 주소가 먼저 출력되고, 반환된 값이 그다음에 출력된다. `/api/users/1`의 본문은 배열이 아니라 객체이므로 \"하나\"가 반환된다. `/api/page`는 `response.ok`가 참이지만 본문이 HTML이므로 `response.json()`에서 `SyntaxError`가 발생한다. `catch`가 그 이름을 반환한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "댓글을 작성하는 화면에서 \"등록\" 버튼을 누르면 아무 변화가 없다가 3초 뒤에 댓글이 나타난다. 요청이 실패해도 안내는 표시되지 않는다. 사용자가 겪을 문제를 두 가지 쓰고, 화면을 어떻게 바꿀지 요청을 보내는 동안, 성공한 경우, 실패한 경우로 나누어 설명하라.",
      answer: md`
첫째, 버튼이 눌렸는지 알 수 없어 여러 번 누르게 되고, 누른 횟수만큼 댓글이 중복으로 등록될 수 있다. 둘째, 실패해도 안내가 없으므로 사용자가 댓글이 등록된 것으로 알고 페이지를 떠날 수 있다.

화면은 다음과 같이 바꾼다.

- **보내는 동안:** 버튼을 비활성화하고 버튼의 텍스트를 "등록하는 중…"으로 바꾼다.
- **성공한 경우:** 서버가 응답한 댓글을 목록에 추가하고 입력 칸을 비운다.
- **실패한 경우:** 입력한 댓글을 그대로 두고, 입력 칸 옆에 "등록하지 못했습니다. 다시 시도해 주세요."를 표시한다.

버튼을 다시 활성화하고 텍스트를 "등록"으로 되돌리는 코드는 성공과 실패 모두에서 실행되도록 \`finally\`에 작성한다.
`,
      keyPoints: [
        "버튼을 여러 번 눌러 댓글이 중복으로 등록되는 문제를 썼다.",
        "보내는 동안 진행 중임을 표시하고 버튼을 비활성화한다고 썼다.",
        "실패하면 입력한 댓글을 그대로 두고, 안내를 표시해 다시 시도할 수 있게 한다고 썼다.",
        "성공과 실패 모두에서 버튼을 다시 활성화한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "요청을 보내기 전에 버튼을 비활성화하고, 다시 활성화하는 `button.disabled = false`를 `try`의 마지막 줄에 작성했다. 생기는 문제는?",
      choices: [
        "성공해도 버튼이 활성화되지 않는다.",
        "버튼이 두 번 활성화되어 요청이 두 번 전송된다.",
        "문법 오류가 발생해 코드가 실행되지 않는다.",
        "실패하면 그 줄이 실행되지 않아 버튼을 계속 누를 수 없다.",
      ],
      answer: 3,
      explanation: "`try` 안에서 오류가 발생하면 나머지 줄을 건너뛰고 `catch`로 이동하므로, 마지막 줄의 `button.disabled = false`가 실행되지 않는다. 이 줄을 `finally`에 작성하면 성공과 실패 모두에서 실행된다. 성공하면 마지막 줄까지 실행되어 버튼이 활성화된다. 그래서 성공한 경우만 시험하면 이 문제를 발견하기 어렵다. 이 줄은 한 번만 실행되고 요청을 보내지 않으며, 문법에도 문제가 없다.",
    },
    {
      key: "c2",
      question: "할 일 목록을 요청해 성공했는데, 받은 배열에 원소가 하나도 없다. 알맞은 화면은?",
      choices: [
        "\"불러오지 못했습니다\"라는 문장과 다시 시도 버튼을 표시한다.",
        "\"아직 할 일이 없습니다. 첫 할 일을 추가하십시오.\"를 표시한다.",
        "아무것도 표시하지 않는다.",
        "\"불러오는 중…\"을 계속 표시한다.",
      ],
      answer: 1,
      explanation: "배열이 비어 있는 것은 실패가 아니라 성공한 결과다. 데이터가 없다는 사실과 사용자가 다음에 할 수 있는 일을 안내한다. \"불러오지 못했습니다\"는 요청이 실패했을 때의 안내다. 아무것도 표시하지 않으면 사용자가 고장으로 판단하기 쉽다. \"불러오는 중…\"을 계속 표시하면 이미 끝난 요청을 계속 기다리게 된다.",
    },
    {
      key: "c3",
      question: "`catch`에서 \"인터넷 연결을 확인하십시오\"라는 안내를 표시하도록 만들었다. 이 안내가 표시되었는데 인터넷 연결에는 문제가 없었다. 가장 먼저 의심할 원인은?",
      choices: [
        "브라우저가 오래되어 `fetch` 함수가 없다.",
        "서버가 상태 코드 204로 응답해 `ok`가 거짓이 되었다.",
        "`try` 안의 다른 코드에서 발생한 오류를 `catch`가 처리했다.",
        "`await`를 두 번 사용해 요청이 두 번 전송되었다.",
      ],
      answer: 2,
      explanation: "`catch`는 `try` 안에서 발생한 오류를 원인과 관계없이 모두 처리한다. 화면을 바꾸는 코드의 오타로 오류가 발생해도 같은 안내가 표시된다. `console.error`로 남긴 오류의 이름과 발생한 줄을 확인해 원인을 찾는다. 204는 200~299에 속하므로 `ok`가 참이다. 둘째 `await`는 본문을 기다릴 뿐 요청을 다시 보내지 않는다. 현재 쓰이는 브라우저에는 `fetch`가 있으므로, 함수가 없는 경우는 가장 먼저 의심할 원인이 아니다.",
    },
    {
      key: "c4",
      question: "서버의 응답을 기다리지 않고 화면을 먼저 바꾸는 방법이 알맞지 않은 작업은?",
      choices: [
        "계좌에서 송금하기",
        "게시글에 좋아요 누르기",
        "할 일에 완료 표시하기",
        "알림에 읽음 표시하기",
      ],
      answer: 0,
      explanation: "송금이 끝나기 전에 \"송금했습니다\"를 표시하면, 사용자는 그 문장을 보고 페이지를 닫을 수 있다. 그 뒤에 요청이 실패해도 사용자는 알 수 없다. 이처럼 잘못된 결과를 표시하면 피해가 생기는 작업은 응답을 확인한 뒤 화면을 바꾼다. 나머지 셋은 실패하는 경우가 드물고, 실패해도 원래 표시로 되돌리면 되므로 피해가 작다.",
    },
    {
      key: "c5",
      question: "게시글을 등록하는 요청이 실패했다. 실패를 처리하는 코드에서 하지 말아야 할 일은?",
      choices: [
        "버튼을 다시 누를 수 있게 한다.",
        "입력 칸 옆에 사용자가 할 수 있는 일을 안내한다.",
        "실패한 원인을 콘솔에 남긴다.",
        "입력 칸을 비워 처음 상태로 되돌린다.",
      ],
      answer: 3,
      explanation: "입력 칸을 비우면 사용자가 게시글을 처음부터 다시 입력해야 한다. 입력 칸은 요청이 성공한 뒤에 비운다. 나머지 셋은 모두 필요하다. 버튼을 활성화해야 다시 시도할 수 있고, 안내가 있어야 무엇을 해야 하는지 알 수 있다. 콘솔에 남긴 원인은 개발자가 문제를 고칠 때 사용한다.",
    },
  ],
  references: [
    { title: "MDN · Response.ok (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Response/ok", note: "`ok`가 참이 되는 상태 코드의 범위(영문)" },
    { title: "MDN · ARIA live 영역 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions", note: "바뀐 내용을 스크린 리더가 읽게 하는 방법(영문)" },
    { title: "web.dev · 오프라인 사용자 경험 고려사항 (영문)", url: "https://web.dev/articles/offline-ux-design-guidelines", note: "연결이 끊겼을 때 화면에 표시할 내용(영문)" },
  ],
});
