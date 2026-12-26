import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "공유 카드가 나오는 강좌 페이지",
    prompt: md`
도자기 강좌를 소개하는 페이지의 \`<head>\`를 완성합니다. 완성하면 검색 결과와 공유 카드에 강좌의 제목, 설명, 그림이 표시될 수 있습니다. \`<body>\`는 수정하지 않습니다.

**페이지의 정보**

| 정보 | 값 |
| --- | --- |
| 문서의 언어 | 한국어 |
| 문서의 제목 | \`주말 도자기 교실 - 예제 공방\` |
| 대표 주소 | \`https://class.example/pottery\` |
| 공유 카드의 제목 | \`주말 도자기 교실\` |
| 공유 카드의 그림 | 대표 주소와 같은 서버의 \`/img/pottery.jpg\` 파일 |
| 탭의 아이콘 | \`/icon.svg\` |

**규칙**

1. \`<html>\`에 문서의 언어를 지정하고, \`<title>\`의 내용을 표의 제목으로 바꿉니다.
2. 페이지의 설명(\`description\`)을 추가합니다. 문장은 자유롭게 쓰되 \`4주 과정\`이라는 말을 넣습니다.
3. 공유 카드의 제목(\`og:title\`), 주소(\`og:url\`), 그림(\`og:image\`)을 추가합니다. 카드의 주소는 대표 주소와 같습니다.
4. \`og:image\`에는 메신저의 서버가 그림을 받을 수 있는 주소를 지정합니다.
5. 대표 주소와 탭의 아이콘을 추가합니다.
6. 이미 있는 \`charset\`과 \`viewport\`는 그대로 둡니다.
`,
    starter: html`
<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>제목 없음</title>
  <!-- TODO: html의 언어와 위의 제목을 고치고, 여기에 설명, 공유
       카드, 대표 주소, 아이콘을 추가합니다. -->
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

test("설명: 강좌의 기간이 들어 있다", () => {
  const description = meta('meta[name="description"]');
  ok(description, 'name="description"인 meta가 없거나 content가 비어 있습니다.');
  ok(description.includes("4주 과정"), "설명에 '4주 과정'이 들어 있어야 합니다. 지금 값: " + show(description));
});

test("공유 카드: 제목과 주소", () => {
  equal(meta('meta[property="og:title"]'), "주말 도자기 교실", 'property="og:title"의 content입니다. 이름은 name이 아니라 property 속성에 지정합니다.');
  equal(meta('meta[property="og:url"]'), "https://class.example/pottery", 'property="og:url"의 content입니다.');
});

test("공유 카드: 그림은 절대 주소다", () => {
  equal(meta('meta[property="og:image"]'), "https://class.example/img/pottery.jpg", "메신저의 서버가 그림을 받을 수 있도록 https://부터 시작하는 절대 주소를 지정합니다.");
});

test("대표 주소와 아이콘", () => {
  equal(link("canonical"), "https://class.example/pottery", 'rel="canonical"인 link의 href');
  equal(link("icon"), "/icon.svg", 'rel="icon"인 link의 href');
});

test("원래 있던 정보와 본문은 그대로다", () => {
  ok(document.querySelector("head meta[charset]") && document.querySelector('head meta[name="viewport"]'), "charset과 viewport를 지정한 meta 요소를 지우지 않습니다.");
  equal(text("h1"), "주말 도자기 교실");
});
`,
    hints: [
      "먼저 정보마다 어떤 태그를 쓸지 정합니다. 설명과 공유 카드처럼 문자열로 된 정보는 `<meta>`로, 대표 주소와 아이콘처럼 다른 주소나 파일을 가리키는 정보는 `<link>`로 작성합니다. 언어는 `<html>`의 `lang` 속성에 지정하며, 한국어를 나타내는 값은 `ko`입니다.",
      "`<meta>`에서 이름을 지정하는 속성이 서로 다릅니다. `description`은 `name`에, `og:`로 시작하는 이름은 `property`에 지정합니다. `og:image`에는 경로 앞에 서버의 주소 `https://class.example`까지 붙인 절대 주소를 지정합니다.",
      "설명은 `<meta name=\"description\" content=\"토요일에 배우는 4주 과정\">`처럼 작성합니다. 카드의 그림, 대표 주소, 아이콘은 다음과 같습니다. 카드의 제목(`og:title`)과 주소(`og:url`)는 카드의 그림과 같은 형식으로 작성합니다.\n\n- 카드의 그림: `<meta property=\"og:image\" content=\"https://class.example/img/pottery.jpg\">`\n- 대표 주소: `<link rel=\"canonical\" href=\"https://class.example/pottery\">`\n- 아이콘: `<link rel=\"icon\" href=\"/icon.svg\" type=\"image/svg+xml\">`",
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
    title: "스크립트의 실행 시점 정하기",
    prompt: md`
장바구니 페이지의 \`<head>\`를 고쳐서 화면이 더 빨리 표시되게 합니다. 지금은 스크립트 네 개에 모두 속성이 없어서, 네 파일을 모두 받아 실행할 때까지 브라우저가 HTML 읽기를 멈춥니다.

네 스크립트가 하는 일은 다음과 같습니다.

| 파일 | 하는 일 |
| --- | --- |
| \`theme.js\` | 화면이 표시되기 전에 어두운 테마를 적용할지 정합니다 |
| \`cart.js\` | \`format.js\`가 만든 함수를 호출해 장바구니 화면의 요소에 금액을 표시합니다 |
| \`format.js\` | 금액을 \`3,000원\` 같은 문자열로 바꾸는 함수를 만듭니다 |
| \`visits.js\` | 방문 수를 셉니다. 다른 파일이나 화면의 요소를 사용하지 않습니다 |

**규칙**

1. \`theme.js\`는 화면이 표시되기 전에 실행되어야 하므로 고치지 않습니다.
2. 나머지 세 스크립트에는 하는 일에 맞게 \`defer\`나 \`async\`를 지정합니다.
3. 스크립트가 작성한 순서대로 실행될 때 문제가 생기면 태그의 순서를 바꿉니다.
4. 첫 화면의 제목에 쓰는 글꼴 파일 \`/fonts/body.woff2\`를 미리 받게 합니다.
`,
    starter: html`
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <title>장바구니 - 예제 상점</title>
  <!-- TODO: 글꼴 파일을 미리 받게 하는 link를 추가합니다. -->
  <link rel="stylesheet" href="/style.css">
  <script src="/theme.js"></script>
  <!-- TODO: 아래 세 스크립트의 실행 시점과 순서를 정합니다. -->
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
const script = (name) => { const el = document.querySelector('script[src="/' + name + '"]'); ok(el, name + "을 불러오는 script 요소가 없습니다."); return el; };
const when = (name) => { const el = script(name); return el.type === "module" ? "module" : el.hasAttribute("async") ? "async" : el.hasAttribute("defer") ? "defer" : "막음"; };

test("theme.js: 화면을 표시하기 전에 실행한다", () => {
  equal(when("theme.js"), "막음", "theme.js에 지정한 방법입니다. '막음'은 defer와 async가 모두 없다는 뜻입니다.");
});

test("cart.js와 format.js: HTML을 다 읽은 뒤 실행한다", () => {
  equal([when("cart.js"), when("format.js")], ["defer", "defer"], "차례로 cart.js와 format.js에 지정한 방법입니다. '막음'은 defer와 async가 모두 없다는 뜻입니다.");
});

test("format.js가 cart.js보다 먼저 실행된다", () => {
  ok(script("format.js").compareDocumentPosition(script("cart.js")) & Node.DOCUMENT_POSITION_FOLLOWING, "defer를 지정한 스크립트는 작성한 순서대로 실행되므로 format.js를 cart.js보다 앞에 둡니다.");
});

test("visits.js: 다른 파일을 기다리지 않고 받은 즉시 실행한다", () => {
  equal(when("visits.js"), "async", "visits.js에 지정한 방법입니다. '막음'은 defer와 async가 모두 없다는 뜻입니다.");
});

test("글꼴: 파일을 미리 받는다", () => {
  const font = document.querySelector('head link[href="/fonts/body.woff2"]');
  ok(font, "글꼴을 가리키는 link가 없습니다.");
  equal([font.rel, font.getAttribute("as")], ["preload", "font"], "차례로 rel과 as입니다.");
  ok(font.hasAttribute("crossorigin"), "글꼴은 crossorigin이 없으면 미리 받은 파일을 쓰지 않고 다시 받습니다.");
});
`,
    hints: [
      "파일마다 두 가지를 확인합니다. 하나는 화면의 요소나 다른 파일의 함수를 사용하는지이고, 다른 하나는 다른 파일이 그 파일의 함수를 사용하는지입니다. 하나라도 해당하면 `defer`를, 둘 다 해당하지 않으면 `async`를 지정합니다.",
      "`defer`를 지정한 스크립트는 작성한 순서대로 실행됩니다. 지금은 `cart.js`가 `format.js`보다 앞에 있으므로, 함수를 호출하는 파일이 함수를 만드는 파일보다 먼저 실행됩니다. 글꼴을 미리 받는 `<link>`에는 `as`와 `crossorigin`도 필요합니다.",
      "`<script defer src=\"/format.js\"></script>`를 `cart.js`보다 앞에 두고, `cart.js`에도 `defer`를 지정합니다. `visits.js`에는 `async`를 지정합니다. 글꼴은 다음과 같이 작성합니다.\n\n`<link rel=\"preload\" href=\"/fonts/body.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>`",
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
