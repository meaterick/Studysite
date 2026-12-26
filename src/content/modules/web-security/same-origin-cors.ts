import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/same-origin-cors";

export default defineLesson({
  id: "same-origin-cors",
  title: "출처와 CORS",
  tier: "core",
  requires: ["http-json-api", "fetch-loading-errors"],
  goal: "두 주소가 같은 출처인지 판정하고, 브라우저가 다른 출처의 응답을 제한하는 과정과 서버가 읽기를 허용하는 방법을 설명한다.",
  why: "주소창에 입력하면 정상으로 표시되는 데이터를 JavaScript의 fetch로 요청하면 \"blocked by CORS policy\"라는 오류가 나기도 한다. 서버는 응답을 보냈지만 브라우저가 그 응답을 JavaScript 코드에 전달하지 않은 경우다. 이 규칙을 알아야 오류의 원인을 찾고, 서버를 안전하게 설정할 수 있다.",
  body: md`
### 다른 사이트의 응답을 읽을 수 있을 때 생기는 문제

페이지에 포함된 JavaScript 코드를 **스크립트(script)**라 한다. 브라우저는 페이지를 열면 그 페이지의 스크립트를 실행한다. 사용자가 은행 사이트 \`https://bank.example\`에 로그인한 상태에서 다른 사이트 \`https://quiz.example\`을 열었고, 이 사이트의 스크립트가 다음 코드를 실행한다고 가정한다.

\`\`\`js
const response = await fetch("https://bank.example/accounts", { credentials: "include" });
\`\`\`

\`fetch\`는 주소로 요청을 보내고 응답을 받는 함수다([[lesson:http-json-api]]). \`credentials: "include"\`는 은행 사이트가 브라우저에 저장한 쿠키를 요청에 포함하라는 설정이다. 쿠키에 로그인한 사용자를 구분하는 값이 들어 있으면([[lesson:cookies-sessions]]), 은행 서버는 이 요청을 로그인한 사용자가 보낸 것으로 판단하고 계좌 목록을 응답할 수 있다. \`quiz.example\`의 스크립트가 이 응답을 읽을 수 있다면, 사이트를 만든 사람이 방문자의 계좌 목록을 수집할 수 있다.

그래서 브라우저는 **스크립트가 다른 사이트의 응답을 읽지 못하게 제한한다.** 이 규칙을 **같은 출처 정책(same-origin policy)**이라 한다.

### 출처: 프로토콜, 도메인, 포트

브라우저는 페이지와 요청한 주소의 **출처(origin)**를 비교해, 스크립트가 응답을 읽어도 되는지 판정한다. 출처는 주소에 있는 세 가지 정보를 합한 것이다.

| 정보 | \`https://shop.example:8443/cart\`에서의 값 | 뜻 |
| --- | --- | --- |
| **프로토콜(protocol)** | \`https\` | 브라우저와 서버가 데이터를 주고받는 규칙 |
| **도메인(domain)** | \`shop.example\` | 서버를 구분하는 이름 |
| **포트(port)** | \`8443\` | 서버 컴퓨터 한 대에서 실행되는 여러 프로그램을 구분하는 번호. 생략하면 \`http\`는 80, \`https\`는 443이다 |

세 가지가 모두 같으면 **같은 출처(same-origin)**, 하나라도 다르면 **다른 출처(cross-origin)**다. 도메인 뒤에 오는 경로(\`/cart\`)와 \`?page=2\` 같은 값은 출처에 포함되지 않는다.

JavaScript에서 \`new URL(주소).origin\`은 주소에서 출처에 해당하는 부분만 문자열로 구한다. 다음 코드의 \`same(a, b)\`는 두 주소의 출처를 비교해 같으면 \`true\`, 다르면 \`false\`를 반환하는 함수다. \`https://shop.example/cart\`와 다섯 개 주소를 차례로 비교한다.

\`\`\`js-run
const page = "https://shop.example/cart";
const same = (a, b) => new URL(a).origin === new URL(b).origin;

for (const url of [
  "https://shop.example/api/orders?page=2",
  "http://shop.example/cart",
  "https://api.shop.example/orders",
  "https://shop.example:8443/cart",
  "https://shop.example:443/",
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

| 줄 | 결과 | 이유 |
| ---: | --- | --- |
| 1 | 같은 출처 | 경로와 \`?page=2\`만 다르다. 둘 다 출처에 포함되지 않는다 |
| 2 | 다른 출처 | 프로토콜이 \`http\`다 |
| 3 | 다른 출처 | 도메인이 \`api.shop.example\`이다. 뒷부분이 같아도 도메인 전체가 같아야 한다 |
| 4 | 다른 출처 | 포트가 8443이다 |
| 5 | 같은 출처 | 443은 \`https\`에서 생략했을 때의 포트이므로 생략한 주소와 같다 |

### 제한하는 동작과 제한하지 않는 동작

같은 출처 정책은 다른 출처와의 모든 통신을 금지하지 않는다.

| 다른 출처를 대상으로 하는 동작 | 결과 |
| --- | --- |
| 스크립트가 \`fetch\`로 받은 응답의 내용을 읽는다 | 제한된다 |
| \`<img>\` 태그로 이미지를 표시한다 | 가능하다 |
| 링크를 눌러 이동한다 | 가능하다 |
| \`<form>\` 태그의 폼을 제출한다 | 가능하다 |

제한하는 것은 응답을 **읽는** 동작이고, 요청을 **보내는** 동작이 아니다. 응답을 읽지 않고 요청을 보내기만 해서 피해를 주는 공격이 따로 있으며, 방어하는 방법은 [[lesson:csrf-safe-requests]]에서 다룬다.

### 서버가 읽기를 허용하는 방법: CORS

날씨 정보처럼 누구나 사용하도록 공개한 데이터는 다른 출처의 스크립트도 읽을 수 있어야 한다. 서버가 이를 허용한다고 응답에 표시하는 규칙이 **CORS(cross-origin resource sharing, 교차 출처 리소스 공유)**다. 표시에는 **헤더(header)**를 사용한다. 헤더는 요청과 응답의 본문 앞에 붙는 \`이름: 값\` 형식의 정보다.

\`https://shop.example\`의 스크립트가 \`https://api.example/weather\`를 \`fetch\`로 요청하는 과정은 다음과 같다.

1. 브라우저가 요청에 \`Origin\` 헤더를 추가한다. 값은 요청을 보낸 페이지의 출처다.
2. 서버가 응답에 \`Access-Control-Allow-Origin\` 헤더를 추가한다. 값은 읽기를 허용하는 출처다. \`*\`로 적으면 모든 출처에 허용한다는 뜻이다.
3. 브라우저가 두 값을 비교한다. 허용된 출처이면 응답을 스크립트에 전달한다. 헤더가 없거나 값이 다르면 응답을 전달하지 않고, \`fetch\`는 \`TypeError\`라는 오류로 끝난다.

\`\`\`text
요청   GET https://api.example/weather
       Origin: https://shop.example

응답   200 OK
       Access-Control-Allow-Origin: https://shop.example
\`\`\`

3단계에서 오류가 나면 스크립트는 응답의 본문은 물론이고, 처리 결과를 나타내는 번호인 상태 코드(200, 404 등)도 알 수 없다. 자세한 이유는 개발자 도구의 콘솔에만 표시된다.

### 사전 요청: 서버의 허용 여부를 먼저 확인하는 요청

데이터를 삭제하는 요청은 응답을 읽지 못하게 제한하는 것만으로 부족하다. 요청이 서버에 도착하면 데이터는 이미 삭제되기 때문이다. 그래서 브라우저는 일부 요청을 보내기 전에, 그 요청을 허용하는지 서버에 확인하는 요청을 먼저 보낸다. 이 요청을 **사전 요청(preflight request)**이라 한다. 브라우저가 자동으로 보내므로 스크립트에 작성하지 않는다.

| 구분 | 해당하는 요청 | 사전 요청 |
| --- | --- | --- |
| **단순 요청(simple request)** | 메서드가 \`GET\`, \`HEAD\`, \`POST\`이고, 본문이 없거나 폼과 같은 형식인 요청 | 보내지 않는다 |
| 그 밖의 요청 | 메서드가 \`PUT\`, \`PATCH\`, \`DELETE\`인 요청, 본문이 JSON인 요청, 별도의 헤더를 추가한 요청 | 먼저 보낸다 |

**메서드(method)**는 \`GET\`(조회)이나 \`DELETE\`(삭제)처럼 요청의 종류를 나타내는 이름이다. 단순 요청은 폼이나 링크로도 보낼 수 있는 요청이므로, \`fetch\`로 보낼 때도 미리 확인하지 않는다. \`https://shop.example\`의 스크립트가 \`https://api.example\` 서버에 주문 7번을 삭제하는 요청을 보내면 다음 순서로 진행된다.

\`\`\`text
① 사전 요청       OPTIONS /orders/7
                  Origin: https://shop.example
                  Access-Control-Request-Method: DELETE

② 서버의 응답     204
                  Access-Control-Allow-Origin: https://shop.example
                  Access-Control-Allow-Methods: GET, POST, DELETE
                  Access-Control-Allow-Headers: Content-Type

③ 본 요청         DELETE /orders/7
\`\`\`

①은 "\`https://shop.example\`에서 \`DELETE\` 요청을 보내도 되는가"를 확인하는 요청이고, \`OPTIONS\`는 확인에 사용하는 메서드다. ②에서 서버는 허용하는 출처, 메서드, 헤더를 응답한다. \`Content-Type\`은 본문의 형식을 나타내는 헤더이며, JSON 본문을 보내려면 서버가 이 헤더를 허용해야 한다. 상태 코드 204는 본문이 없는 성공 응답이다. ③은 스크립트가 원래 보내려던 요청이며 **본 요청**이라 한다. 브라우저는 ②의 내용이 본 요청을 허용할 때만 ③을 보낸다. 허용하지 않으면 ③은 서버로 전송되지 않는다.

[[diagram:web-cors]]

### 쿠키를 함께 보내는 요청

따로 설정하지 않으면 다른 출처로 보내는 \`fetch\` 요청에는 쿠키가 포함되지 않는다. 쿠키를 포함하고 응답도 읽으려면 다음 세 조건을 모두 만족해야 한다.

1. 스크립트가 \`fetch(url, { credentials: "include" })\`로 요청한다.
2. 서버가 \`Access-Control-Allow-Credentials: true\` 헤더를 응답한다.
3. 서버가 \`Access-Control-Allow-Origin\`에 \`*\`가 아닌 **정확한 출처**를 적는다.

세 번째 조건이 있는 이유는 쿠키를 포함한 요청의 응답에 로그인한 사용자의 개인 정보가 들어 있을 수 있기 때문이다. 모든 출처에 허용하는 \`*\`와 함께 사용하면 브라우저가 응답을 전달하지 않는다. 또 쿠키에 \`SameSite=Lax\`를 지정했으면, 다른 사이트에서 시작된 \`fetch\` 요청에는 세 조건을 만족해도 쿠키가 포함되지 않는다.

:::warn 흔한 오해: CORS는 허가받지 않은 사람이 서버를 사용하지 못하게 한다
CORS는 **다른 사이트의 스크립트가 응답을 읽을 수 있는지**를 정하는 규칙이고, 이 규칙을 적용하는 것은 브라우저다. 명령으로 요청을 보내는 프로그램인 \`curl\`이나 다른 서버는 CORS를 확인하지 않는다. 단순 요청은 허용하는 헤더가 없어도 서버에 도착해 처리된다. 정해진 사용자만 사용해야 하는 기능은 서버에서 로그인과 권한을 검사해야 한다.
:::

### CORS 오류의 원인을 찾는 순서

1. 개발자 도구(F12)의 콘솔 탭에서 오류 문장을 읽고, 어떤 헤더가 없거나 값이 다른지 확인한다.
2. 네트워크(Network) 탭에서 \`OPTIONS\` 요청이 있는지, 그 응답에 허용하는 헤더가 있는지 확인한다.
3. 서버의 설정을 수정한다. 직접 운영하는 서버이면 허용 목록에 페이지의 출처를 추가한다. 다른 회사의 서버이면, 직접 운영하는 서버가 데이터를 대신 요청해 받은 뒤 페이지에 전달하게 한다. 서버에서 다른 서버로 보내는 요청에는 CORS가 적용되지 않는다.

\`fetch\`에 \`mode: "no-cors"\`를 지정하면 오류는 나지 않지만, 응답의 내용이 비어 있어 데이터를 읽을 수 없다. 브라우저의 보안 기능을 끄는 확장 프로그램은 그 프로그램을 설치한 컴퓨터에만 적용되므로 다른 사용자에게는 오류가 그대로 발생한다.
`,
  experiment: {
    title: "요청과 서버의 응답에 따른 브라우저의 판정",
    diagram: "web-cors",
    instructions: md`
1. 처음 상태(다른 출처, GET, \`Access-Control-Allow-Origin\` 없음)에서 본 요청이 서버에 도착하는지, 스크립트가 응답을 읽을 수 있는지 각각 확인하십시오.
2. \`Access-Control-Allow-Origin\`을 \`*\`로 변경하고, 읽기 결과가 어떻게 달라지는지 확인하십시오.
3. 요청을 \`DELETE\`로 변경하고, 사전 요청에서 메서드가 허용되지 않을 때 본 요청이 전송되는지 확인하십시오.
4. ‘쿠키를 함께 보내는가’를 ‘예’로 변경한 뒤, 스크립트가 응답을 읽을 수 있을 때까지 서버의 헤더를 변경하십시오.
`,
    expected: md`
- 허용하는 헤더가 없어도 GET 요청은 서버에 도착한다. 스크립트가 응답을 읽지 못할 뿐이다.
- DELETE 요청은 사전 요청에서 허용되지 않으면 서버로 전송되지 않는다.
- 쿠키를 함께 보낼 때는 \`*\`로 허용되지 않는다. 이 페이지의 출처와 \`Allow-Credentials: true\`가 모두 있어야 응답을 읽을 수 있다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "서버가 요청의 출처를 허용할지 판정하는 함수 두 개입니다. `startsWith`는 문자열이 주어진 문자열로 시작하는지, 배열의 `includes`는 배열에 같은 값이 있는지 확인해 `true`나 `false`를 반환합니다. 출력되는 두 줄을 입력하십시오.",
      code: js`
const allowed = ["https://shop.example"];
const loose = (origin) => origin.startsWith("https://shop.example");
const strict = (origin) => allowed.includes(origin);

const evil = "https://shop.example.evil.com";
console.log(loose(evil), strict(evil));
console.log(loose("http://shop.example"), strict("https://shop.example"));
`,
      expected: "true false\nfalse true",
      explanation: "`loose`는 앞부분만 비교하므로 `https://shop.example.evil.com`을 허용한다. 이 주소의 도메인은 `shop.example`이 아니라 `shop.example.evil.com`이고, 다른 사람이 운영하는 사이트일 수 있다. `strict`는 허용 목록에 전체가 똑같은 출처가 있는지 비교하므로 허용하지 않는다. 둘째 줄의 `http://shop.example`은 프로토콜이 달라 앞부분도 일치하지 않는다. `https://shop.example`은 허용 목록에 있는 출처와 같으므로 `strict`가 `true`를 반환한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "CORS 오류를 해결하려고 서버의 응답에 `Access-Control-Allow-Origin: *`를 추가했다. 이 서버가 제공하는 데이터가 (가) 공개한 날씨 정보인 경우와 (나) 로그인한 사용자의 주문 내역인 경우로 나누어, 이 해결 방법이 적절한지와 그 이유를 쓰라.",
      answer: md`
**(가) 적절하다.** 누구나 읽어도 되는 데이터이고, 쿠키로 사용자를 구분하지 않는다. 어느 출처의 스크립트가 읽어도 피해가 없다.

**(나) 적절하지 않다.** 로그인한 사용자를 구분하려면 요청에 쿠키를 포함해야 하는데, 쿠키를 포함한 요청에는 \`*\`를 사용할 수 없으므로 오류가 그대로 발생한다. 요청의 \`Origin\` 값을 확인하지 않고 그대로 응답에 적으면서 \`Allow-Credentials: true\`를 추가하면 오류는 없어진다. 그러나 모든 사이트의 스크립트가 로그인한 사용자의 주문 내역을 읽을 수 있게 된다. 서비스에 필요한 출처만 적은 허용 목록을 두고, 요청의 출처가 목록에 있는 값과 전체가 같을 때만 그 출처를 응답해야 한다. 요청한 사용자가 주문의 주인인지는 CORS와 별개로 서버가 검사한다.
`,
      keyPoints: [
        "공개한 데이터에는 `*`가 적절하다고 썼다.",
        "쿠키를 포함한 요청에는 `*`를 사용할 수 없다고 썼다.",
        "요청의 Origin을 확인하지 않고 그대로 응답하면 모든 사이트가 읽을 수 있다고 썼다.",
        "허용 목록에 있는 출처와 전체가 같은지 비교한다고 썼다.",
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
      explanation: "경로는 출처에 포함되지 않으므로 넷째 주소는 같은 출처다. 첫째는 프로토콜이 `http`이고, 둘째는 도메인이 `www.shop.example`이며, 셋째는 포트가 8080이라 다른 출처다.",
    },
    {
      key: "c2",
      question: "읽기를 허용하는 헤더를 응답하지 않는 다른 출처의 서버에 `fetch`로 GET 요청을 보냈다. 일어나는 일은?",
      choices: [
        "서버는 요청을 받아 응답하지만 스크립트가 응답을 읽지 못한다.",
        "브라우저가 요청을 보내지 않는다.",
        "서버가 상태 코드 403을 응답하고 스크립트가 그 값을 읽는다.",
        "응답의 본문만 비어 있고 상태 코드는 읽을 수 있다.",
      ],
      answer: 0,
      explanation: "본문이 없는 GET은 단순 요청이므로 사전 요청 없이 바로 전송된다. 브라우저는 응답을 받은 뒤 허용하는 헤더가 없음을 확인하고 `fetch`를 오류로 끝낸다. 이때 상태 코드도 스크립트에 전달하지 않는다. 요청이 전송되지 않는 것은 사전 요청에서 허용되지 않은 경우다.",
    },
    {
      key: "c3",
      question: "브라우저가 사전 요청(`OPTIONS`)을 먼저 보내는 동작은?",
      choices: [
        "다른 출처의 이미지를 `<img>`로 표시하기",
        "다른 출처에 `fetch`로 GET 요청 보내기",
        "다른 출처에 `fetch`로 JSON 본문의 POST 요청 보내기",
        "같은 출처에 `fetch`로 DELETE 요청 보내기",
      ],
      answer: 2,
      explanation: "JSON은 폼으로 보낼 수 없는 형식이므로 단순 요청이 아니다. 그래서 브라우저가 사전 요청을 먼저 보낸다. 본문이 없는 GET과 이미지 요청은 단순 요청이다. 같은 출처로 보내는 요청에는 메서드와 관계없이 CORS가 적용되지 않는다.",
    },
    {
      key: "c4",
      question: "`https://app.example`의 페이지에서 `https://api.example`로 쿠키를 포함한 요청을 보내고 응답을 읽으려 한다. 서버가 응답해야 하는 헤더는? (보기에서는 앞의 `Access-Control-`을 생략했다.)",
      choices: [
        "`Allow-Origin: *` 하나",
        "`Allow-Origin: https://app.example`과 `Allow-Credentials: true`",
        "`Allow-Origin: *`와 `Allow-Credentials: true`",
        "`Allow-Credentials: true` 하나",
      ],
      answer: 1,
      explanation: "쿠키를 포함한 요청에는 정확한 출처를 적은 `Allow-Origin`과 `Allow-Credentials: true`가 모두 필요하다. `*`를 `Allow-Credentials: true`와 함께 사용하면 브라우저가 응답을 전달하지 않는다. 하나만 있어도 조건을 만족하지 못한다.",
    },
    {
      key: "c5",
      question: "다른 회사의 서버가 우리 페이지의 출처를 허용하지 않아 데이터를 읽을 수 없다. 적절한 해결 방법은?",
      choices: [
        "`fetch`에 `mode: \"no-cors\"`를 넣는다.",
        "사용자에게 브라우저의 보안 기능을 끄도록 안내한다.",
        "`fetch`에 Origin 헤더를 직접 적는다.",
        "우리 서버가 데이터를 대신 요청해 받은 뒤 페이지에 전달한다.",
      ],
      answer: 3,
      explanation: "CORS는 브라우저가 적용하는 규칙이므로 서버에서 다른 서버로 보내는 요청에는 적용되지 않는다. `no-cors`를 지정하면 오류는 나지 않지만 응답의 내용을 읽을 수 없다. `Origin` 헤더는 브라우저가 정하며 스크립트가 변경할 수 없다. 보안 기능을 끄면 사용자가 다른 사이트의 공격에 노출된다.",
    },
  ],
  references: [
    { title: "MDN · 교차 출처 리소스 공유 (CORS)", url: "https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/CORS", note: "단순 요청과 사전 요청의 조건" },
    { title: "MDN · 동일 출처 정책", url: "https://developer.mozilla.org/ko/docs/Web/Security/Same-origin_policy", note: "출처의 정의와 허용되는 접근" },
  ],
});
