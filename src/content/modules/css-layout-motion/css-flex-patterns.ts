import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-flex-patterns";

export default defineLesson({
  id: "css-flex-patterns",
  title: "Flexbox로 만드는 부품",
  tier: "core",
  requires: ["css-flex-grid", "css-flow-sizing"],
  goal: "줄바꿈하는 목록, 사진과 글이 나란한 줄, 아래가 맞춰진 카드를 만들고, 내용이 길어질 때 어느 요소가 줄어들지 정한다.",
  why: "짧은 글로 만들 때는 멀쩡하던 배치가 긴 이름 하나에 무너진다. 어떤 요소가 줄어들고 어떤 요소가 버틸지 정해 두면 어떤 글이 들어와도 모양이 유지된다.",
  body: md`
### 넘치면 다음 줄로 넘기기

\`flex-wrap: wrap\`을 주면 자식의 기준 너비를 더해 부모를 넘기 직전까지 한 줄에 놓고, 나머지를 다음 줄로 넘긴다.

\`\`\`css
.cards      { display: flex; flex-wrap: wrap; gap: 20px; }
.cards > *  { flex: 1 1 200px; }   /* 기준은 200px, 남으면 늘어난다 */
\`\`\`

부모가 700 px이고 자식이 다섯이면 $3 \times 200 + 2 \times 20 = 640$ px까지 들어가므로 첫 줄에 셋, 둘째 줄에 둘이 놓인다. **남는 너비는 줄마다 따로** 나눈다.

| 줄 | 남는 너비 | 한 칸의 너비 |
| --- | --- | --- |
| 첫 줄(3개) | $700 - 640 = 60$ | $200 + 20 = 220$ px |
| 둘째 줄(2개) | $700 - 420 = 280$ | $200 + 140 = 340$ px |

마지막 줄의 칸만 넓어진다. 모든 칸의 폭이 같아야 하는 상품 목록에는 Grid를 쓴다. 태그나 버튼처럼 폭이 제각각이어도 되는 것에는 Flexbox가 알맞다.

### 버틸 것과 줄어들 것 정하기

사진 옆에 글이 있는 줄은 댓글, 알림, 검색 결과에 모두 쓰인다. 사진은 크기를 지키고 글이 남는 너비를 써야 한다.

\`\`\`html-run
<style>
  .row   {
    display: flex; gap: 10px; width: 240px;
    padding: 8px; margin-bottom: 8px; background: whitesmoke;
  }
  .photo { width: 50px; height: 50px; background: lightsteelblue; }
  .name  { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin: 0; }

  .good .photo { flex: none; }              /* 늘지도 줄지도 않는다 */
  .good .text  { flex: 1; min-width: 0; }   /* 남는 너비를 쓰고, 글보다 좁아질 수 있다 */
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

첫 줄은 사진이 거의 사라지고 글이 상자 밖으로 나간다. Flexbox의 자식은 기본으로 **내용의 최소 너비**보다 좁아지지 않는다(\`min-width: auto\`). 줄을 바꾸지 않는 글의 최소 너비는 글 전체이므로 글이 버티고 사진만 줄어든다. \`min-width: 0\`이 그 한계를 없앤다.

| 적는 값 | 뜻 | 쓰는 곳 |
| --- | --- | --- |
| \`flex: none\` | \`0 0 auto\`. 늘지도 줄지도 않는다 | 아이콘, 사진, 버튼 |
| \`flex: 1; min-width: 0\` | 남는 너비를 모두 쓰고 얼마든지 줄어든다 | 글, 검색 칸 |

\`<input>\`에도 기본 너비가 있어 좁은 화면에서 줄어들지 않는다. 검색 칸에도 \`min-width: 0\`을 준다.

### 아래가 맞춰진 카드

한 줄에 놓인 자식의 높이는 기본값 \`align-items: stretch\` 때문에 가장 높은 것에 맞춰진다. 카드의 높이는 같아지지만 안의 버튼은 설명의 길이에 따라 제각각이다. 카드도 세로 방향의 Flexbox로 만들고 버튼 위의 여백에 남는 높이를 준다.

\`\`\`css
.card        { display: flex; flex-direction: column; }
.card button { margin-block-start: auto; }   /* 남는 높이를 위쪽 여백이 모두 쓴다 */
\`\`\`

글자 크기가 다른 가격과 단위를 나란히 놓을 때는 \`align-items: baseline\`으로 글자의 밑선을 맞춘다. 하나만 다르게 맞추려면 그 자식에 \`align-self\`를 적는다.

### 보이는 순서와 읽는 순서

\`order\`와 \`flex-direction: row-reverse\`는 **그려지는 자리만** 바꾼다.

:::warn 흔한 오해: order를 바꾸면 Tab으로 이동하는 순서도 바뀐다
초점의 이동과 낭독기의 읽기는 HTML에 적힌 순서를 따른다. 화면에서 왼쪽부터 "이전, 다음"인데 HTML이 반대면 Tab을 누를 때 초점이 거꾸로 움직인다. 순서에 뜻이 있으면 HTML의 순서를 바꾼다. \`order\`는 사진과 글의 좌우를 바꾸는 것처럼 읽는 데 지장이 없는 곳에만 쓴다.
:::
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`display: flex`인 줄에 40 px 아이콘과 긴 파일 이름이 있다. 이름이 길면 아이콘이 찌그러지고, 이름에 `text-overflow: ellipsis`를 주어도 `…`이 나오지 않는다. 까닭과 고치는 방법을 쓰라.",
      answer: md`
Flexbox의 자식은 기본값 \`min-width: auto\` 때문에 내용의 최소 너비보다 좁아지지 않는다. 줄을 바꾸지 않는 파일 이름의 최소 너비는 이름 전체라 이름은 줄지 않고, \`flex-shrink\`가 1인 아이콘이 대신 줄어든다. 이름의 상자가 글을 다 담고 있으므로 넘친 것이 없어 \`…\`도 나오지 않는다.

아이콘에는 \`flex: none\`을 주어 크기를 지키고, 이름에는 \`flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis\`를 준다.
`,
      keyPoints: [
        "자식이 내용의 최소 너비보다 좁아지지 않는다고 썼다.",
        "아이콘에 `flex: none`을 준다고 썼다.",
        "이름에 `min-width: 0`을 준다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "부모가 460 px, `gap: 20px`이고 자식 다섯이 모두 `flex: 1 1 140px`이다. `flex-wrap: wrap`일 때 둘째 줄의 자식 하나의 너비는?",
      choices: ["140 px", "220 px", "$146.7$ px", "460 px"],
      answer: 1,
      explanation: "한 줄에 $3 \\times 140 + 2 \\times 20 = 460$이라 셋이 들어가고 둘째 줄에 둘이 남는다. $(460 - 20) / 2 = 220$ px이다. 남는 너비를 줄마다 따로 나누므로 첫 줄의 140 px과 다르다.",
    },
    {
      key: "c2",
      question: "검색 칸과 버튼을 한 줄에 놓았더니 폭 260 px 화면에서 버튼이 화면 밖으로 나간다. 검색 칸에는 `flex: 1`이 있다. 더할 선언은?",
      choices: ["검색 칸에 `min-width: 0`", "버튼에 `flex: 1`", "검색 칸에 `flex: none`", "부모에 `align-items: center`"],
      answer: 0,
      explanation: "입력 칸은 기본 너비보다 좁아지지 않아 버튼을 밀어낸다. `min-width: 0`이 그 한계를 없앤다. 검색 칸에 `flex: none`을 주면 더 줄어들지 않는다.",
    },
    {
      key: "c3",
      question: "세로 방향 Flexbox인 카드에서 버튼을 언제나 아래에 붙이는 선언은?",
      choices: ["버튼에 `align-self: end`", "카드에 `align-items: end`", "카드에 `flex-wrap: wrap`", "버튼에 `margin-block-start: auto`"],
      answer: 3,
      explanation: "세로 방향에서는 주축이 세로다. 남는 높이를 버튼 위의 여백이 모두 가져가 버튼이 아래로 밀린다. `align-self`와 `align-items`는 교차축인 가로의 자리를 정한다.",
    },
    {
      key: "c4",
      question: "`flex: none`과 같은 것은?",
      choices: ["`flex: 1 1 0`", "`flex: 0 1 auto`", "`flex: 0 0 auto`", "`display: none`"],
      answer: 2,
      explanation: "늘어나지 않고(0) 줄어들지도 않으며(0) 기준은 제 너비(`auto`)다. `0 1 auto`는 아무것도 적지 않은 기본값이라 자리가 모자라면 줄어든다.",
    },
    {
      key: "c5",
      question: "`flex-direction: row-reverse`로 버튼 셋의 좌우를 뒤집었다. Tab을 누르면 초점은 어떤 순서로 움직이는가?",
      choices: ["화면의 왼쪽부터", "HTML에 적힌 순서대로. 화면에서는 오른쪽부터", "가운데 버튼부터", "초점을 받지 못한다."],
      answer: 1,
      explanation: "배치는 그려지는 자리만 바꾸고 초점은 HTML의 순서를 따른다. 화면과 어긋나므로 순서가 중요하면 HTML을 고친다.",
    },
  ],
  references: [
    { title: "MDN · 플렉스 항목의 비율 조절하기", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Controlling_flex_item_ratios", note: "min-content와 줄어드는 계산 (영문)" },
    { title: "MDN · 플렉스 항목 순서 바꾸기", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Ordering_items", note: "order와 접근성 (영문)" },
    { title: "MDN · Flexbox", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Flexbox", note: "기본 속성 다시 보기" },
  ],
});
