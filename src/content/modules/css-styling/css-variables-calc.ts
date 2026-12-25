import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-variables-calc";

export default defineLesson({
  id: "css-variables-calc",
  title: "변수와 계산",
  tier: "core",
  requires: ["css-colors-contrast", "css-box-model"],
  goal: "CSS 변수의 값이 어느 요소에서 정해지는지 판정하고, calc·min·max로 단위가 다른 길이를 계산해 변형이 쉬운 부품을 만든다.",
  why: "간격과 색을 파일 곳곳에 직접 적으면 하나를 바꿀 때 수십 곳을 찾아야 한다. 변수로 모아 두면 한 줄만 바꾸고, 작은 카드나 어두운 구역 같은 변형도 값만 바꾸어 만든다.",
  body: md`
### 변수는 물려받는 속성이다

\`--\`로 시작하는 이름에 값을 넣고 \`var()\`로 꺼낸다. 변수도 글자색처럼 **자식에게 상속된다.** 그래서 어느 요소에서 값을 정했는지에 따라 쓰이는 값이 달라진다.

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

\`.card\`의 규칙은 하나인데 결과가 다르다. 각 카드에서 **가장 가까운 조상**이 정한 값을 쓰기 때문이다. \`:root\`는 문서의 맨 위 요소(\`html\`)이므로 전체의 기본값을 적는 곳이다.

### 값이 없거나 맞지 않을 때

| 적은 것 | 상황 | 결과 |
| --- | --- | --- |
| \`padding: var(--gap, 8px)\` | \`--gap\`이 없다 | 쉼표 뒤의 8px |
| \`padding: var(--gap)\` | \`--gap\`이 없다 | 기본값 0 |
| \`color: var(--gap)\` | \`--gap\`이 \`16px\`이라 색이 아니다 | 부모의 글자색을 물려받는다 |

:::warn 흔한 오해: \`var()\`가 틀리면 앞에 적은 선언이 쓰인다
\`color: red; color: var(--gap);\`에서 \`--gap\`이 \`16px\`이면 빨간색이 될 것 같지만 그렇지 않다. 브라우저는 CSS를 읽을 때 \`var()\`의 값을 아직 모르므로 두 번째 선언을 받아들이고 첫 번째를 버린다. 값이 맞지 않는다는 것은 나중에 계산할 때 드러나고, 그때는 되돌아갈 선언이 없다. 예비 값은 \`var(--gap, red)\`처럼 괄호 안에 적는다.
:::

### calc: 단위가 다른 길이를 계산한다

\`\`\`css
.main  { width: calc(100% - 240px); }         /* 부모의 너비에서 240px을 뺀다 */
.card  { padding: calc(var(--space) * 2); }   /* 변수에 수를 곱한다 */
.level { padding-left: calc(var(--depth) * 20px); }   /* 단위 없는 수에 길이를 곱한다 */
\`\`\`

- \`+\`와 \`-\`의 **양옆에는 빈칸**이 있어야 한다. \`calc(100% -240px)\`은 선언 전체가 버려진다.
- 곱셈은 한쪽이 단위 없는 수여야 한다. \`20px * 2px\`는 틀리다.
- \`--depth: 2\`처럼 수만 넣어 두고 쓰는 곳에서 단위를 곱하면 같은 값을 여러 단위로 쓸 수 있다.

### min과 max는 이름과 반대로 느껴진다

\`min()\`은 값들 가운데 가장 작은 것을 고른다. 결과가 적은 값보다 **커질 수 없으므로 상한**을 정하는 데 쓴다.

| 선언 | 부모가 400 px | 부모가 1,000 px | 뜻 |
| --- | --- | --- | --- |
| \`width: min(100%, 640px)\` | 400 px | 640 px | 640 px을 넘지 않는다 |
| \`width: max(50%, 300px)\` | 300 px | 500 px | 300 px보다 작아지지 않는다 |

\`clamp(최소, 원하는 값, 최대)\`는 두 가지를 함께 정한다. [[lesson:css-responsive]]에서 표로 계산했다.

### 변형은 변수만 바꾼다

\`\`\`css
.badge {
  background: color-mix(in srgb, var(--tone, gray) 15%, white);
  color: color-mix(in srgb, var(--tone, gray), black 30%);
}
.badge-danger { --tone: crimson; }
.badge-ok     { --tone: seagreen; }
\`\`\`

모양을 정하는 규칙은 \`.badge\` 하나에만 있고 변형은 값 하나씩만 정한다. 종류가 열 개가 되어도 바탕과 글자색을 짝지어 고치지 않아도 된다.

### 값으로 그리는 화면

스크립트는 수만 정하고 모양은 CSS가 계산하게 나눌 수 있다.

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

\`62 * 1%\`는 \`62%\`다. \`--value: 62%\`로 적으면 \`62% * 1%\`가 되어 틀린다. 스크립트에서는 \`meter.style.setProperty("--value", 80)\`으로 바꾼다.

다른 변수로 계산한 변수는 **그 변수를 정한 요소에서** 한 번 계산된다. \`:root\`에 \`--double: calc(var(--space) * 2)\`를 적어 두고 안쪽에서 \`--space\`만 바꾸면 \`--double\`은 그대로다. 따라 바뀌어야 하는 계산은 쓰는 곳에 적는다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`:root { --base: 8px; --wide: calc(var(--base) * 3); }`, `.big { --base: 20px; padding: var(--wide); }`일 때 `.big`의 안쪽 여백은 몇 px인가? 까닭과 60 px이 되게 고치는 방법을 쓰라.",
      answer: md`
24 px이다. \`--wide\`는 \`:root\`에서 정했으므로 \`:root\`의 \`--base\`인 8 px로 계산되어 $8 \times 3 = 24$ px이 되고, \`.big\`은 이미 계산된 24 px을 물려받는다. \`.big\`에서 \`--base\`를 바꾸어도 \`--wide\`는 다시 계산되지 않는다.

계산을 쓰는 곳에 적으면 \`.big\`의 값으로 계산한다.

\`\`\`css
.big { --base: 20px; padding: calc(var(--base) * 3); }   /* 60px */
\`\`\`
`,
      keyPoints: [
        "24 px이라고 답했다.",
        "변수를 정한 요소에서 계산되어 상속된다고 썼다.",
        "`calc`를 쓰는 곳으로 옮겨 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "부모의 너비가 500 px일 때 `width: min(80%, 320px)`의 결과는?",
      choices: ["320 px", "400 px", "720 px", "80 px"],
      answer: 0,
      explanation: "80%는 400 px이고, 400과 320 가운데 작은 320 px을 고른다. `min`은 상한을 정하는 것과 같다. 400 px은 `max(80%, 320px)`의 결과다.",
    },
    {
      key: "c2",
      question: "`width: calc(100% -20px)`을 적었더니 너비가 바뀌지 않는다. 까닭은?",
      choices: [
        "%와 px은 단위가 달라 함께 계산할 수 없다.",
        "`width`에는 `calc`를 쓸 수 없다.",
        "100%가 0으로 계산된다.",
        "빼기 기호의 뒤에 빈칸이 없어 선언이 버려졌다.",
      ],
      answer: 3,
      explanation: "`-20px`이 음수 길이로 읽혀 식이 되지 않는다. `calc(100% - 20px)`처럼 양옆에 빈칸을 둔다. 단위가 다른 길이를 계산하는 것이 `calc`를 쓰는 까닭이다.",
    },
    {
      key: "c3",
      question: "`:root { --c: blue; } .box { --c: red; } p { color: var(--c); }`일 때 `<div class=\"box\"><p>글</p></div>`의 글자색은?",
      choices: ["파랑", "빨강", "검정", "부모의 글자색"],
      answer: 1,
      explanation: "`p`에서 가장 가까운 조상 `.box`가 정한 빨강을 물려받는다. `:root`의 값은 `.box` 밖에서 쓰인다. 변수의 값은 규칙이 적힌 곳이 아니라 요소의 자리에 따라 정해진다.",
    },
    {
      key: "c4",
      question: "`color: navy; color: var(--accent);`에서 `--accent`가 `12px`이다. 글자색은?",
      choices: ["`navy`", "검정", "부모에게서 물려받은 색", "투명"],
      answer: 2,
      explanation: "브라우저는 읽을 때 두 번째 선언을 받아들이고 `navy`를 버린다. 계산할 때 12px이 색이 아니라는 것이 드러나면 `color`의 규칙대로 부모의 색을 물려받는다.",
    },
    {
      key: "c5",
      question: "`--n: 3`일 때 60 px이 되는 식은?",
      choices: ["`calc(var(--n) * 20px)`", "`var(--n)20px`", "`calc(var(--n)px * 20)`", "`calc(var(--n) + 20px)`"],
      answer: 0,
      explanation: "단위 없는 수에 길이를 곱해 단위를 붙인다. 수 뒤에 px을 이어 적어 길이를 만들 수는 없고, 단위 없는 수와 길이를 더할 수도 없다.",
    },
  ],
  references: [
    { title: "MDN · CSS 사용자 지정 속성 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/CSS/Using_CSS_custom_properties", note: "상속과 예비 값, 맞지 않는 값" },
    { title: "MDN · calc()", url: "https://developer.mozilla.org/ko/docs/Web/CSS/calc", note: "연산자의 빈칸과 단위" },
    { title: "MDN · min()", url: "https://developer.mozilla.org/ko/docs/Web/CSS/min", note: "상한을 정하는 예" },
  ],
});
