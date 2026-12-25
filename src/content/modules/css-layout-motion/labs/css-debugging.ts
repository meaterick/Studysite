import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "조용히 버려진 선언 찾기",
    prompt: md`
아래 CSS에는 버려지거나 듣지 않는 선언이 여섯 곳 있습니다. **주석에 적힌 모양**이 나오게 고칩니다. 선택자의 이름은 바꾸지 않습니다. 실행하면 화면 아래의 안내가 버려진 선언을 알려 주지만, 맞게 적었는데 듣지 않는 것은 직접 찾아야 합니다.
`,
    starter: css`
/* 일부러 틀린 코드: TODO 여섯 곳을 고칩니다. */

/* 상자: 너비 240px, 안쪽 여백 16px */
.box { width: 240; padding: 16px; }

/* 제목: 글자색 #1e3a8a, 아래쪽 여백 8px */
.title { color: #1e3a8a margin: 0 0 8px; }

/* 새 글 표시: 가로 48px, 세로 24px */
.badge { width: 48px; height: 24px; background: crimson; color: white; }

/* 본문: 너비는 부모보다 40px 좁다 */
.text { width: calc(100% -40px); }

/* 버튼 줄: 버튼 사이를 12px 띄우고 오른쪽 끝에 놓는다 */
.actions { gap: 12px; justify-content: flex-end; }

/* 도움말: 상자의 오른쪽 위에서 8px씩 떨어진 자리 */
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
  equal([box(".box").width, css(".box", "padding-left")], [240, "16px"], "차례로 상자의 너비와 왼쪽 여백입니다.");
});

test("제목: 글자색과 아래쪽 여백", () => {
  equal([css(".title", "color"), css(".title", "margin-bottom")], ["rgb(30, 58, 138)", "8px"], "차례로 제목의 글자색과 아래쪽 여백입니다.");
});

test("새 글 표시: 가로 48px, 세로 24px", () => {
  equal([box(".badge").width, box(".badge").height], [48, 24], "차례로 표시의 가로와 세로 크기입니다.");
});

test("본문: 부모보다 40px 좁다", () => {
  equal(box(".text").width, 168, "본문의 너비입니다. 상자의 안쪽 폭 208px에서 40px을 뺀 값입니다. 본문의 너비");
});

test("버튼 줄: 12px 띄우고 오른쪽 끝에 놓는다", () => {
  const [a, b] = $$(".actions button").map((el) => box(el));
  near(b.left - a.right, 12, 0.5, "두 버튼 사이의 거리(px)");
  near(box(".box").right - b.right, 16, 0.5, "마지막 버튼과 상자의 오른쪽 끝 사이의 거리(px)입니다. 상자의 안쪽 여백과 같아야 합니다. 거리");
});

test("도움말: 상자의 오른쪽 위에서 8px 떨어져 있다", () => {
  const help = box(".help"), outer = box(".box");
  equal([Math.round(help.top - outer.top), Math.round(outer.right - help.right)], [8, 8], "차례로 상자의 위쪽과 오른쪽에서 떨어진 거리입니다.");
});

test("버려지는 선언이 남아 있지 않다", () => {
  const plain = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const wrong = plain.split(/[{};]/).map((s) => s.trim()).filter((s) => /^[\w-]+\s*:/.test(s) && !s.startsWith("--")).filter((s) => { const at = s.indexOf(":"); return !CSS.supports(s.slice(0, at).trim(), s.slice(at + 1).trim()); });
  equal(wrong, [], "브라우저가 건너뛰는 선언입니다.");
});
`,
    hints: [
      "실행 화면 아래의 안내부터 봅니다. 세 곳은 값이 틀려 버려진 것이고, 세 곳은 맞는 값이지만 그 요소에서 듣지 않습니다.",
      "`<span>`은 인라인 요소라 크기를 정할 수 없습니다. `gap`과 `justify-content`는 부모가 Flexbox일 때 듣습니다. `top`과 `right`에는 `position`과 기준이 필요합니다.",
      "`240px`, `color: #1e3a8a;`, `calc(100% - 40px)`로 고치고, `.badge`에 `display: inline-block`, `.actions`에 `display: flex`, `.help`에 `position: absolute`, `.box`에 `position: relative`를 더합니다.",
    ],
    solution: css`
/* 상자: 너비 240px, 안쪽 여백 16px */
.box { position: relative; width: 240px; padding: 16px; }

/* 제목: 글자색 #1e3a8a, 아래쪽 여백 8px */
.title { color: #1e3a8a; margin: 0 0 8px; }

/* 새 글 표시: 가로 48px, 세로 24px */
.badge { display: inline-block; width: 48px; height: 24px; background: crimson; color: white; }

/* 본문: 너비는 부모보다 40px 좁다 */
.text { width: calc(100% - 40px); }

/* 버튼 줄: 버튼 사이를 12px 띄우고 오른쪽 끝에 놓는다 */
.actions { display: flex; gap: 12px; justify-content: flex-end; }

/* 도움말: 상자의 오른쪽 위에서 8px씩 떨어진 자리 */
.help { position: absolute; top: 8px; right: 8px; }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "가로 스크롤의 원인 없애기",
    prompt: md`
이 페이지는 폭 \`360px\` 화면에서 옆으로 밀립니다. 원인은 네 곳입니다. **가리지 않고** 원인을 고칩니다.

- 폭 \`320px\`부터 \`900px\`까지 가로 스크롤이 생기지 않습니다. \`html\`, \`body\`, \`.page\`에 \`overflow\`를 쓰지 않습니다.
- 그림은 화면보다 크면 줄어들되 비율(5:2)을 지키고, 넓은 화면에서는 원래 폭 \`500px\`로 보입니다.
- 본문의 긴 주소는 줄을 바꾸어 모두 보입니다.
- 표는 줄을 바꾸지 않고 \`.table\` 상자 안에서 스크롤됩니다.
- 버튼은 좁은 화면에서 다음 줄로 넘어갑니다.
`,
    starter: css`
/* TODO: 화면보다 넓어지는 원인을 고칩니다. */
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
  <p class="text">신청: https://library.example/events/winter-2026/registration-form-for-new-members-and-guests</p>
  <div class="table"><table><tr><th>날짜</th><th>시간</th><th>장소</th><th>강사</th></tr><tr><td>2026년 1월 12일</td><td>오후 두 시</td><td>본관 3층 세미나실</td><td>김서연</td></tr></table></div>
  <p class="buttons"><button>신청하기</button><button>문의하기</button><button>공유하기</button></p>
</div>
`,
    },
    tests: js`
const root = document.documentElement;
const wide = () => $$("body *").filter((el) => !el.closest("table") && el.getBoundingClientRect().right > root.clientWidth + 0.5).map((el) => el.className || el.nodeName);

test("가로 스크롤: 어떤 폭에서도 생기지 않는다", async () => {
  for (const width of [320, 360, 500, 900]) {
    await resize(width);
    equal(wide(), [], "폭 " + width + "px 화면에서 오른쪽 끝을 넘은 요소입니다.");
    ok(root.scrollWidth <= root.clientWidth, "폭 " + width + "px 화면에서 가로로 " + (root.scrollWidth - root.clientWidth) + "px 넘칩니다.");
  }
});

test("넘친 것을 가리지 않는다", () => {
  equal(["html", "body", ".page"].map((s) => css(s, "overflow-x")), ["visible", "visible", "visible"], "차례로 html, body, .page의 overflow입니다.");
  ok(!/overflow-wrap:\s*normal/.test(source) && css(".text", "overflow-x") === "visible", "긴 주소는 자르지 않고 줄을 바꿉니다.");
});

test("그림: 줄어들어도 비율을 지킨다", async () => {
  await resize(900);
  equal([box(".photo").width, box(".photo").height], [500, 200], "폭 900px 화면에서 그림의 크기입니다.");
  await resize(360);
  near(box(".photo").width, root.clientWidth - 32, 0.5, "폭 360px 화면에서 그림의 폭(px)입니다. 양쪽 여백을 뺀 폭이어야 합니다. 그림의 폭");
  near(box(".photo").width / box(".photo").height, 2.5, 0.02, "그림의 폭을 높이로 나눈 값");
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
  equal(css("td", "white-space"), "nowrap", "표의 칸은 줄을 바꾸지 않습니다. white-space");
});

test("버튼: 120px을 지키고 다음 줄로 넘어간다", async () => {
  await resize(320);
  const list = $$(".buttons button").map((b) => box(b));
  equal(list.map((b) => b.width), [120, 120, 120], "폭 320px 화면에서 버튼의 너비입니다.");
  equal([list[0].top === list[1].top, list[1].top < list[2].top], [true, true], "두 개는 한 줄에, 셋째는 다음 줄에 있어야 합니다.");
});
`,
    hints: [
      "그림, 주소, 표, 버튼에서 화면보다 넓어지는 까닭이 모두 다릅니다. 하나씩 고치고 폭을 바꾸어 봅니다.",
      "그림의 높이가 200px로 고정되어 있으면 폭만 줄어 찌그러집니다. 표의 상자는 블록이라 폭이 부모와 같으므로 넘친 내용을 스크롤하게만 하면 됩니다.",
      "`.photo { max-width: 100%; height: auto; }`(고정된 `width`는 지웁니다), `.text { overflow-wrap: anywhere; }`, `.table { overflow-x: auto; }`, `.buttons { flex-wrap: wrap; }`를 씁니다.",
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
