import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-flex-patterns";

export default defineLesson({
  id: "css-flex-patterns",
  title: "Flexbox로 만드는 부품",
  tier: "core",
  requires: ["css-flex-grid", "css-flow-sizing"],
  goal: "한 줄에 들어가지 않는 자식을 다음 줄로 넘기는 목록, 사진과 텍스트가 나란한 줄, 버튼의 위치가 맞는 카드를 Flexbox로 만든다. 내용이 길어질 때 어느 요소가 줄어들지 지정한다.",
  why: "짧은 이름으로 확인할 때는 문제가 없던 댓글 목록도 긴 이름이 하나 들어오면 사진이 사라지거나 텍스트가 화면 밖으로 나갈 수 있다. 공간이 부족할 때 줄어들 요소와 크기를 유지할 요소를 미리 정해 두면 내용의 길이가 달라져도 배치가 유지된다.",
  body: md`
### 한 줄에 들어가지 않으면 다음 줄로 넘기기

상품 카드 다섯 장의 부모에 \`display: flex\`만 지정하면 화면이 좁아도 카드가 모두 한 줄에 놓인다. 카드는 계속 줄어들고, 더 줄어들 수 없으면 부모 밖으로 넘친다. **줄바꿈(flex-wrap)**은 한 줄에 들어가지 않는 자식을 다음 줄에 배치하는 설정이다. 부모에 \`flex-wrap: wrap\`을 지정한다.

아래 코드에서 \`.cards > *\`는 \`.cards\`의 바로 아래 자식을 모두 선택한다. \`flex: 1 1 200px\`의 세 값은 차례로 늘어나는 비율, 줄어드는 비율, 기준 너비다. **기준 너비(flex-basis)**는 늘어나거나 줄어들기 전의 너비다.

\`\`\`css
.cards      { display: flex; flex-wrap: wrap; gap: 20px; }
.cards > *  { flex: 1 1 200px; }   /* 기준 너비는 200px이고, 남는 너비가 있으면 늘어난다 */
\`\`\`

부모의 너비가 700 px이고 자식이 다섯이면 브라우저는 다음 순서로 배치한다.

1. 한 줄에 놓을 개수를 정한다. 기준 너비와 간격의 합이 부모의 너비를 넘지 않아야 한다. 자식이 셋이면 $3 \times 200 + 2 \times 20 = 640$ px이라 들어간다. 넷이면 $4 \times 200 + 3 \times 20 = 860$ px이라 들어가지 않는다.
2. 첫 줄에 셋, 둘째 줄에 나머지 둘을 놓는다.
3. 줄마다 남는 너비를 구해 그 줄의 자식에 똑같이 할당한다. 늘어나는 비율이 모두 1이기 때문이다.

아래 표는 3번의 계산을 줄별로 정리한 것이다.

| 줄 | 기준 너비와 간격의 합 | 남는 너비 | 자식 하나의 너비 |
| --- | --- | --- | --- |
| 첫 줄(3개) | $640$ px | $700 - 640 = 60$ px | $200 + 60 / 3 = 220$ px |
| 둘째 줄(2개) | $2 \times 200 + 20 = 420$ px | $700 - 420 = 280$ px | $200 + 280 / 2 = 340$ px |

**남는 너비는 줄마다 따로** 나눈다. 그래서 자식의 수가 적은 마지막 줄에서는 자식이 더 넓어진다. 모든 카드의 너비가 같아야 하는 상품 목록에는 Grid를 쓴다. 여러 개의 버튼이나 \`#여행\`, \`#사진\` 같은 주제어 목록처럼 너비가 서로 달라도 되는 곳에는 Flexbox가 알맞다.

### 크기를 유지할 요소와 줄어들 요소 정하기

댓글, 알림, 검색 결과의 한 줄에는 사진과 텍스트가 나란히 있는 경우가 많다. 이때 사진은 크기를 유지하고 텍스트는 남는 너비를 써야 한다. 그러나 \`display: flex\`만 지정하면 텍스트가 길 때 사진이 줄어든다.

아래 코드는 같은 내용을 두 번 배치한다. 첫 줄에는 \`display: flex\`만 지정했고, 둘째 줄에는 \`.good\`으로 시작하는 두 규칙을 추가했다. 두 줄에서 사진의 너비와 이름의 오른쪽 끝을 비교한다.

\`.name\`의 선언 셋은 긴 텍스트를 한 줄로 줄이는 방법이다. \`white-space: nowrap\`은 줄을 바꾸지 않게 하고, \`overflow: hidden\`은 넘친 부분을 숨긴다. \`text-overflow: ellipsis\`는 숨긴 부분 앞에 \`…\`을 표시한다.

\`\`\`html-run
<style>
  .row   {
    display: flex; gap: 10px; width: 240px;
    padding: 8px; margin-bottom: 8px; background: whitesmoke;
  }
  .photo { width: 50px; height: 50px; background: lightsteelblue; }
  .name  { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin: 0; }

  .good .photo { flex: none; }              /* 늘어나지도 줄어들지도 않는다 */
  .good .text  { flex: 1; min-width: 0; }   /* 남는 너비를 쓰고, 내용보다 좁아질 수 있다 */
</style>

<div class="row">
  <div class="photo"></div>
  <div class="text"><p class="name">이름이 아주 길어서 한 줄에 다 들어가지 않는 사람</p></div>
</div>
<div class="row good">
  <div class="photo"></div>
  <div class="text"><p class="name">이름이 아주 길어서 한 줄에 다 들어가지 않는 사람</p></div>
</div>
\`\`\`

첫 줄에서는 사진이 보이지 않고 이름이 회색 배경 밖으로 나간다. 이유는 다음과 같다.

1. Flexbox의 자식은 \`min-width\`의 초깃값이 \`auto\`다. 이 값이면 자식은 **내용의 최소 너비**보다 좁아지지 않는다. 내용의 최소 너비는 줄을 바꿀 수 있는 곳에서 모두 줄을 바꾸었을 때의 너비이며, \`min-content\`와 같다.
2. \`.name\`은 줄을 바꾸지 않으므로 이름 전체의 너비가 \`.text\`의 최소 너비가 된다. 그래서 \`.text\`는 줄어들지 않는다.
3. \`.photo\`는 내용이 없어 최소 너비가 0이다. 모자라는 너비가 50 px보다 크므로 \`.photo\`는 너비가 0이 될 때까지 줄어든다.

둘째 줄에서는 \`flex: none\`이 사진의 너비를 50 px로 유지한다. \`min-width: 0\`은 \`.text\`의 최소 너비를 0으로 바꾼다. \`.text\`가 이름보다 좁아질 수 있으므로 넘친 부분이 숨겨지고 \`…\`이 표시된다.

두 선언의 뜻과 쓰는 곳을 비교하면 다음과 같다.

| 선언 | 뜻 | 쓰는 곳 |
| --- | --- | --- |
| \`flex: none\` | \`flex: 0 0 auto\`와 같다. 늘어나지도 줄어들지도 않는다 | 아이콘, 사진, 버튼 |
| \`flex: 1; min-width: 0\` | 남는 너비를 모두 쓰고, 내용보다 좁아질 수 있다 | 텍스트, 검색어 입력 칸 |

\`flex: 0 0 auto\`에서 셋째 값 \`auto\`는 요소의 \`width\`를 기준 너비로 쓰고, \`width\`를 지정하지 않았으면 내용의 너비를 쓴다는 뜻이다.

\`<input>\`에도 브라우저가 정한 기본 너비가 있다. \`flex: 1\`만 지정하면 좁은 화면에서 이 너비보다 줄어들지 않으므로 검색어 입력 칸에도 \`min-width: 0\`을 함께 지정한다.

### 버튼의 위치가 맞는 카드

상품 카드를 가로로 배치하면 설명의 길이가 달라도 "담기" 버튼은 같은 높이에 있어야 비교하기 쉽다. 카드의 높이는 이미 같다. \`align-items\`의 기본 동작인 \`stretch\`가 한 줄에 놓인 자식의 높이를 가장 높은 자식에 맞추기 때문이다. 그러나 버튼은 설명 바로 아래에 놓이므로 설명이 짧은 카드에서는 더 위에 있다.

카드 안에도 세로 방향의 Flexbox를 적용하고, 남는 높이를 모두 버튼의 위쪽 바깥 여백으로 만들면 버튼이 카드의 아래쪽 끝에 놓인다. 아래 코드의 \`margin-block-start\`는 요소가 위에서 아래로 쌓이는 방향의 시작 쪽 바깥 여백이다. 한국어 페이지에서는 \`margin-top\`과 같다. Flexbox 자식의 바깥 여백이 \`auto\`이면 그 방향으로 남는 공간이 모두 여백이 된다.

\`\`\`css
.card        { display: flex; flex-direction: column; }
.card button { margin-block-start: auto; }   /* 남는 높이가 모두 버튼의 위쪽 여백이 된다 */
\`\`\`

예를 들어 카드의 안쪽 높이가 200 px이고 이름, 설명, 버튼의 높이가 차례로 24 px, 72 px, 30 px이라고 하자. 남는 높이는 $200 - (24 + 72 + 30) = 74$ px이고, 이 값이 버튼의 위쪽 여백이 된다. 설명이 24 px인 카드에서는 여백이 122 px이 된다. 두 카드 모두 버튼의 아래쪽이 카드의 안쪽 끝에 닿으므로 버튼의 위치가 같다.

교차축의 정렬에는 다음 두 가지도 자주 쓴다.

- \`align-items: baseline\`: 자식의 기준선을 맞춘다. **기준선(baseline)**은 한 줄에 있는 문자들의 아래쪽을 맞추는 선이다. 글자 크기가 다른 가격과 단위를 나란히 놓을 때 쓴다.
- \`align-self\`: 자식 하나의 정렬만 다르게 지정한다. \`align-items\`는 부모에, \`align-self\`는 해당 자식에 지정한다.

### 화면의 순서와 읽는 순서

Flexbox에서는 HTML을 고치지 않고도 화면에 놓이는 순서를 바꿀 수 있다.

- \`order\`: 자식에 지정하는 정수다. 값이 작은 자식부터 놓이고, 값이 같으면 HTML의 순서를 따른다. 초깃값은 0이다.
- \`flex-direction: row-reverse\`: 부모에 지정한다. 주축의 방향이 반대가 되어 첫 자식이 오른쪽 끝에 놓인다.

두 선언은 **화면에 놓이는 위치만** 바꾼다. 아래 표는 HTML에 "다음", "이전"의 순서로 작성한 버튼 두 개의 부모에 \`row-reverse\`를 지정한 결과다. 화면의 순서와 초점의 순서를 비교한다.

| 확인할 순서 | 첫째 | 둘째 |
| --- | --- | --- |
| HTML에 작성한 순서 | 다음 | 이전 |
| 화면의 왼쪽부터 | 이전 | 다음 |
| Tab 키를 눌렀을 때 초점의 순서 | 다음 | 이전 |

:::warn 흔한 오해: order를 바꾸면 Tab으로 이동하는 순서도 바뀐다
초점의 이동과 스크린 리더의 읽기는 HTML에 작성한 순서를 따른다. 위의 예에서는 Tab 키를 누를 때 초점이 화면의 오른쪽에서 왼쪽으로 이동한다. 순서에 의미가 있으면 HTML의 순서를 바꾼다. \`order\`는 사진과 설명의 좌우를 바꾸는 것처럼 어느 쪽을 먼저 읽어도 뜻이 같은 곳에만 쓴다.
:::
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "파일 목록의 한 줄에 `display: flex`를 지정했고 자식은 둘이다. 하나는 배경 이미지로 아이콘을 표시하는 너비 40 px의 빈 `<div>`다. 다른 하나는 파일 이름 `.name`이 들어 있는 `.text`다. `.name`에는 `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`를 지정했다. 그런데 이름이 길면 아이콘의 너비가 줄어들고 `…`도 나오지 않는다. 두 현상의 이유와 고치는 방법을 쓰라.",
      answer: md`
Flexbox의 자식은 \`min-width\`의 초깃값이 \`auto\`여서 내용의 최소 너비보다 좁아지지 않는다. \`.name\`은 줄을 바꾸지 않으므로 \`.text\`의 최소 너비는 파일 이름 전체의 너비다. 그래서 \`.text\`는 줄어들지 않고, 내용이 없는 아이콘이 줄어든다. \`.name\`도 이름 전체가 들어갈 만큼 넓다. 넘친 부분이 없으므로 \`…\`이 나오지 않는다.

아이콘에는 \`flex: none\`을 지정해 너비를 40 px로 유지한다. \`.text\`에는 \`flex: 1; min-width: 0\`을 지정해 이름보다 좁아질 수 있게 한다. 그러면 \`.name\`이 남는 너비에 맞게 좁아지고, 넘친 부분이 숨겨지면서 \`…\`이 표시된다.
`,
      keyPoints: [
        "Flexbox의 자식이 내용의 최소 너비보다 좁아지지 않는다고 썼다.",
        "아이콘에 `flex: none`을 지정한다고 썼다.",
        "이름이 들어 있는 `.text`에 `min-width: 0`을 지정한다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "너비가 460 px인 부모에 `display: flex; flex-wrap: wrap; gap: 20px`을 지정했다. 자식 다섯에는 모두 `flex: 1 1 140px`을 지정했다. 둘째 줄에 놓인 자식 하나의 너비는?",
      choices: ["140 px", "220 px", "$146.7$ px", "460 px"],
      answer: 1,
      explanation: "자식 셋의 기준 너비와 간격의 합이 $3 \\times 140 + 2 \\times 20 = 460$ px이므로 첫 줄에 셋, 둘째 줄에 둘이 놓인다. 둘째 줄에서는 간격 하나를 뺀 너비를 둘로 나누어 $(460 - 20) / 2 = 220$ px이다.\n\n140 px은 남는 너비가 없는 첫 줄의 값이다. 남는 너비는 줄마다 따로 나누므로 둘째 줄에는 맞지 않는다. 146.7 px은 둘째 줄의 너비 440 px을 둘이 아니라 셋으로 나눈 값이다. 460 px은 둘째 줄에 자식이 하나뿐일 때의 너비다.",
    },
    {
      key: "c2",
      question: "부모에 `display: flex`를 지정해 검색어 입력 칸(`<input>`)과 버튼을 한 줄에 놓았다. 입력 칸에는 `flex: 1`이 있다. 너비가 260 px인 화면에서 버튼이 화면 밖으로 나간다면 추가할 선언은?",
      choices: ["입력 칸에 `min-width: 0`", "버튼에 `flex: 1`", "입력 칸에 `flex: none`", "부모에 `align-items: center`"],
      answer: 0,
      explanation: "`<input>`에는 브라우저가 정한 기본 너비가 있고, `min-width`의 초깃값 `auto` 때문에 그보다 좁아지지 않는다. 그래서 버튼이 놓일 공간이 모자란다. 입력 칸에 `min-width: 0`을 지정하면 입력 칸이 더 줄어들어 버튼이 화면 안에 놓인다.\n\n버튼에 `flex: 1`을 지정해도 입력 칸의 최소 너비는 그대로다. 입력 칸에 `flex: none`을 지정하면 입력 칸이 전혀 줄어들지 않는다. `align-items: center`는 세로 위치만 정한다.",
    },
    {
      key: "c3",
      question: "카드에 `display: flex; flex-direction: column`을 지정했다. 카드의 높이가 내용보다 클 때 마지막 자식인 버튼을 항상 카드의 아래쪽 끝에 놓는 선언은?",
      choices: ["버튼에 `align-self: end`", "카드에 `align-items: end`", "카드에 `flex-wrap: wrap`", "버튼에 `margin-block-start: auto`"],
      answer: 3,
      explanation: "`flex-direction: column`이면 주축이 세로다. 버튼의 위쪽 바깥 여백을 `auto`로 지정하면 남는 높이가 모두 그 여백이 되어 버튼이 아래쪽 끝에 놓인다.\n\n`align-self`와 `align-items`는 교차축인 가로의 위치를 정하므로 버튼이 오른쪽으로 이동할 뿐이다. `flex-wrap: wrap`은 높이가 모자랄 때 자식을 다음 열로 넘기는 설정이라 버튼을 아래로 옮기지 않는다.",
    },
    {
      key: "c4",
      question: "`flex: none`과 뜻이 같은 선언은?",
      choices: ["`flex: 1 1 0`", "`flex: 0 1 auto`", "`flex: 0 0 auto`", "`display: none`"],
      answer: 2,
      explanation: "`flex: none`은 늘어나지 않고(0) 줄어들지도 않으며(0) 요소의 원래 너비(`auto`)를 기준으로 쓴다는 뜻이므로 `flex: 0 0 auto`와 같다.\n\n`flex: 1 1 0`은 늘어나기도 하고 줄어들기도 한다. `flex: 0 1 auto`는 아무것도 지정하지 않았을 때의 값이며, 둘째 값이 1이므로 공간이 모자라면 줄어든다. `display: none`은 요소를 화면에 표시하지 않는 선언이다.",
    },
    {
      key: "c5",
      question: "버튼 셋이 있는 부모에 `flex-direction: row-reverse`를 지정해 화면의 좌우 순서를 반대로 바꾸었다. Tab 키를 누르면 초점은 어떤 순서로 이동하는가?",
      choices: ["화면의 왼쪽부터", "HTML에 작성한 순서대로. 화면에서는 오른쪽부터", "가운데 버튼부터", "초점을 받지 못한다."],
      answer: 1,
      explanation: "`row-reverse`는 화면에 놓이는 위치만 바꾸고, 초점은 HTML에 작성한 순서로 이동한다. HTML의 첫 버튼이 화면의 오른쪽 끝에 있으므로 초점은 오른쪽부터 왼쪽으로 이동한다.\n\n화면의 왼쪽부터 이동한다고 생각하기 쉽지만 브라우저는 화면의 위치로 초점의 순서를 정하지 않는다. 가운데부터 시작하지도 않고, 버튼은 배치와 관계없이 초점을 받을 수 있다. 화면과 초점의 순서가 같아야 하면 HTML의 순서를 바꾼다.",
    },
  ],
  references: [
    { title: "MDN · 플렉스 항목의 비율 조절하기", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Controlling_flex_item_ratios", note: "flex의 세 값과 내용의 최소 너비(min-content) (영문)" },
    { title: "MDN · 플렉스 항목 순서 바꾸기", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Ordering_items", note: "order와 접근성 (영문)" },
    { title: "MDN · Flexbox", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Flexbox", note: "기본 속성 다시 보기" },
  ],
});
