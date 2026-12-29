import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-flex-grid";

export default defineLesson({
  id: "css-flex-grid",
  title: "Flexbox와 Grid로 배치하기",
  tier: "core",
  requires: ["css-box-model"],
  goal: "한 방향으로 나열할 때는 Flexbox를, 행과 열을 맞출 때는 Grid를 선택해 요소를 배치하고, 남는 너비가 각 요소에 얼마씩 나뉘는지 계산한다.",
  why: "웹 페이지의 요소는 대부분 위에서 아래로 차례로 놓인다. 그런데 실제 사이트에는 상점 이름과 버튼이 가로로 나란한 메뉴와 여러 줄로 정렬된 상품 목록이 있다. 요소마다 위치를 직접 계산해 지정하면 화면의 너비가 달라질 때마다 다시 계산해야 한다. 이 레슨에서 배우는 두 가지 배치 방법을 사용하면 그 계산을 브라우저가 한다.",
  body: md`
### 한 방향으로 나열하는 Flexbox

블록 요소는 위에서 아래로 놓인다. 메뉴처럼 여러 요소를 가로로 나란히 놓으려면 배치 방법을 바꾸어야 한다. **Flexbox(flexible box layout)**는 요소를 한 방향(가로 또는 세로)으로 나열하고 간격과 정렬을 정하는 CSS 배치 방법이다.

부모 요소에 \`display: flex\`를 지정하면 자식 요소가 한 줄로 나열된다. 나열하는 방향을 **주축(main axis)**, 그와 직각인 방향을 **교차축(cross axis)**이라 한다. 부모의 \`flex-direction\`이 기본값 \`row\`이면 주축은 가로, 교차축은 세로다. \`column\`이면 주축은 세로, 교차축은 가로다.

자식의 위치와 간격도 부모에 지정한다. 표의 괄호 안은 주축이 가로일 때의 결과이고, ‘기본’은 지정하지 않았을 때의 동작이다.

| 부모의 속성 | 정하는 것 | 자주 쓰는 값 |
| --- | --- | --- |
| \`justify-content\` | 주축에서의 위치 | \`flex-start\`(기본. 왼쪽부터 놓는다), \`center\`(가운데에 모은다), \`space-between\`(양 끝에 놓고 사이를 똑같이 벌린다) |
| \`align-items\` | 교차축에서의 위치 | \`stretch\`(기본. 높이를 늘려 맞춘다), \`center\`(가운데에 맞춘다), \`flex-start\`(위쪽에 맞춘다) |
| \`gap\` | 자식 사이의 간격 | \`12px\` |
| \`flex-wrap\` | 너비가 모자랄 때의 줄 | \`nowrap\`(기본. 한 줄에 둔다), \`wrap\`(다음 줄에 이어 놓는다) |

다음 코드는 상점의 메뉴 막대를 만든다. \`margin-left: auto\`는 남는 너비를 모두 왼쪽 바깥 여백으로 쓰라는 선언이다. 로그인 버튼만 오른쪽 끝에 놓이는지 확인한다.

\`\`\`html-run
<style>
  .bar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background: whitesmoke;
  }
  /* 남는 너비가 모두 왼쪽 여백이 된다 */
  .bar .login { margin-left: auto; }
</style>

<div class="bar">
  <strong>예제 상점</strong>
  <a href="#new">새 상품</a>
  <a href="#sale">할인</a>
  <button class="login">로그인</button>
</div>
\`\`\`

\`display: flex\`에 따라 \`.bar\`의 자식 네 개가 가로로 나열된다. \`align-items: center\`는 높이가 다른 텍스트와 버튼을 세로 방향의 가운데에 맞춘다. 남는 너비는 모두 버튼의 왼쪽 여백이 되므로 버튼이 오른쪽 끝에 놓인다.

\`margin-left: auto\`를 지우고 \`.bar\`에 \`justify-content: space-between\`을 지정하면 결과가 달라진다. 남는 너비가 자식 사이의 세 곳에 똑같이 나뉘어 두 링크의 간격도 벌어진다.

### 남는 너비를 나누는 flex

자식의 너비를 모두 더하면 부모보다 좁거나 넓을 때가 많다. 자식을 얼마나 늘리거나 줄일지는 자식에 지정하는 세 속성으로 정한다.

- **\`flex-basis\`**: 늘리거나 줄이기 전의 기준 너비다. 기본값 \`auto\`는 \`width\`에 지정한 값이고, \`width\`가 없으면 내용의 너비다.
- **\`flex-grow\`**: 너비가 남을 때 늘어나는 비율이다. 기본값 0이면 늘어나지 않는다.
- **\`flex-shrink\`**: 너비가 모자랄 때 줄어드는 비율이다. 기본값 1이면 다른 자식과 함께 줄어든다.

\`flex\`는 세 값을 \`flex-grow\`, \`flex-shrink\`, \`flex-basis\`의 순서로 한 번에 지정하는 속성이다. 수를 하나만 지정한 \`flex: 1\`은 \`flex: 1 1 0\`과 같아서 기준 너비가 0이다.

내용의 너비가 80, 120, 160 px인 자식 셋을 너비 480 px인 부모에 \`gap: 16px\`로 놓는다. 간격은 두 곳이므로 $16 \times 2 = 32$ px이고, 내용의 너비는 모두 $80 + 120 + 160 = 360$ px이다. 따라서 남는 너비는 $480 - 32 - 360 = 88$ px이다. 세 자식에 같은 값을 지정하면 너비는 다음과 같이 정해진다.

| 자식에 지정한 값 | 계산 | 세 자식의 너비 |
| --- | --- | --- |
| 없음(\`0 1 auto\`) | 늘어나지 않으므로 88 px이 빈 공간으로 남는다 | 80, 120, 160 px |
| \`flex: 1 1 auto\` | 88 px을 셋으로 나누어 약 29.3 px씩 더한다 | 약 109.3, 149.3, 189.3 px |
| \`flex: 1\` | 기준 너비가 0이므로 $480 - 32 = 448$ px을 셋으로 나눈다 | 모두 약 149.3 px |

\`flex: 1\`에서는 셋째 자식이 내용의 너비 160 px보다 좁아지므로 텍스트의 줄이 바뀐다.

\`flex-grow\`의 값이 서로 다르면 그 비율로 나눈다. 1, 1, 2이면 88 px을 22, 22, 44 px로 나누어 더한다.

:::warn 흔한 오해: flex: 1은 남는 너비를 똑같이 나눈다는 뜻이다
\`flex: 1\`은 기준 너비가 0이므로 남는 너비가 아니라 간격을 뺀 **너비 전체**를 나눈다. 그래서 내용의 길이가 달라도 자식의 너비가 같아진다. 내용의 너비를 유지하면서 남는 너비만 나누려면 \`flex: 1 1 auto\`를 지정한다.
:::

너비가 모자랄 때 \`flex-shrink\`가 모두 1이면 기준 너비에 비례해 줄어든다. 기준 너비가 100 px과 300 px인 두 자식에서 40 px이 모자라면 10 px과 30 px이 줄어든다.

다만 자식은 줄을 바꿀 수 없는 가장 긴 문자열보다 좁아지지 않는다. 공백이 없는 긴 URL이 있으면 자식이 줄어들지 않아 옆의 요소가 부모 밖으로 밀려난다. 이때 그 자식의 최소 너비를 \`min-width: 0\`으로 지정하면 이 제한이 없어진다.

### 행과 열에 배치하는 Grid

상품 목록처럼 여러 줄에 놓이는 요소는 위아래의 위치도 맞아야 한다. Flexbox의 \`wrap\`은 줄마다 너비를 따로 계산하므로 위아래가 맞지 않을 수 있다.

**Grid(grid layout)**는 요소를 행과 열로 나눈 셀에 배치하는 CSS 배치 방법이다. **행(row)**은 가로 줄, **열(column)**은 세로 줄, **셀(cell)**은 행과 열이 만나는 칸이다. 부모에 \`display: grid\`를 지정하면 자식이 첫 행의 왼쪽 셀부터 차례로 놓인다.

열의 너비는 부모의 \`grid-template-columns\`에 차례로 지정한다. 단위 **fr(fraction)**은 정해진 너비와 간격을 뺀 나머지를 나누는 비율이다. \`1fr 2fr\`이면 나머지를 1 대 2로 나눈다. 자주 쓰는 값은 다음과 같다.

| 값 | 뜻 |
| --- | --- |
| \`120px 1fr\` | 첫째 열은 120 px, 둘째 열은 나머지 전부다 |
| \`repeat(3, 1fr)\` | \`1fr 1fr 1fr\`과 같다. 너비가 같은 열이 세 개다 |
| \`minmax(90px, 1fr)\` | 열의 너비가 최소 90 px, 최대 \`1fr\`이다 |
| \`repeat(auto-fill, …)\` | 부모의 너비에 들어가는 수만큼 열을 만든다 |

다음 코드의 \`.page\`는 사이드바와 본문을 두 열로 나누고, \`.cards\`는 본문 안에 카드를 배치한다. **사이드바(sidebar)**는 본문 옆의 보조 영역이며 시맨틱 태그 \`<aside>\`로 표시한다. \`.page > *\`는 \`.page\`의 모든 자식을 선택한다. 카드가 한 행에 몇 개 놓이는지 확인한다.

\`\`\`html-run
<style>
  .page {
    display: grid;
    /* 사이드바는 120px, 본문은 나머지 */
    grid-template-columns: 120px 1fr;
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
  <aside>사이드바</aside>
  <main class="cards">
    <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div>
  </main>
</div>
\`\`\`

\`.cards\`는 90 px보다 좁아지지 않는 열을 들어가는 수만큼 만들고, 남는 너비를 모든 열에 똑같이 나눈다. 열의 수는 계산할 수 있다. 안쪽 여백을 뺀 부모의 너비를 $W$, 열의 최소 너비를 $m$, 간격을 $g$라 한다.

간격은 열보다 하나 적으므로 $W$에 $g$를 하나 더하면 열과 간격의 수가 같아진다. 그래서 $W + g$를 $m + g$로 나누고 소수점 아래를 버린다. 식의 $\lfloor x \rfloor$는 $x$의 소수점 아래를 버린 정수다.

\`\`\`math
\text{열의 수} = \left\lfloor \frac{W + g}{m + g} \right\rfloor
\`\`\`

$W = 640$, $m = 160$, $g = 16$이면 $656 / 176 = 3.7\ldots$이므로 세 열이다. 한 열은 간격 두 개를 뺀 나머지를 셋으로 나눈 $(640 - 32) / 3 \approx 202.7$ px이다. 부모의 너비가 바뀌면 열의 수도 자동으로 바뀐다.

### 배치 방법 선택하기

- 내용의 너비에 맞추어 **한 줄**로 나열하려면 Flexbox를 쓴다. 메뉴, 나란한 버튼, 아이콘과 텍스트가 그 예다.
- **행과 열**을 모두 맞추려면 Grid를 쓴다. 카드 목록과 사이드바가 있는 페이지가 그 예다.
- 요소 하나를 부모의 가운데에 놓으려면 부모에 \`display: grid\`와 \`place-items: center\`를 지정한다. \`place-items\`는 셀 안에서 자식의 가로와 세로 위치를 함께 정한다.

두 방법은 함께 쓸 수 있다. 페이지 전체는 Grid로 나누고, 그 안의 메뉴는 Flexbox로 나열한다. 좁은 화면에 맞추는 방법은 [[lesson:css-responsive]]에서 다룬다.
`,
  experiment: {
    title: "flex가 너비를 나누는 방법",
    diagram: "web-flexbox",
    instructions: md`
1. 컨테이너는 \`display: flex\`를 지정한 부모 요소입니다. 컨테이너의 너비 480 px, gap 16 px에서 \`flex 없음\`, \`flex: 1 1 auto\`, \`flex: 1\`을 차례로 선택하고 세 요소의 너비를 기록하십시오. 본문의 표와 비교하십시오.
2. \`flex: 1 1 auto\`를 선택한 상태에서 컨테이너의 너비를 300 px로 줄이십시오. 모자란 너비를 계산하고, 어느 요소가 가장 많이 줄어드는지 확인하십시오.
3. \`B에만 flex: 1\`을 선택하고 컨테이너의 너비를 바꾸십시오. A와 C의 너비가 달라지지 않는 구간을 찾으십시오.
`,
    expected: md`
- \`flex 없음\`이면 80, 120, 160 px이고 88 px이 남는다. \`flex: 1 1 auto\`이면 세 요소가 약 29.3 px씩 늘어나고, \`flex: 1\`이면 모두 약 149.3 px이 된다.
- $300 - 32 - 360 = -92$이므로 92 px이 모자란다. 줄어드는 양은 기준 너비에 비례하므로 가장 넓은 C가 가장 많이 줄어든다. 그 양은 $92 \times 160 / 360 \approx 40.9$ px이다.
- B의 기준 너비는 0이므로 A와 C, 간격에 필요한 너비는 $80 + 160 + 32 = 272$ px이다. 컨테이너가 280 px 이상이면 A는 80 px, C는 160 px을 유지하고 B의 너비만 바뀐다. 양 끝의 너비는 유지하고 가운데만 늘리는 메뉴 막대에 쓰는 방법이다. 이 실험은 줄을 바꿀 수 없는 문자열의 너비를 계산하지 않는다. 실제 화면에서는 B가 그 너비보다 좁아지지 않으므로, 컨테이너가 좁으면 A와 C도 줄어들 수 있다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "상품 목록의 부모 요소에 `display: grid`와 `gap: 20px`을 지정했다. 열은 `grid-template-columns: repeat(auto-fill, minmax(200px, 1fr))`로 정했다. 부모의 너비가 900 px일 때와 600 px일 때, 열의 수와 한 열의 너비를 각각 계산하라. 그리고 부모의 너비와 열의 수가 어떤 관계인지 쓰라.",
      answer: md`
부모의 너비가 900 px이면 $(900 + 20) / (200 + 20) = 4.18\ldots$이므로 네 열이다. 간격은 세 곳이므로 한 열의 너비는 $(900 - 3 \times 20) / 4 = 210$ px이다.

600 px이면 $(600 + 20) / (200 + 20) = 2.8\ldots$이므로 두 열이다. 간격은 한 곳이므로 한 열의 너비는 $(600 - 20) / 2 = 290$ px이다.

부모의 너비가 바뀌면 브라우저가 열의 수를 다시 계산한다. 따라서 CSS를 고치지 않아도 부모가 좁아지면 열의 수가 자동으로 줄어든다.
`,
      keyPoints: [
        "900 px일 때 네 열, 한 열의 너비 210 px을 구했다.",
        "600 px일 때 두 열, 한 열의 너비 290 px을 구했다.",
        "부모의 너비에 따라 열의 수가 자동으로 바뀐다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "부모에 `display: flex`와 `flex-direction: column`을 지정했다. 자식을 가로 방향의 가운데에 놓으려면 부모에 어떤 선언을 추가해야 하는가?",
      choices: ["`justify-content: center`", "`align-items: center`", "`flex-wrap: wrap`", "`text-align: justify`"],
      answer: 1,
      explanation: "`column`이면 주축이 세로이므로 가로는 교차축이다. 교차축의 위치는 `align-items`로 정하므로 `align-items: center`가 맞다. `justify-content: center`는 주축인 세로 방향의 가운데에 놓는다. `flex-wrap: wrap`은 한 줄에 들어가지 않는 자식을 다음 줄에 놓는다. `text-align: justify`는 요소 안에서 텍스트의 양 끝을 맞출 뿐 자식 요소의 위치를 바꾸지 않는다.",
    },
    {
      key: "c2",
      question: "너비가 500 px인 부모에 `display: flex`를 지정했고 `gap`은 없다. 내용의 너비가 100 px과 200 px인 두 자식에 모두 `flex: 1 1 auto`를 지정하면, 두 자식의 너비는 각각 얼마인가?",
      choices: ["250 px, 250 px", "100 px, 200 px", "167 px, 333 px", "200 px, 300 px"],
      answer: 3,
      explanation: "기준 너비가 내용의 너비이므로 남는 너비는 $500 - 100 - 200 = 200$ px이다. `flex-grow`가 똑같이 1이므로 100 px씩 더해 200 px, 300 px이 된다. 250 px씩 같아지는 것은 기준 너비가 0인 `flex: 1`을 지정했을 때다. 100 px, 200 px은 `flex`를 지정하지 않아 늘어나지 않은 너비다. 167 px, 333 px은 내용의 너비에 비례해 나눈 값인데, 남는 너비는 `flex-grow`의 비율로 나눈다.",
    },
    {
      key: "c3",
      question: "`display: flex`로 만든 메뉴 막대에 상점 이름, 링크 두 개, 로그인 버튼이 차례로 놓여 있다. 나머지 요소의 간격은 그대로 두고 로그인 버튼만 오른쪽 끝에 놓는 방법은?",
      choices: [
        "버튼에 `margin-left: auto`를 지정한다.",
        "부모에 `justify-content: space-between`을 지정한다.",
        "버튼에 `flex: 1`을 지정한다.",
        "부모에 `align-items: flex-end`를 지정한다.",
      ],
      answer: 0,
      explanation: "버튼의 왼쪽 여백을 `auto`로 지정하면 남는 너비가 모두 그 여백이 되므로, 버튼만 오른쪽 끝에 놓인다. `justify-content: space-between`은 모든 자식 사이의 간격을 벌린다. 버튼에 `flex: 1`을 지정하면 버튼 자체가 넓어진다. `align-items: flex-end`는 교차축인 세로 방향의 위치만 바꾼다.",
    },
    {
      key: "c4",
      question: "카드 여섯 장을 화면의 너비에 따라 2~4열로 배치하려고 한다. 여러 줄에 놓여도 위아래 카드의 열이 맞아야 한다. 알맞은 방법은?",
      choices: [
        "카드마다 `float: left`를 지정한다.",
        "부모에 `display: flex`만 지정한다.",
        "부모에 `display: grid`를 지정하고, 열을 `repeat(auto-fill, minmax(…, 1fr))`로 정한다.",
        "카드마다 `left`와 `top` 속성으로 좌표를 지정한다.",
      ],
      answer: 2,
      explanation: "Grid는 열의 위치를 먼저 정하고 카드를 셀에 배치하므로 여러 줄에서도 열이 맞는다. `auto-fill`은 부모의 너비에 들어가는 열의 수를 계산한다. `float: left`는 요소를 왼쪽에 붙이고 뒤의 내용을 그 옆에 놓는 속성이며, 열을 만들지 않는다. `display: flex`만 지정하면 여섯 장이 모두 한 줄에 놓인다. 좌표를 직접 지정하면 화면의 너비가 바뀔 때마다 다시 계산해야 한다.",
    },
    {
      key: "c5",
      question: "`display: flex`를 지정한 부모에 텍스트 요소와 버튼이 나란히 있다. 텍스트 요소에 공백이 없는 긴 URL이 있어서 버튼이 화면 밖으로 밀려났다. 텍스트 요소에 가장 먼저 지정할 선언은?",
      choices: ["`flex-grow: 2`", "`min-width: 0`", "`width: 100%`", "`margin-right: auto`"],
      answer: 1,
      explanation: "Flexbox의 자식은 기본적으로 줄을 바꿀 수 없는 가장 긴 문자열보다 좁아지지 않는다. `min-width: 0`을 지정하면 이 제한이 없어져 텍스트 요소가 줄어들고, 버튼이 화면 안에 놓인다. 그다음 `overflow-wrap: anywhere`로 URL의 중간에서 줄을 바꾸거나 `overflow: hidden`으로 넘친 부분을 숨긴다. `flex-grow: 2`는 너비가 남을 때만 작용한다. `width: 100%`는 기준 너비를 부모 전체로 넓히고, `margin-right: auto`는 남는 너비를 여백으로 쓸 뿐 요소를 좁히지 않는다.",
    },
  ],
  references: [
    { title: "MDN · flexbox의 기본 개념", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox", note: "주축과 교차축, flex 속성의 설명" },
    { title: "MDN · 그리드 레이아웃의 기본 개념", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_grid_layout/Basic_concepts_of_grid_layout", note: "열과 행, fr, minmax의 설명" },
    { title: "CSS Flexible Box Layout · Resolving Flexible Lengths", url: "https://www.w3.org/TR/css-flexbox-1/#resolve-flexible-lengths", note: "남는 너비를 나누는 계산의 정확한 순서 (영문)" },
  ],
});
