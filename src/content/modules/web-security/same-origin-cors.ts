import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/same-origin-cors";

export default defineLesson({
  id: "same-origin-cors",
  title: "출처와 CORS",
  tier: "core",
  requires: ["http-json-api", "fetch-loading-errors"],
  goal: "두 주소가 같은 출처인지 판정하고, 브라우저가 다른 출처의 응답을 막는 과정과 서버가 허락하는 방법을 설명한다.",
  why: "주소창에 넣으면 보이는 자료가 fetch로는 \"blocked by CORS policy\"라며 막힌다. 서버는 답을 보냈는데 브라우저가 건네주지 않은 것이다.",
  body: md`
### 같은 출처 정책

**출처**는 주소에서 \`프로토콜 + 도메인 + 포트\` 세 가지다. 하나라도 다르면 다른 출처다.

\`\`\`js-run
const page = "https://shop.example/cart";
const same = (a, b) => new URL(a).origin === new URL(b).origin;

for (const url of [
  "https://shop.example/api/orders?page=2",   // 경로만 다르다
  "http://shop.example/cart",                 // 프로토콜이 다르다
  "https://api.shop.example/orders",          // 하위 도메인이 다르다
  "https://shop.example:8443/cart",           // 포트가 다르다
  "https://shop.example:443/",                // https의 기본 포트다
]) {
  console.log(same(page, url), url);
}
\`\`\`

\`\`\`output
true https://shop.example/api/orders?page=2
false http://shop.example/cart
false https://api.shop.example/orders
false https://shop.example:8443/cart
true https://shop.example:443/
\`\`\`

브라우저는 스크립트가 **다른 출처의 응답을 읽지 못하게** 막는다. 이 규칙이 없으면, 아무 사이트나 열었을 때 그 사이트의 스크립트가 로그인된 메일이나 은행의 화면을 대신 불러와 읽을 수 있다.

막는 것은 **읽기**다. 그림을 보여 주고, 링크를 열고, 폼을 보내는 일은 다른 출처로도 된다. 그래서 요청을 **보내는 것** 자체를 이용한 공격은 따로 막아야 한다([[lesson:csrf-safe-requests]]).

### 서버가 허락하는 방법: CORS

공개한 API처럼 다른 출처에 읽기를 허락할 때, 서버가 응답 헤더로 알린다.

\`\`\`text
요청   GET https://api.example/weather
       Origin: https://shop.example          ← 브라우저가 붙인다

응답   200 OK
       Access-Control-Allow-Origin: https://shop.example
\`\`\`

브라우저는 허락하는 헤더가 있으면 응답을 스크립트에 주고, 없으면 \`fetch\`가 \`TypeError\`로 실패한다. 상태 코드조차 알려 주지 않는다.

### 사전 요청

폼으로도 보낼 수 있는 단순한 요청은 바로 보낸다. \`GET\`과 \`HEAD\`, 그리고 폼과 같은 형식의 \`POST\`다. 그 밖의 요청(\`PUT\`, \`PATCH\`, \`DELETE\`, JSON 본문, 직접 붙인 헤더)은 **먼저 물어본다.**

\`\`\`text
① OPTIONS /orders/7                                 ← 브라우저가 스스로 보낸다
   Origin: https://shop.example
   Access-Control-Request-Method: DELETE
② 204, Access-Control-Allow-Origin: https://shop.example
        Access-Control-Allow-Methods: GET, POST, DELETE
        Access-Control-Allow-Headers: Content-Type
③ DELETE /orders/7                                  ← 허락했을 때만 보낸다
\`\`\`

[[diagram:web-cors]]

### 쿠키를 함께 보낼 때

다른 출처로 보내는 \`fetch\`에는 쿠키가 실리지 않는다. 실으려면 \`fetch(url, { credentials: "include" })\`로 부르고, 서버도 \`Access-Control-Allow-Credentials: true\`를 답해야 한다. 이때 \`Access-Control-Allow-Origin\`에 \`*\`를 쓸 수 없고 **정확한 출처**를 적어야 한다.

:::warn 흔한 오해: CORS는 서버를 지켜 준다
CORS는 다른 사이트의 **스크립트가 응답을 읽는 것**을 정하는 규칙이고, 지키는 쪽은 브라우저다. \`curl\`이나 다른 서버는 CORS를 보지 않는다. 단순한 요청은 허락이 없어도 **서버에 도착해 실행된다.** 아무나 부르면 안 되는 API는 로그인과 권한을 확인해야 한다.
:::

### 오류를 만났을 때

1. 콘솔의 글에서 어떤 헤더가 없다고 하는지 읽는다.
2. Network 탭에서 \`OPTIONS\`가 있는지, 응답 헤더에 허락이 있는지 본다.
3. **서버를 고친다.** 내 서버면 내 출처를 허락 목록에 넣는다. 남의 서버면 내 서버가 대신 받아 와 전한다. 서버끼리는 CORS가 없다.

\`mode: "no-cors"\`를 넣으면 오류는 사라지지만 응답이 비어 읽을 수 없다. 브라우저의 보안을 끄는 확장 기능은 내 컴퓨터에서만 되는 것처럼 보이게 할 뿐이다.
`,
  experiment: {
    title: "요청과 허락에 따른 브라우저의 판정",
    diagram: "web-cors",
    instructions: md`
1. 처음 상태(다른 출처, GET, 허락 없음)에서 요청이 서버에 도착하는지 확인합니다.
2. \`Access-Control-Allow-Origin\`을 \`*\`로 바꾸어 읽을 수 있게 만듭니다.
3. 요청을 \`DELETE\`로 바꾸고, 사전 요청이 메서드를 허락하지 않으면 무엇이 달라지는지 봅니다.
4. 쿠키를 함께 보내도록 바꾸고, 읽을 수 있을 때까지 서버의 헤더를 고칩니다.
`,
    expected: md`
- 허락이 없는 GET도 서버에 도착한다. 스크립트가 응답을 읽지 못할 뿐이다.
- DELETE는 사전 요청에서 거절되면 본 요청이 나가지 않는다.
- 쿠키를 함께 보낼 때는 \`*\`로는 안 되고, 이 페이지의 출처와 \`Allow-Credentials: true\`가 모두 있어야 한다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 두 줄을 적으십시오.",
      code: js`
const allowed = ["https://shop.example"];
const loose = (origin) => origin.startsWith("https://shop.example");
const strict = (origin) => allowed.includes(origin);

const evil = "https://shop.example.evil.com";
console.log(loose(evil), strict(evil));
console.log(loose("http://shop.example"), strict("https://shop.example"));
`,
      expected: "true false\nfalse true",
      explanation: "앞부분만 비교하면 `shop.example.evil.com`처럼 뒤에 이어 붙인 도메인을 허락한다. 허락 목록과 통째로 같은지 비교해야 한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "동료가 \"CORS 오류가 나서 서버에 `Access-Control-Allow-Origin: *`를 넣어 고쳤다\"고 한다. 이 API가 (가) 공개 날씨 정보인 경우와 (나) 로그인한 사용자의 주문 내역인 경우로 나누어, 괜찮은지와 까닭을 쓰라.",
      answer: md`
**(가) 괜찮다.** 누가 읽어도 되는 자료이고 쿠키로 사람을 구별하지 않는다. 어느 출처의 스크립트가 읽어도 피해가 없다.

**(나) 알맞지 않다.** 쿠키를 함께 보내는 요청에는 \`*\`가 통하지 않으므로 동작하지도 않는다. 받은 \`Origin\`을 그대로 돌려주고 \`Allow-Credentials: true\`를 붙이면 동작은 하지만, 아무 사이트나 로그인한 사람의 주문 내역을 읽을 수 있게 된다. 내 서비스의 출처만 적은 목록과 통째로 비교해, 있을 때만 그 출처를 답한다. 주문의 주인이 맞는지는 CORS와 별개로 서버가 확인한다.
`,
      keyPoints: [
        "공개 자료에는 `*`가 괜찮다고 썼다.",
        "쿠키를 함께 보내면 `*`가 통하지 않는다고 썼다.",
        "받은 Origin을 그대로 돌려주면 위험하다고 썼다.",
        "허락 목록과 비교한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`https://shop.example/cart`와 같은 출처인 것은?",
      choices: [
        "`http://shop.example/cart`",
        "`https://www.shop.example/cart`",
        "`https://shop.example:8080/cart`",
        "`https://shop.example/admin/users`",
      ],
      answer: 3,
      explanation: "경로는 출처에 들어가지 않는다. 프로토콜, 도메인(하위 도메인 포함), 포트 가운데 하나라도 다르면 다른 출처다.",
    },
    {
      key: "c2",
      question: "허락하는 헤더가 없는 다른 출처에 `fetch`로 GET을 보냈다. 일어나는 일은?",
      choices: [
        "서버는 요청을 받아 답하지만 스크립트가 응답을 읽지 못한다.",
        "브라우저가 요청을 아예 보내지 않는다.",
        "서버가 403을 답하고 스크립트가 그것을 읽는다.",
        "응답의 본문만 비어 있고 상태 코드는 읽을 수 있다.",
      ],
      answer: 0,
      explanation: "단순한 요청은 먼저 묻지 않고 보낸다. 브라우저가 응답을 받은 뒤 허락이 없음을 보고 `fetch`를 실패시킨다. 상태 코드도 알려 주지 않는다. 보내지 않는 것은 사전 요청에서 거절된 경우다.",
    },
    {
      key: "c3",
      question: "사전 요청(`OPTIONS`)이 먼저 나가는 것은?",
      choices: [
        "다른 출처의 그림을 `img`로 보여 주기",
        "다른 출처에 `fetch`로 GET 보내기",
        "다른 출처에 `fetch`로 JSON을 POST하기",
        "같은 출처에 `fetch`로 DELETE 보내기",
      ],
      answer: 2,
      explanation: "JSON 본문은 폼으로 만들 수 없는 형식이라 먼저 묻는다. 단순한 GET과 그림은 묻지 않는다. 같은 출처에는 메서드와 관계없이 CORS가 적용되지 않는다.",
    },
    {
      key: "c4",
      question: "우리 화면(`https://app.example`)에서 우리 API(`https://api.example`)를 쿠키와 함께 부르려 한다. 서버가 답할 헤더는?",
      choices: [
        "`Allow-Origin: *` 하나",
        "`Allow-Origin: https://app.example`과 `Allow-Credentials: true`",
        "`Allow-Origin: *`와 `Allow-Credentials: true`",
        "`Allow-Credentials: true` 하나",
      ],
      answer: 1,
      explanation: "쿠키를 함께 보낼 때는 정확한 출처와 `Allow-Credentials`가 모두 필요하다. `*`와 함께 쓰면 브라우저가 거절한다.",
    },
    {
      key: "c5",
      question: "다른 회사의 API가 우리 출처를 허락하지 않는다. 알맞은 해결은?",
      choices: [
        "`fetch`에 `mode: \"no-cors\"`를 넣는다.",
        "사용자에게 브라우저의 보안을 끄도록 안내한다.",
        "`fetch`에 Origin 헤더를 직접 적는다.",
        "우리 서버가 대신 받아 와 화면에 전한다.",
      ],
      answer: 3,
      explanation: "서버끼리는 CORS가 없다. `no-cors`는 오류만 없앨 뿐 응답을 읽을 수 없고, Origin은 스크립트가 바꿀 수 없는 헤더다.",
    },
  ],
  references: [
    { title: "MDN · 교차 출처 리소스 공유 (CORS)", url: "https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/CORS", note: "단순 요청과 사전 요청의 조건" },
    { title: "MDN · 동일 출처 정책", url: "https://developer.mozilla.org/ko/docs/Web/Security/Same-origin_policy", note: "출처의 정의와 허용되는 접근" },
  ],
});
