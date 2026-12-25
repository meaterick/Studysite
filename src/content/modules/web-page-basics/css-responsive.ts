import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-responsive";

export default defineLesson({
  id: "css-responsive",
  title: "화면 크기와 테마에 맞추기",
  tier: "supplement",
  requires: ["css-flex-grid"],
  goal: "좁은 화면부터 쓰는 미디어 쿼리로 반응형 배치를 만들고, CSS 변수로 밝은 테마와 어두운 테마를 만든다.",
  why: "같은 페이지를 폭 360 px인 휴대폰과 1,440 px인 모니터에서 함께 쓴다. 화면마다 페이지를 따로 만들지 않고 하나의 CSS로 맞추는 방법이 필요하다.",
  body: md`
### 휴대폰의 폭을 알리는 meta

휴대폰 브라우저는 따로 알려 주지 않으면 페이지를 폭 980 px 안팎으로 그린 다음 화면에 맞춰 줄인다. 글자가 아주 작아진다. \`<head>\`에 다음 한 줄이 있어야 기기의 폭으로 그린다.

\`\`\`html
<meta name="viewport" content="width=device-width, initial-scale=1">
\`\`\`

### 좁은 화면부터 쓰기

하나의 페이지가 화면의 폭에 따라 배치를 바꾸게 만드는 방법을 **반응형 웹**(responsive web)이라고 한다. **미디어 쿼리**는 조건이 맞을 때만 적용하는 규칙이다. 좁은 화면의 모양을 먼저 쓰고, 넓어질 때 달라지는 것만 \`min-width\`로 더한다.

\`\`\`css
.cards { display: grid; gap: 12px; }              /* 기본: 한 열 */

@media (min-width: 600px) {
  .cards { grid-template-columns: 1fr 1fr; }      /* 600px부터 두 열 */
}

@media (min-width: 900px) {
  .cards { grid-template-columns: repeat(3, 1fr); } /* 900px부터 세 열 */
}
\`\`\`

폭이 1,000 px이면 두 조건이 모두 맞는다. 미디어 쿼리는 우선순위를 높이지 않으므로 뒤에 적은 세 열이 이긴다. **작은 폭에서 큰 폭의 순서로** 적어야 하는 까닭이다.

나누는 지점은 기기의 이름이 아니라 내용을 보고 정한다. 폭을 천천히 줄이다가 글이 답답해지거나 버튼이 겹치는 곳이 나누는 지점이다.

### 조건 없이 맞춰지는 값

모든 것을 미디어 쿼리로 바꿀 필요는 없다.

- \`max-width: 70ch\`: 넓은 화면에서도 한 줄이 70자를 넘지 않는다. \`ch\`는 숫자 0의 너비다.
- \`img { max-width: 100%; height: auto; }\`: 그림이 부모보다 커지지 않고 비율을 지킨다.
- \`clamp(최솟값, 원하는 값, 최댓값)\`: 폭에 따라 커지되 범위를 벗어나지 않는다.

\`font-size: clamp(24px, 16px + 2vw, 40px)\`를 계산하면 다음과 같다. \`1vw\`는 화면 폭의 1%다.

| 화면 폭 | 16px + 2vw | 적용되는 값 |
| --- | --- | --- |
| 320 px | 22.4 px | 24 px(최솟값) |
| 800 px | 32 px | 32 px |
| 1,600 px | 48 px | 40 px(최댓값) |

### CSS 변수로 만드는 테마

\`--\`로 시작하는 속성은 직접 이름을 정한 **CSS 변수**다. \`var(--이름)\`으로 꺼내 쓴다. 색을 변수로 모아 두면 값만 바꾸어 전체 테마를 바꿀 수 있다.

\`\`\`html-run
<style>
  :root { --paper: white; --ink: #1f2933; --accent: #1d4ed8; }
  [data-theme="dark"] { --paper: #1b1f24; --ink: #e6e8eb; --accent: #93b4ff; }

  .card { background: var(--paper); color: var(--ink); padding: 16px; border: 1px solid; }
  .card a { color: var(--accent); }
</style>

<div class="card">밝은 테마 <a href="#a">링크</a></div>
<div class="card" data-theme="dark">어두운 테마 <a href="#b">링크</a></div>
\`\`\`

변수는 상속된다. 그래서 바깥 요소 하나에서 값을 바꾸면 그 안의 모든 요소가 새 값을 쓴다. 사용자가 기기에서 고른 설정은 미디어 쿼리로 읽는다.

\`\`\`css
@media (prefers-color-scheme: dark) {
  :root { --paper: #1b1f24; --ink: #e6e8eb; --accent: #93b4ff; }
}

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
\`\`\`

두 번째 규칙은 움직임을 줄이도록 설정한 사용자를 위한 것이다. 화면의 움직임 때문에 어지러움을 느끼는 사람이 있다.

:::warn 흔한 오해: 어두운 테마는 색을 뒤집으면 된다
밝은 바탕에서 고른 파란색(\`#1d4ed8\`)을 어두운 바탕에 그대로 쓰면 글자가 잘 보이지 않는다. 본문 글자와 바탕의 명도 대비는 4.5 대 1 이상이어야 읽기 쉽다. 강조색도 바탕에 맞춰 따로 정한다.
:::
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "동료가 `@media (min-width: 900px)`의 세 열 규칙을 먼저, `@media (min-width: 600px)`의 두 열 규칙을 나중에 적었다. 폭 1,200 px에서 보이는 열의 수와 까닭을 쓰고, 고치는 방법을 쓰라.",
      answer: md`
두 열로 보인다. 1,200 px에서는 두 조건이 모두 맞고, 미디어 쿼리는 선택자의 우선순위를 바꾸지 않는다. 우선순위가 같으므로 뒤에 적은 두 열 규칙이 이긴다.

작은 폭부터 큰 폭의 순서로, 600 px 규칙을 앞에 두고 900 px 규칙을 뒤에 적는다.
`,
      keyPoints: [
        "두 열로 보인다고 답했다.",
        "두 조건이 모두 맞고 뒤에 적은 규칙이 이긴다고 설명했다.",
        "작은 폭에서 큰 폭의 순서로 적는다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "기본은 한 열, `min-width: 600px`에서 두 열, `min-width: 900px`에서 네 열로 정했다. 폭 899 px인 화면은 몇 열인가?",
      choices: ["한 열", "두 열", "세 열", "네 열"],
      answer: 1,
      explanation: "600 이상이라 두 열 규칙이 맞고, 900 이상은 아니므로 네 열 규칙은 맞지 않는다. 폭에 비례해 중간값인 세 열이 되지는 않는다.",
    },
    {
      key: "c2",
      question: "`width: clamp(200px, 50%, 400px)`인 상자가 너비 1,000 px인 부모 안에 있다. 상자의 너비는?",
      choices: ["200 px", "500 px", "1,000 px", "400 px"],
      answer: 3,
      explanation: "50%는 500 px인데 최댓값 400 px을 넘으므로 400 px이 된다. 부모가 600 px이면 300 px, 300 px이면 최솟값인 200 px이다.",
    },
    {
      key: "c3",
      question: "`[data-theme=\"dark\"]`에서 `--ink`만 바꾸었는데 안쪽의 모든 글자색이 함께 바뀌었다. 까닭은?",
      choices: [
        "변수가 자식에게 상속되고, 규칙이 `var(--ink)`를 쓰기 때문이다.",
        "속성 선택자가 자식을 모두 고르기 때문이다.",
        "`color` 속성은 변수보다 우선순위가 낮기 때문이다.",
        "`data`로 시작하는 속성은 브라우저가 테마로 읽기 때문이다.",
      ],
      answer: 0,
      explanation: "선택자는 바깥 요소 하나만 고르지만 변수는 상속되어 안쪽에서 `var(--ink)`를 쓰는 규칙의 값이 바뀐다. `data` 속성의 이름은 직접 정한 것이라 브라우저가 특별하게 다루지 않는다.",
    },
    {
      key: "c4",
      question: "휴대폰에서 글자가 아주 작고 페이지 전체가 축소되어 보인다. 먼저 확인할 것은?",
      choices: [
        "글자 크기를 px로 적었는지",
        "이미지에 `alt`가 있는지",
        "`head`에 `viewport` `meta`가 있는지",
        "미디어 쿼리가 `max-width`를 쓰는지",
      ],
      answer: 2,
      explanation: "`viewport` `meta`가 없으면 넓은 화면의 폭으로 그린 뒤 줄인다. 이때는 폭이 980 px 안팎으로 계산되어 좁은 화면용 규칙도 적용되지 않는다.",
    },
  ],
  references: [
    { title: "MDN · Responsive web design", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design", note: "미디어 쿼리와 유동 배치의 입문 글 (영문)" },
    { title: "MDN · 사용자 정의 속성 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_cascading_variables/Using_CSS_custom_properties", note: "CSS 변수의 상속과 대신 쓸 값" },
    { title: "W3C WCAG 2.2 · Contrast (Minimum)", url: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html", note: "글자와 바탕의 명도 대비 기준 (영문)" },
  ],
});
