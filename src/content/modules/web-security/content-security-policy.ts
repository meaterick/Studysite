import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/content-security-policy";

export default defineLesson({
  id: "content-security-policy",
  title: "보안 헤더와 CSP",
  tier: "supplement",
  requires: ["xss-escaping", "same-origin-cors"],
  goal: "서버가 보낸 보안 정책을 읽어 어떤 스크립트가 실행되고 어떤 스크립트가 차단되는지 판정하고, 운영 중인 사이트에 정책을 적용하는 순서를 설명한다.",
  why: "댓글에 섞여 들어온 공격자의 스크립트를 막으려면, 사용자가 입력한 내용을 표시하는 모든 곳에서 이스케이프해야 한다. 페이지가 많은 사이트에서는 한 곳을 빠뜨리기 쉽다. 실행해도 되는 스크립트를 서버가 브라우저에 미리 알려 두면, 빠뜨린 곳이 있어도 공격자의 스크립트가 실행되는 것을 막을 수 있다.",
  body: md`
### 실행해도 되는 스크립트를 브라우저에 알린다

이스케이프를 빠뜨린 페이지에 공격자의 스크립트가 들어가면 브라우저는 그 스크립트를 실행한다. 어느 스크립트가 운영자의 것이고 어느 것이 공격자의 것인지 구별할 정보가 없기 때문이다. 서버는 응답 헤더로 이 정보를 알릴 수 있다.

**CSP(content security policy, 콘텐츠 보안 정책)**는 페이지에서 실행하거나 불러올 수 있는 스크립트와 파일의 출처를 서버가 제한하는 규칙이다. 서버가 \`Content-Security-Policy\` 헤더에 정책을 넣어 응답하면, 브라우저는 정책에 맞지 않는 스크립트와 파일을 차단한다. 가장 짧은 예는 다음과 같다.

\`\`\`text
Content-Security-Policy: script-src 'self' https://cdn.example
\`\`\`

\`script-src\`처럼 무엇을 제한할지 정하는 이름을 **지시어(directive)**라 한다. 지시어 뒤에는 허용할 출처를 공백으로 구분해 나열한다. 이 정책은 페이지와 같은 출처의 스크립트 파일, 그리고 \`https://cdn.example\`의 스크립트 파일만 실행하라는 뜻이다.

허용할 출처는 다음 값으로 나타낸다. \`'self'\`와 \`'none'\`은 작은따옴표까지 써야 한다.

| 값 | 허용하는 범위 |
| --- | --- |
| \`'self'\` | 이 페이지와 같은 출처 |
| \`https://cdn.example\` | 그 출처 |
| \`*\` | 모든 사이트 |
| \`'none'\` | 아무것도 허용하지 않는다 |

### 여러 지시어가 있는 정책을 읽는다

지시어가 여러 개이면 세미콜론(\`;\`)으로 구분한다. 아래는 읽기 쉽게 줄을 나누어 표시한 정책이다. 실제 헤더는 한 줄이다.

\`\`\`text
Content-Security-Policy:
  default-src 'self';
  script-src 'self' https://cdn.example;
  img-src *;
  object-src 'none';
  base-uri 'none';
  frame-ancestors 'none'
\`\`\`

지시어마다 제한하는 대상은 다음과 같다.

| 지시어 | 제한하는 대상 |
| --- | --- |
| \`script-src\` | 스크립트 |
| \`style-src\` | CSS |
| \`img-src\` | 이미지 |
| \`connect-src\` | \`fetch\`로 요청을 보낼 주소 |
| \`frame-src\` | 이 페이지 안에 \`<iframe>\` 태그로 표시할 다른 페이지 |
| \`object-src\` | \`<object>\` 태그로 불러오는 파일 |
| \`default-src\` | 이름이 \`-src\`로 끝나는 지시어 가운데 정책에 없는 것 |
| \`base-uri\` | 상대 주소(\`app.js\`처럼 앞부분을 생략한 주소)의 기준을 바꾸는 \`<base>\` 태그의 주소 |
| \`frame-ancestors\` | 이 페이지를 \`<iframe>\`으로 표시할 수 있는 다른 사이트 |

\`script-src\`가 정책에 있으면 스크립트에는 \`script-src\`만 적용하고 \`default-src\`는 적용하지 않는다. \`base-uri\`와 \`frame-ancestors\`는 \`default-src\`로 대신할 수 없으므로 필요하면 따로 지정한다.

위의 정책을 \`https://shop.example\`의 페이지에 적용한 결과는 다음과 같다.

| 페이지에서 하려는 일 | 판정에 사용하는 값 | 결과 |
| --- | --- | --- |
| \`https://shop.example/app.js\` 실행 | \`script-src\`의 \`'self'\` | 허용 |
| \`https://cdn.example/lib.js\` 실행 | \`script-src\`의 \`https://cdn.example\` | 허용 |
| \`https://evil.example/x.js\` 실행 | \`script-src\`에 맞는 값이 없다 | 차단 |
| \`https://photo.example/a.png\` 표시 | \`img-src\`의 \`*\` | 허용 |
| \`https://api.example\`로 \`fetch\` | \`connect-src\`가 없어 \`default-src\`의 \`'self'\`를 적용한다 | 차단 |

### HTML에 직접 쓴 스크립트는 따로 허용해야 한다

파일로 불러오지 않고 HTML 안에 직접 쓴 스크립트를 **인라인 스크립트(inline script)**라 한다. \`<script>\` 태그 안에 쓴 코드, \`onclick="…"\` 같은 이벤트 속성의 코드, \`javascript:\`로 시작하는 주소가 여기에 속한다.

정책에 \`script-src\`나 \`default-src\`가 있으면 인라인 스크립트는 모두 차단된다. \`'self'\`나 \`*\`가 있어도 마찬가지이다. XSS로 들어온 코드는 대부분 인라인 스크립트이므로, 이스케이프를 빠뜨린 곳이 있어도 실행되지 않는다.

운영자가 작성한 인라인 스크립트가 꼭 필요하면 다음 방법으로 그 스크립트만 허용한다.

**nonce**(논스)는 서버가 응답마다 새로 만드는 무작위 값이다. 서버는 같은 값을 헤더와 \`<script>\` 태그에 넣고, 브라우저는 두 값이 같은 스크립트만 실행한다. 아래에서 운영자가 작성한 첫째 스크립트는 실행되고, 공격자가 댓글로 넣은 둘째 스크립트는 차단된다.

\`\`\`text
Content-Security-Policy: script-src 'nonce-R4nd0m'
\`\`\`

\`\`\`html
<script nonce="R4nd0m">startShop();</script>
<script>sendToAttacker();</script>
\`\`\`

공격자는 댓글을 등록할 때 다음 응답의 nonce를 알 수 없으므로 태그에 맞는 값을 넣지 못한다. 응답마다 값을 바꾸지 않으면 공격자가 페이지를 열어 값을 확인한 뒤 사용할 수 있다.

**해시(hash)**로 허용할 수도 있다. 해시는 내용을 정해진 방법으로 계산해 얻은 길이가 일정한 값이며, 내용이 조금만 달라도 값이 바뀐다. 스크립트 내용의 해시를 \`script-src 'sha256-…'\`처럼 지정하면 내용이 똑같은 스크립트만 실행된다. \`sha256\`은 해시를 계산하는 방법의 이름이다. 내용이 바뀌지 않는 짧은 스크립트에 사용한다.

\`'unsafe-inline'\`은 인라인 스크립트를 모두 허용하는 값이다. **공격자의 인라인 스크립트도 실행되므로 CSP의 효과가 거의 없어진다.** 다만 같은 지시어에 nonce가 있으면 브라우저는 \`'unsafe-inline'\`을 무시하고 nonce로 판정한다.

:::warn 흔한 오해: CSP를 적용했으니 이스케이프하지 않아도 된다
CSP는 스크립트의 실행을 막지만, 공격자가 넣은 HTML이 화면에 표시되는 것은 막지 않는다. 공격자는 스크립트 없이도 가짜 로그인 폼을 표시하거나 링크의 주소를 바꿀 수 있다. 이스케이프를 먼저 하고, 빠뜨린 곳에 대비해 CSP를 함께 사용한다.
:::

### 함께 사용하는 보안 헤더

CSP 외에도 브라우저의 동작을 제한하는 응답 헤더가 있다. 표에서 헤더마다 막는 일을 확인한다.

| 헤더 | 브라우저의 동작 |
| --- | --- |
| \`Strict-Transport-Security: max-age=31536000\` | 지정한 시간(초 단위, 365일) 동안 이 사이트에 https로만 접속한다 |
| \`X-Content-Type-Options: nosniff\` | 서버가 알린 파일 형식을 그대로 따른다. 이미지로 알린 파일을 스크립트로 실행하지 않는다 |
| \`Referrer-Policy: strict-origin-when-cross-origin\` | 다른 출처로 요청을 보낼 때 현재 주소의 출처만 알리고, 경로와 쿼리 문자열은 보내지 않는다 |
| \`Permissions-Policy: camera=()\` | 이 페이지에서 카메라를 사용할 수 없게 한다 |

CSP의 \`frame-ancestors 'none'\`은 **클릭재킹(clickjacking)**을 막는다. 클릭재킹은 다른 사이트가 이 페이지를 자기 페이지 위에 투명하게 겹쳐 표시해, 사용자가 모르는 사이에 이 페이지의 버튼을 누르게 하는 공격이다.

### 운영 중인 사이트에 적용하는 순서

이미 운영 중인 사이트에 정책을 바로 적용하면, 정책에 넣지 않은 광고나 글꼴이 차단되어 화면이 제대로 표시되지 않을 수 있다. 그래서 다음 순서로 적용한다.

1. 정책을 \`Content-Security-Policy-Report-Only\` 헤더로 보낸다. 브라우저는 아무것도 차단하지 않는다. 대신 정책에 맞지 않는 항목을 개발자 도구의 콘솔에 표시하고, 정책에 지정한 주소로 보고한다.
2. 보고를 확인해 필요한 출처를 정책에 추가하고, 인라인 스크립트는 파일로 옮기거나 nonce를 붙인다.
3. 필요한 항목이 더 보고되지 않으면 헤더의 이름을 \`Content-Security-Policy\`로 바꾼다. 이때부터 실제로 차단된다.

### 다른 사이트의 스크립트를 사용할 때

**라이브러리(library)**는 다른 프로그램에서 불러와 쓰도록 만들어 둔 코드이다. 다른 사이트의 라이브러리도 내 페이지에서 실행되면 내가 작성한 스크립트와 권한이 같다. 화면의 내용을 읽고 바꾸며, 로그인한 사용자의 쿠키로 요청을 보낼 수 있다. 그래서 다음을 지킨다.

- 되도록 파일을 내 서버에 저장해 사용한다.
- 다른 사이트의 주소를 사용하면 \`<script>\` 태그에 \`integrity="sha384-…"\`를 지정한다. 이 값은 파일 내용의 해시이다. 받은 파일의 해시가 이 값과 다르면 브라우저가 실행하지 않는다. 브라우저가 다른 출처의 파일을 검사할 수 있도록 \`crossorigin="anonymous"\`도 함께 지정한다.
- 라이브러리를 설치하는 프로그램인 npm을 사용하면 \`npm audit\` 명령으로 확인한다. 설치한 라이브러리 가운데 보안 결함이 이미 알려진 것을 찾아 표시하는 명령이다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "CSP 정책의 문자열을 지시어별로 나누어 `rules` 객체에 저장하고, 지시어에 적용되는 값을 `sourcesFor`로 찾습니다. `const [name, ...sources]`는 배열의 첫 원소를 `name`에, 나머지 원소를 배열 `sources`에 저장합니다. `Object.fromEntries`는 `[이름, 값]` 모양의 배열을 모아 객체로 만드는 함수입니다. `a ?? b`는 `a`가 `undefined`나 `null`이면 `b`를 사용하는 식입니다. 출력되는 두 줄을 입력하십시오.",
      code: js`
const policy = "default-src 'self'; img-src *; script-src 'self' https://cdn.example";
const rules = Object.fromEntries(
  policy.split("; ").map((rule) => {
    const [name, ...sources] = rule.split(" ");
    return [name, sources];
  }),
);
const sourcesFor = (name) => rules[name] ?? rules["default-src"];

console.log(sourcesFor("script-src").length, sourcesFor("img-src")[0]);
console.log(sourcesFor("connect-src").join(" "));
`,
      expected: "2 *\n'self'",
      explanation: "`script-src`의 값은 `'self'`와 `https://cdn.example`의 두 개이므로 `length`가 2이다. `img-src`의 첫째 값은 `*`이다. 두 지시어는 정책에 있으므로 `default-src`를 사용하지 않는다. `connect-src`는 정책에 없어 `rules[\"connect-src\"]`가 `undefined`이다. 그래서 `??` 뒤의 `default-src` 값인 `'self'`가 출력된다. 이 정책에서는 `fetch`로 같은 출처에만 요청을 보낼 수 있다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "사이트에 CSP를 적용하자 콘솔에 차단 오류가 많이 표시되었다. 동료가 정책을 `script-src * 'unsafe-inline' 'unsafe-eval'`로 바꾸었더니 오류가 사라졌다. `'unsafe-eval'`은 문자열을 코드로 실행하는 함수 `eval`을 허용하는 값이다. 이 정책의 문제를 설명하고, CSP를 다시 적용하는 순서를 쓰라.",
      answer: md`
\`*\`는 모든 사이트의 스크립트 파일을, \`'unsafe-inline'\`은 모든 인라인 스크립트를, \`'unsafe-eval'\`은 \`eval\`을 허용한다. 거의 모든 스크립트를 허용하므로 헤더가 없는 것과 거의 같다. XSS로 들어온 \`onerror\` 속성의 코드도 그대로 실행된다. 오류가 사라진 것은 문제를 해결해서가 아니라 차단하지 않기 때문이다.

다시 적용하는 순서는 다음과 같다.

1. 목표로 하는 정책(예: \`script-src 'self' 'nonce-…'\`)을 \`Content-Security-Policy-Report-Only\` 헤더로 보낸다. 차단하지 않고 위반 보고만 받는다.
2. 보고를 확인해 필요한 출처만 하나씩 추가한다. HTML의 이벤트 속성에 쓴 코드는 스크립트 파일로 옮겨 \`addEventListener\`로 등록한다. HTML에 남겨야 하는 스크립트에는 nonce를 붙인다.
3. 필요한 항목이 더 보고되지 않으면 \`Content-Security-Policy\` 헤더로 바꾼다. 그 뒤에도 보고를 계속 받아 새로 생긴 문제를 확인한다.
`,
      keyPoints: [
        "거의 모든 스크립트를 허용해 공격자의 스크립트를 차단하지 못한다고 썼다.",
        "먼저 `Report-Only` 헤더로 보내 차단하지 않고 위반 보고를 확인한다고 썼다.",
        "인라인 스크립트를 파일로 옮기거나 nonce를 붙인다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`https://shop.example`의 페이지에 `script-src 'self'` 정책을 적용했다. 이 페이지에서 실행되는 것은?",
      choices: [
        "`<img onerror=\"…\">`의 `onerror` 속성에 쓴 코드",
        "HTML의 `<script>` 태그 안에 직접 쓴 코드",
        "같은 출처의 파일 `/app.js`",
        "다른 출처의 파일 `https://cdn.example/lib.js`",
      ],
      answer: 2,
      explanation: "`'self'`는 이 페이지와 같은 출처의 파일만 허용하므로 `/app.js`가 실행된다. `https://cdn.example`은 출처가 다르고 정책에도 없어 차단된다. `<script>` 태그 안의 코드와 `onerror` 속성의 코드는 인라인 스크립트이다. 인라인 스크립트는 `'unsafe-inline'`이나 nonce처럼 따로 허용하는 값이 없으면 차단된다.",
    },
    {
      key: "c2",
      question: "정책 `script-src 'nonce-abc123'`으로 특정 인라인 스크립트만 허용하려고 한다. nonce를 만들 때 반드시 지켜야 할 것은?",
      choices: [
        "응답마다 새로운 무작위 값을 만든다.",
        "값을 JavaScript 파일에 저장해 둔다.",
        "모든 페이지에서 같은 값을 쓴다.",
        "값을 사용자의 비밀번호로 정한다.",
      ],
      answer: 0,
      explanation: "nonce는 이번 응답에서만 맞는 값이어야 한다. 모든 페이지에서 같은 값을 쓰거나 파일에 저장해 두면, 공격자가 값을 확인한 뒤 자기가 넣는 `<script>` 태그에 그 값을 사용할 수 있다. 비밀번호도 응답마다 바뀌는 값이 아니며, HTML에 비밀번호가 그대로 드러나는 문제까지 생긴다.",
    },
    {
      key: "c3",
      question: "`https://shop.example` 페이지의 정책이 `default-src 'self'; img-src *`이다. 이 페이지의 스크립트가 `https://api.example`로 `fetch` 요청을 보내면 어떻게 되는가?",
      choices: [
        "`img-src`가 `*`이므로 허용된다.",
        "`fetch`에는 CSP가 적용되지 않으므로 허용된다.",
        "사전 요청만 보내고 멈춘다.",
        "`connect-src`가 없어 `default-src`가 적용되므로 차단된다.",
      ],
      answer: 3,
      explanation: "`fetch`를 제한하는 지시어는 `connect-src`이다. 정책에 `connect-src`가 없으므로 `default-src`의 `'self'`가 적용되고, 다른 출처인 `https://api.example`은 차단된다. `img-src`는 이미지에만 적용된다. 차단은 요청을 보내기 전에 이루어지므로 사전 요청도 보내지 않는다. 상대 서버가 CORS로 허용했더라도 결과는 같다.",
    },
    {
      key: "c4",
      question: "운영 중인 사이트에 CSP를 처음 적용하려고 한다. 가장 먼저 할 일로 알맞은 것은?",
      choices: [
        "가장 엄격한 정책을 바로 적용한다.",
        "`Content-Security-Policy-Report-Only` 헤더로 무엇이 차단될지 확인한다.",
        "`'unsafe-inline'`과 `*`를 넣은 정책을 적용하고 바꾸지 않는다.",
        "사용자가 적은 때에 하루만 적용한다.",
      ],
      answer: 1,
      explanation: "`Report-Only` 헤더를 사용하면 화면에 영향을 주지 않고 차단될 항목을 보고받아, 필요한 출처를 정책에 추가할 수 있다. 엄격한 정책을 바로 적용하면 확인하지 못한 스크립트가 차단되어 기능이 동작하지 않을 수 있다. `'unsafe-inline'`과 `*`를 그대로 두면 공격자의 스크립트도 허용된다. 하루만 적용하면 그날 사용하지 않은 기능의 문제를 찾지 못하고, 그동안 접속한 사용자는 차단된 화면을 보게 된다.",
    },
  ],
  references: [
    { title: "MDN · 콘텐츠 보안 정책 (CSP)", url: "https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/CSP", note: "지시어와 값의 뜻" },
    { title: "OWASP · Content Security Policy (영문)", url: "https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html", note: "nonce를 쓰는 엄격한 정책의 예(영문)" },
    { title: "MDN · HTTP Observatory (영문)", url: "https://developer.mozilla.org/en-US/observatory", note: "사이트의 보안 헤더를 검사하는 도구(영문)" },
  ],
});
