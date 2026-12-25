import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-links-paths";

export default defineLesson({
  id: "html-links-paths",
  title: "링크와 파일의 경로",
  tier: "core",
  requires: ["html-text-content"],
  goal: "상대 경로가 가리키는 주소를 계산하고, 페이지 안의 위치와 메일, 전화로 가는 링크를 목적이 드러나는 글로 만든다.",
  why: "내 컴퓨터에서는 되던 링크와 그림이 서버에 올리면 끊어지는 일은 대부분 경로를 잘못 적어 생긴다. 계산 규칙은 이미지, CSS, 스크립트를 부르는 주소에도 똑같이 쓰인다.",
  body: md`
### 상대 경로를 계산하는 규칙

\`https://\`부터 적은 주소를 **절대 주소**, 지금 페이지의 주소를 기준으로 줄여 적은 것을 **상대 경로**라 한다. 브라우저는 다음 순서로 상대 경로를 절대 주소로 바꾼다.

1. 지금 주소의 경로에서 **마지막 \`/\` 뒤를 지운다.** 남은 부분이 기준 폴더다.
2. 그 뒤에 상대 경로를 붙인다.
3. \`./\`는 지우고, \`../\`는 바로 앞의 폴더 하나와 함께 지운다.

지금 페이지가 \`https://shop.example/guide/start.html\`이면 기준 폴더는 \`/guide/\`다.

| 적은 값 | 가리키는 주소 | 규칙 |
| --- | --- | --- |
| \`delivery.html\` | \`https://shop.example/guide/delivery.html\` | 같은 폴더의 파일 |
| \`img/box.png\` | \`https://shop.example/guide/img/box.png\` | 아래 폴더의 파일 |
| \`../index.html\` | \`https://shop.example/index.html\` | 한 단계 위의 파일 |
| \`/cart\` | \`https://shop.example/cart\` | \`/\`로 시작하면 서버의 맨 위부터 |
| \`?page=2\` | \`https://shop.example/guide/start.html?page=2\` | 경로는 두고 물음표 뒤만 바꾼다 |
| \`#faq\` | \`https://shop.example/guide/start.html#faq\` | 같은 페이지 안의 위치 |

:::warn 흔한 오해: /guide와 /guide/는 같은 주소다
마지막 \`/\` 뒤를 지우므로 기준 폴더가 다르다. \`/guide\`에서 \`start.html\`은 \`/start.html\`이고, \`/guide/\`에서는 \`/guide/start.html\`이다. 주소 끝의 \`/\` 하나 때문에 그림과 CSS가 모두 끊어지기도 한다. 아래 실험에서 비교한다.
:::

내 컴퓨터에서 파일을 바로 열면 주소가 \`file:///C:/…\`로 시작한다. 이때 \`/cart\`는 디스크의 맨 위를 가리키므로 \`/\`로 시작하는 링크는 서버로 열어야 확인할 수 있다. 폴더와 파일의 이름은 대소문자까지 맞춘다. 윈도우에서는 \`Logo.PNG\`와 \`logo.png\`가 같지만 대부분의 서버에서는 다른 파일이다.

### 페이지 안의 위치로 가기

\`#\` 뒤에 요소의 \`id\`를 적으면 그 요소가 보이는 곳으로 스크롤한다. 긴 글의 목차에 쓴다.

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

- \`id\`는 한 페이지에서 한 번만 쓴다. 빈칸을 넣지 않는다.
- \`href="#"\`는 페이지의 맨 위로 간다.
- 화면 위에 고정한 메뉴가 제목을 가리면 도착할 요소에 \`scroll-margin-top: 80px\`처럼 여유를 준다.

### 링크의 글은 목적지를 말한다

낭독기를 쓰는 사람은 링크만 모아 훑어보기도 한다. "여기", "더 보기"가 열 번 나오면 어디로 가는지 구분할 수 없다.

| 고치기 전 | 고친 뒤 |
| --- | --- |
| 환불 규정은 \`<a>여기</a>\`를 누르세요 | \`<a>환불 규정</a>\`을 확인하세요 |
| \`<a>https://shop.example/help/42</a>\` | \`<a>파손된 상품 교환 방법</a>\` |
| \`<a><img src="cart.svg"></a>\` | \`<a><img src="cart.svg" alt="장바구니"></a>\` |

그림만 넣은 링크는 그림의 \`alt\`가 링크의 이름이 된다.

### 새 창, 메일, 전화, 내려받기

\`\`\`html
<a href="https://map.example/shop" target="_blank" rel="noopener">매장 지도(새 창)</a>
<a href="mailto:help@shop.example">help@shop.example</a>
<a href="tel:+82212345678">02-1234-5678</a>
<a href="/files/price.pdf" download>가격표(PDF, 1.2MB)</a>
\`\`\`

- \`target="_blank"\`는 새 탭에서 연다. 뒤로 가기가 통하지 않으므로 꼭 필요할 때만 쓰고, 새 창이 열린다는 사실을 글로 알린다.
- \`rel="noopener"\`는 열린 페이지가 원래 창을 조종하지 못하게 한다. 요즘 브라우저는 \`_blank\`에 기본으로 적용하지만, 옛 브라우저를 위해 함께 적는다.
- 전화번호는 나라 번호부터 붙여 적으면 다른 나라에서도 걸린다. 한국 번호는 앞의 0을 빼고 \`+82\`를 붙인다.
- 파일로 가는 링크에는 형식과 크기를 적는다.

링크 안에는 제목이나 그림, 문단을 넣을 수 있다. 하지만 다른 링크나 버튼은 넣을 수 없다. 어느 것을 눌렀는지 정할 수 없기 때문이다.
`,
  experiment: {
    title: "상대 경로가 가리키는 주소",
    diagram: "html-url-resolve",
    instructions: md`
1. 지금 주소를 \`/guide/start.html\`에 두고 링크를 \`delivery.html\`, \`../index.html\`, \`/cart\`로 바꾸며 단계마다 남는 경로를 기록하십시오.
2. 링크를 \`delivery.html\`로 두고 지금 주소를 \`/guide/\`와 \`/guide\`로 바꾸어 결과를 비교하십시오.
3. 지금 주소가 \`/guide/\`일 때 \`../../img/logo.png\`가 가리키는 곳을 먼저 예상한 뒤 확인하십시오.
`,
    expected: md`
- 기준 폴더는 셋 다 \`/guide/\`이고 결과는 \`/guide/delivery.html\`, \`/index.html\`, \`/cart\`다. \`/\`로 시작하면 기준 폴더를 쓰지 않는다.
- \`/guide/\`에서는 \`/guide/delivery.html\`, \`/guide\`에서는 \`/delivery.html\`이다. 마지막 \`/\` 뒤의 \`guide\`가 파일 이름으로 여겨져 지워진다.
- \`../\`가 하나 남지만 맨 위보다 더 올라가지 않으므로 \`/img/logo.png\`가 된다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`https://blog.example/2026/03/`에서 `<img src=\"img/cat.png\">`가 보이다가, 주소를 `https://blog.example/2026/03`으로 바꾸자 보이지 않는다. 두 경우에 요청하는 주소를 쓰고, 주소가 바뀌어도 보이게 하는 방법을 쓰라.",
      answer: md`
- \`/2026/03/\`일 때: 기준 폴더가 \`/2026/03/\`이므로 \`https://blog.example/2026/03/img/cat.png\`를 요청한다.
- \`/2026/03\`일 때: 마지막 \`/\` 뒤의 \`03\`을 지우므로 기준 폴더가 \`/2026/\`이 되고, \`https://blog.example/2026/img/cat.png\`를 요청한다. 그런 파일이 없어 보이지 않는다.

\`src="/2026/03/img/cat.png"\`처럼 \`/\`로 시작하는 경로를 쓰면 지금 주소의 끝이 바뀌어도 같은 파일을 가리킨다.
`,
      keyPoints: [
        "두 경우의 요청 주소를 모두 바르게 구했다.",
        "마지막 `/` 뒤를 지우는 규칙으로 까닭을 설명했다.",
        "`/`로 시작하는 경로(또는 절대 주소)를 해결책으로 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "지금 주소가 `https://a.example/docs/web/css.html`일 때 `../img/flow.png`가 가리키는 주소는?",
      choices: [
        "`https://a.example/img/flow.png`",
        "`https://a.example/docs/web/img/flow.png`",
        "`https://a.example/docs/img/flow.png`",
        "`https://a.example/docs/web/../img/flow.png`",
      ],
      answer: 2,
      explanation: "기준 폴더 `/docs/web/`에서 한 단계 올라가면 `/docs/`이고, 그 아래의 `img/flow.png`다. `/img/flow.png`가 되려면 `../../`이나 `/`로 시작해야 한다.",
    },
    {
      key: "c2",
      question: "지금 주소가 `https://a.example/shop`일 때 `list.html`이 가리키는 주소는?",
      choices: [
        "`https://a.example/list.html`",
        "`https://a.example/shop/list.html`",
        "`https://a.example/shoplist.html`",
        "`https://a.example/shop?list.html`",
      ],
      answer: 0,
      explanation: "마지막 `/` 뒤의 `shop`이 지워지므로 기준 폴더는 `/`다. `/shop/list.html`이 되려면 지금 주소가 `/shop/`으로 끝나야 한다.",
    },
    {
      key: "c3",
      question: "`<a href=\"#price\">`를 눌러도 화면이 움직이지 않는다. 먼저 확인할 것은?",
      choices: [
        "링크에 `target=\"_self\"`가 있는지",
        "`price.html` 파일이 있는지",
        "서버가 `#price`를 처리하는지",
        "`id=\"price\"`인 요소가 있는지",
      ],
      answer: 3,
      explanation: "`#` 뒤의 글과 같은 `id`를 가진 요소로 스크롤한다. `#` 뒤는 서버로 보내지 않으므로 서버와 관계가 없고, 다른 파일을 여는 것도 아니다.",
    },
    {
      key: "c4",
      question: "링크의 글로 가장 알맞은 것은?",
      choices: [
        "자세한 내용은 [여기]를 누르세요",
        "[2026년 3월 휴관일 안내]",
        "[https://lib.example/notice/381]",
        "[클릭!]",
      ],
      answer: 1,
      explanation: "링크만 따로 읽어도 어디로 가는지 알 수 있어야 한다. \"여기\"와 \"클릭\"은 앞뒤 글이 없으면 뜻이 없고, 주소를 그대로 읽는 것도 목적지를 알려 주지 않는다.",
    },
    {
      key: "c5",
      question: "`02-1234-5678`에 거는 링크로 알맞은 것은?",
      choices: [
        "`href=\"tel:+82212345678\"`",
        "`href=\"tel:+82021234567\"`",
        "`href=\"call:02-1234-5678\"`",
        "`href=\"02-1234-5678\"`",
      ],
      answer: 0,
      explanation: "나라 번호 +82 뒤에는 지역 번호의 맨 앞 0을 빼고 적는다. `tel:`이 없으면 `02-1234-5678`이라는 이름의 파일로 가는 상대 경로가 된다.",
    },
  ],
  references: [
    { title: "MDN · 링크 만들기", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content/Creating_links", note: "경로와 문서 안 링크의 예" },
    { title: "MDN · <a> 요소", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/a", note: "target, rel, download 속성" },
    { title: "WCAG 2.2 · Link Purpose (In Context)", url: "https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html", note: "링크의 글이 목적을 드러내야 하는 까닭과 예 (영문)" },
  ],
});
