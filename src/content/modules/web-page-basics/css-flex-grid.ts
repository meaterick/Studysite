import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-flex-grid";

export default defineLesson({
  id: "css-flex-grid",
  title: "Flexbox와 Grid로 배치하기",
  tier: "core",
  requires: ["css-box-model"],
  goal: "한 방향으로 놓는 Flexbox와 행과 열로 놓는 Grid를 골라 쓰고, 남는 너비가 요소에 어떻게 나뉘는지 계산한다.",
  why: "메뉴 막대, 카드 목록, 옆 단이 있는 화면은 거의 모든 사이트에 있다. 두 배치 방법만 알면 이 모양을 좌표 계산 없이 몇 줄로 만들고, 화면 폭이 바뀌어도 유지할 수 있다.",
  body: md`
### 한 방향으로 놓는 Flexbox

부모에 \`display: flex\`를 주면 자식이 한 줄로 놓인다. 놓이는 방향을 **주축**, 그와 직각인 방향을 **교차축**이라 한다. \`flex-direction\`의 기본값은 \`row\`이므로 주축은 가로다. \`column\`으로 바꾸면 주축이 세로가 된다.

| 부모에 적는 속성 | 하는 일 | 자주 쓰는 값 |
| --- | --- | --- |
| \`justify-content\` | 주축에서 남는 자리를 나눈다 | \`flex-start\`, \`center\`, \`space-between\` |
| \`align-items\` | 교차축에서 줄을 맞춘다 | \`stretch\`, \`center\`, \`flex-start\` |
| \`gap\` | 자식 사이의 간격 | \`12px\` |
| \`flex-wrap\` | 넘치면 다음 줄로 넘긴다 | \`nowrap\`, \`wrap\` |

\`\`\`html-run
<style>
  .bar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background: whitesmoke;
  }
  .bar .login { margin-left: auto; }  /* 남는 자리를 왼쪽 여백이 모두 쓴다 */
</style>

<div class="bar">
  <strong>예제 상점</strong>
  <a href="#new">새 상품</a>
  <a href="#sale">할인</a>
  <button class="login">로그인</button>
</div>
\`\`\`

\`.login\`의 \`margin-left: auto\`를 지우고 \`.bar\`에 \`justify-content: space-between\`을 넣어 차이를 비교한다. 앞은 버튼 하나만 오른쪽 끝으로 보내고, 뒤는 모든 자식의 사이를 똑같이 벌린다.

### 남는 너비를 나누는 flex

자식의 너비는 \`flex-grow\`, \`flex-shrink\`, \`flex-basis\` 세 값으로 정한다.

- **\`flex-basis\`**: 나누기 전의 기준 너비다. \`auto\`면 내용의 너비를 쓴다.
- **\`flex-grow\`**: 자리가 남을 때 늘어나는 비율이다. 기본값 0은 늘어나지 않는다.
- **\`flex-shrink\`**: 자리가 모자랄 때 줄어드는 비율이다. 기본값 1은 함께 줄어든다.

내용의 너비가 80, 120, 160 px인 자식 셋을 480 px인 부모에 \`gap: 16px\`로 놓자. 남는 너비는 $480 - 32 - 360 = 88$ px이다.

| 자식에 적은 값 | 뜻 | 세 자식의 너비 |
| --- | --- | --- |
| 없음 | \`0 1 auto\` | 80, 120, 160. 88 px이 빈 채로 남는다 |
| \`flex: 1 1 auto\` | 내용의 너비에서 시작해 늘어난다 | 약 109.3, 149.3, 189.3. 똑같이 29.3 px씩 늘었다 |
| \`flex: 1\` | \`1 1 0\`. 0에서 시작해 늘어난다 | 약 149.3씩 모두 같다 |

:::warn 흔한 오해: flex: 1은 남는 자리를 똑같이 나눈다는 뜻이다
기준 너비가 0이 되므로 남는 자리가 아니라 **너비 전체**를 나눈다. 내용이 긴 자식과 짧은 자식의 너비가 같아진다. 내용에 맞추면서 남는 자리만 나누려면 \`flex: 1 1 auto\`를 쓴다.
:::

기준 너비의 합이 부모보다 크면 줄어든다. 하지만 자식은 기본으로 가장 긴 낱말보다 좁아지지 않는다. 긴 주소 하나가 배치를 밀어내면 그 자식에 \`min-width: 0\`을 준다.

### 행과 열로 놓는 Grid

\`display: grid\`는 부모에 칸을 먼저 그어 놓고 자식을 넣는다. \`grid-template-columns\`에 열의 너비를 적는다. \`fr\`은 남는 너비를 나누는 단위다.

\`\`\`html-run
<style>
  .page {
    display: grid;
    grid-template-columns: 120px 1fr;   /* 옆 단은 120px, 나머지는 본문 */
    gap: 12px;
  }
  .page > * { background: whitesmoke; padding: 12px; }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
    gap: 8px;
  }
  .cards div { background: lightsteelblue; padding: 12px; }
</style>

<div class="page">
  <aside>옆 단</aside>
  <main class="cards">
    <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div>
  </main>
</div>
\`\`\`

\`repeat(auto-fill, minmax(90px, 1fr))\`는 "한 칸이 90 px보다 좁아지지 않는 만큼 열을 만들고, 남는 너비는 똑같이 나눈다"는 뜻이다. 열의 수는 부모의 너비 $W$, 최소 너비 $m$, 간격 $g$로 정해진다.

\`\`\`math
\text{열의 수} = \left\lfloor \frac{W + g}{m + g} \right\rfloor
\`\`\`

$W = 640$, $m = 160$, $g = 16$이면 $656 / 176 = 3.7\ldots$이므로 세 열이고, 한 칸은 $(640 - 32) / 3 \approx 202.7$ px이다. 화면 폭이 바뀌면 열의 수가 저절로 달라진다.

### 무엇을 고를까

- 내용의 크기에 맞춰 **한 줄**로 늘어놓으면 Flexbox를 쓴다. 메뉴, 버튼 묶음, 아이콘과 글자가 그렇다.
- **행과 열의 줄을 맞추려면** Grid를 쓴다. 카드 목록, 페이지의 큰 틀, 이름과 값이 짝지어진 폼이 그렇다.
- 하나를 화면 가운데에 놓을 때는 부모에 \`display: grid; place-items: center\`를 준다.

두 방법은 함께 쓴다. 페이지의 틀은 Grid로, 그 안의 메뉴는 Flexbox로 만드는 식이다. 폭이 좁은 화면에 맞추는 방법은 [[lesson:css-responsive]]에서 다룬다.
`,
  experiment: {
    title: "flex가 너비를 나누는 방법",
    diagram: "web-flexbox",
    instructions: md`
1. 컨테이너의 너비 480 px, gap 16 px에서 \`flex 없음\`, \`flex: 1 1 auto\`, \`flex: 1\`을 차례로 고르고 세 요소의 너비를 기록하십시오. 본문의 표와 비교하십시오.
2. \`flex: 1 1 auto\`에서 너비를 300 px로 줄이십시오. 모자란 너비가 얼마이고, 어느 요소가 가장 많이 줄어드는지 확인하십시오.
3. \`B에만 flex: 1\`을 고르고 너비를 바꾸어 보십시오. 폭이 바뀌어도 A와 C의 너비가 그대로인 구간을 찾으십시오.
`,
    expected: md`
- 기본값은 80, 120, 160 px이고 88 px이 남는다. \`1 1 auto\`는 세 요소가 29.3 px씩 늘고, \`flex: 1\`은 모두 149.3 px이 된다.
- $300 - 32 - 360 = -92$로 92 px이 모자란다. 줄이는 양은 기준 너비에 비례하므로 가장 넓은 C가 가장 많이(약 40.9 px) 줄어든다.
- 부모가 280 px 이상이면 A는 80 px, C는 160 px을 지키고 B만 바뀐다. 양쪽 끝이 고정되고 가운데가 늘어나는 메뉴 막대에 쓰는 방법이다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "너비 900 px인 영역에 `grid-template-columns: repeat(auto-fill, minmax(200px, 1fr))`과 `gap: 20px`로 상품을 늘어놓았다. 열의 수와 한 칸의 너비를 계산하고, 영역이 600 px로 줄면 어떻게 되는지 쓰라.",
      answer: md`
900 px일 때 $(900 + 20) / (200 + 20) = 4.18\ldots$이므로 네 열이다. 한 칸은 $(900 - 3 \times 20) / 4 = 210$ px이다.

600 px이면 $620 / 220 = 2.8\ldots$이므로 두 열이고, 한 칸은 $(600 - 20) / 2 = 290$ px이다. 미디어 쿼리를 쓰지 않아도 열의 수가 저절로 줄어든다.
`,
      keyPoints: [
        "900 px에서 네 열, 한 칸 210 px을 구했다.",
        "600 px에서 두 열, 한 칸 290 px을 구했다.",
        "폭에 따라 열의 수가 저절로 바뀐다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`display: flex; flex-direction: column;`인 부모에서 자식을 가로 방향의 가운데에 놓는 속성은?",
      choices: ["`justify-content: center`", "`align-items: center`", "`flex-wrap: wrap`", "`text-align: justify`"],
      answer: 1,
      explanation: "`column`이면 주축이 세로이므로 가로는 교차축이고, 교차축의 줄은 `align-items`가 맞춘다. `justify-content`는 주축인 세로 방향을 정한다.",
    },
    {
      key: "c2",
      question: "너비 500 px인 부모(`gap` 없음)에 내용이 100 px과 200 px인 자식 두 개가 있다. 둘 다 `flex: 1 1 auto`면 각각의 너비는?",
      choices: ["250 px, 250 px", "100 px, 200 px", "167 px, 333 px", "200 px, 300 px"],
      answer: 3,
      explanation: "남는 너비 $500 - 300 = 200$ px을 100 px씩 나누어 더한다. 250 px씩 같아지는 것은 기준 너비가 0인 `flex: 1`이다. 167과 333은 내용의 비율로 나눈 값인데, 남는 자리는 `grow`의 비율로 나눈다.",
    },
    {
      key: "c3",
      question: "메뉴 막대에서 로그인 버튼 하나만 오른쪽 끝으로 보내고 나머지 간격은 그대로 두려면?",
      choices: [
        "버튼에 `margin-left: auto`를 준다.",
        "부모에 `justify-content: space-between`을 준다.",
        "버튼에 `flex: 1`을 준다.",
        "부모에 `align-items: flex-end`를 준다.",
      ],
      answer: 0,
      explanation: "`auto` 여백이 남는 자리를 모두 쓰므로 버튼만 밀려난다. `space-between`은 모든 자식의 간격을 벌리고, `flex: 1`은 버튼을 넓힌다. `align-items`는 세로 방향의 줄을 맞춘다.",
    },
    {
      key: "c4",
      question: "카드 6장을 폭에 따라 2~4열로 늘어놓고, 줄이 바뀌어도 열을 맞추려 한다. 알맞은 방법은?",
      choices: [
        "카드마다 `float: left`를 준다.",
        "부모에 `display: flex`만 준다.",
        "부모에 `grid`와 `repeat(auto-fill, minmax(…, 1fr))`을 준다.",
        "카드마다 `left`와 `top`의 좌표를 적는다.",
      ],
      answer: 2,
      explanation: "Grid는 칸을 먼저 긋기 때문에 줄이 바뀌어도 열이 맞고, `auto-fill`이 폭에 맞는 열의 수를 정한다. `flex`만 주면 줄이 바뀌지 않는다.",
    },
    {
      key: "c5",
      question: "`flex` 부모 안의 글 상자에 긴 주소가 있어 옆의 버튼이 화면 밖으로 밀려났다. 글 상자에 먼저 줄 속성은?",
      choices: ["`flex-grow: 2`", "`min-width: 0`", "`width: 100%`", "`margin-right: auto`"],
      answer: 1,
      explanation: "`flex`의 자식은 기본으로 가장 긴 낱말보다 좁아지지 않는다. `min-width: 0`이면 줄어들 수 있고, 그다음 `overflow-wrap`이나 `overflow`로 글자를 처리한다. 너비를 100%로 하거나 `grow`를 키우면 오히려 더 넓어진다.",
    },
  ],
  references: [
    { title: "MDN · flexbox의 기본 개념", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox", note: "주축과 교차축, flex 속성의 설명" },
    { title: "MDN · 그리드 레이아웃의 기본 개념", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_grid_layout/Basic_concepts_of_grid_layout", note: "열과 행, fr, minmax의 설명" },
    { title: "CSS Flexible Box Layout · Resolving Flexible Lengths", url: "https://www.w3.org/TR/css-flexbox-1/#resolve-flexible-lengths", note: "남는 너비를 나누는 계산의 정확한 순서 (영문)" },
  ],
});
