import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/http-json-api";

export default defineLesson({
  id: "http-json-api",
  title: "HTTP 요청과 JSON",
  tier: "core",
  requires: ["promises-async-await", "browser-request-render"],
  goal: "메서드, 헤더, 본문, 상태 코드의 뜻에 맞게 요청을 보내고, 상태 코드를 확인한 뒤 JSON을 읽는다.",
  why: "같은 버튼을 두 번 눌렀더니 주문이 두 개 들어갔다. 어떤 요청이 다시 보내도 안전한지는 메서드가 정한다.",
  body: md`
### 요청과 응답의 모양

\`\`\`text
POST /api/todos HTTP/1.1            ← 메서드와 주소
Content-Type: application/json      ← 헤더: 본문이 어떤 모양인지

{"title":"장보기"}                   ← 본문
\`\`\`

\`\`\`text
HTTP/1.1 201 Created                ← 상태 코드
Location: /api/todos/4              ← 새로 만든 자료의 주소
Content-Type: application/json

{"id":4,"title":"장보기","done":false}
\`\`\`

### 메서드

| 메서드 | 뜻 | 본문 | 여러 번 보내면 |
| --- | --- | --- | --- |
| \`GET\` | 읽는다 | 없다 | 결과가 같다. 서버의 자료를 바꾸지 않는다 |
| \`POST\` | 새로 만든다 | 있다 | **보낸 수만큼 만들어진다** |
| \`PUT\` | 통째로 바꾼다 | 있다 | 결과가 같다 |
| \`PATCH\` | 일부를 바꾼다 | 있다 | 내용에 따라 다르다 |
| \`DELETE\` | 지운다 | 보통 없다 | 지워진 상태로 같다 |

여러 번 보내도 결과가 한 번 보낸 것과 같은 성질을 **멱등성**이라 한다. 답을 받지 못했을 때 다시 보내도 되는지는 이것으로 정한다. \`GET\`으로 자료를 지우게 만들면 안 된다. 검색 로봇이나 브라우저가 미리 열어 보는 것만으로 지워진다.

### 상태 코드

| 범위 | 뜻 | 자주 보는 것 |
| --- | --- | --- |
| 2xx | 성공 | 200 있음, 201 만들었음, 204 성공했고 본문이 없음 |
| 3xx | 다른 곳을 보라 | 301 주소가 바뀜, 304 가진 것을 그대로 쓰라 |
| 4xx | **보낸 쪽**이 잘못했다 | 400 내용이 틀림, 401 로그인 필요, 403 권한 없음, 404 없음, 429 너무 자주 보냄 |
| 5xx | **서버**가 잘못했다 | 500 서버 오류, 503 잠시 멈춤 |

4xx는 그대로 다시 보내도 같은 답이 온다. 5xx와 429는 시간을 두고 다시 보내면 될 수 있다.

### fetch로 보내기

이 사이트의 실습은 인터넷에 연결되지 않는다. \`fetch\`는 브라우저 안에 있는 연습용 서버가 답한다. \`/api/todos\`에는 할 일 세 개가 들어 있다.

\`\`\`js-run
const response = await fetch("/api/todos");
console.log(response.status, response.ok, response.headers.get("Content-Type"));

const todos = await response.json();            // 본문을 읽어 객체로 바꾼다
console.log(todos.map((todo) => todo.title));

const created = await fetch("/api/todos", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "청소하기" }),
});
console.log(created.status, await created.json());
\`\`\`

\`\`\`output
200 true application/json; charset=utf-8
["장보기", "운동하기", "책 읽기"]
201 { id: 4, title: "청소하기", done: false }
\`\`\`

- \`await\`가 두 번이다. 첫째는 상태와 헤더가 올 때까지, 둘째는 본문을 다 읽을 때까지 기다린다.
- 객체를 \`body\`에 그대로 넣으면 \`"[object Object]"\`가 간다. \`JSON.stringify\`로 바꾸고 \`Content-Type\`을 적는다.
- 본문은 **한 번만** 읽을 수 있다. 다시 읽으면 \`TypeError\`가 난다. 204에는 본문이 없으므로 \`json()\`을 부르면 오류가 난다.

:::warn 흔한 오해: fetch는 404나 500이면 오류를 던진다
답이 오기만 하면 상태 코드와 상관없이 **이행**된다. 거부되는 것은 연결이 끊긴 경우처럼 답을 받지 못했을 때뿐이다. 그래서 \`response.ok\`(200~299이면 참)를 반드시 확인한다.

\`\`\`js
const response = await fetch("/api/todos/99");
if (!response.ok) throw new Error(\`요청 실패: \${response.status}\`);
\`\`\`
:::

### 주소에 값을 넣기

물음표 뒤의 값에는 빈칸이나 \`&\`가 들어갈 수 있으므로 직접 이어 붙이지 않고 \`URLSearchParams\`로 만든다. 경로에 넣는 값은 \`encodeURIComponent\`로 바꾼다.

\`\`\`js-run
const params = new URLSearchParams({ q: "빵 & 우유", page: 2 });
console.log(\`/api/search?\${params}\`);
console.log(\`/api/users/\${encodeURIComponent("a/b")}\`);
\`\`\`

\`\`\`output
/api/search?q=%EB%B9%B5+%26+%EC%9A%B0%EC%9C%A0&page=2
/api/users/a%2Fb
\`\`\`

바꾸지 않으면 \`&\` 뒤의 " 우유"가 다른 항목의 이름으로 읽힌다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "연습용 서버에는 id가 1, 2, 3인 할 일이 있습니다. 출력되는 세 줄을 적으십시오.",
      code: js`
const missing = await fetch("/api/todos/99");
console.log(missing.ok, missing.status);

const removed = await fetch("/api/todos/2", { method: "DELETE" });
console.log(removed.status);

const left = await (await fetch("/api/todos")).json();
console.log(left.length);
`,
      expected: "false 404\n204\n2",
      explanation: "없는 자료를 요청하면 오류를 던지지 않고 `ok`가 거짓인 응답이 온다. 삭제에 성공하면 본문이 없는 204가 오고, 남은 할 일은 두 개다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "결제 요청(`POST /api/orders`)을 보냈는데 10초 동안 답이 없다. 화면이 자동으로 다시 보내면 어떤 일이 생길 수 있는지 쓰고, 같은 주문이 두 번 들어가지 않게 하는 방법을 두 가지 설명하라.",
      answer: md`
답이 없다고 처리되지 않은 것은 아니다. 서버가 주문을 만들고 답을 보내는 길에서 끊겼을 수 있다. \`POST\`는 멱등이 아니므로 다시 보내면 주문이 두 개가 된다.

- 주문마다 번호를 미리 만들어 함께 보낸다. 서버는 이미 처리한 번호면 새로 만들지 않고 앞서 만든 결과를 돌려준다.
- 자동으로 다시 보내지 않고, 먼저 \`GET\`으로 방금 만든 주문이 있는지 확인한다. 보내는 동안 버튼을 막아 사람이 두 번 누르는 일도 막는다.
`,
      keyPoints: [
        "답이 없어도 서버에서는 처리되었을 수 있다고 설명했다.",
        "POST가 멱등이 아니라 두 번 만들어진다고 썼다.",
        "요청 번호로 서버가 구별하는 방법을 썼다.",
        "확인 후 보내기나 버튼을 막는 방법을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const res = await fetch(\"/api/todos/99\");`에서 서버가 404로 답했다. 다음 줄에서 일어나는 일은?",
      choices: [
        "오류가 던져져 `catch`로 간다.",
        "`res`가 `null`이라 `res.json`에서 `TypeError`가 난다.",
        "다음 줄로 가고 `res.ok`가 `false`다.",
        "`fetch`가 스스로 다시 보낸다.",
      ],
      answer: 2,
      explanation: "답을 받았으므로 이행된다. `ok`를 확인하지 않으면 오류 안내가 든 본문을 정상 자료로 여기게 된다. 던져지는 것은 연결에 실패했을 때다.",
    },
    {
      key: "c2",
      question: "할 일의 완료 여부만 바꾸려 한다. 알맞은 요청은?",
      choices: [
        "`PATCH /api/todos/2`",
        "`GET /api/todos/2?done=true`",
        "`POST /api/todos`",
        "`DELETE /api/todos/2`",
      ],
      answer: 0,
      explanation: "일부를 바꾸는 메서드가 PATCH이고 주소가 대상을 가리킨다. GET은 자료를 바꾸지 않아야 한다. POST는 새 할 일을 만든다.",
    },
    {
      key: "c3",
      question: "`body: { title: \"장보기\" }`로 POST를 보냈더니 서버가 400으로 답했다. 원인은?",
      choices: [
        "POST에는 본문을 넣을 수 없다.",
        "한글이 들어 있어 보내지 못했다.",
        "상태 코드 400은 서버가 고장 났다는 뜻이다.",
        "객체가 `\"[object Object]\"`라는 글로 바뀌어 갔다.",
      ],
      answer: 3,
      explanation: "`body`에는 글을 넣어야 한다. `JSON.stringify`로 바꾸고 `Content-Type`을 적는다. 4xx는 서버의 고장이 아니라 보낸 내용이 틀렸다는 뜻이다.",
    },
    {
      key: "c4",
      question: "답을 받지 못했을 때 자동으로 다시 보내기에 가장 위험한 것은?",
      choices: [
        "`GET /api/orders`",
        "`POST /api/orders`",
        "`DELETE /api/orders/7`",
        "`PUT /api/orders/7`",
      ],
      answer: 1,
      explanation: "POST는 보낼 때마다 새로 만들어질 수 있다. 나머지는 여러 번 보내도 결과가 같다. 이미 지운 것을 다시 지우면 404가 올 수 있지만 자료는 같은 상태다.",
    },
    {
      key: "c5",
      question: "상태 코드 503을 받았다. 알맞은 해석은?",
      choices: [
        "주소를 잘못 적었으므로 고쳐서 보낸다.",
        "로그인이 필요하다.",
        "서버가 잠시 답할 수 없으므로 시간을 두고 다시 보낸다.",
        "이미 처리되었으므로 다시 보내지 않는다.",
      ],
      answer: 2,
      explanation: "5xx는 서버 쪽의 문제이고 503은 잠시 멈춘 상태다. 주소가 틀리면 404, 로그인이 필요하면 401이다. 바로 여러 번 보내면 서버의 부담이 더 커진다.",
    },
  ],
  references: [
    { title: "MDN · HTTP 요청 메서드", url: "https://developer.mozilla.org/ko/docs/Web/HTTP/Reference/Methods", note: "메서드마다의 뜻과 안전·멱등 성질" },
    { title: "MDN · HTTP 상태 코드", url: "https://developer.mozilla.org/ko/docs/Web/HTTP/Reference/Status", note: "코드별 의미 찾아보기" },
    { title: "MDN · Fetch 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/API/Fetch_API/Using_Fetch", note: "요청 옵션과 응답 읽기" },
  ],
});
