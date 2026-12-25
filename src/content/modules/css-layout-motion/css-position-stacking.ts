import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-position-stacking";

export default defineLesson({
  id: "css-position-stacking",
  title: "자리 옮기기와 겹치는 순서",
  tier: "core",
  requires: ["css-flow-sizing", "css-states-pseudo"],
  goal: "position의 다섯 값이 무엇을 기준으로 움직이는지 구분하고, 겹친 요소의 순서를 쌓임 맥락으로 설명한다.",
  why: "메뉴에 `z-index: 9999`를 주어도 다른 상자에 가려지는 일이 있다. 숫자를 키우는 대신 어느 묶음끼리 비교되는지 찾아야 고칠 수 있다.",
  body: md`
### 다섯 가지 position

| 값 | 옮기는 기준 | 원래 자리 |
| --- | --- | --- |
| \`static\`(기본값) | 옮기지 않는다 | 차지한다 |
| \`relative\` | 원래 있던 자리 | 차지한다 |
| \`absolute\` | 가장 가까운 \`static\`이 아닌 조상 | 비운다 |
| \`fixed\` | 화면 | 비운다 |
| \`sticky\` | 스크롤되는 가장 가까운 조상 | 차지한다 |

\`top\`, \`right\`, \`bottom\`, \`left\`는 기준의 각 변에서 떨어진 거리다. \`inset: 0\`은 네 값을 모두 0으로 적는 것과 같다.

\`\`\`html-run
<style>
  .card {
    position: relative; width: 220px; height: 90px;
    padding: 10px; background: lightsteelblue;
  }
  .badge {
    position: absolute; top: 8px; right: 8px;
    padding: 2px 8px; background: crimson; color: white;
  }
</style>

<div class="card">
  <span class="badge">할인</span>
  머그컵
</div>
\`\`\`

\`.badge\`는 카드의 오른쪽 위에서 8 px 떨어진 자리에 놓이고, 비운 자리로 "머그컵"이 올라온다. \`.card\`에서 \`position: relative\`를 지우면 기준이 되는 조상이 없어 **페이지의** 오른쪽 위로 간다. \`relative\`는 옮기려는 목적보다 이렇게 기준을 만들려고 더 자주 쓴다.

기준은 조상의 테두리 안쪽 변이다. 안쪽 여백은 무시하므로 \`top: 0; right: 0\`이면 테두리에 바로 붙는다.

### sticky가 움직이지 않을 때

\`sticky\`는 평소에는 제자리에 있다가 스크롤로 사라지려 할 때 정한 거리에 머문다. 안 될 때는 차례로 확인한다.

1. \`top\` 같은 거리를 적었는가. 적지 않으면 머물 자리가 없다.
2. 조상에 \`overflow: hidden\`이나 \`auto\`가 있는가. 그 조상이 기준이 되는데, 그 안에서는 스크롤이 일어나지 않는다. 자르기만 하려면 \`overflow: clip\`을 쓴다.
3. 부모가 자신보다 긴가. **부모를 벗어나지 못하므로** 부모의 높이가 같으면 머물 여유가 없다.

### 겹치는 순서

\`position\`이 있는 요소는 없는 요소보다 위에 그려지고, 같은 조건이면 HTML에서 뒤에 있는 것이 위에 온다. \`z-index\`로 순서를 바꾼다. \`static\`인 요소에는 \`z-index\`가 듣지 않는다(Flexbox와 Grid의 자식은 예외다).

:::warn 흔한 오해: \`z-index\`가 가장 큰 요소가 맨 위에 온다
\`z-index\`는 **같은 쌓임 맥락 안에서만** 비교한다. 쌓임 맥락은 함께 겹쳐지는 한 묶음이고, 밖에서 볼 때는 묶음 전체가 순서 하나를 갖는다. 부모의 순서가 1이고 옆 상자가 2라면, 자식은 999여도 옆 상자보다 아래에 있다.
:::

다음이 있으면 그 요소가 새 쌓임 맥락을 만든다.

| 만드는 것 | 밖에서 비교되는 순서 |
| --- | --- |
| \`position\`과 \`z-index\` 숫자 | 그 숫자 |
| \`position: fixed\`나 \`sticky\` | 0 |
| 1보다 작은 \`opacity\`, \`transform\`, \`filter\` | 0 |
| \`isolation: isolate\` | 0. 묶음을 만드는 일만 한다 |

아래의 세 줄도 \`position\`과 \`z-index\`를 함께 적으면 그 숫자를 쓴다.

순서가 이상하면 숫자를 키우지 말고, 가려진 요소의 조상을 따라 올라가며 이 표에 있는 선언을 찾는다. 부품 하나의 내부 순서가 밖에 영향을 주지 않게 하려면 부품의 바깥에 \`isolation: isolate\`를 준다.

\`transform\`이 있는 조상은 쌓임 맥락뿐 아니라 \`fixed\`의 기준도 된다. 화면에 고정한 단추가 엉뚱한 자리에 있으면 이 경우를 의심한다.

### 언제나 맨 위에 와야 할 때

\`showModal()\`로 연 \`<dialog>\`와 \`popover\`는 페이지의 쌓임 맥락과 관계없는 **최상위 층**에 그려진다. 어떤 \`z-index\`보다 위에 있고 조상의 \`overflow: hidden\`에도 잘리지 않는다. [[lesson:html-disclosure-dialog]]에서 만든 대화 상자가 여기에 해당한다.
`,
  experiment: {
    title: "부모의 순서와 자식의 순서",
    diagram: "css-stacking",
    instructions: md`
1. 부모의 z-index를 \`auto\`, 불투명도를 1에 두고 자식의 z-index를 1, 10, 999로 바꾸며 맨 위에 보이는 상자를 기록하십시오. 옆 상자의 순서는 2입니다.
2. 자식을 999로 두고 부모의 z-index를 1로 바꾸십시오. 다음에는 3으로 바꾸십시오.
3. 부모의 z-index를 다시 \`auto\`로 두고 불투명도만 0.9로 바꾸십시오.
`,
    expected: md`
- 1이면 옆 상자가, 10과 999이면 자식이 맨 위에 온다. 부모가 쌓임 맥락을 만들지 않아 자식이 옆 상자와 직접 비교된다.
- 1이면 자식이 999여도 옆 상자가 맨 위에 온다. 부모가 묶음을 만들고 그 순서 1을 2와 비교하기 때문이다. 3으로 올리면 묶음 전체가 옆 상자 위로 온다.
- 불투명도만 바꾸어도 부모가 묶음을 만든다. 순서가 0이 되어 옆 상자가 맨 위에 온다. 흐려지는 효과를 넣은 뒤 메뉴가 가려지는 문제가 이렇게 생긴다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "머리말의 펼침 메뉴에 `z-index: 9999`를 주었는데 본문의 카드(`position: relative; z-index: 2`)에 가려진다. 머리말은 `position: sticky; top: 0; z-index: 1`이다. 까닭을 쌓임 맥락으로 설명하고 두 가지 고치는 방법을 쓰라.",
      answer: md`
머리말은 \`sticky\`이고 \`z-index\`도 있으므로 쌓임 맥락을 만든다. 메뉴의 9999는 머리말 안에서만 비교되고, 밖에서는 머리말 전체의 순서 1이 카드의 2와 비교되어 진다.

- 머리말의 \`z-index\`를 카드보다 큰 3으로 올린다. 메뉴의 숫자는 1이면 충분하다.
- 카드를 담은 \`main\`에 \`isolation: isolate\`를 준다. 카드의 2가 \`main\` 안에서만 쓰이고 \`main\`의 순서는 0이 되므로 순서 1인 머리말이 위에 온다.
`,
      keyPoints: [
        "머리말이 쌓임 맥락을 만든다고 썼다.",
        "밖에서는 머리말의 1과 카드의 2가 비교된다고 썼다.",
        "머리말의 순서를 올리거나 본문을 격리하는 방법을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "카드 안의 딱지에 `position: absolute; top: 0; right: 0`을 주었더니 페이지의 오른쪽 위로 갔다. 고치는 방법은?",
      choices: [
        "딱지에 `z-index: 1`을 준다.",
        "딱지를 `position: relative`로 바꾼다.",
        "카드에 `position: relative`를 준다.",
        "카드에 `overflow: hidden`을 준다.",
      ],
      answer: 2,
      explanation: "`absolute`는 `static`이 아닌 가장 가까운 조상을 기준으로 한다. 딱지를 `relative`로 바꾸면 원래 자리에서 조금 움직일 뿐이다. `z-index`와 `overflow`는 기준을 만들지 않는다.",
    },
    {
      key: "c2",
      question: "`position: relative; top: 20px`인 문단의 다음 문단은 어디에 놓이는가?",
      choices: [
        "20 px 아래로 함께 내려간다.",
        "앞 문단이 옮겨지지 않은 것처럼 원래 자리에 놓인다.",
        "앞 문단이 비운 자리로 올라온다.",
        "앞 문단과 같은 줄에 놓인다.",
      ],
      answer: 1,
      explanation: "`relative`는 원래 자리를 그대로 차지하고 그려지는 위치만 옮긴다. 그래서 두 문단이 겹쳐 보일 수 있다. 자리를 비우는 것은 `absolute`와 `fixed`다.",
    },
    {
      key: "c3",
      question: "부모는 `position: relative; z-index: 1`, 그 자식은 `z-index: 500`, 부모의 형제는 `position: relative; z-index: 2`다. 겹친 곳에서 맨 위에 보이는 것은?",
      choices: ["자식", "부모", "셋이 섞여 보인다.", "형제"],
      answer: 3,
      explanation: "부모가 쌓임 맥락을 만들므로 500은 부모 안에서만 쓰인다. 밖에서는 부모의 1과 형제의 2를 비교해 형제가 위에 온다.",
    },
    {
      key: "c4",
      question: "`position: sticky; top: 0`인 머리말이 스크롤하면 사라진다. 감싸는 `<div>`에 `overflow: hidden`이 있다. 까닭은?",
      choices: [
        "그 `<div>`가 스크롤의 기준이 되는데 그 안에서는 스크롤이 일어나지 않기 때문이다.",
        "`sticky`에는 `z-index`가 꼭 필요하기 때문이다.",
        "`overflow: hidden`이 머리말을 지우기 때문이다.",
        "`sticky`는 `<body>`의 바로 아래에 있는 요소에서만 쓸 수 있는 값이기 때문이다.",
      ],
      answer: 0,
      explanation: "`overflow`가 `hidden`이나 `auto`인 조상은 `sticky`의 기준이 된다. 실제로 스크롤되는 것은 페이지이므로 머리말은 그 상자와 함께 올라간다. `overflow: clip`은 기준을 만들지 않고 자르기만 한다.",
    },
    {
      key: "c5",
      question: "`static`인 요소에 `z-index: 10`만 적으면?",
      choices: [
        "맨 위로 온다.",
        "페이지에서 사라진다.",
        "Flexbox나 Grid의 자식이 아니면 바뀌지 않는다.",
        "자동으로 `position: relative`가 되어 맨 위로 온다.",
      ],
      answer: 2,
      explanation: "`z-index`는 `position`이 `static`이 아닌 요소와 Flexbox, Grid의 자식에만 듣는다. 순서를 바꾸려면 `position: relative`를 함께 적는다.",
    },
  ],
  references: [
    { title: "MDN · 포지셔닝", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Positioning", note: "다섯 값을 차례로 바꾸어 보는 예제" },
    { title: "MDN · 쌓임 맥락", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_positioned_layout/Stacking_context", note: "맥락을 만드는 조건의 전체 목록" },
    { title: "MDN · 최상위 층", url: "https://developer.mozilla.org/en-US/docs/Glossary/Top_layer", note: "대화 상자와 팝오버가 그려지는 층 (영문)" },
  ],
});
