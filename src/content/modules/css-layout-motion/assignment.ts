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
이 분야에서 배운 것을 묶어 도서관 행사의 안내 페이지를 만듭니다. HTML 파일 하나와 CSS 파일 셋이 있고, 모두 합친 화면이 바로 아래에 나타납니다. JavaScript는 쓰지 않습니다.

**핵심** 단계 세 개(문서의 뼈대, 색과 글, 화면 틀)를 차례로 완료하면 휴대폰과 컴퓨터에서 모두 쓸 수 있는 페이지가 됩니다. **보충** 단계에서 상태와 움직임을 더하고 설계를 설명합니다.
`,
  requirements: [
    "CSS를 모두 지워도 제목, 메뉴, 시간표, 신청 폼의 뜻이 그대로 읽힌다.",
    "키보드만으로 메뉴를 오가고, 시간표를 스크롤하고, 신청할 수 있다.",
    "모든 글의 대비가 4.5 이상이고, 브라우저의 글자를 두 배로 키워도 옆으로 넘치지 않는다.",
    "너비 320px에서는 한 줄로, 900px부터는 두 단으로 보인다.",
    "모든 자동 테스트가 통과한다.",
  ],
  tasks: [
    {
      id: "document",
      title: "문서의 뼈대",
      tier: "core",
      instructions: md`
\`index.html\`을 뜻에 맞는 요소로 고칩니다([[lesson:html-structure-semantics]]). 시작 코드의 \`class\`와 \`id\`는 뒤 단계에서 쓰므로 바꾸지 않습니다.

**전체**
- \`.site-header\`는 \`<header>\`, \`.page\`는 \`<main>\`, \`.site-footer\`는 \`<footer>\`, 세 구역은 \`<section>\`입니다.
- \`겨울 책 축제\`는 \`<h1>\`, \`시간표\`와 \`참가 신청\`은 \`<h2>\`입니다.
- 머리말의 \`<nav>\` 안에 \`소개\`, \`시간표\`, \`신청\` 링크를 목록(\`<ul>\`)으로 넣습니다. 차례로 \`#about\`, \`#schedule\`, \`#apply\`로 갑니다([[lesson:html-links-paths]]).

**소개**
- 그림에 대신할 글을 적고, 원래 크기인 \`640\`과 \`240\`을 \`width\`와 \`height\`로 적습니다([[lesson:html-images-media]]).
- 행사 정보는 \`<dl class="facts">\`입니다. 이름은 차례로 \`날짜\`(2027년 1월 16일과 17일), \`장소\`(본관 3층), \`요금\`(무료)입니다. 두 날짜는 각각 \`<time>\`으로 감싸고 \`datetime\`을 적습니다.

**시간표**: 다음 표를 만듭니다([[lesson:html-tables]]). 첫 행은 열의 제목, 시각은 행의 제목입니다. 헌책 장터는 이틀 모두 열리므로 두 칸을 합칩니다.

| 시간 | 16일(토) | 17일(일) |
| --- | --- | --- |
| 10:00 | 여는 말 | 책 만들기 |
| 14:00 | 작가와의 만남 | 낭독회 |
| 16:00 | 헌책 장터 | (합친 칸) |

표에는 설명(\`<caption>\`)을 달고, \`<div class="scroll">\`에 넣습니다. 이 상자는 키보드로 스크롤할 수 있도록 \`tabindex="0"\`, \`role="region"\`과 이름(\`aria-label\`)을 적습니다.

**참가 신청**: \`<form id="apply-form">\`을 만듭니다([[lesson:html-form-inputs]], [[lesson:html-form-validation]]). 모든 칸에 보이는 이름표를 연결하고, 마지막에 제출 버튼 \`신청하기\`를 둡니다.

| 칸 | \`name\` | 조건 |
| --- | --- | --- |
| 이름 | \`name\` | 꼭 적습니다. 자동 완성은 \`name\`입니다. |
| 전자우편 | \`email\` | 꼭 적습니다. 전자우편의 형식이고 자동 완성은 \`email\`입니다. |
| 참가할 날 | \`day\` | 라디오 버튼 둘(\`16\`, \`17\`) 가운데 하나를 꼭 고릅니다. \`<fieldset>\`과 \`<legend>\`로 묶습니다. |
| 인원 | \`people\` | 1부터 4까지의 수이고 처음 값은 1입니다. |
| 남길 말 | \`memo\` | 여러 줄을 200자까지 적습니다. 비워도 됩니다. |
`,
      cells: [
        {
          kind: "code",
          id: "page-html",
          label: "index.html",
          lang: "html",
          starter: html`
<!-- TODO: 뜻에 맞는 요소로 바꾸고, 세 구역으로 가는 메뉴를 넣습니다. -->
<div class="site-header">
  <span class="brand">예제 도서관</span>
</div>

<div class="page">
  <div id="about">
    <div>겨울 책 축제</div>
    <p>책을 읽고 이야기를 나누는 이틀 동안의 행사입니다. 작가와의 만남, 책 만들기, 헌책 장터를 준비했습니다. 처음 오시는 분도 신청할 수 있습니다.</p>
    <!-- TODO: 대신할 글과 크기를 적습니다. 그림에는 책장에 꽂힌 책이 그려져 있습니다. -->
    <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 240'%3E%3Crect width='640' height='240' fill='%23dbe4f0'/%3E%3Cpath fill='%23a16207' d='M0 200h640v12H0z'/%3E%3Cpath fill='%231e3a8a' d='M90 70h40v130H90zM240 60h46v140h-46zM420 80h40v120h-40z'/%3E%3Cpath fill='%23b45309' d='M138 90h34v110h-34zM300 84h38v116h-38zM470 60h30v140h-30z'/%3E%3Cpath fill='%23475569' d='M182 78h48v122h-48zM348 96h60v104h-60zM510 100h50v100h-50z'/%3E%3C/svg%3E">
    <!-- TODO: 날짜, 장소, 요금을 이름과 값의 목록으로 적습니다. -->
  </div>

  <div id="schedule">
    <div>시간표</div>
    <!-- TODO: 스크롤할 수 있는 상자에 표를 넣습니다. -->
  </div>

  <div id="apply">
    <div>참가 신청</div>
    <!-- TODO: 신청 폼을 만듭니다. -->
  </div>
</div>

<div class="site-footer">문의: library@example.com</div>
`,
        },
      ],
    },
    {
      id: "theme",
      title: "색과 글",
      tier: "core",
      instructions: md`
\`theme.css\`에서 색과 글의 모양을 정합니다. 배치는 다음 단계에서 합니다.

**색**([[lesson:css-colors-contrast]], [[lesson:css-variables-calc]])
- 색은 \`:root\`의 변수에만 적고, 다른 규칙에서는 \`var(--…)\`로 씁니다. 테두리와 그림자의 색도 같습니다. \`states.css\`와 \`layout.css\`에서도 지킵니다.
- 모든 글과 그 바탕의 대비는 \`4.5\` 이상입니다. 메뉴의 링크, 버튼, 꼬리말도 포함합니다.
- 머리말의 바탕은 본문의 바탕과 다르고, 신청 버튼의 바탕은 주변의 바탕과 \`3\` 이상의 대비가 납니다.

**글**([[lesson:css-text-fonts]])
- 소개 글의 크기는 \`16px\`에서 \`20px\` 사이이고 줄 간격은 글자 크기의 1.5배 이상입니다. 한 줄은 글자 크기의 45배보다 길지 않습니다.
- \`<h1>\`은 화면 너비 320px에서 \`32px\` 이하, 1,200px에서 \`40px\` 이상입니다. \`<h2>\`의 크기는 \`<h1>\`과 소개 글의 사이입니다.
- 브라우저의 기본 글자를 두 배로 키운 사용자에게는 소개 글도 두 배로 보입니다. 글자 크기를 \`px\`로 적으면 커지지 않습니다.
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

/* TODO: 색을 변수로 정합니다. */
:root {
}

/* TODO: 글꼴, 글의 크기와 줄 간격, 제목의 크기를 정합니다. */

/* TODO: 바탕, 글, 링크, 버튼, 표의 색을 변수로 칠합니다. */
`,
        },
      ],
    },
    {
      id: "layout",
      title: "화면 틀과 부품",
      tier: "core",
      instructions: md`
\`layout.css\`로 배치를 정합니다. HTML은 고치지 않습니다.

**머리말**
- 화면을 내려도 위에 붙어 있고, 지나가는 본문보다 위에 보입니다([[lesson:css-position-stacking]]).
- 이름(\`.brand\`)은 왼쪽 끝, 메뉴는 오른쪽 끝에 있고 한 줄에 들어가지 않으면 다음 줄로 넘어갑니다([[lesson:css-flex-patterns]]).
- 메뉴를 눌러 옮겨 간 구역의 제목이 머리말에 가려지지 않습니다.

**본문의 틀**([[lesson:css-grid-areas]])
- 본문의 너비는 \`1100px\`을 넘지 않고 가운데에 놓입니다.
- **너비 900px 미만**: 소개, 시간표, 신청의 순서로 한 줄입니다.
- **너비 900px 이상**: 왼쪽에 소개와 시간표가 이어지고, 오른쪽에 너비 \`320px\`인 신청이 소개와 같은 높이에서 시작합니다. 화면을 내리면 신청이 머리말 아래에 붙어 따라옵니다.

**부품**([[lesson:css-flow-sizing]], [[lesson:css-forms-tables]])
- 너비 320px에서, 그리고 그 너비에서 글자를 두 배로 키워도 페이지가 옆으로 넘치지 않습니다. 넘친 것을 가리지 않고 원인을 고칩니다.
- 시간표의 칸은 줄을 바꾸지 않고, 넘치면 \`.scroll\` 안에서 스크롤됩니다. 그림은 비율을 지키며 줄어듭니다.
- 행사 정보는 이름과 값이 나란하고, 값이 시작하는 자리가 모두 같습니다.
- 폼의 글 칸과 버튼은 폼의 너비를 모두 쓰고 높이가 \`44px\` 이상입니다. 이름표는 칸의 위에 있습니다.
`,
      cells: [
        {
          kind: "code",
          id: "layout-css",
          label: "layout.css",
          lang: "css",
          starter: css`
/* TODO: 머리말을 위에 붙이고 이름과 메뉴를 양쪽 끝에 놓습니다. */

/* TODO: 좁은 화면의 틀을 만들고, 900px부터 두 단으로 바꿉니다. */

/* TODO: 그림, 행사 정보, 시간표를 배치합니다. */

/* TODO: 폼의 칸을 배치합니다. */
`,
        },
      ],
    },
    {
      id: "states",
      title: "상태와 움직임, 설계 설명",
      tier: "supplement",
      instructions: md`
\`states.css\`에서 상태에 따라 바뀌는 모양을 더합니다([[lesson:css-states-pseudo]], [[lesson:css-transitions-animations]]).

- 메뉴의 링크와 신청 버튼은 마우스를 올리면 모양이 바뀝니다. 버튼은 위로 \`2px\` 떠오르며, 100~300 ms 동안 이어집니다.
- 메뉴의 링크, 버튼, 입력 칸은 키보드로 초점이 가면 두께가 \`2px\` 이상인 외곽선이 보입니다.
- \`index.html\`의 전자우편 칸 아래에 안내 글 \`<p class="error" id="email-error">\`를 넣고 \`aria-describedby\`로 칸과 잇습니다. 이 글은 평소에 보이지 않고, **적고 떠난 값이 틀렸을 때만** 보입니다. 이때 칸의 테두리 색도 바뀝니다.
- 메뉴를 누르면 부드럽게 스크롤됩니다(\`scroll-behavior: smooth\`).
- 움직임을 줄이도록 정한 사용자에게는 버튼이 떠오르지 않고 스크롤도 바로 옮겨 갑니다.
`,
      cells: [
        {
          kind: "code",
          id: "states-css",
          label: "states.css",
          lang: "css",
          starter: css`
/* TODO: 올렸을 때, 초점이 갔을 때, 잘못 적었을 때의 모양을 정합니다. */

/* TODO: 움직임을 더하고, 줄이도록 정한 사용자를 배려합니다. */
`,
        },
        {
          kind: "text",
          id: "states-answer",
          prompt: "(1) 대비를 확인한 색 조합 두 개와 그 비율, (2) 메뉴로 옮겨 갔을 때 제목이 머리말에 가려지는 까닭과 막은 방법, (3) 너비 320px에서 넘칠 수 있던 요소 두 가지와 각각을 고친 선언, (4) CSS를 지웠을 때도 뜻이 남는 까닭을 자기 코드에서 예를 들어 적으십시오.",
          minChars: 250,
          template: "1. 색 조합과 대비:\n\n2. 제목이 가려지는 까닭과 막은 방법:\n\n3. 넘칠 수 있던 요소와 고친 선언:\n\n4. CSS 없이도 남는 뜻:",
        },
      ],
    },
  ],
  maxScore: 100,
  rubric: [
    { id: "r1", label: "문서의 뼈대", points: 25, guide: "제목, 메뉴, 목록, 표, 폼이 뜻에 맞는 요소로 되어 있고, 이름표와 표의 제목 칸이 바르게 연결되어 있다." },
    { id: "r2", label: "색과 글", points: 20, guide: "색을 변수 몇 개로 정해 일관되게 쓰고, 모든 글의 대비가 충분하며, 사용자의 글자 크기를 따른다." },
    { id: "r3", label: "화면 틀과 부품", points: 30, guide: "좁은 화면과 넓은 화면의 틀이 모두 자연스럽고, 긴 글과 큰 글자에서도 넘치지 않는다." },
    { id: "r4", label: "상태와 움직임", points: 10, guide: "올림, 초점, 오류를 눈으로 구분할 수 있고, 움직임이 짧으며 줄이려는 사용자를 배려한다." },
    { id: "r5", label: "설계 설명", points: 15, guide: "대비의 값, 가려지는 까닭, 넘침을 고친 선언, 뜻이 남는 까닭을 자기 코드에 기대어 구체적으로 쓴다." },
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
equal($$("header nav ul > li > a").map((a) => [text(a), a.getAttribute("href")]), [["소개", "#about"], ["시간표", "#schedule"], ["신청", "#apply"]], "header 안의 nav에 목록으로 넣은 [링크의 글, 주소]입니다.");
`,
      hint: "요소의 이름을 바꿀 때는 닫는 태그도 함께 바꿉니다. 메뉴는 `<nav><ul><li><a href=\"#about\">소개</a></li>…</ul></nav>`입니다.",
    },
    {
      id: "t-facts",
      taskId: "document",
      title: "그림과 행사 정보",
      code: js`
const img = $("#about img");
ok((img.getAttribute("alt") ?? "").trim().length >= 4, "그림에 무엇이 그려져 있는지 alt에 적습니다. 지금: " + show(img.getAttribute("alt")));
equal([img.getAttribute("width"), img.getAttribute("height")], ["640", "240"], "그림의 [width, height] 속성입니다.");
const facts = $$("dl.facts dt").map((dt) => [text(dt), dt.nextElementSibling?.tagName === "DD" ? text(dt.nextElementSibling) : "(dd 없음)"]);
equal(facts.map(([name]) => name), ["날짜", "장소", "요금"], "행사 정보의 이름(dt)입니다.");
equal(facts.slice(1).map(([, value]) => value), ["본관 3층", "무료"], "장소와 요금의 값(dd)입니다.");
equal($$("dl.facts time").map((t) => t.dateTime), ["2027-01-16", "2027-01-17"], "날짜에 쓴 time의 datetime입니다.");
`,
      hint: "`<dt>날짜</dt><dd><time datetime=\"2027-01-16\">2027년 1월 16일</time>…</dd>`처럼 적습니다.",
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
equal(Array.from(table.rows, (r) => Array.from(r.cells, (c) => text(c))), [["시간", "16일(토)", "17일(일)"], ["10:00", "여는 말", "책 만들기"], ["14:00", "작가와의 만남", "낭독회"], ["16:00", "헌책 장터"]], "표의 글입니다.");
equal(Array.from(table.querySelectorAll("th"), (th) => th.scope), ["col", "col", "col", "row", "row", "row"], "제목 칸(th)의 scope를 차례로 적은 것입니다.");
equal(table.rows[3].cells[1].colSpan, 2, "헌책 장터가 차지하는 열의 수입니다.");
`,
      hint: "첫 행은 `<th scope=\"col\">`, 시각은 `<th scope=\"row\">`입니다. 합친 칸은 `<td colspan=\"2\">` 하나로 적습니다.",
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
equal(unlabelled.map((el) => el.name), [], "보이는 이름표가 연결되지 않은 칸입니다.");
equal([name.autocomplete, email.autocomplete], ["name", "email"], "이름과 전자우편의 autocomplete입니다.");
equal(days.map((d) => [d.type, d.value]), [["radio", "16"], ["radio", "17"]], "참가할 날의 [type, value]입니다.");
ok(days.every((d) => d.closest("fieldset")?.querySelector(":scope > legend")), "참가할 날의 라디오 버튼을 fieldset과 legend로 묶어야 합니다.");
equal([people.value, memo.tagName, memo.maxLength], ["1", "TEXTAREA", 200], "차례로 인원의 처음 값, 남길 말의 요소와 최대 글자 수입니다.");
const button = $$("#apply-form button, #apply-form input[type=submit]").find((b) => b.type === "submit");
equal(button && (text(button) || button.value), "신청하기", "제출 버튼의 글입니다.");
const passes = (change) => {
  form.reset();
  Object.assign(name, { value: "김하나" }); Object.assign(email, { value: "hana@example.com" }); Object.assign(people, { value: "2" });
  days[0].checked = true;
  change();
  return form.checkValidity();
};
equal(passes(() => {}), true, "모두 바르게 적었을 때 제출할 수 있는지입니다.");
const wrong = { "이름이 빈 값": () => { name.value = ""; }, "전자우편이 hana": () => { email.value = "hana"; }, "날을 고르지 않음": () => { days[0].checked = false; }, "인원이 0": () => { people.value = "0"; }, "인원이 5": () => { people.value = "5"; } };
equal(Object.keys(wrong).filter((k) => passes(wrong[k])), [], "막아야 하는데 제출되는 경우입니다.");
passes(() => {});
equal(Object.fromEntries(new FormData(form)), { name: "김하나", email: "hana@example.com", day: "16", people: "2", memo: "" }, "보내는 자료입니다.");
`,
      hint: "라디오 버튼은 둘 다 `name=\"day\"`이고 `required`는 하나에만 적어도 됩니다. 인원은 `type=\"number\" min=\"1\" max=\"4\" value=\"1\"`입니다.",
    },
    {
      id: "t-colors",
      taskId: "theme",
      title: "색은 변수로만 정한다",
      code: js`
${RULES}
const isRoot = (r) => /^(?::root|html)\b/.test(r.selectorText ?? "");
const vars = new Set(rules.filter(isRoot).flatMap((r) => Array.from(r.style)).filter((p) => p.startsWith("--")));
const colorVars = Array.from(vars).filter((p) => CSS.supports("color", getComputedStyle(document.documentElement).getPropertyValue(p).trim()));
ok(colorVars.length >= 4, ":root에 색을 담은 변수가 네 개 이상 있어야 합니다. 지금: " + colorVars.length + "개");
const plain = /^(?:transparent|currentcolor|inherit|initial|unset|revert|revert-layer)$/i;
const written = (value) => (value.replace(/var\((?:[^()]|\([^()]*\))*\)/g, "").replace(/url\((?:[^()]|\([^()]*\))*\)/g, "").match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|\b[a-z][a-z-]*\b/gi) ?? []).filter((t) => /^#|\($/.test(t) || (!plain.test(t) && CSS.supports("color", t)));
const direct = rules.filter((r) => !isRoot(r)).flatMap((r) => r.style.cssText.split(";").map((d) => d.trim()).filter((d) => /^(?!--)[a-z-]*(?:color|background|border|shadow|outline|fill|stroke|decoration)[a-z-]*\s*:/.test(d) && written(d.slice(d.indexOf(":") + 1)).length).map((d) => r.selectorText + " { " + d + " }"));
equal(direct, [], "변수를 거치지 않고 색을 적은 선언입니다.");
`,
      hint: "`:root { --accent: #1e3a8a; }`처럼 이름을 붙이고 `background: var(--accent)`로 씁니다. 그림자의 색도 변수로 옮깁니다.",
    },
    {
      id: "t-contrast",
      taskId: "theme",
      title: "글과 버튼의 대비",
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
ok(contrast(backdrop($(".site-header")), backdrop($("main"))) > 1.05, "머리말의 바탕이 본문의 바탕과 같습니다.");
const button = $("#apply-form button");
const ratio = contrast(backdrop(button), backdrop(button.parentElement));
ok(ratio >= 3, "신청 버튼의 바탕과 주변 바탕의 대비: " + ratio);
`,
      hint: "링크의 색은 `<a>`에 직접 정해야 바뀝니다. 바탕을 어둡게 바꾼 곳에서는 글자색도 함께 바꿉니다.",
    },
    {
      id: "t-type",
      taskId: "theme",
      title: "글의 크기와 줄",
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
ok(size >= 16 && size <= 20, "소개 글의 크기: " + size + "px");
ok(px("#about p", "line-height") / size >= 1.5, "소개 글의 줄 간격: " + css("#about p", "line-height") + " (글자 크기 " + size + "px)");
const letters = box("#about p").width / (size * grown);
ok(letters <= 45.1, "너비 1200px 화면에서 소개 글 한 줄의 길이는 글자 크기의 " + Math.round(letters) + "배입니다.");
ok(px("h1") >= 40, "너비 1200px 화면에서 h1의 크기: " + px("h1") + "px");
await resize(320);
ok(px("h1") <= 32, "너비 320px 화면에서 h1의 크기: " + px("h1") + "px");
ok(px("h1") > px("h2") && px("h2") > size, "너비 320px 화면에서 h1, h2, 소개 글의 크기: " + [px("h1"), px("h2"), size].join(", ") + "px");
const fixed = rules.filter((r) => /^(?::root|html)$/.test(r.selectorText) && /px/.test(r.style.fontSize));
equal(fixed.length, 0, "html의 글자 크기를 px로 정하면 사용자의 설정이 무시됩니다. 그런 규칙의 수입니다.");
root.style.fontSize = 2 * parseFloat(getComputedStyle(root).fontSize) + "px";
near(px("#about p") / size, 2, 0.01, "기본 글자를 두 배로 키웠을 때 소개 글이 커진 배수");
`,
      hint: "크기는 `rem`으로 적습니다. `h1`은 `clamp(1.75rem, 1rem + 3vw, 2.75rem)`처럼 범위를 정하고, 한 줄의 길이는 `max-width: 40em`처럼 막습니다.",
    },
    {
      id: "t-header",
      taskId: "layout",
      title: "붙어 있는 머리말과 메뉴",
      code: js`
${SCROLL}
await resize(900);
const brand = box(".brand"), links = $$(".site-header nav a").map((a) => box(a));
ok(brand.left <= 48 && links.at(-1).right >= root.clientWidth - 48, "너비 900px에서 이름은 왼쪽 끝, 메뉴는 오른쪽 끝에 있어야 합니다. 이름의 왼쪽 " + Math.round(brand.left) + "px, 메뉴의 오른쪽 " + Math.round(links.at(-1).right) + "px");
ok(links.every((l) => l.top < brand.bottom && l.bottom > brand.top), "너비 900px에서 이름과 메뉴가 한 줄에 있지 않습니다.");
makeTall();
scrollToY(700);
const header = box(".site-header");
near(header.top, 0, 0.5, "700px 내렸을 때 머리말의 위쪽 위치(px)");
const above = document.elementFromPoint(root.clientWidth / 2, header.bottom - 3);
ok(above?.closest(".site-header"), "내려온 본문이 머리말 위에 그려집니다. 그 자리의 요소: " + above?.nodeName.toLowerCase());
for (const id of ["schedule", "apply"]) {
  await resize(500);
  scrollToY(0);
  root.style.scrollBehavior = "auto";
  await click('.site-header a[href="#' + id + '"]');
  await until(() => scrollY > 0);
  const title = box("#" + id + " h2");
  ok(title.top >= box(".site-header").bottom - 1, "#" + id + "로 옮겨 가면 제목이 머리말에 가려집니다. 머리말의 아래쪽 " + Math.round(box(".site-header").bottom) + "px, 제목의 위쪽 " + Math.round(title.top) + "px");
}
`,
      hint: "`position: sticky`에는 `top: 0`이 필요하고, 본문보다 위에 보이려면 `z-index`와 바탕색이 필요합니다. 옮겨 갈 구역에는 `scroll-margin-top`을 줍니다.",
    },
    {
      id: "t-columns",
      taskId: "layout",
      title: "한 줄과 두 단",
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
      hint: "`grid-template-areas: \"about apply\" \"schedule apply\"`처럼 신청이 두 행을 차지하게 합니다. 행의 높이가 `auto`이면 남는 높이가 두 행에 나뉘므로 `grid-template-rows: auto 1fr`을 씁니다.",
    },
    {
      id: "t-sticky-form",
      taskId: "layout",
      title: "따라오는 신청",
      code: js`
${SCROLL}
await resize(1200);
makeTall();
const at = (y) => { scrollToY(y); return Math.round(box("#apply").top); };
const seen = [700, 1000].map(at);
equal(seen[0], seen[1], "700px과 1000px을 내렸을 때 신청의 위쪽 위치가 같아야 합니다. 700px일 때");
const bottom = box(".site-header").bottom;
ok(seen[0] >= bottom && seen[0] <= bottom + 60, "신청은 머리말 바로 아래에 붙어야 합니다. 머리말의 아래쪽 " + Math.round(bottom) + "px, 신청의 위쪽 " + seen[0] + "px");
await resize(500);
scrollToY(0);
const before = box("#apply").top;
scrollToY(300);
near(before - box("#apply").top, 300, 1, "너비 500px에서는 붙지 않고 함께 스크롤됩니다. 300px 내렸을 때 움직인 거리(px)");
`,
      hint: "Grid의 칸은 높이가 늘어나므로 `align-self: start`가 있어야 붙어 움직일 자리가 생깁니다. `top`은 머리말의 높이보다 크게 적습니다.",
    },
    {
      id: "t-overflow",
      taskId: "layout",
      title: "좁은 화면과 큰 글자",
      code: js`
const root = document.documentElement;
const check = (when) => {
  const over = $$("body *").filter((el) => !el.closest("table") && el.getBoundingClientRect().right > root.clientWidth + 1).map((el) => el.nodeName.toLowerCase() + (el.className ? "." + el.className : ""));
  equal(over, [], when + " 화면의 오른쪽 끝을 넘은 요소입니다.");
  ok(root.scrollWidth <= root.clientWidth, when + " 페이지가 옆으로 " + (root.scrollWidth - root.clientWidth) + "px 넘칩니다.");
};
equal(["html", "body", "main"].map((s) => css(s, "overflow-x")), ["visible", "visible", "visible"], "차례로 html, body, main의 overflow-x입니다. 넘친 것을 가리지 않습니다.");
for (const width of [320, 600, 900, 1200]) { await resize(width); check("너비 " + width + "px에서"); }
equal([box("#about img").width, box("#about img").height].map(Math.round).join("×"), "640×240", "너비 1200px에서 그림의 크기입니다.");
await resize(320);
const img = box("#about img");
near(img.width / img.height, 640 / 240, 0.03, "너비 320px에서 그림의 너비를 높이로 나눈 값");
root.style.fontSize = 2 * parseFloat(getComputedStyle(root).fontSize) + "px";
check("너비 320px에서 글자를 두 배로 키우면");
equal([css("td", "white-space"), css("thead th, tr:first-child th", "white-space")], ["nowrap", "nowrap"], "시간표의 칸은 줄을 바꾸지 않습니다. white-space");
ok($(".scroll").scrollWidth > $(".scroll").clientWidth && ["auto", "scroll"].includes(css(".scroll", "overflow-x")), "넘친 시간표는 .scroll 안에서 스크롤되어야 합니다.");
`,
      hint: "Grid의 열은 `minmax(0, 1fr)`로 적어야 내용보다 좁아집니다. 띄어쓰기 없는 전자우편 주소는 `overflow-wrap: anywhere`로 줄을 바꿉니다.",
    },
    {
      id: "t-parts",
      taskId: "layout",
      title: "행사 정보와 폼의 칸",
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
  equal(new Set(facts.map(([, value]) => Math.round(value.left))).size, 1, when + "값이 시작하는 자리의 수입니다.");
  const form = getComputedStyle($("#apply-form"));
  const inner = $("#apply-form").clientWidth - parseFloat(form.paddingLeft) - parseFloat(form.paddingRight);
  for (const el of $$('#apply-form input:not([type="radio"]), #apply-form textarea, #apply-form button')) {
    const name = el.name || "버튼";
    ok(Math.abs(box(el).width - inner) <= 2, when + name + "의 너비는 " + Math.round(box(el).width) + "px인데 폼의 안쪽 너비는 " + Math.round(inner) + "px입니다.");
    ok(box(el).height >= 44, when + name + "의 높이: " + Math.round(box(el).height) + "px");
    if (el.labels.length) ok(nameOf(el).bottom <= box(el).top + 1, when + name + "의 이름표가 칸의 위에 있지 않습니다.");
  }
}
`,
      hint: "`dl`은 `grid-template-columns: auto 1fr`로 두 열을 만듭니다. `dd`에는 기본 왼쪽 여백이 있습니다. 글 칸에는 `width: 100%`와 `min-height: 44px`을 줍니다.",
    },
    {
      id: "t-states",
      taskId: "states",
      title: "올림, 초점, 잘못 적은 칸",
      code: js`
const look = (s) => ["background-color", "color", "box-shadow", "transform", "translate", "text-decoration-line", "text-decoration-color", "border-bottom-color", "opacity", "filter"].map((p) => css(s, p)).join(" | ");
const targets = [".site-header nav a", "#apply-form button"];
const before = targets.map(look);
const error = document.querySelector("#email-error");
ok(error && text(error) !== "", "전자우편 칸의 안내 글 #email-error가 없습니다.");
equal($("#apply-form").elements.email.getAttribute("aria-describedby"), "email-error", "전자우편 칸의 aria-describedby입니다.");
equal(visible(error), false, "아직 적지 않았을 때 안내 글이 보이는지입니다.");
const border = css('[name="email"]', "border-top-color");
for (const s of targets) await pretend(":hover", s);
targets.forEach((s, i) => ok(look(s) !== before[i], s + "에 마우스를 올려도 모양이 그대로입니다."));
for (const s of [".site-header nav a", "#apply-form button", '[name="email"]', '[name="memo"]']) {
  await pretend(":focus-visible", s);
  ok(css(s, "outline-style") !== "none" && parseFloat(css(s, "outline-width")) >= 2, s + "에 초점이 갔을 때의 외곽선: " + css(s, "outline-style") + " " + css(s, "outline-width"));
}
await pretend(":user-invalid", '[name="email"]');
equal(visible(error), true, "전자우편을 잘못 적고 떠났을 때 안내 글이 보이는지입니다.");
ok(css('[name="email"]', "border-top-color") !== border, "전자우편을 잘못 적어도 테두리의 색이 그대로입니다.");
`,
      hint: "안내 글은 `.error { display: none; }`이고, `:user-invalid ~ .error`나 `.field:has(:user-invalid) .error`에서 보이게 합니다.",
    },
    {
      id: "t-motion",
      taskId: "states",
      title: "움직임과 줄이기",
      code: js`
const button = "#apply-form button";
const lift = () => new DOMMatrix(css(button, "transform")).f + parseFloat(css(button, "translate").split(" ")[1] || 0);
const ms = css(button, "transition-duration").split(",").map((t) => parseFloat(t) * 1000);
const names = css(button, "transition-property").split(", ");
ok(names.some((n) => ["transform", "translate"].includes(n)) && ms.every((t) => t >= 100 && t <= 300), "버튼의 전환: " + names.join(", ") + " / " + ms.join(", ") + "ms");
equal(css("html", "scroll-behavior"), "smooth", "html의 scroll-behavior입니다.");
await pretend(":hover", button);
equal(lift(), -2, "올렸을 때 버튼이 위아래로 옮겨진 거리(px)입니다.");
await pretend("prefers-reduced-motion: reduce");
equal([lift(), css("html", "scroll-behavior")], [0, "auto"], "움직임을 줄이도록 정했을 때의 [버튼이 옮겨진 거리, scroll-behavior]입니다.");
`,
      hint: "움직이는 규칙을 모두 `@media (prefers-reduced-motion: no-preference)` 안에 적으면 따로 끌 필요가 없습니다.",
    },
  ],
  challenges: [
    {
      key: "ch1",
      lang: "css",
      title: "기기의 설정과 고른 테마",
      prompt: md`
기기의 설정을 따르되 사용자가 고르면 고른 테마를 쓰는 화면을 만듭니다. 고른 테마는 \`<html>\`의 \`data-theme\` 속성에 \`light\`나 \`dark\`로 적힙니다. 고르지 않으면 속성이 없습니다.

| 기기의 설정 | 속성 없음 | \`light\` | \`dark\` |
| --- | --- | --- | --- |
| 밝음 | 밝은 색 | 밝은 색 | 어두운 색 |
| 어두움 | 어두운 색 | 밝은 색 | 어두운 색 |

- 어두운 색은 바탕 \`#0f172a\`, 상자 \`#1e293b\`, 글 \`#e2e8f0\`, 강조 \`#93c5fd\`, 강조 위의 글 \`#0f172a\`입니다. 밝은 색은 시작 코드에 있습니다.
- \`body\`, \`.card\`, \`.button\`의 규칙은 고치지 않고 변수만 바꿉니다.
- 입력 칸도 테마를 따르도록 \`color-scheme\`을 함께 정합니다. 계산된 값은 어두울 때 \`dark\`입니다.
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

/* TODO: 어두운 색을 두 경우에 씁니다. */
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
        "어두운 색을 쓰는 경우는 둘입니다. `dark`를 골랐을 때, 그리고 기기가 어두운데 `light`를 고르지 않았을 때입니다.",
        "미디어 쿼리 안의 `:root`는 `[data-theme=\"light\"]`를 고른 화면에도 맞습니다. `:not()`으로 빼야 합니다.",
        "`@media (prefers-color-scheme: dark) { :root:not([data-theme=\"light\"]) { … } }`와 `:root[data-theme=\"dark\"] { … }`에 같은 값을 적고 `color-scheme: dark`를 함께 적습니다.",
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
2027년 1월의 날짜 31개가 목록(\`.days\`)에 1일부터 차례로 들어 있습니다. HTML은 고치지 않고 CSS만으로 달력을 만듭니다.

- 요일(\`.week\`)과 날짜(\`.days\`)는 모두 일곱 열이고, 열의 너비가 같으며 사이가 \`4px\`입니다. 월요일부터 시작합니다.
- 1월 1일은 금요일입니다. 1일을 금요일의 열에 놓습니다.
- 날짜 한 칸은 정사각형입니다.
- 토요일 날짜의 글자색은 \`#1d4ed8\`, 일요일 날짜는 \`#b91c1c\`입니다. 날짜마다 번호를 적지 않고 규칙 두 개로 정합니다.
- 행사가 있는 날(\`.event\`)의 오른쪽 위 모서리에서 \`4px\`씩 안쪽에 지름 \`8px\`인 \`#b45309\` 점을 찍습니다. 점은 가상 요소로 만듭니다.
`,
      starter: css`
.calendar { width: 304px; }

/* TODO: 요일과 날짜를 일곱 열에 놓고, 1일을 금요일에 놓습니다. */

/* TODO: 토요일과 일요일의 글자색을 정합니다. */

/* TODO: 행사가 있는 날에 점을 찍습니다. */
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
  ok(count === 0, "번호 하나만 가리키는 :nth-child()가 " + count + "번 있습니다. 7일마다 되풀이되는 식을 씁니다.");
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
        "두 목록에 같은 격자를 주고, 첫 날짜만 시작할 열을 정하면 나머지는 차례로 따라옵니다.",
        "열의 너비는 `minmax(0, 1fr)`이어야 글자의 길이와 관계없이 같습니다. 1일이 금요일이므로 토요일은 2, 9, 16일입니다. 이 수를 $7n + 2$로 나타냅니다.",
        "`.week, .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }`, `.days li:first-child { grid-column-start: 5; }`, `.days li { aspect-ratio: 1; }`, `.days li:nth-child(7n + 2) { color: #1d4ed8; }`를 쓰고 점은 `.event::after`에 `position: absolute`로 놓습니다.",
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
- 자동 테스트는 색의 조화, 여백의 고름, 글의 읽기 쉬움을 확인하지 못합니다. 너비 320px, 768px, 1,200px에서 화면을 열어 봅니다.
- **r2**: 모든 글의 대비가 충분해도 강조 색이 여러 개라 무엇이 버튼인지 알기 어려우면 감점합니다.
- **r5**: "sticky를 써서 해결했다"처럼 이름만 적은 답은 절반입니다. 어느 선언이 어느 요소의 무엇을 바꾸는지 적어야 만점입니다.
`,
});
