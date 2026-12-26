import { css, defineAssignment, html, js, md } from "../../kit";
import { COLORS } from "../css-styling/labs/shared";

/** 스타일시트의 모든 규칙(미디어 쿼리와 중첩한 규칙 포함) */
const RULES = js`
const rules = [];
const walk = (list) => { for (const r of list) { if (r instanceof CSSStyleRule) rules.push(r); if (r.cssRules) walk(r.cssRules); } };
for (const sheet of document.styleSheets) walk(sheet.cssRules);
`;

/** 스크롤할 자리를 만들고 움직임 없이 바로 옮긴다. */
const SCROLL = js`
const root = document.documentElement;
const makeTall = () => { const gap = document.createElement("div"); gap.style.height = "1500px"; $("#schedule").append(gap); };
const scrollToY = (top) => window.scrollTo({ top, behavior: "instant" });
`;

export default defineAssignment({
  key: "html-css-event-page",
  kind: "module",
  title: "행사 안내 페이지",
  summary: md`
이 분야에서 배운 HTML과 CSS를 사용해 도서관 행사의 안내 페이지를 만듭니다. 페이지는 행사 소개, 시간표, 참가 신청의 세 구역으로 이루어집니다.

파일 네 개를 작성합니다. \`index.html\`에는 내용을, \`theme.css\`에는 색과 텍스트의 모양을, \`layout.css\`에는 배치를, \`states.css\`에는 상태에 따라 바뀌는 모양과 움직임을 작성합니다. 네 파일을 합친 화면이 바로 아래에 나타납니다. JavaScript는 사용하지 않습니다.

**핵심** 단계 세 개(문서의 구조, 색과 텍스트, 화면 배치)를 차례로 완료하면 휴대폰과 컴퓨터에서 모두 사용할 수 있는 페이지가 됩니다. **보충** 단계에서는 상태에 따른 모양과 움직임을 추가하고, 자신의 설계를 설명합니다.
`,
  requirements: [
    "CSS를 모두 지워도 제목, 메뉴, 시간표, 신청 폼의 내용과 역할을 그대로 알 수 있다.",
    "마우스 없이 키보드만으로 메뉴의 링크를 열고, 시간표를 스크롤하고, 신청 폼을 제출할 수 있다.",
    "모든 텍스트의 명도 대비가 4.5 이상이고, 브라우저의 글자 크기를 두 배로 키워도 페이지가 가로로 넘치지 않는다.",
    "화면 너비 320px에서는 세 구역이 한 열로, 900px 이상에서는 두 열로 배치된다.",
    "모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "document",
      title: "문서의 구조",
      tier: "core",
      instructions: md`
\`index.html\`을 고쳐 페이지의 내용과 구조를 완성합니다. 시작 코드는 대부분 \`<div>\`로 작성되어 있어 어느 부분이 제목이고 메뉴인지 알 수 없습니다. 내용의 의미에 맞는 요소로 바꾸고, 빠져 있는 메뉴, 행사 정보, 시간표, 신청 폼을 추가합니다.

\`index.html\`에는 \`<body>\` 안의 내용만 작성합니다. CSS 파일은 자동으로 연결되므로 \`<head>\`와 \`<link>\`는 작성하지 않습니다. 시작 코드의 \`class\`와 \`id\`는 다음 단계의 CSS와 자동 테스트에서 사용하므로 바꾸지 않습니다. 모양은 다음 단계에서 정하므로, 이 단계에서는 브라우저의 기본 모양으로 보이는 것이 정상입니다. 아래의 네 부분을 차례대로 작성합니다.

**전체 구조**([[lesson:html-structure-semantics]], [[lesson:html-links-paths]])

1. \`.site-header\`는 \`<header>\`, \`.page\`는 \`<main>\`, \`.site-footer\`는 \`<footer>\`로 바꿉니다.
2. 세 구역 \`#about\`, \`#schedule\`, \`#apply\`는 \`<section>\`으로 바꿉니다.
3. \`겨울 책 축제\`는 \`<h1>\`, \`시간표\`와 \`참가 신청\`은 \`<h2>\`로 바꿉니다. 제목 요소는 이 세 개만 둡니다.
4. \`<header>\` 안의 \`예제 도서관\` 다음에 \`<nav>\`를 추가합니다. 그 안에 링크 세 개를 목록(\`<ul>\`)으로 작성합니다.
5. 링크의 텍스트는 차례로 \`소개\`, \`시간표\`, \`신청\`이고, 주소는 차례로 \`#about\`, \`#schedule\`, \`#apply\`입니다.

예를 들어 소개 구역은 다음과 같이 바뀝니다. \`class\`와 \`id\`는 그대로 두고 요소의 이름만 바꿉니다.

\`\`\`html
<!-- 고치기 전 -->
<div id="about">
  <div>겨울 책 축제</div>
</div>

<!-- 고친 뒤 -->
<section id="about">
  <h1>겨울 책 축제</h1>
</section>
\`\`\`

**소개 구역**([[lesson:html-images-media]])

1. \`<img>\`에 그림의 내용을 설명하는 대체 텍스트(\`alt\`)를 4자 이상으로 작성합니다. 그림의 내용은 시작 코드의 주석에 있습니다. \`src\`의 긴 값은 파일의 주소 대신 그림의 데이터를 직접 작성한 것이므로 고치지 않습니다.
2. 같은 \`<img>\`에 그림의 원래 크기인 \`640\`과 \`240\`을 \`width\`와 \`height\` 속성으로 지정합니다.
3. 그림 아래에 행사 정보를 \`<dl class="facts">\`로 작성합니다. \`<dl>\`은 이름(\`<dt>\`)과 값(\`<dd>\`)을 짝지어 나열하는 목록입니다. 내용은 아래 표와 같습니다.
4. 두 날짜는 각각 \`<time>\`으로 감쌉니다. \`<time>\`은 날짜나 시각을 나타내는 요소입니다. \`datetime\` 속성에는 프로그램이 날짜를 읽을 수 있도록 \`2027-01-16\`처럼 연, 월, 일을 지정합니다.

| 이름(\`<dt>\`) | 값(\`<dd>\`) |
| --- | --- |
| 날짜 | 2027년 1월 16일과 17일 |
| 장소 | 본관 3층 |
| 요금 | 무료 |

**시간표 구역**([[lesson:html-tables]])

1. \`<div class="scroll">\`을 추가하고 그 안에 아래의 표를 작성합니다. 좁은 화면에서는 이 요소 안에서만 표를 스크롤합니다.
2. 이 \`<div>\`에 \`tabindex="0"\`을 지정합니다. 키보드로 초점을 옮겨 스크롤할 수 있게 하는 속성입니다.
3. 같은 \`<div>\`에 \`role="region"\`과 \`aria-label\`도 지정합니다. 스크린 리더에 이 요소가 구역이라는 것과 구역의 이름을 알립니다.
4. 표의 설명을 \`<caption>\`으로 작성합니다.
5. 첫 행은 \`<thead>\`, 나머지 세 행은 \`<tbody>\`에 작성합니다.
6. 첫 행의 셀은 열의 제목이고, 시각이 있는 셀은 행의 제목입니다. 제목 셀은 \`<th>\`로 작성하고 \`scope\`를 지정합니다.
7. \`헌책 장터\`는 이틀 모두 열리므로 셀 하나가 두 열을 차지하도록 병합합니다.

| 시간 | 16일(토) | 17일(일) |
| --- | --- | --- |
| 10:00 | 여는 말 | 책 만들기 |
| 14:00 | 작가와의 만남 | 낭독회 |
| 16:00 | 헌책 장터 | (왼쪽 셀과 병합) |

**참가 신청 구역**([[lesson:html-form-inputs]], [[lesson:html-form-validation]])

1. \`<form id="apply-form">\`을 추가하고, 아래 표의 순서대로 입력 칸을 작성합니다.
2. 모든 입력 칸에 화면에 보이는 레이블(\`<label>\`)을 연결합니다. 라디오 버튼에는 하나마다 \`16일(토)\`처럼 날짜를 나타내는 레이블을 연결합니다.
3. 폼의 마지막에 제출 버튼 \`신청하기\`를 추가합니다.

| 레이블 | \`name\` | 조건 |
| --- | --- | --- |
| 이름 | \`name\` | 필수 입력입니다. 자동 완성의 값은 \`name\`입니다. |
| 이메일 | \`email\` | 필수 입력입니다. 이메일 주소의 형식이어야 하고, 자동 완성의 값은 \`email\`입니다. |
| 참가할 날 | \`day\` | 값이 \`16\`과 \`17\`인 라디오 버튼 두 개입니다. 하나를 반드시 선택해야 합니다. \`<fieldset>\`으로 묶고 \`<legend>\`에 \`참가할 날\`을 작성합니다. |
| 인원 | \`people\` | 1부터 4까지의 수이고 초깃값은 1입니다. |
| 남길 말 | \`memo\` | 여러 줄을 200자까지 입력합니다. 입력하지 않아도 됩니다. |

예를 들어 이름을 입력하는 칸은 다음과 같습니다. \`<label>\`의 \`for\`와 \`<input>\`의 \`id\`가 같으면 둘이 연결됩니다.

\`\`\`html
<label for="name">이름</label>
<input id="name" name="name" autocomplete="name" required>
\`\`\`

완성한 폼은 이름 \`김하나\`, 이메일 \`hana@example.com\`, 16일, 인원 2를 입력하면 제출됩니다. 다음 경우에는 제출되지 않아야 합니다.

- 이름이 비어 있습니다.
- 이메일이 \`hana\`입니다.
- 참가할 날을 선택하지 않았습니다.
- 인원이 0이거나 5입니다.
`,
      cells: [
        {
          kind: "code",
          id: "page-html",
          label: "index.html",
          lang: "html",
          starter: html`
<!-- TODO: div를 의미에 맞는 요소로 바꾸고, 세 구역으로
     이동하는 메뉴를 추가합니다. -->
<div class="site-header">
  <span class="brand">예제 도서관</span>
</div>

<div class="page">
  <div id="about">
    <div>겨울 책 축제</div>
    <p>책을 읽고 이야기를 나누는 이틀 동안의 행사입니다. 작가와의 만남, 책 만들기, 헌책 장터를 준비했습니다. 처음 오시는 분도 신청할 수 있습니다.</p>
    <!-- TODO: 대체 텍스트와 크기를 지정합니다. 그림에는 책장에 꽂힌
         책이 그려져 있습니다. -->
    <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 240'%3E%3Crect width='640' height='240' fill='%23dbe4f0'/%3E%3Cpath fill='%23a16207' d='M0 200h640v12H0z'/%3E%3Cpath fill='%231e3a8a' d='M90 70h40v130H90zM240 60h46v140h-46zM420 80h40v120h-40z'/%3E%3Cpath fill='%23b45309' d='M138 90h34v110h-34zM300 84h38v116h-38zM470 60h30v140h-30z'/%3E%3Cpath fill='%23475569' d='M182 78h48v122h-48zM348 96h60v104h-60zM510 100h50v100h-50z'/%3E%3C/svg%3E">
    <!-- TODO: 날짜, 장소, 요금을 이름과 값의 목록(dl)으로 작성합니다. -->
  </div>

  <div id="schedule">
    <div>시간표</div>
    <!-- TODO: class가 scroll인 div를
         추가하고 그 안에 표를 작성합니다. -->
  </div>

  <div id="apply">
    <div>참가 신청</div>
    <!-- TODO: id가 apply-form인 신청 폼을 작성합니다. -->
  </div>
</div>

<div class="site-footer">문의: library@example.com</div>
`,
        },
      ],
    },
    {
      id: "theme",
      title: "색과 텍스트",
      tier: "core",
      instructions: md`
\`theme.css\`에서 페이지의 색과 텍스트의 모양을 정합니다. 요소의 배치는 다음 단계에서 정합니다. 색을 먼저 정하고, 그다음 텍스트의 크기와 줄 높이를 정합니다.

**색**([[lesson:css-colors-contrast]], [[lesson:css-variables-calc]])

1. \`:root\`에 색을 저장하는 CSS 변수를 네 개 이상 만듭니다. 배경, 텍스트, 강조, 테두리처럼 용도에 따라 이름을 정합니다.
2. 다른 규칙에서는 색을 직접 쓰지 않고 \`var()\`로 변수의 값을 사용합니다. 테두리와 그림자의 색도 마찬가지입니다. 이 규칙은 \`layout.css\`와 \`states.css\`에도 적용됩니다.
3. 모든 텍스트와 배경의 대비를 \`4.5\` 이상으로 정합니다. 메뉴의 링크, 표, 레이블, 버튼, 꼬리말(\`.site-footer\`)의 텍스트도 포함합니다.
4. 머리말(\`.site-header\`)의 배경색은 본문(\`main\`)의 배경색과 다르게 정합니다. 두 배경색의 대비가 \`1.05\`보다 커야 합니다.
5. 신청 버튼의 배경색과 버튼 주변의 배경색은 대비가 \`3\` 이상이어야 합니다.

다음은 변수 두 개를 만들어 사용하는 예입니다. 두 색의 대비는 약 17.9이므로 셋째 규칙을 만족합니다.

\`\`\`css
:root {
  --page: #ffffff;
  --text: #0f172a;
}

body { background: var(--page); color: var(--text); }
\`\`\`

**텍스트**([[lesson:css-text-fonts]])

1. 소개 문단(\`#about p\`)의 글자 크기는 \`16px\`에서 \`20px\` 사이입니다. 화면 너비가 바뀌어도 크기가 같아야 합니다.
2. 소개 문단의 줄 높이는 글자 크기의 1.5배 이상이고, 한 줄의 길이는 글자 크기의 45배 이하입니다.
3. \`<h1>\`의 글자 크기는 화면 너비에 따라 바뀝니다. 너비 320px에서는 \`32px\` 이하, 1,200px에서는 \`40px\` 이상입니다.
4. \`<h2>\`의 글자 크기는 \`<h1>\`보다 작고 소개 문단보다 큽니다.
5. 사용자가 브라우저의 기본 글자 크기를 두 배로 키우면 소개 문단도 두 배로 커져야 합니다. \`px\`로 지정한 글자 크기는 이 설정을 따르지 않으므로 \`rem\`으로 지정합니다. \`html\`의 글자 크기도 \`px\`로 지정하지 않습니다.

기본 글자 크기가 16px이면 \`1rem\`은 16px입니다. 예를 들어 소개 문단을 \`1.125rem\`으로 지정하면 18px로 보이고, 기본 글자 크기를 32px로 키우면 36px로 보입니다.
`,
      cells: [
        {
          kind: "code",
          id: "theme-css",
          label: "theme.css",
          lang: "css",
          starter: css`
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; }

/* TODO: 색을 저장하는 변수를 네 개 이상 만듭니다. */
:root {
}

/* TODO: 글꼴, 소개 문단의 글자 크기와 줄 높이,
   제목의 글자 크기를 정합니다. */

/* TODO: 배경, 텍스트, 링크, 버튼, 표의 색을 변수로 지정합니다. */
`,
        },
      ],
    },
    {
      id: "layout",
      title: "화면 배치",
      tier: "core",
      instructions: md`
\`layout.css\`에서 요소의 배치를 정합니다. \`index.html\`은 고치지 않습니다. 화면 너비에 따라 세 구역을 다음과 같이 배치합니다.

| 화면 너비 | 열의 수 | 배치 |
| --- | --- | --- |
| 900px 미만 | 한 열 | 위에서 아래로 소개, 시간표, 신청 |
| 900px 이상 | 두 열 | 왼쪽 열에는 위에서 아래로 소개와 시간표, 오른쪽 열에는 신청 |

머리말, 본문의 배치, 구역 안의 요소 순서로 작성합니다.

**머리말**([[lesson:css-position-stacking]], [[lesson:css-flex-patterns]])

1. 페이지를 스크롤해도 머리말(\`.site-header\`)이 화면의 위쪽 끝에 고정되고, 본문과 겹치는 곳에서는 머리말이 보입니다.
2. 도서관 이름(\`.brand\`)은 왼쪽 끝, 메뉴는 오른쪽 끝에 놓습니다. 화면의 양쪽 끝에서 각각 \`48px\` 이내여야 합니다.
3. 너비 900px에서는 이름과 메뉴가 한 줄에 놓입니다. 한 줄에 들어가지 않는 좁은 화면에서는 메뉴가 다음 줄로 넘어갑니다.
4. 메뉴의 링크를 눌러 이동했을 때 구역의 제목이 머리말에 가려지지 않습니다.

**본문의 배치**([[lesson:css-grid-areas]])

1. 본문(\`main\`)의 너비는 \`1100px\` 이하이고, 본문의 왼쪽과 오른쪽에 남는 너비가 같습니다.
2. 두 열로 배치할 때 신청 구역의 너비는 \`320px\`입니다. 신청 구역은 소개 구역과 같은 높이에서 시작합니다.
3. 신청 구역이 소개 구역보다 길어도 시간표는 소개 바로 아래에서 시작합니다. 소개와 시간표의 간격은 \`130px\` 이하입니다.
4. 두 열로 배치한 화면을 스크롤하면 신청 구역(\`#apply\`)이 머리말 바로 아래에 고정됩니다. 머리말과의 간격은 \`60px\` 이하입니다.
5. 한 열로 배치한 화면에서는 신청 구역을 고정하지 않습니다.

**구역 안의 요소**([[lesson:css-flow-sizing]], [[lesson:css-forms-tables]])

1. 그림은 원래 크기(너비 640px, 높이 240px)보다 커지지 않고, 공간이 좁으면 비율을 유지하며 줄어듭니다. 너비 1,200px에서는 원래 크기로 보입니다.
2. 행사 정보(\`.facts\`)는 이름의 오른쪽에 값을 놓고, 세 값의 왼쪽 끝을 같은 위치에 맞춥니다.
3. 시간표의 셀 안에서는 줄을 바꾸지 않습니다. 표가 화면보다 넓으면 \`.scroll\` 안에서 스크롤됩니다.
4. 폼의 레이블은 입력 칸의 위에 놓습니다. 라디오 버튼을 제외한 입력 칸과 버튼은 폼의 안쪽 너비를 모두 사용하고, 높이는 \`44px\` 이상입니다.
5. 너비 320px에서 글자 크기를 두 배로 키워도 페이지가 가로로 넘치지 않습니다. \`overflow-x: hidden\`으로 넘친 부분을 숨기지 않고, 넘친 원인을 고칩니다.

너비 1,200px에서 그림이 원래 크기로 보이려면 왼쪽 열이 640px 이상이어야 합니다. 소개 구역에 안쪽 여백이나 테두리를 지정하면 그 너비만큼 더 넓어야 합니다. 예를 들어 본문의 너비가 1,100px, 양쪽 안쪽 여백이 16px씩, 열의 간격이 32px이라고 합니다. 신청 구역의 너비는 320px이므로 왼쪽 열의 너비는 1,100 - (16 + 16) - 32 - 320 = 716px입니다. 640px보다 넓으므로 그림이 줄어들지 않습니다.
`,
      cells: [
        {
          kind: "code",
          id: "layout-css",
          label: "layout.css",
          lang: "css",
          starter: css`
/* TODO: 머리말을 화면 위쪽에 고정하고, 이름과 메뉴를 양쪽 끝에 놓습니다. */

/* TODO: 세 구역을 한 열로 배치하고, 너비 900px부터 두 열로 바꿉니다. */

/* TODO: 그림, 행사 정보, 시간표를 배치합니다. */

/* TODO: 폼의 레이블, 입력 칸, 버튼을 배치합니다. */
`,
        },
      ],
    },
    {
      id: "states",
      title: "상태와 움직임, 설계 설명",
      tier: "supplement",
      instructions: md`
\`states.css\`에서 사용자의 동작에 따라 바뀌는 모양과 움직임을 추가합니다([[lesson:css-states-pseudo]], [[lesson:css-transitions-animations]]). 이메일의 오류 안내문은 \`index.html\`에도 추가합니다. 마지막으로 완성한 페이지의 설계를 설명합니다.

**마우스와 초점**

1. 메뉴의 링크와 신청 버튼은 마우스 포인터를 올리면 색이나 밑줄 같은 모양이 바뀝니다.
2. 신청 버튼은 마우스 포인터를 올리면 위로 \`2px\` 이동합니다.
3. 버튼에 지정하는 전환 시간은 모두 100~300ms입니다. 전환할 속성에는 버튼을 이동하는 데 사용한 \`transform\`이나 \`translate\`를 지정합니다. \`all\`은 사용하지 않습니다.
4. 메뉴의 링크, 버튼, 입력 칸이 키보드로 초점을 받으면 두께가 \`2px\` 이상인 외곽선이 보입니다.

**이메일의 오류 안내문**

1. \`index.html\`의 이메일 칸 아래에 \`<p class="error" id="email-error">\`를 추가하고, 올바른 형식을 알리는 문장을 작성합니다.
2. 이메일 칸에 \`aria-describedby="email-error"\`를 지정합니다. 입력 칸을 설명하는 요소의 \`id\`를 지정하는 속성입니다. 스크린 리더는 입력 칸의 이름과 함께 이 설명을 읽습니다.
3. 안내문은 처음에는 보이지 않습니다. 사용자가 **값을 입력하고 칸을 떠났는데 그 값이 조건에 맞지 않을 때만** 보입니다. 이 상태는 의사 클래스 \`:user-invalid\`로 선택합니다.
4. 안내문이 보일 때는 이메일 칸의 테두리 색도 바뀝니다.

다음은 이메일 칸의 상태에 따른 결과입니다.

| 이메일 칸의 상태 | 안내문 | 테두리 색 |
| --- | --- | --- |
| 아직 입력하지 않았습니다. | 보이지 않음 | 원래 색 |
| \`hana\`를 입력하고 다른 칸으로 이동했습니다. | 보임 | 바뀐 색 |
| \`hana@example.com\`으로 고쳤습니다. | 보이지 않음 | 원래 색 |

**움직임**

1. \`html\`에 \`scroll-behavior: smooth\`를 지정합니다. 메뉴의 링크를 누르면 페이지가 부드럽게 스크롤됩니다.
2. 기기에서 동작 줄이기를 설정한 사용자에게는 버튼의 이동과 부드러운 스크롤을 적용하지 않습니다. 이 설정은 미디어 쿼리 \`prefers-reduced-motion\`으로 확인합니다.
`,
      cells: [
        {
          kind: "code",
          id: "states-css",
          label: "states.css",
          lang: "css",
          starter: css`
/* TODO: 마우스 포인터를 올렸을 때, 초점을 받았을 때,
   잘못 입력했을 때의 모양을 정합니다. */

/* TODO: 움직임을 추가하고,
   동작 줄이기를 설정한 사용자에게는 적용하지 않습니다. */
`,
        },
        {
          kind: "text",
          id: "states-answer",
          prompt: "완성한 코드를 근거로 다음 네 가지를 차례대로 설명하십시오.\n\n1. 대비를 확인한 색 조합 두 개와 각각의 대비 비율을 작성하십시오.\n2. 메뉴의 링크로 이동했을 때 제목이 머리말에 가려지는 이유와, 가려지지 않게 한 방법을 설명하십시오.\n3. 너비 320px에서 넘칠 수 있던 요소 두 가지와, 각 요소를 고친 선언을 작성하십시오.\n4. CSS를 지워도 내용의 의미를 알 수 있는 이유를 자신의 코드에 있는 요소를 예로 들어 설명하십시오.",
          minChars: 250,
          template: "1. 색 조합과 대비 비율:\n\n2. 제목이 가려지는 이유와 가려지지 않게 한 방법:\n\n3. 넘칠 수 있던 요소와 고친 선언:\n\n4. CSS를 지워도 의미를 알 수 있는 이유:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "문서의 구조", points: 25, guide: "제목, 메뉴, 목록, 표, 폼이 의미에 맞는 요소로 작성되어 있고, 입력 칸의 레이블과 표의 제목 셀이 바르게 연결되어 있다." },
    { id: "r2", label: "색과 텍스트", points: 20, guide: "색을 변수 몇 개로 정해 일관되게 사용하고, 모든 텍스트의 대비가 충분하며, 사용자가 설정한 글자 크기에 따라 텍스트의 크기가 바뀐다." },
    { id: "r3", label: "화면 배치", points: 30, guide: "좁은 화면과 넓은 화면의 배치가 모두 자연스럽고, 텍스트가 길거나 글자 크기가 커도 넘치지 않는다." },
    { id: "r4", label: "상태와 움직임", points: 10, guide: "마우스 포인터를 올린 상태, 초점을 받은 상태, 오류 상태를 눈으로 구분할 수 있다. 움직임이 짧고, 동작 줄이기를 설정한 사용자에게는 움직임을 적용하지 않는다." },
    { id: "r5", label: "설계 설명", points: 15, guide: "대비의 값, 제목이 가려지는 이유, 넘침을 고친 선언, CSS 없이도 의미를 알 수 있는 이유를 자신의 코드를 근거로 구체적으로 설명한다." },
  ],
  autoTests: [
    {
      id: "t-outline",
      taskId: "document",
      title: "구역, 제목, 메뉴",
      code: js`
const tags = (list) => list.map((s) => document.querySelector(s)?.tagName);
equal(tags([".site-header", ".page", ".site-footer"]), ["HEADER", "MAIN", "FOOTER"], "차례로 .site-header, .page, .site-footer의 요소입니다.");
equal(tags(["#about", "#schedule", "#apply"]), ["SECTION", "SECTION", "SECTION"], "차례로 #about, #schedule, #apply의 요소입니다.");
equal($$("h1, h2, h3").map((h) => h.tagName + " " + text(h)), ["H1 겨울 책 축제", "H2 시간표", "H2 참가 신청"], "문서에 있는 제목입니다.");
equal($$("header nav ul > li > a").map((a) => [text(a), a.getAttribute("href")]), [["소개", "#about"], ["시간표", "#schedule"], ["신청", "#apply"]], "header 안의 nav에 목록으로 작성한 [링크의 텍스트, 주소]입니다.");
`,
      hint: "여는 태그의 이름을 바꾸면 닫는 태그의 이름도 함께 바꿉니다. 메뉴는 `<nav>` 안에 `<ul>`을 두고, 링크마다 `<li><a href=\"#about\">소개</a></li>`처럼 작성합니다.",
    },
    {
      id: "t-facts",
      taskId: "document",
      title: "그림과 행사 정보",
      code: js`
const img = $("#about img");
ok((img.getAttribute("alt") ?? "").trim().length >= 4, "그림의 내용을 설명하는 대체 텍스트를 alt에 4자 이상으로 작성합니다. 지금: " + show(img.getAttribute("alt")));
equal([img.getAttribute("width"), img.getAttribute("height")], ["640", "240"], "그림의 [width, height] 속성입니다.");
const facts = $$("dl.facts dt").map((dt) => [text(dt), dt.nextElementSibling?.tagName === "DD" ? text(dt.nextElementSibling) : "(dd 없음)"]);
equal(facts.map(([name]) => name), ["날짜", "장소", "요금"], "행사 정보의 이름(dt)입니다.");
equal(facts.slice(1).map(([, value]) => value), ["본관 3층", "무료"], "장소와 요금의 값(dd)입니다.");
equal($$("dl.facts time").map((t) => t.dateTime), ["2027-01-16", "2027-01-17"], "날짜에 쓴 time의 datetime입니다.");
`,
      hint: "`<dt>` 바로 다음에 그 값을 `<dd>`로 작성합니다. 날짜는 `<dt>날짜</dt>` 다음의 `<dd>` 안에 `<time datetime=\"2027-01-16\">2027년 1월 16일</time>`처럼 작성하고, 17일도 `<time>`으로 감쌉니다.",
    },
    {
      id: "t-table",
      taskId: "document",
      title: "시간표",
      code: js`
const table = document.querySelector("#schedule .scroll table");
ok(table, "#schedule 안의 .scroll에 표가 없습니다.");
const wrap = $(".scroll");
ok(table.caption && text(table.caption) !== "", "표의 설명(caption)이 없습니다.");
equal([wrap.getAttribute("tabindex"), wrap.getAttribute("role")], ["0", "region"], ".scroll의 [tabindex, role]입니다.");
ok((wrap.getAttribute("aria-label") ?? "").trim() !== "" || wrap.hasAttribute("aria-labelledby"), ".scroll에 이름(aria-label)이 없습니다.");
equal(Array.from(table.rows, (r) => Array.from(r.cells, (c) => text(c))), [["시간", "16일(토)", "17일(일)"], ["10:00", "여는 말", "책 만들기"], ["14:00", "작가와의 만남", "낭독회"], ["16:00", "헌책 장터"]], "표의 셀에 있는 텍스트입니다.");
equal(Array.from(table.querySelectorAll("th"), (th) => th.scope), ["col", "col", "col", "row", "row", "row"], "제목 셀(th)의 scope를 차례로 나열한 것입니다.");
equal(table.rows[3].cells[1].colSpan, 2, "헌책 장터가 차지하는 열의 수입니다.");
`,
      hint: "첫 행의 셀은 `<th scope=\"col\">`, 시각이 있는 셀은 `<th scope=\"row\">`입니다. 병합한 셀은 `<td colspan=\"2\">` 하나로 작성하고, 그 행에는 `<td>`를 더 추가하지 않습니다.",
    },
    {
      id: "t-form",
      taskId: "document",
      title: "신청 폼",
      code: js`
const form = $("#apply-form");
equal(form.tagName, "FORM", "#apply-form의 요소입니다.");
const missing = ["name", "email", "day", "people", "memo"].filter((n) => !form.elements[n]);
equal(missing, [], "폼에 없는 칸의 name입니다.");
const { name, email, people, memo } = form.elements;
const days = $$('#apply-form input[name="day"]');
const unlabelled = [name, email, people, memo, ...days].filter((el) => !el.labels.length || text(el.labels[0]) === "" || !visible(el.labels[0]));
equal(unlabelled.map((el) => el.name), [], "보이는 레이블이 연결되지 않은 입력 칸입니다.");
equal([name.autocomplete, email.autocomplete], ["name", "email"], "이름과 이메일의 autocomplete입니다.");
equal(days.map((d) => [d.type, d.value]), [["radio", "16"], ["radio", "17"]], "참가할 날의 [type, value]입니다.");
ok(days.every((d) => d.closest("fieldset")?.querySelector(":scope > legend")), "참가할 날의 라디오 버튼을 fieldset과 legend로 묶어야 합니다.");
equal([people.value, memo.tagName, memo.maxLength], ["1", "TEXTAREA", 200], "차례로 인원의 초깃값, 남길 말의 요소와 최대 문자 수입니다.");
const button = $$("#apply-form button, #apply-form input[type=submit]").find((b) => b.type === "submit");
equal(button && (text(button) || button.value), "신청하기", "제출 버튼의 텍스트입니다.");
const passes = (change) => {
  form.reset();
  Object.assign(name, { value: "김하나" }); Object.assign(email, { value: "hana@example.com" }); Object.assign(people, { value: "2" });
  days[0].checked = true;
  change();
  return form.checkValidity();
};
equal(passes(() => {}), true, "모두 바르게 입력했을 때 제출할 수 있는지입니다.");
const wrong = { "이름이 빈 값": () => { name.value = ""; }, "이메일이 hana": () => { email.value = "hana"; }, "날을 고르지 않음": () => { days[0].checked = false; }, "인원이 0": () => { people.value = "0"; }, "인원이 5": () => { people.value = "5"; } };
equal(Object.keys(wrong).filter((k) => passes(wrong[k])), [], "제출되지 않아야 하는데 제출되는 경우입니다.");
passes(() => {});
equal(Object.fromEntries(new FormData(form)), { name: "김하나", email: "hana@example.com", day: "16", people: "2", memo: "" }, "폼을 제출할 때 보내는 데이터입니다.");
`,
      hint: "레이블의 `for`와 입력 칸의 `id`가 같은지 먼저 확인합니다. 라디오 버튼은 둘 다 `name=\"day\"`이고, `required`는 하나에만 지정해도 됩니다. 인원은 `type=\"number\" min=\"1\" max=\"4\" value=\"1\"`입니다.",
    },
    {
      id: "t-colors",
      taskId: "theme",
      title: "변수로 지정한 색",
      code: js`
${RULES}
const isRoot = (r) => /^(?::root|html)\b/.test(r.selectorText ?? "");
const vars = new Set(rules.filter(isRoot).flatMap((r) => Array.from(r.style)).filter((p) => p.startsWith("--")));
const colorVars = Array.from(vars).filter((p) => CSS.supports("color", getComputedStyle(document.documentElement).getPropertyValue(p).trim()));
ok(colorVars.length >= 4, ":root에 색을 저장한 변수가 네 개 이상 있어야 합니다. 지금: " + colorVars.length + "개");
const plain = /^(?:transparent|currentcolor|inherit|initial|unset|revert|revert-layer)$/i;
const written = (value) => (value.replace(/var\((?:[^()]|\([^()]*\))*\)/g, "").replace(/url\((?:[^()]|\([^()]*\))*\)/g, "").match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|\b[a-z][a-z-]*\b/gi) ?? []).filter((t) => /^#|\($/.test(t) || (!plain.test(t) && CSS.supports("color", t)));
const direct = rules.filter((r) => !isRoot(r)).flatMap((r) => r.style.cssText.split(";").map((d) => d.trim()).filter((d) => /^(?!--)[a-z-]*(?:color|background|border|shadow|outline|fill|stroke|decoration)[a-z-]*\s*:/.test(d) && written(d.slice(d.indexOf(":") + 1)).length).map((d) => r.selectorText + " { " + d + " }"));
equal(direct, [], "변수를 사용하지 않고 색을 직접 지정한 선언입니다.");
`,
      hint: "`:root { --accent: #1e3a8a; }`처럼 변수를 만들고, 다른 규칙에서는 `background: var(--accent)`처럼 사용합니다. 그림자에 쓴 색도 변수로 만듭니다.",
    },
    {
      id: "t-contrast",
      taskId: "theme",
      title: "텍스트와 버튼의 대비",
      code: js`
${COLORS}
// 바깥 요소부터 차례로 바탕을 칠해 글자 뒤에 실제로 보이는 색을 구한다.
const backdrop = (el) => {
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const layers = ["white"];
  for (let e = el; e; e = e.parentElement) layers.splice(1, 0, getComputedStyle(e).backgroundColor);
  for (const c of layers) { g.fillStyle = c; g.fillRect(0, 0, 1, 1); }
  return "rgb(" + Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3)).join(", ") + ")";
};
const names = [".brand", "nav a", "h1", "h2", "#about p", "dt", "dd", "caption", "thead th", "tbody th, tr:nth-child(2) th", "td", "label", "legend", "#apply-form button", ".site-footer"];
const low = names.map((s) => [s, contrast(css(s, "color"), backdrop($(s)))]).filter(([, ratio]) => ratio < 4.5);
equal(low, [], "대비가 4.5보다 낮은 [요소, 대비]입니다.");
ok(contrast(backdrop($(".site-header")), backdrop($("main"))) > 1.05, "머리말과 본문의 배경색이 같거나 거의 같습니다. 두 배경색의 대비가 1.05보다 커야 합니다.");
const button = $("#apply-form button");
const ratio = contrast(backdrop(button), backdrop(button.parentElement));
ok(ratio >= 3, "신청 버튼의 배경색과 주변 배경색의 대비: " + ratio);
`,
      hint: "링크에는 브라우저가 정한 기본 글자색이 있으므로 색을 `<a>`에 직접 지정해야 바뀝니다. 배경을 어둡게 바꾼 요소에서는 글자색도 밝게 바꿉니다.",
    },
    {
      id: "t-type",
      taskId: "theme",
      title: "텍스트의 크기와 줄",
      code: js`
${RULES}
const root = document.documentElement;
// 브라우저의 기본 글자(16px)를 키워 둔 학습자의 화면도 같은 기준으로 잰다.
const probe = document.body.appendChild(document.createElement("i"));
probe.style.fontSize = "medium";
const grown = parseFloat(css(probe, "font-size")) / 16;
probe.remove();
const px = (selector, property = "font-size") => parseFloat(css(selector, property)) / grown;
await resize(1200);
const size = px("#about p");
ok(size >= 16 && size <= 20, "소개 문단의 글자 크기: " + size + "px");
ok(px("#about p", "line-height") / size >= 1.5, "소개 문단의 줄 높이: " + css("#about p", "line-height") + " (글자 크기 " + size + "px)");
const letters = box("#about p").width / (size * grown);
ok(letters <= 45.1, "너비 1200px 화면에서 소개 문단 한 줄의 길이는 글자 크기의 " + Math.round(letters) + "배입니다.");
ok(px("h1") >= 40, "너비 1200px 화면에서 h1의 크기: " + px("h1") + "px");
await resize(320);
ok(px("h1") <= 32, "너비 320px 화면에서 h1의 크기: " + px("h1") + "px");
ok(px("h1") > px("h2") && px("h2") > size, "너비 320px 화면에서 h1, h2, 소개 문단의 글자 크기: " + [px("h1"), px("h2"), size].join(", ") + "px");
const fixed = rules.filter((r) => /^(?::root|html)$/.test(r.selectorText) && /px/.test(r.style.fontSize));
equal(fixed.length, 0, "html의 글자 크기를 px로 정하면 사용자의 설정이 무시됩니다. 그런 규칙의 수입니다.");
root.style.fontSize = 2 * parseFloat(getComputedStyle(root).fontSize) + "px";
near(px("#about p") / size, 2, 0.01, "기본 글자 크기를 두 배로 키웠을 때 소개 문단의 글자 크기가 커진 배수");
`,
      hint: "글자 크기는 `rem`으로 지정합니다. `<h1>`은 `clamp(1.75rem, 1rem + 3vw, 2.75rem)`처럼 최솟값과 최댓값 사이에서 화면 너비에 따라 바뀌게 합니다. 소개 문단의 한 줄 길이는 `max-width: 40em`처럼 제한합니다.",
    },
    {
      id: "t-header",
      taskId: "layout",
      title: "고정된 머리말과 메뉴",
      code: js`
${SCROLL}
await resize(900);
const brand = box(".brand"), links = $$(".site-header nav a").map((a) => box(a));
ok(brand.left <= 48 && links.at(-1).right >= root.clientWidth - 48, "너비 900px에서 이름은 왼쪽 끝, 메뉴는 오른쪽 끝에 있어야 합니다. 이름의 왼쪽 " + Math.round(brand.left) + "px, 메뉴의 오른쪽 " + Math.round(links.at(-1).right) + "px");
ok(links.every((l) => l.top < brand.bottom && l.bottom > brand.top), "너비 900px에서 이름과 메뉴가 한 줄에 있지 않습니다.");
makeTall();
scrollToY(700);
const header = box(".site-header");
near(header.top, 0, 0.5, "아래로 700px 스크롤했을 때 머리말의 위쪽 위치(px)");
const above = document.elementFromPoint(root.clientWidth / 2, header.bottom - 3);
ok(above?.closest(".site-header"), "스크롤하면 본문이 머리말을 가립니다. 그 위치에 보이는 요소: " + above?.nodeName.toLowerCase());
for (const id of ["schedule", "apply"]) {
  await resize(500);
  scrollToY(0);
  root.style.scrollBehavior = "auto";
  await click('.site-header a[href="#' + id + '"]');
  await until(() => scrollY > 0);
  const title = box("#" + id + " h2");
  ok(title.top >= box(".site-header").bottom - 1, "#" + id + "로 이동하면 제목이 머리말에 가려집니다. 머리말의 아래쪽 " + Math.round(box(".site-header").bottom) + "px, 제목의 위쪽 " + Math.round(title.top) + "px");
}
`,
      hint: "`position: sticky`는 `top: 0`을 함께 지정해야 고정됩니다. 본문이 머리말 위에 그려지면 머리말에 `z-index`와 배경색을 지정합니다. 이동할 구역에는 `scroll-margin-top`을 머리말의 높이보다 큰 값으로 지정합니다. 링크로 이동했을 때 구역의 위쪽에 남길 거리를 정하는 속성입니다. 좁은 화면에서 메뉴가 다음 줄로 넘어가면 머리말이 더 높아지므로, 이때의 높이를 기준으로 정합니다.",
    },
    {
      id: "t-columns",
      taskId: "layout",
      title: "한 열과 두 열",
      code: js`
const parts = () => ["#about", "#schedule", "#apply"].map((s) => box(s));
await resize(880);
let [about, schedule, apply] = parts();
ok(about.bottom <= schedule.top && schedule.bottom <= apply.top, "너비 880px에서는 소개, 시간표, 신청의 순서로 위에서 아래로 놓여야 합니다.");
await resize(1200);
$("#about img").remove();   // 소개가 짧아도 시간표가 바로 이어져야 한다.
[about, schedule, apply] = parts();
near(apply.width, 320, 0.5, "너비 1200px에서 신청의 너비(px)");
ok(about.right <= apply.left && schedule.right <= apply.left, "너비 1200px에서 신청은 소개와 시간표의 오른쪽에 있어야 합니다.");
near(apply.top, about.top, 1, "신청은 소개와 같은 높이에서 시작합니다. 신청의 위쪽 위치(px)");
ok(schedule.top >= about.bottom && schedule.top - about.bottom <= 130, "소개와 시간표 사이가 " + Math.round(schedule.top - about.bottom) + "px 벌어져 있습니다. 신청이 두 행을 모두 차지하게 합니다.");
await resize(1500);
const page = box("main");
ok(page.width <= 1100, "너비 1500px에서 본문의 너비: " + page.width + "px");
near(page.left, document.documentElement.clientWidth - page.right, 1, "본문의 왼쪽과 오른쪽에 남은 너비(px)가 같아야 합니다. 왼쪽");
`,
      hint: "`grid-template-areas: \"about apply\" \"schedule apply\"`처럼 신청이 두 행을 차지하게 합니다. 두 행의 높이가 모두 `auto`이면 남는 높이가 두 행에 나뉘어 소개와 시간표 사이가 벌어집니다. `grid-template-rows: auto 1fr`을 지정하면 남는 높이가 둘째 행에만 더해집니다.",
    },
    {
      id: "t-sticky-form",
      taskId: "layout",
      title: "머리말 아래에 고정되는 신청 구역",
      code: js`
${SCROLL}
await resize(1200);
makeTall();
const at = (y) => { scrollToY(y); return Math.round(box("#apply").top); };
const seen = [700, 1000].map(at);
equal(seen[0], seen[1], "아래로 700px과 1000px을 스크롤했을 때 신청 구역의 위쪽 위치가 같아야 합니다. 700px일 때의 위치(px)");
const bottom = box(".site-header").bottom;
ok(seen[0] >= bottom && seen[0] <= bottom + 60, "신청 구역은 머리말 바로 아래에 고정되어야 합니다. 머리말의 아래쪽 " + Math.round(bottom) + "px, 신청의 위쪽 " + seen[0] + "px");
await resize(500);
scrollToY(0);
const before = box("#apply").top;
scrollToY(300);
near(before - box("#apply").top, 300, 1, "너비 500px에서는 신청 구역이 고정되지 않고 페이지와 함께 스크롤되어야 합니다. 300px 스크롤했을 때 이동한 거리(px)");
`,
      hint: "두 열로 배치하는 미디어 쿼리 안에서 `#apply`에 `position: sticky`를 지정합니다. 그리드 항목은 기본으로 그리드 영역의 높이만큼 늘어나므로, 영역 안에서 이동할 공간이 없습니다. `align-self: start`를 지정하면 항목의 높이가 내용에 맞게 줄어들어 고정될 수 있습니다. `top`에는 머리말의 높이보다 큰 값을 지정합니다.",
    },
    {
      id: "t-overflow",
      taskId: "layout",
      title: "좁은 화면과 큰 글자 크기",
      code: js`
const root = document.documentElement;
const check = (when) => {
  const over = $$("body *").filter((el) => !el.closest("table") && el.getBoundingClientRect().right > root.clientWidth + 1).map((el) => el.nodeName.toLowerCase() + (el.className ? "." + el.className : ""));
  equal(over, [], when + " 화면의 오른쪽 끝을 넘은 요소입니다.");
  ok(root.scrollWidth <= root.clientWidth, when + " 페이지가 가로로 " + (root.scrollWidth - root.clientWidth) + "px 넘칩니다.");
};
equal(["html", "body", "main"].map((s) => css(s, "overflow-x")), ["visible", "visible", "visible"], "차례로 html, body, main의 overflow-x입니다. 넘친 부분을 숨기지 않습니다.");
for (const width of [320, 600, 900, 1200]) { await resize(width); check("너비 " + width + "px에서"); }
equal([box("#about img").width, box("#about img").height].map(Math.round).join("×"), "640×240", "너비 1200px에서 그림의 크기입니다.");
await resize(320);
const img = box("#about img");
near(img.width / img.height, 640 / 240, 0.03, "너비 320px에서 그림의 너비를 높이로 나눈 값");
root.style.fontSize = 2 * parseFloat(getComputedStyle(root).fontSize) + "px";
check("너비 320px에서 글자를 두 배로 키우면");
equal([css("td", "white-space"), css("thead th, tr:first-child th", "white-space")], ["nowrap", "nowrap"], "시간표의 셀 안에서는 줄을 바꾸지 않습니다. white-space의 값입니다.");
ok($(".scroll").scrollWidth > $(".scroll").clientWidth && ["auto", "scroll"].includes(css(".scroll", "overflow-x")), "넘친 시간표는 .scroll 안에서 스크롤되어야 합니다.");
`,
      hint: "그리드의 열을 `minmax(0, 1fr)`로 지정해야 열이 내용의 최소 너비보다 좁아질 수 있습니다. 이메일 주소처럼 공백이 없는 텍스트는 `overflow-wrap: anywhere`를 지정해 줄을 바꿉니다.",
    },
    {
      id: "t-parts",
      taskId: "layout",
      title: "행사 정보와 폼의 입력 칸",
      code: js`
const nameOf = (el) => {
  const walker = document.createTreeWalker(el.labels[0], NodeFilter.SHOW_TEXT, (n) => (n.data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP));
  const range = document.createRange();
  range.selectNode(walker.nextNode());
  return range.getBoundingClientRect();
};
for (const width of [320, 1200]) {
  await resize(width);
  const when = "너비 " + width + "px에서 ";
  const facts = $$("dl.facts dt").map((dt) => [box(dt), box(dt.nextElementSibling)]);
  ok(facts.every(([name, value]) => name.right <= value.left + 0.5 && name.top < value.bottom && name.bottom > value.top), when + "행사 정보의 이름과 값이 나란하지 않습니다.");
  equal(new Set(facts.map(([, value]) => Math.round(value.left))).size, 1, when + "행사 정보의 값이 시작하는 가로 위치의 수입니다. 세 값의 왼쪽 끝이 모두 같으면 1입니다.");
  const form = getComputedStyle($("#apply-form"));
  const inner = $("#apply-form").clientWidth - parseFloat(form.paddingLeft) - parseFloat(form.paddingRight);
  for (const el of $$('#apply-form input:not([type="radio"]), #apply-form textarea, #apply-form button')) {
    const name = el.name || "버튼";
    ok(Math.abs(box(el).width - inner) <= 2, when + name + "의 너비는 " + Math.round(box(el).width) + "px인데 폼의 안쪽 너비는 " + Math.round(inner) + "px입니다.");
    ok(box(el).height >= 44, when + name + "의 높이: " + Math.round(box(el).height) + "px");
    if (el.labels.length) ok(nameOf(el).bottom <= box(el).top + 1, when + name + "의 레이블이 입력 칸의 위에 있지 않습니다.");
  }
}
`,
      hint: "`<dl>`에 `display: grid`와 `grid-template-columns: auto 1fr`을 지정해 두 열을 만듭니다. `<dd>`에는 브라우저가 정한 왼쪽 바깥 여백이 있으므로 `margin: 0`으로 없앱니다. 라디오 버튼을 제외한 입력 칸과 버튼에는 `width: 100%`와 `min-height: 44px`을 지정합니다. `input:not([type=\"radio\"])`로 선택하면 라디오 버튼이 제외됩니다.",
    },
    {
      id: "t-states",
      taskId: "states",
      title: "마우스, 초점, 잘못 입력한 칸",
      code: js`
const look = (s) => ["background-color", "color", "box-shadow", "transform", "translate", "text-decoration-line", "text-decoration-color", "border-bottom-color", "opacity", "filter"].map((p) => css(s, p)).join(" | ");
const targets = [".site-header nav a", "#apply-form button"];
const before = targets.map(look);
const error = document.querySelector("#email-error");
ok(error && text(error) !== "", "이메일 칸의 안내문 #email-error가 없습니다.");
equal($("#apply-form").elements.email.getAttribute("aria-describedby"), "email-error", "이메일 칸의 aria-describedby입니다.");
equal(visible(error), false, "아직 입력하지 않았을 때 안내문이 보이는지입니다.");
const border = css('[name="email"]', "border-top-color");
for (const s of targets) await pretend(":hover", s);
targets.forEach((s, i) => ok(look(s) !== before[i], s + "에 마우스 포인터를 올려도 모양이 그대로입니다."));
for (const s of [".site-header nav a", "#apply-form button", '[name="email"]', '[name="memo"]']) {
  await pretend(":focus-visible", s);
  ok(css(s, "outline-style") !== "none" && parseFloat(css(s, "outline-width")) >= 2, s + "에 초점이 갔을 때의 외곽선: " + css(s, "outline-style") + " " + css(s, "outline-width"));
}
await pretend(":user-invalid", '[name="email"]');
equal(visible(error), true, "이메일을 잘못 입력하고 칸을 떠났을 때 안내문이 보이는지입니다.");
ok(css('[name="email"]', "border-top-color") !== border, "이메일을 잘못 입력해도 테두리의 색이 그대로입니다.");
`,
      hint: "마우스 포인터를 올린 상태는 `:hover`, 키보드로 초점을 받은 상태는 `:focus-visible`로 선택합니다. 안내문은 `.error { display: none; }`으로 숨기고, 이메일 칸이 `:user-invalid` 상태일 때 다시 보이게 합니다. 안내문이 이메일 칸과 부모가 같고 그 칸보다 뒤에 있으면 `[name=\"email\"]:user-invalid ~ .error`로 선택합니다. `[name=\"email\"]`을 빼면 이름 칸의 값이 조건에 맞지 않을 때도 안내문이 보일 수 있습니다. 입력 칸과 안내문을 `class=\"field\"`인 요소로 감쌌다면 `.field:has(:user-invalid) .error`로도 선택할 수 있습니다.",
    },
    {
      id: "t-motion",
      taskId: "states",
      title: "움직임과 동작 줄이기 설정",
      code: js`
const button = "#apply-form button";
const lift = () => new DOMMatrix(css(button, "transform")).f + parseFloat(css(button, "translate").split(" ")[1] || 0);
const ms = css(button, "transition-duration").split(",").map((t) => parseFloat(t) * 1000);
const names = css(button, "transition-property").split(", ");
ok(names.some((n) => ["transform", "translate"].includes(n)) && ms.every((t) => t >= 100 && t <= 300), "버튼의 전환: " + names.join(", ") + " / " + ms.join(", ") + "ms");
equal(css("html", "scroll-behavior"), "smooth", "html의 scroll-behavior입니다.");
await pretend(":hover", button);
equal(lift(), -2, "마우스 포인터를 올렸을 때 버튼이 세로로 이동한 거리(px)입니다. 위로 이동하면 음수입니다.");
await pretend("prefers-reduced-motion: reduce");
equal([lift(), css("html", "scroll-behavior")], [0, "auto"], "동작 줄이기를 설정했을 때의 [버튼이 이동한 거리, scroll-behavior]입니다.");
`,
      hint: "버튼은 `:hover` 규칙의 `transform: translateY(-2px)`로 위로 이동합니다. 전환할 속성에 `all`이 아니라 `transform`이나 `translate`를 지정했는지 확인합니다. 움직임에 관한 규칙을 모두 `@media (prefers-reduced-motion: no-preference)` 안에 작성합니다. 그러면 동작 줄이기를 설정한 사용자에게는 규칙이 적용되지 않으므로 따로 취소하지 않아도 됩니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      lang: "css",
      title: "기기의 설정과 선택한 테마",
      prompt: md`
밝은 테마와 어두운 테마가 있는 화면을 만듭니다. 사용자가 테마를 선택하지 않으면 기기의 설정을 따르고, 선택하면 기기의 설정과 관계없이 선택한 테마를 사용합니다. HTML은 고치지 않고 CSS만 작성합니다.

**주어진 것**

- 사용자가 선택한 테마는 \`<html>\`의 \`data-theme\` 속성에 \`light\`나 \`dark\`로 저장됩니다. 선택하지 않았으면 속성이 없습니다.
- 시작 코드에는 밝은 테마의 색이 \`:root\`의 변수에 저장되어 있고, \`body\`, \`.card\`, \`.button\`의 규칙이 이 변수를 사용합니다.

**결과**: 기기의 설정과 \`data-theme\`의 값에 따라 다음 테마를 사용합니다.

| 기기의 설정 | 속성 없음 | \`light\` | \`dark\` |
| --- | --- | --- | --- |
| 밝음 | 밝은 테마 | 밝은 테마 | 어두운 테마 |
| 어두움 | 어두운 테마 | 밝은 테마 | 어두운 테마 |

**규칙**

1. 어두운 테마에서는 변수의 값을 아래 표와 같이 바꿉니다.
2. \`body\`, \`.card\`, \`.button\`의 규칙은 고치지 않고 변수의 값만 바꿉니다.
3. 어두운 테마에서는 \`:root\`에 \`color-scheme: dark\`도 지정합니다. \`color-scheme\`은 브라우저가 입력 칸처럼 직접 그리는 요소를 밝은 색과 어두운 색 가운데 어느 것으로 그릴지 정하는 속성입니다.
4. 밝은 테마에서는 \`color-scheme\`의 값이 \`dark\`가 아니어야 합니다.

| 변수 | 사용하는 곳 | 어두운 테마의 값 |
| --- | --- | --- |
| \`--bg\` | 화면의 배경 | \`#0f172a\` |
| \`--card\` | \`.card\`의 배경 | \`#1e293b\` |
| \`--text\` | 텍스트 | \`#e2e8f0\` |
| \`--accent\` | 버튼의 배경 | \`#93c5fd\` |
| \`--on-accent\` | 버튼의 텍스트 | \`#0f172a\` |

예를 들어 기기의 설정이 어두움이고 \`data-theme\`이 \`light\`이면 화면의 배경은 \`#ffffff\`입니다. 같은 기기에서 속성이 없으면 화면의 배경은 \`#0f172a\`입니다.
`,
      starter: css`
:root {
  --bg: #ffffff;
  --card: #f1f5f9;
  --text: #0f172a;
  --accent: #1d4ed8;
  --on-accent: #ffffff;
}

body { margin: 0; padding: 16px; background: var(--bg); color: var(--text); font: 16px/24px sans-serif; }
.card { padding: 16px; background: var(--card); }
.button { background: var(--accent); color: var(--on-accent); }

/* TODO: 어두운 테마를 사용하는 두 경우에 변수의 값을 바꿉니다. */
`,
      page: {
        html: html`
<div class="card">
  <p>새 책이 들어왔습니다.</p>
  <label>찾기 <input type="search"></label>
  <button class="button">보기</button>
</div>
`,
      },
      tests: js`
${COLORS}
const LIGHT = { bg: "#ffffff", card: "#f1f5f9", text: "#0f172a", accent: "#1d4ed8", on: "#ffffff" };
const DARK = { bg: "#0f172a", card: "#1e293b", text: "#e2e8f0", accent: "#93c5fd", on: "#0f172a" };
const pick = (theme) => { if (theme) document.documentElement.setAttribute("data-theme", theme); else document.documentElement.removeAttribute("data-theme"); };
const looks = (want, when) => {
  sameColor(css("body", "background-color"), want.bg, when + " 화면의 바탕");
  sameColor(css(".card", "background-color"), want.card, when + " 상자의 바탕");
  sameColor(css(".card p", "color"), want.text, when + " 상자의 글자색");
  sameColor(css(".button", "background-color"), want.accent, when + " 버튼의 바탕");
  sameColor(css(".button", "color"), want.on, when + " 버튼의 글자색");
};

test("밝은 기기: 고르지 않았거나 light이면 밝다", () => {
  looks(LIGHT, "고르지 않았을 때");
  pick("light");
  looks(LIGHT, "light를 골랐을 때");
});

test("밝은 기기: dark를 고르면 어둡다", () => {
  pick("dark");
  looks(DARK, "dark를 골랐을 때");
});

test("어두운 기기: 고르지 않았거나 dark이면 어둡다", async () => {
  await pretend("prefers-color-scheme: dark");
  looks(DARK, "고르지 않았을 때");
  pick("dark");
  looks(DARK, "dark를 골랐을 때");
});

test("어두운 기기: light를 고르면 밝다", async () => {
  await pretend("prefers-color-scheme: dark");
  pick("light");
  looks(LIGHT, "light를 골랐을 때");
});

test("입력 칸: color-scheme이 테마를 따른다", async () => {
  const scheme = () => css("html", "color-scheme");
  pick("dark");
  equal(scheme(), "dark", "밝은 기기에서 dark를 골랐을 때 html의 color-scheme입니다.");
  await pretend("prefers-color-scheme: dark");
  equal(scheme(), "dark", "어두운 기기에서 dark를 골랐을 때 html의 color-scheme입니다.");
  pick(null);
  equal(scheme(), "dark", "어두운 기기에서 고르지 않았을 때 html의 color-scheme입니다.");
  pick("light");
  ok(!scheme().includes("dark"), "어두운 기기에서 light를 골랐을 때 html의 color-scheme: " + scheme());
});
`,
      hints: [
        "어두운 테마를 사용하는 경우를 먼저 나눕니다. 하나는 사용자가 `dark`를 선택한 경우입니다. 다른 하나는 기기의 설정이 어두움이고 사용자가 `light`를 선택하지 않은 경우입니다. 두 경우에 규칙을 하나씩 작성합니다.",
        "미디어 쿼리 안에서 `:root`만 선택하면 `data-theme`이 `light`인 화면에도 어두운 색이 적용됩니다. `:not([data-theme=\"light\"])`을 붙여 이 경우를 제외합니다.",
        "첫째 규칙의 선택자는 `:root[data-theme=\"dark\"]`입니다. 둘째 규칙은 `@media (prefers-color-scheme: dark)` 안에 `:root:not([data-theme=\"light\"])`으로 작성합니다. 두 규칙에 `color-scheme: dark`와 변수 다섯 개의 어두운 테마 값을 똑같이 지정합니다.",
      ],
      solution: css`
:root {
  color-scheme: light;
  --bg: #ffffff;
  --card: #f1f5f9;
  --text: #0f172a;
  --accent: #1d4ed8;
  --on-accent: #ffffff;
}

body { margin: 0; padding: 16px; background: var(--bg); color: var(--text); font: 16px/24px sans-serif; }
.card { padding: 16px; background: var(--card); }
.button { background: var(--accent); color: var(--on-accent); }

:root[data-theme="dark"] {
  color-scheme: dark;
  --bg: #0f172a;
  --card: #1e293b;
  --text: #e2e8f0;
  --accent: #93c5fd;
  --on-accent: #0f172a;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
    --bg: #0f172a;
    --card: #1e293b;
    --text: #e2e8f0;
    --accent: #93c5fd;
    --on-accent: #0f172a;
  }
}
`,
    },
    {
      key: "ch2",
      lang: "css",
      title: "한 달 달력",
      prompt: md`
2027년 1월의 달력을 만듭니다. HTML은 고치지 않고 CSS만 작성합니다.

**주어진 것**

- \`.week\`는 월요일부터 일요일까지 요일 7개가 들어 있는 목록입니다.
- \`.days\`는 1일부터 31일까지 날짜 31개가 차례로 들어 있는 목록입니다.
- \`.event\`는 행사가 있는 16일과 17일의 \`<li>\`에 지정된 클래스입니다.

**결과**: 요일과 날짜가 다음과 같이 배치됩니다.

\`\`\`text
월 화 수 목 금 토 일
             1  2  3
 4  5  6  7  8  9 10
11 12 13 14 15 16 17
18 19 20 21 22 23 24
25 26 27 28 29 30 31
\`\`\`

**규칙**

1. 요일과 날짜를 각각 너비가 같은 일곱 열로 배치합니다. 열의 간격과 행의 간격은 모두 \`4px\`입니다.
2. 1월 1일은 금요일이므로 1일을 금요일의 열에 놓습니다.
3. 날짜의 셀은 정사각형입니다. 요소의 너비와 높이의 비율은 \`aspect-ratio\` 속성으로 정합니다.
4. 토요일 날짜의 글자색은 \`#1d4ed8\`, 일요일 날짜의 글자색은 \`#b91c1c\`입니다. 토요일과 일요일에 규칙을 하나씩 작성합니다.
5. \`:nth-child(2)\`처럼 번호 하나만 지정하는 선택자는 사용하지 않습니다. 1일을 선택할 때도 마찬가지입니다.
6. 행사가 있는 날의 셀에는 지름이 \`8px\`이고 색이 \`#b45309\`인 원을 표시합니다. 원은 의사 요소로 만들고, 셀의 위쪽 끝과 오른쪽 끝에서 각각 \`4px\` 떨어진 위치에 놓습니다.

달력의 너비는 304px입니다. 간격 여섯 개의 너비 24px을 빼고 일곱 열로 나누면 $(304 - 24) \div 7 = 40$이므로, 날짜의 셀은 너비와 높이가 모두 40px이 됩니다.
`,
      starter: css`
.calendar { width: 304px; }

/* TODO: 요일과 날짜를 일곱 열로 배치하고, 1일을 금요일의 열에 놓습니다. */

/* TODO: 토요일 날짜와 일요일 날짜의 글자색을 정합니다. */

/* TODO: 행사가 있는 날의 셀에 원을 표시합니다. */
`,
      page: {
        html: html`
<style>
  * { box-sizing: border-box; }
  body { margin: 16px; font: 14px/20px sans-serif; }
  ul, ol { margin: 0; padding: 0; list-style: none; }
  li { text-align: center; }
  .days li { background: whitesmoke; }
</style>
<div class="calendar">
  <ul class="week"><li>월</li><li>화</li><li>수</li><li>목</li><li>금</li><li>토</li><li>일</li></ul>
  <ol class="days">
    <li>1</li><li>2</li><li>3</li><li>4</li><li>5</li><li>6</li><li>7</li><li>8</li><li>9</li><li>10</li>
    <li>11</li><li>12</li><li>13</li><li>14</li><li>15</li><li class="event">16</li><li class="event">17</li><li>18</li><li>19</li><li>20</li>
    <li>21</li><li>22</li><li>23</li><li>24</li><li>25</li><li>26</li><li>27</li><li>28</li><li>29</li><li>30</li><li>31</li>
  </ol>
</div>
`,
      },
      tests: js`
${COLORS}
const days = $$(".days li"), week = $$(".week li");
const weekday = (el) => { const x = box(el).left + box(el).width / 2; return week.findIndex((w) => box(w).left <= x && x <= box(w).right); };

test("열: 일곱 열의 너비가 같고 4px씩 떨어져 있다", () => {
  equal(week.map((el) => Math.round(box(el).width * 10) / 10), Array(7).fill(40), "요일 칸의 너비입니다. (304 - 24) / 7 = 40입니다.");
  equal(week.slice(1).map((el, i) => Math.round(box(el).left - box(week[i]).right)), Array(6).fill(4), "이웃한 요일 사이의 거리입니다.");
  equal(new Set(week.map((el) => Math.round(box(el).top))).size, 1, "요일이 놓인 줄의 수입니다.");
});

test("날짜: 1일은 금요일, 31일은 일요일에 놓인다", () => {
  equal([0, 1, 2, 3, 30].map((i) => weekday(days[i])), [4, 5, 6, 0, 6], "차례로 1, 2, 3, 4, 31일이 놓인 열입니다. 월요일이 0입니다.");
  equal(new Set(days.map((el) => Math.round(box(el).top))).size, 5, "날짜가 놓인 줄의 수입니다.");
});

test("칸: 정사각형이고 위아래로도 4px씩 떨어져 있다", () => {
  equal([days[0], days[20]].map((el) => [box(el).width, box(el).height].map(Math.round)), [[40, 40], [40, 40]], "1일과 21일 칸의 [너비, 높이]입니다.");
  near(box(days[10]).top - box(days[3]).bottom, 4, 0.5, "4일과 11일 사이의 거리(px)");
});

test("색: 토요일과 일요일만 다르다", () => {
  const color = (el) => { const c = rgb(css(el, "color")).join(); return c === "29,78,216" ? "토" : c === "185,28,28" ? "일" : "평일"; };
  equal(days.map(color), days.map((el, i) => ["평일", "토", "일", "평일", "평일", "평일", "평일"][i % 7]), "1일부터 31일까지의 글자색입니다.");
});

test("색: 날짜마다 번호를 적지 않는다", () => {
  const count = (source.replace(/\/\*[\s\S]*?\*\//g, "").match(/:nth-(?:last-)?child\(\s*\d+\s*\)/g) ?? []).length;
  ok(count === 0, "번호 하나만 가리키는 :nth-child()가 " + count + "번 있습니다. 7일마다 반복되는 식을 씁니다.");
});

test("점: 행사가 있는 날의 오른쪽 위에 있다", () => {
  const dot = (el) => ["::before", "::after"].map((name) => getComputedStyle(el, name)).find((s) => s.content !== "none" && s.content !== "normal" && s.display !== "none");
  equal(days.filter(dot).map((el) => text(el)), ["16", "17"], "점이 있는 날짜입니다.");
  days[15].style.textAlign = "left"; // 점의 자리는 글이 끝나는 곳과 관계가 없어야 한다.
  const s = dot(days[15]);
  equal([s.width, s.height, s.top, s.right].map((v) => Math.round(parseFloat(v))), [8, 8, 4, 4], "점의 [너비, 높이, 위쪽 거리, 오른쪽 거리](px)입니다.");
  ok(s.position === "absolute" && parseFloat(s.borderTopLeftRadius) >= (s.borderTopLeftRadius.endsWith("%") ? 50 : 4), "점이 칸을 기준으로 놓인 원이어야 합니다. position " + s.position + ", border-radius " + s.borderTopLeftRadius);
  sameColor(s.backgroundColor, "#b45309", "점의 색");
  ok(css(days[15], "position") !== "static", "점의 기준이 될 칸에 position이 없어 점이 화면의 모서리에 놓입니다.");
});
`,
      hints: [
        "먼저 `.week`와 `.days`에 똑같은 그리드를 지정합니다. 그다음 첫 날짜가 시작하는 열만 정하면, 나머지 날짜는 그 뒤의 셀에 차례로 배치됩니다. 첫 날짜는 `:first-child`로 선택합니다.",
        "열의 너비를 `minmax(0, 1fr)`로 지정하면 내용의 길이와 관계없이 일곱 열의 너비가 같습니다. 1일이 금요일이므로 토요일은 2, 9, 16, 23, 30일입니다. `:nth-child(7n + 2)`의 `n`에 0, 1, 2, 3, 4를 차례로 대입하면 이 번호가 됩니다. 원의 위치는 날짜의 셀을 기준으로 정해야 하므로 `.event`에 `position: relative`가 필요합니다.",
        "두 목록에 `display: grid`, `grid-template-columns: repeat(7, minmax(0, 1fr))`, `gap: 4px`을 지정합니다. 첫 날짜에는 `grid-column-start: 5`, 모든 날짜에는 `aspect-ratio: 1`을 지정합니다. 토요일은 `.days li:nth-child(7n + 2)`, 일요일은 `.days li:nth-child(7n + 3)`으로 선택합니다. 원은 `.event::after`에 `content: \"\"`와 `position: absolute`를 지정해 만듭니다. 여기에 `top`, `right`, `width`, `height`, `background`와 `border-radius: 50%`를 더합니다.",
      ],
      solution: css`
.calendar { width: 304px; }

.week, .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
.days li { aspect-ratio: 1; }
.days li:first-child { grid-column-start: 5; }

.days li:nth-child(7n + 2) { color: #1d4ed8; }
.days li:nth-child(7n + 3) { color: #b91c1c; }

.event { position: relative; }
.event::after {
  content: "";
  position: absolute;
  top: 4px;
  right: 4px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #b45309;
}
`,
    },
  ],
  gradingNotes: md`
- 자동 테스트는 색이 서로 어울리는지, 여백이 일정한지, 텍스트를 읽기 쉬운지를 확인하지 못합니다. 너비 320px, 768px, 1,200px에서 화면을 열어 직접 확인합니다.
- **r2(색과 텍스트)**: 모든 텍스트의 대비가 충분해도 강조 색이 여러 개라 무엇이 버튼인지 알기 어려우면 감점합니다.
- **r5(설계 설명)**: "sticky를 써서 해결했다"처럼 이름만 작성한 답은 절반입니다. 어느 선언이 어느 요소의 무엇을 바꾸는지 설명해야 만점입니다.
`,
});
