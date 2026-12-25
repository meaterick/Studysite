import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-debugging";

export default defineLesson({
  id: "css-debugging",
  title: "CSS가 듣지 않을 때",
  tier: "supplement",
  requires: ["css-position-stacking", "css-variables-calc"],
  goal: "CSS가 바라는 대로 되지 않을 때 원인을 네 단계로 좁히고, 조용히 버려진 선언과 가로 넘침을 찾아 고친다.",
  why: "CSS는 틀려도 오류를 내지 않는다. 순서 없이 값을 바꾸다 보면 고친 까닭을 모른 채 다른 곳이 깨진다. 확인하는 순서를 정해 두면 몇 분 안에 원인을 찾는다.",
  body: md`
### 원인을 좁히는 네 단계

개발자 도구(F12)에서 요소를 고르고 위에서부터 확인한다.

| 확인할 것 | 보이는 모습 | 원인 |
| --- | --- | --- |
| 1. 내 규칙이 목록에 있는가 | 없다 | 선택자가 틀렸거나, 파일을 읽지 못했거나, 앞의 중괄호가 닫히지 않았다 |
| 2. 선언이 맞는 값인가 | 취소선과 경고 표시 | 속성 이름이나 값이 틀려 버려졌다 |
| 3. 다른 선언에 졌는가 | 취소선만 있다 | 우선순위나 적은 순서에서 졌다 |
| 4. 계산된 값이 바라던 값인가 | 맞는데 모양이 다르다 | 그 배치에서 듣지 않는 속성이거나, 부모가 크기를 정한다 |

3번까지 문제가 없는데 모양이 다르면 그 요소가 아니라 **부모**를 본다. 자리와 크기를 정하는 것은 대개 부모의 \`display\`와 크기다.

### 조용히 버려지는 선언

브라우저는 읽지 못한 선언 하나만 건너뛰고 나머지를 적용한다. 자주 나오는 실수는 다음과 같다.

| 적은 것 | 틀린 점 |
| --- | --- |
| \`width: 200\` | 단위가 없다. 0만 단위를 뺄 수 있다 |
| \`margin: 10 px\` | 수와 단위 사이에 빈칸이 있다 |
| \`padding: -5px\` | 안쪽 여백은 음수가 될 수 없다 |
| \`color: #12345\` | 16진수 색은 3, 4, 6, 8자리다 |
| \`calc(100% -20px)\` | 빼기 양옆에 빈칸이 있어야 한다 |
| \`color: red\` 다음 줄에 \`padding: 8px;\` | 앞줄의 끝에 \`;\`이 없어 **두 선언이 모두** 버려진다 |

이 사이트의 실습과 코드 칸은 건너뛴 선언을 화면 아래에 알려 준다. 콘솔에서는 \`CSS.supports("width", "200")\`처럼 물어볼 수 있다. 맞는 값이면 \`true\`다.

### 맞게 적었지만 듣지 않는 선언

선언이 적용되었다고 표시되어도 그 배치에서 쓰이지 않는 속성이 있다.

| 적은 것 | 듣지 않는 까닭 |
| --- | --- |
| \`<span>\`의 \`width\`, \`height\`, 위아래 \`margin\` | 인라인 요소의 크기는 글이 정한다. \`display: inline-block\`이 필요하다 |
| \`static\`인 요소의 \`top\`, \`z-index\` | \`position\`이 필요하다 |
| 블록 부모의 \`align-items\`, \`gap\` | \`display: flex\`나 \`grid\`가 필요하다 |
| 남는 자리가 없는 부모의 \`justify-content\` | 나눌 자리가 없다. 자식이 이미 폭을 모두 쓴다 |
| 부모의 높이가 \`auto\`인 \`height: 50%\` | 기준이 되는 높이가 없다 |
| \`overflow: visible\`인 요소의 \`text-overflow\` | 넘친 글을 자르지 않는다 |

### 가로 넘침을 만드는 요소 찾기

휴대폰에서 페이지가 옆으로 밀리면 어딘가에 화면보다 넓은 요소가 있다. 다음 코드를 콘솔에서 실행하면 오른쪽 끝을 넘은 요소가 나온다.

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

흔한 원인은 고정된 \`width\`, \`100vw\`, 줄을 바꾸지 못하는 긴 주소, 줄어들지 않는 그림과 \`<pre>\`, Flexbox와 Grid 자식의 \`min-width: auto\`다. \`* { outline: 1px solid red; }\`를 잠시 넣으면 배치를 바꾸지 않고 모든 상자를 볼 수 있다.

:::warn 흔한 오해: \`body\`에 \`overflow-x: hidden\`을 주면 해결된다
넘친 부분이 보이지 않을 뿐 그대로 있다. 잘린 버튼이나 글을 볼 수 없게 되고, 스크롤의 기준이 바뀌어 \`position: sticky\`가 듣지 않는 일도 생긴다. 넘치게 한 요소를 찾아 고친다.
:::

### 하나씩 바꾸고, 조건을 바꿔 본다

- 여러 값을 한꺼번에 바꾸지 않는다. 하나를 바꾸고 결과를 본 다음, 소용이 없으면 되돌린다.
- 문제가 남아 있는 가장 짧은 HTML과 CSS로 줄인다. 줄이는 동안 원인이 드러나는 일이 많다.
- 고친 뒤에는 조건을 바꾼다. 긴 이름, 빈 목록, 폭 320 px, 글자 200%, 어두운 테마에서 한 번씩 확인한다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`.badge { display: inline; width: 80px color: white; background: crimson; margin-top: 10px; }`에서 듣지 않는 선언을 모두 찾아 까닭을 쓰고 고치라.",
      answer: md`
- \`width: 80px color: white;\`: 가운데에 \`;\`이 없어 한 선언으로 읽히고, 값이 틀려 너비와 글자색이 모두 버려진다.
- \`margin-top: 10px\`: 맞는 값이지만 인라인 요소의 위아래 여백은 자리를 만들지 않는다.
- 세미콜론을 고쳐도 \`width\`는 인라인 요소에 듣지 않는다.

\`\`\`css
.badge { display: inline-block; width: 80px; color: white; background: crimson; margin-top: 10px; }
\`\`\`
`,
      keyPoints: [
        "세미콜론이 빠져 두 선언이 버려졌다고 썼다.",
        "인라인 요소에는 너비와 위쪽 여백이 듣지 않는다고 썼다.",
        "`inline-block`으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "개발자 도구에서 내 규칙이 아예 보이지 않는다. 가장 먼저 의심할 것은?",
      choices: ["우선순위에서 졌다.", "선택자가 그 요소와 맞지 않는다.", "부모의 높이가 `auto`다.", "값의 단위가 빠졌다."],
      answer: 1,
      explanation: "규칙이 목록에 없다는 것은 요소와 맞지 않거나 파일을 읽지 못했다는 뜻이다. 우선순위에서 지거나 값이 틀린 선언은 취소선과 함께 목록에 남는다.",
    },
    {
      key: "c2",
      question: "`p { color: navy padding: 8px; margin: 0; }`에서 적용되는 선언은?",
      choices: ["세 선언 모두", "`padding`과 `margin`", "`margin`만", "없음"],
      answer: 2,
      explanation: "`navy` 뒤에 `;`이 없어 `color: navy padding: 8px`이 한 선언으로 읽히고 버려진다. 브라우저는 다음 `;`부터 다시 읽으므로 `margin`은 적용된다.",
    },
    {
      key: "c3",
      question: "`display: flex`인 부모에 `justify-content: center`를 주었는데 자식이 그대로다. 자식에는 `flex: 1`이 있다. 까닭은?",
      choices: [
        "자식이 폭을 모두 써서 나눌 자리가 없다.",
        "`justify-content`는 세로로만 움직인다.",
        "`align-items`를 함께 적어야 한다.",
        "부모에 `position`이 없다.",
      ],
      answer: 0,
      explanation: "`justify-content`는 남는 자리를 나누는 속성이다. `flex: 1`인 자식이 폭을 모두 채우므로 남는 자리가 없다. 가운데에 놓으려면 자식의 `flex: 1`을 지운다.",
    },
    {
      key: "c4",
      question: "휴대폰에서 페이지가 옆으로 밀린다. 가장 좋은 방법은?",
      choices: [
        "`body { overflow-x: hidden; }`을 넣는다.",
        "모든 요소에 `width: 100%`를 준다.",
        "`<meta name=\"viewport\">`를 지운다.",
        "화면보다 넓은 요소를 찾아 그 크기를 고친다.",
      ],
      answer: 3,
      explanation: "`overflow-x: hidden`은 넘친 내용을 가려 볼 수 없게 한다. 모든 요소의 너비를 정하면 여백이 있는 요소가 오히려 더 넘친다. `viewport`를 지우면 페이지 전체가 작게 보인다.",
    },
  ],
  references: [
    { title: "MDN · CSS 디버깅", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Debugging_CSS", note: "개발자 도구로 규칙과 값을 확인하는 방법" },
    { title: "web.dev · CSS 디버깅", url: "https://web.dev/learn/css/debugging", note: "원인을 나누는 방법 (영문)" },
  ],
});
