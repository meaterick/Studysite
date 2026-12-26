import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-box-model";

export default defineLesson({
  id: "css-box-model",
  title: "박스 모델과 요소의 크기",
  tier: "core",
  requires: ["css-selectors-cascade"],
  goal: "내용, 안쪽 여백, 테두리, 바깥 여백의 값으로 요소가 차지하는 너비를 계산하고, 부모 요소보다 넓어진 요소의 CSS를 고친다.",
  why: "입력 칸의 너비를 화면의 100%로 정했는데 오른쪽 끝이 화면 밖으로 나가는 일이 흔하다. 위아래 문단에 간격을 30과 20으로 정했는데 50이 아니라 30만큼만 벌어지기도 한다. 브라우저가 크기와 간격을 계산하는 규칙을 알면 이런 문제의 원인을 찾아 고칠 수 있다.",
  body: md`
### 박스 모델

웹 페이지에 문단과 입력 칸을 배치하려면 각 요소가 공간을 얼마나 차지하는지 알아야 한다. 브라우저는 요소마다 사각형 영역을 하나 만들어 화면에 배치한다. 이 사각형 영역을 **박스(box)**라 한다. **박스 모델(box model)**은 요소가 차지하는 크기를 네 부분의 합으로 정하는 규칙이다.

네 부분은 안쪽부터 바깥쪽으로 다음 표의 순서대로 놓인다. 가운데 열은 각 부분의 크기를 정하는 CSS 속성이다.

| 부분 | CSS 속성 | 역할 |
| --- | --- | --- |
| **내용(content)** | \`width\`(너비), \`height\`(높이) | 텍스트나 이미지가 표시되는 영역 |
| **안쪽 여백(padding)** | \`padding\` | 내용과 테두리 사이의 간격. 요소의 배경색이 칠해진다 |
| **테두리(border)** | \`border\` | 안쪽 여백의 둘레에 그리는 선 |
| **바깥 여백(margin)** | \`margin\` | 테두리와 다른 요소 사이의 간격. 배경색이 칠해지지 않는다 |

크기는 주로 픽셀로 지정한다. **픽셀(pixel, px)**은 화면을 이루는 점 하나의 크기를 기준으로 한 길이 단위다. \`width: 200px\`은 너비를 200픽셀로 정한다.

다음 CSS는 클래스가 \`card\`인 요소의 네 부분을 정한다. 속성마다 값을 몇 개 쓰는지 확인한다.

\`\`\`css
.card {
  width: 200px;
  padding: 8px 16px;
  border: 5px solid gray;
  margin: 0 auto;
}
\`\`\`

- \`padding: 8px 16px\`: 값이 두 개이면 첫째는 위아래, 둘째는 좌우에 적용된다. 값이 하나이면 네 방향에 모두 적용된다. 값이 네 개이면 위, 오른쪽, 아래, 왼쪽의 순서로 적용된다. \`margin\`도 같은 방법으로 쓴다.
- \`border: 5px solid gray\`: 선의 두께, 종류, 색을 지정한다. \`solid\`는 실선이다. 색을 생략하면 텍스트와 같은 색이 된다.
- \`margin: 0 auto\`: 위아래 바깥 여백은 0이다. 길이가 0일 때는 단위를 생략할 수 있다. 좌우의 \`auto\`는 부모 요소에서 남는 너비를 왼쪽과 오른쪽에 똑같이 나누라는 뜻이다. 그래서 너비를 정한 요소가 부모의 가운데에 놓인다.

한 방향의 값만 정할 때는 \`padding-left\`나 \`margin-top\`처럼 방향이 붙은 속성을 쓴다. 방향은 \`top\`(위), \`right\`(오른쪽), \`bottom\`(아래), \`left\`(왼쪽)이다.

### width가 정하는 너비

\`width: 200px\`으로 지정한 요소의 너비를 화면에서 측정하면 250px일 수 있다. \`width\`가 네 부분 가운데 어디까지의 너비인지 확인해야 하는 이유다. 이 기준은 \`box-sizing\` 속성이 정하며, 값은 두 가지다.

| \`box-sizing\`의 값 | \`width\`가 정하는 너비 |
| --- | --- |
| \`content-box\`(기본값) | 내용만의 너비 |
| \`border-box\` | 내용, 안쪽 여백, 테두리를 합한 너비 |

\`box-sizing\`을 지정하지 않으면 \`content-box\`가 적용된다. 이때 왼쪽 테두리 끝에서 오른쪽 테두리 끝까지의 너비를 구하려면 \`width\`에 안쪽 여백과 테두리를 더한다. 두 부분은 왼쪽과 오른쪽에 하나씩 있으므로 두 번 더한다.

\`\`\`math
\text{테두리까지의 너비} = \text{width} + 2 \times (\text{padding} + \text{border})
\`\`\`

\`width: 200px; padding: 20px; border: 5px solid\`인 요소를 두 방식으로 계산하면 다음과 같다.

| \`box-sizing\`의 값 | 내용의 너비 | 테두리까지의 너비 |
| --- | --- | --- |
| \`content-box\` | 200px | $200 + 2 \times (20 + 5) = 250$px |
| \`border-box\` | $200 - 2 \times (20 + 5) = 150$px | 200px |

높이를 정하는 \`height\`에도 같은 기준이 적용된다. 바깥 여백은 두 방식 모두에서 \`width\`에 포함되지 않는다. 바깥 여백을 지정하면 테두리 밖에 그만큼의 공간이 더 필요하다.

:::warn 흔한 오해: width: 100%로 지정하면 부모와 너비가 같다
\`width\`에 쓴 \`%\`는 부모 요소의 내용 너비에 대한 비율이다. 기본값인 \`content-box\`에서 \`width: 100%\`는 **내용의 너비**만 부모와 같게 한다.

너비가 300px인 부모 안에 입력 칸이 있다. 선언은 \`width: 100%; padding: 12px; border: 2px solid\`다. 입력 칸은 $300 + 2 \times (12 + 2) = 328$px이 되어 부모보다 28px 넓다. \`border-box\`로 바꾸면 테두리까지의 너비가 300px이 되어 부모와 같아진다.
:::

그래서 많은 사이트가 CSS의 맨 앞에 다음 규칙을 두어 모든 요소를 \`border-box\`로 바꾼다.

\`\`\`css
*, *::before, *::after { box-sizing: border-box; }
\`\`\`

- \`*\`는 모든 요소를 선택하는 선택자다.
- \`::before\`와 \`::after\`는 CSS로 요소의 내용 앞과 뒤에 추가한 장식용 영역을 선택한다. 이 영역은 HTML에 없으므로 \`*\`로 선택되지 않는다. 그래서 따로 지정한다.
- 쉼표는 여러 선택자에 같은 선언을 적용한다는 뜻이다.

아래 실험에서 두 방식을 비교한다.

### 블록 요소와 인라인 요소

문단은 새 줄에서 시작하지만, 링크는 문장 안에 이어서 놓인다. 요소가 놓이는 방법은 \`display\` 속성이 정한다.

- **블록 요소(block element)**: 새 줄에서 시작해 부모의 가로 전체를 차지하는 요소. 문단 \`p\`가 블록 요소다.
- **인라인 요소(inline element)**: 문장 안에서 내용의 크기만큼만 차지하는 요소. 링크 \`a\`가 인라인 요소다.

브라우저는 요소의 종류마다 \`display\`의 기본값을 정해 두었고, 이 값은 CSS로 바꿀 수 있다. 다음 표에서는 값마다 \`width\`와 \`height\`가 적용되는지 비교한다.

| \`display\`의 값 | 놓이는 방법 | \`width\`, \`height\` | 기본값인 요소 |
| --- | --- | --- | --- |
| \`block\` | 새 줄에서 시작한다 | 적용된다 | \`div\`(영역 묶음), \`p\`(문단), \`h1\`(제목), \`ul\`(목록) |
| \`inline\` | 문장 안에 이어서 놓인다 | **적용되지 않는다** | \`a\`(링크), \`span\`(문장의 일부), \`strong\`(강조) |
| \`inline-block\` | 문장 안에 이어서 놓이고, 크기도 정할 수 있다 | 적용된다 | \`button\`(버튼), \`input\`(입력 칸) |
| \`none\` | 화면에 표시되지 않고 공간도 차지하지 않는다 | - | - |

블록 요소의 \`width\`를 작게 지정해도 다음 블록 요소는 옆이 아니라 새 줄에 놓인다.

\`<a>\`에 \`width\`나 위아래 \`margin\`을 지정해도 배치가 변하지 않는 이유는 \`a\`가 인라인 요소이기 때문이다. 링크의 크기를 정하려면 \`display: inline-block\`으로 바꾼다.

### 바깥 여백 겹침

위 문단에 \`margin-bottom: 24px\`, 아래 문단에 \`margin-top: 16px\`을 지정하면 간격은 40px이 아니라 24px이다. 위아래로 이어진 블록 요소의 바깥 여백은 더해지지 않고 **큰 값 하나만** 적용되기 때문이다. 이 규칙을 **바깥 여백 겹침(margin collapsing)**이라 한다.

다음 코드는 \`div\` 두 개를 위아래로 놓고 간격을 측정한다. \`<style>\` 안에서 두 바깥 여백의 값을 확인하고, 출력된 간격과 비교한다. \`<script>\` 안은 간격을 측정하는 JavaScript 코드다. 문법은 [[lesson:js-values-variables]]부터 배우므로 지금은 다음 표에서 하는 일만 확인한다.

| 코드 | 하는 일 |
| --- | --- |
| \`document.querySelector("#a")\` | id가 \`a\`인 요소를 찾는다 |
| \`getBoundingClientRect()\` | 요소의 위치와 크기를 테두리까지 측정한다 |
| \`b.top - a.bottom\` | 아래 요소의 위쪽 끝 위치에서 위 요소의 아래쪽 끝 위치를 뺀다 |
| \`Math.round()\` | 소수점 아래를 반올림한다 |
| \`console.log()\` | 결과를 출력한다 |

실행하기 전에 \`#a\`와 \`#b\`의 바깥 여백으로 간격을 먼저 계산한다.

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
  console.log("두 요소의 간격:", Math.round(b.top - a.bottom) + "px");
</script>
\`\`\`

\`\`\`output
두 요소의 간격: 24px
\`\`\`

\`#a\`의 \`margin-bottom\` 24px과 \`#b\`의 \`margin-top\` 16px 가운데 큰 값인 24px만 적용되었다.

좌우 바깥 여백은 겹치지 않고 더해진다. 다음 레슨 [[lesson:css-flex-grid]]에서 배우는 방법으로 배치한 요소는 위아래 바깥 여백도 겹치지 않는다.

바깥 여백을 한쪽 방향에만 지정하면 겹침을 계산할 필요가 없다. 다음 규칙은 위아래로 이어진 알림의 간격을 \`margin-top\`으로만 정한다.

\`\`\`css
.notice + .notice { margin-top: 12px; }
\`\`\`

\`.notice + .notice\`는 \`notice\` 요소 바로 다음에 놓인 \`notice\` 요소를 선택한다. 첫째 알림은 앞에 다른 알림이 없어 선택되지 않는다. 둘째 알림부터 위쪽 바깥 여백이 12px이 된다.

### 길이의 단위

\`px\`로 정한 길이는 부모의 너비나 글자 크기가 바뀌어도 변하지 않는다. 다른 단위는 기준이 되는 값이 바뀌면 길이도 함께 바뀐다. 다음 표에서 단위마다 무엇을 기준으로 계산하는지 비교한다.

| 단위 | 기준 | 계산의 예 | 알맞은 곳 |
| --- | --- | --- | --- |
| \`px\` | 픽셀 | \`1px\`은 항상 1px | 테두리, 작은 간격 |
| \`rem\` | 문서의 기본 글자 크기(\`html\` 요소의 글자 크기). 보통 16px | \`1.5rem\`은 $1.5 \times 16 = 24$px | 글자 크기, 여백 |
| \`em\` | 그 요소의 글자 크기 | 글자 크기가 20px이면 \`padding: 0.5em\`은 10px | 글자 크기에 비례하는 여백 |
| \`%\` | 부모의 크기 | 부모의 너비가 300px이면 \`width: 50%\`는 150px | 부모에 맞추는 너비 |
| \`vw\`, \`vh\` | 뷰포트의 너비와 높이의 1% | 뷰포트의 너비가 400px이면 \`50vw\`는 200px | 화면을 채우는 영역 |

\`rem\`은 root em의 약자다. root는 문서의 가장 바깥쪽 요소인 \`html\`을 가리킨다. **뷰포트(viewport)**는 브라우저 창에서 웹 페이지가 표시되는 영역이다. \`vw\`와 \`vh\`는 viewport width와 viewport height의 약자다.

글자 크기를 \`rem\`으로 지정하면 사용자가 브라우저 설정에서 기본 글자 크기를 키웠을 때 함께 커진다. \`px\`로 지정하면 커지지 않는다.

배율이 2배인 화면에서는 1px을 실제 점 네 개(가로 2개, 세로 2개)로 표시한다. CSS에 쓰는 값은 그대로다.

### 넘치는 내용

높이를 고정한 카드에 긴 설명을 표시하면 내용이 카드보다 커진다. 내용이 요소의 영역 밖까지 표시되는 현상을 **넘침(overflow)**이라 한다. 따로 지정하지 않으면 넘친 내용이 그대로 표시되어 아래 요소와 겹쳐 보일 수 있다. 상황에 따라 사용할 선언이 다르다.

| 상황 | 선언 | 결과 |
| --- | --- | --- |
| 높이를 고정해 텍스트가 아래로 넘친다 | \`height\` 대신 \`min-height\` | 지정한 높이를 최솟값으로 하고, 내용이 많으면 높이가 늘어난다 |
| 주소처럼 공백 없는 긴 텍스트가 옆으로 넘친다 | \`overflow-wrap: anywhere\` | 한 줄에 들어가지 않으면 문자 사이에서 줄을 바꾼다 |
| 크기를 유지하면서 내용을 모두 볼 수 있어야 한다 | \`overflow: auto\` | 내용이 넘칠 때 스크롤할 수 있게 한다 |
| 넘친 부분을 표시하지 않아도 된다 | \`overflow: hidden\` | 넘친 부분을 잘라 내고 표시하지 않는다 |

\`overflow: hidden\`은 넘친 원인을 고치지 않고 내용을 숨기기만 한다. 사용자가 읽어야 하는 내용에는 사용하지 않는다.
`,
  experiment: {
    title: "content-box와 border-box",
    diagram: "web-box-model",
    instructions: md`
1. 초깃값(width 200, padding 20, border 5)에서 테두리까지의 너비를 식으로 계산한 뒤 그림의 값과 비교하십시오.
2. \`border-box\`로 바꾸고 padding을 0에서 40까지 늘리십시오. 테두리까지의 너비와 내용의 너비 가운데 어느 쪽이 변하는지 확인하십시오.
3. \`content-box\`로 되돌리고 width를 부모의 너비와 같은 300으로 올리십시오. 부모를 넘치지 않으려면 padding과 border가 얼마여야 하는지 확인하십시오. 같은 값에서 \`border-box\`로 바꾸면 결과가 어떻게 달라지는지 비교하십시오.
`,
    expected: md`
- \`content-box\`이므로 $200 + 2 \times (20 + 5) = 250$px이다.
- 테두리까지의 너비는 200px로 변하지 않는다. 내용의 너비는 $200 - 2 \times (0 + 5) = 190$px에서 $200 - 2 \times (40 + 5) = 110$px로 줄어든다.
- \`content-box\`에서는 padding과 border가 모두 0일 때만 넘치지 않는다. 0보다 크면 두 값을 더한 값의 두 배만큼 넘친다. \`border-box\`에서는 테두리까지의 너비가 300px이므로 넘치지 않는다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "내용의 너비가 360px인 부모 요소 안에 요소 두 개를 나란히 놓으려 한다. 두 요소에 각각 `width: 50%`, `padding: 10px`, `border: 1px solid`를 지정했더니 둘째 요소가 아래 줄로 내려갔다. `box-sizing`은 지정하지 않았고, 두 요소 사이에 다른 간격은 없다.\n\n요소 하나의 테두리까지의 너비를 계산하고, 둘째 요소가 내려간 이유를 설명하라. 이어서 고치는 방법과 고친 뒤 내용의 너비를 쓰라.",
      answer: md`
\`box-sizing\`의 기본값은 \`content-box\`이므로 부모의 50%인 180px은 내용만의 너비다. 요소 하나의 테두리까지의 너비는 $180 + 2 \times (10 + 1) = 202$px이다.

두 요소의 너비를 합하면 404px이다. 부모의 너비인 360px보다 크므로 한 줄에 들어가지 못하고 둘째 요소가 아래 줄로 내려간다.

두 요소에 \`box-sizing: border-box\`를 지정한다. 테두리까지의 너비가 180px이 되어 둘을 합하면 360px이고, 부모의 너비와 같다. 이때 내용의 너비는 $180 - 2 \times (10 + 1) = 158$px이다.
`,
      keyPoints: [
        "요소 하나의 테두리까지의 너비를 202px로 계산했다.",
        "두 요소의 합이 404px이라 부모의 너비 360px을 넘는다고 설명했다.",
        "`border-box`로 바꾼다고 쓰고, 그때 내용의 너비 158px을 구했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`box-sizing`을 지정하지 않은 요소에 `width: 300px; padding: 10px 20px; border: 2px solid;`를 지정했다. 왼쪽 테두리 끝에서 오른쪽 테두리 끝까지의 너비는?",
      choices: ["300px", "324px", "344px", "364px"],
      answer: 2,
      explanation: "기본값인 `content-box`에서 `width`는 내용만의 너비다. `padding`의 둘째 값인 20px이 좌우 안쪽 여백이므로 $300 + 2 \\times (20 + 2) = 344$px이다.\n\n300px은 `border-box`일 때의 너비다. 324px은 좌우 안쪽 여백을 위아래 값인 10px로 계산한 값이다. 364px은 위아래 안쪽 여백까지 너비에 더한 값이다.",
    },
    {
      key: "c2",
      question: "문단 두 개가 위아래로 이어져 있다. 위 문단에 `margin-bottom: 30px`, 아래 문단에 `margin-top: 20px`을 지정했다. 두 문단의 간격은?",
      choices: ["10px", "20px", "50px", "30px"],
      answer: 3,
      explanation: "위아래로 이어진 블록 요소의 바깥 여백은 겹쳐서 큰 값 하나만 적용된다. 30px과 20px 가운데 큰 값은 30px이다.\n\n50px은 두 값을 더한 것이고, 20px은 작은 값을 선택한 것이다. 10px은 두 값의 차이이며, 바깥 여백 겹침에서는 뺄셈을 하지 않는다.",
    },
    {
      key: "c3",
      question: "링크 `<a>`에 `width: 200px; height: 40px;`을 지정했지만 화면에서 링크의 크기가 변하지 않는다. 지정한 크기가 적용되게 하는 방법은?",
      choices: [
        "`display: inline-block`을 지정한다.",
        "`width`에 `!important`를 붙인다.",
        "`box-sizing: border-box`를 지정한다.",
        "`margin: 0 auto`를 지정한다.",
      ],
      answer: 0,
      explanation: "`a`는 인라인 요소이므로 `width`와 `height`가 적용되지 않는다. `inline-block`으로 바꾸면 문장 안에 이어서 놓이면서 크기도 적용된다.\n\n`!important`는 같은 속성에 여러 값이 지정되었을 때 그 선언을 우선 적용한다. 이 문제는 다른 규칙과 충돌한 것이 아니므로 해결되지 않는다. `border-box`는 `width`가 어디까지의 너비인지만 바꾸고, `margin`은 테두리 바깥의 간격만 정한다.",
    },
    {
      key: "c4",
      question: "상품 카드에 `height: 120px`을 지정했다. 카드의 설명이 길어지자 텍스트가 카드 밖으로 넘쳐 아래 카드와 겹쳐 보인다. 가장 알맞은 수정은?",
      choices: [
        "글자 크기를 줄이고 `height`를 그대로 둔다.",
        "`margin-bottom`을 200px로 늘린다.",
        "`height`를 `min-height`로 바꾼다.",
        "`display`를 `inline`으로 바꾼다.",
      ],
      answer: 2,
      explanation: "높이를 120px로 고정했기 때문에 길어진 텍스트가 카드 밖으로 넘친다. `min-height: 120px`로 바꾸면 내용이 적을 때는 120px을 유지하고, 많을 때는 높이가 늘어난다.\n\n글자 크기를 줄이거나 `margin-bottom`을 늘려도 설명이 더 길어지면 다시 겹친다. `inline`으로 바꾸면 `width`와 `height`가 모두 적용되지 않아 카드의 크기를 정할 수 없다.",
    },
    {
      key: "c5",
      question: "배경색을 지정한 두 요소 사이에 간격을 두려 한다. 그 간격에는 두 요소의 배경색이 칠해지지 않아야 한다. 어떤 속성을 사용해야 하는가?",
      choices: ["`padding`", "`border`", "`height`", "`margin`"],
      answer: 3,
      explanation: "`margin`은 테두리와 다른 요소 사이의 간격이며, 요소의 배경색이 칠해지지 않는다.\n\n`padding`은 테두리 안쪽의 간격이라 배경색이 칠해지고, 요소가 더 크게 보인다. `border`는 간격이 아니라 선을 그린다. `height`는 요소의 높이를 정할 뿐 다른 요소와의 간격을 정하지 않는다.",
    },
  ],
  references: [
    { title: "MDN · 박스 모델", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Box_model", note: "블록·인라인 요소와 box-sizing을 예제로 설명하는 글" },
    { title: "MDN · 여백 상쇄 정복", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_box_model/Mastering_margin_collapsing", note: "바깥 여백 겹침(이 글에서는 '여백 상쇄')이 일어나는 조건을 정리한 글" },
  ],
});
