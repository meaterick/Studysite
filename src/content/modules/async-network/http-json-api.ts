import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/http-json-api";

export default defineLesson({
  id: "http-json-api",
  title: "HTTP 요청과 JSON",
  tier: "core",
  requires: ["promises-async-await", "browser-request-render"],
  goal: "하려는 작업에 맞는 메서드를 선택해 서버에 요청을 보내고, 상태 코드로 성공 여부를 확인한 뒤, 응답의 JSON 데이터를 읽는다.",
  why: "주문 버튼을 두 번 눌렀더니 같은 주문이 두 개 접수되었다. 반면 상품 목록은 몇 번을 다시 열어도 아무것도 바뀌지 않는다. 페이지가 서버에 보내는 요청에는 종류가 있고, 여러 번 보내도 안전한지는 종류에 따라 다르다. 이 차이를 모르면 주문이 중복되거나, 실패한 요청을 성공으로 처리하는 페이지를 만들 수 있다.",
  body: md`
### 요청과 응답의 구성

웹 페이지가 서버에 저장된 데이터를 읽거나 바꾸려면, 브라우저가 서버에 요청을 보내고 서버가 응답해야 한다. 이때 주고받는 내용의 순서와 형식을 정한 규칙이 **HTTP(HyperText Transfer Protocol)**다. 요청과 응답은 모두 첫 줄, 헤더, 본문의 순서로 구성된다.

- **첫 줄**: 요청에서는 요청의 종류와 주소를, 응답에서는 처리한 결과를 나타낸다.
- **헤더(header)**: 본문 앞에 붙는 \`이름: 값\` 형식의 정보다. 본문이 어떤 형식인지 등을 알린다.
- **본문(body)**: 요청과 응답이 전달하는 실제 데이터다. 헤더와 본문 사이에는 빈 줄이 하나 있다.

다음은 할 일 하나를 추가하는 요청이다. \`←\` 뒤의 내용은 설명이며 실제 요청에는 없다.

\`\`\`text
POST /api/todos HTTP/1.1            ← 첫 줄: 요청의 종류, 주소, HTTP의 버전
Content-Type: application/json      ← 헤더: 본문의 형식은 JSON이다
                                    ← 빈 줄: 헤더가 끝났다
{"title":"장보기"}                   ← 본문: 추가할 할 일
\`\`\`

서버는 할 일을 저장하고 다음과 같이 응답한다.

\`\`\`text
HTTP/1.1 201 Created                ← 첫 줄: 처리한 결과. 201은 새로 만들었다는 뜻이다
Location: /api/todos/4              ← 헤더: 새로 만든 할 일의 주소
Content-Type: application/json      ← 헤더: 본문의 형식은 JSON이다
                                    ← 빈 줄: 헤더가 끝났다
{"id":4,"title":"장보기","done":false}   ← 본문: 서버가 저장한 할 일
\`\`\`

두 본문은 모두 JSON이다. **JSON(JavaScript object notation)**은 객체와 배열을 문자열로 표현하는 형식이며, 속성 이름과 문자열을 큰따옴표로 감싼다. HTTP의 본문으로는 JavaScript 객체를 직접 보낼 수 없다. 그래서 보낼 때는 객체를 JSON 문자열로 바꾸고, 받은 뒤에는 문자열을 다시 객체로 바꾼다.

주소에서 \`/api/todos\`처럼 \`/\`로 시작해 서버 안의 대상을 가리키는 부분을 **경로(path)**라 한다. 이 레슨에서 \`/api/todos\`는 할 일 목록 전체를, \`/api/todos/4\`는 \`id\`가 4인 할 일 하나를 가리킨다. 이처럼 다른 프로그램의 기능이나 데이터를 사용하도록 정해 둔 주소, 함수, 형식을 **API(application programming interface)**라 한다. 위의 두 주소와 JSON 형식은 할 일 서버의 API에 속한다.

### 메서드: 요청의 종류

서버는 주소만 보고는 할 일을 조회하려는지 삭제하려는지 구분할 수 없다. 그래서 요청의 첫 줄 맨 앞에 \`GET\`, \`POST\`처럼 요청의 종류를 나타내는 이름을 쓴다. 이 이름을 **메서드(method)**라 한다. JavaScript에서 객체에 속한 함수도 메서드라 하지만, HTTP의 메서드와는 다른 개념이다.

다음 표는 메서드마다 서버가 하는 일과, 같은 요청을 여러 번 보냈을 때의 결과를 비교한다.

| 메서드 | 서버가 하는 일 | 요청의 본문 | 같은 요청을 여러 번 보내면 |
| --- | --- | --- | --- |
| \`GET\` | 데이터를 조회한다 | 없다 | 서버의 데이터가 바뀌지 않는다 |
| \`POST\` | 새 데이터를 추가한다 | 있다 | **보낸 횟수만큼 추가될 수 있다** |
| \`PUT\` | 기존 데이터 전체를 보낸 내용으로 교체한다 | 있다 | 한 번 보냈을 때와 같다 |
| \`PATCH\` | 기존 데이터의 일부만 변경한다 | 있다 | 변경하는 내용에 따라 다르다 |
| \`DELETE\` | 데이터를 삭제한다 | 보통 없다 | 삭제된 상태 그대로이다 |

같은 요청을 여러 번 보내도 서버의 데이터가 한 번 보냈을 때와 같은 상태가 되는 성질을 **멱등성(idempotency)**이라 한다. 표의 요청에 적용하면 다음과 같다.

- \`DELETE /api/todos/2\`를 두 번 보내도 \`id\`가 2인 할 일이 없다는 상태는 같다. 멱등성이 있다.
- \`POST /api/todos\`를 두 번 보내면 할 일이 두 개 추가된다. 멱등성이 없다.
- \`PATCH\`는 내용에 따라 다르다. "완료로 바꾼다"는 여러 번 보내도 결과가 같지만, "수량을 1 늘린다"는 보낼 때마다 결과가 달라진다.

응답을 받지 못했을 때 같은 요청을 다시 보내도 되는지는 멱등성으로 판단한다. 멱등성이 있으면 다시 보내도 데이터가 중복되지 않는다.

\`GET\` 요청이 데이터를 삭제하거나 변경하게 만들면 안 된다. 검색 엔진과 브라우저는 사용자가 누르지 않은 링크도 \`GET\` 요청으로 미리 열 수 있다. 이때 데이터가 삭제될 수 있다.

### 상태 코드: 처리한 결과

응답의 첫 줄에 있는 \`201\`처럼, 서버가 요청을 처리한 결과를 나타내는 세 자리 숫자를 **상태 코드(status code)**라 한다. 첫째 자리가 결과의 종류를 나타낸다. 표의 2xx는 200부터 299까지를 줄여 쓴 것이다.

| 범위 | 뜻 | 자주 보는 코드 |
| --- | --- | --- |
| 2xx | 요청이 성공했다 | 200 성공, 201 새로 만들었음, 204 성공했으며 본문이 없음 |
| 3xx | 다른 주소를 요청하거나, 브라우저가 앞서 저장한 사본을 사용해야 한다 | 301 주소가 바뀜, 304 저장한 사본을 그대로 사용 |
| 4xx | **요청**에 문제가 있다 | 400 요청의 내용이 잘못됨, 401 로그인 필요, 403 권한 없음, 404 찾을 수 없음, 429 요청이 너무 많음 |
| 5xx | **서버**에 문제가 있다 | 500 서버 내부의 오류, 503 일시적으로 처리할 수 없음 |

4xx 응답을 받고 같은 요청을 그대로 다시 보내면 대개 같은 응답이 온다. 주소나 내용을 고치거나, 로그인한 뒤에 보내야 한다. 다만 429와 5xx는 시간이 지나면 해결될 수 있으므로 잠시 뒤에 다시 보낸다.

### fetch로 요청 보내기

JavaScript 코드에서 HTTP 요청을 보낼 때는 브라우저가 제공하는 함수 **\`fetch(주소, 옵션)\`**을 호출한다. \`fetch\`는 응답이 도착하면 이행되는 Promise를 반환하므로 앞에 \`await\`를 붙인다. 옵션을 생략하면 \`GET\` 요청을 보낸다. 다른 메서드를 쓰려면 옵션 객체의 \`method\`, \`headers\`, \`body\` 속성에 메서드, 헤더, 본문을 지정한다.

이 사이트의 실습 코드는 인터넷에 연결하지 않는다. \`fetch\`로 보낸 요청은 브라우저 안에서 실행되는 연습용 서버가 처리한다. 이 서버의 \`/api/todos\`에는 할 일 세 개가 저장되어 있다.

아래 코드는 할 일 목록을 조회한 뒤 새 할 일을 추가한다. \`response\`는 \`await fetch(…)\`로 받은 응답 객체를 저장한 변수다. 코드에 처음 나오는 표기의 뜻은 다음과 같다.

| 표기 | 뜻 |
| --- | --- |
| \`response.status\` | 응답의 상태 코드 |
| \`response.ok\` | 상태 코드가 200~299이면 \`true\`, 아니면 \`false\` |
| \`response.headers.get("이름")\` | 응답에서 그 이름의 헤더가 나타내는 값 |
| \`response.json()\` | 본문을 모두 받은 뒤 JSON을 JavaScript 값으로 바꾸는 메서드. Promise를 반환한다 |
| \`JSON.stringify(값)\` | JavaScript 값을 JSON 문자열로 바꾸는 함수 |

\`\`\`js-run
const response = await fetch("/api/todos");
console.log(response.status, response.ok, response.headers.get("Content-Type"));

const todos = await response.json();            // 본문의 JSON을 배열로 바꾼다
console.log(todos.map((todo) => todo.title));

const created = await fetch("/api/todos", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "청소하기" }),   // 객체를 JSON 문자열로 바꾼다
});
console.log(created.status, await created.json());
\`\`\`

\`\`\`output
200 true application/json; charset=utf-8
["장보기", "운동하기", "책 읽기"]
201 { id: 4, title: "청소하기", done: false }
\`\`\`

- 첫째 줄: 조회에 성공했으므로 상태 코드는 200이고 \`ok\`는 \`true\`다. \`application/json\`은 본문의 형식이 JSON이라는 뜻이고, \`charset=utf-8\`은 문자를 UTF-8 방식으로 저장했다는 뜻이다.
- 둘째 줄: \`response.json()\`으로 얻은 배열에서 \`map\`으로 제목만 추출한 결과다.
- 셋째 줄: 새로 만들었으므로 상태 코드는 201이다. 본문에는 서버가 \`id\`에 4를 지정해 저장한 할 일이 있다.

\`fetch\`를 사용할 때는 다음 세 가지에 주의한다.

1. 응답 하나를 읽는 데 \`await\`를 두 번 쓴다. \`await fetch(…)\`는 상태 코드와 헤더가 도착할 때까지 기다린다. \`await response.json()\`은 본문을 모두 받을 때까지 기다린다.
2. \`body\`에 객체를 그대로 지정하면 \`"[object Object]"\`라는 문자열이 전송된다. \`JSON.stringify\`로 바꾼 문자열을 지정하고, \`Content-Type\` 헤더로 본문의 형식이 JSON임을 알린다.
3. 본문은 **한 번만** 읽을 수 있다. 같은 응답에서 \`json()\`을 다시 호출하면 \`TypeError\`가 발생한다. 204 응답에는 본문이 없으므로 \`json()\`을 호출하면 오류가 발생한다.

:::warn 흔한 오해: fetch는 404나 500이면 오류를 던진다
응답이 도착하기만 하면 \`fetch\`의 Promise는 상태 코드와 관계없이 **이행**된다. 거부되는 것은 연결이 끊긴 경우처럼 응답을 받지 못했을 때다. 그래서 응답을 받은 뒤 \`response.ok\`를 반드시 확인하고, 거짓이면 오류를 직접 발생시킨다.

\`\`\`js
const response = await fetch("/api/todos/99");
if (!response.ok) throw new Error(\`요청 실패: \${response.status}\`);
\`\`\`

\`!response.ok\`는 "성공이 아니면"이라는 뜻이다. \`throw\`는 오류를 발생시키는 문법이다. \`throw\`가 실행되면 그 아래 줄은 실행되지 않고 \`catch\`로 이동한다.
:::

### 주소에 값 넣기

\`GET\` 요청에는 본문이 없으므로 검색어나 쪽 번호 같은 값은 주소에 넣는다. 주소에서 물음표(\`?\`) 뒤에 \`이름=값\` 형식으로 붙인 부분을 **쿼리 문자열(query string)**이라 한다. 항목이 여러 개이면 \`&\`로 구분한다. 예를 들어 \`/api/search?q=cup&page=2\`는 \`q\`가 \`cup\`이고 \`page\`가 \`2\`라는 뜻이다.

값에 \`&\`가 들어 있으면 서버가 항목을 잘못 나눈다. 검색어 "빵 & 우유"를 그대로 이어 붙이면, 서버는 \`q\`의 값을 \`&\` 앞의 "빵 "까지만 읽는다. \`&\` 뒤의 " 우유"는 다른 항목의 이름으로 읽는다. 그래서 문자열을 직접 이어 붙이지 않고 다음 두 가지를 사용한다.

- \`URLSearchParams\`: 이름과 값으로 쿼리 문자열을 만드는 객체다. \`&\`처럼 주소에서 특별한 뜻이 있는 문자와 한글을 \`%26\`처럼 \`%\`로 시작하는 표기로 바꾸고, 공백은 \`+\`로 바꾼다.
- \`encodeURIComponent(값)\`: 경로에 넣을 값 하나를 \`%\`로 시작하는 표기로 바꾸는 함수다. 공백도 \`%20\`으로 바꾼다.

\`\`\`js-run
const params = new URLSearchParams({ q: "빵 & 우유", page: 2 });
console.log(\`/api/search?\${params}\`);
console.log(\`/api/users/\${encodeURIComponent("a/b")}\`);
\`\`\`

\`\`\`output
/api/search?q=%EB%B9%B5+%26+%EC%9A%B0%EC%9C%A0&page=2
/api/users/a%2Fb
\`\`\`

첫째 줄에서 \`%26\`은 \`&\`를, \`+\`는 공백을, \`%EB%B9%B5\`는 "빵"을 바꾼 결과다. 둘째 줄의 \`%2F\`는 \`/\`를 바꾼 결과다. 바꾸지 않으면 서버가 값에 들어 있는 \`/\`를 경로를 나누는 기호로 읽는다.

\`URLSearchParams\`에는 항목을 추가하고 읽는 메서드가 있다. \`new URLSearchParams("q=cup&page=2")\`처럼 쿼리 문자열을 전달하면 그 항목이 들어 있는 객체를 만든다. 다음 표에서 \`params\`는 이렇게 만든 객체다.

| 표기 | 하는 일 |
| --- | --- |
| \`params.append("tag", "할인")\` | 항목을 끝에 추가한다. 이름이 같은 항목이 있어도 지우지 않는다 |
| \`params.get("q")\` | 이름이 \`q\`인 첫째 항목의 값을 문자열로 반환한다. 없으면 \`null\`을 반환한다 |
| \`params.getAll("tag")\` | 이름이 \`tag\`인 항목의 값을 모두 배열로 반환한다. 없으면 빈 배열을 반환한다 |
| \`params.toString()\` | 쿼리 문자열을 반환한다. 맨 앞의 물음표는 붙이지 않는다 |
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "연습용 서버에는 `id`가 1, 2, 3인 할 일이 있습니다. 다음 코드는 없는 할 일을 조회하고, 할 일 하나를 삭제한 뒤, 남은 목록을 조회합니다. `await (await fetch(…)).json()`은 응답을 기다린 다음 이어서 본문을 읽는 표기입니다. 출력되는 세 줄을 작성하십시오.",
      code: js`
const missing = await fetch("/api/todos/99");
console.log(missing.ok, missing.status);

const removed = await fetch("/api/todos/2", { method: "DELETE" });
console.log(removed.status);

const left = await (await fetch("/api/todos")).json();
console.log(left.length);
`,
      expected: "false 404\n204\n2",
      explanation: "`id`가 99인 할 일은 없으므로 서버는 404로 응답한다. 응답이 도착했으므로 `fetch`는 오류를 발생시키지 않고, 첫째 줄에 `ok`의 값 `false`와 404가 출력된다. 삭제에 성공하면 이 서버는 본문이 없는 204로 응답하므로 둘째 줄은 204다. 세 개 가운데 하나를 삭제했으므로 마지막 줄의 배열 길이는 2다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "온라인 상점의 페이지가 주문을 추가하는 요청 `POST /api/orders`를 보냈는데 10초 동안 응답이 없다. 페이지가 같은 요청을 자동으로 다시 보내면 어떤 문제가 생길 수 있는지 이유와 함께 쓰고, 같은 주문이 두 번 추가되지 않게 하는 방법을 두 가지 설명하라.",
      answer: md`
응답이 없다고 해서 서버가 요청을 처리하지 않았다고 판단할 수는 없다. 서버가 주문을 추가한 뒤 응답을 보내는 도중에 연결이 끊겼을 수 있다. \`POST\`에는 멱등성이 없으므로 같은 요청을 다시 보내면 주문이 두 개 추가될 수 있다.

- **요청 번호로 구별한다.** 주문마다 고유한 번호를 미리 만들어 요청과 함께 보낸다. 서버는 이미 처리한 번호이면 주문을 새로 추가하지 않고, 앞서 추가한 주문을 응답으로 보낸다.
- **확인한 뒤에 보낸다.** 자동으로 다시 보내지 않고, 먼저 \`GET\` 요청으로 방금 보낸 주문이 있는지 확인한다. 요청을 보내는 동안에는 버튼을 비활성화하여 사용자가 두 번 누르지 못하게 한다.
`,
      keyPoints: [
        "응답이 없어도 서버에서는 주문이 처리되었을 수 있다고 설명했다.",
        "`POST`에는 멱등성이 없어 다시 보내면 주문이 두 번 추가될 수 있다고 썼다.",
        "요청마다 고유한 번호를 붙여 서버가 중복을 구별하는 방법을 썼다.",
        "주문이 있는지 확인한 뒤에 보내거나, 보내는 동안 버튼을 비활성화하는 방법을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const res = await fetch(\"/api/todos/99\");`를 실행했더니 서버가 상태 코드 404로 응답했다. 그다음에 일어나는 일은?",
      choices: [
        "오류가 발생해 `catch`로 이동한다.",
        "`res`가 `null`이 되어, `res.json()`을 호출하면 `TypeError`가 발생한다.",
        "다음 줄이 실행되며, `res.ok`의 값은 `false`다.",
        "`fetch`가 같은 요청을 자동으로 다시 보낸다.",
      ],
      answer: 2,
      explanation: "응답이 도착했으므로 `fetch`의 Promise는 상태 코드와 관계없이 이행되고 다음 줄이 실행된다. 404는 200~299에 속하지 않으므로 `res.ok`는 `false`다. 오류가 발생해 `catch`로 이동하는 것은 연결이 끊겨 응답을 받지 못했을 때다. `res`에는 `null`이 아니라 응답 객체가 저장된다. `fetch`에는 요청을 자동으로 다시 보내는 기능이 없다.",
    },
    {
      key: "c2",
      question: "`id`가 2인 할 일의 제목은 그대로 두고 완료 여부만 바꾸려 한다. 알맞은 요청은?",
      choices: [
        "`PATCH /api/todos/2`",
        "`GET /api/todos/2?done=true`",
        "`POST /api/todos`",
        "`DELETE /api/todos/2`",
      ],
      answer: 0,
      explanation: "`PATCH`는 기존 데이터의 일부만 변경하는 메서드이고, `/api/todos/2`는 변경할 할 일을 가리킨다. `GET`은 조회에만 쓰며 서버의 데이터를 변경하지 않아야 한다. `POST /api/todos`는 새 할 일을 추가하고, `DELETE /api/todos/2`는 할 일을 삭제한다.",
    },
    {
      key: "c3",
      question: "할 일을 추가하려고 `fetch`의 옵션에 `method: \"POST\"`와 `body: { title: \"장보기\" }`를 지정했더니 서버가 상태 코드 400으로 응답했다. 원인은?",
      choices: [
        "`POST` 요청에는 본문을 넣을 수 없다.",
        "본문에 한글이 들어 있어 전송하지 못했다.",
        "서버에 문제가 생겨 요청을 처리하지 못했다.",
        "객체가 `\"[object Object]\"`라는 문자열로 바뀌어 전송되었다.",
      ],
      answer: 3,
      explanation: "`body`에는 문자열을 지정해야 한다. 객체를 그대로 지정하면 `\"[object Object]\"`로 바뀌어 전송되므로 서버가 제목을 읽을 수 없다. `JSON.stringify`로 바꾼 문자열을 `body`에 지정하고 `Content-Type` 헤더도 지정하면 해결된다. `POST` 요청에는 본문을 넣을 수 있고, 한글도 전송할 수 있다. 400은 서버의 문제가 아니라 요청의 내용이 잘못되었다는 뜻이다.",
    },
    {
      key: "c4",
      question: "응답을 받지 못했을 때 자동으로 다시 보내면 가장 위험한 요청은?",
      choices: [
        "`GET /api/orders`",
        "`POST /api/orders`",
        "`DELETE /api/orders/7`",
        "`PUT /api/orders/7`",
      ],
      answer: 1,
      explanation: "`POST`에는 멱등성이 없어 보낼 때마다 새 주문이 추가될 수 있다. `GET`은 데이터를 변경하지 않는다. `PUT`은 같은 내용으로 다시 교체하므로 결과가 같다. `DELETE`를 두 번 보내면 두 번째 응답은 404일 수 있지만, 주문이 삭제된 상태는 같다.",
    },
    {
      key: "c5",
      question: "요청을 보냈더니 서버가 상태 코드 503으로 응답했다. 알맞은 해석은?",
      choices: [
        "주소가 잘못되었으므로 고쳐서 보낸다.",
        "로그인하지 않았으므로 로그인한 뒤에 보낸다.",
        "서버가 일시적으로 처리할 수 없으므로 시간을 두고 다시 보낸다.",
        "서버가 이미 처리했으므로 다시 보내지 않는다.",
      ],
      answer: 2,
      explanation: "5xx는 서버에 문제가 있다는 뜻이고, 503은 서버가 일시적으로 요청을 처리할 수 없는 상태를 나타낸다. 시간이 지나면 해결될 수 있으므로 간격을 두고 다시 보낸다. 간격 없이 여러 번 보내면 서버의 부담이 더 커진다. 주소가 잘못되었으면 404, 로그인이 필요하면 401, 이미 처리했다면 2xx로 응답한다.",
    },
  ],
  references: [
    { title: "MDN · HTTP 요청 메서드", url: "https://developer.mozilla.org/ko/docs/Web/HTTP/Reference/Methods", note: "메서드의 뜻과 멱등성 여부" },
    { title: "MDN · HTTP 상태 코드", url: "https://developer.mozilla.org/ko/docs/Web/HTTP/Reference/Status", note: "상태 코드마다의 뜻" },
    { title: "MDN · Fetch 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/API/Fetch_API/Using_Fetch", note: "요청 옵션을 지정하고 응답을 읽는 방법" },
  ],
});
