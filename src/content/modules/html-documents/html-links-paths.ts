import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-links-paths";

export default defineLesson({
  id: "html-links-paths",
  title: "링크와 파일의 경로",
  tier: "core",
  requires: ["html-text-content"],
  goal: "상대 경로가 가리키는 주소를 단계별로 계산한다. 페이지 안의 위치, 메일, 전화로 연결하는 링크를 만들고, 링크의 텍스트만 읽어도 목적지를 알 수 있게 작성한다.",
  why: "내 컴퓨터에서는 잘 열리던 링크와 이미지가 웹 사이트에 올린 뒤에는 열리지 않는 일이 있다. 대부분은 파일의 위치를 잘못 적었기 때문이다. 브라우저가 위치를 계산하는 규칙을 알면 원인을 찾아 고칠 수 있다. 링크, 이미지, CSS, JavaScript 파일의 위치를 모두 같은 규칙으로 계산한다.",
  body: md`
### 파일의 위치를 적는 두 가지 방법

웹 사이트의 파일은 여러 폴더에 나뉘어 있다. 링크를 만들려면 연결할 파일이 어디에 있는지 적어야 한다. 파일이나 웹 페이지의 위치를 나타내는 문자열을 **경로(path)**라 하며, 폴더 이름을 \`/\`로 구분해 적는다. \`/guide/start.html\`은 \`guide\` 폴더 안에 있는 \`start.html\` 파일을 가리킨다.

링크의 \`href\`와 이미지의 \`src\`에는 위치를 두 가지 방법으로 적을 수 있다.

- **절대 주소(absolute URL)**: \`https://shop.example/guide/start.html\`처럼 프로토콜과 호스트부터 모두 적은 주소다.
- **상대 경로(relative path)**: 지금 열려 있는 페이지의 위치를 기준으로 적은 경로다. [[lesson:browser-request-render]]에서 배운 상대 주소의 한 종류다. 같은 폴더에 있는 파일은 \`delivery.html\`처럼 이름만 적는다.

상대 경로를 사용하면 사이트의 호스트 이름이 바뀌어도 링크를 고치지 않아도 된다. 그 대신 같은 상대 경로라도 어느 페이지에 적었는지에 따라 가리키는 파일이 달라진다.

### 상대 경로를 계산하는 규칙

브라우저는 다음 순서로 상대 경로를 절대 주소로 바꾼다. 경로에서 \`./\`는 지금 폴더를, \`../\`는 한 단계 위의 폴더를 뜻한다.

1. 지금 페이지의 경로에서 **마지막 \`/\` 뒤를 지운다.** 남은 부분을 **기준 폴더**라 한다.
2. 기준 폴더 뒤에 상대 경로를 붙인다.
3. \`./\`는 지운다. \`../\`는 바로 앞의 폴더 이름 하나와 함께 지운다.
4. 앞에 프로토콜과 호스트를 붙인다.

지금 페이지가 \`https://shop.example/guide/start.html\`이고 링크에 \`../index.html\`을 적었다면 다음과 같이 계산한다.

| 단계 | 결과 |
| --- | --- |
| 1. 마지막 \`/\` 뒤의 \`start.html\`을 지운다 | \`/guide/\` |
| 2. 상대 경로를 붙인다 | \`/guide/../index.html\` |
| 3. \`../\`를 앞의 \`guide/\`와 함께 지운다 | \`/index.html\` |
| 4. 프로토콜과 호스트를 붙인다 | \`https://shop.example/index.html\` |

\`/\`로 시작하는 경로에도 프로토콜과 호스트는 없지만, 상대 경로와 달리 기준 폴더를 사용하지 않는다. 호스트 바로 뒤, 곧 사이트의 맨 위 폴더부터 전체 경로를 적은 것이다. 그래서 어느 페이지에 적어도 같은 파일을 가리킨다.

같은 페이지에서 여러 값이 각각 어느 주소를 가리키는지 비교하면 다음과 같다.

| 링크에 적은 값 | 가리키는 주소 | 뜻 |
| --- | --- | --- |
| \`delivery.html\` | \`https://shop.example/guide/delivery.html\` | 같은 폴더의 파일 |
| \`img/box.png\` | \`https://shop.example/guide/img/box.png\` | 기준 폴더 안의 \`img\` 폴더에 있는 파일 |
| \`../index.html\` | \`https://shop.example/index.html\` | 한 단계 위 폴더의 파일 |
| \`/cart\` | \`https://shop.example/cart\` | 맨 위 폴더부터 적은 경로 |
| \`?page=2\` | \`https://shop.example/guide/start.html?page=2\` | 경로는 그대로 두고 쿼리 문자열만 바꾼다 |
| \`#faq\` | \`https://shop.example/guide/start.html#faq\` | 같은 페이지 안의 위치 |

:::warn 흔한 오해: /guide와 /guide/는 같은 주소다
마지막 \`/\` 뒤를 지우므로 기준 폴더가 서로 다르다. \`/guide\`에서는 \`guide\`가 지워져 기준 폴더가 \`/\`이고, \`/guide/\`에서는 지울 것이 없어 \`/guide/\`다. 따라서 \`start.html\`은 각각 \`/start.html\`과 \`/guide/start.html\`을 가리킨다. 주소 끝의 \`/\` 하나가 달라져 이미지와 CSS가 모두 적용되지 않기도 한다. 아래 실험에서 비교한다.
:::

### 내 컴퓨터와 서버의 차이

내 컴퓨터에 있는 HTML 파일을 더블클릭해 열면 브라우저는 서버를 거치지 않고 파일을 직접 읽는다. 주소는 \`https://\`가 아니라 \`file:///\`로 시작하며, Windows에서는 \`file:///C:/…\`처럼 표시된다. 이때 \`/cart\`는 사이트의 맨 위 폴더가 아니라 C 드라이브 같은 저장 장치의 맨 위 폴더를 가리킨다. 그래서 \`/\`로 시작하는 링크는 페이지를 서버에서 열어야 확인할 수 있다.

폴더와 파일의 이름은 대문자와 소문자까지 똑같이 적는다. Windows에서는 \`Logo.PNG\`와 \`logo.png\`를 같은 파일로 취급하지만, 대부분의 서버에서는 서로 다른 파일로 취급한다. 내 컴퓨터에서 보이던 이미지가 서버에서 보이지 않으면 이름의 대소문자부터 확인한다.

### 페이지 안의 위치로 이동하기

긴 문서에서는 원하는 부분으로 바로 이동하는 링크가 필요하다. \`href\`에 \`#\`과 요소의 \`id\`를 적으면 브라우저가 그 요소가 있는 곳까지 스크롤한다. \`<a href="#refund">\`를 누르면 \`id="refund"\`인 요소로 이동한다.

다음 코드에서는 두 링크를 눌러 이동한 뒤 배경색이 바뀌는 부분을 확인한다. CSS의 \`:target\`은 주소의 \`#\` 뒤와 \`id\`가 같은 요소를 선택한다. \`min-height\`는 요소의 최소 높이이며, 여기서는 스크롤할 만큼 구역을 길게 만들려고 지정했다.

\`\`\`html-run
<style>
  section { min-height: 160px; }
  :target { background: lightyellow; }   /* 주소의 #과 id가 같은 요소 */
</style>

<nav>
  <a href="#refund">환불 규정</a> · <a href="#ship">배송 기간</a>
</nav>

<section id="ship">
  <h2>배송 기간</h2>
  <p>결제한 날부터 2~3일 걸린다.</p>
</section>
<section id="refund">
  <h2>환불 규정</h2>
  <p>받은 날부터 7일 안에 신청한다. <a href="#">맨 위로</a></p>
</section>
\`\`\`

'환불 규정' 링크를 누르면 주소 끝이 \`#refund\`로 바뀐다. 그러면 \`id="refund"\`인 \`<section>\`이 \`:target\` 규칙에 해당하므로 배경이 연한 노란색이 된다.

- 한 페이지에서 같은 \`id\`를 두 번 사용하지 않는다. \`id\`에는 공백을 넣지 않는다.
- \`href="#"\`는 페이지의 맨 위로 이동한다.
- 화면 위쪽에 고정된 메뉴가 있으면 이동한 제목이 메뉴에 가려진다. 이동할 요소에 \`scroll-margin-top: 80px\`을 지정하면 그 요소의 위쪽에 80 px의 공간을 두고 스크롤을 멈춘다.

### 링크 텍스트로 목적지 알리기

\`<a>\`와 \`</a>\` 사이에 있는 텍스트를 **링크 텍스트(link text)**라 한다. 스크린 리더를 쓰는 사용자는 페이지의 링크만 모아서 듣기도 한다. 이때 "여기"나 "더 보기"가 열 번 나오면 각 링크가 어디로 연결되는지 구분할 수 없다. 링크 텍스트만 읽어도 목적지를 알 수 있어야 한다. 다음 표는 링크 텍스트를 고친 예이며, 코드의 \`href\`는 생략했다.

| 고치기 전 | 고친 뒤 |
| --- | --- |
| 환불 규정은 \`<a>여기</a>\`를 누르세요 | \`<a>환불 규정</a>\`을 확인하세요 |
| \`<a>https://shop.example/help/42</a>\` | \`<a>파손된 상품 교환 방법</a>\` |
| \`<a><img src="cart.svg"></a>\` | \`<a><img src="cart.svg" alt="장바구니"></a>\` |

셋째 줄처럼 이미지만 있는 링크는 링크 텍스트가 없다. 이때는 이미지의 대체 텍스트인 \`alt\`의 값이 링크의 이름으로 사용된다.

### 새 탭, 메일, 전화, 파일 저장

링크는 다른 페이지를 여는 것 말고도 여러 동작을 할 수 있다. 다음 코드의 네 링크는 차례로 새 탭에서 페이지를 열고, 메일을 작성하고, 전화를 걸고, 파일을 저장한다.

\`\`\`html
<a href="https://map.example/shop" target="_blank" rel="noopener">매장 지도(새 탭)</a>
<a href="mailto:help@shop.example">help@shop.example</a>
<a href="tel:+82212345678">02-1234-5678</a>
<a href="/files/price.pdf" download>가격표(PDF, 1.2MB)</a>
\`\`\`

| 표기 | 동작 |
| --- | --- |
| \`target="_blank"\` | 페이지를 새 탭에서 연다. |
| \`rel="noopener"\` | 새 탭에 열린 페이지가 원래 탭의 주소를 바꾸지 못하게 한다. |
| \`mailto:\` 뒤에 메일 주소 | 메일 프로그램을 열고 받는 사람에 그 주소를 입력한다. |
| \`tel:\` 뒤에 전화번호 | 전화를 거는 프로그램을 열고 그 번호를 입력한다. |
| \`download\` | 파일을 화면에 열지 않고 저장한다. |

- 새 탭에서는 뒤로 가기 버튼으로 원래 페이지에 돌아갈 수 없다. \`target="_blank"\`는 꼭 필요할 때만 사용하고, 링크 텍스트에 새 탭이 열린다고 적는다.
- 최신 브라우저는 \`target="_blank"\`인 링크에 \`noopener\`를 자동으로 적용한다. 오래된 브라우저를 위해 \`rel="noopener"\`를 함께 적는다.
- 전화번호는 나라 번호부터 적으면 다른 나라에서도 걸 수 있다. 한국의 나라 번호는 \`+82\`이고, 지역 번호의 맨 앞 0은 뺀다. 그래서 \`02-1234-5678\`은 \`+82212345678\`이 된다.
- 파일로 연결하는 링크에는 파일의 형식과 크기를 함께 적는다.

\`<a>\` 안에는 제목, 이미지, 문단을 넣을 수 있지만 다른 링크나 버튼은 넣을 수 없다. 링크 안의 버튼을 누르면 링크와 버튼 가운데 어느 쪽을 누른 것인지 정할 수 없기 때문이다.
`,
  experiment: {
    title: "상대 경로가 가리키는 주소",
    diagram: "html-url-resolve",
    instructions: md`
1. "지금 주소의 경로"를 \`/guide/start.html\`로 둡니다. "링크의 href 값"을 \`delivery.html\`, \`../index.html\`, \`/cart\`로 차례로 바꾸면서 단계마다 남는 경로를 기록하십시오.
2. "링크의 href 값"을 \`delivery.html\`로 둡니다. "지금 주소의 경로"를 \`/guide/\`와 \`/guide\`로 바꾸어 결과를 비교하십시오.
3. "지금 주소의 경로"가 \`/guide/\`일 때 \`../../img/logo.png\`가 가리키는 경로를 먼저 예상한 뒤 확인하십시오.
`,
    expected: md`
- 지금 주소가 같으므로 기준 폴더는 모두 \`/guide/\`입니다. 결과는 차례로 \`/guide/delivery.html\`, \`/index.html\`, \`/cart\`입니다. \`/cart\`는 \`/\`로 시작하므로 기준 폴더를 사용하지 않습니다.
- \`/guide/\`에서는 \`/guide/delivery.html\`이고, \`/guide\`에서는 \`/delivery.html\`입니다. \`/guide\`에서는 마지막 \`/\` 뒤에 있는 \`guide\`를 파일 이름으로 취급해 지우기 때문입니다.
- 첫 \`../\`는 \`guide/\`와 함께 지워집니다. 둘째 \`../\`는 함께 지울 폴더가 없습니다. 맨 위 폴더보다 위로는 올라가지 않으므로 결과는 \`/img/logo.png\`입니다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "주소가 `https://blog.example/2026/03/`인 페이지에 `<img src=\"img/cat.png\">`가 있고 이미지가 보인다. 이 페이지의 주소를 `https://blog.example/2026/03`으로 바꾸자 이미지가 보이지 않는다. 두 경우에 브라우저가 요청하는 이미지의 주소와 그렇게 계산되는 이유를 쓰라. 페이지의 주소가 이렇게 바뀌어도 이미지가 보이게 하는 방법도 쓰라.",
      answer: md`
- 주소가 \`/2026/03/\`으로 끝날 때: 마지막 \`/\` 뒤에 지울 것이 없으므로 기준 폴더는 \`/2026/03/\`이다. 브라우저는 \`https://blog.example/2026/03/img/cat.png\`를 요청한다.
- 주소가 \`/2026/03\`으로 끝날 때: 마지막 \`/\` 뒤의 \`03\`을 지우므로 기준 폴더는 \`/2026/\`이다. 브라우저는 \`https://blog.example/2026/img/cat.png\`를 요청한다. 이 위치에는 파일이 없으므로 이미지가 보이지 않는다.

\`src="/2026/03/img/cat.png"\`처럼 \`/\`로 시작하는 경로를 쓰면 기준 폴더를 사용하지 않는다. 따라서 페이지 주소의 끝이 바뀌어도 같은 파일을 요청한다.
`,
      keyPoints: [
        "두 경우에 요청하는 주소를 모두 바르게 구했다.",
        "마지막 `/` 뒤를 지워 기준 폴더를 정한다는 규칙으로 이유를 설명했다.",
        "`/`로 시작하는 경로(또는 절대 주소)를 해결 방법으로 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "지금 페이지의 주소는 `https://a.example/docs/web/css.html`이다. 이 페이지에 적은 `../img/flow.png`가 가리키는 주소는?",
      choices: [
        "`https://a.example/img/flow.png`",
        "`https://a.example/docs/web/img/flow.png`",
        "`https://a.example/docs/img/flow.png`",
        "`https://a.example/docs/web/../img/flow.png`",
      ],
      answer: 2,
      explanation: "마지막 `/` 뒤의 `css.html`을 지우면 기준 폴더는 `/docs/web/`이다. `../`를 앞의 `web/`과 함께 지우면 `/docs/`가 남고, 그 뒤에 `img/flow.png`를 붙인다.\n\n`/img/flow.png`는 두 단계를 올라간 결과이므로 `../../img/flow.png`라고 적어야 한다. `/docs/web/img/flow.png`는 `../` 없이 `img/flow.png`라고 적었을 때의 결과다. 브라우저는 `../`를 계산해 지우므로 주소에 `../`가 남지 않는다.",
    },
    {
      key: "c2",
      question: "지금 페이지의 주소는 `https://a.example/shop`이다. 이 페이지에 적은 `list.html`이 가리키는 주소는?",
      choices: [
        "`https://a.example/list.html`",
        "`https://a.example/shop/list.html`",
        "`https://a.example/shoplist.html`",
        "`https://a.example/shop?list.html`",
      ],
      answer: 0,
      explanation: "마지막 `/` 뒤의 `shop`을 지우면 기준 폴더는 `/`다. 그 뒤에 `list.html`을 붙인다.\n\n`/shop/list.html`은 지금 주소가 `/shop/`으로 끝날 때의 결과다. 상대 경로는 `shop`을 지운 뒤에 붙이므로 `shoplist.html`이 되지 않는다. `?` 뒤에 붙는 것은 `?`로 시작하는 값을 적었을 때뿐이다.",
    },
    {
      key: "c3",
      question: "`<a href=\"#price\">`로 만든 링크를 눌러도 화면이 이동하지 않는다. 가장 먼저 확인할 것은?",
      choices: [
        "링크에 `target=\"_self\"`가 있는지",
        "`price.html` 파일이 있는지",
        "서버가 `#price`를 처리하는지",
        "페이지에 `id=\"price\"`인 요소가 있는지",
      ],
      answer: 3,
      explanation: "브라우저는 `#` 뒤의 문자열과 `id`가 같은 요소를 찾아 그곳으로 스크롤한다. 같은 `id`를 가진 요소가 없으면 이동하지 않는다.\n\n`target=\"_self\"`는 지금 탭에서 연다는 뜻으로, 적지 않아도 기본으로 적용된다. `#price`는 다른 파일이 아니라 같은 페이지 안의 위치이므로 `price.html`과 관계가 없다. `#` 뒤는 서버로 전송되지 않으므로 서버의 처리와도 관계가 없다.",
    },
    {
      key: "c4",
      question: "다음에서 대괄호로 표시한 부분이 링크 텍스트다. 목적지를 가장 잘 알려 주는 것은?",
      choices: [
        "자세한 내용은 [여기]를 누르세요",
        "[2026년 3월 휴관일 안내]",
        "[https://lib.example/notice/381]",
        "[클릭!]",
      ],
      answer: 1,
      explanation: "\"2026년 3월 휴관일 안내\"는 링크 텍스트만 읽어도 어떤 페이지로 연결되는지 알 수 있다.\n\n\"여기\"와 \"클릭!\"은 앞뒤 문장이 없으면 무엇을 여는 링크인지 알 수 없다. 주소를 그대로 적은 링크는 그 페이지에 어떤 내용이 있는지 알려 주지 않는다.",
    },
    {
      key: "c5",
      question: "서울의 전화번호 `02-1234-5678`로 전화를 거는 링크를 만든다. 다른 나라에서도 걸 수 있는 `href`는?",
      choices: [
        "`href=\"tel:+82212345678\"`",
        "`href=\"tel:+82021234567\"`",
        "`href=\"call:02-1234-5678\"`",
        "`href=\"02-1234-5678\"`",
      ],
      answer: 0,
      explanation: "전화를 거는 링크는 `tel:`로 시작한다. 나라 번호 `+82` 뒤에는 지역 번호 02에서 맨 앞의 0을 뺀 2부터 적는다.\n\n`tel:+82021234567`은 0을 빼지 않았고 마지막 숫자 8도 빠졌다. `call:`은 전화를 거는 표기가 아니다. `02-1234-5678`만 적으면 브라우저는 이 이름의 파일을 가리키는 상대 경로로 처리한다.",
    },
  ],
  references: [
    { title: "MDN · 링크 만들기", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/Creating_links", note: "경로를 적는 방법과 페이지 안의 위치로 이동하는 링크의 예" },
    { title: "MDN · <a> 요소", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/a", note: "`target`, `rel`, `download` 속성의 뜻" },
    { title: "WCAG 2.2 · Link Purpose (In Context)", url: "https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html", note: "링크 텍스트로 목적지를 알 수 있어야 하는 이유와 예 (영문)" },
  ],
});
