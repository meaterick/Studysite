import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/browser-request-render";

export default defineLesson({
  id: "browser-request-render",
  title: "주소를 입력하면 화면이 나오기까지",
  tier: "core",
  goal: "주소를 부분으로 나누어 읽고, 요청에서 첫 화면까지의 순서를 설명하며, 스크립트가 첫 화면을 얼마나 늦추는지 계산한다.",
  why: "화면이 늦게 뜰 때 어느 단계가 원인인지 알아야 고칠 수 있다. 네트워크 탭의 막대도, 상대 주소가 엉뚱한 곳을 여는 문제도 이 순서를 알면 읽힌다.",
  body: md`
### 주소의 부분

웹 주소를 **URL(Uniform Resource Locator)**이라 한다. 주소 하나에는 어떤 약속으로, 어느 서버의, 무엇을 달라고 할지가 모두 들어 있다.

\`\`\`js-run
const url = new URL("https://shop.example:8443/items/3?color=red&size=m#review");

console.log("프로토콜  ", url.protocol);
console.log("호스트    ", url.hostname);
console.log("포트      ", url.port);
console.log("경로      ", url.pathname);
console.log("쿼리 문자열", url.search);
console.log("조각      ", url.hash);
\`\`\`

\`\`\`output
프로토콜   https:
호스트     shop.example
포트       8443
경로       /items/3
쿼리 문자열 ?color=red&size=m
조각       #review
\`\`\`

- **프로토콜**: 데이터를 주고받는 약속이다. \`https\`는 내용을 암호화해 주고받는 HTTP다.
- **호스트와 포트**: 서버의 이름과 그 서버에서 연결을 받는 번호다. \`https\`의 기본 포트는 443이라 보통 적지 않는다.
- **경로와 쿼리 문자열**: 서버의 무엇을, 어떤 조건으로 달라고 할지 적는다.
- **조각(fragment)**: 받은 페이지 안의 위치다. **서버로 보내지 않는다.** 브라우저만 쓴다.

페이지 안의 링크에는 앞부분을 생략한 **상대 주소**를 적을 수 있다. 지금 보는 페이지가 \`https://shop.example/items/3\`이면 다음과 같이 해석한다.

| 적은 값 | 열리는 주소 | 읽는 방법 |
| --- | --- | --- |
| \`/cart\` | \`https://shop.example/cart\` | \`/\`로 시작하면 서버의 맨 위부터 |
| \`4\` | \`https://shop.example/items/4\` | 지금 경로의 마지막 칸을 바꾼다 |
| \`../help\` | \`https://shop.example/help\` | \`..\`는 한 칸 위 |
| \`?color=red\` | \`https://shop.example/items/3?color=red\` | 경로는 그대로 두고 쿼리만 바꾼다 |
| \`#review\` | \`https://shop.example/items/3#review\` | 같은 페이지 안에서 움직인다 |

### 요청이 서버에 닿기까지

주소를 입력하고 Enter를 누르면 네 가지 일이 차례로 일어난다. 서버까지 신호가 다녀오는 시간을 **왕복 시간(RTT)**이라 하고 50 ms라고 하자.

1. **DNS 조회**: \`shop.example\`이라는 이름을 IP 주소로 바꾼다. 20 ms쯤 걸린다.
2. **TCP 연결**: 데이터를 빠짐없이 순서대로 주고받을 통로를 연다. 왕복 한 번, 50 ms다.
3. **TLS 협상**: 서버가 진짜인지 확인하고 암호화에 쓸 키를 정한다. 왕복 한 번, 50 ms다.
4. **HTTP 요청과 응답**: 왕복 한 번에 서버가 HTML을 만드는 시간을 더한다. 50 + 50 = 100 ms다.

모두 더하면 HTML은 $20 + 50 + 50 + 100 = 220$ ms 뒤에 도착한다. 연결이 이미 열려 있으면 앞의 세 단계를 건너뛰므로 100 ms면 된다. 요청과 응답은 사람이 읽을 수 있는 글이다.

\`\`\`text
GET /items/3?color=red&size=m HTTP/1.1      ← 방식, 경로와 쿼리 (#review는 없다)
Host: shop.example
Accept: text/html

HTTP/1.1 200 OK                             ← 처리 결과를 알리는 상태 코드
Content-Type: text/html; charset=utf-8

<!doctype html>
<html lang="ko"> …
\`\`\`

### 받은 글이 화면이 되기까지

브라우저는 HTML을 위에서부터 읽으며 다음 일을 한다.

1. **DOM**을 만든다. HTML 요소를 부모와 자식으로 이은 트리다.
2. CSS를 읽어 요소마다 적용할 모양을 정한다. 이 규칙의 모음을 **CSSOM**이라 한다.
3. 화면에 보일 요소만 모은다. \`display: none\`인 요소는 DOM에는 있지만 여기서 빠진다.
4. **배치(layout)**: 요소마다 위치와 크기를 계산한다.
5. **칠하기(paint)**: 글자, 색, 그림을 화면에 그린다.

HTML을 읽다가 \`<link rel="stylesheet">\`를 만나면 CSS를 요청한다. CSS가 도착할 때까지 브라우저는 화면을 그리지 않는다. 모양이 없는 화면이 잠깐 나타났다 바뀌는 것을 막기 위해서다.

### 스크립트가 첫 화면을 늦추는 까닭

\`<head>\`에 적은 \`<script src="app.js">\`를 만나면 브라우저는 **HTML 읽기를 멈춘다**. 파일을 받아 실행까지 마친 뒤에야 다음 줄로 간다. 스크립트가 앞으로 읽을 HTML을 바꿀 수도 있기 때문이다. 그동안 화면은 비어 있다.

| 적는 방법 | HTML 읽기 | 실행하는 때 | 알맞은 곳 |
| --- | --- | --- | --- |
| \`<script src>\` | 받고 실행하는 동안 멈춘다 | 받는 즉시 | 거의 쓰지 않는다 |
| \`<script defer src>\` | 멈추지 않는다 | HTML을 다 읽은 뒤, 적은 순서대로 | 화면을 다루는 스크립트 |
| \`<script async src>\` | 받는 동안은 멈추지 않는다 | 받는 즉시, 순서는 정해지지 않는다 | 방문 기록처럼 혼자 도는 스크립트 |

위 예에서 CSS를 받는 데 60 ms, JavaScript를 받는 데 150 ms, 실행하는 데 100 ms가 걸린다고 하자. 두 파일은 HTML이 도착한 220 ms에 함께 요청한다.

- \`<script>\`: 스크립트가 $220 + 150 + 100 = 470$ ms에 끝나고 그제야 첫 화면이 나온다.
- \`<script defer>\`: CSS가 도착하는 $220 + 60 = 280$ ms에 첫 화면이 나온다. 스크립트는 그대로 470 ms에 끝난다.

:::warn 흔한 오해: defer를 붙이면 스크립트가 빨리 실행된다
스크립트가 끝나는 시각은 470 ms로 같다. 빨라지는 것은 첫 화면이다. 그래서 280 ms와 470 ms 사이에는 화면은 보이지만 단추가 아직 동작하지 않는다. 이 틈을 줄이려면 스크립트 자체를 작게 만들어야 한다.
:::

아래 실험에서 왕복 시간과 스크립트의 길이를 바꾸어 본다. 브라우저에서는 개발자 도구(F12)의 네트워크 탭에서 같은 막대를 볼 수 있다. HTML의 뼈대는 [[lesson:html-structure-semantics]]에서 이어서 다룬다.
`,
  experiment: {
    title: "첫 화면이 나오는 시각",
    diagram: "web-page-load",
    instructions: md`
1. 처음 값에서 첫 화면이 나오는 시각을 기록하십시오. \`<script defer>\`로 바꾸고 첫 화면과 단추가 동작하는 시각이 각각 어떻게 달라지는지 비교하십시오.
2. \`<script>\`로 되돌리고 스크립트 실행 시간을 0에서 300 ms까지 늘려 보십시오. \`<script defer>\`에서도 되풀이하십시오.
3. 스크립트 실행 시간을 100 ms로 되돌리고 왕복 시간을 200 ms로 올리십시오. 연결을 \`이미 연결됨\`으로 바꾸면 HTML이 얼마나 일찍 도착하는지 식으로 설명하십시오.
`,
    expected: md`
- 첫 화면은 470 ms에서 280 ms로 빨라진다. 단추가 동작하는 시각은 470 ms로 같다.
- \`<script>\`에서는 첫 화면이 370 ms에서 670 ms로 늦어진다. \`<script defer>\`에서는 280 ms로 변하지 않는다.
- HTML이 도착하는 시각은 670 ms에서 250 ms로 420 ms 빨라진다. 건너뛴 세 단계의 합 $20 + 200 + 200$과 같다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "상대 주소가 여는 경로를 계산합니다. `new URL(상대 주소, 지금 페이지)`는 브라우저가 링크를 해석하는 방법과 같습니다. 출력되는 한 줄을 적으십시오.",
      code: js`
const url = new URL("../list?page=2", "https://blog.example/posts/10/edit");
console.log(url.pathname + url.search);
`,
      expected: "/posts/list?page=2",
      explanation: "마지막 칸인 `edit`을 떼면 지금 위치는 `/posts/10/`이다. `..`로 한 칸 올라가 `/posts/`가 되고, 여기에 `list`를 붙인다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "해외 사용자의 왕복 시간이 200 ms인 페이지가 있다. DNS 조회 20 ms, 서버가 HTML을 만드는 데 50 ms가 걸리고, HTML이 도착한 뒤 `<head>`의 CSS(210 ms)와 `<script src>`(300 ms, 실행 100 ms)를 함께 요청한다. 첫 화면이 나오는 시각을 계산하고, 코드 한 곳을 고쳐 줄일 수 있는 시간을 근거와 함께 쓰라.",
      answer: md`
HTML은 $20 + 200 + 200 + (200 + 50) = 670$ ms에 도착한다. 스크립트가 $670 + 300 + 100 = 1070$ ms에 끝나야 HTML을 마저 읽으므로 첫 화면은 1070 ms에 나온다.

스크립트에 \`defer\`를 붙이면 HTML 읽기가 멈추지 않는다. 첫 화면은 CSS가 도착하는 $670 + 210 = 880$ ms에 나오므로 190 ms 줄어든다. 스크립트가 끝나는 시각은 1070 ms로 같다.
`,
      keyPoints: [
        "DNS, TCP, TLS, HTTP의 시간을 더해 HTML이 도착하는 시각 670 ms를 구했다.",
        "스크립트가 HTML 읽기를 멈추므로 첫 화면이 1070 ms임을 설명했다.",
        "`defer`를 붙이면 880 ms가 되어 190 ms 줄어든다고 계산했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`https://news.example/today?sort=new#sports`를 열 때 서버가 받는 요청의 첫 줄은?",
      choices: ["`GET /today?sort=new#sports`", "`GET /today?sort=new`", "`GET /today`", "`GET /sports?sort=new`"],
      answer: 1,
      explanation: "경로와 쿼리 문자열은 서버로 보내고, `#` 뒤의 조각은 브라우저가 페이지 안에서 위치를 찾는 데만 쓴다. 쿼리 문자열은 서버가 조건으로 쓰므로 함께 간다.",
    },
    {
      key: "c2",
      question: "`https://shop.example/items/3`에서 어느 페이지로 옮겨도 늘 장바구니(`https://shop.example/cart`)로 가는 링크를 메뉴에 넣으려 한다. 알맞은 값은?",
      choices: ['`href="cart"`', '`href="../cart"`', '`href="/cart"`', '`href="#cart"`'],
      answer: 2,
      explanation: "`/`로 시작하면 지금 경로와 관계없이 서버의 맨 위부터 읽는다. `cart`는 이 페이지에서 `/items/cart`가 된다. `../cart`는 여기서는 맞지만 경로의 깊이가 다른 페이지에서는 다른 곳을 연다. `#cart`는 같은 페이지에 머문다.",
    },
    {
      key: "c3",
      question: "왕복 시간이 100 ms이고 DNS 조회가 20 ms, 서버의 처리가 50 ms다. 처음 여는 https 페이지의 HTML이 도착하는 시각은?",
      choices: ["150 ms", "270 ms", "370 ms", "470 ms"],
      answer: 2,
      explanation: "$20 + 100 + 100 + (100 + 50) = 370$ ms다. 150 ms는 이미 연결되어 있을 때의 값이고, 270 ms는 TCP와 TLS 가운데 하나를 빠뜨린 값이다.",
    },
    {
      key: "c4",
      question: "`<head>`에 `<script defer src=\"a.js\">`와 `<script defer src=\"b.js\">`를 차례로 적었다. `b.js`가 먼저 도착하면 실행 순서는?",
      choices: [
        "HTML을 다 읽은 뒤 `a.js`, `b.js` 순서로 실행한다.",
        "먼저 도착한 `b.js`를 바로 실행하고 `a.js`를 실행한다.",
        "HTML 읽기를 멈추고 `a.js`, `b.js` 순서로 실행한다.",
        "실행할 때마다 순서가 달라질 수 있다.",
      ],
      answer: 0,
      explanation: "`defer`는 도착한 순서와 관계없이 적은 순서를 지키고, HTML을 다 읽은 뒤에 실행한다. 도착하는 대로 실행해 순서가 달라지는 것은 `async`다.",
    },
    {
      key: "c5",
      question: "페이지를 열면 흰 화면이 2초쯤 보이다가 내용이 한꺼번에 나타난다. HTML은 0.2초에 도착했다. 가장 먼저 확인할 것은?",
      choices: [
        "본문의 이미지에 대체 글이 있는지",
        "주소에 조각(`#`)이 들어 있는지",
        "HTML의 글자 수가 적은지",
        "`<head>`에서 `defer` 없이 부르는 스크립트가 있는지",
      ],
      answer: 3,
      explanation: "HTML이 일찍 도착했는데 화면이 비어 있다면 CSS나 `<head>`의 스크립트가 그리기를 막고 있을 수 있다. 네트워크 탭에서 오래 걸리는 파일을 찾는다. 대체 글과 조각은 첫 화면의 시각과 관계가 없다.",
    },
  ],
  references: [
    { title: "MDN · 웹페이지를 표시한다는 것: 브라우저는 어떻게 동작하는가", url: "https://developer.mozilla.org/ko/docs/Web/Performance/Guides/How_browsers_work", note: "요청에서 칠하기까지의 단계를 더 자세히 설명한 글" },
    { title: "MDN · URL이란?", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL", note: "주소의 부분과 상대 주소" },
    { title: "HTML Standard · The script element", url: "https://html.spec.whatwg.org/multipage/scripting.html#the-script-element", note: "async와 defer의 정확한 동작. 표준의 그림이 비교하기 좋다 (영문)" },
  ],
});
