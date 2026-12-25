import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-box-model";

export default defineLesson({
  id: "css-box-model",
  title: "박스 모델과 요소의 크기",
  tier: "core",
  requires: ["css-selectors-cascade"],
  goal: "내용, 안쪽 여백, 테두리, 바깥 여백으로 요소가 차지하는 크기를 계산하고, 부모를 넘치는 요소를 고친다.",
  why: "너비를 100%로 정한 입력 칸이 화면 밖으로 삐져나오고, 여백 두 개를 더했는데 하나만큼만 벌어지는 일이 흔하다. 상자의 크기를 셈할 줄 알면 원인을 바로 찾는다.",
  body: md`
### 네 겹의 상자

브라우저는 요소를 모두 네모난 상자로 배치한다. 상자는 안에서 바깥으로 네 겹이다.

| 겹 | 속성 | 하는 일 |
| --- | --- | --- |
| 내용(content) | \`width\`, \`height\` | 글자나 그림이 놓이는 자리 |
| 안쪽 여백(padding) | \`padding\` | 내용과 테두리 사이. 배경색이 칠해진다 |
| 테두리(border) | \`border\` | 상자의 선 |
| 바깥 여백(margin) | \`margin\` | 다른 상자와의 거리. 배경색이 칠해지지 않는다 |

값 네 개는 위에서 시계 방향으로 적는다. \`padding: 8px 16px\`처럼 두 개만 적으면 위아래 8px, 좌우 16px이다. 가운데로 옮길 때 쓰는 \`margin: 0 auto\`는 좌우의 남는 자리를 똑같이 나눈다는 뜻이다.

### width가 정하는 것

\`width\`가 무엇의 너비인지는 \`box-sizing\`이 정한다. 기본값은 \`content-box\`이고, 이때 \`width\`는 **내용만의 너비**다. 화면에서 차지하는 너비에는 안쪽 여백과 테두리가 더해진다.

\`\`\`math
\text{테두리까지의 너비} = \text{width} + 2 \times (\text{padding} + \text{border})
\`\`\`

\`width: 200px; padding: 20px; border: 5px solid\`이면 $200 + 2 \times (20 + 5) = 250$ px이다. \`box-sizing: border-box\`로 바꾸면 \`width\`가 테두리까지의 너비가 된다. 화면에서 200 px을 차지하고 내용이 150 px로 줄어든다.

:::warn 흔한 오해: width: 100%면 부모에 꼭 맞는다
기본값에서 100%는 내용의 너비다. 부모가 300 px일 때 \`width: 100%; padding: 12px; border: 2px solid\`인 입력 칸은 328 px이 되어 28 px 넘친다. \`border-box\`에서는 300 px에 꼭 맞는다.
:::

그래서 많은 사이트가 CSS의 맨 앞에 다음 규칙을 둔다. 아래 실험에서 두 방식을 비교한다.

\`\`\`css
*, *::before, *::after { box-sizing: border-box; }
\`\`\`

### 겹치는 바깥 여백

위아래로 놓인 블록 요소의 바깥 여백은 더해지지 않고 **큰 쪽 하나만** 남는다. 이를 마진 겹침이라 한다. 아래 조각에서 상자 사이는 40 px이 아니라 24 px이다. 스크립트는 간격을 재는 부분이고, 문법은 [[lesson:js-values-variables]]부터 배운다.

\`\`\`html-run
<style>
  div { background: lightsteelblue; padding: 8px; }
  #a { margin-bottom: 24px; }
  #b { margin-top: 16px; }
</style>

<div id="a">아래쪽 바깥 여백 24px</div>
<div id="b">위쪽 바깥 여백 16px</div>

<script>
  const a = document.querySelector("#a").getBoundingClientRect();
  const b = document.querySelector("#b").getBoundingClientRect();
  console.log("두 상자의 간격:", Math.round(b.top - a.bottom) + "px");
</script>
\`\`\`

\`\`\`output
두 상자의 간격: 24px
\`\`\`

좌우 여백은 겹치지 않는다. [[lesson:css-flex-grid]]에서 배우는 배치 안에서도 겹치지 않는다. 간격을 한쪽 방향(예: \`margin-bottom\`)으로만 주거나 \`gap\`을 쓰면 겹침을 계산할 일이 없다.

### 블록과 인라인

\`display\`는 상자가 놓이는 방법을 정한다.

| 값 | 놓이는 방법 | width, height | 기본값인 요소 |
| --- | --- | --- | --- |
| \`block\` | 한 줄을 모두 차지한다 | 적용된다 | \`div\`, \`p\`, \`h1\`, \`ul\` |
| \`inline\` | 글자처럼 옆으로 이어진다 | **적용되지 않는다** | \`a\`, \`span\`, \`strong\` |
| \`inline-block\` | 옆으로 이어지지만 크기를 정할 수 있다 | 적용된다 | \`button\`, \`input\` |
| \`none\` | 자리도 차지하지 않는다 | - | - |

\`<a>\`에 \`width\`나 위아래 \`margin\`을 주어도 변하지 않는 까닭이 이것이다. 버튼처럼 보이는 링크를 만들려면 \`inline-block\`으로 바꾼다.

### 길이의 단위

| 단위 | 기준 | 어울리는 곳 |
| --- | --- | --- |
| \`px\` | 화면의 한 점(배율이 2배인 화면에서는 실제 점 네 개) | 테두리, 작은 간격 |
| \`rem\` | \`html\`의 글자 크기. 보통 16 px | 글자 크기, 여백 |
| \`em\` | 그 요소의 글자 크기 | 글자에 맞춰 커져야 하는 여백 |
| \`%\` | 부모의 크기 | 부모에 맞추는 너비 |
| \`vw\`, \`vh\` | 화면 폭과 높이의 1% | 화면을 채우는 영역 |

글자 크기를 \`rem\`으로 쓰면 브라우저 설정에서 글자를 키운 사용자의 화면에서도 함께 커진다. \`px\`로 고정하면 커지지 않는다.

### 넘치는 내용

내용이 상자보다 크면 상자 밖으로 삐져나온다. \`overflow: auto\`는 필요할 때 스크롤을 만들고, \`overflow: hidden\`은 잘라 낸다. 빈칸 없는 긴 글자 때문에 넘친다면 \`overflow-wrap: anywhere\`로 아무 곳에서나 줄을 바꾸게 한다. 높이를 \`height\`로 고정하면 글이 늘었을 때 넘치므로 \`min-height\`를 쓴다.
`,
  experiment: {
    title: "content-box와 border-box",
    diagram: "web-box-model",
    instructions: md`
1. 처음 값(width 200, padding 20, border 5)에서 화면에서 차지하는 너비를 식으로 계산한 뒤 그림과 비교하십시오.
2. \`border-box\`로 바꾸고 padding을 0에서 40까지 늘리며, 변하는 너비와 변하지 않는 너비를 찾으십시오.
3. \`content-box\`로 되돌리고 width를 부모와 같은 300으로 올리십시오. 넘치지 않으려면 padding과 border가 얼마여야 하는지 확인하고, 같은 값에서 \`border-box\`는 어떻게 되는지 비교하십시오.
`,
    expected: md`
- $200 + 2 \times (20 + 5) = 250$ px이다.
- 테두리까지의 너비는 200 px로 변하지 않는다. 내용의 너비가 190 px에서 110 px로 줄어든다.
- \`content-box\`는 padding과 border가 모두 0일 때만 넘치지 않는다. 조금이라도 있으면 그 두 배만큼 넘친다. \`border-box\`는 값과 관계없이 300 px에 맞는다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "너비 360 px인 부모 안에 상자 두 개를 나란히 놓으려고 각각 `width: 50%`, `padding: 10px`, `border: 1px solid`를 주었더니 둘째 상자가 아래 줄로 내려갔다. 상자 하나가 실제로 차지하는 너비를 계산해 까닭을 설명하고, 고치는 방법과 그때 내용의 너비를 쓰라.",
      answer: md`
기본값은 \`content-box\`이므로 50%인 180 px은 내용의 너비다. 상자 하나가 $180 + 2 \times (10 + 1) = 202$ px을 차지하고, 둘을 합하면 404 px이라 360 px인 부모에 들어가지 못한다.

\`box-sizing: border-box\`를 주면 테두리까지 180 px이 되어 두 개가 꼭 맞는다. 내용의 너비는 $180 - 2 \times (10 + 1) = 158$ px이다.
`,
      keyPoints: [
        "상자 하나의 너비를 202 px로 계산했다.",
        "합이 404 px이라 부모를 넘는다고 설명했다.",
        "`border-box`로 바꾸고 내용의 너비 158 px을 구했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`width: 300px; padding: 10px 20px; border: 2px solid;`인 상자가 화면에서 차지하는 너비는? `box-sizing`은 기본값이다.",
      choices: ["300px", "324px", "344px", "364px"],
      answer: 2,
      explanation: "좌우 `padding`은 20px씩이므로 $300 + 2 \\times (20 + 2) = 344$px이다. 324px은 위아래 값인 10px로 계산한 것이고, 300px은 `border-box`일 때의 값이다.",
    },
    {
      key: "c2",
      question: "위 문단에 `margin-bottom: 30px`, 아래 문단에 `margin-top: 20px`을 주었다. 두 문단의 간격은?",
      choices: ["10px", "20px", "50px", "30px"],
      answer: 3,
      explanation: "위아래로 이어진 블록의 바깥 여백은 겹쳐서 큰 값만 남는다. 50px은 더한 값, 10px은 뺀 값이다.",
    },
    {
      key: "c3",
      question: "`<a>`에 `width: 200px; height: 40px;`을 주었는데 크기가 그대로다. 알맞은 해결은?",
      choices: [
        "`display: inline-block`을 준다.",
        "`width`에 `!important`를 붙인다.",
        "`box-sizing: border-box`를 준다.",
        "`margin: 0 auto`를 준다.",
      ],
      answer: 0,
      explanation: "`a`는 `inline`이라 `width`와 `height`가 적용되지 않는다. 규칙이 진 것이 아니므로 `!important`로는 바뀌지 않는다. `border-box`는 크기를 재는 기준만 바꾼다.",
    },
    {
      key: "c4",
      question: "카드의 글이 길어지면 아래 카드 위로 글자가 겹쳐 보인다. 카드에는 `height: 120px`이 있다. 가장 알맞은 수정은?",
      choices: [
        "글자를 줄이고 `height`를 그대로 둔다.",
        "`margin-bottom`을 200px로 늘린다.",
        "`height`를 `min-height`로 바꾼다.",
        "`display`를 `inline`으로 바꾼다.",
      ],
      answer: 2,
      explanation: "높이를 고정했기 때문에 늘어난 글이 상자 밖으로 나온다. `min-height`면 짧을 때는 120px을 지키고 길면 늘어난다. 여백을 늘려도 글이 더 길어지면 다시 겹친다.",
    },
    {
      key: "c5",
      question: "배경색을 준 두 상자 사이를 띄우려 한다. 배경이 칠해지지 않은 틈이 필요하면?",
      choices: ["`padding`", "`border`", "`height`", "`margin`"],
      answer: 3,
      explanation: "`margin`에는 배경색이 칠해지지 않아 상자 사이의 틈이 된다. `padding`은 배경이 칠해지므로 상자가 커 보일 뿐이다.",
    },
  ],
  references: [
    { title: "MDN · 박스 모델", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Box_model", note: "블록과 인라인, box-sizing을 예제로 익히는 글" },
    { title: "MDN · 여백 상쇄 정복", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_box_model/Mastering_margin_collapsing", note: "바깥 여백이 겹치는 조건을 모두 정리한 글" },
  ],
});
