import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "적용되지 않는 선언 고치기",
    prompt: md`
안내 상자를 꾸미는 CSS를 고칩니다. 상자 안에는 제목, '새 글' 표시, 본문, 버튼 두 개, 도움말 링크가 있습니다. HTML은 고칠 수 없으며 CSS만 고칩니다.

시작 코드에는 적용되지 않는 선언이 규칙마다 한 곳씩, 모두 여섯 곳 있습니다. 세 곳은 잘못 작성해 브라우저가 무시한 선언이고, 세 곳은 올바르게 작성했지만 배치 방식 때문에 적용되지 않는 선언입니다. 모두 고쳐 다음 모양을 만듭니다.

1. 상자(\`.box\`): 너비 240px, 안쪽 여백 16px
2. 제목(\`.title\`): 글자색 \`#1e3a8a\`, 아래쪽 바깥 여백 8px
3. 새 글 표시(\`.badge\`): 너비 48px, 높이 24px
4. 본문(\`.text\`): 부모의 안쪽 너비보다 40px 좁은 너비
5. 버튼 줄(\`.actions\`): 버튼 사이의 간격 12px, 오른쪽 끝에 배치
6. 도움말(\`.help\`): 상자의 위쪽 끝과 오른쪽 끝에서 각각 8px 떨어진 위치

예를 들어 상자의 안쪽 너비는 240px에서 양쪽 안쪽 여백 32px을 뺀 208px입니다. 따라서 본문의 너비는 208px에서 40px을 뺀 168px이 되어야 합니다.

선택자의 이름은 바꾸지 않습니다. 실행하면 브라우저가 무시한 선언이 실행 화면 아래에 표시됩니다. 배치 방식 때문에 적용되지 않는 선언은 표시되지 않으므로 직접 찾습니다.
`,
    starter: css`
/* 일부러 틀린 코드: TODO 적용되지 않는 선언 여섯 곳을 고칩니다. */

/* 상자: 너비 240px, 안쪽 여백 16px */
.box { width: 240; padding: 16px; }

/* 제목: 글자색 #1e3a8a, 아래쪽 바깥 여백 8px */
.title { color: #1e3a8a margin: 0 0 8px; }

/* 새 글 표시: 너비 48px, 높이 24px */
.badge { width: 48px; height: 24px; background: crimson; color: white; }

/* 본문: 부모의 안쪽 너비보다 40px 좁은 너비 */
.text { width: calc(100% -40px); }

/* 버튼 줄: 버튼 사이의 간격 12px, 오른쪽 끝에 배치 */
.actions { gap: 12px; justify-content: flex-end; }

/* 도움말: 상자의 위쪽 끝과 오른쪽 끝에서 각각 8px 떨어진 위치 */
.help { top: 8px; right: 8px; }
`,
    page: {
      html: html`
<style>* { box-sizing: border-box; } body { margin: 20px; font: 16px/24px sans-serif; } h2 { font-size: 20px; margin: 0; } p { margin: 0; }</style>
<div class="box">
  <h2 class="title">점검 안내</h2>
  <span class="badge">새 글</span>
  <p class="text">오늘 밤 열한 시부터 두 시간 동안 멈춘다.</p>
  <div class="actions"><button>닫기</button><button>자세히</button></div>
  <a class="help" href="#help">?</a>
</div>
`,
    },
    tests: js`
test("상자: 너비 240px, 안쪽 여백 16px", () => {
  equal([box(".box").width, css(".box", "padding-left")], [240, "16px"], "차례로 상자의 너비와 왼쪽 안쪽 여백입니다.");
});

test("제목: 글자색과 아래쪽 바깥 여백", () => {
  equal([css(".title", "color"), css(".title", "margin-bottom")], ["rgb(30, 58, 138)", "8px"], "차례로 제목의 글자색과 아래쪽 바깥 여백입니다.");
});

test("새 글 표시: 너비 48px, 높이 24px", () => {
  equal([box(".badge").width, box(".badge").height], [48, 24], "차례로 새 글 표시의 너비와 높이입니다.");
});

test("본문: 부모의 안쪽 너비보다 40px 좁다", () => {
  equal(box(".text").width, 168, "본문의 너비는 상자의 안쪽 너비 208px에서 40px을 뺀 값이어야 합니다. 본문의 너비");
});

test("버튼 줄: 버튼 사이의 간격은 12px이고 오른쪽 끝에 있다", () => {
  const [a, b] = $$(".actions button").map((el) => box(el));
  near(b.left - a.right, 12, 0.5, "두 버튼 사이의 거리(px)");
  near(box(".box").right - b.right, 16, 0.5, "마지막 버튼과 상자의 오른쪽 끝 사이의 거리(px)입니다. 상자의 안쪽 여백과 같아야 합니다. 거리");
});

test("도움말: 상자의 오른쪽 위에서 8px 떨어져 있다", () => {
  const help = box(".help"), outer = box(".box");
  equal([Math.round(help.top - outer.top), Math.round(outer.right - help.right)], [8, 8], "차례로 상자의 위쪽과 오른쪽에서 떨어진 거리입니다.");
});

test("브라우저가 무시하는 선언이 없다", () => {
  const plain = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const wrong = plain.split(/[{};]/).map((s) => s.trim()).filter((s) => /^[\w-]+\s*:/.test(s) && !s.startsWith("--")).filter((s) => { const at = s.indexOf(":"); return !CSS.supports(s.slice(0, at).trim(), s.slice(at + 1).trim()); });
  equal(wrong, [], "브라우저가 무시하는 선언의 목록입니다.");
});
`,
    hints: [
      "먼저 코드를 실행하고 실행 화면 아래에 표시된 선언부터 고칩니다. `.box`, `.title`, `.text`에 하나씩 있습니다. 단위, 세미콜론, 빼기 기호 양옆의 공백을 확인합니다. 그다음 `.badge`, `.actions`, `.help`의 배치 방식을 확인합니다.",
      "`.badge`는 `<span>`이므로 인라인 요소이고, 이 상태에서는 너비와 높이가 적용되지 않습니다. `gap`과 `justify-content`는 `.actions`가 Flexbox일 때 적용됩니다. `.help`에는 `position`이 필요합니다. 이때 위치의 기준이 `.box`가 되도록 `.box`에도 `position`을 지정해야 합니다.",
      "`.box`의 너비는 `240px`로, `.text`의 너비는 `calc(100% - 40px)`로 고칩니다. `.title`의 `#1e3a8a` 뒤에는 세미콜론을 추가합니다. `.badge`에는 `display: inline-block`을, `.actions`에는 `display: flex`를 추가합니다. `.help`에는 `position: absolute`를, `.box`에는 `position: relative`를 추가합니다.",
    ],
    solution: css`
/* 상자: 너비 240px, 안쪽 여백 16px */
.box { position: relative; width: 240px; padding: 16px; }

/* 제목: 글자색 #1e3a8a, 아래쪽 바깥 여백 8px */
.title { color: #1e3a8a; margin: 0 0 8px; }

/* 새 글 표시: 너비 48px, 높이 24px */
.badge { display: inline-block; width: 48px; height: 24px; background: crimson; color: white; }

/* 본문: 부모의 안쪽 너비보다 40px 좁은 너비 */
.text { width: calc(100% - 40px); }

/* 버튼 줄: 버튼 사이의 간격 12px, 오른쪽 끝에 배치 */
.actions { display: flex; gap: 12px; justify-content: flex-end; }

/* 도움말: 상자의 위쪽 끝과 오른쪽 끝에서 각각 8px 떨어진 위치 */
.help { position: absolute; top: 8px; right: 8px; }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "가로 스크롤의 원인 없애기",
    prompt: md`
도서관 강좌 안내 페이지의 CSS를 고쳐, 좁은 화면에서도 가로 스크롤이 생기지 않게 합니다. HTML은 고칠 수 없습니다.

처음 상태의 페이지를 너비 \`360px\` 화면에서 열면 그림, 본문의 긴 주소, 표, 버튼이 화면보다 넓습니다. 넘친 부분을 숨기지 않고 네 가지 원인을 각각 고칩니다.

1. 페이지: 화면의 너비가 \`320px\`부터 \`900px\`까지 어떤 값이어도 가로 스크롤이 생기지 않습니다. \`html\`, \`body\`, \`.page\`에는 \`overflow\`를 지정하지 않습니다.
2. 그림(\`.photo\`): 넓은 화면에서는 원래 너비인 \`500px\`로 표시하고, 좁은 화면에서는 화면에 맞게 줄입니다. 너비와 높이의 비율은 항상 5:2입니다.
3. 본문(\`.text\`): 긴 주소를 여러 줄로 나누어 모두 표시합니다.
4. 표(\`.table\`): 셀 안의 텍스트는 줄을 바꾸지 않습니다. 넘친 부분은 \`.table\` 요소 안에서 가로로 스크롤합니다.
5. 버튼(\`.buttons\`): 너비 \`120px\`을 유지하고, 한 줄에 들어가지 않는 버튼은 다음 줄에 배치합니다.

예를 들어 그림의 너비가 \`300px\`로 줄면 높이는 \`120px\`이 되어야 합니다. 너비 \`320px\` 화면에서는 버튼 두 개가 첫 줄에, 셋째 버튼이 다음 줄에 표시됩니다.
`,
    starter: css`
/* TODO: 화면보다 넓어지는 네 가지 원인을 고칩니다. */
.photo { width: 500px; height: 200px; background: lightsteelblue; }
.text { }
.table { }
.buttons { display: flex; gap: 8px; }
.buttons button { flex: none; width: 120px; }
`,
    page: {
      html: html`
<style>* { box-sizing: border-box; } body { margin: 0; font: 16px/24px sans-serif; } .page { padding: 16px; } p { margin: 12px 0; } td, th { white-space: nowrap; padding: 4px 16px; } img { display: block; }</style>
<div class="page">
  <img class="photo" alt="도서관 건물" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='500' height='200'%3E%3Crect width='500' height='200' fill='%23b0c4de'/%3E%3C/svg%3E">
  <p class="text">신청: https://library.example/r/5e884898da28047151d0e56f8dc6292773603d0d6aabbdd6</p>
  <div class="table"><table><tr><th>날짜</th><th>시간</th><th>장소</th><th>강사</th></tr><tr><td>2026년 1월 12일</td><td>오후 두 시</td><td>본관 3층 세미나실</td><td>김서연</td></tr></table></div>
  <p class="buttons"><button>신청하기</button><button>문의하기</button><button>공유하기</button></p>
</div>
`,
    },
    tests: js`
const root = document.documentElement;
const wide = () => $$("body *").filter((el) => !el.closest("table") && el.getBoundingClientRect().right > root.clientWidth + 0.5).map((el) => el.className || el.nodeName);

test("가로 스크롤: 어떤 너비에서도 생기지 않는다", async () => {
  for (const width of [320, 360, 500, 900]) {
    await resize(width);
    equal(wide(), [], "너비 " + width + "px 화면에서 오른쪽 끝을 넘은 요소입니다.");
    ok(root.scrollWidth <= root.clientWidth, "너비 " + width + "px 화면에서 가로로 " + (root.scrollWidth - root.clientWidth) + "px 넘칩니다.");
  }
});

test("넘친 내용을 숨기지 않는다", () => {
  equal(["html", "body", ".page"].map((s) => css(s, "overflow-x")), ["visible", "visible", "visible"], "차례로 html, body, .page의 overflow-x 값입니다.");
  ok(!/overflow-wrap:\s*normal/.test(source) && css(".text", "overflow-x") === "visible", "긴 주소는 자르지 않고 줄을 바꿉니다.");
});

test("그림: 줄어들어도 비율을 유지한다", async () => {
  await resize(900);
  equal([box(".photo").width, box(".photo").height], [500, 200], "너비 900px 화면에서 그림의 너비와 높이입니다.");
  await resize(360);
  near(box(".photo").width, root.clientWidth - 32, 0.5, "너비 360px 화면에서 그림의 너비(px)는 화면에서 양쪽 여백을 뺀 값이어야 합니다. 그림의 너비");
  near(box(".photo").width / box(".photo").height, 2.5, 0.02, "그림의 너비를 높이로 나눈 값");
});

test("긴 주소: 줄을 바꾸어 모두 보인다", async () => {
  await resize(360);
  const range = document.createRange();
  range.selectNodeContents($(".text"));
  ok(range.getBoundingClientRect().right <= box(".text").right + 0.5, "주소가 문단 밖으로 나갑니다.");
});

test("표: 상자 안에서 스크롤된다", async () => {
  await resize(360);
  const table = $(".table");
  ok(table.scrollWidth > table.clientWidth && ["auto", "scroll"].includes(css(".table", "overflow-x")), "표는 줄을 바꾸지 않고 .table 안에서 스크롤되어야 합니다. 상자 " + table.clientWidth + "px, 표 " + table.scrollWidth + "px");
  equal(css("td", "white-space"), "nowrap", "표의 셀은 줄을 바꾸지 않습니다. white-space");
});

test("버튼: 너비 120px을 유지하고 다음 줄로 넘어간다", async () => {
  await resize(320);
  const list = $$(".buttons button").map((b) => box(b));
  equal(list.map((b) => b.width), [120, 120, 120], "너비 320px 화면에서 버튼의 너비입니다.");
  equal([list[0].top === list[1].top, list[1].top < list[2].top], [true, true], "첫째와 둘째 버튼은 같은 줄에, 셋째 버튼은 다음 줄에 있어야 합니다.");
});
`,
    hints: [
      "그림, 긴 주소, 표, 버튼은 화면보다 넓어지는 이유가 서로 다릅니다. 본문의 원인 표에서 이미지, 긴 주소, 표, 한 줄로 배치한 Flexbox에 해당하는 줄을 찾아 `.photo`부터 하나씩 고칩니다. 하나를 고칠 때마다 실행 화면의 너비를 바꾸어 결과를 확인합니다.",
      "그림의 `height`가 `200px`로 고정되어 있으면 너비만 줄어 비율이 달라집니다. 높이도 함께 줄어들게 합니다. `.table`은 블록 요소이므로 너비가 부모와 같습니다. 넘친 표를 그 안에서 스크롤하게 하면 됩니다. 버튼은 부모인 `.buttons`가 줄바꿈을 허용해야 다음 줄로 넘어갑니다.",
      "`.photo`에서는 `width: 500px`을 지우고 `max-width: 100%`와 `height: auto`를 지정합니다. `.text`에는 `overflow-wrap: anywhere`를 추가합니다. `.table`에는 `overflow-x: auto`를, `.buttons`에는 `flex-wrap: wrap`을 추가합니다.",
    ],
    solution: css`
.photo { max-width: 100%; height: auto; background: lightsteelblue; }
.text { overflow-wrap: anywhere; }
.table { overflow-x: auto; }
.buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.buttons button { flex: none; width: 120px; }
`,
  },
]);
