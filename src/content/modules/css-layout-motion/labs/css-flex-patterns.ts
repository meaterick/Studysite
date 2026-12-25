import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "긴 이름에도 무너지지 않는 댓글",
    prompt: md`
댓글 한 줄은 사진(\`.photo\`), 글(\`.body\`)로 되어 있고, 글의 머리(\`.head\`)에는 이름과 시각이 있습니다.

- 사진은 언제나 가로세로 \`48px\`입니다. 사진과 글의 간격은 \`12px\`이고, 글은 남는 너비를 모두 씁니다.
- 이름이 길면 한 줄에서 \`…\`으로 줄입니다. **시각은 줄어들지 않고** 오른쪽 끝에 모두 보입니다.
- 내용(\`p\`)에 긴 주소가 있어도 댓글 밖으로 나가지 않습니다.
`,
    starter: css`
/* TODO: 사진과 글을 나란히 놓습니다. */
.comment { width: 300px; border: 1px solid silver; margin-bottom: 12px; }
.photo { width: 48px; height: 48px; background: lightsteelblue; }

/* TODO: 이름은 줄어들고 시각은 버티게 합니다. */
.head { }
.name { }
.time { color: dimgray; }
`,
    page: {
      html: html`
<style>* { box-sizing: border-box; margin: 0; } body { font: 16px/24px sans-serif; }</style>
<div class="comment" id="short">
  <div class="photo"></div>
  <div class="body">
    <div class="head"><strong class="name">민지</strong><span class="time">3분 전</span></div>
    <p>잘 읽었습니다.</p>
  </div>
</div>
<div class="comment" id="long">
  <div class="photo"></div>
  <div class="body">
    <div class="head"><strong class="name">이름을 아주아주 길게 적은 사람의 별명입니다</strong><span class="time">12월 25일</span></div>
    <p>https://shop.example/items/a1b2c3d4e5f6g7h8i9j0a1b2c3d4e5f6g7h8i9j0</p>
  </div>
</div>
`,
    },
    tests: js`
const rows = ["#short", "#long"];
const inner = (id) => box(id).right - 1;

test("사진: 이름이 길어도 48px을 지킨다", () => {
  for (const id of rows) equal([box(id + " .photo").width, box(id + " .photo").height], [48, 48], id + "의 사진 크기입니다. 차례로 너비와 높이입니다.");
});

test("글: 사진에서 12px 떨어져 남는 너비를 쓴다", () => {
  for (const id of rows) {
    near(box(id + " .body").left - box(id + " .photo").right, 12, 0.5, id + "에서 사진과 글의 간격(px)");
    near(box(id + " .body").right, inner(id), 0.5, id + "에서 글의 오른쪽 끝입니다. 댓글의 안쪽 끝과 같아야 합니다. 오른쪽 끝");
  }
});

test("시각: 오른쪽 끝에 모두 보인다", () => {
  for (const id of rows) {
    const time = $(id + " .time"), range = document.createRange();
    range.selectNodeContents(time);
    near(box(time).right, inner(id), 0.5, id + "에서 시각의 오른쪽 끝(px)");
    ok(range.getClientRects().length === 1 && range.getBoundingClientRect().width <= box(time).width + 0.5, id + "의 시각이 잘리거나 두 줄로 나뉘었습니다.");
  }
});

test("이름: 짧으면 모두 보이고 길면 줄인다", () => {
  const short = $("#short .name"), long = $("#long .name");
  ok(short.scrollWidth <= short.clientWidth || css(short, "display") === "inline", "짧은 이름이 잘렸습니다.");
  ok(long.scrollWidth > long.clientWidth, "긴 이름의 상자가 글보다 좁아져야 줄일 수 있습니다. 상자 " + long.clientWidth + "px, 글 " + long.scrollWidth + "px");
  equal([css(long, "text-overflow"), css(long, "overflow-x"), css(long, "white-space")], ["ellipsis", "hidden", "nowrap"], "이름에 필요한 세 값입니다. 차례로 text-overflow, overflow, white-space입니다.");
  ok(box(long).right <= box("#long .time").left + 0.5, "이름이 시각과 겹칩니다.");
});

test("댓글: 긴 주소가 밖으로 나가지 않는다", () => {
  const long = $("#long");
  ok(long.scrollWidth <= long.clientWidth, "댓글의 내용이 " + (long.scrollWidth - long.clientWidth) + "px 넘칩니다.");
  equal(css("#long", "overflow-x"), "visible", "잘라서 감추지 않고 줄을 바꿉니다. 댓글의 overflow");
});
`,
    hints: [
      "Flexbox를 두 번 씁니다. 바깥은 사진과 글, 안쪽은 이름과 시각입니다. 줄마다 버틸 것과 줄어들 것을 정합니다.",
      "`.body`가 줄어들 수 있어야 그 안의 이름도 줄어듭니다. 두 곳 모두 `min-width: 0`이 필요한지 확인합니다. 긴 주소에는 `overflow-wrap`을 씁니다.",
      "`.comment { display: flex; gap: 12px; }`, `.photo { flex: none; }`, `.body { flex: 1; min-width: 0; overflow-wrap: anywhere; }`, `.head { display: flex; gap: 8px; }`, `.name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`, `.time { flex: none; margin-inline-start: auto; }`입니다.",
    ],
    solution: css`
.comment { display: flex; gap: 12px; width: 300px; border: 1px solid silver; margin-bottom: 12px; }
.photo { flex: none; width: 48px; height: 48px; background: lightsteelblue; }
.body { flex: 1; min-width: 0; overflow-wrap: anywhere; }

.head { display: flex; gap: 8px; }
.name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.time { flex: none; margin-inline-start: auto; color: dimgray; }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "검색 줄과 아래가 맞춰진 카드",
    prompt: md`
위에는 검색 줄이, 아래에는 카드 세 장이 있습니다.

- 검색 줄(\`.search\`): 버튼은 글자가 줄바꿈되지 않고 제 크기를 지키며, 입력 칸이 남는 너비를 모두 씁니다. 폭 \`240px\` 화면에서도 넘치지 않습니다. 간격은 \`8px\`입니다.
- 카드 목록(\`.cards\`): 간격은 \`16px\`입니다. 한 장이 \`180px\`보다 좁아지면 다음 줄로 넘기고, 남는 너비는 그 줄의 카드가 나누어 씁니다.
- 카드(\`.card\`): 설명의 길이가 달라도 같은 줄에서는 버튼의 높이가 나란합니다. 버튼은 카드의 폭을 채웁니다.
`,
    starter: css`
/* TODO: 검색 줄 */
.search { margin-bottom: 16px; }

/* TODO: 카드 목록 */
.cards { }

/* TODO: 버튼을 카드의 아래에 붙입니다. */
.card { padding: 12px; border: 1px solid silver; }
`,
    page: {
      html: html`
<style>* { box-sizing: border-box; margin: 0; } body { font: 16px/24px sans-serif; } button, input { font: inherit; }</style>
<form class="search"><input aria-label="검색어" name="q"><button>검색하기</button></form>
<div class="cards">
  <article class="card"><h3>머그컵</h3><p>손잡이가 있다.</p><button>담기</button></article>
  <article class="card"><h3>유리컵</h3><p>두꺼운 유리로 만들어 뜨거운 물을 부어도 깨지지 않는다. 식기 세척기에 넣을 수 있고 여섯 개를 겹쳐 쌓을 수 있다.</p><button>담기</button></article>
  <article class="card"><h3>접시</h3><p>지름 20cm</p><button>담기</button></article>
</div>
`,
    },
    tests: js`
const cards = () => $$(".card");
const buttons = () => $$(".card button");
const root = document.documentElement;

test("검색 줄: 입력 칸이 남는 너비를 모두 쓴다", async () => {
  await resize(700);
  near(box(".search button").left - box(".search input").right, 8, 0.5, "입력 칸과 버튼의 간격(px)");
  equal([box(".search input").left, Math.round(box(".search button").right)], [0, root.clientWidth], "차례로 입력 칸의 왼쪽 끝과 버튼의 오른쪽 끝입니다.");
});

test("검색 줄: 좁은 화면에서도 넘치지 않는다", async () => {
  await resize(700);
  const width = box(".search button").width;
  await resize(240);
  equal(box(".search button").width, width, "버튼의 너비는 화면이 좁아져도 그대로여야 합니다. 버튼의 너비");
  ok(box(".search button").right <= root.clientWidth + 0.5, "버튼이 화면 밖으로 " + Math.round(box(".search button").right - root.clientWidth) + "px 나갔습니다.");
});

test("카드: 넓은 화면에서 한 줄에 셋이 같은 너비로 놓인다", async () => {
  await resize(700);
  equal(new Set(cards().map((c) => Math.round(box(c).top))).size, 1, "카드가 놓인 줄의 수");
  const widths = cards().map((c) => box(c).width);
  near(widths[0], (root.clientWidth - 32) / 3, 0.5, "카드 한 장의 너비(px)");
  ok(Math.max(...widths) - Math.min(...widths) < 0.5, "세 카드의 너비가 다릅니다: " + widths.map(Math.round).join(", "));
});

test("카드: 180px보다 좁아지면 줄을 넘긴다", async () => {
  await resize(420);
  const tops = cards().map((c) => Math.round(box(c).top));
  equal([tops[0] === tops[1], tops[1] === tops[2]], [true, false], "폭 420px 화면에서는 한 줄에 두 장입니다. 차례로 첫째와 둘째, 둘째와 셋째가 같은 줄인지");
  near(box(cards()[2]).top - box(cards()[0]).bottom, 16, 0.5, "위아래 줄의 간격(px)");
  await resize(300);
  equal(new Set(cards().map((c) => Math.round(box(c).left))).size, 1, "폭 300px 화면에서는 한 줄에 한 장입니다. 왼쪽 위치의 가짓수");
});

test("버튼: 같은 줄에서 높이가 나란하다", async () => {
  await resize(700);
  const bottoms = buttons().map((b) => Math.round(box(b).bottom));
  equal(new Set(bottoms).size, 1, "세 버튼의 아래쪽 위치 " + bottoms.join(", ") + "의 가짓수");
  near(box(cards()[0]).bottom - box(buttons()[0]).bottom, 13, 1, "버튼은 카드의 아래쪽 여백(12px)과 테두리(1px) 바로 위에 있어야 합니다. 떨어진 거리(px)");
});

test("버튼: 카드의 폭을 채운다", async () => {
  await resize(700);
  near(box(buttons()[0]).width, box(cards()[0]).width - 26, 1.2, "버튼의 너비(px)입니다. 카드에서 여백과 테두리를 뺀 너비여야 합니다. 너비");
});
`,
    hints: [
      "검색 줄, 카드 목록, 카드 안의 세 곳에 각각 Flexbox를 씁니다. 카드 안에서는 방향이 세로입니다.",
      "입력 칸은 기본 너비보다 좁아지지 않습니다. 버튼의 글자는 자리가 모자라면 줄바꿈되므로 버튼은 줄어들지 않게 합니다.",
      "`.search { display: flex; gap: 8px; }`, `.search input { flex: 1; min-width: 0; }`, `.search button { flex: none; }`, `.cards { display: flex; flex-wrap: wrap; gap: 16px; }`, `.card { flex: 1 1 180px; display: flex; flex-direction: column; }`, `.card button { margin-block-start: auto; }`입니다.",
    ],
    solution: css`
.search { display: flex; gap: 8px; margin-bottom: 16px; }
.search input { flex: 1; min-width: 0; }
.search button { flex: none; }

.cards { display: flex; flex-wrap: wrap; gap: 16px; }

.card { flex: 1 1 180px; display: flex; flex-direction: column; padding: 12px; border: 1px solid silver; }
.card button { margin-block-start: auto; }
`,
  },
]);
