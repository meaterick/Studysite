import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-position-stacking";

export default defineLesson({
  id: "css-position-stacking",
  title: "자리 옮기기와 겹치는 순서",
  tier: "core",
  requires: ["css-flow-sizing", "css-states-pseudo"],
  goal: "position의 다섯 값이 요소를 무엇을 기준으로 옮기는지 구분해 사용한다. 요소가 다른 요소에 가려질 때 어느 요소의 순서를 고쳐야 하는지 쌓임 맥락으로 찾아 설명한다.",
  why: "상품 사진 위에 할인 표시를 놓거나 메뉴를 화면 위쪽에 고정하려면 요소를 원래 자리에서 옮겨야 한다. 옮긴 요소가 다른 요소와 겹치면 어느 쪽이 위에 보일지도 정해야 한다. 이때 메뉴의 순서를 나타내는 숫자를 9999로 키워도 계속 가려지는 경우가 있다. 숫자를 서로 비교하는 범위를 알아야 이 문제를 고칠 수 있다.",
  body: md`
브라우저는 요소를 HTML에 작성된 순서대로, 서로 겹치지 않게 배치한다. [[lesson:css-flow-sizing]]에서 배운 일반 흐름이다. 그런데 상품 사진 위에 할인 표시를 놓거나, 스크롤해도 머리말이 화면에 남아 있게 하려면 요소를 이 자리에서 옮겨야 한다.

### 요소를 옮기는 position

\`position\`은 요소를 일반 흐름의 자리에서 옮기는 방법을 정하는 CSS 속성이다. 얼마나 옮길지는 \`top\`, \`right\`, \`bottom\`, \`left\`로 지정한다. 네 속성의 값은 기준의 각 변에서 떨어진 거리다. 예를 들어 \`top: 8px\`은 기준의 위쪽 변에서 8 px 아래라는 뜻이다.

다음 표는 다섯 값이 무엇을 기준으로 옮기는지, 옮긴 뒤에도 원래 자리를 차지하는지 비교한다. 원래 자리를 비우면 다음 요소는 그 요소가 없는 것처럼 배치된다.

| 값 | 옮기는 기준 | 원래 자리 |
| --- | --- | --- |
| \`static\`(초깃값) | 옮기지 않는다 | 차지한다 |
| \`relative\` | 요소의 원래 자리 | 차지한다 |
| \`absolute\` | \`position\`이 \`static\`이 아닌 가장 가까운 조상 | 비운다 |
| \`fixed\` | 뷰포트(브라우저에서 페이지가 보이는 영역) | 비운다 |
| \`sticky\` | 스크롤되는 가장 가까운 조상, 없으면 뷰포트 | 차지한다 |

작은 값으로 차이를 확인한다. 높이가 40 px인 요소 A, B, C가 부모 안에 바깥 여백 없이 차례로 있고, 부모에는 \`position: relative\`가 있다. B의 선언만 바꾸면 B와 C의 위치는 다음과 같다. 위치는 부모의 위쪽 변에서 측정한 거리다.

| B의 선언 | B의 위치 | C의 위치 |
| --- | --- | --- |
| \`position: static\` | 40 px | 80 px |
| \`position: relative; top: 20px\` | 60 px | 80 px |
| \`position: absolute; top: 20px\` | 20 px | 40 px |

- \`relative\`인 B는 원래 위치 40 px에서 20 px 내려가 60 px에 그려진다. 원래 자리를 계속 차지하므로 C는 움직이지 않고, B의 아래쪽 20 px이 C와 겹친다.
- \`absolute\`인 B는 원래 자리와 관계없이 부모의 위쪽 변에서 20 px 아래에 놓인다. B가 자리를 비우므로 C는 40 px로 올라온다.

### 카드의 모서리에 배지 놓기

다음 코드는 상품 카드(\`.card\`)의 오른쪽 위에 "할인"이라고 표시하는 배지(\`.badge\`)를 놓는다. 배지가 카드의 변에서 얼마나 떨어져 있는지, "머그컵"이 어디에서 시작하는지 확인한다.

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

브라우저는 \`absolute\`인 배지의 기준을 찾으려고 부모부터 바깥쪽으로 조상을 하나씩 확인한다. 부모인 \`.card\`에 \`position: relative\`가 있으므로 카드가 기준이 된다. 그래서 배지는 카드의 위쪽 변과 오른쪽 변에서 8 px씩 떨어진다. 배지가 원래 자리를 비웠으므로 "머그컵"은 배지가 없는 것처럼 카드의 왼쪽 위에서 시작한다.

카드에서 \`position: relative\`를 지우면 기준이 될 조상이 없다. 이때 배지는 카드가 아니라 **페이지의** 오른쪽 위에 놓인다. 카드에는 \`top\`이나 \`left\`가 없으므로 \`position: relative\`를 지정해도 카드 자신은 움직이지 않는다. \`relative\`는 이처럼 자손의 기준을 만드는 용도로 자주 쓴다.

기준이 정해지면 위치는 다음 규칙으로 계산한다.

- 기준은 조상의 **테두리 안쪽 변**이다. 조상의 안쪽 여백은 계산에 넣지 않으므로, \`top: 0; right: 0\`이면 테두리에 바로 붙는다.
- \`inset: 0\`은 \`top\`, \`right\`, \`bottom\`, \`left\`를 모두 0으로 지정하는 것과 같다. 크기를 정하지 않은 \`absolute\` 요소에 지정하면 네 변이 기준의 네 변에 붙어 기준 전체를 덮는다.
- 백분율은 기준의 크기에 대한 비율이다. \`top: 100%\`는 기준의 높이만큼 내려간 위치이므로, 요소가 기준의 바로 아래에 놓인다. 버튼 아래에 펼치는 메뉴에 쓴다.

### 화면에 고정하는 fixed와 sticky

\`fixed\`인 요소는 스크롤해도 화면의 같은 위치에 있다. 예를 들어 \`position: fixed; right: 16px; bottom: 16px\`인 버튼은 화면의 오른쪽 아래에 고정된다. 다만 조상에 \`transform\`(요소를 이동·회전·확대해 그리는 속성)이 있으면 뷰포트가 아니라 그 조상이 기준이 된다. 고정한 버튼이 스크롤할 때 함께 움직이면 조상에 \`transform\`이 있는지 확인한다.

\`sticky\`인 요소는 처음에는 원래 자리에 있다가, 스크롤해서 지정한 위치에 도달하면 그 위치에 고정된다. 예를 들어 페이지의 위쪽 끝에서 100 px 아래에 있는 머리말에 \`position: sticky; top: 0\`을 지정한다. 페이지를 아래로 스크롤하면 머리말의 위치는 다음과 같이 바뀐다.

| 스크롤한 거리 | 화면의 위쪽 끝에서 머리말까지의 거리 |
| --- | --- |
| 0 px | 100 px |
| 60 px | 40 px |
| 100 px | 0 px |
| 300 px | 0 px(고정된 상태) |

\`sticky\`인 요소가 고정되지 않으면 다음을 차례로 확인한다.

1. \`top\`처럼 고정할 위치를 지정했는가. 지정하지 않으면 고정되지 않는다.
2. 조상 가운데 \`overflow\`가 \`hidden\`, \`auto\`, \`scroll\`인 요소가 있는가. 브라우저는 이런 조상을 스크롤되는 요소로 취급해 \`sticky\`의 기준으로 삼는다. 실제로는 그 조상이 아니라 페이지가 스크롤되면, 머리말은 조상과 함께 화면 밖으로 나간다. 넘친 내용을 자르기만 하려면 \`overflow: clip\`을 쓴다. \`clip\`은 \`sticky\`의 기준을 바꾸지 않는다.
3. 부모의 높이가 요소보다 큰가. \`sticky\`인 요소는 **부모의 영역 안에서만** 고정된다. 부모에 머리말 하나만 들어 있으면 두 높이가 같으므로 고정되지 않고 부모와 함께 올라간다.

### 겹치는 순서를 정하는 z-index

옮긴 요소는 다른 요소와 겹칠 수 있다. 겹친 곳에서는 위에 그려진 요소가 보이고, 마우스로 누를 때도 위에 있는 요소가 눌린다. 위에 있는 요소가 투명해도 마찬가지다. 순서는 다음 규칙으로 정해진다.

1. \`position\`이 \`static\`이 아닌 요소는 \`static\`인 요소보다 위에 그려진다.
2. 조건이 같으면 HTML에서 뒤에 작성한 요소가 위에 그려진다.
3. 이 순서를 바꾸는 CSS 속성이 **\`z-index\`**다. 값은 정수이고, 값이 큰 요소가 위에 그려진다. 지정하지 않으면 \`auto\`이며, 순서를 비교할 때 0과 같다.

\`z-index\`는 \`position\`이 \`static\`인 요소에는 적용되지 않는다. 다만 Flexbox와 Grid의 자식에는 \`position\`을 지정하지 않아도 적용된다.

### 순서를 비교하는 범위인 쌓임 맥락

\`z-index\`가 999인 요소가 2인 요소에 가려지는 경우가 있다. 두 숫자가 같은 범위에서 비교되지 않기 때문이다. **쌓임 맥락(stacking context)**은 겹친 요소의 앞뒤 순서를 함께 비교하는 범위다. 페이지 전체가 쌓임 맥락 하나이고, \`position\`과 \`z-index\` 숫자를 함께 지정한 요소는 자신과 자손을 범위로 하는 새 쌓임 맥락을 만든다.

다음 코드에서 부모의 \`z-index\`는 1, 자식은 999, 부모의 형제는 2다. 형제는 부모가 같은 요소를 가리킨다. 자식과 형제가 겹친 곳에서 어느 쪽이 위에 보이는지 확인한다.

\`\`\`html-run
<style>
  .parent {
    position: relative; z-index: 1;
    width: 200px; height: 70px; background: lightsteelblue;
  }
  .child {
    position: absolute; z-index: 999; top: 30px; left: 90px;
    width: 140px; height: 80px; background: gold;
  }
  .sibling {
    position: relative; z-index: 2; margin-left: 150px;
    width: 140px; height: 70px; background: mistyrose;
  }
</style>

<div class="parent">
  부모 1
  <div class="child">자식 999</div>
</div>
<div class="sibling">형제 2</div>
\`\`\`

형제가 자식을 가린다. 브라우저가 다음과 같이 두 범위에서 따로 비교하기 때문이다.

| 비교하는 범위 | 비교하는 순서 | 결과 |
| --- | --- | --- |
| 페이지 전체 | 부모 1, 형제 2 | 형제가 부모보다 위에 그려진다 |
| 부모가 만든 쌓임 맥락 | 자식 999 | 자식은 부모 안에서만 맨 위에 그려진다 |

페이지 전체에서 비교할 때 부모와 그 자손은 모두 부모의 순서 1로 취급된다. 자식의 999는 형제의 2와 비교되지 않는다. 부모의 \`z-index: 1\`을 지우면 부모는 쌓임 맥락을 만들지 않는다. 그러면 자식의 999와 형제의 2가 페이지 전체에서 직접 비교되어 자식이 위에 그려진다.

:::warn 흔한 오해: \`z-index\`가 가장 큰 요소가 맨 위에 온다
\`z-index\`는 **같은 쌓임 맥락 안에서만** 비교한다. 자식의 숫자를 아무리 키워도 부모가 만든 쌓임 맥락의 밖에 있는 요소와는 비교되지 않는다. 이때 고칠 것은 자식의 숫자가 아니라 부모의 숫자다.
:::

\`z-index\`를 지정하지 않아도 쌓임 맥락이 생기는 경우가 있다. 다음 표는 쌓임 맥락을 만드는 대표적인 선언과, 그 요소가 밖의 요소와 비교될 때의 순서를 보여 준다.

| 쌓임 맥락을 만드는 선언 | 선언이 하는 일 | 밖에서 비교하는 순서 |
| --- | --- | --- |
| \`position\`과 \`z-index\` 숫자 | 위치와 순서를 정한다 | 그 숫자 |
| \`position: fixed\`나 \`sticky\` | 화면에 고정한다 | 0 |
| 1보다 작은 \`opacity\` | 요소 전체의 불투명도를 낮춘다 | 0 |
| \`transform\` | 이동·회전·확대해 그린다 | 0 |
| \`filter\` | 흐림이나 밝기 효과를 준다 | 0 |
| \`isolation: isolate\` | 쌓임 맥락만 만든다 | 0 |

순서가 0인 요소에도 \`position\`과 \`z-index\`를 함께 지정하면 그 숫자로 비교한다.

요소가 가려지면 다음 순서로 원인을 찾는다.

1. 가려진 요소에서 부모 쪽으로 올라가며 표에 있는 선언을 찾는다.
2. 가리고 있는 요소에서도 같은 방법으로 찾는다.
3. 찾은 요소 가운데 같은 쌓임 맥락에서 비교되는 두 요소의 순서를 확인하고, 그 숫자를 고친다. 위의 코드에서는 부모의 1과 형제의 2다.

카드 목록처럼 여러 요소로 된 부분에서 \`z-index\`를 쓸 때는 전체를 감싼 요소에 \`isolation: isolate\`를 지정한다. 그러면 안에서 쓴 숫자가 밖의 요소와 비교되지 않는다.

### 언제나 맨 위에 그려지는 최상위 레이어

대화 상자는 페이지의 모든 요소보다 위에 보여야 한다. 브라우저는 이런 요소를 페이지의 쌓임 맥락과 별도로, 페이지의 모든 요소 위에 그린다. 이 영역을 **최상위 레이어(top layer)**라 한다. \`showModal()\`로 연 \`<dialog>\`와 \`popover\` 속성을 지정해 연 요소가 여기에 그려진다.

최상위 레이어의 요소는 어떤 \`z-index\`보다 위에 있고, 조상의 \`overflow: hidden\`에도 잘리지 않는다. 그래서 [[lesson:html-disclosure-dialog]]에서 만든 대화 상자에는 큰 \`z-index\`가 필요 없다. 캐스케이드 레이어(\`@layer\`)는 CSS 규칙의 우선순위를 정하는 기능이므로 최상위 레이어와 관계가 없다.
`,
  experiment: {
    title: "부모의 순서와 자식의 순서",
    diagram: "css-stacking",
    instructions: md`
그림에는 부모와 그 안의 자식, 그리고 부모의 형제인 옆 상자가 겹쳐 있습니다. 옆 상자의 z-index는 2입니다. 값을 바꿀 때마다 맨 위에 보이는 상자를 기록하십시오.

1. 부모의 z-index를 \`auto\`로, 부모의 opacity를 1로 두고 자식의 z-index를 1, 10, 999로 바꾸십시오.
2. 자식을 999로 두고 부모의 z-index를 1로 바꾸십시오. 다음에는 3으로 바꾸십시오.
3. 부모의 z-index를 다시 \`auto\`로 두고 부모의 opacity만 0.9로 바꾸십시오.
`,
    expected: md`
1. 자식이 1이면 옆 상자가, 10이나 999이면 자식이 맨 위에 온다. 부모가 쌓임 맥락을 만들지 않으므로 자식의 숫자가 옆 상자의 2와 직접 비교된다.
2. 부모가 1이면 자식이 999여도 옆 상자가 맨 위에 온다. 부모가 쌓임 맥락을 만들어, 밖에서는 부모의 1과 옆 상자의 2가 비교되기 때문이다. 부모를 3으로 올리면 부모와 자식이 모두 옆 상자보다 위에 온다.
3. 옆 상자가 맨 위에 온다. \`opacity\`가 1보다 작으면 부모가 쌓임 맥락을 만들고, 밖에서 비교하는 순서는 0이 된다. 요소를 반투명하게 만든 뒤 그 안의 메뉴가 가려지는 문제가 이렇게 생긴다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "머리말에는 `position: sticky; top: 0; z-index: 1`이 있다. 머리말 안의 펼침 메뉴에는 `position: absolute; z-index: 9999`가 있다. 본문의 카드에는 `position: relative; z-index: 2`가 있다. 메뉴를 펼치면 카드에 가려진다. 그 이유를 쌓임 맥락으로 설명하고, 고치는 방법을 두 가지 쓰라.",
      answer: md`
머리말은 \`position\`이 \`sticky\`이고 \`z-index\` 숫자도 있으므로 쌓임 맥락을 만든다. 메뉴의 9999는 머리말이 만든 쌓임 맥락 안에서만 비교된다. 밖에서는 머리말의 순서 1과 카드의 순서 2가 비교되므로, 메뉴를 포함한 머리말 전체가 카드보다 아래에 그려진다.

고치는 방법은 다음과 같다.

- 머리말의 \`z-index\`를 카드의 2보다 큰 3으로 올린다. 메뉴의 \`z-index\`는 1이면 충분하다.
- 카드를 담은 \`main\`에 \`isolation: isolate\`를 지정한다. 카드의 2는 \`main\`이 만든 쌓임 맥락 안에서만 비교된다. 밖에서는 \`main\`의 순서 0과 머리말의 순서 1이 비교되므로 머리말이 위에 그려진다.
`,
      keyPoints: [
        "머리말이 쌓임 맥락을 만든다고 설명했다.",
        "밖에서는 머리말의 1과 카드의 2가 비교된다고 설명했다.",
        "머리말의 순서를 카드보다 크게 올리거나, 본문에 `isolation: isolate`를 지정하는 방법을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "카드 안의 배지에 `position: absolute; top: 0; right: 0`을 지정했더니, 배지가 카드가 아니라 페이지의 오른쪽 위에 놓였다. 배지를 카드의 오른쪽 위에 놓으려면 무엇을 고쳐야 하는가?",
      choices: [
        "배지에 `z-index: 1`을 지정한다.",
        "배지를 `position: relative`로 바꾼다.",
        "카드에 `position: relative`를 지정한다.",
        "카드에 `overflow: hidden`을 지정한다.",
      ],
      answer: 2,
      explanation: "`absolute`는 `position`이 `static`이 아닌 가장 가까운 조상을 기준으로 한다. 카드가 `static`이어서 페이지가 기준이 되었으므로, 카드에 `position: relative`를 지정하면 카드가 기준이 된다. `z-index`는 겹치는 순서만 바꾼다. 배지를 `relative`로 바꾸면 기준이 배지의 원래 자리가 되고, 옮기는 거리가 0이므로 원래 자리에 놓인다. `overflow: hidden`은 넘친 부분을 자를 뿐 `absolute`의 기준을 만들지 않는다.",
    },
    {
      key: "c2",
      question: "문단 하나에 `position: relative; top: 20px`을 지정했다. 바로 다음 문단은 어디에 놓이는가?",
      choices: [
        "20 px 아래로 함께 내려간다.",
        "앞 문단이 옮겨지지 않은 것처럼 원래 자리에 놓인다.",
        "앞 문단이 비운 자리로 올라온다.",
        "앞 문단과 같은 줄에 놓인다.",
      ],
      answer: 1,
      explanation: "`relative`인 요소는 원래 자리를 계속 차지하고, 그려지는 위치만 20 px 내려간다. 그래서 다음 문단은 움직이지 않고, 두 문단이 겹쳐 보일 수 있다. 다음 문단까지 함께 내리려면 `top`이 아니라 바깥 여백을 쓴다. 자리를 비워 다음 문단이 올라오게 하는 값은 `absolute`와 `fixed`다. `position`은 문단을 같은 줄에 나란히 놓는 속성이 아니다.",
    },
    {
      key: "c3",
      question: "부모에는 `position: relative; z-index: 1`이 있고, 그 자식에는 `position: relative; z-index: 500`이 있다. 부모의 형제 요소에는 `position: relative; z-index: 2`가 있다. 세 요소가 겹친 곳에서 맨 위에 보이는 것은?",
      choices: ["자식", "부모", "셋이 섞여 보인다.", "형제"],
      answer: 3,
      explanation: "부모는 `position`과 `z-index` 숫자를 함께 지정했으므로 쌓임 맥락을 만든다. 자식의 500은 그 안에서만 비교되고, 밖에서는 부모의 1과 형제의 2가 비교된다. 그래서 형제가 맨 위에 그려지고 부모와 자식은 모두 그 아래에 있다. 불투명한 요소가 겹치면 섞이지 않고 위에 있는 요소만 보인다.",
    },
    {
      key: "c4",
      question: "머리말에 `position: sticky; top: 0`을 지정했는데, 페이지를 스크롤하면 머리말이 화면 밖으로 사라진다. 머리말과 본문을 함께 감싸는 `<div>`에는 `overflow: hidden`이 있다. 머리말이 고정되지 않는 이유는?",
      choices: [
        "그 `<div>`가 스크롤의 기준이 되는데 그 안에서는 스크롤이 일어나지 않기 때문이다.",
        "`sticky`에는 `z-index`가 꼭 필요하기 때문이다.",
        "`overflow: hidden`이 머리말을 지우기 때문이다.",
        "`sticky`는 `<body>`의 바로 아래에 있는 요소에서만 쓸 수 있는 값이기 때문이다.",
      ],
      answer: 0,
      explanation: "`overflow`가 `hidden`이나 `auto`인 조상은 `sticky`의 기준이 된다. 실제로 스크롤되는 것은 그 `<div>`가 아니라 페이지이므로, 머리말은 `<div>`와 함께 화면 밖으로 나간다. `overflow: clip`으로 바꾸면 기준이 바뀌지 않아 머리말이 고정된다.\n\n`z-index`는 겹치는 순서만 정하므로 `sticky`에 꼭 필요하지 않다. `overflow: hidden`은 요소의 영역을 벗어난 부분만 자른다. `sticky`는 `<body>`의 바로 아래가 아닌 요소에도 쓸 수 있다.",
    },
    {
      key: "c5",
      question: "`position`을 지정하지 않아 `static`인 요소에 `z-index: 10`만 추가했다. 이 요소의 겹치는 순서는 어떻게 되는가?",
      choices: [
        "맨 위로 온다.",
        "페이지에서 사라진다.",
        "Flexbox나 Grid의 자식이 아니면 바뀌지 않는다.",
        "자동으로 `position: relative`가 되어 맨 위로 온다.",
      ],
      answer: 2,
      explanation: "`z-index`는 `position`이 `static`이 아닌 요소와 Flexbox, Grid의 자식에만 적용된다. 그 밖의 요소에서는 선언이 적용되지 않으므로 순서가 바뀌지 않고, 요소가 사라지지도 않는다. `z-index`를 지정해도 `position`의 값은 자동으로 바뀌지 않는다. 순서를 바꾸려면 `position: relative`를 함께 지정한다.",
    },
  ],
  references: [
    { title: "MDN · 포지셔닝", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Positioning", note: "다섯 값을 차례로 바꾸어 보는 예제" },
    { title: "MDN · 쌓임 맥락", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_positioned_layout/Stacking_context", note: "쌓임 맥락을 만드는 조건의 전체 목록" },
    { title: "MDN · 최상위 레이어", url: "https://developer.mozilla.org/en-US/docs/Glossary/Top_layer", note: "대화 상자와 팝오버가 그려지는 최상위 레이어의 정의 (영문)" },
  ],
});
