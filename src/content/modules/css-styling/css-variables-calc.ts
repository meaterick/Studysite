import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-variables-calc";

export default defineLesson({
  id: "css-variables-calc",
  title: "변수와 계산",
  tier: "core",
  requires: ["css-colors-contrast", "css-box-model"],
  goal: "CSS 변수의 값이 어느 요소에서 정해지는지 판정하고, calc·min·max로 단위가 다른 길이를 계산한다. 변수의 값만 바꾸어 여백이나 색이 다른 카드와 배지를 만든다.",
  why: "간격과 색을 여러 규칙에 직접 입력하면 하나를 바꿀 때 수십 곳을 찾아 고쳐야 한다. 값에 이름을 붙여 한 곳에 저장하면 그 한 줄만 고치면 된다. 여백이 좁은 카드나 색이 다른 안내 표시도 저장한 값만 다르게 정해 만들 수 있다.",
  body: md`
### CSS 변수는 자식 요소에 상속된다

카드, 목록, 폼의 규칙마다 간격 \`16px\`을 직접 입력했다고 하자. 간격을 \`12px\`로 바꾸려면 모든 규칙을 찾아 고쳐야 한다. 값을 한 곳에 저장하고 이름으로 사용하면 한 곳만 고치면 된다.

**CSS 변수(CSS variable)**는 \`--\`로 시작하는 이름에 값을 저장하고 \`var()\`로 다시 사용하는 속성이다. 표준 문서에서는 **사용자 지정 속성(custom property)**이라 한다.

- \`--space: 16px;\`은 이름이 \`--space\`인 변수에 \`16px\`을 저장한다. 다른 선언처럼 규칙의 중괄호 안에 작성한다.
- \`padding: var(--space);\`는 \`--space\`에 저장된 값을 읽어 \`padding\`의 값으로 사용한다.

변수도 글자색처럼 **자식 요소에 상속된다.** 그래서 어느 요소에 값을 정했는지에 따라 사용되는 값이 달라진다. 다음 코드는 \`:root\`와 \`.compact\`에 서로 다른 \`--space\`를 정하고 카드 두 개의 안쪽 여백을 비교한다. \`:root\`는 문서의 최상위 요소인 \`<html>\`을 선택한다.

\`<script>\` 안의 코드는 각 카드에 실제로 적용된 위쪽 안쪽 여백을 출력하는 JavaScript다. 지금은 출력된 값만 확인하면 된다.

\`\`\`html-run
<style>
  :root    { --space: 16px; }
  .compact { --space: 6px; }
  .card    { padding: var(--space); margin-bottom: var(--space); border: 1px solid; }
</style>

<div class="card">보통 카드</div>
<div class="compact">
  <div class="card">좁은 구역의 카드</div>
</div>

<script>
  for (const card of document.querySelectorAll(".card")) {
    console.log(card.textContent, getComputedStyle(card).paddingTop);
  }
</script>
\`\`\`

\`\`\`output
보통 카드 16px
좁은 구역의 카드 6px
\`\`\`

\`.card\`의 규칙은 하나인데 두 카드의 여백이 다르다. 첫째 카드의 조상 가운데 \`--space\`를 정한 요소는 \`<html>\`뿐이므로 \`16px\`을 상속받는다. 둘째 카드는 부모인 \`.compact\`에서 \`--space\`를 \`6px\`로 다시 정했으므로 \`6px\`을 상속받는다.

요소 자신에게 정한 값이 없으면 \`var()\`는 **그 변수를 정한 가장 가까운 조상**의 값을 사용한다. 그래서 문서 전체에서 쓸 기본값은 \`:root\`에 정하고, 일부 구역에서만 쓸 값은 그 구역의 요소에 정한다.

### 변수가 없거나 값이 맞지 않을 때

변수의 이름을 잘못 입력하면 그 변수를 정한 곳이 없는 상태가 된다. 이때 사용할 값을 \`var()\`의 쉼표 뒤에 지정할 수 있으며, 이 값을 **예비 값(fallback value)**이라 한다. 다음 표는 상황에 따라 어떤 값이 적용되는지 비교한다.

| 선언 | 상황 | 적용되는 값 |
| --- | --- | --- |
| \`padding: var(--gap, 8px)\` | \`--gap\`을 정한 곳이 없다 | 예비 값 \`8px\` |
| \`padding: var(--gap)\` | \`--gap\`을 정한 곳이 없고 예비 값도 없다 | \`padding\`의 초깃값 \`0\` |
| \`color: var(--gap)\` | \`--gap\`의 값이 \`16px\`이어서 색이 아니다 | 부모에게서 상속받은 글자색 |

둘째와 셋째 행에서는 사용할 수 있는 값이 없다. 이때 \`padding\`처럼 상속되지 않는 속성은 CSS가 속성마다 미리 정해 둔 **초깃값(initial value)**을 사용한다. \`color\`처럼 상속되는 속성은 부모의 값을 사용한다.

:::warn 흔한 오해: 변수의 값이 맞지 않으면 앞의 선언이 적용된다
\`color: red; color: var(--gap);\`에서 \`--gap\`이 \`16px\`이면 빨간색이 적용될 것 같지만 그렇지 않다. 브라우저는 CSS 파일을 읽는 단계에서 변수의 값을 아직 모르므로, 둘째 선언을 올바른 선언으로 받아들이고 첫째 선언을 버린다. 값이 색이 아니라는 사실은 나중에 요소마다 값을 계산할 때 확인된다. 그때는 \`color: red\`가 남아 있지 않으므로 부모의 글자색을 상속받는다.

예비 값도 이 문제를 해결하지 못한다. 예비 값은 변수가 **없을 때만** 사용된다. \`color: var(--gap, red)\`로 작성해도 \`--gap\`이 \`16px\`로 정해져 있으면 빨간색이 되지 않는다.
:::

### calc: 단위가 다른 길이를 계산한다

너비가 \`240px\`인 메뉴 옆에 본문을 배치한다고 하자. 부모의 너비는 화면에 따라 달라지므로 본문의 너비를 px로 미리 정할 수 없다. **\`calc()\`**는 괄호 안의 식을 계산한 결과를 CSS 값으로 사용하는 함수다. 이름은 계산하다(calculate)에서 왔으며, \`%\`와 \`px\`처럼 단위가 다른 길이도 함께 계산한다.

다음 코드에서 부모의 너비가 \`1000px\`이면 \`.main\`의 너비는 1000 − 240, 곧 \`760px\`이다. \`--space\`가 \`16px\`이면 \`.card\`의 안쪽 여백은 \`32px\`이다. \`--depth\`가 \`2\`이면 \`.level\`의 \`padding-left\`(왼쪽 안쪽 여백)는 \`40px\`이다.

\`\`\`css
.main  { width: calc(100% - 240px); }         /* 부모의 너비에서 240px을 뺀다 */
.card  { padding: calc(var(--space) * 2); }   /* 변수에 수를 곱한다 */
.level { padding-left: calc(var(--depth) * 20px); }   /* 단위 없는 수에 길이를 곱한다 */
\`\`\`

식을 작성할 때는 다음 규칙을 지킨다. 어기면 그 선언은 적용되지 않는다.

- \`+\`와 \`-\`의 **양옆에는 공백**이 있어야 한다. \`calc(100% -240px)\`에서는 \`-240px\`이 음수 길이로 해석되어, 두 값 사이에 연산 기호가 없는 잘못된 식이 된다.
- 곱하기 기호 \`*\`의 한쪽은 단위 없는 수여야 한다. \`20px * 2px\`은 사용할 수 없다.

변수에 \`--depth: 2\`처럼 단위 없는 수를 저장하면 사용하는 곳에서 \`20px\`이나 \`1%\`를 곱해 필요한 단위로 바꿀 수 있다.

### min·max·clamp: 상한과 하한을 정한다

좁은 화면에서는 부모의 너비에 맞추고, 넓은 화면에서는 \`640px\`을 넘지 않게 하려는 경우가 많다. \`min()\`은 괄호 안의 값 가운데 가장 작은 값을 선택하고, \`max()\`는 가장 큰 값을 선택하는 함수다. 다음 표는 부모의 너비가 \`400px\`일 때와 \`1000px\`일 때의 결과를 비교한다.

| 선언 | 부모가 400 px일 때 | 부모가 1,000 px일 때 | 결과의 범위 |
| --- | --- | --- | --- |
| \`width: min(100%, 640px)\` | 400과 640 가운데 작은 400 px | 1,000과 640 가운데 작은 640 px | 640 px을 넘지 않는다 |
| \`width: max(50%, 300px)\` | 200과 300 가운데 큰 300 px | 500과 300 가운데 큰 500 px | 300 px보다 작아지지 않는다 |

이름과 달리 **\`min()\`은 상한**, 곧 넘을 수 없는 값을 정할 때 사용한다. 항상 작은 값을 선택하므로 결과가 \`640px\`보다 커질 수 없기 때문이다. 반대로 \`max()\`는 하한을 정할 때 사용한다.

\`clamp(최솟값, 기준값, 최댓값)\`은 하한과 상한을 함께 정한다. 기준값이 최솟값보다 작으면 최솟값을, 최댓값보다 크면 최댓값을 사용한다. 예를 들어 \`clamp(300px, 50%, 640px)\`의 결과는 부모가 \`1000px\`이면 50%인 \`500px\`이다. 부모가 \`400px\`이면 50%가 \`200px\`이어서 최솟값보다 작으므로 \`300px\`이다. 화면의 너비에 따른 계산은 [[lesson:css-responsive]]에서 다루었다.

세 함수의 괄호 안에는 \`min(100%, var(--n) * 10px)\`처럼 \`calc()\` 없이 계산식을 바로 쓸 수 있다.

### 변수의 값만 바꾸어 종류를 구분한다

**배지(badge)**는 '품절'이나 '새 상품'처럼 상태를 짧게 표시하는 작은 요소다. 배지의 종류마다 바탕색과 글자색을 직접 지정하면 종류가 열 개일 때 색 스무 개를 관리해야 한다. 종류마다 기준 색 하나만 변수로 정하고, 바탕색과 글자색은 그 색으로 계산하면 관리할 값이 절반으로 줄어든다.

다음 코드의 \`color-mix()\`는 두 색을 섞은 색을 만드는 함수다. \`color-mix(in srgb, crimson 15%, white)\`는 진홍색(\`crimson\`) 15%와 흰색 85%를 섞는다. 비율을 한 색에만 지정하면 다른 색은 나머지 비율로 섞인다. \`in srgb\`는 빨강, 초록, 파랑의 양을 기준으로 섞는다는 뜻이다. 변수 \`--tone\`에는 종류를 나타내는 기준 색을 저장한다.

\`\`\`css
.badge {
  background: color-mix(in srgb, var(--tone, gray) 15%, white);
  color: color-mix(in srgb, var(--tone, gray), black 30%);
}
.badge-danger { --tone: crimson; }
.badge-ok     { --tone: seagreen; }
\`\`\`

\`<span class="badge badge-danger">품절</span>\`에서는 \`--tone\`이 \`crimson\`이다. 바탕은 흰색에 가까운 옅은 붉은색이 되고, 글자는 검은색을 30% 섞은 어두운 붉은색이 된다. \`--tone\`을 정하지 않은 배지는 예비 값 \`gray\`를 사용한다. 새 종류를 추가할 때는 \`--tone\`을 정하는 규칙 하나만 작성한다.

### 요소마다 다른 수를 전달한다

작업이 얼마나 진행되었는지 나타내는 진행 막대는 요소마다 채울 너비가 다르다. HTML의 \`style\` 속성에는 그 요소에만 적용할 선언을 작성할 수 있고, 변수도 여기에 정할 수 있다. 다음 코드는 \`style="--value: 62"\`로 수만 전달하고 막대의 너비는 CSS에서 계산한다. 회색 영역의 62%가 초록색으로 채워지는지 확인한다.

\`\`\`html-run
<style>
  .meter { height: 14px; background: gainsboro; }
  .meter::before {
    content: "";
    display: block;
    height: 100%;
    width: calc(var(--value, 0) * 1%);
    background: seagreen;
  }
</style>

<div class="meter" style="--value: 62"></div>
\`\`\`

초록색 막대는 요소의 맨 앞에 내용을 추가하는 의사 요소 \`::before\`로 그렸다. \`::before\`는 \`.meter\`의 안에 만들어지므로 \`.meter\`에 정한 \`--value\`를 상속받는다. \`content: ""\`가 있어야 의사 요소가 만들어지고, \`display: block\`이 있어야 너비와 높이가 적용된다. 너비는 \`62 * 1%\`이므로 \`62%\`다. \`--value: 62%\`로 정하면 식이 \`62% * 1%\`가 되고, 양쪽에 모두 단위가 있어 사용할 수 없다.

JavaScript에서 막대의 값을 바꿀 때는 \`meter.style.setProperty("--value", 80)\`처럼 변수의 이름과 새 값을 전달한다. \`meter\`는 막대 요소를 가리키는 이름이다.

### 다른 변수로 계산한 변수는 다시 계산되지 않는다

변수의 값에도 \`calc()\`와 다른 변수를 사용할 수 있다. 이때 계산은 **그 변수를 정한 요소에서** 이루어지고, 자식 요소는 계산된 결과를 상속받는다. 다음 코드에서 \`.compact\` 안에 있는 카드의 안쪽 여백을 확인한다.

\`\`\`css
:root    { --space: 16px; --double: calc(var(--space) * 2); }   /* --double은 32px */
.compact { --space: 6px; }                                      /* --double은 그대로 32px */
.card    { padding: var(--double); }                            /* 어디에 있어도 32px */
\`\`\`

\`--double\`은 \`:root\`에서 $16 \times 2$, 곧 \`32px\`로 계산되었다. \`.compact\`에서 \`--space\`를 \`6px\`로 바꾸어도 \`--double\`은 다시 계산되지 않으므로 안쪽 여백은 \`12px\`이 아니라 \`32px\`이다. 구역마다 결과가 달라져야 하면 \`padding: calc(var(--space) * 2)\`처럼 값을 사용하는 규칙에 계산식을 작성한다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`:root`에 `--base: 8px;`과 `--wide: calc(var(--base) * 3);`을 작성했다. `.big`에는 `--base: 20px;`과 `padding: var(--wide);`를 작성했다. `.big`의 안쪽 여백은 몇 px인가? 그 이유와, 안쪽 여백이 60 px이 되게 고치는 방법을 쓰라.",
      answer: md`
24 px이다. \`--wide\`는 \`:root\`에서 정했으므로 \`:root\`의 \`--base\`인 8 px로 계산된다. 결과는 $8 \times 3 = 24$ px이고, \`.big\`은 이미 계산된 24 px을 상속받는다. \`.big\`에서 \`--base\`를 20 px로 바꾸어도 \`--wide\`는 다시 계산되지 않는다.

60 px이 되게 하려면 \`.big\`의 \`padding\`에 계산식을 직접 작성한다. 그러면 \`.big\`의 \`--base\`인 20 px로 계산되어 $20 \times 3 = 60$ px이 된다.

\`\`\`css
.big { --base: 20px; padding: calc(var(--base) * 3); }   /* 60px */
\`\`\`
`,
      keyPoints: [
        "24 px이라고 답했다.",
        "변수를 정한 요소에서 계산되고, 자식은 계산된 결과를 상속받는다고 썼다.",
        "`calc()`를 값을 사용하는 규칙(`.big`의 `padding`)으로 옮겨 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "너비를 `width: min(80%, 320px)`로 정한 요소가 있다. 부모의 너비가 500 px일 때 이 요소의 너비는?",
      choices: ["320 px", "400 px", "720 px", "80 px"],
      answer: 0,
      explanation: "500 px의 80%는 400 px이다. `min()`은 400 px과 320 px 가운데 작은 값을 선택하므로 결과는 320 px이다. 400 px은 큰 값을 선택하는 `max(80%, 320px)`의 결과다. 720 px은 두 값의 합이고 80 px은 두 값의 차인데, `min()`은 값을 더하거나 빼지 않는다.",
    },
    {
      key: "c2",
      question: "`width: calc(100% -20px)`을 작성했더니 요소의 너비가 바뀌지 않는다. 그 이유는?",
      choices: [
        "%와 px은 단위가 달라 함께 계산할 수 없다.",
        "`width`에는 `calc`를 쓸 수 없다.",
        "100%가 0으로 계산된다.",
        "빼기 기호의 뒤에 공백이 없어 선언이 버려졌다.",
      ],
      answer: 3,
      explanation: "공백이 없으면 `-20px`이 음수 길이로 해석된다. `100%`와 `-20px` 사이에 연산 기호가 없는 잘못된 식이 되어 선언 전체가 버려진다. `calc(100% - 20px)`처럼 빼기 기호의 양옆에 공백을 둔다.\n\n`calc()`는 단위가 다른 길이도 계산할 수 있고, 길이를 값으로 받는 `width`에 쓸 수 있다. `100%`는 부모의 너비를 뜻하므로 0이 아니다.",
    },
    {
      key: "c3",
      question: "CSS에 `:root { --c: blue; }`, `.box { --c: red; }`, `p { color: var(--c); }`가 있다. `<div class=\"box\"><p>안내</p></div>`에서 '안내'의 글자색은?",
      choices: ["파랑", "빨강", "검정", "부모의 글자색"],
      answer: 1,
      explanation: "`p`는 `--c`를 직접 정하지 않았으므로 가장 가까운 조상의 값을 상속받는다. 부모인 `.box`가 `red`로 정했으므로 빨강이다. `:root`의 `blue`는 `.box` 밖에 있는 `p`에 사용된다. `--c`에 색이 저장되어 있으므로 초깃값인 검정이나 부모의 글자색은 사용되지 않는다.",
    },
    {
      key: "c4",
      question: "한 규칙에 `color: navy;`와 `color: var(--accent);`를 차례로 작성했다. `--accent`의 값이 `12px`일 때 글자색은?",
      choices: ["`navy`", "검정", "부모에게서 상속받은 색", "투명"],
      answer: 2,
      explanation: "브라우저는 CSS를 읽을 때 변수의 값을 모르므로 둘째 선언을 받아들이고 `navy`를 버린다. 나중에 값을 계산할 때 `12px`이 색이 아니라는 사실이 확인된다. `color`는 상속되는 속성이므로 부모의 글자색을 사용한다. 이미 버린 `navy`는 다시 적용되지 않으며, 검정이나 투명으로 정해지는 것도 아니다.",
    },
    {
      key: "c5",
      question: "`--n: 3`으로 정했다. 결과가 60 px이 되는 식은?",
      choices: ["`calc(var(--n) * 20px)`", "`var(--n)20px`", "`calc(var(--n)px * 20)`", "`calc(var(--n) + 20px)`"],
      answer: 0,
      explanation: "단위 없는 수 3에 길이 `20px`을 곱하면 60 px이 된다. `var(--n)20px`은 두 값을 나란히 쓴 것일 뿐 곱셈이 아니다. `var(--n)px`처럼 변수의 뒤에 단위를 붙여도 `3px`이 되지 않는다. 단위 없는 수와 길이는 더할 수 없으므로 `calc(var(--n) + 20px)`도 잘못된 식이다.",
    },
  ],
  references: [
    { title: "MDN · CSS 사용자 지정 속성 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/CSS/Using_CSS_custom_properties", note: "변수의 상속과 예비 값, 맞지 않는 값의 처리" },
    { title: "MDN · calc()", url: "https://developer.mozilla.org/ko/docs/Web/CSS/calc", note: "연산 기호 양옆의 공백과 단위의 규칙" },
    { title: "MDN · min()", url: "https://developer.mozilla.org/ko/docs/Web/CSS/min", note: "상한을 정하는 예" },
  ],
});
