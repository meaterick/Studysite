import { defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "html",
    title: "뜻에 맞는 태그로 바꾸기",
    prompt: md`
모두 \`div\`로 만든 블로그 글을 뜻에 맞는 태그로 바꿉니다. 글의 내용은 바꾸지 않습니다.

- 사이트 이름과 메뉴는 \`header\`에 넣고, 메뉴는 \`nav\` 안의 목록(\`ul\`, \`li\`)으로 만듭니다.
- 글은 \`main\` 안의 \`article\`에 넣습니다.
- 글의 제목은 \`h1\`, 소제목 두 개는 \`h2\`로 씁니다.
- "준비물" 세 가지는 순서가 없는 목록, "순서" 세 단계는 순서가 있는 목록으로 만듭니다.
- 저작권 문구는 \`footer\`에 넣습니다.
`,
    starter: html`
<!-- TODO: div를 뜻에 맞는 태그로 바꿉니다. -->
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
  equal($$("header nav a").map((a) => a.getAttribute("href")), ["/", "/recipes"], "메뉴의 링크가 가리키는 주소입니다.");
});

test("main: 하나만 쓰고 그 안에 article이 있다", () => {
  equal($$("main").length, 1);
  equal($$("main article").length, 1);
});

test("제목: h1 하나와 h2 두 개가 순서대로 있다", () => {
  equal($$("h1, h2, h3, h4, h5, h6").map((el) => el.nodeName.toLowerCase() + " " + text(el)), ["h1 달걀말이", "h2 준비물", "h2 순서"], "제목의 단계와 글을 확인하십시오.");
});

test("준비물: 순서가 없는 목록이다", () => {
  equal(items("article ul > li"), ["달걀 4개", "소금 조금", "식용유"], "앞에 적은 - 기호는 ul이 대신 표시하므로 지웁니다.");
});

test("순서: 순서가 있는 목록이다", () => {
  equal(items("article ol > li"), ["달걀을 푼다.", "약한 불에 얇게 부친다.", "끝에서부터 만다."], "앞에 적은 번호는 ol이 대신 표시하므로 지웁니다.");
});

test("footer: 저작권 문구가 있다", () => {
  ok(text("footer").includes("© 2026"), "footer 안에 저작권 문구가 없습니다.");
});
`,
    hints: [
      "바깥에서 안쪽으로 바꿉니다. 먼저 큰 구역 세 개(header, main, footer)를 정하고, 그 안의 제목과 목록을 바꿉니다.",
      "목록으로 바꾼 뒤에는 글 앞의 `-`와 `1.`을 지웁니다. 브라우저가 기호와 번호를 붙이므로 그대로 두면 두 번 보입니다.",
      "메뉴는 `<nav><ul><li><a href=\"/\">홈</a></li> … </ul></nav>`, 순서는 `<ol><li>달걀을 푼다.</li> … </ol>` 모양입니다.",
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
    title: "낭독기로 읽을 수 있는 표와 이미지",
    prompt: md`
눈으로는 읽을 수 있지만 낭독기로는 뜻을 알기 어려운 페이지를 고칩니다.

- 표에 \`매장별 재고\`라는 제목을 \`caption\`으로 답니다.
- 첫 줄의 세 칸은 열의 머리, 매장 이름 두 칸은 행의 머리로 바꾸고 \`scope\`를 적습니다.
- 지도 이미지의 대체 글에는 \`강남역 3번 출구\`에서 걸어서 \`5분\`이라는 정보를 넣습니다.
- 선 모양 장식 이미지는 낭독기가 건너뛰게 합니다.
`,
    starter: html`
<!-- TODO: 표의 제목과 머리, 이미지의 대체 글을 채웁니다. -->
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

test("열의 머리: 매장, 머그컵, 접시", () => {
  equal($$('th[scope="col"]').map(text), ["매장", "머그컵", "접시"], 'scope="col"인 th를 확인하십시오.');
});

test("행의 머리: 강남, 부산", () => {
  equal($$('th[scope="row"]').map(text), ["강남", "부산"], 'scope="row"인 th를 확인하십시오.');
});

test("자료 칸: 재고 숫자 네 칸은 td로 남는다", () => {
  equal($$("td").map(text), ["12", "0", "3", "8"], "머리가 아닌 칸은 td 그대로 둡니다.");
});

test("지도: 어디에서 얼마나 걸리는지 알려 준다", () => {
  const alt = $('img[src="map.png"]').alt;
  ok(alt.includes("강남역 3번 출구") && alt.includes("5분"), "지도의 대체 글에 출구와 걸리는 시간이 있어야 합니다. 지금 값: " + show(alt));
  ok(!/이미지|사진/.test(alt), "'이미지'나 '사진'이라는 말은 낭독기가 이미 알려 주므로 적지 않습니다.");
});

test("장식 이미지: 빈 대체 글을 적는다", () => {
  const line = $('img[src="line.png"]');
  ok(line.hasAttribute("alt"), "alt 속성이 없으면 낭독기가 파일 이름을 읽을 수 있습니다.");
  equal(line.alt, "", "장식 이미지의 대체 글은 비웁니다.");
});
`,
    hints: [
      "표의 칸마다 자료인지, 자료가 무엇인지 알려 주는 머리인지 나눕니다. 머리만 `th`로 바꿉니다.",
      "`caption`은 `<table>` 바로 다음, 첫 번째 자식으로 적습니다. 빈 대체 글은 `alt=\"\"`이고, 속성을 지우는 것과 다릅니다.",
      "첫 줄은 `<th scope=\"col\">매장</th>`, 매장 이름은 `<th scope=\"row\">강남</th>`입니다. 지도는 `alt=\"강남역 3번 출구에서 걸어서 5분\"`처럼 씁니다.",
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
