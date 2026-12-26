import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "내용이 길어져도 넘치지 않는 안내 영역",
    prompt: md`
크기를 모두 고정한 CSS를 고칩니다. 지금은 텍스트가 길어지거나 화면이 좁아지면 내용이 영역 밖으로 넘칩니다.

**주어진 HTML**: \`.page\` 안에 짧은 안내와 긴 안내(\`.notice\`)가 하나씩 있고, 그 아래에 "새 글"이라고 표시하는 배지(\`.tag\`)가 있습니다. 모든 요소에 \`box-sizing: border-box\`가 적용되어 있습니다.

**규칙**

1. \`.page\`의 너비는 \`600px\`을 넘지 않고, 화면의 가운데에 놓입니다. 화면이 좁으면 양옆에 \`16px\`씩 남기고 줄어듭니다.
2. \`.notice\`의 높이는 \`48px\` 이상이고, 텍스트가 길면 함께 늘어납니다.
3. \`.tag\`의 배경은 텍스트가 있는 곳까지만 칠해집니다. 텍스트가 아주 길어도 \`.page\`를 넘지 않습니다.

**결과의 예**

| 화면의 너비 | \`.page\`의 너비 | 양옆에 남는 너비 |
| --- | --- | --- |
| \`900px\` | \`600px\` | \`150px\`씩 |
| \`360px\` | \`328px\` | \`16px\`씩 |
`,
    starter: css`
/* TODO: 고정된 크기 세 개를 규칙에 맞는 값으로 바꿉니다. */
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

test("넓은 화면: 너비가 600px이고 가운데에 놓인다", async () => {
  await resize(900);
  equal(box(".page").width, 600, "너비 900px 화면에서 .page의 너비");
  near(box(".page").left, screen() - box(".page").right, 1, "왼쪽과 오른쪽에 남은 너비가 같아야 합니다. 왼쪽에 남은 너비");
});

test("좁은 화면: 양옆에 16px씩 남긴다", async () => {
  await resize(360);
  near(box(".page").left, 16, 0.5, "너비 360px 화면에서 왼쪽에 남은 너비(px)");
  near(screen() - box(".page").right, 16, 0.5, "너비 360px 화면에서 오른쪽에 남은 너비(px)");
});

test("안내: 텍스트가 짧으면 높이가 48px이다", () => {
  equal(box("#short").height, 48, "짧은 안내의 높이");
});

test("안내: 텍스트가 길면 높이가 함께 늘어난다", async () => {
  await resize(360);
  const long = $("#long");
  ok(box(long).height > 48 && long.scrollHeight <= box(long).height, "너비 360px 화면에서 텍스트의 높이는 " + long.scrollHeight + "px인데 안내의 높이는 " + box(long).height + "px입니다.");
});

test("배지: 텍스트가 있는 곳까지만 칠해진다", () => {
  const range = document.createRange();
  range.selectNodeContents($("#tag"));
  near(box("#tag").width, range.getBoundingClientRect().width, 1, "배지의 너비(px)입니다. 텍스트의 너비와 같아야 합니다.");
});

test("배지: 텍스트가 길어도 넘치지 않는다", async () => {
  $("#tag").textContent = "아주 긴 배지입니다 ".repeat(20);
  await resize(360);
  ok(box("#tag").right <= box(".page").right, "배지의 오른쪽 끝이 .page 밖으로 " + Math.round(box("#tag").right - box(".page").right) + "px 나갔습니다.");
});
`,
    hints: [
      "고정된 크기가 있는 선언은 `.page`의 `width`, `.notice`의 `height`, `.tag`의 `width`입니다. 규칙에서 \"넘지 않고\", \"이상\", \"텍스트가 있는 곳까지만\"이 어떤 속성이나 값에 해당하는지 하나씩 정합니다.",
      "`.page`의 16px은 테두리 바깥에 남아야 합니다. `.page`에 안쪽 여백을 지정하면 테두리가 화면 끝에 붙으므로, 부모의 너비에서 양쪽 16px을 뺀 값과 600px 가운데 작은 값을 `min()`으로 구합니다. `.tag`에 `max-content`를 지정하면 텍스트가 길 때 줄이 바뀌지 않아 `.page`를 넘습니다.",
      "다음과 같이 바꿉니다. 나머지 선언은 그대로 둡니다.\n\n- `.page { width: min(100% - 32px, 600px); margin-inline: auto; }`\n- `.notice { min-height: 48px; }`\n- `.tag { width: fit-content; }`",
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
    title: "내용이 짧아도 화면을 채우는 페이지",
    prompt: md`
도서관 안내 페이지의 CSS를 고칩니다. 지금은 내용이 짧으면 꼬리말이 내용 바로 아래에 놓여 화면 아래쪽이 빕니다. 또 배너가 화면의 오른쪽 밖으로 넘쳐 가로 스크롤이 생깁니다.

**주어진 HTML**: \`<body>\` 안에 머리말(\`header\`), 본문(\`main\`), 꼬리말(\`footer\`)이 차례로 있습니다. \`main\` 안의 첫 요소는 배경색이 있는 배너(\`.hero\`)입니다.

**규칙**

1. 내용이 짧으면 꼬리말이 화면의 맨 아래에 놓입니다. 이때 스크롤은 생기지 않습니다.
2. 내용이 길면 꼬리말은 내용 아래에 놓이고, 페이지를 스크롤해서 볼 수 있습니다.
3. 머리말과 꼬리말의 높이는 각자의 내용에 맞추고, 남는 높이는 \`main\`이 차지합니다.
4. 머리말은 화면의 위쪽과 왼쪽 끝에 붙습니다.
5. 배너는 화면의 너비를 채우고, 페이지가 길어도 가로 스크롤을 만들지 않습니다.

**결과의 예**: 화면의 높이가 \`600px\`이고 머리말과 꼬리말이 \`48px\`씩이면, 내용이 짧을 때 \`main\`의 높이는 \`504px\`입니다.
`,
    starter: css`
/* TODO: body가 화면의 높이를 채우고, 남는 높이를
   main이 차지하게 합니다. */
body { font: 16px/24px sans-serif; height: 100%; }

header, footer { padding: 12px 16px; background: whitesmoke; }

/* TODO: 배너가 스크롤 막대의 너비만큼 넘치지 않게 합니다. */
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
  equal([root.scrollHeight <= innerHeight, root.scrollWidth <= root.clientWidth], [true, true], "페이지가 화면 안에 들어오는지 확인합니다. 차례로 세로와 가로");
});

test("긴 내용: 꼬리말이 내용 아래에 놓인다", () => {
  fill();
  const last = $$("main p").at(-1);
  ok(box("footer").top >= box(last).bottom, "꼬리말이 본문과 겹칩니다. 꼬리말의 위쪽 " + Math.round(box("footer").top) + "px, 마지막 문단의 아래쪽 " + Math.round(box(last).bottom) + "px");
  ok(root.scrollHeight > innerHeight, "긴 내용은 스크롤해서 볼 수 있어야 합니다.");
});

test("머리말과 꼬리말의 높이가 내용에 맞는다", () => {
  equal([box("header").height, box("footer").height], [48, 48], "차례로 머리말과 꼬리말의 높이입니다. 텍스트 한 줄 24px과 위아래 안쪽 여백 24px을 더한 값입니다.");
  equal([box("header").top, box("header").left], [0, 0], "머리말의 위쪽과 왼쪽 위치입니다. 화면의 끝에 붙어야 합니다.");
});

test("배너: 너비를 채우고 가로로 넘치지 않는다", () => {
  fill();
  near(box(".hero").left, 0, 0.5, "배너는 화면의 왼쪽 끝에서 시작합니다. 왼쪽 위치");
  near(box(".hero").width, root.clientWidth, 1, "배너의 너비는 스크롤 막대를 뺀 화면의 너비와 같아야 합니다. 너비");
  ok(root.scrollWidth <= root.clientWidth, "가로로 " + (root.scrollWidth - root.clientWidth) + "px 넘칩니다.");
});
`,
    hints: [
      "먼저 `body`의 높이를 정합니다. 기준은 부모의 높이가 아니라 화면의 높이입니다. 그다음 `body`를 행이 세 개인 Grid로 만들고, 가운데 행이 남는 높이를 차지하게 합니다. 행의 높이는 `grid-template-rows`에 위에서부터 차례로 지정합니다.",
      "브라우저는 `body`에 바깥 여백 8px을 기본으로 지정하므로, 지우지 않으면 페이지가 화면보다 커집니다. `body`의 높이를 `height`로 고정하면 내용이 길 때 꼬리말이 본문과 겹칩니다. 배너는 블록 요소이므로 너비를 지정하지 않아도 부모의 너비를 채웁니다.",
      "`body`의 `height: 100%`를 지우고 다음 선언을 추가합니다. `auto`인 첫째와 셋째 행은 내용의 높이가 되고, `1fr`인 둘째 행이 남는 높이를 차지합니다.\n\n- `margin: 0; min-height: 100dvh;`\n- `display: grid; grid-template-rows: auto 1fr auto;`\n\n그리고 `.hero`에서 `width: 100vw`를 지웁니다.",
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
