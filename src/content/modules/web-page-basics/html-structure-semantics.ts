import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-structure-semantics";

export default defineLesson({
  id: "html-structure-semantics",
  title: "HTML 문서의 구조와 의미",
  tier: "core",
  requires: ["browser-request-render"],
  goal: "내용의 뜻에 맞는 태그를 골라 문서를 구성하고, 제목의 단계와 대체 글, 표의 머리를 갖춘 페이지를 만든다.",
  why: "화면 낭독기, 검색 엔진, 브라우저의 기본 동작은 모양이 아니라 태그의 뜻을 보고 움직인다. 뜻에 맞는 태그를 쓰면 코드를 더 쓰지 않고도 키보드 조작과 목차를 얻는다.",
  body: md`
### 요소, 태그, 속성

**HTML**은 글에 표시를 붙여 내용의 뜻을 적는 언어다. 표시가 **태그**이고, 여는 태그부터 닫는 태그까지가 **요소(element)**다.

\`\`\`html
<a href="/cart">장바구니</a>
\`\`\`

- \`<a>\`와 \`</a>\`가 여는 태그와 닫는 태그다. 사이의 "장바구니"가 내용이다.
- \`href="/cart"\`는 **속성**이다. 이름과 값으로 요소에 정보를 더한다.
- \`<img>\`, \`<br>\`, \`<input>\`, \`<meta>\`, \`<link>\`처럼 내용이 없는 요소는 닫는 태그를 쓰지 않는다.

요소는 다른 요소를 담을 수 있다. 안쪽에서 연 태그는 안쪽에서 닫는다. 브라우저는 이 관계를 트리로 읽는다.

[[diagram:web-dom-tree]]

### 문서의 뼈대

\`\`\`html
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>빨간 머그컵 - 예제 상점</title>
</head>
<body>
  <h1>빨간 머그컵</h1>
</body>
</html>
\`\`\`

| 부분 | 하는 일 | 빠뜨리면 |
| --- | --- | --- |
| \`<!doctype html>\` | 표준대로 배치하게 한다 | 옛 브라우저를 흉내 내어 크기 계산이 달라진다 |
| \`lang="ko"\` | 문서의 언어를 알린다 | 낭독기가 다른 언어의 발음으로 읽을 수 있다 |
| \`charset\` | 글자를 적은 방식을 알린다 | 한글이 깨질 수 있다 |
| \`viewport\` | 휴대폰의 폭에 맞춰 그리게 한다 | 넓은 화면을 줄여 놓은 것처럼 글자가 작다 |
| \`<title>\` | 탭, 즐겨찾기, 검색 결과의 제목 | 탭에 주소가 보인다 |

### 뜻에 맞는 태그

페이지의 구역을 나타내는 태그가 있다. 화면에서 보이는 모양은 \`<div>\`와 같지만, 낭독기 사용자는 구역 사이를 건너뛸 수 있다. 이렇게 모양이 아니라 뜻을 나타내는 태그를 **시맨틱 태그**(semantic tag)라고 한다.

\`\`\`html-run
<header>
  <p>예제 신문</p>
  <nav>
    <ul>
      <li><a href="/today">오늘</a></li>
      <li><a href="/weather">날씨</a></li>
    </ul>
  </nav>
</header>
<main>
  <article>
    <h1>첫눈이 내렸다</h1>
    <p>서울의 첫눈은 <time datetime="2026-11-24">11월 24일</time>에 내렸다.</p>
    <h2>내일 날씨</h2>
    <p>아침 기온은 <strong>영하 3도</strong>다.</p>
  </article>
</main>
<footer>
  <p>문의: help@news.example</p>
</footer>
\`\`\`

| 태그 | 담는 내용 |
| --- | --- |
| \`header\`, \`footer\` | 페이지나 글의 머리와 꼬리 |
| \`nav\` | 주요 메뉴 링크의 묶음 |
| \`main\` | 이 페이지에서만 볼 수 있는 핵심 내용. 한 번만 쓴다 |
| \`article\` | 따로 떼어도 뜻이 통하는 글 |
| \`section\` | 제목이 있는 한 묶음 |
| \`ul\`, \`ol\` | 순서가 없는 목록, 순서가 있는 목록 |
| \`strong\`, \`em\` | 중요한 말, 강조하는 말 |
| \`div\`, \`span\` | 뜻이 없다. 모양이나 스크립트 때문에 묶을 때만 쓴다 |

**제목(h1~h6)**은 글자의 크기가 아니라 단계를 나타낸다. \`h1\` 아래에는 \`h2\`, 그 아래에는 \`h3\`을 쓴다. 단계를 건너뛰면 목차가 끊긴다. 크기는 CSS로 정한다.

### 링크와 버튼

다른 주소로 가면 \`<a href>\`, 이 화면에서 무언가를 하면 \`<button>\`을 쓴다. 두 요소는 Tab 키로 옮겨 갈 수 있고 Enter로 누를 수 있다.

:::warn 흔한 오해: div에 클릭 동작을 붙이면 버튼과 같다
\`<div>\`는 Tab으로 갈 수 없고 Enter나 스페이스를 눌러도 반응하지 않는다. 낭독기는 누를 수 있다는 사실을 알리지 않는다. 마우스를 쓰는 사람만 쓸 수 있는 화면이 된다. \`<button>\`은 이 기능을 모두 갖고 있다.
:::

### 이미지의 대체 글

\`alt\`에는 이미지를 보지 못하는 사람에게 전할 내용을 적는다. 이미지를 불러오지 못했을 때도 이 글이 보인다. 연습 화면은 바깥 파일을 읽지 않으므로 아래 예에서 직접 확인할 수 있다.

\`\`\`html-run
<p>정보가 있는 이미지: <img src="cup.jpg" alt="손잡이가 파란 흰색 머그컵"></p>
<p>장식 이미지: <img src="wave.png" alt=""> 읽을 내용이 없다.</p>
\`\`\`

- 정보가 있으면 그 정보를 적는다. "이미지", "사진"이라는 말은 필요 없다. 낭독기가 이미 알려 준다.
- 장식이면 \`alt=""\`로 비운다. 속성을 아예 빼면 낭독기가 파일 이름을 읽기도 한다.
- 그래프라면 "매출 그래프"보다 "3월 매출이 2월의 두 배로 늘었다"가 쓸모 있다.

### 표의 머리

표에서 각 칸이 무엇인지 알려 주는 칸은 \`<th>\`로 쓰고, \`scope\`로 열의 머리인지 행의 머리인지 적는다. \`<caption>\`은 표의 제목이다.

\`\`\`html-run
<table>
  <caption>배송비</caption>
  <thead>
    <tr><th scope="col">지역</th><th scope="col">기본</th><th scope="col">빠른 배송</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">수도권</th><td>3,000원</td><td>5,000원</td></tr>
    <tr><th scope="row">제주</th><td>6,000원</td><td>9,000원</td></tr>
  </tbody>
</table>
\`\`\`

낭독기는 9,000원 칸에서 "제주, 빠른 배송, 9,000원"이라고 읽는다. 표는 자료에만 쓴다. 화면을 나누는 데는 [[lesson:css-flex-grid]]의 방법을 쓴다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "동료가 `<div class=\"title\">`에 큰 글씨를 주고 `<div class=\"btn\">`에 클릭 동작을 붙여 화면을 만들었다. 눈으로 보기에는 문제가 없다. 어떤 사용자가 무엇을 못 하게 되는지 두 가지를 쓰고, 태그를 어떻게 바꿀지 쓰라.",
      answer: md`
1. 화면 낭독기 사용자는 제목을 찾지 못한다. 낭독기는 제목 요소를 모아 목차처럼 건너뛰게 하는데, \`div\`는 제목이 아니다. \`<h1>\`이나 단계에 맞는 제목 태그로 바꾼다.
2. 키보드 사용자는 버튼을 누르지 못한다. \`div\`는 Tab으로 갈 수 없고 Enter에도 반응하지 않는다. \`<button type="button">\`으로 바꾼다.

글자의 크기와 색은 태그가 아니라 CSS로 정하면 되므로 화면의 모양은 그대로 둘 수 있다.
`,
      keyPoints: [
        "낭독기 사용자가 제목으로 이동하지 못한다는 점을 썼다.",
        "키보드 사용자가 버튼에 가거나 누르지 못한다는 점을 썼다.",
        "제목 태그와 `button`으로 바꾸고 모양은 CSS로 유지한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`<p>안녕 <strong>세계</p></strong>`의 문제는?",
      choices: [
        "`strong`은 `p` 안에 넣을 수 없는 태그다.",
        "`p`에는 `class` 속성을 반드시 적어야 한다.",
        "글자를 태그 없이 적은 부분이 있다.",
        "안쪽에서 연 태그를 바깥쪽 태그보다 늦게 닫았다.",
      ],
      answer: 3,
      explanation: "`p`를 먼저 열고 `strong`을 열었으므로 `strong`을 먼저 닫아야 한다. 브라우저는 오류를 내지 않고 짐작해서 고치므로 잘못을 알아채기 어렵다. `strong`은 `p` 안에 쓸 수 있고, `p`의 글자는 태그로 감싸지 않아도 된다.",
    },
    {
      key: "c2",
      question: "소제목의 글자가 너무 커서 `<h2>`를 `<h4>`로 바꾸려 한다. 알맞은 판단은?",
      choices: [
        "제목 태그는 기본 크기가 정해져 있으므로 `h4`로 바꾸는 것이 맞다.",
        "`h2`를 그대로 두고 CSS로 글자 크기만 줄인다.",
        "`h2`를 `div`로 바꾸고 글자를 굵게 한다.",
        "`h2`를 `strong`으로 바꾸어 크기를 없앤다.",
      ],
      answer: 1,
      explanation: "제목의 숫자는 크기가 아니라 단계다. `h4`로 바꾸면 `h1` 다음에 `h2`, `h3`이 빠져 목차가 끊긴다. `div`나 `strong`은 제목이 아니어서 낭독기의 제목 목록에서 사라진다.",
    },
    {
      key: "c3",
      question: "상품 목록에서 상품 이름 옆에 붙은 장식용 별 모양 이미지에 알맞은 대체 글은?",
      choices: ['`alt="별 이미지"`', "`alt` 속성을 적지 않는다", '`alt=""`', '`alt="star.png"`'],
      answer: 2,
      explanation: "전할 정보가 없는 장식은 빈 값을 적어 낭독기가 건너뛰게 한다. 속성을 빼면 낭독기가 파일 이름을 읽을 수 있다. '별 이미지'는 목록마다 되풀이되어 듣는 데 방해가 된다.",
    },
    {
      key: "c4",
      question: "'삭제' 글자를 누르면 이 화면에서 항목이 사라진다. 알맞은 요소는?",
      choices: ['`<button type="button">삭제</button>`', '`<a href="#">삭제</a>`', '`<div class="button">삭제</div>`', "`<strong>삭제</strong>`"],
      answer: 0,
      explanation: "이 화면에서 동작을 하므로 `button`이다. `a`는 주소를 여는 요소라 `#`을 적으면 화면이 맨 위로 움직이고, 새 탭으로 열기 같은 엉뚱한 메뉴가 나온다. `div`와 `strong`은 키보드로 누를 수 없다.",
    },
    {
      key: "c5",
      question: "낭독기가 표의 칸에서 '제주, 빠른 배송, 9,000원'처럼 머리와 함께 읽게 하려면?",
      choices: [
        "표 전체를 `strong`으로 감싼다.",
        "머리 칸을 굵은 글씨로 만든다.",
        "표 위에 `h2`로 제목을 적는다.",
        "머리 칸을 `th`로 쓰고 `scope`를 적는다.",
      ],
      answer: 3,
      explanation: "`th`와 `scope`가 칸과 머리의 관계를 알려 준다. 글씨를 굵게 하는 것은 모양만 바꾸고 관계를 알리지 않는다. 제목은 표가 무엇인지만 알려 준다.",
    },
  ],
  references: [
    { title: "MDN · HTML로 웹 구성하기", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Structuring_content", note: "태그를 하나씩 익히는 입문 과정" },
    { title: "MDN · HTML 요소 참고서", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements", note: "태그마다 쓰임과 속성을 찾아볼 때" },
    { title: "W3C WAI · Images Tutorial", url: "https://www.w3.org/WAI/tutorials/images/", note: "이미지의 종류에 따라 대체 글을 쓰는 방법 (영문)" },
  ],
});
