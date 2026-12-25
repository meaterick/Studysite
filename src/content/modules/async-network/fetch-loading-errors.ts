import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/fetch-loading-errors";

export default defineLesson({
  id: "fetch-loading-errors",
  title: "불러오는 중과 실패를 보여 주는 화면",
  tier: "core",
  requires: ["http-json-api", "list-rendering-delegation", "forms-validation"],
  goal: "요청의 상태를 화면의 상태로 바꾸어 불러오는 중·성공·비어 있음·실패를 보여 주고, 실패한 뒤에도 다시 할 수 있게 한다.",
  why: "지하철에서 연결이 끊기면 어떤 앱은 하얀 화면에서 멈추고, 어떤 앱은 \"다시 시도\"를 보여 준다. 성공했을 때의 화면만 만들었는지가 차이를 만든다.",
  body: md`
### 화면의 상태는 네 가지다

서버에서 자료를 받는 화면에는 언제나 네 가지 경우가 있다.

| 상태 | 보여 줄 것 | 빠뜨리면 |
| --- | --- | --- |
| 불러오는 중 | "불러오는 중…" 또는 자리만 잡은 회색 상자 | 멈춘 줄 알고 여러 번 누른다 |
| 성공 | 자료 | |
| 비어 있음 | "할 일이 없습니다"와 다음에 할 일 | 고장으로 보인다 |
| 실패 | 무엇이 안 되었는지와 **다시 시도** 버튼 | 빠져나갈 방법이 없다 |

상태를 변수 하나에 모으고, 그것만 보고 그리는 함수를 만들면 빠뜨린 경우가 눈에 띈다.

\`\`\`html-run
<div id="view" aria-live="polite"></div>

<script>
  const view = document.querySelector("#view");

  function show(state) {
    if (state.status === "loading") view.textContent = "불러오는 중…";
    else if (state.status === "error") view.textContent = "불러오지 못했습니다.";
    else if (state.users.length === 0) view.textContent = "아직 아무도 없습니다.";
    else view.textContent = state.users.map((user) => user.name).join(", ");
  }

  async function load() {
    show({ status: "loading" });
    try {
      const response = await fetch("/api/users");
      if (!response.ok) throw new Error(\`요청 실패: \${response.status}\`);
      show({ status: "ready", users: await response.json() });
    } catch (error) {
      console.error(error);                    // 원인은 개발자에게
      show({ status: "error" });               // 사용자에게는 할 수 있는 일을
    }
  }

  load();
</script>
\`\`\`

주소를 \`/api/broken\`으로 바꾸면 실패 화면이, \`/api/slow\`로 바꾸면 3초 동안 불러오는 중이 보인다.

### 실패에는 세 종류가 있다

| 실패 | 어떻게 나타나는가 | 사용자에게 |
| --- | --- | --- |
| 연결되지 않음 | \`fetch\`가 거부된다(\`TypeError\`) | 연결을 확인하고 다시 시도하라 |
| 서버가 거절하거나 고장남 | 이행되지만 \`ok\`가 거짓이다 | 4xx는 고칠 것을, 5xx는 잠시 뒤에 다시 |
| 본문이 약속한 모양이 아님 | \`response.json()\`이 거부된다(\`SyntaxError\`) | 잠시 뒤에 다시. 개발자가 고쳐야 한다 |

"Failed to fetch"나 "500" 같은 글을 그대로 보여 주지 않는다. 사용자가 **할 수 있는 일**을 적고, 원인은 콘솔이나 기록에 남긴다.

:::warn 흔한 오해: try 안에서 난 오류는 모두 통신 오류다
\`try\` 안에 화면을 그리는 코드까지 넣으면, 속성 이름의 오타로 난 \`TypeError\`도 "연결을 확인하십시오"로 안내된다. 개발하는 동안에는 콘솔을 보고, \`catch\`에서 원인을 반드시 기록한다. \`try\`에는 요청하고 읽는 줄만 두는 것이 가장 좋다.
:::

### 보내는 화면

저장하거나 주문하는 화면에는 지켜야 할 것이 더 있다.

\`\`\`js
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;                  // 두 번 누르기를 막는다
  try {
    const todo = await addTodo(input.value);
    todos = [...todos, todo];              // 서버가 준 결과로 고친다. id가 들어 있다
    render();
    input.value = "";                      // 성공한 다음에 비운다
  } catch (error) {
    message.textContent = "저장하지 못했습니다. 다시 시도해 주세요.";
  } finally {
    button.disabled = false;               // 실패해도 다시 누를 수 있게
  }
});
\`\`\`

- \`finally\`가 아니라 성공한 자리에서만 버튼을 풀면, 한 번 실패한 뒤 영영 누를 수 없다.
- 실패했을 때 입력한 글을 지우지 않는다.

### 먼저 바꾸고 되돌리기

"좋아요"처럼 거의 실패하지 않고 되돌리기 쉬운 일은 답을 기다리지 않고 **화면을 먼저** 바꾼다. 이것을 낙관적 갱신이라 한다. 바꾸기 전의 상태를 적어 두었다가 실패하면 되돌리고 알린다. 결제처럼 잘못 보이면 안 되는 일에는 쓰지 않는다.

\`\`\`js
const before = todos;
todos = todos.filter((todo) => todo.id !== id);
render();                                  // 바로 사라진다
try {
  await removeTodo(id);
} catch {
  todos = before;                          // 실패하면 되돌린다
  render();
}
\`\`\`
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 네 줄을 순서대로 적으십시오.",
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
console.log(await load("/api/page"));    // HTML을 돌려주는 주소
`,
      expected: "끝 /api/users/1\n하나\n끝 /api/page\nSyntaxError",
      explanation: "`finally`는 값을 돌려주기 전에 실행되므로 \"끝\"이 먼저 나온다. `/api/page`는 200으로 성공하지만 본문이 HTML이라 JSON으로 읽다가 `SyntaxError`가 난다. `ok`만 확인해서는 알 수 없는 실패다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "댓글을 쓰는 화면에서 \"등록\"을 누르면 아무 변화가 없다가 3초 뒤에 댓글이 나타난다. 사용자가 겪을 문제를 두 가지 쓰고, 화면을 어떻게 바꿀지 성공과 실패로 나누어 설명하라.",
      answer: md`
눌렸는지 알 수 없어 여러 번 누르고, 그때마다 댓글이 하나씩 더 등록된다. 실패하면 아무 안내가 없어 등록된 줄 알고 떠난다.

누르면 바로 버튼을 막고 "등록하는 중…"으로 바꾼다. **성공하면** 서버가 준 댓글을 목록에 넣고 입력 칸을 비운 뒤 버튼을 되돌린다. **실패하면** 입력한 글을 그대로 두고 칸 옆에 "등록하지 못했습니다. 다시 시도해 주세요."를 보여 준 뒤 버튼을 되돌린다. 버튼을 되돌리는 코드는 두 경우 모두 실행되도록 \`finally\`에 둔다.
`,
      keyPoints: [
        "여러 번 눌러 중복되는 문제를 썼다.",
        "보내는 중임을 보여 주고 버튼을 막는다고 썼다.",
        "실패하면 글을 남기고 다시 할 수 있게 한다고 썼다.",
        "성공·실패 모두에서 버튼을 되돌린다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "버튼을 되돌리는 `button.disabled = false`를 `try`의 마지막 줄에 두었다. 생기는 문제는?",
      choices: [
        "성공해도 버튼이 풀리지 않는다.",
        "버튼이 두 번 풀려 요청이 두 번 간다.",
        "문법 오류로 실행되지 않는다.",
        "실패하면 그 줄에 가지 못해 버튼이 계속 막혀 있다.",
      ],
      answer: 3,
      explanation: "오류가 나면 `try`의 나머지는 건너뛰고 `catch`로 간다. `finally`는 성공과 실패 모두에서 실행된다. 성공한 경우에는 풀리므로 시험할 때 놓치기 쉽다.",
    },
    {
      key: "c2",
      question: "목록을 받았는데 빈 배열이다. 알맞은 화면은?",
      choices: [
        "\"불러오지 못했습니다\"와 다시 시도 버튼",
        "\"아직 할 일이 없습니다. 첫 할 일을 적어 보세요.\"",
        "빈 화면",
        "\"불러오는 중…\"을 계속 보여 준다.",
      ],
      answer: 1,
      explanation: "비어 있는 것은 실패가 아니라 성공한 결과다. 아무것도 없으면 고장으로 보이므로 비어 있다는 것과 다음에 할 일을 알려 준다.",
    },
    {
      key: "c3",
      question: "`catch`에서 \"인터넷 연결을 확인하십시오\"라고 안내했는데 연결은 멀쩡하다. 가장 의심할 것은?",
      choices: [
        "브라우저가 오래되어 `fetch`가 없다.",
        "서버가 204로 답해 `ok`가 거짓이 되었다.",
        "`try` 안의 다른 코드에서 난 오류까지 잡혔다.",
        "`await`를 두 번 써서 요청이 두 번 갔다.",
      ],
      answer: 2,
      explanation: "`try` 안에서 난 오류는 원인과 상관없이 모두 `catch`로 온다. `console.error`로 남긴 오류의 이름과 줄을 본다. 204는 `ok`가 참이다.",
    },
    {
      key: "c4",
      question: "먼저 화면을 바꾸고 나중에 서버의 답을 확인하는 방법이 알맞지 않은 것은?",
      choices: [
        "계좌에서 돈 보내기",
        "글에 좋아요 누르기",
        "할 일에 완료 표시하기",
        "읽은 알림 표시하기",
      ],
      answer: 0,
      explanation: "실패했을 때 \"보냈습니다\"를 이미 본 사용자는 창을 닫았을 수 있다. 잘못 알면 피해가 있는 일은 답을 확인한 뒤 바꾼다. 나머지는 되돌려도 피해가 작다.",
    },
    {
      key: "c5",
      question: "글을 등록하는 요청이 실패했다. 하지 말아야 할 것은?",
      choices: [
        "버튼을 다시 누를 수 있게 한다.",
        "칸 옆에 무엇을 할지 안내한다.",
        "원인을 콘솔에 남긴다.",
        "입력 칸을 비워 처음 상태로 돌린다.",
      ],
      answer: 3,
      explanation: "다시 시도하려면 쓴 글이 있어야 한다. 비우는 것은 성공한 다음에 한다. 나머지 셋은 모두 필요하다.",
    },
  ],
  references: [
    { title: "MDN · Response.ok (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Response/ok", note: "성공으로 치는 상태 코드의 범위(영문)" },
    { title: "MDN · ARIA live 영역 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions", note: "바뀐 안내를 낭독기에 알리기(영문)" },
    { title: "web.dev · 오프라인 사용자 경험 고려사항 (영문)", url: "https://web.dev/articles/offline-ux-design-guidelines", note: "연결이 끊겼을 때 화면에 보여 줄 것(영문)" },
  ],
});
