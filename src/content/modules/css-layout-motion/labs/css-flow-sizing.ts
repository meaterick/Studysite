import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "글이 늘어도 깨지지 않는 상자",
    prompt: md`
시안을 그대로 옮긴 CSS라 글이 길어지거나 화면이 좁아지면 깨집니다. 다음 조건에 맞게 고칩니다. \`box-sizing: border-box\`는 이미 적용되어 있습니다.

- \`.page\`: 폭은 \`600px\`을 넘지 않고 화면의 가운데에 놓입니다. 화면이 좁으면 양옆에 \`16px\`씩 남기고 줄어듭니다.
- \`.notice\`: 높이는 적어도 \`48px\`이고, 글이 길면 함께 커집니다.
- \`.tag\`: 배경이 글이 있는 데까지만 칠해집니다. 글이 아주 길어도 \`.page\`를 넘지 않습니다.
`,
    starter: css`
/* TODO: 고정된 크기를 지우고 조건에 맞게 고칩니다. */
.page { width: 600px; border: 1px solid silver; }
.notice { height: 48px; margin: 0 0 12px; background: #fef3c7; }
.tag { width: 60px; background: #dbeafe; }
`,
    page: {
      html: html`
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; font: 16px/24px sans-serif; }
</style>
<div class="page">
  <p class="notice" id="short">점검 안내</p>
  <p class="notice" id="long">오늘 밤 열한 시부터 두 시간 동안 결제 기능을 점검한다. 그동안 장바구니에 담은 상품은 그대로 남아 있고, 이미 받은 주문은 정해진 날에 보낸다. 점검이 일찍 끝나면 이 안내를 지운다.</p>
  <div class="tag" id="tag">새 글</div>
</div>
`,
    },
    tests: js`
const screen = () => document.documentElement.clientWidth;

test("넓은 화면: 600px 폭으로 가운데에 놓인다", async () => {
  await resize(900);
  equal(box(".page").width, 600, "폭 900px 화면에서 .page의 폭");
  near(box(".page").left, screen() - box(".page").right, 1, "왼쪽에 남은 폭과 오른쪽에 남은 폭이 같아야 합니다. 왼쪽 폭");
});

test("좁은 화면: 양옆에 16px씩 남긴다", async () => {
  await resize(360);
  near(box(".page").left, 16, 0.5, "폭 360px 화면에서 왼쪽에 남은 폭(px)");
  near(screen() - box(".page").right, 16, 0.5, "폭 360px 화면에서 오른쪽에 남은 폭(px)");
});

test("안내: 글이 짧으면 48px이다", () => {
  equal(box("#short").height, 48, "짧은 안내의 높이");
});

test("안내: 글이 길면 글을 모두 담는다", async () => {
  await resize(360);
  const long = $("#long");
  ok(box(long).height > 48 && long.scrollHeight <= box(long).height, "폭 360px 화면에서 글의 높이는 " + long.scrollHeight + "px인데 상자의 높이는 " + box(long).height + "px입니다.");
});

test("딱지: 글만큼만 칠해진다", () => {
  const range = document.createRange();
  range.selectNodeContents($("#tag"));
  near(box("#tag").width, range.getBoundingClientRect().width, 1, "딱지의 폭(px)입니다. 글의 폭과 같아야 합니다.");
});

test("딱지: 글이 길어도 넘치지 않는다", async () => {
  $("#tag").textContent = "아주 긴 딱지입니다 ".repeat(20);
  await resize(360);
  ok(box("#tag").right <= box(".page").right, "딱지의 오른쪽 끝이 .page 밖으로 " + Math.round(box("#tag").right - box(".page").right) + "px 나갔습니다.");
});
`,
    hints: [
      "세 줄에 적힌 고정 크기를 하나씩 바꿉니다. '적어도', '넘지 않게', '글만큼'이 각각 어떤 값인지 본문의 표에서 찾습니다.",
      "`.page`에 안쪽 여백을 주면 테두리가 화면 끝에 붙습니다. 16px은 테두리의 바깥에 남아야 합니다. `max-content`는 글이 길면 부모를 넘습니다.",
      "`.page { width: min(100% - 32px, 600px); margin-inline: auto; }`, `.notice { min-height: 48px; }`, `.tag { width: fit-content; }`입니다.",
    ],
    solution: css`
.page { width: min(100% - 32px, 600px); margin-inline: auto; border: 1px solid silver; }
.notice { min-height: 48px; margin: 0 0 12px; background: #fef3c7; }
.tag { width: fit-content; background: #dbeafe; }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "짧아도 화면을 채우는 페이지",
    prompt: md`
내용이 짧은 페이지에서 꼬리말이 화면 가운데쯤에 떠 있고, 긴 페이지에서는 가로 스크롤이 생깁니다.

- 내용이 짧으면 꼬리말(\`footer\`)이 **화면의 맨 아래**에 붙습니다. 이때 스크롤은 생기지 않습니다.
- 내용이 길면 꼬리말은 내용의 뒤로 밀려 내려갑니다.
- 머리말(\`header\`)과 꼬리말은 내용만큼의 높이를 지키고, 남는 높이는 \`main\`이 가집니다.
- 배너(\`.hero\`)는 화면의 폭을 끝까지 채우고, 페이지가 길어도 가로 스크롤을 만들지 않습니다.
`,
    starter: css`
/* TODO: 화면의 높이를 채우는 틀로 바꿉니다. */
body { font: 16px/24px sans-serif; height: 100%; }

header, footer { padding: 12px 16px; background: whitesmoke; }

/* TODO: 가로 스크롤이 생기지 않게 합니다. */
.hero { width: 100vw; padding: 24px 0; background: lightsteelblue; text-align: center; }
`,
    page: {
      html: html`
<header>예제 도서관</header>
<main>
  <div class="hero">겨울 방학 특강</div>
  <p>신청은 이번 주까지 받는다.</p>
</main>
<footer>문의 02-000-0000</footer>
`,
    },
    tests: js`
const root = document.documentElement;
const fill = () => { for (let i = 0; i < 30; i++) $("main").insertAdjacentHTML("beforeend", "<p>긴 내용</p>"); };

test("짧은 내용: 꼬리말이 화면의 맨 아래에 있다", () => {
  near(box("footer").bottom, innerHeight, 1, "꼬리말의 아래쪽 위치입니다. 화면의 높이는 " + innerHeight + "px입니다. 아래쪽 위치");
});

test("짧은 내용: 스크롤이 생기지 않는다", () => {
  equal([root.scrollHeight <= innerHeight, root.scrollWidth <= root.clientWidth], [true, true], "차례로 세로와 가로가 화면 안에 들어오는지");
});

test("긴 내용: 꼬리말이 내용 뒤로 밀려난다", () => {
  fill();
  const last = $$("main p").at(-1);
  ok(box("footer").top >= box(last).bottom, "꼬리말이 본문과 겹칩니다. 꼬리말의 위쪽 " + Math.round(box("footer").top) + "px, 마지막 문단의 아래쪽 " + Math.round(box(last).bottom) + "px");
  ok(root.scrollHeight > innerHeight, "긴 내용은 스크롤해서 볼 수 있어야 합니다.");
});

test("머리말과 꼬리말은 내용만큼의 높이다", () => {
  equal([box("header").height, box("footer").height], [48, 48], "차례로 머리말과 꼬리말의 높이입니다. 글 한 줄 24px과 위아래 여백 24px입니다.");
  equal([box("header").top, box("header").left], [0, 0], "머리말의 위쪽과 왼쪽 위치입니다. 화면의 끝에 붙어야 합니다.");
});

test("배너: 폭을 채우고 가로로 넘치지 않는다", () => {
  fill();
  near(box(".hero").left, 0, 0.5, "배너는 화면의 왼쪽 끝에서 시작합니다. 왼쪽 위치");
  near(box(".hero").width, root.clientWidth, 1, "배너의 폭은 스크롤 막대를 뺀 화면의 폭과 같아야 합니다. 폭");
  ok(root.scrollWidth <= root.clientWidth, "가로로 " + (root.scrollWidth - root.clientWidth) + "px 넘칩니다.");
});
`,
    hints: [
      "`body`를 세 줄짜리 격자로 만들고 가운데 줄에 남는 높이를 줍니다. 높이의 기준은 부모가 아니라 화면입니다.",
      "`body`에는 기본 바깥 여백 8px이 있어 화면보다 커집니다. 높이를 `height`로 막으면 긴 내용에서 꼬리말이 본문과 겹칩니다.",
      "`body { margin: 0; min-height: 100dvh; display: grid; grid-template-rows: auto 1fr auto; }`로 적고 `.hero`에서 `width`를 지웁니다.",
    ],
    solution: css`
body {
  margin: 0;
  font: 16px/24px sans-serif;
  min-height: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr auto;
}

header, footer { padding: 12px 16px; background: whitesmoke; }

.hero { padding: 24px 0; background: lightsteelblue; text-align: center; }
`,
  },
]);
