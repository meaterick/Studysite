import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "이름이 길어도 배치가 유지되는 댓글",
    prompt: md`
이름이 길거나 내용에 긴 주소가 있어도 배치가 유지되는 댓글의 CSS를 작성합니다. HTML은 바꾸지 않습니다.

**HTML의 구조**

| 선택자 | 내용 |
| --- | --- |
| \`.comment\` | 댓글 하나입니다. 너비는 \`300px\`이고 \`1px\` 테두리가 있습니다. |
| \`.photo\` | 사진입니다. |
| \`.body\` | 텍스트 영역입니다. 이름 줄(\`.head\`)과 댓글 내용(\`p\`)이 있습니다. |
| \`.head\` | 이름 줄입니다. 이름(\`.name\`)과 시각(\`.time\`)이 있습니다. |

댓글은 두 개입니다. \`#short\`는 이름과 내용이 짧고, \`#long\`은 이름과 내용이 깁니다. 같은 CSS로 두 댓글이 모두 아래 규칙을 지켜야 합니다.

**규칙**

1. 사진과 텍스트 영역을 가로로 나란히 놓습니다. 둘 사이의 간격은 \`12px\`입니다.
2. 사진은 이름의 길이와 관계없이 너비와 높이가 모두 \`48px\`입니다.
3. 텍스트 영역은 남는 너비를 모두 씁니다.
4. 이름은 한 줄로 표시합니다. 공간이 충분하면 모두 표시하고, 모자라면 \`…\`으로 줄입니다.
5. 시각은 줄어들거나 줄이 바뀌지 않고, 텍스트 영역의 오른쪽 끝에 모두 표시됩니다.
6. 내용에 있는 긴 주소는 줄을 바꾸어 댓글 안에 표시합니다. \`.comment\`에 \`overflow\`를 지정해 넘친 부분을 숨기는 방법은 쓰지 않습니다.

**결과의 예**: 댓글의 안쪽 너비는 양쪽 테두리를 뺀 \`298px\`입니다. 사진이 \`48px\`이고 간격이 \`12px\`이므로, 텍스트 영역의 너비는 두 댓글에서 모두 \`238px\`입니다.
`,
    starter: css`
/* TODO: 사진과 텍스트 영역(.body)을 가로로 나란히 놓습니다. */
.comment { width: 300px; border: 1px solid silver; margin-bottom: 12px; }
.photo { width: 48px; height: 48px; background: lightsteelblue; }

/* TODO: 이름은 줄어들 수 있게 하고, 시각은 너비를 유지하게 합니다. */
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

test("사진: 이름이 길어도 너비와 높이가 48px이다", () => {
  for (const id of rows) equal([box(id + " .photo").width, box(id + " .photo").height], [48, 48], id + "의 사진 크기입니다. 차례로 너비와 높이입니다.");
});

test("텍스트 영역: 사진과의 간격이 12px이고 남는 너비를 모두 쓴다", () => {
  for (const id of rows) {
    near(box(id + " .body").left - box(id + " .photo").right, 12, 0.5, id + "에서 사진과 텍스트 영역의 간격(px)");
    near(box(id + " .body").right, inner(id), 0.5, id + "에서 텍스트 영역의 오른쪽 끝입니다. 댓글의 안쪽 끝과 같아야 합니다. 오른쪽 끝");
  }
});

test("시각: 오른쪽 끝에 한 줄로 모두 표시된다", () => {
  for (const id of rows) {
    const time = $(id + " .time"), range = document.createRange();
    range.selectNodeContents(time);
    near(box(time).right, inner(id), 0.5, id + "에서 시각의 오른쪽 끝(px)");
    ok(range.getClientRects().length === 1 && range.getBoundingClientRect().width <= box(time).width + 0.5, id + "의 시각이 잘리거나 두 줄로 나뉘었습니다.");
  }
});

test("이름: 짧으면 모두 표시되고 길면 …으로 줄어든다", () => {
  const short = $("#short .name"), long = $("#long .name");
  ok(short.scrollWidth <= short.clientWidth || css(short, "display") === "inline", "짧은 이름이 잘렸습니다.");
  ok(long.scrollWidth > long.clientWidth, "긴 이름의 요소가 텍스트보다 좁아져야 …이 표시됩니다. 요소의 너비 " + long.clientWidth + "px, 텍스트의 너비 " + long.scrollWidth + "px");
  equal([css(long, "text-overflow"), css(long, "overflow-x"), css(long, "white-space")], ["ellipsis", "hidden", "nowrap"], "이름에 필요한 세 값입니다. 차례로 text-overflow, overflow, white-space입니다.");
  ok(box(long).right <= box("#long .time").left + 0.5, "이름이 시각과 겹칩니다.");
});

test("댓글: 긴 주소가 댓글 밖으로 넘치지 않는다", () => {
  const long = $("#long");
  ok(long.scrollWidth <= long.clientWidth, "댓글의 내용이 " + (long.scrollWidth - long.clientWidth) + "px 넘칩니다.");
  equal(css("#long", "overflow-x"), "visible", "넘친 부분을 숨기지 않고 줄을 바꾸어야 합니다. 댓글의 overflow");
});
`,
    hints: [
      "Flexbox를 두 곳에 적용합니다. `.comment`에서는 사진과 텍스트 영역을, `.head`에서는 이름과 시각을 가로로 놓습니다. 두 곳에서 각각 너비를 유지할 자식과 줄어들 자식을 먼저 정합니다.",
      "너비를 유지할 자식에는 `flex: none`을 지정합니다. 이름이 줄어들려면 이름이 들어 있는 `.body`도 이름보다 좁아질 수 있어야 하므로 `min-width: 0`을 빠뜨리지 않았는지 확인합니다. 시각은 왼쪽 바깥 여백(`margin-inline-start`)을 `auto`로 지정하면 오른쪽 끝에 놓입니다. 긴 주소의 줄바꿈에는 `overflow-wrap: anywhere`를 씁니다.",
      "다음 선언을 추가합니다.\n\n- `.comment { display: flex; gap: 12px; }`\n- `.photo { flex: none; }`\n- `.body { flex: 1; min-width: 0; overflow-wrap: anywhere; }`\n- `.head { display: flex; gap: 8px; }`\n- `.name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`\n- `.time { flex: none; margin-inline-start: auto; }`",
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
    title: "검색 줄과 버튼의 위치가 맞는 카드",
    prompt: md`
쇼핑몰 화면의 위쪽에 있는 검색 줄과 아래쪽에 있는 상품 카드 세 장의 CSS를 작성합니다. HTML은 바꾸지 않습니다.

**HTML의 구조**

| 선택자 | 내용 |
| --- | --- |
| \`.search\` | 검색 줄입니다. 입력 칸(\`input\`)과 버튼(\`button\`)이 있습니다. |
| \`.cards\` | 카드 목록입니다. 카드(\`.card\`) 세 장이 있습니다. |
| \`.card\` | 상품 하나입니다. 이름(\`h3\`), 설명(\`p\`), 버튼(\`button\`)이 차례로 있습니다. |

**규칙**

1. 검색 줄에서 입력 칸은 남는 너비를 모두 씁니다. 입력 칸과 버튼의 간격은 \`8px\`입니다.
2. 검색 버튼은 화면이 좁아져도 너비를 유지하고, 버튼의 텍스트는 한 줄로 표시됩니다. 너비가 \`240px\`인 화면에서도 버튼이 화면 밖으로 나가지 않습니다.
3. 카드 사이의 간격은 가로와 세로 모두 \`16px\`입니다.
4. 한 줄에 놓았을 때 카드가 \`180px\`보다 좁아지면 들어가지 않는 카드를 다음 줄로 넘깁니다. 남는 너비는 같은 줄의 카드가 똑같이 나누어 씁니다.
5. 설명의 길이가 달라도 같은 줄에 있는 카드의 버튼은 위치가 같습니다. 버튼은 카드의 아래쪽 안쪽 여백 바로 위에 놓입니다.
6. 카드 버튼의 너비는 카드에서 안쪽 여백과 테두리를 뺀 너비와 같습니다.

**결과의 예**

| 화면의 너비 | 카드의 배치 | 카드의 너비 |
| --- | --- | --- |
| \`700px\` | 한 줄에 세 장 | 약 \`222.7px\` |
| \`420px\` | 첫 줄에 두 장, 둘째 줄에 한 장 | 첫 줄 \`202px\`, 둘째 줄 \`420px\` |
| \`300px\` | 한 줄에 한 장 | \`300px\` |
`,
    starter: css`
/* TODO: 입력 칸과 버튼을 가로로 놓고, 입력 칸이 남는 너비를 쓰게 합니다. */
.search { margin-bottom: 16px; }

/* TODO: 한 줄에 들어가지 않는 카드를 다음 줄로 넘깁니다. */
.cards { }

/* TODO: 카드의 기준 너비를 정하고, 버튼을 카드의 아래쪽 끝에 놓습니다. */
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

test("검색 줄: 입력 칸이 남는 너비를 모두 쓴다(간격 8px)", async () => {
  await resize(700);
  near(box(".search button").left - box(".search input").right, 8, 0.5, "입력 칸과 버튼의 간격(px)");
  equal([box(".search input").left, Math.round(box(".search button").right)], [0, root.clientWidth], "차례로 입력 칸의 왼쪽 끝과 버튼의 오른쪽 끝입니다.");
});

test("검색 줄: 좁은 화면에서도 넘치지 않는다", async () => {
  await resize(700);
  const width = box(".search button").width;
  await resize(240);
  equal(box(".search button").width, width, "화면이 좁아져도 버튼의 너비는 같아야 합니다. 버튼의 너비");
  ok(box(".search button").right <= root.clientWidth + 0.5, "버튼이 화면 밖으로 " + Math.round(box(".search button").right - root.clientWidth) + "px 나갔습니다.");
});

test("카드: 넓은 화면에서 한 줄에 셋이 같은 너비로 놓인다", async () => {
  await resize(700);
  equal(new Set(cards().map((c) => Math.round(box(c).top))).size, 1, "카드가 놓인 줄의 수");
  const widths = cards().map((c) => box(c).width);
  near(widths[0], (root.clientWidth - 32) / 3, 0.5, "카드 한 장의 너비(px)");
  ok(Math.max(...widths) - Math.min(...widths) < 0.5, "세 카드의 너비가 다릅니다: " + widths.map(Math.round).join(", "));
});

test("카드: 180px보다 좁아지면 다음 줄로 넘긴다", async () => {
  await resize(420);
  const tops = cards().map((c) => Math.round(box(c).top));
  equal([tops[0] === tops[1], tops[1] === tops[2]], [true, false], "너비가 420px인 화면에서는 한 줄에 두 장이 놓여야 합니다. 차례로 첫째와 둘째, 둘째와 셋째가 같은 줄인지");
  near(box(cards()[2]).top - box(cards()[0]).bottom, 16, 0.5, "첫 줄과 둘째 줄의 간격(px)");
  await resize(300);
  equal(new Set(cards().map((c) => Math.round(box(c).left))).size, 1, "너비가 300px인 화면에서는 한 줄에 한 장이 놓여야 합니다. 카드의 왼쪽 위치가 서로 다른 개수");
});

test("버튼: 같은 줄에 있는 카드의 버튼은 위치가 같다", async () => {
  await resize(700);
  const bottoms = buttons().map((b) => Math.round(box(b).bottom));
  equal(new Set(bottoms).size, 1, "세 버튼의 아래쪽 위치 " + bottoms.join(", ") + "가운데 서로 다른 값의 개수");
  near(box(cards()[0]).bottom - box(buttons()[0]).bottom, 13, 1, "버튼은 카드의 아래쪽 여백(12px)과 테두리(1px) 바로 위에 있어야 합니다. 떨어진 거리(px)");
});

test("버튼: 너비가 카드의 안쪽 너비와 같다", async () => {
  await resize(700);
  near(box(buttons()[0]).width, box(cards()[0]).width - 26, 1.2, "버튼의 너비(px)입니다. 카드에서 여백과 테두리를 뺀 너비여야 합니다. 너비");
});
`,
    hints: [
      "Flexbox를 세 곳에 적용합니다. 검색 줄(`.search`)과 카드 목록(`.cards`)은 가로 방향이고, 카드 안(`.card`)은 세로 방향입니다. 검색 줄부터 하나씩 완성합니다.",
      "입력 칸은 `flex: 1`만 지정하면 기본 너비보다 좁아지지 않으므로 최소 너비도 지정합니다. 검색 버튼은 줄어들면 텍스트가 두 줄이 되므로 줄어들지 않게 합니다. 카드의 `flex`에는 늘어나는 비율, 줄어드는 비율, 기준 너비 `180px`을 차례로 지정합니다. 카드 안에서 남는 높이는 버튼의 위쪽 바깥 여백으로 만듭니다.",
      "다음 선언을 추가합니다.\n\n- `.search { display: flex; gap: 8px; }`\n- `.search input { flex: 1; min-width: 0; }`\n- `.search button { flex: none; }`\n- `.cards { display: flex; flex-wrap: wrap; gap: 16px; }`\n- `.card { flex: 1 1 180px; display: flex; flex-direction: column; }`\n- `.card button { margin-block-start: auto; }`",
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
