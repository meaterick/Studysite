import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/csrf-safe-requests";

export default defineLesson({
  id: "csrf-safe-requests",
  title: "요청 위조 막기(CSRF)와 권한 확인",
  tier: "core",
  requires: ["cookies-sessions", "same-origin-cors"],
  goal: "다른 사이트가 사용자의 쿠키를 빌려 요청을 보내는 과정을 설명하고, 서버에서 출처와 권한을 확인해 막는다.",
  why: "이벤트 페이지의 버튼을 눌렀을 뿐인데 로그인해 둔 다른 사이트에서 비밀번호가 바뀐다. 서버가 보기에는 로그인한 사용자가 보낸 요청이기 때문이다.",
  body: md`
### 쿠키는 누가 시킨 요청인지 말해 주지 않는다

브라우저는 요청을 보낼 때 그 사이트의 쿠키를 싣는다. **어느 페이지가 요청을 시켰는지**는 가리지 않았다. 그래서 다른 사이트에 숨긴 폼이 은행에 요청을 보내면 로그인 쿠키가 함께 갔다. 이것이 CSRF(교차 사이트 요청 위조)다.

공격자는 응답을 읽지 못한다([[lesson:same-origin-cors]]). 읽을 필요가 없다. 송금이나 비밀번호 변경은 **요청이 도착하는 것**으로 끝난다.

### 첫째 층: \`SameSite\`

쿠키에 \`SameSite\`를 적으면 다른 사이트가 시킨 요청에 싣지 않는다.

| 값 | 다른 사이트에서 온 요청 | 쓰는 곳 |
| --- | --- | --- |
| \`Strict\` | 어떤 것에도 싣지 않는다. 링크를 눌러 들어와도 로그아웃된 것처럼 보인다 | 관리자 화면 |
| \`Lax\` | 링크를 눌러 이동하는 GET에만 싣는다 | 대부분의 로그인 |
| \`None\` | 모두 싣는다. \`Secure\`가 필요하다 | 다른 사이트에 끼워 넣는 위젯 |

[[diagram:web-cookie-samesite]]

\`Lax\`를 쓰면 **GET으로는 아무것도 바꾸지 않아야** 한다. \`GET /orders/7/delete\`로 지우게 만들면 링크 하나로 지워진다. 미리 읽기 기능이나 검색 로봇이 주소를 열어 보는 것만으로도 실행된다.

### 둘째 층: 출처 확인

브라우저는 바꾸는 요청에 \`Origin\` 헤더를 붙이고 스크립트가 고칠 수 없게 한다. 서버는 이 값이 **내 사이트의 출처인지** 확인한다. 최근 브라우저는 \`Sec-Fetch-Site: same-origin | same-site | cross-site | none\`도 보낸다.

\`\`\`js-run
const MINE = "https://shop.example";
const isSafe = (method) => ["GET", "HEAD", "OPTIONS"].includes(method);
const accept = ({ method, origin }) => isSafe(method) || origin === MINE;

console.log(accept({ method: "GET", origin: undefined }));                 // 링크로 들어온 요청
console.log(accept({ method: "POST", origin: "https://shop.example" }));   // 우리 화면의 폼
console.log(accept({ method: "POST", origin: "https://event.example" }));  // 다른 사이트의 폼
\`\`\`

\`\`\`output
true
true
false
\`\`\`

세션마다 다른 무작위 값(CSRF 토큰)을 폼에 숨겨 두고 함께 확인하는 방법도 있다. 다른 사이트는 우리 화면을 읽을 수 없어 이 값을 모른다. Django, Rails 같은 도구에 들어 있다.

### 셋째: 이 사람이 해도 되는 일인가

로그인했다는 것(**인증**)과 이 자료를 다룰 수 있다는 것(**인가**)은 다르다. 주문 번호를 바꾸어 \`GET /orders/1042\`를 보냈을 때 남의 주문이 보이면, 로그인 검사가 있어도 구멍이다. 실제 사고에서 가장 흔한 원인이다.

- 자료를 찾을 때 **주인까지 조건에 넣는다.** \`orders.find((o) => o.id === id && o.userId === user.id)\`.
- 화면에서 버튼을 숨기는 것은 안내일 뿐이다. 주소를 직접 치면 요청이 간다. **서버가 요청마다** 확인한다.
- 요청에 담긴 \`userId\`, \`role\`, \`price\`를 믿지 않는다. 사용자는 세션에서, 값은 데이터베이스에서 읽는다.
- 받은 객체를 그대로 저장하지 않고 **바꿀 수 있는 칸만** 고른다. \`{ name, role: "admin" }\`을 통째로 넣으면 스스로 관리자가 된다.

:::warn 흔한 오해: https를 쓰면 이런 공격이 막힌다
https는 오가는 길에서 엿보거나 고치는 것을 막는다. CSRF와 권한 문제는 **정상적인 연결로 도착한 요청**이라 https와 관계가 없다.
:::

### 답할 때

로그인하지 않았으면 401, 로그인했지만 허락되지 않으면 403이다. 남의 자료는 **있다는 것 자체**가 정보가 될 수 있어 404로 답하기도 한다. 오류에는 사용자가 할 일을 적고, 데이터베이스의 오류나 파일 경로는 기록에만 남긴다.
`,
  experiment: {
    title: "SameSite에 따라 쿠키가 실리는 요청",
    diagram: "web-cookie-samesite",
    instructions: md`
1. \`Lax\`에서 "다른 사이트의 폼 POST"와 "다른 사이트의 링크"를 비교합니다.
2. \`Strict\`로 바꾸고 링크로 들어온 사용자에게 어떤 화면이 보일지 예상하십시오.
3. \`None\`에서 \`Secure\`를 없애 봅니다.
`,
    expected: md`
- \`Lax\`는 폼 POST를 막고 링크로 이동하는 GET은 허락한다. 그래서 GET으로 자료를 바꾸면 막지 못한다.
- \`Strict\`는 링크로 들어와도 쿠키가 없어 로그인하지 않은 화면이 보인다.
- \`None\`은 \`Secure\`가 없으면 쿠키가 저장되지 않는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "사용자가 보낸 값으로 프로필을 고칩니다. 출력되는 두 줄을 적으십시오.",
      code: js`
const user = { id: 7, name: "민지", role: "user" };
const body = { name: "밍지", role: "admin" };

const careless = { ...user, ...body };
const { name } = body;
const careful = { ...user, name };

console.log(careless.name, careless.role);
console.log(careful.name, careful.role);
`,
      expected: "밍지 admin\n밍지 user",
      explanation: "받은 객체를 통째로 펼치면 화면에 없던 `role`까지 바뀐다. 바꿀 수 있는 칸만 꺼내 넣는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "쇼핑몰의 주문 취소가 `GET /orders/cancel?id=1042`로 만들어져 있고, 서버는 로그인했는지만 확인한다. 문제를 두 가지 찾아 각각 공격 방법과 고치는 방법을 쓰라.",
      answer: md`
**GET으로 자료를 바꾼다.** 공격자가 자기 페이지에 \`<a href="https://shop.example/orders/cancel?id=1042">쿠폰 받기</a>\`를 두면, 누른 사람의 쿠키가 실려 취소된다. \`SameSite=Lax\`도 링크로 이동하는 GET은 막지 않는다. \`POST\`나 \`DELETE\`로 바꾸고 \`Origin\`을 확인한다.

**주문의 주인을 확인하지 않는다.** 로그인한 사람이 id를 1043으로 바꾸어 보내면 남의 주문이 취소된다. 주문을 찾을 때 세션의 사용자 번호를 조건에 함께 넣고, 없으면 404를 답한다.
`,
      keyPoints: [
        "링크 하나로 취소되는 과정을 썼다.",
        "GET을 다른 메서드로 바꾼다고 썼다.",
        "`id`를 바꾸어 남의 주문을 취소할 수 있다고 썼다.",
        "주인을 조건에 넣어 찾는다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "CSRF 공격자가 하지 못하는 것은?",
      choices: [
        "사용자의 브라우저에서 요청을 보내게 하기",
        "보낸 요청의 응답 읽기",
        "사용자의 쿠키가 실린 요청 보내게 하기",
        "숨긴 폼을 자기 페이지에 넣기",
      ],
      answer: 1,
      explanation: "같은 출처 정책이 응답을 읽지 못하게 막는다. 그래도 송금처럼 요청이 도착하는 것으로 끝나는 일은 이루어진다. 읽지 못한다고 안전한 것이 아니다.",
    },
    {
      key: "c2",
      question: "`SameSite=Lax`인 로그인 쿠키가 실리는 것은?",
      choices: [
        "다른 사이트에 끼워 넣은 그림 요청",
        "다른 사이트의 숨긴 폼이 보낸 POST",
        "다른 사이트의 스크립트가 보낸 `fetch`",
        "다른 사이트의 링크를 눌러 들어온 GET",
      ],
      answer: 3,
      explanation: "Lax는 주소창이 바뀌는 GET 이동만 허락한다. 그래서 메일의 링크로 들어와도 로그인이 유지된다. 이 때문에 GET으로 자료를 바꾸면 안 된다.",
    },
    {
      key: "c3",
      question: "관리자가 아닌 사용자에게 삭제 버튼을 숨겼다. 충분한가?",
      choices: [
        "아니다. 서버가 요청마다 권한을 확인해야 한다.",
        "그렇다. 버튼이 없으면 요청을 보낼 수 없다.",
        "그렇다. https라면 주소를 알 수 없다.",
        "아니다. 버튼을 회색으로 바꾸어야 한다.",
      ],
      answer: 0,
      explanation: "요청은 화면의 버튼 없이도 누구나 만들어 보낼 수 있다. 숨기는 것은 헷갈리지 않게 하는 안내다.",
    },
    {
      key: "c4",
      question: "주문 조회에서 남의 주문이 보이지 않게 하는 코드는?",
      choices: [
        "`orders.find((o) => o.id === id && o.userId === body.userId)`",
        "`orders.find((o) => o.id === id)`",
        "`orders.find((o) => o.id === id && o.userId === session.userId)`",
        "`orders[id]`",
      ],
      answer: 2,
      explanation: "주인은 서버가 가진 세션에서 읽는다. 요청의 본문에 적힌 `userId`는 보낸 사람이 마음대로 적을 수 있다.",
    },
    {
      key: "c5",
      question: "프로필 수정에서 `Object.assign(user, body)`로 저장한다. 문제는?",
      choices: [
        "이름이 두 번 저장된다.",
        "`body`에 `role` 같은 칸을 넣어 권한을 바꿀 수 있다.",
        "한글 이름이 깨진다.",
        "저장한 뒤 화면이 바뀌지 않는다.",
      ],
      answer: 1,
      explanation: "화면에 없는 칸도 요청에는 넣을 수 있다. 바꿀 수 있는 칸을 정해 두고 그것만 꺼내 쓴다.",
    },
  ],
  references: [
    { title: "OWASP · Cross-Site Request Forgery Prevention (영문)", url: "https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html", note: "출처 확인과 토큰(영문)" },
    { title: "OWASP Top 10 · Broken Access Control (영문)", url: "https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/", note: "권한 확인이 빠진 사고의 유형(영문)" },
    { title: "MDN · CSRF (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF", note: "공격의 과정과 막는 방법(영문)" },
  ],
});
