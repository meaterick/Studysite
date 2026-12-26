import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "의미에 맞는 태그로 바꾸기",
    prompt: md`
\`div\`로만 작성한 요리법 게시글을 의미에 맞는 태그로 바꿉니다. 완성하면 스크린 리더가 메뉴, 제목, 목록을 구분할 수 있습니다. 시작 코드에 페이지의 내용이 모두 들어 있으므로 문장은 바꾸지 않고 태그를 바꿉니다.

**완성할 구조**

1. 사이트 이름 \`부엌 노트\`와 메뉴는 \`header\` 안에 작성합니다. 사이트 이름은 문단(\`p\`)으로 작성합니다. 메뉴의 링크 두 개는 \`nav\` 안에 목록(\`ul\`, \`li\`)으로 작성하고, 링크의 주소(\`href\`)는 바꾸지 않습니다.
2. 게시글은 \`main\` 안의 \`article\`에 작성합니다. \`main\`과 \`article\`은 하나씩만 씁니다.
3. 게시글의 제목 \`달걀말이\`는 \`h1\`, 소제목 \`준비물\`과 \`순서\`는 \`h2\`로 작성합니다.
4. 준비물 세 가지는 순서가 없는 목록(\`ul\`)으로, 만드는 순서 세 단계는 순서가 있는 목록(\`ol\`)으로 작성합니다. 항목 앞에 있던 \`-\` 기호와 \`1.\` 같은 번호는 지웁니다.
5. 저작권 문구는 \`footer\` 안에 작성합니다.

**바꾸는 예**

| 시작 코드 | 바꾼 코드 |
| --- | --- |
| \`<div>10분이면 만든다.</div>\` | \`<p>10분이면 만든다.</p>\` |
| \`<div>- 소금 조금</div>\` | \`<li>소금 조금</li>\` (\`ul\` 안에 작성) |
`,
    starter: html`
<!-- TODO: div를 내용의 의미에 맞는 태그로 바꿉니다. -->
<div>
  <div>부엌 노트</div>
  <div>
    <a href="/">홈</a>
    <a href="/recipes">요리법</a>
  </div>
</div>

<div>
  <div>
    <div>달걀말이</div>
    <div>10분이면 만든다.</div>

    <div>준비물</div>
    <div>- 달걀 4개</div>
    <div>- 소금 조금</div>
    <div>- 식용유</div>

    <div>순서</div>
    <div>1. 달걀을 푼다.</div>
    <div>2. 약한 불에 얇게 부친다.</div>
    <div>3. 끝에서부터 만다.</div>
  </div>
</div>

<div>© 2026 부엌 노트</div>
`,
    tests: js`
const items = (selector) => $$(selector).map(text);

test("header: 사이트 이름과 메뉴 목록이 있다", () => {
  ok(text("header").includes("부엌 노트"), "header 안에 사이트 이름이 없습니다.");
  equal(items("header nav ul > li a"), ["홈", "요리법"], "메뉴는 nav 안의 ul과 li로 만듭니다.");
  equal($$("header nav a").map((a) => a.getAttribute("href")), ["/", "/recipes"], "메뉴 링크의 주소(href)는 시작 코드와 같아야 합니다.");
});

test("main: 하나만 쓰고 그 안에 article이 있다", () => {
  equal($$("main").length, 1);
  equal($$("main article").length, 1);
});

test("제목: h1 하나와 h2 두 개가 순서대로 있다", () => {
  equal($$("h1, h2, h3, h4, h5, h6").map((el) => el.nodeName.toLowerCase() + " " + text(el)), ["h1 달걀말이", "h2 준비물", "h2 순서"], "제목 태그의 단계와 내용을 확인하십시오.");
});

test("준비물: 순서가 없는 목록이다", () => {
  equal(items("article ul > li"), ["달걀 4개", "소금 조금", "식용유"], "항목 앞의 - 기호는 지웁니다. ul이 기호를 자동으로 표시합니다.");
});

test("순서: 순서가 있는 목록이다", () => {
  equal(items("article ol > li"), ["달걀을 푼다.", "약한 불에 얇게 부친다.", "끝에서부터 만다."], "항목 앞의 번호는 지웁니다. ol이 번호를 자동으로 표시합니다.");
});

test("footer: 저작권 문구가 있다", () => {
  ok(text("footer").includes("© 2026"), "footer 안에 저작권 문구가 없습니다.");
});
`,
    hints: [
      "바깥쪽 요소부터 여는 태그와 닫는 태그를 함께 바꿉니다. 시작 코드에서 가장 바깥에 있는 `div` 세 개를 차례로 `header`, `main`, `footer`로 바꿉니다. 그다음 `main` 바로 안의 `div`를 `article`로 바꾸고, 그 안의 제목과 목록을 바꿉니다.",
      "틀리기 쉬운 곳은 목록입니다. 항목마다 `li`를 쓰고, 항목 전체를 `ul`이나 `ol` 하나로 묶습니다. 브라우저가 기호와 번호를 자동으로 표시하므로 원래 있던 `-`와 `1.`을 지우지 않으면 두 번 표시됩니다.",
      "메뉴는 `<nav><ul><li><a href=\"/\">홈</a></li> … </ul></nav>`, 만드는 순서는 `<ol><li>달걀을 푼다.</li> … </ol>`과 같이 작성합니다. `…` 자리에는 나머지 항목을 같은 방법으로 작성합니다.",
    ],
    solution: html`
<header>
  <p>부엌 노트</p>
  <nav>
    <ul>
      <li><a href="/">홈</a></li>
      <li><a href="/recipes">요리법</a></li>
    </ul>
  </nav>
</header>

<main>
  <article>
    <h1>달걀말이</h1>
    <p>10분이면 만든다.</p>

    <h2>준비물</h2>
    <ul>
      <li>달걀 4개</li>
      <li>소금 조금</li>
      <li>식용유</li>
    </ul>

    <h2>순서</h2>
    <ol>
      <li>달걀을 푼다.</li>
      <li>약한 불에 얇게 부친다.</li>
      <li>끝에서부터 만다.</li>
    </ol>
  </article>
</main>

<footer>
  <p>© 2026 부엌 노트</p>
</footer>
`,
  },
  {
    key: "ex2",
    lang: "html",
    title: "스크린 리더로 이해할 수 있는 표와 이미지",
    prompt: md`
매장 안내 페이지의 표와 이미지를 스크린 리더 사용자도 이해할 수 있게 고칩니다. 시작 코드의 표에는 제목이 없고 모든 셀이 \`td\`이며, 두 이미지에는 알맞은 대체 텍스트가 없습니다. 표에 적힌 값과 이미지의 파일 이름은 바꾸지 않습니다.

1. 표의 제목 \`매장별 재고\`를 \`caption\`으로 추가합니다.
2. 첫 행의 셀 세 개(\`매장\`, \`머그컵\`, \`접시\`)를 열의 머리글로 바꿉니다. \`th\`로 쓰고 \`scope="col"\`을 지정합니다.
3. 매장 이름이 적힌 셀 두 개(\`강남\`, \`부산\`)를 행의 머리글로 바꿉니다. \`th\`로 쓰고 \`scope="row"\`를 지정합니다. 재고 숫자가 적힌 셀은 \`td\`로 둡니다.
4. 지도 이미지(\`map.png\`)의 대체 텍스트에 \`강남역 3번 출구\`에서 걸어서 \`5분\` 걸린다는 정보를 작성합니다. '이미지'나 '사진'이라는 말은 쓰지 않습니다.
5. 선 모양의 장식 이미지(\`line.png\`)에는 빈 대체 텍스트를 지정해 스크린 리더가 건너뛰게 합니다.

완성하면 스크린 리더가 \`8\`이 적힌 셀을 '부산, 접시, 8'처럼 머리글과 함께 읽을 수 있습니다.
`,
    starter: html`
<!-- TODO: 표의 제목과 머리글 셀, 이미지의 대체 텍스트를 작성합니다. -->
<h1>매장 안내</h1>

<table>
  <tr>
    <td>매장</td>
    <td>머그컵</td>
    <td>접시</td>
  </tr>
  <tr>
    <td>강남</td>
    <td>12</td>
    <td>0</td>
  </tr>
  <tr>
    <td>부산</td>
    <td>3</td>
    <td>8</td>
  </tr>
</table>

<img src="line.png">
<img src="map.png" alt="이미지">
`,
    page: { css: "table { border-collapse: collapse; } td, th, caption { border: 1px solid #aaa; padding: 6px 12px; text-align: left; } caption { border: 0; }" },
    tests: js`
test("표: 제목이 있다", () => {
  equal(text("table caption"), "매장별 재고");
});

test("열의 머리글: 매장, 머그컵, 접시", () => {
  equal($$('th[scope="col"]').map(text), ["매장", "머그컵", "접시"], 'scope="col"인 th를 확인하십시오.');
});

test("행의 머리글: 강남, 부산", () => {
  equal($$('th[scope="row"]').map(text), ["강남", "부산"], 'scope="row"인 th를 확인하십시오.');
});

test("자료 셀: 재고 숫자 네 개는 td로 남는다", () => {
  equal($$("td").map(text), ["12", "0", "3", "8"], "머리글이 아닌 셀은 td로 둡니다.");
});

test("지도: 어디에서 얼마나 걸리는지 알려 준다", () => {
  const alt = $('img[src="map.png"]').alt;
  ok(alt.includes("강남역 3번 출구") && alt.includes("5분"), "지도의 대체 텍스트에 지하철역 출구와 걸리는 시간이 있어야 합니다. 현재 값: " + show(alt));
  ok(!/이미지|사진/.test(alt), "스크린 리더가 이미지라는 사실을 이미 알리므로 '이미지'나 '사진'이라는 말은 쓰지 않습니다.");
});

test("장식 이미지: 대체 텍스트가 빈 값이다", () => {
  const line = $('img[src="line.png"]');
  ok(line.hasAttribute("alt"), "alt 속성이 없으면 스크린 리더가 파일 이름을 읽을 수 있습니다.");
  equal(line.alt, "", "장식 이미지의 대체 텍스트는 빈 값으로 지정합니다.");
});
`,
    hints: [
      "셀마다 재고 숫자 같은 자료인지, 자료의 뜻을 알려 주는 머리글인지 구분합니다. 머리글 셀만 `th`로 바꿉니다. 아래쪽 셀들을 설명하는 머리글에는 `scope=\"col\"`, 오른쪽 셀들을 설명하는 머리글에는 `scope=\"row\"`를 지정합니다.",
      "`caption`은 `<table>` 바로 다음 줄에 작성합니다. 장식 이미지에는 `alt=\"\"`를 지정합니다. `alt` 속성을 쓰지 않으면 스크린 리더가 파일 이름을 읽을 수 있으므로 속성을 빠뜨리지 않아야 합니다.",
      "첫 행의 셀은 `<th scope=\"col\">매장</th>`, 매장 이름은 `<th scope=\"row\">강남</th>`과 같이 작성합니다. 지도에는 `alt=\"강남역 3번 출구에서 걸어서 5분\"`을 지정합니다.",
    ],
    solution: html`
<h1>매장 안내</h1>

<table>
  <caption>매장별 재고</caption>
  <tr>
    <th scope="col">매장</th>
    <th scope="col">머그컵</th>
    <th scope="col">접시</th>
  </tr>
  <tr>
    <th scope="row">강남</th>
    <td>12</td>
    <td>0</td>
  </tr>
  <tr>
    <th scope="row">부산</th>
    <td>3</td>
    <td>8</td>
  </tr>
</table>

<img src="line.png" alt="">
<img src="map.png" alt="강남역 3번 출구에서 걸어서 5분 거리에 있는 매장의 위치">
`,
  },
]);
