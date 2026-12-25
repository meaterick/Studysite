import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-container-queries";

export default defineLesson({
  id: "css-container-queries",
  title: "놓인 자리에 맞추는 컨테이너 쿼리",
  tier: "supplement",
  requires: ["css-grid-areas", "css-responsive", "css-variables-calc"],
  goal: "화면이 아니라 놓인 자리의 폭에 따라 부품의 모양을 바꾸고, 미디어 쿼리와 나누어 쓸 곳을 정한다.",
  why: "같은 상품 카드가 본문에서는 넓게, 옆 단에서는 좁게 놓인다. 화면의 폭은 하나인데 카드의 폭은 둘이라 미디어 쿼리로는 두 모양을 함께 맞출 수 없다.",
  body: md`
### 화면의 폭과 놓인 자리의 폭

폭 1,000 px 화면에서 본문은 700 px, 옆 단은 250 px이라고 하자. \`@media (min-width: 600px)\`은 화면만 보므로 옆 단의 카드에도 맞는다. **컨테이너 쿼리**는 카드를 담은 요소의 폭을 본다.

\`\`\`html-run
<style>
  .slot { container-type: inline-size; border: 1px dashed gray; margin-bottom: 8px; }
  .card { display: grid; gap: 8px; padding: 8px; background: whitesmoke; }
  .photo { height: 60px; background: lightsteelblue; }

  @container (min-width: 300px) {
    .card { grid-template-columns: 100px 1fr; }   /* 자리가 넓으면 사진을 옆에 */
  }
</style>

<div class="slot" style="width: 400px">
  <article class="card"><div class="photo"></div><p>넓은 자리의 카드</p></article>
</div>
<div class="slot" style="width: 200px">
  <article class="card"><div class="photo"></div><p>좁은 자리의 카드</p></article>
</div>
\`\`\`

카드의 HTML과 CSS는 같은데 자리에 따라 모양이 다르다. 두 단계로 쓴다.

1. 폭을 알려 줄 바깥 요소에 \`container-type: inline-size\`를 준다.
2. 바꿀 요소의 규칙을 \`@container (조건) { … }\` 안에 적는다. 조건은 **가장 가까운 컨테이너**의 안쪽 폭과 비교한다.

### 컨테이너는 자기 모양을 바꿀 수 없다

\`@container\` 안의 규칙은 컨테이너의 **자식과 후손**에게만 맞는다. 컨테이너 자신의 모양을 제 폭에 따라 바꾸면, 바뀐 모양이 다시 폭을 바꾸어 끝나지 않을 수 있기 때문이다. 그래서 카드를 감싸는 요소를 하나 두고 그것을 컨테이너로 만든다.

같은 까닭으로 \`inline-size\` 컨테이너의 폭은 내용으로 정해지지 않는다. 브라우저는 폭을 계산할 때 내용이 없다고 본다. \`width: fit-content\`인 요소를 컨테이너로 만들면 폭이 0이 된다. 컨테이너에는 부모의 폭을 채우는 블록이나 Grid의 칸을 쓴다.

### 이름을 붙여 고르기

컨테이너가 겹쳐 있으면 가장 가까운 것과 비교한다. 더 바깥의 것과 비교하려면 이름을 붙인다.

\`\`\`css
.sidebar { container: side / inline-size; }   /* 이름 / 종류 */

@container side (min-width: 300px) {
  .badge { display: inline; }
}
\`\`\`

### 자리에 비례하는 길이

\`1cqi\`는 가장 가까운 컨테이너 폭의 1%다. 미디어 쿼리에서 쓰던 \`vw\`를 부품 안에서 쓰는 것과 같다. \`clamp()\`와 함께 써서 범위를 막는다. 다음은 \`font-size: clamp(14px, 5cqi, 30px)\`의 값이다.

| 컨테이너의 폭 | 5cqi | 적용되는 값 |
| --- | --- | --- |
| 200 px | 10 px | 14 px |
| 400 px | 20 px | 20 px |
| 800 px | 40 px | 30 px |

### 미디어 쿼리와 나누어 쓰기

| 정하는 것 | 쓰는 것 |
| --- | --- |
| 페이지의 틀(옆 단이 있는지, 메뉴를 접는지) | 미디어 쿼리 |
| 부품 안의 배치(카드, 통계 상자, 댓글) | 컨테이너 쿼리 |
| 사용자의 설정(어두운 테마, 움직임 줄이기) | 미디어 쿼리 |

:::warn 흔한 오해: 컨테이너 쿼리가 있으면 미디어 쿼리는 쓰지 않는다
페이지의 틀을 정하는 것은 화면의 폭이고, 색 설정이나 움직임 설정은 컨테이너에 없다. 부품이 어디에 놓일지 모를 때만 컨테이너 쿼리를 쓴다.
:::
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`.card { container-type: inline-size; } @container (min-width: 300px) { .card { display: flex; } }`를 적었는데 카드가 넓어져도 바뀌지 않는다. 까닭과 고치는 방법을 쓰라.",
      answer: md`
컨테이너 쿼리의 규칙은 컨테이너의 후손에게만 맞는다. \`.card\`가 컨테이너이므로 그 안의 규칙은 \`.card\` 자신에게는 적용되지 않는다. 바깥에 다른 컨테이너가 있으면 그 폭과 비교하고, 없으면 조건이 맞지 않는다.

카드를 감싸는 요소를 컨테이너로 만든다.

\`\`\`css
.card-slot { container-type: inline-size; }
@container (min-width: 300px) { .card { display: flex; } }
\`\`\`
`,
      keyPoints: [
        "컨테이너 자신에게는 규칙이 적용되지 않는다고 썼다.",
        "바깥 요소를 컨테이너로 만든다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`@container (min-width: 400px)`이 비교하는 폭은?",
      choices: ["화면의 폭", "가장 가까운 컨테이너의 안쪽 폭", "바꿀 요소 자신의 폭", "`<body>`의 폭"],
      answer: 1,
      explanation: "조상 가운데 `container-type`이 있는 가장 가까운 요소와 비교한다. 화면의 폭은 `@media`가 비교하고, 요소 자신의 폭은 비교할 수 없다.",
    },
    {
      key: "c2",
      question: "버튼에 `container-type: inline-size`를 주었더니 버튼이 찌그러져 글이 넘친다. 까닭은?",
      choices: [
        "버튼은 컨테이너가 될 수 없다.",
        "`@container` 규칙을 적지 않았다.",
        "폭을 계산할 때 내용이 없다고 보기 때문이다.",
        "`cqi` 단위를 쓰지 않았다.",
      ],
      answer: 2,
      explanation: "버튼의 폭은 내용으로 정해지는데, `inline-size` 컨테이너가 되면 내용을 빼고 계산하므로 여백만 남는다. 폭을 바깥에서 정하는 요소를 컨테이너로 쓴다.",
    },
    {
      key: "c3",
      question: "컨테이너 쿼리로 바꾸기 알맞지 않은 것은?",
      choices: [
        "휴대폰에서 메뉴를 접는 페이지의 틀",
        "본문과 옆 단에 함께 쓰는 상품 카드",
        "대시보드의 칸마다 크기가 다른 통계 상자",
        "넓은 자리에서 사진을 옆에 두는 댓글",
      ],
      answer: 0,
      explanation: "페이지의 틀은 화면의 폭으로 정하므로 미디어 쿼리가 알맞다. 나머지는 놓인 자리의 폭에 따라 달라지는 부품이다.",
    },
    {
      key: "c4",
      question: "폭이 500 px인 컨테이너 안에서 `font-size: clamp(16px, 4cqi, 24px)`의 값은?",
      choices: ["16 px", "24 px", "4 px", "20 px"],
      answer: 3,
      explanation: "4cqi는 $500 \\times 0.04 = 20$ px이고 16과 24 사이라 그대로 쓰인다. 컨테이너가 400 px보다 좁으면 16 px, 600 px보다 넓으면 24 px이 된다.",
    },
  ],
  references: [
    { title: "MDN · CSS 컨테이너 쿼리", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_containment/Container_queries", note: "종류, 이름, 단위" },
    { title: "web.dev · 컨테이너 쿼리 배우기", url: "https://web.dev/learn/css/container-queries", note: "미디어 쿼리와 비교한 설명 (영문)" },
  ],
});
