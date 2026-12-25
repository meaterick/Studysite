import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/content-security-policy";

export default defineLesson({
  id: "content-security-policy",
  title: "보안 헤더와 CSP",
  tier: "supplement",
  requires: ["xss-escaping", "same-origin-cors"],
  goal: "응답 헤더로 브라우저가 실행하고 불러올 것을 제한하고, 정책을 읽어 어떤 스크립트가 막히는지 판정한다.",
  why: "이스케이프를 한 곳에서 빠뜨려도, 브라우저가 허락하지 않은 스크립트를 실행하지 않으면 사고로 이어지지 않는다.",
  body: md`
### 브라우저에게 규칙을 알린다

**CSP(콘텐츠 보안 정책)** 는 이 페이지에서 무엇을 어디서 불러와도 되는지 적은 응답 헤더다.

\`\`\`text
Content-Security-Policy:
  default-src 'self';
  script-src 'self' https://cdn.example;
  img-src *;
  object-src 'none';
  base-uri 'none';
  frame-ancestors 'none'
\`\`\`

- 지시어마다 허락할 곳을 적는다. \`script-src\`, \`style-src\`, \`img-src\`, \`connect-src\`(fetch), \`frame-src\` 등이 있다.
- 적지 않은 지시어는 \`default-src\`를 따른다.
- \`'self'\`는 이 페이지의 출처, \`'none'\`은 아무것도, \`*\`는 어디든이다. 이 낱말들에는 **따옴표**가 들어간다.

\`script-src\`를 적으면 **HTML에 직접 쓴 스크립트**(\`<script>…</script>\`, \`onclick="…"\`, \`javascript:\` 주소)가 모두 막힌다. XSS로 끼워 넣은 코드가 대부분 이 모양이므로 이스케이프를 빠뜨린 곳이 있어도 실행되지 않는다.

### 직접 쓴 스크립트가 필요할 때

- **nonce:** 응답마다 새로 만든 무작위 값을 헤더와 태그에 함께 적는다. \`script-src 'nonce-R4nd0m'\`과 \`<script nonce="R4nd0m">\`이 맞으면 실행한다. 공격자는 이번 값을 모른다.
- **hash:** 스크립트 내용의 해시를 적는다. 내용이 바뀌지 않는 짧은 스크립트에 쓴다.
- \`'unsafe-inline'\`은 직접 쓴 스크립트를 모두 허락한다. **넣으면 CSP를 둔 뜻이 거의 사라진다.**

:::warn 흔한 오해: CSP를 넣었으니 이스케이프하지 않아도 된다
CSP가 막아도 끼워 넣은 HTML은 화면에 그대로 나온다. 가짜 로그인 폼을 만들거나 링크를 바꾸는 일은 스크립트가 필요 없다. 허락한 출처에 올려진 옛 라이브러리를 이용해 피해 가는 방법도 있다. 이스케이프가 첫째 층이고 CSP는 그다음 층이다.
:::

### 함께 쓰는 헤더

| 헤더 | 하는 일 |
| --- | --- |
| \`Strict-Transport-Security: max-age=31536000\` | 앞으로 https로만 접속하게 한다 |
| \`X-Content-Type-Options: nosniff\` | 서버가 알린 형식을 믿고, 그림을 스크립트로 읽지 않는다 |
| \`frame-ancestors 'none'\`(CSP) | 다른 사이트가 이 페이지를 투명하게 끼워 넣고 누르게 하는 것(클릭재킹)을 막는다 |
| \`Referrer-Policy: strict-origin-when-cross-origin\` | 다른 사이트로 갈 때 주소의 경로와 검색어를 보내지 않는다 |
| \`Permissions-Policy: camera=()\` | 쓰지 않는 기능을 끈다 |

### 운영 중인 사이트에 넣기

정책을 한 번에 넣으면 광고, 분석 도구, 글꼴이 막혀 화면이 깨진다. 먼저 \`Content-Security-Policy-Report-Only\`로 넣는다. 막지는 않고 **무엇이 막혔을지**만 콘솔과 지정한 주소로 알린다. 알림을 보며 허락할 곳을 채우고, 조용해지면 진짜 헤더로 바꾼다.

다른 사이트의 스크립트를 넣을 때는 그 스크립트가 내 페이지의 모든 권한을 가진다는 것을 기억한다. 되도록 내 서버에 두고, 외부 주소를 쓰면 \`integrity="sha384-…"\`로 내용이 바뀌지 않았는지 확인한다. 설치한 패키지는 \`npm audit\`으로 알려진 취약점을 확인한다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "정책에서 지시어를 찾습니다. 출력되는 두 줄을 적으십시오.",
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
      explanation: "`connect-src`는 적혀 있지 않아 `default-src`를 따른다. 그래서 `fetch`는 같은 출처로만 보낼 수 있다. `img-src`는 따로 적혀 있어 `default-src`를 보지 않는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "CSP를 넣었더니 콘솔에 오류가 쏟아져 동료가 `script-src * 'unsafe-inline' 'unsafe-eval'`로 바꾸어 조용하게 만들었다. 이 정책의 문제와 다시 도입하는 순서를 쓰라.",
      answer: md`
어디서든 스크립트를 불러올 수 있고 직접 쓴 스크립트와 \`eval\`까지 모두 허락하므로, 헤더가 없는 것과 거의 같다. XSS로 끼워 넣은 \`onerror\`가 그대로 실행된다.

1. \`Content-Security-Policy-Report-Only\`로 목표 정책(\`script-src 'self' 'nonce-…'\`)을 넣어 막지 않고 알림만 모은다.
2. 알림을 보고 필요한 출처만 하나씩 적는다. HTML에 직접 쓴 이벤트 속성은 파일로 옮겨 \`addEventListener\`로 바꾸고, 남겨야 하는 스크립트에는 nonce를 붙인다.
3. 알림이 멈추면 진짜 헤더로 바꾸고, 알림은 계속 받아 새로 생기는 문제를 본다.
`,
      keyPoints: [
        "거의 모두 허락해 막는 힘이 없다고 썼다.",
        "`Report-Only`로 먼저 살핀다고 썼다.",
        "직접 쓴 스크립트를 옮기거나 `nonce`를 붙인다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`script-src 'self'`인 페이지에서 실행되는 것은?",
      choices: [
        "`<img onerror=\"…\">`에 적힌 코드",
        "`<script>…</script>`로 HTML에 직접 쓴 코드",
        "같은 출처의 `/app.js`",
        "`https://cdn.example/lib.js`",
      ],
      answer: 2,
      explanation: "`'self'`는 이 페이지와 같은 출처의 파일만 허락한다. 직접 쓴 스크립트와 이벤트 속성은 `'unsafe-inline'`이나 `nonce`가 없으면 막힌다.",
    },
    {
      key: "c2",
      question: "`script-src 'nonce-abc123'`을 쓸 때 반드시 지켜야 할 것은?",
      choices: [
        "응답마다 새로운 무작위 값을 만든다.",
        "값을 자바스크립트 파일에 적어 둔다.",
        "모든 페이지에서 같은 값을 쓴다.",
        "값을 사용자의 비밀번호로 정한다.",
      ],
      answer: 0,
      explanation: "값이 그대로면 공격자가 페이지를 한 번 열어 보고 끼워 넣는 태그에 적을 수 있다. 이번 응답에서만 맞는 값이어야 한다.",
    },
    {
      key: "c3",
      question: "정책이 `default-src 'self'; img-src *`일 때 다른 출처로 `fetch`를 보내면?",
      choices: [
        "`img-src`가 `*`라서 허락된다.",
        "`fetch`에는 CSP가 적용되지 않는다.",
        "사전 요청만 보내고 멈춘다.",
        "`connect-src`가 없어 `default-src`를 따르므로 막힌다.",
      ],
      answer: 3,
      explanation: "`fetch`는 `connect-src`가 정하고, 적혀 있지 않으면 `default-src`를 따른다. `img-src`는 그림에만 적용된다. CORS의 허락이 있어도 CSP가 먼저 막는다.",
    },
    {
      key: "c4",
      question: "운영 중인 사이트에 CSP를 처음 넣을 때 알맞은 첫걸음은?",
      choices: [
        "가장 엄격한 정책을 바로 적용한다.",
        "`Report-Only` 헤더로 무엇이 막힐지 살핀다.",
        "`'unsafe-inline'`과 `*`를 넣어 시작하고 그대로 둔다.",
        "사용자가 적은 때에 하루만 적용한다.",
      ],
      answer: 1,
      explanation: "막지 않고 알림만 받으면 필요한 출처를 빠짐없이 찾을 수 있다. 바로 적용하면 잊고 있던 스크립트가 막혀 화면이 깨진다.",
    },
  ],
  references: [
    { title: "MDN · 콘텐츠 보안 정책 (CSP)", url: "https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/CSP", note: "지시어와 값의 뜻" },
    { title: "OWASP · Content Security Policy (영문)", url: "https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html", note: "nonce를 쓰는 엄격한 정책의 예(영문)" },
    { title: "MDN · HTTP Observatory (영문)", url: "https://developer.mozilla.org/en-US/observatory", note: "사이트의 보안 헤더를 검사하는 도구(영문)" },
  ],
});
