import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-text-fonts";

export default defineLesson({
  id: "css-text-fonts",
  title: "글꼴과 읽기 좋은 글",
  tier: "core",
  requires: ["css-box-model"],
  goal: "글꼴 목록과 줄 높이, 줄 길이, 줄바꿈 규칙을 정해 한글 본문을 읽기 좋게 만들고, 넘치는 글을 한 줄이나 두 줄로 줄인다.",
  why: "페이지의 대부분은 글이다. 줄 높이와 줄 길이가 맞지 않으면 다음 줄을 찾느라 읽는 속도가 떨어지고, 한글은 낱말 가운데에서 줄이 끊기기 쉽다.",
  body: md`
### 글꼴은 후보의 목록이다

\`\`\`css
body {
  font-family: Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif;
}
\`\`\`

브라우저는 **글자마다** 앞에서부터 찾아 그 글자를 가진 첫 글꼴을 쓴다. 앞에 영어만 든 글꼴을 적고 뒤에 한글 글꼴을 적으면 영어와 한글을 다른 글꼴로 그린다.

- 이름에 빈칸이 있으면 따옴표로 감싼다.
- 마지막에는 \`sans-serif\`(고딕 계열), \`serif\`(명조 계열), \`monospace\`(글자의 너비가 모두 같은 글꼴) 가운데 하나를 적는다. 앞의 글꼴이 하나도 없는 기기에서 쓰인다.

사용자의 기기에 없는 글꼴은 파일을 내려받게 한다.

\`\`\`css
@font-face {
  font-family: Pretendard;
  src: url("/fonts/pretendard.woff2") format("woff2");
  font-weight: 45 920;     /* 한 파일에 든 굵기의 범위 */
  font-display: swap;      /* 받는 동안 다른 글꼴로 먼저 보인다 */
}
\`\`\`

한글 글꼴은 글자가 1만 개를 넘어 파일이 수백 KB에서 수 MB다. 자주 쓰는 글자만 남기거나, 글자를 묶음으로 나누어 페이지에 나온 글자의 묶음만 받게 한다.

### 줄 높이는 단위 없이 적는다

\`line-height\`는 한 줄이 차지하는 높이다. 한글 본문은 글자 크기의 1.6~1.8배, 제목은 1.2~1.4배가 읽기 좋다. 다음 세 줄은 16 px 글자에서 모두 24 px이지만 자식에게 물려주는 값이 다르다.

\`\`\`html-run
<style>
  .plain   { font-size: 16px; line-height: 1.5; }
  .percent { font-size: 16px; line-height: 150%; }
  h2 { font-size: 32px; width: 180px; }
</style>

<div class="plain"><h2>주말 도자기 교실 안내</h2></div>
<div class="percent"><h2>주말 도자기 교실 안내</h2></div>

<script>
  for (const h2 of document.querySelectorAll("h2")) {
    console.log(h2.parentElement.className, getComputedStyle(h2).lineHeight);
  }
</script>
\`\`\`

\`\`\`output
plain 48px
percent 24px
\`\`\`

- \`1.5\`는 **비율**을 물려준다. 32 px 제목의 줄 높이는 $32 \times 1.5 = 48$ px이다.
- \`150%\`와 \`1.5em\`은 부모에서 계산한 **24 px**을 물려준다. 32 px 글자가 24 px 높이의 줄에 놓여 윗줄과 아랫줄이 겹친다.

### 한 줄의 길이

줄이 너무 길면 다음 줄의 처음을 찾기 어렵다. 한글 본문은 한 줄에 30~40자가 알맞다. 한글 한 글자의 너비는 \`1em\`과 비슷하므로 \`max-width: 38em\`이면 38자쯤이다. \`em\`으로 적으면 글자를 키울 때 폭도 함께 커져 글자 수가 유지된다.

### 한글의 줄바꿈

브라우저는 기본으로 한글을 **글자와 글자 사이 어디에서나** 나눈다. 낱말 가운데에서 끊기면 읽는 흐름이 막힌다.

| 선언 | 하는 일 |
| --- | --- |
| \`word-break: keep-all\` | 한글도 빈칸에서만 줄을 바꾼다 |
| \`overflow-wrap: anywhere\` | 상자보다 긴 낱말은 아무 곳에서나 끊는다 |
| \`text-wrap: balance\` | 여러 줄 제목의 줄 길이를 비슷하게 맞춘다 |

\`\`\`html-run
<style>
  p { width: 120px; padding: 8px; background: whitesmoke; }
  .keep { word-break: keep-all; }
</style>

<p>주문하신 상품이 오늘 도착했습니다</p>
<p class="keep">주문하신 상품이 오늘 도착했습니다</p>
\`\`\`

:::warn 흔한 오해: \`keep-all\`만 적으면 줄바꿈은 끝난다
\`keep-all\`은 빈칸이 없는 긴 주소나 이어 쓴 글을 끊지 않으므로 좁은 화면에서 상자 밖으로 넘친다. \`overflow-wrap: anywhere\`를 함께 적으면 평소에는 빈칸에서 바꾸고, 한 낱말이 상자보다 길 때만 가운데를 끊는다.
:::

### 넘치는 글 줄이기

한 줄로 줄이려면 세 선언이 모두 필요하다. 줄을 바꾸지 않고, 넘친 것을 자르고, 자른 자리에 \`…\`을 넣는다.

\`\`\`css
.name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.summary {                       /* 두 줄까지만 */
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
\`\`\`

\`-webkit-\`이 붙었지만 모든 주요 브라우저가 지원한다. \`text-overflow\`는 여러 줄에는 쓸 수 없다. 줄인 글에는 전체를 볼 방법(상세 화면으로 가는 링크 등)이 있어야 한다. 가격이나 주의 사항처럼 빠지면 안 되는 글은 줄이지 않는다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`body { font-size: 16px; line-height: 160%; }`인 페이지에서 28 px 제목이 두 줄이 되자 윗줄과 아랫줄이 겹쳤다. 제목의 줄 높이를 계산해 까닭을 밝히고 고치라.",
      answer: md`
\`160%\`는 \`body\`에서 $16 \times 1.6 = 25.6$ px로 계산되고, 자식은 이 **px 값**을 물려받는다. 제목은 글자가 28 px인데 줄 높이가 25.6 px이라 줄이 겹친다.

\`\`\`css
body { font-size: 16px; line-height: 1.6; }
\`\`\`

단위를 빼면 비율이 전해져 제목의 줄 높이는 $28 \times 1.6 = 44.8$ px이 된다. 제목에는 \`line-height: 1.3\`처럼 더 좁은 값을 따로 주기도 한다.
`,
      keyPoints: [
        "25.6 px을 계산하고 그 값이 물려진다고 썼다.",
        "글자보다 줄이 낮아 겹친다고 썼다.",
        "단위 없는 값으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`font-family: Roboto, \"Noto Sans KR\", sans-serif`이고 Roboto에는 한글이 없다. \"Web 개발\"은 어떻게 보이는가?",
      choices: [
        "Web은 Roboto, 개발은 Noto Sans KR로 보인다.",
        "모두 Roboto로 보이고, 한글은 글꼴에 없어 네모로 나온다.",
        "모두 Noto Sans KR로 보인다.",
        "목록의 마지막인 `sans-serif`로 보인다.",
      ],
      answer: 0,
      explanation: "글꼴은 글자마다 고른다. 그 글자가 없는 글꼴은 건너뛰고 다음 후보를 찾는다. 낱말이나 문단이 통째로 바뀌지 않는다.",
    },
    {
      key: "c2",
      question: "부모는 `font-size: 20px; line-height: 1.5`이고 자식은 `font-size: 12px`이다. 자식의 줄 높이는?",
      choices: ["30 px", "12 px", "24 px", "18 px"],
      answer: 3,
      explanation: "단위 없는 값은 비율을 물려주므로 $12 \\times 1.5 = 18$ px이다. 30 px은 부모의 줄 높이로, `150%`나 `1.5em`으로 적었을 때 물려받는 값이다.",
    },
    {
      key: "c3",
      question: "좁은 카드에서 한글이 낱말 가운데에서 끊기지 않게 하면서, 긴 주소가 넘치는 일도 막으려면?",
      choices: [
        "`white-space: nowrap`",
        "`word-break: break-all`",
        "`word-break: keep-all; overflow-wrap: anywhere`",
        "`text-overflow: ellipsis; word-break: normal`",
      ],
      answer: 2,
      explanation: "`keep-all`이 빈칸에서만 줄을 바꾸게 하고, `anywhere`가 상자보다 긴 낱말만 끊는다. `break-all`은 영어까지 아무 곳에서나 끊고, `nowrap`은 줄을 전혀 바꾸지 않는다.",
    },
    {
      key: "c4",
      question: "`text-overflow: ellipsis`를 적었는데 글이 두 줄로 나오고 줄임표가 없다. 빠진 것은?",
      choices: [
        "`font-family`",
        "`white-space: nowrap`과 `overflow: hidden`",
        "한 줄의 높이로 고정한 `height: 1.5em`",
        "`word-break: keep-all`",
      ],
      answer: 1,
      explanation: "줄을 바꾸지 않아야 옆으로 넘치고, 넘친 것을 잘라야 줄임표가 나온다. 높이를 고정하면 둘째 줄이 가려질 뿐 줄임표는 나오지 않는다.",
    },
    {
      key: "c5",
      question: "본문 상자의 너비를 `max-width: 36em`으로 정하는 까닭은?",
      choices: [
        "글자의 크기와 관계없이 어떤 화면에서도 36 px이 되기 때문이다.",
        "글자를 키워도 한 줄의 글자 수가 비슷하게 유지되기 때문이다.",
        "화면 폭의 36%를 차지하기 때문이다.",
        "글꼴 파일을 덜 받기 때문이다.",
      ],
      answer: 1,
      explanation: "em은 글자 크기를 기준으로 하므로 글자가 커지면 상자도 넓어진다. px로 정하면 글자를 키웠을 때 한 줄의 글자 수가 줄어든다. 화면 폭의 비율은 vw로 적는다.",
    },
  ],
  references: [
    { title: "MDN · font-family", url: "https://developer.mozilla.org/ko/docs/Web/CSS/font-family", note: "글꼴 목록과 총칭 글꼴" },
    { title: "MDN · word-break", url: "https://developer.mozilla.org/ko/docs/Web/CSS/word-break", note: "한글과 영어의 줄바꿈 비교" },
    { title: "MDN · line-height", url: "https://developer.mozilla.org/ko/docs/Web/CSS/line-height", note: "단위 없는 값을 권하는 까닭" },
  ],
});
