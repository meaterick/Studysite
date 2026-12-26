import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/browser-request-render";

export default defineLesson({
  id: "browser-request-render",
  title: "주소를 입력하면 화면이 나오기까지",
  tier: "core",
  goal: "웹 주소의 각 부분이 무엇을 뜻하는지 설명하고, 주소를 입력한 뒤 첫 화면이 나오기까지의 단계를 순서대로 말하며, 단계별 시간을 더해 첫 화면이 나오는 시각을 계산한다.",
  why: "웹 페이지를 열었는데 흰 화면만 오래 보일 때가 있다. 화면이 나오기까지는 여러 단계를 거치므로, 시간이 오래 걸리는 단계를 알아야 고칠 곳을 찾을 수 있다. 링크를 눌렀을 때 의도하지 않은 페이지가 열리는 문제도 웹 주소를 해석하는 규칙을 알면 원인을 찾을 수 있다.",
  body: md`
### 브라우저와 서버

**웹 브라우저(web browser)**는 웹 페이지를 요청해 받고 화면에 표시하는 프로그램이다. Chrome, Safari, Firefox, Edge가 있다. 브라우저에 표시되는 문서 하나가 **웹 페이지(web page)**, 같은 주소 아래에 있는 웹 페이지의 모음이 **웹 사이트(web site)**다.

**서버(server)**는 요청을 받으면 데이터를 보내는 컴퓨터, 또는 그 컴퓨터에서 실행되는 프로그램이다. 브라우저가 서버에 보내는 것이 **요청(request)**, 서버가 브라우저에 보내는 것이 **응답(response)**이다. 서버는 주로 다음 세 언어로 작성한 파일을 보낸다.

- **HTML(hypertext markup language)**: 제목, 문단, 버튼 같은 내용과 구조를 작성한다.
- **CSS(cascading style sheets)**: 색, 크기, 위치 같은 모양을 정한다.
- **JavaScript**: 버튼을 눌렀을 때 실행할 작업 같은 동작을 작성한다.

### 주소의 부분

요청을 보내려면 어느 서버의 무엇이 필요한지 지정해야 한다. 웹에 있는 문서나 이미지의 위치를 나타내는 문자열을 **URL(uniform resource locator)** 또는 웹 주소라 한다. **문자열(string)**은 문자를 순서대로 나열한 데이터다.

아래 JavaScript 코드는 주소 하나를 여섯 부분으로 나누어 출력한다. 코드에 쓴 표기의 뜻은 다음과 같다.

- \`const url = new URL("…")\`: 큰따옴표 안의 주소를 부분별로 나누어 \`url\`이라는 이름으로 저장한다.
- \`url.hostname\`: \`url\`에서 \`hostname\`에 해당하는 부분을 읽는다.
- \`console.log(…)\`: 괄호 안의 값을 한 줄로 출력한다.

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

- **프로토콜(protocol)**: 데이터를 주고받는 규칙이다. 브라우저와 서버는 **HTTP(hypertext transfer protocol)**로 요청과 응답을 주고받는다. **HTTPS**는 HTTP의 내용을 다른 사람이 읽을 수 없게 암호화해 전송한다.
- **호스트(host)**: 요청을 받을 서버의 이름이다.
- **포트(port)**: 서버에서 요청을 받을 프로그램을 구분하는 번호다. \`https\`의 기본 포트인 443은 주소에서 생략한다.
- **경로(path)**: 서버에서 문서의 위치를 나타내는 문자열이다. 폴더 이름을 \`/\`로 구분한다.
- **쿼리 문자열(query string)**: 서버에 전달하는 조건이다. \`?\` 뒤에 \`이름=값\`으로 쓰고, 여러 개이면 \`&\`로 구분한다.
- **조각(fragment)**: 받은 문서 안의 위치다. 브라우저만 사용하며 **서버로 보내지 않는다.**

### 상대 주소

눌렀을 때 다른 주소를 여는 부분을 **링크(link)**라 한다. HTML에서는 \`<a href="/cart">장바구니</a>\`처럼 작성하고, \`href\`에 열릴 주소를 지정한다.

같은 웹 사이트를 여는 링크에는 앞부분을 생략한 **상대 주소(relative URL)**를 쓸 수 있다. 웹 사이트의 주소가 바뀌어도 링크를 고치지 않기 위해서다. 브라우저는 생략한 부분을 지금 보는 페이지의 주소로 채운다. 지금 보는 페이지가 \`https://shop.example/items/3\`이면 다음과 같이 해석한다.

| 상대 주소 | 열리는 주소 | 해석하는 방법 |
| --- | --- | --- |
| \`/cart\` | \`https://shop.example/cart\` | \`/\`로 시작하면 호스트 바로 뒤에 붙인다 |
| \`4\` | \`https://shop.example/items/4\` | 마지막 \`/\` 뒤의 \`3\`을 바꾼다 |
| \`../help\` | \`https://shop.example/help\` | \`..\`는 한 단계 위의 폴더다. \`/items/\`의 위는 \`/\`다 |
| \`?color=red\` | \`https://shop.example/items/3?color=red\` | 경로는 두고 쿼리 문자열만 바꾼다 |
| \`#review\` | \`https://shop.example/items/3#review\` | 같은 페이지에서 \`id="review"\`로 이름을 지정한 곳으로 이동한다 |

다른 웹 사이트는 호스트가 다르므로 \`https://\`부터 전체 주소를 쓴다.

### 주소를 입력한 뒤 HTML을 받기까지

주소를 입력하고 Enter 키를 누르면 네 단계가 차례로 진행된다. 시간은 1000분의 1초인 **밀리초(ms)**로 나타낸다. 보낸 신호가 서버에 도착하고 응답이 돌아오기까지의 시간을 **왕복 시간(round-trip time, RTT)**이라 하며, 여기서는 50 ms로 가정한다.

1. **DNS 조회**: 네트워크에서는 \`203.0.113.7\`처럼 숫자로 된 **IP 주소(Internet Protocol address)**로 컴퓨터를 구분한다. 이름에 해당하는 IP 주소를 알려 주는 시스템인 **DNS(domain name system)**에서 \`shop.example\`의 IP 주소를 확인한다. 20 ms로 가정한다.
2. **TCP 연결**: **TCP(transmission control protocol)**는 데이터를 빠짐없이 순서대로 전달하는 규칙이다. 먼저 신호를 주고받아 서버와 연결한다. 왕복 한 번, 50 ms다.
3. **TLS 협상**: **TLS(transport layer security)**는 데이터를 암호화해 전달하는 규칙이다. 연결된 서버가 \`shop.example\`이 맞는지 확인하고 암호화 방법을 정한다. 왕복 한 번, 50 ms다.
4. **HTTP 요청과 응답**: 왕복 시간 50 ms에 서버가 HTML을 만드는 시간 50 ms를 더해 100 ms다.

모두 더하면 HTML은 $20 + 50 + 50 + 100 = 220$ ms에 도착한다. 이미 연결된 서버에 다시 요청할 때는 마지막의 HTTP 요청과 응답만 진행하므로 100 ms가 걸린다.

아래는 \`https://shop.example/items/3?color=red&size=m#review\`를 열 때의 요청과 응답이다. 화살표 뒤는 설명이다. 첫 줄에 조각 \`#review\`가 없는 것을 확인한다.

\`\`\`text
GET /items/3?color=red&size=m HTTP/1.1  ← 요청 방식, 경로와 쿼리
Host: shop.example                      ← 호스트
Accept: text/html                       ← 받으려는 데이터의 종류

HTTP/1.1 200 OK                         ← 응답의 시작, 상태 코드
Content-Type: text/html; charset=utf-8  ← 보내는 데이터의 종류

<!doctype html>                         ← 여기부터 HTML
<html lang="ko"> …
\`\`\`

\`GET\`은 문서를 보내 달라는 요청 방식이다. **상태 코드(status code)**는 처리 결과를 나타내는 번호이며, \`200\`은 정상으로 처리했다는 뜻이다. \`HTTP/1.1\`은 HTTP의 버전이고, \`charset=utf-8\`은 문자를 UTF-8이라는 방식으로 저장했다는 뜻이다.

### HTML을 받은 뒤 화면이 나오기까지

브라우저가 HTML과 CSS를 해석해 화면에 표시하는 과정을 **렌더링(rendering)**이라 한다. 제목, 문단, 버튼처럼 HTML 문서를 구성하는 단위 하나를 **요소(element)**라 하며, 요소는 다른 요소를 포함할 수 있다. 렌더링의 순서는 다음과 같다.

1. HTML을 위에서부터 읽어 **DOM(document object model)**을 만든다. 어느 요소가 어느 요소를 포함하는지 저장한 데이터다.
2. CSS를 읽어 **CSSOM(CSS object model)**을 만든다. 어느 요소에 어떤 모양을 적용할지 저장한 데이터다.
3. 화면에 표시할 요소만 모은다. CSS로 \`display: none\`(표시하지 않음)을 지정한 요소는 DOM에는 있지만 여기서 제외된다.
4. **배치(layout)**: 요소마다 위치와 크기를 계산한다.
5. **그리기(paint)**: 문자, 색, 이미지를 화면에 표시한다.

HTML에서 CSS 파일을 연결하는 \`<link rel="stylesheet" href="style.css">\`를 읽으면 브라우저는 그 파일을 요청한다. CSS가 도착할 때까지는 화면을 그리지 않는다. 먼저 그리면 모양이 적용되지 않은 화면이 잠깐 나타났다가 바뀌기 때문이다.

### 스크립트가 첫 화면을 늦추는 이유

JavaScript로 작성한 프로그램을 **스크립트(script)**라 하고, HTML에서 \`<script src="app.js"></script>\`로 연결한다. HTML 문서는 문서의 정보를 작성하는 \`<head>\`로 시작하고, 화면에 표시할 내용을 작성하는 \`<body>\`가 뒤에 온다.

\`<head>\`에서 \`<script src>\`를 읽으면 브라우저는 **HTML 읽기를 멈춘다**. 스크립트가 그 뒤의 HTML을 바꿀 수도 있어서, 파일을 받아 실행까지 마친 뒤에 다음 줄을 읽는다. 아직 \`<body>\`를 읽지 않았으므로 그동안 화면은 비어 있다. \`<script\` 뒤에 \`defer\`나 \`async\`를 추가하면 실행하는 때가 바뀐다.

| 작성 방법 | HTML 읽기 | 실행하는 때 | 알맞은 스크립트 |
| --- | --- | --- | --- |
| \`<script src>\` | 받고 실행하는 동안 멈춘다 | 도착한 즉시 | \`<head>\`에서는 거의 쓰지 않는다 |
| \`<script defer src>\` | 멈추지 않는다 | HTML을 모두 읽은 뒤, 작성한 순서대로 | 화면의 요소를 사용하는 스크립트 |
| \`<script async src>\` | 받는 동안은 멈추지 않는다 | 도착한 즉시. 순서는 정해지지 않는다 | 방문 기록처럼 다른 스크립트와 관계없는 스크립트 |

앞의 예에서 HTML이 도착한 220 ms에 CSS와 스크립트를 함께 요청한다. CSS를 받는 데 60 ms, 스크립트를 받는 데 150 ms, 실행하는 데 100 ms가 걸린다고 가정한다.

- \`<script>\`: 스크립트 실행이 $220 + 150 + 100 = 470$ ms에 끝나야 \`<body>\`를 읽는다. 첫 화면은 470 ms에 나온다.
- \`<script defer>\`: HTML 읽기가 멈추지 않으므로 CSS가 도착한 $220 + 60 = 280$ ms에 첫 화면이 나온다.

:::warn 흔한 오해: defer를 추가하면 스크립트가 빨리 실행된다
스크립트 실행이 끝나는 시각은 470 ms로 같고 첫 화면만 빨라진다. 버튼의 동작은 스크립트가 정하므로, 280 ms와 470 ms 사이에는 버튼이 보이지만 눌러도 반응하지 않는다. 이 시간을 줄이려면 스크립트의 크기와 실행 시간을 줄여야 한다.
:::

아래 실험에서 왕복 시간과 스크립트 실행 시간을 바꾸며 첫 화면이 나오는 시각을 비교한다. 실제 웹 페이지에서는 F12 키로 브라우저의 개발자 도구를 열고 네트워크 탭을 선택하면 파일마다 걸린 시간을 볼 수 있다. HTML 문서를 작성하는 방법은 [[lesson:html-structure-semantics]]에서 다룬다.
`,
  experiment: {
    title: "첫 화면이 나오는 시각",
    diagram: "web-page-load",
    instructions: md`
1. 초깃값에서 첫 화면이 나오는 시각과 버튼이 동작하는 시각을 기록하십시오. \`<script defer>\`로 바꾸고 두 시각이 각각 어떻게 달라지는지 비교하십시오.
2. \`<script>\`로 되돌리고 스크립트 실행 시간을 0에서 300 ms까지 늘리며 첫 화면이 나오는 시각을 확인하십시오. \`<script defer>\`로 바꾸고 같은 과정을 반복하십시오.
3. 스크립트 실행 시간을 100 ms로 되돌리고 왕복 시간을 200 ms로 올리십시오. 연결을 \`이미 연결됨\`으로 바꾸면 HTML이 몇 ms 일찍 도착하는지 확인하고, 그 이유를 계산식으로 설명하십시오.
`,
    expected: md`
- 첫 화면은 470 ms에서 280 ms로 빨라진다. 버튼이 동작하는 시각은 470 ms로 같다.
- \`<script>\`에서는 실행 시간이 늘어난 만큼 첫 화면이 370 ms에서 670 ms로 늦어진다. \`<script defer>\`에서는 스크립트가 HTML 읽기를 멈추지 않으므로 280 ms로 변하지 않는다.
- HTML이 도착하는 시각은 670 ms에서 250 ms로 420 ms 빨라진다. 필요 없어진 DNS 조회, TCP 연결, TLS 협상의 시간을 더한 $20 + 200 + 200 = 420$ ms와 같다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "`https://blog.example/posts/10/edit` 페이지에 상대 주소 `../list?page=2`를 지정한 링크가 있습니다. 아래 코드는 이 링크가 여는 주소를 구해 경로와 쿼리 문자열을 출력합니다. `new URL(상대 주소, 지금 페이지의 주소)`는 브라우저가 링크를 해석할 때와 같은 규칙으로 전체 주소를 만들고, `+`는 두 문자열을 이어 붙입니다. 출력되는 한 줄을 쓰십시오.",
      code: js`
const url = new URL("../list?page=2", "https://blog.example/posts/10/edit");
console.log(url.pathname + url.search);
`,
      expected: "/posts/list?page=2",
      explanation: "지금 경로 `/posts/10/edit`에서 마지막 `/` 뒤의 `edit`을 지우면 `/posts/10/`이 된다. `..`는 한 단계 위의 폴더이므로 `/posts/`가 되고, 그 뒤에 `list`를 붙이면 `url.pathname`은 `/posts/list`다. 여기에 `url.search`의 값 `?page=2`를 이어 붙인 문자열이 출력된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "해외 사용자가 https 페이지를 처음 연다. 왕복 시간은 200 ms, DNS 조회는 20 ms, 서버가 HTML을 만드는 시간은 50 ms다. HTML이 도착하면 `<head>`에서 연결한 CSS 파일과 스크립트 파일을 함께 요청한다. CSS를 받는 데 210 ms가 걸린다. `<script src>`로 연결한 스크립트는 받는 데 300 ms, 실행하는 데 100 ms가 걸린다.\n\n첫 화면이 나오는 시각을 계산하라. 그리고 코드 한 곳을 고쳐 첫 화면을 몇 ms 앞당길 수 있는지 근거와 함께 쓰라.",
      answer: md`
HTML이 도착하는 시각은 DNS 조회, TCP 연결, TLS 협상, HTTP 요청과 응답의 시간을 더한 $20 + 200 + 200 + (200 + 50) = 670$ ms다. \`<script src>\`는 파일을 받고 실행하는 동안 HTML 읽기를 멈춘다. 스크립트 실행이 $670 + 300 + 100 = 1070$ ms에 끝나야 나머지 HTML을 읽으므로 첫 화면은 1070 ms에 나온다.

스크립트에 \`defer\`를 추가하면 HTML 읽기가 멈추지 않는다. 첫 화면은 CSS가 도착하는 $670 + 210 = 880$ ms에 나오므로 $1070 - 880 = 190$ ms 빨라진다. 스크립트 실행이 끝나는 시각은 1070 ms로 같다.
`,
      keyPoints: [
        "DNS 조회, TCP 연결, TLS 협상, HTTP 요청과 응답의 시간을 더해 HTML이 도착하는 시각 670 ms를 계산했다.",
        "스크립트를 받고 실행하는 동안 HTML 읽기가 멈추므로 첫 화면이 1070 ms에 나온다고 설명했다.",
        "`defer`를 추가하면 첫 화면이 880 ms에 나와 190 ms 빨라진다고 계산했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "브라우저에서 `https://news.example/today?sort=new#sports`를 열었다. 서버가 받는 요청의 첫 줄은? 줄 끝의 HTTP 버전은 생략했다.",
      choices: ["`GET /today?sort=new#sports`", "`GET /today?sort=new`", "`GET /today`", "`GET /sports?sort=new`"],
      answer: 1,
      explanation: "요청의 첫 줄에는 경로 `/today`와 쿼리 문자열 `?sort=new`가 들어간다. `#sports`는 조각이다. 브라우저가 받은 문서 안에서 위치를 찾는 데만 쓰므로 서버로 보내지 않는다. `GET /today`에는 서버가 조건으로 쓰는 쿼리 문자열이 빠졌다. `GET /sports?sort=new`는 조각을 경로로 잘못 썼다.",
    },
    {
      key: "c2",
      question: "웹 사이트의 모든 페이지에 똑같은 메뉴를 표시하려 한다. `https://shop.example/items/3`을 포함해 어느 페이지에서 눌러도 장바구니 `https://shop.example/cart`가 열려야 한다. 메뉴의 장바구니 링크에 알맞은 값은?",
      choices: ['`href="cart"`', '`href="../cart"`', '`href="/cart"`', '`href="#cart"`'],
      answer: 2,
      explanation: "`/`로 시작하는 상대 주소는 지금 경로와 관계없이 호스트 바로 뒤에 붙으므로, 모든 페이지에서 `https://shop.example/cart`를 연다. `cart`는 `/items/3` 페이지에서 `/items/cart`를 연다. `../cart`는 이 페이지에서는 맞지만, 경로의 단계가 하나 더 많은 `/items/3/photo` 페이지에서는 `/items/cart`를 연다. `#cart`는 같은 페이지 안에서 위치만 바꾼다.",
    },
    {
      key: "c3",
      question: "처음 연결하는 서버에서 https 페이지를 연다. 왕복 시간은 100 ms, DNS 조회는 20 ms, 서버가 HTML을 만드는 시간은 50 ms다. HTML이 도착하는 시각은?",
      choices: ["150 ms", "270 ms", "370 ms", "470 ms"],
      answer: 2,
      explanation: "DNS 조회 20 ms, TCP 연결 100 ms, TLS 협상 100 ms, HTTP 요청과 응답 $100 + 50 = 150$ ms를 더하면 $20 + 100 + 100 + 150 = 370$ ms다. 150 ms는 이미 연결되어 있을 때의 값이다. 270 ms는 TCP 연결과 TLS 협상 가운데 하나를 빠뜨린 값이고, 470 ms는 왕복 시간을 한 번 더 더한 값이다.",
    },
    {
      key: "c4",
      question: "`<head>`에 `<script defer src=\"a.js\"></script>`와 `<script defer src=\"b.js\"></script>`를 이 순서로 작성했다. `b.js` 파일이 `a.js`보다 먼저 도착하면 두 스크립트는 언제, 어떤 순서로 실행되는가?",
      choices: [
        "HTML을 모두 읽은 뒤 `a.js`, `b.js` 순서로 실행한다.",
        "먼저 도착한 `b.js`를 바로 실행하고 `a.js`를 실행한다.",
        "HTML 읽기를 멈추고 `a.js`, `b.js` 순서로 실행한다.",
        "실행할 때마다 순서가 달라질 수 있다.",
      ],
      answer: 0,
      explanation: "`defer`를 추가한 스크립트는 HTML을 모두 읽은 뒤에 실행한다. 순서는 파일이 도착한 순서가 아니라 HTML에 작성한 순서를 따른다. 도착한 파일부터 바로 실행해 순서가 달라질 수 있는 것은 `async`다. 실행을 마칠 때까지 HTML 읽기를 멈추는 것은 `defer`도 `async`도 없는 `<script src>`다.",
    },
    {
      key: "c5",
      question: "페이지를 열면 흰 화면이 2초쯤 보이다가 내용이 한꺼번에 나타난다. 네트워크 탭을 보니 HTML은 0.2초에 도착했다. 가장 먼저 확인할 것은?",
      choices: [
        "본문의 이미지에 대체 텍스트(이미지를 설명하는 문자열)가 있는지",
        "주소에 조각(`#`)이 들어 있는지",
        "HTML의 문자 수가 적은지",
        "`<head>`에서 `defer` 없이 연결한 스크립트가 있는지",
      ],
      answer: 3,
      explanation: "HTML이 도착한 뒤에도 화면이 비어 있으므로, `<head>`의 스크립트가 HTML 읽기를 멈추었거나 CSS가 아직 도착하지 않았을 수 있다. 그래서 `defer` 없이 연결한 스크립트가 있는지 먼저 확인하고, 네트워크 탭에서 오래 걸린 파일을 찾는다. HTML은 이미 0.2초에 도착했으므로 문자 수는 원인이 아니다. 대체 텍스트와 조각은 첫 화면이 나오는 시각에 영향을 주지 않는다.",
    },
  ],
  references: [
    { title: "MDN · 웹페이지를 표시한다는 것: 브라우저는 어떻게 동작하는가", url: "https://developer.mozilla.org/ko/docs/Web/Performance/Guides/How_browsers_work", note: "요청에서 그리기까지의 단계를 더 자세히 설명한 문서" },
    { title: "MDN · URL이란?", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL", note: "주소의 각 부분과 상대 주소를 설명한 문서" },
    { title: "HTML Standard · The script element", url: "https://html.spec.whatwg.org/multipage/scripting.html#the-script-element", note: "async와 defer의 정확한 동작을 정한 표준 문서. 두 방법을 비교한 그림이 있다 (영문)" },
  ],
});
