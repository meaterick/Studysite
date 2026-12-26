import { css, defineExercises, html, js, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "본문과 사이드바에 놓이는 상품 카드",
    prompt: md`
같은 상품 카드가 본문(\`main\`)과 사이드바(\`aside\`)에 하나씩 놓여 있습니다. 카드를 감싼 \`.slot\`의 너비에 따라 카드의 배치가 바뀌도록 CSS를 작성합니다. HTML은 주어지며, 시작 코드는 화면의 너비를 확인하므로 두 카드의 배치가 같습니다.

카드(\`.card\`) 안에는 사진(\`.photo\`)과 상품 정보(\`.info\`)가 있고, 상품 정보 안에는 상품 이름과 자세한 설명(\`.detail\`)이 있습니다.

1. \`.slot\`의 너비가 \`320px\`보다 좁으면 사진이 상품 정보의 위에 놓입니다. 사진의 너비는 카드의 안쪽 여백을 뺀 너비와 같습니다.
2. \`320px\` 이상이면 사진이 상품 정보의 왼쪽에 놓입니다. 사진의 너비는 \`120px\`이고, 상품 정보가 나머지 너비를 사용합니다.
3. 자세한 설명은 \`.slot\`의 너비가 \`480px\` 이상일 때만 보입니다.
4. **미디어 쿼리는 사용하지 않습니다.**

결과는 다음과 같습니다.

| \`.slot\`의 너비 | 사진의 위치 | 자세한 설명 |
| --- | --- | --- |
| 240px(사이드바) | 상품 정보의 위 | 보이지 않음 |
| 320px | 상품 정보의 왼쪽 | 보이지 않음 |
| 500px(본문) | 상품 정보의 왼쪽 | 보임 |
`,
    starter: css`
.photo { height: 80px; background: lightsteelblue; }
.card { display: grid; gap: 12px; padding: 12px; background: whitesmoke; }

/* TODO: 화면이 아니라 .slot의 너비를 확인하도록 고칩니다. */
@media (min-width: 320px) {
  .card { grid-template-columns: 120px 1fr; }
}

/* TODO: 자세한 설명은 .slot의 너비가 480px 이상일 때만 보이게 합니다. */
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

test("같은 화면에서 놓인 자리에 따라 배치가 다르다", () => {
  equal([beside("#wide"), beside("#side")], [true, false], "차례로 본문(500px)과 사이드바(240px)에서 사진이 상품 정보의 왼쪽에 있는지");
});

test("좁은 자리: 사진이 위에 있고 카드의 너비를 채운다", () => {
  ok(box("#side .photo").bottom <= box("#side .info").top, "사이드바에서는 사진이 상품 정보의 위에 있어야 합니다.");
  equal(box("#side .photo").width, 216, "사이드바에서 사진의 너비는 240px에서 양쪽의 안쪽 여백 24px을 뺀 값이어야 합니다. 사진의 너비");
});

test("넓은 자리: 사진은 120px이고 상품 정보가 나머지 너비를 사용한다", () => {
  equal([box("#wide .photo").width, box("#wide .info").width], [120, 344], "본문에서 차례로 사진과 상품 정보의 너비입니다. 상품 정보는 500 - 24(안쪽 여백) - 12(간격) - 120(사진) = 344");
});

test("경계: 320px부터 배치가 바뀐다", () => {
  slot("#side", 319);
  equal(beside("#side"), false, ".slot의 너비가 319px일 때 사진이 왼쪽에 있는지");
  slot("#side", 320);
  equal(beside("#side"), true, ".slot의 너비가 320px일 때 사진이 왼쪽에 있는지");
});

test("자세한 설명: 480px부터 보인다", () => {
  equal([visible("#wide .detail"), visible("#side .detail")], [true, false], ".slot의 너비가 차례로 500px, 240px일 때 자세한 설명이 보이는지");
  slot("#wide", 479);
  equal(visible("#wide .detail"), false, ".slot의 너비가 479px일 때 자세한 설명이 보이는지");
  slot("#wide", 480);
  equal(visible("#wide .detail"), true, ".slot의 너비가 480px일 때 자세한 설명이 보이는지");
});

test("화면의 너비가 바뀌어도 배치는 그대로다", async () => {
  for (const width of [300, 1200]) {
    await resize(width);
    equal([beside("#wide"), beside("#side")], [true, false], "화면의 너비가 " + width + "px일 때 차례로 본문과 사이드바에서 사진이 왼쪽에 있는지");
  }
});
`,
    hints: [
      "먼저 너비를 확인할 요소를 정하고 그 요소를 컨테이너로 지정합니다. 그다음 `@media`를 `@container`로 바꿉니다. `@container` 밖에는 좁은 자리의 모양을, 안에는 넓은 자리에서 달라지는 부분만 작성합니다.",
      "`.card`를 컨테이너로 지정하면 `.card` 자신의 배치는 바꿀 수 없습니다. `.card`를 감싼 `.slot`을 컨테이너로 지정합니다. 자세한 설명은 평소에 보이지 않게 하고, 480px 이상일 때 보이게 합니다.",
      "다음 순서로 작성합니다.\n\n1. `.slot { container-type: inline-size; }`를 추가합니다.\n2. `@media (min-width: 320px)`을 `@container (min-width: 320px)`으로 바꿉니다.\n3. `.detail { display: none; }`을 추가합니다.\n4. 그 아래에 `@container (min-width: 480px) { .detail { display: block; } }`을 추가합니다.",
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
    title: "영역의 너비에 맞추는 통계 항목",
    prompt: md`
방문 수, 주문 수, 문의 수를 보여 주는 통계 화면을 만듭니다. HTML은 주어지며, 통계 항목의 배치와 숫자의 크기가 놓인 자리에 맞게 바뀌도록 CSS를 작성합니다. 다음 표에서 각 요소는 바로 아래 줄의 요소를 감쌉니다.

| 요소 | 역할 |
| --- | --- |
| \`.panel\` | 가장 바깥쪽 영역. 첫째는 너비가 600px, 둘째는 300px입니다 |
| \`.wrap\` | \`.panel\` 안의 요소. 너비가 \`.panel\`과 관계없이 \`200px\`이고 **이미 컨테이너로 지정되어 있습니다** |
| \`.stats\` | 통계 항목 세 개를 묶은 요소 |
| \`.stat\` | 통계 항목 하나 |
| \`.value\` | 통계 항목 안의 숫자 |

1. **배치의 기준**: \`.stats\`에서 가장 가까운 컨테이너는 \`.wrap\`입니다. 배치는 \`.wrap\`이 아니라 \`.panel\`의 너비로 정해야 하므로 \`.panel\`에 이름을 붙여 비교합니다.
2. **넓을 때**: \`.panel\`의 너비가 \`400px\` 이상이면 통계 항목 세 개를 같은 너비로 한 줄에 놓습니다.
3. **좁을 때**: \`400px\`보다 좁으면 위에서 아래로 놓습니다.
4. **간격**: 두 경우 모두 통계 항목 사이의 간격은 \`8px\`입니다.
5. **숫자의 크기**: \`.value\`의 글자 크기는 가장 가까운 컨테이너인 \`.wrap\` 너비의 10%로 정합니다. 단위는 \`cqi\`를 사용합니다. \`16px\`보다 작아지거나 \`28px\`보다 커지지 않게 합니다.

예를 들어 \`.wrap\`의 너비가 200px이면 숫자의 글자 크기는 20px입니다. \`.wrap\`의 너비를 100px로 바꾸면 10px이 아니라 최솟값인 16px이 됩니다.
`,
    starter: css`
/* TODO: .panel을 컨테이너로 지정하고 이름을 붙입니다. */
.panel { }

.wrap { container-type: inline-size; width: 200px; }

/* TODO: .panel의 너비에 따라 배치를 바꿉니다. */
.stats { display: grid; }

/* TODO: 글자 크기를 .wrap의 너비에 비례하게 하고 범위를 제한합니다. */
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

test("배치: .panel의 너비에 따라 줄의 수가 다르다", () => {
  equal([lines("#big"), lines("#small")], [1, 3], ".panel의 너비가 차례로 600px, 300px일 때 통계 항목이 놓인 줄의 수입니다. 안쪽 .wrap의 너비는 모두 200px입니다.");
});

test("배치: 한 줄에 놓이면 세 항목의 너비가 같다", () => {
  equal(widths("#big"), [61.3, 61.3, 61.3], ".panel의 너비가 600px일 때 통계 항목의 너비입니다. .wrap의 너비 200에서 간격 두 개 16을 빼고 3으로 나눈 값입니다.");
});

test("배치: 위에서 아래로 놓이면 간격이 8px이다", () => {
  const [a, b] = $$("#small .stat").map((el) => box(el));
  equal([a.width, b.top - a.bottom].map(Math.round), [200, 8], ".panel의 너비가 300px일 때 차례로 통계 항목의 너비와 위아래 간격입니다.");
});

test("경계: 400px부터 한 줄에 놓인다", () => {
  const seen = [399, 400].map((w) => { $("#small").style.width = w + "px"; return lines("#small"); });
  equal(seen, [3, 1], ".panel의 너비가 차례로 399px, 400px일 때 줄의 수입니다.");
});

test("숫자: 글자 크기가 .wrap의 너비에 비례하고 범위를 벗어나지 않는다", () => {
  const seen = [100, 200, 240, 400].map((w) => { $("#big .wrap").style.width = w + "px"; return css("#big .value", "font-size"); });
  equal(seen, ["16px", "20px", "24px", "28px"], ".wrap의 너비가 차례로 100, 200, 240, 400px일 때 숫자의 글자 크기입니다.");
});
`,
    hints: [
      "컨테이너가 두 개라는 점부터 확인합니다. 배치는 바깥쪽의 `.panel`과 비교하고, 글자 크기는 안쪽의 `.wrap`을 기준으로 계산합니다. 먼저 `.panel`을 이름이 있는 컨테이너로 지정합니다.",
      "이름을 쓰지 않은 `@container`는 가장 가까운 `.wrap`과 비교합니다. `.wrap`은 언제나 200px이므로 배치가 바뀌지 않습니다. `cqi`에는 이름을 지정할 수 없고 언제나 가장 가까운 컨테이너가 기준입니다. 같은 너비의 열 세 개는 `repeat(3, minmax(0, 1fr))`로 만듭니다.",
      "다음 순서로 작성합니다.\n\n1. `.panel { container: panel / inline-size; }`로 이름 `panel`을 붙입니다.\n2. `.stats`에 `gap: 8px;`을 추가합니다.\n3. `@container panel (min-width: 400px) { … }`을 추가합니다. 안에 `.stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }`을 작성합니다.\n4. `.value { font-size: clamp(16px, 10cqi, 28px); }`를 작성합니다.",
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
