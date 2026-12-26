import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-debugging";

export default defineLesson({
  id: "css-debugging",
  title: "CSS가 적용되지 않을 때",
  tier: "supplement",
  requires: ["css-position-stacking", "css-variables-calc"],
  goal: "CSS가 예상대로 적용되지 않을 때 개발자 도구로 네 단계를 확인해 원인을 찾고, 잘못 작성한 선언과 가로 넘침을 고친다.",
  why: "CSS를 잘못 작성해도 브라우저는 화면에 오류 메시지를 표시하지 않는다. 원인을 모른 채 값을 여러 개 바꾸면, 고쳐지더라도 이유를 알 수 없고 다른 부분의 모양이 달라지기도 한다. 확인하는 순서를 정해 두면 원인을 먼저 찾고 필요한 곳만 고칠 수 있다.",
  body: md`
제목의 글자색을 빨간색으로 지정했는데 화면에서는 검은색 그대로인 경우가 있다. 화면만 보아서는 선택자가 틀렸는지, 값이 틀렸는지, 다른 규칙이 적용되었는지 구분할 수 없다. 이 레슨은 브라우저의 개발자 도구로 원인을 찾는 순서를 다룬다.

### 개발자 도구에서 볼 곳

**개발자 도구(developer tools)**는 현재 페이지의 HTML과 각 요소에 적용된 CSS를 보여 주는 브라우저의 기능이다. Windows에서는 F12 키로 연다. 화면의 요소를 마우스 오른쪽 버튼으로 누르고 '검사'를 선택하면 그 요소가 선택된 상태로 열린다.

다음 표는 이 레슨에서 사용하는 세 곳이다. 이름은 Chrome 기준이며 브라우저마다 조금 다르다.

| 위치 | 보여 주는 것 |
| --- | --- |
| 요소(Elements) 탭의 스타일(Styles) | 선택한 요소와 선택자가 맞는 규칙의 목록 |
| 요소(Elements) 탭의 계산됨(Computed) | 모든 규칙을 비교해 최종으로 정한 속성의 값. **계산된 값(computed value)**이라 한다 |
| 콘솔(Console) 탭 | 입력한 JavaScript 코드의 실행 결과와 페이지가 출력한 내용 |

### 원인을 찾는 네 단계

문제가 있는 요소를 선택하고 다음 표의 1번부터 차례로 확인한다. 앞 단계에서 문제를 찾으면 그것부터 고친다.

| 확인할 것 | 문제가 있을 때의 표시 | 원인 |
| --- | --- | --- |
| 1. 작성한 규칙이 스타일 목록에 있는가 | 규칙이 없다 | 선택자가 요소와 맞지 않거나, CSS 파일을 불러오지 못했거나, 앞 규칙을 닫는 \`}\`가 없다 |
| 2. 속성 이름과 값이 올바른가 | 선언에 취소선과 경고 표시(느낌표가 있는 삼각형)가 있다 | 이름이나 값이 잘못되어 브라우저가 무시했다 |
| 3. 다른 선언이 우선 적용되었는가 | 선언에 취소선만 있다 | 명시도(선택자의 종류로 정해지는 우선순위)가 더 높은 선언이나, 명시도가 같고 뒤에 작성된 선언이 적용되었다 |
| 4. 계산된 값이 맞는데도 화면이 다른가 | 취소선이 없다 | 현재 배치 방식에서 효과가 없는 속성이거나, 부모의 크기가 결과를 정한다 |

다음은 \`<p class="notice">\` 요소를 꾸미려고 작성한 CSS다. 단계마다 해당하는 문제가 하나씩 있다.

\`\`\`css
/* 일부러 틀린 코드 */
.notise { padding: 8px; }
.notice { width: 200; }
.notice { color: red; align-items: center; }
.notice { color: blue; }
\`\`\`

| 선언 | 개발자 도구의 표시 | 단계와 고치는 방법 |
| --- | --- | --- |
| \`padding: 8px\` | 규칙이 목록에 없다 | 1단계. 선택자의 철자를 \`.notice\`로 고친다 |
| \`width: 200\` | 취소선과 경고 표시 | 2단계. 단위를 붙여 \`200px\`로 고친다 |
| \`color: red\` | 취소선만 있다 | 3단계. 뒤에 작성된 \`color: blue\`가 적용되었다. 둘 중 하나를 지운다 |
| \`align-items: center\` | 취소선이 없다 | 4단계. Flexbox나 Grid에서만 효과가 있으므로 \`display: flex\`를 추가한다 |

### 오류 메시지 없이 무시되는 선언

2단계에 해당하는 경우다. 브라우저는 이름이나 값이 잘못된 선언을 오류 메시지 없이 무시하고 다음 선언을 읽는다. 그래서 같은 규칙 안의 나머지 선언은 적용된다. 다음 표는 자주 하는 실수다.

| 잘못된 선언 | 무시되는 이유 | 고친 선언 |
| --- | --- | --- |
| \`width: 200\` | 단위가 없다. 길이의 단위는 값이 0일 때만 생략할 수 있다 | \`width: 200px\` |
| \`margin: 10 px\` | 수와 단위 사이에 공백이 있다 | \`margin: 10px\` |
| \`padding: -5px\` | 안쪽 여백에는 음수를 지정할 수 없다 | \`padding: 5px\` |
| \`color: #12345\` | 16진수 색은 3, 4, 6, 8자리로만 표기한다 | \`color: #123456\` |
| \`width: calc(100% -20px)\` | 빼기 기호의 양옆에 공백이 있어야 한다 | \`width: calc(100% - 20px)\` |

선언의 끝을 나타내는 세미콜론(\`;\`)이 빠지면 **두 선언이 모두** 무시된다. 다음 CSS에서는 \`red\` 뒤에 세미콜론이 없다.

\`\`\`css
/* 일부러 틀린 코드 */
.title {
  color: red
  padding: 8px;
  margin: 0;
}
\`\`\`

줄을 바꾸어도 선언은 끝나지 않는다. 브라우저는 다음 세미콜론까지 읽으므로 \`color\`의 값을 \`red padding: 8px\`로 판단한다. 이 값은 올바른 색이 아니므로 \`color\`와 \`padding\`이 함께 무시된다. \`margin: 0\`은 별도의 선언이므로 적용된다.

이 사이트의 실습과 실행할 수 있는 예제는 무시된 선언을 실행 화면 아래에 표시한다. 다른 페이지에서는 콘솔에 \`CSS.supports("width", "200")\`처럼 속성 이름과 값을 입력해 확인한다. 올바른 선언이면 \`true\`(참), 아니면 \`false\`(거짓)가 표시된다. \`"200"\`은 단위가 없으므로 \`false\`이고, \`"200px"\`은 \`true\`다.

### 올바르게 작성했지만 적용되지 않는 선언

4단계에 해당하는 경우다. 속성마다 효과가 있는 배치 방식이 정해져 있다. 조건에 맞지 않으면 값이 올바르고 취소선이 없어도 화면은 달라지지 않는다. Chrome은 이런 선언 가운데 일부를 흐리게 표시하고 옆에 안내 아이콘을 붙인다. 아이콘에 마우스를 올리면 이유가 나온다.

| 선언 | 적용되지 않는 이유 | 고치는 방법 |
| --- | --- | --- |
| \`<span>\`의 \`width\`, \`height\`, 위아래 \`margin\` | \`<span>\`은 문장 안에서 텍스트와 함께 배치되는 인라인 요소이고, 그 크기는 텍스트가 정한다 | \`display: inline-block\`을 지정한다 |
| \`top\`, \`z-index\` | \`position\`이 초깃값인 \`static\`이다 | \`position: relative\` 등을 지정한다 |
| \`align-items\`, \`gap\` | 부모가 블록 배치를 사용한다 | 부모에 \`display: flex\`나 \`grid\`를 지정한다 |
| \`justify-content\` | 자식이 부모의 너비를 모두 차지해 나눌 빈 공간이 없다 | 자식의 \`flex: 1\`이나 \`width\`를 고친다 |
| \`height: 50%\` | 부모의 높이가 \`auto\`라서 50%를 계산할 기준이 없다 | 부모의 높이를 지정한다 |
| \`text-overflow: ellipsis\` | \`overflow\`가 \`visible\`이라서 넘친 텍스트를 자르지 않는다 | \`overflow: hidden\`을 지정한다 |

요소의 선언에서 문제를 찾지 못하면 **부모**의 \`display\`와 크기를 확인한다. 표의 \`height: 50%\`처럼 부모에 따라 결과가 달라지는 속성이 많기 때문이다.

### 가로 넘침을 만드는 요소 찾기

휴대폰에서 페이지가 좌우로도 스크롤되는 경우가 있다. 요소의 오른쪽 끝이 화면의 오른쪽 끝을 넘어 생기는 현상이며, **가로 넘침(horizontal overflow)**이라 한다. 고치려면 어느 요소가 넘쳤는지 먼저 찾아야 한다.

다음 예제에는 너비가 5,000px인 배너가 있다. \`<script>\` 안의 코드는 화면을 넘은 요소의 태그 이름과 클래스를 출력한다. 이 코드만 \`<script>\` 태그를 빼고 콘솔에 붙여 넣은 뒤 Enter 키를 누르면 다른 페이지에서도 사용할 수 있다. 붙여 넣을 때 경고가 나오면, 경고에 적힌 문구를 입력하고 Enter 키를 누른 뒤 다시 붙여 넣는다.

\`\`\`html-run
<div class="page">
  <p class="intro">예제 상점에 오신 것을 환영합니다.</p>
  <div class="banner" style="width: 5000px; background: gold">배너</div>
</div>

<script>
  const width = document.documentElement.clientWidth;
  for (const el of document.querySelectorAll("body *")) {
    if (el.getBoundingClientRect().right > width) console.log(el.tagName, el.className);
  }
</script>
\`\`\`
\`\`\`output
DIV banner
\`\`\`

JavaScript 문법을 몰라도 각 부분이 하는 일은 다음과 같이 이해하면 된다.

- \`document.documentElement.clientWidth\`: 세로 스크롤바를 뺀 화면의 너비다. 이 값을 \`width\`라는 이름으로 저장한다.
- \`for (const el of …)\`: \`body *\`에 맞는 요소, 곧 \`<body>\` 안의 모든 요소를 하나씩 \`el\`에 저장하며 중괄호 안의 코드를 반복한다.
- \`el.getBoundingClientRect().right\`: 화면의 왼쪽 끝에서 요소의 오른쪽 끝까지의 거리다.
- \`if (… > width) console.log(…)\`: 그 거리가 화면의 너비보다 크면 태그 이름과 클래스를 출력한다.

배너의 오른쪽 끝은 5,000px 이상 떨어져 있어 화면의 너비보다 크다. 그래서 태그 이름 \`DIV\`와 클래스 \`banner\`가 출력된다. 태그 이름은 대문자로 나온다. 나머지 요소는 화면 안에 있으므로 출력되지 않는다.

찾은 요소가 넓어진 원인은 대개 다음 가운데 하나다.

| 원인 | 화면보다 넓어지는 이유 | 고치는 방법 |
| --- | --- | --- |
| 고정된 \`width\` | 화면이 좁아져도 너비가 그대로다 | \`max-width: 100%\`를 지정한다 |
| \`width: 100vw\` | 세로 스크롤바의 너비까지 포함한다 | \`width: 100%\`로 바꾼다 |
| 공백이 없는 긴 주소 | 줄을 바꿀 위치가 없다 | \`overflow-wrap: anywhere\`를 지정한다 |
| 이미지 | 원래 크기로 표시된다 | \`max-width: 100%\`와 \`height: auto\`를 지정한다 |
| 표, \`<pre>\` | 표의 열은 내용의 최소 너비보다 좁아지지 않고, \`<pre>\`는 긴 줄을 나누지 않는다 | 표를 감싼 요소나 \`<pre>\`에 \`overflow-x: auto\`를 지정한다 |
| 한 줄로 배치한 Flexbox | 자식의 너비를 더한 값이 부모보다 크다 | \`flex-wrap: wrap\`을 지정한다 |
| Flexbox와 Grid의 자식 | \`min-width\`가 초깃값 \`auto\`이면 내용의 최소 너비보다 줄어들지 않는다 | 자식에 \`min-width: 0\`을 지정한다 |

넘친 요소를 화면에서 확인하려면 \`* { outline: 1px solid red; }\`를 잠시 추가한다. \`outline\`은 테두리 바깥에 선을 그리는 속성이다. \`border\`와 달리 공간을 차지하지 않으므로 배치를 바꾸지 않고 모든 요소의 경계를 볼 수 있다.

:::warn 흔한 오해: \`body\`에 \`overflow-x: hidden\`을 지정하면 해결된다
이 선언은 넘친 부분을 숨길 뿐 요소의 너비를 줄이지 않는다. 사용자는 잘린 버튼이나 문장을 볼 수 없다. 또 \`overflow\`를 지정한 요소가 스크롤의 기준이 되면 그 안의 \`position: sticky\`가 예상대로 고정되지 않기도 한다. 숨기지 말고 넘친 요소를 찾아 고친다.
:::

### 하나씩 바꾸고 다른 조건에서도 확인하기

1. 값은 한 번에 하나만 바꾸고 결과를 확인한다. 효과가 없으면 원래 값으로 되돌린다. 여러 값을 함께 바꾸면 어느 변경으로 해결되었는지 알 수 없다.
2. 원인을 찾지 못하면 HTML과 CSS를 조금씩 지운다. 어떤 부분을 지웠을 때 문제가 사라지면 원인은 그 부분과 관계있다.
3. 고친 뒤에는 긴 이름, 항목이 없는 목록, 너비 320px 화면, 200%로 키운 글자, 어두운 테마에서도 확인한다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`<span class=\"badge\">`에 다음 CSS를 적용했다. `.badge { display: inline; width: 80px color: white; background: crimson; margin-top: 10px; }` 적용되지 않는 선언을 모두 찾아 이유를 쓰고, 너비·글자색·위쪽 여백이 모두 적용되도록 고치라.",
      answer: md`
- \`width: 80px color: white;\`: \`80px\` 뒤에 세미콜론이 없어 선언 하나로 읽힌다. \`80px color: white\`는 올바른 너비가 아니므로 무시되고, 너비와 글자색이 모두 적용되지 않는다.
- \`margin-top: 10px\`: 값은 올바르지만, 인라인 요소의 위아래 바깥 여백은 배치에 영향을 주지 않는다.
- 세미콜론만 추가하면 글자색은 적용되지만 너비는 여전히 적용되지 않는다. 인라인 요소의 너비는 안의 텍스트가 정하기 때문이다. 그래서 \`display\`도 \`inline-block\`으로 바꾼다.

\`\`\`css
.badge { display: inline-block; width: 80px; color: white; background: crimson; margin-top: 10px; }
\`\`\`
`,
      keyPoints: [
        "세미콜론이 빠져 `width`와 `color`가 모두 무시되었다고 썼다.",
        "인라인 요소에는 너비와 위쪽 바깥 여백이 적용되지 않는다고 썼다.",
        "세미콜론을 추가하고 `display`를 `inline-block`으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "개발자 도구에서 요소를 선택했더니, 그 요소를 꾸미려고 작성한 규칙이 스타일 목록에 없다. 가장 먼저 확인할 원인은?",
      choices: ["명시도가 더 높은 다른 선언이 우선 적용되었다.", "선택자가 그 요소와 맞지 않는다.", "부모의 높이가 `auto`다.", "값에 단위가 없다."],
      answer: 1,
      explanation: "스타일 목록에는 선택한 요소와 선택자가 맞는 규칙만 표시된다. 그래서 규칙이 없으면 선택자가 요소와 맞는지부터 확인한다. 다른 선언이 우선 적용되었거나 값에 단위가 없는 경우에는 규칙이 목록에 남고 그 선언에 취소선이 표시된다. 부모의 높이가 `auto`인 것은 `height: 50%` 같은 값의 계산에 영향을 줄 뿐, 규칙이 목록에 표시되는지와는 관계없다.",
    },
    {
      key: "c2",
      question: "`p { color: navy padding: 8px; margin: 0; }`에서 적용되는 선언은?",
      choices: ["세 선언 모두", "`padding`과 `margin`", "`margin`만", "없음"],
      answer: 2,
      explanation: "`navy` 뒤에 세미콜론이 없으므로 브라우저는 `color: navy padding: 8px`을 선언 하나로 읽는다. 올바른 색이 아니므로 이 선언은 무시되고, `color`와 `padding`이 모두 적용되지 않는다. `margin: 0`은 그다음의 별도 선언이므로 적용된다. 잘못된 선언이 하나 있어도 규칙 전체가 무시되지는 않으므로 '없음'은 답이 아니다.",
    },
    {
      key: "c3",
      question: "`display: flex`인 부모에 `justify-content: center`를 지정했는데 자식의 위치가 달라지지 않는다. 자식에는 `flex: 1`이 지정되어 있다. 이유는?",
      choices: [
        "자식이 부모의 너비를 모두 차지해 나눌 빈 공간이 없다.",
        "`justify-content`는 세로 방향의 위치만 바꾼다.",
        "`align-items`를 함께 지정해야 적용된다.",
        "부모에 `position`을 지정하지 않았다.",
      ],
      answer: 0,
      explanation: "`justify-content`는 자식을 배치하고 남은 빈 공간을 나누는 속성이다. `flex: 1`인 자식은 남은 공간까지 모두 차지하므로 나눌 공간이 없다. 가운데에 배치하려면 자식의 `flex: 1`을 지운다. `justify-content`는 주축 방향으로 정렬하며, 주축은 따로 지정하지 않으면 가로 방향이다. 교차축을 정렬하는 `align-items`나 `position`은 `justify-content`가 적용되는 조건이 아니다.",
    },
    {
      key: "c4",
      question: "휴대폰에서 페이지에 가로 스크롤이 생긴다. 내용을 모두 볼 수 있게 하면서 해결하는 방법은?",
      choices: [
        "`body { overflow-x: hidden; }`을 추가한다.",
        "모든 요소에 `width: 100%`를 지정한다.",
        "`<meta name=\"viewport\">`를 지운다.",
        "화면보다 넓은 요소를 찾아 넓어진 원인을 고친다.",
      ],
      answer: 3,
      explanation: "가로 스크롤은 화면보다 넓은 요소 때문에 생기므로 그 요소의 원인을 고쳐야 한다. `overflow-x: hidden`은 넘친 내용을 숨겨 볼 수 없게 한다. 모든 요소에 `width: 100%`를 지정하면, 좌우 바깥 여백이 있는 요소는 너비에 여백이 더해져 부모보다 넓어진다. `<meta name=\"viewport\">`를 지우면 휴대폰 브라우저가 페이지를 넓은 화면에 맞추어 배치한 뒤 축소하므로 글자가 작아진다.",
    },
  ],
  references: [
    { title: "MDN · CSS 디버깅", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Debugging_CSS", note: "개발자 도구로 규칙과 값을 확인하는 방법" },
    { title: "web.dev · CSS 디버깅", url: "https://web.dev/learn/css/debugging", note: "적용되지 않는 원인을 나누어 찾는 방법 (영문)" },
  ],
});
