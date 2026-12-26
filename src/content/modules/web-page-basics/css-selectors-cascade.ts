import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-selectors-cascade";

export default defineLesson({
  id: "css-selectors-cascade",
  title: "CSS 선택자와 우선순위",
  tier: "core",
  requires: ["html-structure-semantics"],
  goal: "모양을 바꿀 요소만 선택하는 CSS 선택자를 작성하고, 여러 규칙이 겹칠 때 명시도를 계산해 어느 규칙이 적용되는지 판정한다.",
  why: "웹 페이지에서 버튼 하나의 색만 바꾸려 했는데 다른 버튼까지 바뀌거나, 색을 바꾸는 코드를 추가했는데 화면이 그대로인 일이 흔하다. 앞의 문제는 대상을 넓게 지정했기 때문이고, 뒤의 문제는 같은 버튼의 색을 정하는 다른 코드가 우선 적용되기 때문이다. 대상을 지정하는 방법과 적용 순서를 알면 값을 여러 번 바꿔 보지 않고 원인을 찾을 수 있다.",
  body: md`
### CSS 규칙의 구성

CSS는 웹 페이지의 색, 크기, 위치 같은 모양을 정하는 언어다. HTML의 \`<style>\` 요소나 별도의 CSS 파일에 **CSS 규칙(rule)**을 차례로 작성한다. 규칙마다 모양을 바꿀 요소를 먼저 지정하고, 중괄호 \`{ }\` 안에 적용할 모양을 작성한다. 다음 규칙은 가격을 진한 빨간색의 굵은 글씨로 표시한다.

\`\`\`css
.price {
  color: crimson;
  font-weight: 700;
}
\`\`\`

| 코드 | 이름 | 뜻 |
| --- | --- | --- |
| \`.price\` | **선택자(selector)** | 규칙을 적용할 요소를 지정하는 표기 |
| \`color\`, \`font-weight\` | **CSS 속성(property)** | 변경할 모양의 종류. 글자색과 글자의 굵기 |
| \`crimson\`, \`700\` | 값(value) | 진한 빨간색과 굵은 글씨. 보통 글씨는 \`400\` |
| \`color: crimson;\` | **선언(declaration)** | CSS 속성에 값을 지정하는 코드. 세미콜론으로 끝낸다 |

HTML 속성(attribute)은 여는 태그에 작성하는 추가 정보로, CSS 속성과 다르다.

CSS 속성의 이름이나 값이 잘못되면 브라우저는 오류를 표시하지 않고 **그 선언만 무시한다**. 예를 들어 너비는 \`width: 300px\`처럼 길이의 단위 \`px\`(픽셀)를 붙여야 한다. \`width: 300\`은 무시되고, 같은 규칙의 다른 선언은 적용된다.

### 요소를 선택하는 방법

요소를 구별하는 이름은 HTML의 \`class\`와 \`id\` 속성으로 지정한다.

- **클래스(class)**: 여러 요소에 같이 쓸 수 있는 이름이다. \`class="tag new"\`처럼 공백으로 구분하면 클래스 두 개를 지정한다.
- **id(identifier)**: 한 문서에서 요소 하나에만 쓰는 이름이다.

포함 관계로도 선택한다. 어떤 요소를 안에 포함하는 모든 바깥 요소를 **조상 요소(ancestor)**, 안에 포함된 모든 요소를 **자손 요소(descendant)**라 한다. 부모가 같은 요소는 **형제 요소(sibling)**라 한다. 다음 HTML에서 선택자마다 어떤 요소를 선택하는지 비교한다.

\`\`\`html
<nav>
  <ul>
    <li><a href="/">홈</a></li>
    <li class="done"><a href="/notice">공지</a></li>
  </ul>
</nav>
<h2 id="title">새 상품</h2>
<p>컵과 접시를 등록했다.</p>
<p class="tag new">할인</p>
<input type="email">
\`\`\`

| 선택자 | 선택하는 요소 | 위 HTML의 결과 |
| --- | --- | --- |
| \`p\` | 모든 \`p\` | 문단 두 개 |
| \`.tag\` | 클래스 \`tag\`가 있는 요소 | '할인' 문단 |
| \`#title\` | \`id\`가 \`title\`인 요소 | '새 상품' 제목 |
| \`[type="email"]\` | HTML 속성 \`type\`의 값이 \`email\`인 요소 | 입력 칸 |
| \`h2, p\` | 둘 가운데 하나에 해당하는 요소 | 제목과 문단 두 개 |
| \`nav a\` | \`nav\`의 자손인 모든 \`a\` | 링크 두 개 |
| \`ul > li\` | \`ul\`의 자식인 \`li\` | 항목 두 개 |
| \`h2 + p\` | \`h2\` 바로 다음의 형제인 \`p\` | '컵과 접시' 문단 |
| \`.tag.new\` | 두 클래스가 모두 있는 요소 | '할인' 문단 |
| \`li:first-child\` | 형제 가운데 첫 번째인 \`li\` | '홈' 항목 |
| \`li:not(.done)\` | 클래스 \`done\`이 없는 \`li\` | '홈' 항목 |
| \`a:hover\` | 마우스 포인터가 위에 있는 링크 | 조작할 때 정해진다 |
| \`a:focus-visible\` | Tab 키로 이동한 링크 | 조작할 때 정해진다 |

\`:first-child\`와 \`:hover\`처럼 콜론으로 시작해 위치나 상태를 지정하는 선택자를 **가상 클래스(pseudo-class)**라 한다. 태그 이름에 다른 선택자를 붙이면 둘을 모두 만족하는 요소만 선택한다. \`p.tag\`는 클래스 \`tag\`가 있는 \`p\`다.

공백이 있으면 뜻이 달라진다. \`.tag.new\`는 한 요소에 두 클래스가 모두 있을 때 선택한다. \`.tag .new\`는 \`tag\`의 **자손**인 \`new\`를 선택하므로, 위 HTML에는 해당하는 요소가 없다.

### 규칙이 겹칠 때

한 요소의 같은 CSS 속성을 여러 규칙이 다르게 정하면 하나만 적용된다. 브라우저가 적용할 값을 정하는 과정을 **캐스케이드(cascade)**라 하며, 다음 순서로 비교한다.

1. **명시도(specificity)**가 높은 규칙을 적용한다. 명시도는 선택자의 종류와 개수로 계산하는 우선순위다.
2. 명시도가 같으면 CSS에서 **뒤에 작성한** 규칙을 적용한다.

명시도는 선택자를 세 종류로 나누어 개수를 센 다음 \`1-0-1\`처럼 세 수로 표기한다.

| 자리 | 세는 것 | 예 |
| --- | --- | --- |
| 첫째 | id | \`#notice\` |
| 둘째 | 클래스, HTML 속성, 가상 클래스 | \`.card\`, \`[type="email"]\`, \`:first-child\` |
| 셋째 | 태그 이름 | \`p\`, \`li\` |

\`#notice p\`에는 id와 태그 이름이 하나씩 있으므로 1-0-1이다. 첫째 자리부터 비교해 큰 쪽의 명시도가 높고, 같을 때만 다음 자리를 비교한다. 따라서 클래스가 열 개인 0-10-0도 id가 하나인 1-0-0보다 낮다.

다음 페이지에서 두 문장이 어떤 색인지 확인한다. 네 색은 차례로 진한 빨간색, 파란색, 초록색, 회색이다. \`/*\`와 \`*/\` 사이는 결과에 영향을 주지 않는 설명인 **주석(comment)**이며, 여기에는 명시도를 표기했다.

\`\`\`html-run
<style>
  #notice p    { color: crimson; }    /* 1-0-1 */
  .box .text   { color: royalblue; }  /* 0-2-0 */
  p.text       { color: seagreen; }   /* 0-1-1 */
  p            { color: gray; }       /* 0-0-1 */
</style>

<div id="notice" class="box">
  <p class="text">첫째 문장: 규칙 네 개가 모두 이 요소를 선택한다.</p>
</div>
<div class="box">
  <p class="text">둘째 문장: 뒤의 규칙 세 개만 이 요소를 선택한다.</p>
</div>
\`\`\`

첫째 문장에는 첫째 자리가 1인 \`#notice p\`가 적용되어 진한 빨간색이다. 둘째 문장은 \`id\`가 \`notice\`인 요소 안에 있지 않다. 나머지 세 규칙 가운데 둘째 자리가 2로 가장 큰 \`.box .text\`가 적용되어 파란색이다.

\`p\` 규칙은 가장 뒤에 있지만 명시도가 낮아 적용되지 않는다. 작성한 순서는 다음처럼 명시도가 같을 때만 비교한다.

\`\`\`css
.button  { background-color: lightgray; }  /* 연한 회색 배경, 0-1-0 */
.primary { background-color: royalblue; }  /* 파란색 배경, 0-1-0 */
\`\`\`

\`<button class="primary button">\`의 배경은 뒤에 작성한 \`.primary\`의 파란색이다. HTML의 \`class\`에 나열한 순서는 영향을 주지 않는다.

다음 세 가지는 위의 계산과 다르다.

- \`:not()\`은 괄호 안의 선택자만 센다. \`li:not(.done)\`은 0-1-1이다.
- \`<p style="color: green">\`처럼 \`style\` 속성에 작성한 선언은 모든 선택자보다 우선 적용된다.
- \`color: green !important\`처럼 \`!important\`를 붙인 선언은 \`style\` 속성보다도 우선 적용된다. 이 선언을 바꾸려면 또 \`!important\`가 필요하므로, 원인을 찾아 선택자를 고치는 편이 낫다.

### 상속

부모 요소에 지정한 CSS 값이 자식 요소에도 적용되는 것을 **상속(inheritance)**이라 한다. 상속되는지는 CSS 속성마다 다르다.

| 구분 | CSS 속성의 예 |
| --- | --- |
| 상속된다 | \`color\`, \`font-size\`(글자 크기), \`line-height\`(줄 높이) |
| 상속되지 않는다 | \`border\`(테두리), \`padding\`(안쪽 여백), \`width\`, \`background-color\` |

:::warn 흔한 오해: 부모를 id로 선택해 색을 정하면 자식도 항상 그 색이다
상속된 값은 같은 속성을 정하는 규칙이 그 요소를 **직접 선택하지 않을 때만** 쓰인다. \`#notice { color: crimson; }\`이 있어도 \`p { color: gray; }\`가 있으면 안쪽의 \`p\`는 회색이다. 명시도가 가장 낮은 규칙이라도 요소를 직접 선택하면 상속된 값보다 우선 적용된다.
:::

### 다시 바꾸기 쉬운 CSS

명시도가 높은 선택자로 정한 모양을 나중에 바꾸려면 더 높은 명시도가 필요하다. 다음 두 가지를 지키면 이런 일이 줄어든다.

- 클래스 하나로 된 선택자를 쓴다. \`#main div.list ul li a\`(1-1-4)보다 \`.menu-link\`(0-1-0)가 바꾸기 쉽다.
- 일부만 다른 모양은 위의 \`.primary\`처럼 클래스를 추가해 정한다. 명시도가 같으므로 뒤에 작성하면 적용된다.

적용되지 않은 선언은 브라우저의 **개발자 도구(developer tools)**에서 찾는다. F12 키로 열고 요소 탭에서 요소를 선택하면, 그 요소를 선택하는 규칙이 우선순위 순서로 나온다. 적용되지 않은 선언에는 취소선이 표시된다. 크기와 여백은 [[lesson:css-box-model]]에서 다룬다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`id`가 `form`인 요소 안에 `<button class=\"button primary\">저장</button>`이 있다. CSS에는 `.button { background: gray; }`를 작성하고, 그 뒤에 `.primary { background: blue; }`를 작성했다. `background`는 배경을 정하는 CSS 속성이다. 그런데 버튼의 배경은 회색이다. 다른 CSS 파일을 확인하니 `#form .button { background: gray; }`가 있었다.\n\n명시도를 계산해 회색으로 표시되는 이유를 설명하라. 그리고 `!important`를 쓰거나 id 선택자를 추가하지 않고 파란색으로 바꾸는 방법을 하나 쓰라.",
      answer: md`
\`.primary\`에는 클래스가 하나 있으므로 명시도가 0-1-0이다. \`#form .button\`에는 id와 클래스가 하나씩 있으므로 1-1-0이다. 첫째 자리인 id의 개수가 다르므로 작성한 순서는 비교하지 않는다. 명시도가 높은 \`#form .button\`이 적용되어 회색으로 표시된다.

\`#form .button\`에서 id를 없애 \`.button\`으로 바꾼다. 명시도가 0-1-0으로 낮아져 \`.primary\`와 같아지므로, 두 규칙 가운데 뒤에 작성한 것이 적용된다. 이때 \`.primary\`도 \`.button.primary\`(0-2-0)로 바꾸면 작성한 순서와 관계없이 파란색이 적용된다. id를 없애지 않고 \`.button.primary\`로만 바꾸면 1-1-0보다 낮으므로 여전히 회색이다. \`.primary\`를 \`#form .primary\`(1-1-0)로 높이는 방법은 권하지 않는다. 명시도가 같아질 뿐이고, 다른 모양의 버튼을 추가할 때마다 id를 붙여야 한다.
`,
      keyPoints: [
        "`.primary`의 명시도를 0-1-0, `#form .button`의 명시도를 1-1-0으로 계산했다.",
        "첫째 자리(id의 개수)가 다르므로 작성한 순서와 관계없다고 설명했다.",
        "`#form .button`에서 id를 없애 명시도를 낮추는 방법을 제시했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`.menu .item`은 두 클래스 사이에 공백이 있고, `.menu.item`은 붙여 썼다. 두 선택자가 선택하는 요소는 어떻게 다른가?",
      choices: [
        "앞의 것은 `menu`의 자식만, 뒤의 것은 `menu`의 모든 자손을 선택한다.",
        "앞의 것은 `menu` 안에 있는 `item`을, 뒤의 것은 두 클래스가 모두 있는 요소를 선택한다.",
        "앞의 것은 두 클래스 가운데 하나라도 있는 요소를, 뒤의 것은 둘 다 있는 요소를 선택한다.",
        "선택하는 요소는 같고 명시도만 다르다.",
      ],
      answer: 1,
      explanation: "선택자 사이의 공백은 앞 요소의 자손을 선택한다는 뜻이다. 공백 없이 붙여 쓰면 한 요소가 두 조건을 모두 만족해야 한다. 자식만 선택하려면 `.menu > .item`처럼 `>`를 쓴다. 두 클래스 가운데 하나라도 있는 요소를 선택하려면 `.menu, .item`처럼 쉼표를 쓴다. 명시도는 둘 다 클래스가 두 개이므로 0-2-0으로 같다.",
    },
    {
      key: "c2",
      question: "다음 가운데 명시도가 가장 높은 선택자는?",
      choices: ["`ul li a`", "`.menu .item .link`", "`li.item a.link`", "`#menu a`"],
      answer: 3,
      explanation: "`#menu a`에는 id와 태그 이름이 하나씩 있으므로 명시도가 1-0-1이다. 나머지는 차례로 0-0-3, 0-3-0, 0-2-2이며 첫째 자리가 모두 0이다. 첫째 자리가 다르면 뒤의 자리는 비교하지 않으므로, 클래스가 세 개인 `.menu .item .link`도 `#menu a`보다 낮다. 선택자의 길이나 전체 개수로 비교하지 않는다.",
    },
    {
      key: "c3",
      question: "CSS에 `#box { color: red; }`와 `p { color: green; }`이 있다. HTML이 `<div id=\"box\"><p>안내</p></div>`일 때 '안내'의 글자색은?",
      choices: [
        "빨간색. `id` 선택자의 명시도가 더 높다.",
        "검은색. 두 규칙이 겹쳐 모두 무시된다.",
        "초록색. `p`를 직접 선택한 규칙이 상속된 값보다 우선 적용된다.",
        "빨간색. 부모의 규칙이 자식의 규칙보다 우선 적용된다.",
      ],
      answer: 2,
      explanation: "`p { color: green; }`이 `p`를 직접 선택하므로 초록색이다. `#box`는 `div`를 선택하는 규칙이며, 그 색은 `p`에 상속될 수 있을 뿐이다. 상속된 값은 요소를 직접 선택한 규칙이 없을 때만 쓰인다. 명시도는 같은 요소를 선택하는 규칙끼리 비교하므로, `#box`의 명시도가 높다는 것은 이유가 되지 않는다. 부모의 규칙이 우선하지도 않고, 겹친 규칙이 모두 무시되지도 않는다.",
    },
    {
      key: "c4",
      question: "CSS에 `.a { color: red; }`를 작성하고 다음 줄에 `.b { color: blue; }`를 작성했다. `<p class=\"b a\">안내</p>`의 글자색은?",
      choices: [
        "빨간색. HTML의 `class`에서 `a`가 뒤에 있다.",
        "파란색. 명시도가 같고 CSS에서 `.b`가 뒤에 있다.",
        "빨간색. `a`가 알파벳 순서로 앞선다.",
        "파란색. HTML의 `class`에서 `b`가 앞에 있다.",
      ],
      answer: 1,
      explanation: "두 선택자의 명시도는 0-1-0으로 같다. 명시도가 같으면 CSS에서 뒤에 작성한 규칙을 적용하므로 `.b`의 파란색이다. HTML의 `class`에 나열한 순서와 이름의 알파벳 순서는 결과에 영향을 주지 않는다. `class=\"a b\"`로 바꾸어도 파란색이다.",
    },
    {
      key: "c5",
      question: "`padding`은 안쪽 여백의 크기를 정하는 CSS 속성이다. `.card { padding: 16; color: navy; }`를 작성했더니 글자색만 남색으로 바뀌고 여백은 그대로다. 이유는?",
      choices: [
        "길이에 단위가 없어 브라우저가 `padding` 선언만 무시했다.",
        "`padding`은 상속되지 않는 속성이다.",
        "`color`의 명시도가 `padding`보다 높다.",
        "선언 두 개를 한 줄에 작성하면 하나만 적용된다.",
      ],
      answer: 0,
      explanation: "길이에는 `16px`처럼 단위가 필요하다. 브라우저는 값이 잘못된 `padding` 선언만 무시하고 `color` 선언은 적용한다. 상속은 부모의 값이 자식에 적용되는지를 정하므로, `.card`에 직접 지정한 값과는 관계없다. 명시도는 선택자로 계산하며 같은 속성을 정하는 규칙끼리만 비교한다. 선언은 세미콜론으로 구분하면 한 줄에 여러 개를 작성할 수 있다.",
    },
  ],
  references: [
    { title: "MDN · CSS 선택자", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_selectors", note: "선택자의 종류를 모두 모은 목록" },
    { title: "MDN · 명시도", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_cascade/Specificity", note: "명시도를 계산하는 규칙과 예외" },
    { title: "MDN · Handling conflicts", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Handling_conflicts", note: "캐스케이드와 상속을 예제로 배우는 입문 문서(영문)" },
  ],
});
