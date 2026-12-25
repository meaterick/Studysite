import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "값 하나로 좁아지는 카드",
    prompt: md`
간격을 \`--space\` 하나로 정하는 카드를 만듭니다. 기본값은 \`:root\`의 \`8px\`입니다.

- \`.card\`: 안쪽 여백은 \`--space\`의 두 배, 아래쪽 바깥 여백은 \`--space\`의 세 배입니다.
- \`.card\`: 너비는 부모에 맞추되 \`480px\`을 넘지 않습니다. 안쪽 여백과 테두리를 포함한 너비입니다.
- \`.compact\`: 이 안에 든 카드는 \`--space\`가 \`4px\`입니다. **\`.compact .card\` 같은 규칙을 새로 만들지 않습니다.**
- \`.level\`: 왼쪽 안쪽 여백은 깊이(\`--depth\`)마다 \`20px\`씩 늘어납니다. 깊이는 HTML에 있고, 적혀 있지 않으면 \`0\`입니다.
`,
    starter: css`
:root { --space: 8px; }

/* TODO: 간격을 변수로 계산하고 너비의 상한을 정합니다. */
.card {
  padding: 16px;
  margin: 0 0 24px;
  border: 1px solid lightgray;
}

/* TODO: 이 안에서만 간격을 줄입니다. */
.compact { }

/* TODO: 깊이만큼 들여 씁니다. */
.level { }
`,
    page: {
      html: html`
<style>body { margin: 0; }</style>
<div class="card" id="normal">보통 카드</div>
<div class="compact"><div class="card" id="small">좁은 구역의 카드</div></div>
<p class="level" id="top">문서</p>
<p class="level" id="mid" style="--depth: 1">사진</p>
<p class="level" id="deep" style="--depth: 3">여행</p>
`,
    },
    tests: js`
const pad = (id) => [css(id, "padding-top"), css(id, "padding-left"), css(id, "margin-bottom")];

test("보통 카드: 여백이 간격의 두 배와 세 배다", () => {
  equal(pad("#normal"), ["16px", "16px", "24px"], "차례로 위쪽 여백, 왼쪽 여백, 아래쪽 바깥 여백입니다.");
});

test("좁은 구역의 카드: 여백이 절반이다", () => {
  equal(pad("#small"), ["8px", "8px", "12px"], "--space가 4px일 때의 여백입니다.");
});

test("간격의 기본값을 바꾸면 카드가 따라 바뀐다", () => {
  document.documentElement.style.setProperty("--space", "10px");
  equal(pad("#normal"), ["20px", "20px", "30px"], ":root의 --space를 10px로 바꾸었을 때의 여백입니다.");
  equal(pad("#small"), ["8px", "8px", "12px"], "좁은 구역은 제 값을 지켜야 합니다.");
});

test("너비: 480px을 넘지 않고 좁은 화면에서는 줄어든다", async () => {
  await resize(900);
  equal(box("#normal").width, 480, "폭 900px 화면에서 카드의 너비");
  await resize(360);
  equal(Math.round(box("#normal").width), document.documentElement.clientWidth, "폭 360px 화면에서 카드의 너비입니다. 화면에 꼭 맞아야 합니다.");
});

test("깊이: 한 단계마다 20px씩 들여 쓴다", () => {
  equal(["#top", "#mid", "#deep"].map((id) => css(id, "padding-left")), ["0px", "20px", "60px"], "깊이가 없음, 1, 3일 때의 왼쪽 여백입니다.");
});
`,
    hints: [
      "숫자로 적힌 여백을 모두 `--space`로 계산한 값으로 바꾸고, `.compact`에서는 변수의 값만 다시 정합니다.",
      "너비의 상한은 `min()`이나 `max-width`로 정합니다. 여백을 포함하려면 `box-sizing`도 필요합니다. 깊이는 단위가 없는 수이므로 길이를 곱합니다.",
      "`.card { box-sizing: border-box; width: min(100%, 480px); padding: calc(var(--space) * 2); margin: 0 0 calc(var(--space) * 3); }`, `.compact { --space: 4px; }`, `.level { padding-left: calc(var(--depth, 0) * 20px); }`입니다.",
    ],
    solution: css`
:root { --space: 8px; }

.card {
  box-sizing: border-box;
  width: min(100%, 480px);
  padding: calc(var(--space) * 2);
  margin: 0 0 calc(var(--space) * 3);
  border: 1px solid lightgray;
}

.compact { --space: 4px; }

.level { padding-left: calc(var(--depth, 0) * 20px); }
`,
  },
  {
    key: "ex2",
    lang: "css",
    title: "값으로 그리는 진행 막대와 딱지",
    prompt: md`
HTML에는 수와 종류만 적혀 있습니다. 모양은 CSS가 계산합니다.

- \`.meter::before\`: 너비가 \`--value\`%인 막대입니다. 값이 없으면 \`0%\`, \`100\`을 넘으면 \`100%\`까지만 채웁니다. 막대의 높이는 \`.meter\`와 같습니다.
- 막대의 색은 \`--tone\`이고, 정해지지 않았으면 \`gray\`입니다.
- \`.danger\`는 \`--tone\`이 \`crimson\`, \`.ok\`는 \`seagreen\`입니다. 막대와 딱지에 **함께** 쓰입니다.
- \`.badge\`: 바탕은 \`--tone\` \`15%\`와 흰색을 \`srgb\`에서 섞은 색, 글자는 \`--tone\`에 검은색을 \`30%\` 섞은 색입니다. \`--tone\`이 없으면 \`gray\`를 씁니다.
`,
    starter: css`
.meter { height: 14px; width: 200px; background: gainsboro; margin-bottom: 8px; }

/* TODO: 값만큼 채운 막대를 만듭니다. */
.meter::before { background: seagreen; }

/* TODO: 종류마다 색을 정합니다. */

/* TODO: 바탕과 글자색을 --tone에서 만듭니다. */
.badge { padding: 2px 8px; border-radius: 999px; }
`,
    page: {
      html: html`
<div class="meter ok" id="m62" style="--value: 62"></div>
<div class="meter danger" id="m130" style="--value: 130"></div>
<div class="meter" id="none"></div>
<span class="badge danger" id="soldout">품절</span>
<span class="badge ok" id="new">새 상품</span>
<span class="badge" id="plain">일반</span>
`,
    },
    tests: js`
${COLORS}
const bar = (id) => getComputedStyle($(id), "::before");
const width = (id) => parseFloat(bar(id).width);

test("막대: 값만큼 채운다", () => {
  near(width("#m62"), 124, 0.5, "너비가 200px이고 값이 62일 때 막대의 너비(px)입니다.");
  near(parseFloat(bar("#m62").height), 14, 0.5, "막대의 높이(px)입니다.");
});

test("막대: 값이 바뀌면 너비도 바뀐다", () => {
  $("#m62").style.setProperty("--value", "25");
  near(width("#m62"), 50, 0.5, "값을 25로 바꾸었을 때 막대의 너비(px)입니다.");
});

test("막대: 값이 없으면 0, 100을 넘으면 끝까지만", () => {
  near(width("#none"), 0, 0.5, "값이 없을 때 막대의 너비(px)입니다.");
  near(width("#m130"), 200, 0.5, "값이 130일 때 막대의 너비(px)입니다.");
});

test("막대: 종류에 맞는 색이다", () => {
  sameColor(bar("#m62").backgroundColor, "seagreen", ".ok인 막대의 색입니다.");
  sameColor(bar("#m130").backgroundColor, "crimson", ".danger인 막대의 색입니다.");
  sameColor(bar("#none").backgroundColor, "gray", "종류가 없는 막대의 색입니다.");
});

test("딱지: 바탕과 글자색을 같은 색에서 만든다", () => {
  for (const [id, tone] of [["#soldout", "crimson"], ["#new", "seagreen"], ["#plain", "gray"]]) {
    sameColor(css(id, "background-color"), mix(tone, "white", 0.15), id + "의 바탕입니다. " + tone + " 15%와 흰색을 섞습니다.");
    sameColor(css(id, "color"), mix(tone, "black", 0.7), id + "의 글자색입니다. " + tone + "에 검은색을 30% 섞습니다.");
  }
});

test("새 종류: --tone만 정하면 막대와 딱지의 색이 바뀐다", () => {
  for (const id of ["#none", "#plain"]) $(id).style.setProperty("--tone", "orange");
  sameColor(bar("#none").backgroundColor, "orange", "--tone을 orange로 정한 막대의 색입니다.");
  sameColor(css("#plain", "background-color"), mix("orange", "white", 0.15), "--tone을 orange로 정한 딱지의 바탕입니다.");
});
`,
    hints: [
      "`::before`는 `content`와 `display`가 있어야 크기를 갖습니다. 색은 모두 `--tone`에서 만들고, 종류를 나타내는 클래스에서는 `--tone`만 정합니다.",
      "`--value`는 단위 없는 수라서 `1%`를 곱합니다. 100을 넘지 않게 하려면 곱한 결과와 `100%` 가운데 작은 쪽을 고릅니다.",
      "`width: min(100%, var(--value, 0) * 1%)`, `background: var(--tone, gray)`, `.danger { --tone: crimson; }`, `color-mix(in srgb, var(--tone, gray) 15%, white)`를 씁니다.",
    ],
    solution: css`
.meter { height: 14px; width: 200px; background: gainsboro; margin-bottom: 8px; }

.meter::before {
  content: "";
  display: block;
  height: 100%;
  width: min(100%, var(--value, 0) * 1%);
  background: var(--tone, gray);
}

.danger { --tone: crimson; }
.ok { --tone: seagreen; }

.badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--tone, gray) 15%, white);
  color: color-mix(in srgb, var(--tone, gray), black 30%);
}
`,
  },
]);
