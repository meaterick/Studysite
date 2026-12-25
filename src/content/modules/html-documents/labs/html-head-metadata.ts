import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "공유 카드가 나오는 강좌 페이지",
    prompt: md`
강좌 페이지의 \`<head>\`를 완성합니다. 페이지의 대표 주소는 \`https://class.example/pottery\`입니다. \`<body>\`는 그대로 둡니다.

- 문서의 언어는 한국어이고, 제목은 \`주말 도자기 교실 - 예제 공방\`입니다.
- 설명(\`description\`)에는 \`4주 과정\`이라는 말이 들어갑니다.
- 공유 카드의 제목은 \`주말 도자기 교실\`, 그림은 \`/img/pottery.jpg\` 파일입니다. 카드의 주소는 대표 주소와 같습니다.
- 대표 주소를 알리고, 탭의 아이콘으로 \`/icon.svg\`를 씁니다.
`,
    starter: html`
<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>제목 없음</title>
  <!-- TODO: 설명, 공유 카드, 대표 주소, 아이콘을 적습니다. -->
</head>
<body>
  <h1>주말 도자기 교실</h1>
  <p>매주 토요일 10시, 4주 동안 컵과 접시를 만든다.</p>
</body>
</html>
`,
    tests: js`
const meta = (selector) => { const el = document.querySelector("head " + selector); return el ? el.getAttribute("content") : null; };
const link = (rel) => { const el = Array.from(document.querySelectorAll("head link")).find((l) => l.rel.split(/\s+/).includes(rel)); return el ? el.getAttribute("href") : null; };

test("언어와 제목", () => {
  equal(document.documentElement.lang, "ko", "html 요소의 lang");
  equal(document.title, "주말 도자기 교실 - 예제 공방");
});

test("설명: 과정의 길이를 알려 준다", () => {
  const description = meta('meta[name="description"]');
  ok(description, 'name="description"인 meta가 없거나 content가 비어 있습니다.');
  ok(description.includes("4주 과정"), "설명에 '4주 과정'이 들어 있어야 합니다. 지금 값: " + show(description));
});

test("공유 카드: 제목과 주소", () => {
  equal(meta('meta[property="og:title"]'), "주말 도자기 교실", 'property="og:title"의 content입니다. name이 아니라 property에 적습니다.');
  equal(meta('meta[property="og:url"]'), "https://class.example/pottery", 'property="og:url"의 content입니다.');
});

test("공유 카드: 그림은 절대 주소다", () => {
  equal(meta('meta[property="og:image"]'), "https://class.example/img/pottery.jpg", "카드를 만드는 서버가 받을 수 있게 https://부터 적습니다.");
});

test("대표 주소와 아이콘", () => {
  equal(link("canonical"), "https://class.example/pottery", 'rel="canonical"인 link의 href');
  equal(link("icon"), "/icon.svg", 'rel="icon"인 link의 href');
});

test("지금 있던 정보와 본문은 그대로다", () => {
  ok(document.querySelector("head meta[charset]") && document.querySelector('head meta[name="viewport"]'), "charset과 viewport를 지우지 않습니다.");
  equal(text("h1"), "주말 도자기 교실");
});
`,
    hints: [
      "정보마다 쓰는 태그가 다릅니다. 글로 된 정보는 `meta`, 다른 파일이나 주소를 가리키는 것은 `link`에 적습니다.",
      "`description`은 `name`에, 공유 카드의 이름은 `property`에 적습니다. 카드의 그림에는 서버 이름까지 붙입니다.",
      "`<meta property=\"og:image\" content=\"https://class.example/img/pottery.jpg\">`, `<link rel=\"canonical\" href=\"https://class.example/pottery\">`, `<link rel=\"icon\" href=\"/icon.svg\" type=\"image/svg+xml\">`를 씁니다.",
    ],
    solution: html`
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>주말 도자기 교실 - 예제 공방</title>
  <meta name="description" content="토요일 오전에 컵과 접시를 만드는 4주 과정. 재료비가 포함되어 있다.">
  <meta property="og:title" content="주말 도자기 교실">
  <meta property="og:url" content="https://class.example/pottery">
  <meta property="og:image" content="https://class.example/img/pottery.jpg">
  <link rel="canonical" href="https://class.example/pottery">
  <link rel="icon" href="/icon.svg" type="image/svg+xml">
</head>
<body>
  <h1>주말 도자기 교실</h1>
  <p>매주 토요일 10시, 4주 동안 컵과 접시를 만든다.</p>
</body>
</html>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "스크립트를 부르는 방법 고르기",
    prompt: md`
네 스크립트가 모두 \`<head>\`에서 HTML 읽기를 막고 있습니다. 하는 일에 맞게 \`defer\`나 \`async\`를 붙입니다. 파일의 순서도 필요하면 바꿉니다.

| 파일 | 하는 일 |
| --- | --- |
| \`cart.js\` | \`format.js\`가 만든 함수를 써서 장바구니 화면을 채웁니다 |
| \`format.js\` | 금액을 글로 바꾸는 함수를 만듭니다 |
| \`visits.js\` | 방문 수를 셉니다. 다른 파일이나 화면과 관계가 없습니다 |
| \`theme.js\` | 화면이 그려지기 전에 어두운 테마인지 정합니다. **막는 것이 맞으므로 그대로 둡니다** |

- \`body.woff2\` 글꼴은 첫 화면의 제목에 쓰입니다. 글꼴 파일을 미리 받도록 알립니다. 파일의 주소는 \`/fonts/body.woff2\`입니다.
`,
    starter: html`
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <title>장바구니 - 예제 상점</title>
  <!-- TODO: 글꼴을 미리 받게 합니다. -->
  <link rel="stylesheet" href="/style.css">
  <script src="/theme.js"></script>
  <!-- TODO: 실행되는 때를 정합니다. -->
  <script src="/cart.js"></script>
  <script src="/format.js"></script>
  <script src="/visits.js"></script>
</head>
<body>
  <h1>장바구니</h1>
</body>
</html>
`,
    tests: js`
const script = (name) => { const el = document.querySelector('script[src="/' + name + '"]'); ok(el, name + "을 부르는 script가 없습니다."); return el; };
const when = (name) => { const el = script(name); return el.type === "module" ? "module" : el.hasAttribute("async") ? "async" : el.hasAttribute("defer") ? "defer" : "막음"; };

test("theme.js: 화면을 그리기 전에 실행한다", () => {
  equal(when("theme.js"), "막음", "theme.js를 부르는 방법");
});

test("cart.js와 format.js: HTML을 다 읽은 뒤 실행한다", () => {
  equal([when("cart.js"), when("format.js")], ["defer", "defer"], "차례로 cart.js와 format.js를 부르는 방법");
});

test("format.js가 cart.js보다 먼저 실행된다", () => {
  ok(script("format.js").compareDocumentPosition(script("cart.js")) & Node.DOCUMENT_POSITION_FOLLOWING, "defer는 적은 순서대로 실행하므로 format.js를 먼저 적습니다.");
});

test("visits.js: 도착하는 대로 혼자 실행한다", () => {
  equal(when("visits.js"), "async", "visits.js를 부르는 방법");
});

test("글꼴: 미리 받는다", () => {
  const font = document.querySelector('head link[href="/fonts/body.woff2"]');
  ok(font, "글꼴을 가리키는 link가 없습니다.");
  equal([font.rel, font.getAttribute("as")], ["preload", "font"], "차례로 rel과 as입니다.");
  ok(font.hasAttribute("crossorigin"), "글꼴은 crossorigin이 없으면 미리 받은 파일을 쓰지 않고 다시 받습니다.");
});
`,
    hints: [
      "파일마다 '화면이나 다른 파일이 필요한가'를 묻습니다. 필요하면 `defer`, 혼자 돌아도 되면 `async`입니다.",
      "`defer`를 붙여도 적은 순서대로 실행합니다. 함수를 만드는 파일이 쓰는 파일보다 앞에 있어야 합니다.",
      "`<script defer src=\"/format.js\"></script>`를 `cart.js`보다 먼저 적습니다. 글꼴은 `<link rel=\"preload\" href=\"/fonts/body.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>`입니다.",
    ],
    solution: html`
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <title>장바구니 - 예제 상점</title>
  <link rel="preload" href="/fonts/body.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/style.css">
  <script src="/theme.js"></script>
  <script defer src="/format.js"></script>
  <script defer src="/cart.js"></script>
  <script async src="/visits.js"></script>
</head>
<body>
  <h1>장바구니</h1>
</body>
</html>
`,
  },
]);
