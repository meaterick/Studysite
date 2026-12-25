import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-head-metadata";

export default defineLesson({
  id: "html-head-metadata",
  title: "head에 적는 문서의 정보",
  tier: "supplement",
  requires: ["html-links-paths", "html-images-media"],
  goal: "검색 결과와 공유 카드에 쓰이는 정보를 head에 적고, CSS와 스크립트를 부르는 방법에 따라 실행되는 때를 구분한다.",
  why: "주소를 메신저에 붙이면 나오는 제목과 그림, 검색 결과의 설명, 탭의 아이콘은 모두 `<head>`에서 온다. 적지 않으면 브라우저와 검색 엔진이 본문에서 아무 글이나 골라 쓴다.",
  body: md`
### 제목과 설명

\`<head>\`에는 화면에 그리지 않는 문서의 정보를 적는다.

\`\`\`html
<title>빨간 머그컵 350 ml - 예제 상점</title>
<meta name="description" content="두께 4 mm 도자기로 만든 350 ml 머그컵. 전자레인지에 쓸 수 있다.">
\`\`\`

- \`<title>\`은 탭, 즐겨찾기, 검색 결과의 제목이 된다. 페이지마다 다르게 쓰고, **이 페이지에만 있는 내용을 앞에** 적는다. 탭이 좁으면 뒤가 잘린다.
- \`description\`은 검색 결과에서 제목 아래의 설명으로 쓰일 수 있다. 검색어와 더 맞는 본문이 있으면 검색 엔진이 그 부분을 대신 보여 주기도 한다.

### 주소를 공유하면 나오는 카드

메신저와 소셜 서비스는 주소를 받으면 그 페이지의 \`<head>\`에서 **Open Graph** 정보를 읽어 카드를 만든다.

\`\`\`html
<meta property="og:title" content="빨간 머그컵 350 ml">
<meta property="og:description" content="두께 4 mm 도자기로 만든 머그컵">
<meta property="og:image" content="https://shop.example/img/cup-share.jpg">
<meta property="og:url" content="https://shop.example/items/42">
<meta property="og:type" content="website">
\`\`\`

- 이름은 \`name\`이 아니라 **\`property\`**에 적는다.
- \`og:image\`는 \`https://\`부터 적은 **절대 주소**여야 한다. 카드를 만드는 서버는 어느 페이지를 기준으로 계산할지 알 수 없는 경우가 많다.
- 이 정보를 읽는 서버는 대부분 스크립트를 실행하지 않는다. 화면을 연 뒤에 JavaScript로 넣은 값은 쓰이지 않는다.

### 대표 주소와 아이콘

| 적는 것 | 하는 일 |
| --- | --- |
| \`<link rel="canonical" href="https://shop.example/items/42">\` | 같은 내용이 여러 주소로 열릴 때 대표 주소를 알린다 |
| \`<link rel="icon" href="/icon.svg" type="image/svg+xml">\` | 탭의 아이콘 |
| \`<link rel="apple-touch-icon" href="/icon-180.png">\` | 아이폰의 홈 화면에 추가할 때의 아이콘 |
| \`<meta name="theme-color" content="#1d4ed8">\` | 휴대폰 브라우저의 위쪽 막대 색 |
| \`<meta name="robots" content="noindex">\` | 검색 결과에 넣지 말라고 알린다 |

상품 목록이 \`?sort=new\`, \`?sort=price\`처럼 여러 주소로 열리면 검색 엔진은 어느 것을 보여 줄지 알 수 없다. 대표 주소를 적으면 한 주소로 모인다. \`noindex\`는 부탁이지 잠금이 아니다. 주소를 아는 사람은 열 수 있으므로 비밀 문서를 지키는 데 쓰지 않는다.

### 스크립트가 실행되는 때

[[lesson:browser-request-render]]에서 본 것처럼 \`<head>\`의 \`<script src>\`는 받아서 실행할 때까지 HTML 읽기를 멈춘다. 방법에 따라 다음과 같이 달라진다.

| 적는 방법 | HTML 읽기 | 실행하는 때 | 여러 개의 순서 |
| --- | --- | --- | --- |
| \`<script src>\` | 멈춘다 | 받은 즉시 | 적은 순서 |
| \`<script defer src>\` | 계속한다 | HTML을 다 읽은 뒤 | 적은 순서 |
| \`<script async src>\` | 받는 동안 계속한다 | 받은 즉시 | **먼저 도착한 순서** |
| \`<script type="module" src>\` | 계속한다 | HTML을 다 읽은 뒤 | 적은 순서 |

- 화면의 요소를 다루거나 서로 이어지는 스크립트에는 \`defer\`를 쓴다.
- 방문 수를 세는 것처럼 혼자 도는 스크립트에는 \`async\`가 알맞다.

:::warn 흔한 오해: async를 붙이면 언제나 더 빠르다
\`async\` 스크립트는 받자마자 실행하므로 HTML을 읽는 도중에 끼어들 수 있다. 아직 만들어지지 않은 요소를 찾거나, 뒤에 적은 스크립트가 먼저 실행되어 필요한 함수가 없을 수 있다. 열 때마다 순서가 달라져 오류가 가끔만 난다.
:::

### 먼저 받을 것 알리기

브라우저가 늦게 알아차리는 파일은 미리 알려 준다. CSS 안에서 부르는 글꼴은 CSS를 다 읽은 뒤에야 주소를 알 수 있으므로 다음과 같이 적는다.

\`\`\`html
<link rel="preconnect" href="https://img.example">
<link rel="preload" href="/fonts/body.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
\`\`\`

\`preconnect\`는 다른 서버와의 연결만 미리 맺고, \`preload\`는 파일을 미리 받는다. 모든 파일에 적으면 먼저 받을 것이 없어지는 것과 같으므로 첫 화면에 꼭 필요한 한두 개에만 쓴다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "메신저에 상품 주소를 붙였더니 제목은 나오는데 그림이 나오지 않는다. head에는 `<meta property=\"og:image\" content=\"/img/cup.jpg\">`가 있다. 고칠 곳과 까닭을 쓰라.",
      answer: md`
\`og:image\`의 값을 \`https://shop.example/img/cup.jpg\`처럼 절대 주소로 바꾼다.

카드를 만드는 것은 사용자의 브라우저가 아니라 메신저의 서버다. 이 서버가 페이지의 \`<head>\`를 읽어 그림을 따로 받아 가는데, \`/img/cup.jpg\`만으로는 어느 서버의 파일인지 정해지지 않아 그림을 빼는 경우가 있다. 고친 뒤에도 예전 카드가 나오면 메신저가 저장해 둔 결과를 쓰는 것이므로 서비스가 제공하는 새로 고침 도구를 쓴다.
`,
      keyPoints: [
        "절대 주소로 바꾼다고 썼다.",
        "메신저의 서버가 `head`를 읽어 카드를 만든다고 썼다.",
        "상대 경로만으로는 어느 서버의 파일인지 알 수 없다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`<title>`로 가장 알맞은 것은?",
      choices: ["예제 상점", "예제 상점 | 예제 상점의 상품 상세 페이지", "환불 신청 방법 - 예제 상점", "페이지 제목"],
      answer: 2,
      explanation: "이 페이지에만 있는 내용을 앞에 적으면 탭이 여러 개 열려 있거나 제목이 잘려도 구분된다. 사이트 이름만 적거나 앞에 두면 모든 탭이 같아 보인다.",
    },
    {
      key: "c2",
      question: "`a.js`가 만든 함수를 `b.js`가 쓴다. HTML 읽기를 막지 않으면서 순서를 지키는 방법은?",
      choices: [
        "둘 다 `defer`를 붙이고 `a.js`를 먼저 적는다.",
        "둘 다 `async`를 붙이고 `a.js`를 먼저 적는다.",
        "`b.js`에만 `async`를 붙인다.",
        "둘 다 속성 없이 `<head>`에 적는다.",
      ],
      answer: 0,
      explanation: "`defer`는 HTML을 다 읽은 뒤 적은 순서대로 실행한다. `async`는 먼저 도착한 것부터 실행하므로 `b.js`가 먼저 실행될 수 있다. 속성이 없으면 순서는 지키지만 HTML 읽기를 막는다.",
    },
    {
      key: "c3",
      question: "`<meta name=\"robots\" content=\"noindex\">`를 적은 페이지에 대한 설명으로 옳은 것은?",
      choices: [
        "비밀번호가 있어야 열린다.",
        "주소를 알면 누구나 열 수 있다.",
        "서버가 요청을 거절한다.",
        "링크를 눌러도 열리지 않는다.",
      ],
      answer: 1,
      explanation: "검색 결과에 넣지 말라고 알리는 것뿐이고 접근을 막지 않는다. 보는 사람을 가리려면 서버에서 로그인과 권한을 확인해야 한다.",
    },
    {
      key: "c4",
      question: "`<link rel=\"canonical\">`이 필요한 경우는?",
      choices: [
        "CSS 파일을 여러 개 쓸 때",
        "다른 사이트에서 글꼴이나 그림을 받아 쓸 때",
        "이미지가 늦게 나올 때",
        "같은 목록이 정렬 방법마다 다른 주소로 열릴 때",
      ],
      answer: 3,
      explanation: "내용이 같은 여러 주소 가운데 대표를 알려 검색 결과가 흩어지지 않게 한다. 글꼴이나 이미지를 먼저 받는 데는 `preload`와 `preconnect`를 쓴다.",
    },
  ],
  references: [
    { title: "MDN · head에 들어가는 것", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/Webpage_metadata", note: "제목, 설명, 아이콘" },
    { title: "The Open Graph protocol", url: "https://ogp.me/", note: "카드에 쓰이는 이름의 목록 (영문)" },
    { title: "MDN · <script> 요소", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/script", note: "async와 defer의 차이" },
  ],
});
