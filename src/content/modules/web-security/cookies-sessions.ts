import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/cookies-sessions";

export default defineLesson({
  id: "cookies-sessions",
  title: "쿠키와 로그인",
  tier: "core",
  requires: ["http-json-api"],
  goal: "세션 쿠키로 로그인 상태를 이어 가는 과정을 설명하고, 쿠키의 속성과 세션의 만료를 알맞게 정한다.",
  why: "HTTP는 요청마다 처음 보는 사람을 대한다. 방금 로그인한 사람인지 아는 방법이 쿠키다. 그래서 쿠키 하나를 훔치면 비밀번호 없이도 그 사람이 된다.",
  body: md`
### 요청마다 처음 만난다

HTTP에는 앞 요청의 기억이 없다. 로그인에 성공한 뒤 다음 요청에서 "아까 그 사람"임을 알리려면 증표가 필요하다. 서버가 증표를 주고, 브라우저가 요청마다 함께 보내는 것이 **쿠키**다.

\`\`\`text
① POST /login   {"name":"minji","password":"…"}
      ← 200, Set-Cookie: sid=8f3c…; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400

② GET /orders   Cookie: sid=8f3c…
      ← 서버가 8f3c…의 주인을 찾아 민지의 주문을 준다
\`\`\`

쿠키에는 사용자 이름이 아니라 **짐작할 수 없는 무작위 번호**(세션 id)만 넣는다. 번호의 주인은 서버가 기억한다. \`user=minji\`를 그대로 넣으면 \`user=admin\`으로 고쳐 보내는 것만으로 관리자가 된다. 쿠키는 사용자가 마음대로 고칠 수 있는 값이다.

### 쿠키의 속성

| 속성 | 뜻 | 막아 주는 것 |
| --- | --- | --- |
| \`HttpOnly\` | 스크립트가 읽지 못한다 | XSS로 세션을 훔쳐 가는 것 |
| \`Secure\` | https일 때만 보낸다 | 공용 와이파이에서 엿보는 것 |
| \`SameSite=Lax\` | 다른 사이트가 보낸 요청에는 대부분 싣지 않는다 | [[lesson:csrf-safe-requests]] |
| \`Max-Age\` | 남을 시간(초). 없으면 브라우저를 닫을 때까지 | 잃어버린 기기에서 오래 쓰이는 것 |
| \`Path\`, \`Domain\` | 보낼 주소의 범위 | \`Domain\`을 적으면 하위 도메인에도 간다. 필요 없으면 적지 않는다 |

로그인 쿠키에는 \`HttpOnly; Secure; SameSite=Lax\`를 모두 적는다. \`HttpOnly\`여도 XSS로 실행된 코드가 **요청을 보내면** 쿠키는 함께 간다. 훔쳐 가지 못하게 할 뿐이다.

:::warn 흔한 오해: 로그아웃은 쿠키를 지우면 된다
브라우저의 쿠키만 지우면 서버의 세션은 살아 있다. 앞서 훔친 번호가 있으면 계속 쓸 수 있다. **서버의 세션을 지우고** 쿠키도 지운다. 비밀번호를 바꾸었을 때는 그 사람의 다른 세션도 모두 지운다.
:::

### 세션을 다루는 규칙

- **로그인할 때마다 새 번호를 준다.** 로그인하기 전부터 쓰던 번호를 그대로 쓰면, 공격자가 미리 심어 둔 번호로 들어올 수 있다.
- **기한을 둔다.** 30분 동안 쓰지 않으면 끝내는 방법과, 아무리 써도 며칠 뒤에는 다시 로그인하게 하는 방법을 함께 쓴다.
- 중요한 일(비밀번호 바꾸기, 결제) 앞에서는 비밀번호를 다시 묻는다.
- 비밀번호는 그대로 저장하지 않는다. bcrypt나 Argon2처럼 **일부러 느리게 만든** 해시로 바꾸어 저장한다. 서버의 자료가 새어도 원래 비밀번호를 찾는 데 오래 걸린다.

### 토큰을 쓰는 방법

세션을 서버에 두지 않고, 사용자의 정보와 만료 시각에 **서명**을 붙인 토큰(JWT)을 주는 방법도 있다. 서버가 여러 대여도 저장소를 함께 쓰지 않고 확인할 수 있다. 대신 만료되기 전에 끊기가 어렵다. 웹 사이트의 로그인이라면 세션 쿠키가 단순하고 안전한 선택이다. 토큰도 스크립트가 읽을 수 있는 \`localStorage\`([[lesson:browser-storage]])가 아니라 \`HttpOnly\` 쿠키에 둔다. 토큰의 내용은 **암호가 아니라** 누구나 읽을 수 있는 글이므로 비밀을 넣지 않는다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "브라우저가 보낸 Cookie 헤더를 읽습니다. 출력되는 두 줄을 적으십시오.",
      code: js`
const header = "sid=8f3c; theme=dark; note=a=b";
const cookies = {};
for (const part of header.split("; ")) {
  const at = part.indexOf("=");
  cookies[part.slice(0, at)] = part.slice(at + 1);
}

console.log(Object.keys(cookies).length, cookies.theme);
console.log(cookies.note, cookies.HttpOnly);
`,
      expected: "3 dark\na=b undefined",
      explanation: "값에 `=`가 들어 있을 수 있어 첫 `=`에서만 나눈다. `HttpOnly` 같은 속성은 서버가 브라우저에게 준 지시일 뿐, 돌려보내는 Cookie 헤더에는 이름과 값만 들어 있다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "어떤 사이트가 로그인하면 `Set-Cookie: userId=1042; Max-Age=31536000`을 보낸다. 위험한 점을 세 가지 쓰고 고친 헤더를 쓰라.",
      answer: md`
- 번호가 짐작할 수 있는 사용자 번호다. \`1041\`로 고쳐 보내면 다른 사람이 된다. 무작위로 만든 세션 id로 바꾸고 주인은 서버에 적는다.
- \`HttpOnly\`가 없어 XSS가 하나만 있어도 스크립트가 읽어 간다.
- \`Secure\`가 없어 http로 연결되는 순간 엿볼 수 있고, \`SameSite\`를 적지 않아 다른 사이트가 보낸 요청에 실릴 수 있다.
- 기한이 1년이라 잃어버린 기기에서 오래 쓰인다.

\`Set-Cookie: sid=9f2c…(무작위 128비트 이상); HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400\`
`,
      keyPoints: [
        "짐작할 수 있는 번호를 무작위 `id`로 바꾼다고 썼다.",
        "`HttpOnly`가 없는 문제를 썼다.",
        "`Secure`나 `SameSite`, 긴 기한 가운데 하나 이상을 짚었다.",
        "고친 헤더를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`HttpOnly`를 적은 쿠키에 대해 맞는 것은?",
      choices: [
        "https가 아닌 연결에서만 쓰인다.",
        "`document.cookie`로 읽을 수 없지만 요청에는 함께 간다.",
        "서버도 값을 읽을 수 없다.",
        "XSS가 있어도 그 사용자로 요청을 보낼 수 없다.",
      ],
      answer: 1,
      explanation: "스크립트에게만 숨긴다. 브라우저가 요청에 싣는 것은 그대로라, 페이지 안에서 실행된 코드가 요청을 보내면 쿠키도 간다. 그래서 XSS 자체를 막아야 한다. https를 요구하는 것은 Secure다.",
    },
    {
      key: "c2",
      question: "쿠키에 `role=user`를 넣고 서버가 이 값으로 권한을 정한다. 문제는?",
      choices: [
        "쿠키는 글을 저장하지 못한다.",
        "`role`이라는 이름은 쓸 수 없다.",
        "쿠키가 너무 커져 요청이 느려진다.",
        "사용자가 `role=admin`으로 고쳐 보낼 수 있다.",
      ],
      answer: 3,
      explanation: "쿠키는 브라우저에 있어 주인이 마음대로 고친다. 권한은 서버가 세션의 주인을 찾아 정한다. 고칠 수 없게 하려면 서명이 필요하다.",
    },
    {
      key: "c3",
      question: "로그아웃할 때 반드시 해야 할 일은?",
      choices: [
        "서버의 세션을 지운다.",
        "화면을 첫 페이지로 옮긴다.",
        "`localStorage`를 비운다.",
        "비밀번호를 바꾸게 한다.",
      ],
      answer: 0,
      explanation: "서버의 세션이 살아 있으면 훔친 번호를 계속 쓸 수 있다. 화면을 옮기거나 저장소를 비우는 것은 그 브라우저에만 영향이 있다.",
    },
    {
      key: "c4",
      question: "로그인에 성공하면 세션 번호를 새로 만드는 까닭은?",
      choices: [
        "번호가 길수록 검색이 빠르기 때문이다.",
        "쿠키는 한 번만 쓸 수 있기 때문이다.",
        "공격자가 미리 심어 둔 번호로 들어오는 것을 막기 위해서다.",
        "비밀번호를 번호에 담아야 하기 때문이다.",
      ],
      answer: 2,
      explanation: "로그인 전의 번호를 공격자가 알고 있으면, 그대로 로그인한 상태가 되는 순간 함께 들어온다. 번호에는 뜻이 없는 무작위 값만 쓴다.",
    },
    {
      key: "c5",
      question: "JWT에 넣으면 안 되는 것은?",
      choices: [
        "사용자의 번호",
        "만료 시각",
        "발급한 서버의 이름",
        "사용자의 주민등록번호",
      ],
      answer: 3,
      explanation: "서명은 고쳤는지 확인하게 해 줄 뿐 내용을 숨기지 않는다. 토큰을 가진 사람은 누구나 풀어 읽을 수 있다. 나머지는 확인에 필요한 값이다.",
    },
  ],
  references: [
    { title: "MDN · HTTP 쿠키 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/Cookies", note: "Set-Cookie의 속성과 보내는 규칙" },
    { title: "OWASP · Session Management (영문)", url: "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html", note: "세션 id의 길이, 기한, 새로 만들 때(영문)" },
    { title: "OWASP · Password Storage (영문)", url: "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html", note: "비밀번호를 저장하는 해시의 선택(영문)" },
  ],
});
