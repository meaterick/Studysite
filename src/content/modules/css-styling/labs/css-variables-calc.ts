import { css, defineExercises, html, js, md } from "../../../kit";
import { COLORS } from "./shared";

export default defineExercises([
  {
    key: "ex1",
    lang: "css",
    title: "변수 하나로 여백을 바꾸는 카드",
    prompt: md`
카드의 여백을 모두 변수 \`--space\`로 계산하는 CSS를 작성합니다. \`--space\`의 값만 바꾸면 카드의 여백이 함께 바뀌어야 합니다. 단계가 있는 목록의 들여쓰기도 변수 \`--depth\`로 계산합니다.

**주어진 값**

- \`--space\`: 간격의 기준입니다. 시작 코드의 \`:root\`에 \`8px\`로 정해져 있습니다.
- \`--depth\`: 목록의 깊이입니다. HTML의 \`style\` 속성에 단위 없는 수로 정해져 있습니다. 정하지 않은 요소도 있습니다.

**규칙**

1. \`.card\`의 안쪽 여백은 \`--space\`의 두 배이고, 아래쪽 바깥 여백은 \`--space\`의 세 배입니다.
2. \`.card\`의 너비는 부모의 너비와 같지만 \`480px\`을 넘지 않습니다. 이 너비에는 안쪽 여백과 테두리가 포함됩니다.
3. \`.compact\` 안에 있는 카드에서는 \`--space\`가 \`4px\`입니다. **\`.compact .card\`처럼 카드를 선택하는 규칙을 새로 만들지 않습니다.**
4. \`.level\`의 왼쪽 안쪽 여백은 \`--depth\`에 \`20px\`을 곱한 값입니다. \`--depth\`가 없으면 \`0\`으로 계산합니다.

**결과의 예**

| 요소 | 변수의 값 | 결과 |
| --- | --- | --- |
| 보통 카드 | \`--space: 8px\` | 안쪽 여백 \`16px\`, 아래쪽 바깥 여백 \`24px\` |
| \`.compact\` 안의 카드 | \`--space: 4px\` | 안쪽 여백 \`8px\`, 아래쪽 바깥 여백 \`12px\` |
| 깊이가 3인 \`.level\` | \`--depth: 3\` | 왼쪽 안쪽 여백 \`60px\` |
`,
    starter: css`
:root { --space: 8px; }

/* TODO: 여백을 --space로 계산하고, 너비가 480px을 넘지 않게 합니다. */
.card {
  padding: 16px;
  margin: 0 0 24px;
  border: 1px solid lightgray;
}

/* TODO: 이 요소 안에서 사용할 --space의 값을 정합니다. */
.compact { }

/* TODO: 왼쪽 안쪽 여백을 --depth로 계산합니다. */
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

test("보통 카드: 여백이 --space의 두 배와 세 배다", () => {
  equal(pad("#normal"), ["16px", "16px", "24px"], "차례로 위쪽 안쪽 여백, 왼쪽 안쪽 여백, 아래쪽 바깥 여백입니다.");
});

test("좁은 구역의 카드: 여백이 보통 카드의 절반이다", () => {
  equal(pad("#small"), ["8px", "8px", "12px"], "--space가 4px일 때의 여백입니다.");
});

test("--space의 기본값을 바꾸면 카드의 여백도 바뀐다", () => {
  document.documentElement.style.setProperty("--space", "10px");
  equal(pad("#normal"), ["20px", "20px", "30px"], ":root의 --space를 10px로 바꾸었을 때의 여백입니다.");
  equal(pad("#small"), ["8px", "8px", "12px"], ".compact 안의 카드는 --space가 4px일 때의 여백을 유지해야 합니다.");
});

test("너비: 480px을 넘지 않고 좁은 화면에서는 줄어든다", async () => {
  await resize(900);
  equal(box("#normal").width, 480, "화면의 너비가 900px일 때 카드의 너비(px)입니다.");
  await resize(360);
  equal(Math.round(box("#normal").width), document.documentElement.clientWidth, "화면의 너비가 360px일 때 카드의 너비(px)입니다. 화면의 너비와 같아야 합니다.");
});

test("깊이: 한 단계마다 20px씩 들여 쓴다", () => {
  equal(["#top", "#mid", "#deep"].map((id) => css(id, "padding-left")), ["0px", "20px", "60px"], "차례로 깊이가 없을 때, 1일 때, 3일 때의 왼쪽 안쪽 여백입니다.");
});
`,
    hints: [
      "먼저 `.card`에 직접 입력된 `16px`과 `24px`이 `--space`(`8px`)의 몇 배인지 확인하고 `calc()`의 곱셈으로 바꿉니다. 다음으로 `.compact`에서는 변수 `--space`의 값만 다시 정합니다. 마지막으로 너비와 `.level`의 들여쓰기를 작성합니다.",
      "너비의 상한은 `min()`이나 `max-width`로 정합니다. 안쪽 여백과 테두리를 너비에 포함하려면 `box-sizing: border-box`도 필요합니다. `--depth`는 단위 없는 수이므로 `20px`을 곱해야 길이가 되고, 값이 없는 요소를 위해 예비 값 `0`을 지정해야 합니다.",
      "`.card`에는 `box-sizing: border-box;`와 `width: min(100%, 480px);`을 작성합니다. 여백은 `padding: calc(var(--space) * 2);`와 `margin: 0 0 calc(var(--space) * 3);`입니다. `.compact`에는 `--space: 4px;`을 작성합니다. `.level`에는 `padding-left: calc(var(--depth, 0) * 20px);`를 작성합니다.",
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
    title: "변수로 계산하는 진행 막대와 배지",
    prompt: md`
HTML에는 진행률을 나타내는 수와 종류를 나타내는 클래스만 있습니다. 두 변수 \`--value\`와 \`--tone\`으로 진행 막대와 배지의 모양을 계산하는 CSS를 작성합니다.

**사용하는 변수**

- \`--value\`: 진행률입니다. HTML의 \`style\` 속성에 단위 없는 수로 정해져 있습니다. 값이 없는 막대도 있고 \`100\`을 넘는 막대도 있습니다.
- \`--tone\`: 종류를 나타내는 색입니다. 클래스 \`.danger\`와 \`.ok\`의 규칙에서 직접 정합니다.

**규칙**

1. 막대는 \`.meter::before\`로 그립니다. 높이는 \`.meter\`와 같고, 너비는 \`.meter\`의 \`--value\`%입니다.
2. \`--value\`가 없으면 막대의 너비는 \`0%\`이고, \`100\`을 넘으면 \`100%\`입니다.
3. 막대의 색은 \`--tone\`입니다.
4. \`--tone\`은 \`.danger\`에서 \`crimson\`, \`.ok\`에서 \`seagreen\`입니다. 두 클래스는 막대와 배지에 **함께** 사용됩니다.
5. \`.badge\`의 바탕색은 \`--tone\` \`15%\`와 흰색 \`85%\`를 섞은 색입니다. 글자색은 \`--tone\` \`70%\`와 검은색 \`30%\`를 섞은 색입니다. 두 색 모두 \`color-mix()\`에서 \`in srgb\`로 섞습니다.
6. \`--tone\`이 정해지지 않은 막대와 배지는 \`gray\`를 사용합니다.

**결과의 예**

\`.meter\`의 너비는 \`200px\`입니다. 막대의 너비는 \`--value\`가 \`62\`이면 \`124px\`, \`130\`이면 \`200px\`, 값이 없으면 \`0\`입니다.
`,
    starter: css`
.meter { height: 14px; width: 200px; background: gainsboro; margin-bottom: 8px; }

/* TODO: --value로 너비를 계산한 막대를 만듭니다. */
.meter::before { background: seagreen; }

/* TODO: .danger와 .ok에서 --tone의 값을 정합니다. */

/* TODO: 바탕색과 글자색을 --tone으로 계산합니다. */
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

test("막대: --value의 비율만큼 채운다", () => {
  near(width("#m62"), 124, 0.5, "너비가 200px이고 값이 62일 때 막대의 너비(px)입니다.");
  near(parseFloat(bar("#m62").height), 14, 0.5, "막대의 높이(px)입니다.");
});

test("막대: 값이 바뀌면 너비도 바뀐다", () => {
  $("#m62").style.setProperty("--value", "25");
  near(width("#m62"), 50, 0.5, "값을 25로 바꾸었을 때 막대의 너비(px)입니다.");
});

test("막대: 값이 없으면 0%, 100을 넘으면 100%까지 채운다", () => {
  near(width("#none"), 0, 0.5, "값이 없을 때 막대의 너비(px)입니다.");
  near(width("#m130"), 200, 0.5, "값이 130일 때 막대의 너비(px)입니다.");
});

test("막대: 종류에 맞는 색이다", () => {
  sameColor(bar("#m62").backgroundColor, "seagreen", ".ok인 막대의 색입니다.");
  sameColor(bar("#m130").backgroundColor, "crimson", ".danger인 막대의 색입니다.");
  sameColor(bar("#none").backgroundColor, "gray", "종류가 없는 막대의 색입니다.");
});

test("배지: 바탕색과 글자색을 --tone으로 계산한다", () => {
  for (const [id, tone] of [["#soldout", "crimson"], ["#new", "seagreen"], ["#plain", "gray"]]) {
    sameColor(css(id, "background-color"), mix(tone, "white", 0.15), id + "의 바탕입니다. " + tone + " 15%와 흰색을 섞습니다.");
    sameColor(css(id, "color"), mix(tone, "black", 0.7), id + "의 글자색입니다. " + tone + "에 검은색을 30% 섞습니다.");
  }
});

test("새 종류: --tone만 정하면 막대와 배지의 색이 바뀐다", () => {
  for (const id of ["#none", "#plain"]) $(id).style.setProperty("--tone", "orange");
  sameColor(bar("#none").backgroundColor, "orange", "--tone을 orange로 정한 막대의 색입니다.");
  sameColor(css("#plain", "background-color"), mix("orange", "white", 0.15), "--tone을 orange로 정한 배지의 바탕입니다.");
});
`,
    hints: [
      "막대, 종류, 배지의 순서로 작성합니다. `::before`는 `content`가 있어야 만들어지고, `display: block`이 있어야 너비와 높이가 적용됩니다. 막대와 배지의 색은 모두 `var(--tone, gray)`로 읽고, `.danger`와 `.ok`에서는 `--tone`의 값만 정합니다.",
      "`--value`는 단위 없는 수이므로 `1%`를 곱해 백분율로 바꿉니다. 값이 없는 막대를 위해 예비 값 `0`을 지정합니다. `100%`를 넘지 않게 하려면 곱한 결과와 `100%` 가운데 작은 값을 선택하는 함수를 사용합니다.",
      "막대에는 `content: \"\";`, `display: block;`, `height: 100%;`를 작성합니다. 막대의 너비는 `width: min(100%, var(--value, 0) * 1%);`이고 색은 `background: var(--tone, gray);`입니다. 종류는 `.danger { --tone: crimson; }`처럼 정합니다. 배지의 바탕색은 `color-mix(in srgb, var(--tone, gray) 15%, white)`이고, 글자색은 `color-mix(in srgb, var(--tone, gray), black 30%)`입니다.",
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
