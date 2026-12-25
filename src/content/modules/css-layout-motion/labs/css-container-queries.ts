import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "두 자리에 놓이는 상품 카드",
    prompt: md`
같은 카드가 본문(\`main\`)과 옆 단(\`aside\`)에 놓입니다. 카드를 감싼 \`.slot\`의 폭에 따라 모양을 바꿉니다. **미디어 쿼리는 쓰지 않습니다.**

- \`.slot\`의 폭이 \`320px\` 미만이면 사진(\`.photo\`)이 글(\`.info\`)의 위에 있고, 사진의 폭은 카드의 안쪽 폭과 같습니다.
- \`320px\` 이상이면 사진이 글의 왼쪽에 있고, 사진의 폭은 \`120px\`입니다. 글이 남는 너비를 씁니다.
- 자세한 설명(\`.detail\`)은 \`480px\` 이상일 때만 보입니다.
`,
    starter: css`
.photo { height: 80px; background: lightsteelblue; }
.card { display: grid; gap: 12px; padding: 12px; background: whitesmoke; }

/* TODO: 화면이 아니라 .slot의 폭을 보게 고칩니다. */
@media (min-width: 320px) {
  .card { grid-template-columns: 120px 1fr; }
}

/* TODO: 자세한 설명은 480px 이상일 때만 보입니다. */
`,
    page: {
      html: html`
<style>* { box-sizing: border-box; margin: 0; } body { font: 16px/24px sans-serif; } .page { display: flex; gap: 20px; align-items: flex-start; } .page > * { flex: none; }</style>
<div class="page">
  <main style="width: 500px">
    <div class="slot" id="wide"><article class="card"><div class="photo"></div><div class="info"><h3>머그컵</h3><p class="detail">손잡이가 있고 300ml가 들어간다.</p></div></article></div>
  </main>
  <aside style="width: 240px">
    <div class="slot" id="side"><article class="card"><div class="photo"></div><div class="info"><h3>접시</h3><p class="detail">지름 20cm</p></div></article></div>
  </aside>
</div>
`,
    },
    tests: js`
const slot = (id, width) => { $(id).parentElement.style.width = width + "px"; };
const beside = (id) => box(id + " .info").left >= box(id + " .photo").right && Math.abs(box(id + " .info").top - box(id + " .photo").top) < 1;

test("같은 화면에서 자리마다 모양이 다르다", () => {
  equal([beside("#wide"), beside("#side")], [true, false], "차례로 본문(500px)과 옆 단(240px)에서 사진이 글의 왼쪽에 있는지");
});

test("좁은 자리: 사진이 위에서 폭을 모두 쓴다", () => {
  ok(box("#side .photo").bottom <= box("#side .info").top, "옆 단에서는 사진이 글의 위에 있어야 합니다.");
  equal(box("#side .photo").width, 216, "옆 단에서 사진의 폭입니다. 240px에서 양쪽 여백 24px을 뺀 값입니다. 사진의 폭");
});

test("넓은 자리: 사진은 120px, 글이 나머지다", () => {
  equal([box("#wide .photo").width, box("#wide .info").width], [120, 344], "본문에서 차례로 사진과 글의 폭입니다. 500 - 24 - 12 - 120 = 344");
});

test("경계: 320px부터 바뀐다", () => {
  slot("#side", 319);
  equal(beside("#side"), false, "폭이 319px일 때 사진이 옆에 있는지");
  slot("#side", 320);
  equal(beside("#side"), true, "폭이 320px일 때 사진이 옆에 있는지");
});

test("설명: 480px부터 보인다", () => {
  equal([visible("#wide .detail"), visible("#side .detail")], [true, false], "차례로 500px과 240px인 자리에서 설명이 보이는지");
  slot("#wide", 479);
  equal(visible("#wide .detail"), false, "폭이 479px일 때 설명이 보이는지");
  slot("#wide", 480);
  equal(visible("#wide .detail"), true, "폭이 480px일 때 설명이 보이는지");
});

test("화면의 폭에는 영향을 받지 않는다", async () => {
  for (const width of [300, 1200]) {
    await resize(width);
    equal([beside("#wide"), beside("#side")], [true, false], "화면의 폭이 " + width + "px일 때 차례로 본문과 옆 단에서 사진이 옆에 있는지");
  }
});
`,
    hints: [
      "폭을 알려 줄 요소를 먼저 정하고, 조건을 그 요소와 비교하는 규칙으로 바꿉니다. 기본은 좁은 자리의 모양입니다.",
      "`.card`를 컨테이너로 만들면 제 모양은 바꿀 수 없습니다. 설명은 기본이 보이지 않는 것이고, 넓을 때 보이게 합니다.",
      "`.slot { container-type: inline-size; }`를 적고 `@media`를 `@container (min-width: 320px)`으로 바꿉니다. `.detail { display: none; }`과 `@container (min-width: 480px) { .detail { display: block; } }`을 더합니다.",
    ],
    solution: css`
.slot { container-type: inline-size; }

.photo { height: 80px; background: lightsteelblue; }
.card { display: grid; gap: 12px; padding: 12px; background: whitesmoke; }
.detail { display: none; }

@container (min-width: 320px) {
  .card { grid-template-columns: 120px 1fr; }
}

@container (min-width: 480px) {
  .detail { display: block; }
}
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "칸의 크기에 맞는 통계 상자",
    prompt: md`
대시보드의 칸(\`.panel\`)마다 폭이 다릅니다. 통계 상자가 칸에 맞춰지게 합니다. 통계 상자의 바깥에는 \`.wrap\`이라는 **다른 컨테이너**가 하나 더 있어 가까운 것과 비교하면 틀립니다.

- \`.panel\`의 폭이 \`400px\` 이상이면 항목(\`.stat\`) 셋이 같은 너비로 한 줄에 놓이고, 좁으면 위에서 아래로 놓입니다. 간격은 \`8px\`입니다.
- \`.wrap\`은 언제나 폭이 \`200px\`입니다. 이름을 붙여 \`.panel\`과 비교합니다.
- 숫자(\`.value\`)의 글자 크기는 **항목이 든 \`.wrap\`이 아니라** \`.wrap\` 안에서 \`10cqi\`로 정하되, \`16px\`보다 작아지거나 \`28px\`보다 커지지 않습니다.
`,
    starter: css`
/* TODO: .panel에 이름을 붙입니다. */
.panel { }

.wrap { container-type: inline-size; width: 200px; }

/* TODO: .panel의 폭에 따라 배치를 바꿉니다. */
.stats { display: grid; }

/* TODO: 놓인 자리에 비례하게 합니다. */
.value { }
`,
    page: {
      html: html`
<style>* { box-sizing: border-box; margin: 0; } body { font: 16px/24px sans-serif; } .stat { background: whitesmoke; }</style>
<section class="panel" id="big" style="width: 600px"><div class="wrap"><div class="stats">
  <div class="stat"><b class="value">128</b> 방문</div><div class="stat"><b class="value">32</b> 주문</div><div class="stat"><b class="value">4</b> 문의</div>
</div></div></section>
<section class="panel" id="small" style="width: 300px"><div class="wrap"><div class="stats">
  <div class="stat"><b class="value">128</b> 방문</div><div class="stat"><b class="value">32</b> 주문</div><div class="stat"><b class="value">4</b> 문의</div>
</div></div></section>
`,
    },
    tests: js`
const lines = (id) => new Set($$(id + " .stat").map((el) => Math.round(box(el).top))).size;
const widths = (id) => $$(id + " .stat").map((el) => Math.round(box(el).width * 10) / 10);

test("배치: 칸의 폭에 따라 줄의 수가 다르다", () => {
  equal([lines("#big"), lines("#small")], [1, 3], "차례로 600px과 300px인 칸에서 항목이 놓인 줄의 수입니다. 안쪽 .wrap의 폭은 모두 200px입니다.");
});

test("배치: 한 줄이면 셋의 너비가 같다", () => {
  equal(widths("#big"), [61.3, 61.3, 61.3], "600px인 칸에서 항목의 너비입니다. (200 - 16) / 3입니다.");
});

test("배치: 위아래로 놓이면 8px씩 띄운다", () => {
  const [a, b] = $$("#small .stat").map((el) => box(el));
  equal([a.width, b.top - a.bottom].map(Math.round), [200, 8], "300px인 칸에서 차례로 항목의 너비와 위아래 간격입니다.");
});

test("경계: 400px부터 한 줄이다", () => {
  const seen = [399, 400].map((w) => { $("#small").style.width = w + "px"; return lines("#small"); });
  equal(seen, [3, 1], "칸의 폭이 차례로 399px, 400px일 때 줄의 수입니다.");
});

test("숫자: 자리에 비례하되 범위를 벗어나지 않는다", () => {
  const seen = [100, 200, 240, 400].map((w) => { $("#big .wrap").style.width = w + "px"; return css("#big .value", "font-size"); });
  equal(seen, ["16px", "20px", "24px", "28px"], ".wrap의 폭이 차례로 100, 200, 240, 400px일 때 글자 크기입니다.");
});
`,
    hints: [
      "컨테이너가 두 겹입니다. 배치는 바깥의 `.panel`과, 글자 크기는 안쪽의 `.wrap`과 비교합니다.",
      "이름이 없는 `@container`는 가장 가까운 `.wrap`과 비교하므로 언제나 200px입니다. `cqi`는 이름을 쓰지 않고 언제나 가장 가까운 컨테이너를 따릅니다.",
      "`.panel { container: panel / inline-size; }`, `@container panel (min-width: 400px) { .stats { grid-template-columns: repeat(3, minmax(0, 1fr)); } }`, `.stats { display: grid; gap: 8px; }`, `.value { font-size: clamp(16px, 10cqi, 28px); }`입니다.",
    ],
    solution: css`
.panel { container: panel / inline-size; }

.wrap { container-type: inline-size; width: 200px; }

.stats { display: grid; gap: 8px; }

@container panel (min-width: 400px) {
  .stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

.value { font-size: clamp(16px, 10cqi, 28px); }
`,
  },
]);
