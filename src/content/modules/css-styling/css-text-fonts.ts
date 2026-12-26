import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-text-fonts";

export default defineLesson({
  id: "css-text-fonts",
  title: "글꼴과 읽기 좋은 글",
  tier: "core",
  requires: ["css-box-model"],
  goal: "글꼴 목록과 줄 높이, 한 줄의 길이, 줄바꿈 규칙을 지정해 한글 본문을 읽기 쉽게 만들고, 넘치는 문장을 한 줄이나 두 줄로 줄여 표시한다.",
  why: "웹 페이지의 내용은 대부분 텍스트다. 한 줄이 너무 길거나 위아래의 줄이 너무 가까우면 다음 줄의 시작을 찾기 어려워 읽는 속도가 떨어진다. 따로 지정하지 않으면 한글 단어의 중간에서 줄이 바뀌기도 한다. 상품 이름처럼 길이가 제각각인 문장은 화면의 배치를 어긋나게 한다. 이 문제들은 CSS 선언 몇 개로 해결할 수 있다.",
  body: md`
### 글꼴은 후보를 나열해 지정한다

**글꼴(font)**은 문자의 모양을 모아 둔 데이터다. 기기마다 설치된 글꼴이 다르므로, 작성자의 컴퓨터에 있는 글꼴이 방문자의 기기에는 없을 수 있다. 그래서 \`font-family\` 속성에는 글꼴의 후보를 쉼표로 구분해 여러 개 지정한다. 다음 코드는 페이지 전체에 쓸 글꼴의 후보를 다섯 개 지정한다.

\`\`\`css
body {
  font-family: Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif;
}
\`\`\`

| 후보 | 뜻 |
| --- | --- |
| \`Pretendard\` | 페이지가 파일로 제공하는 한글 글꼴. 제공하는 방법은 아래에서 다룬다 |
| \`"Apple SD Gothic Neo"\` | 애플 기기에 설치된 한글 글꼴 |
| \`"Malgun Gothic"\` | Windows에 설치된 한글 글꼴(맑은 고딕) |
| \`system-ui\` | Windows나 iOS 같은 운영체제가 메뉴와 버튼에 쓰는 기본 글꼴 |
| \`sans-serif\` | 고딕 계열의 글꼴이면 어느 것이든 쓰라는 뜻 |

브라우저는 **문자마다** 목록을 앞에서부터 확인해, 그 문자가 들어 있는 첫 글꼴로 표시한다. 예를 들어 Windows에서 \`font-family: Arial, "Malgun Gothic", sans-serif\`를 지정하고 \`CSS 배우기\`를 표시한다. Arial에는 영어 문자는 있지만 한글이 없다. 그래서 \`CSS\`는 Arial로, \`배우기\`는 맑은 고딕으로 표시된다.

목록을 작성할 때는 두 가지를 지킨다.

- 이름에 공백이 있으면 따옴표로 감싼다.
- 마지막에는 **총칭 글꼴(generic font family)**을 쓴다. 총칭 글꼴은 글꼴의 이름 대신 종류만 지정하는 값이다. 앞의 후보가 하나도 없는 기기에서는 브라우저가 그 종류의 글꼴 하나를 선택한다.

| 총칭 글꼴 | 종류 |
| --- | --- |
| \`sans-serif\` | 고딕 계열. 획의 끝에 장식이 없다 |
| \`serif\` | 명조 계열. 획의 끝에 작은 돌출 부분이 있다 |
| \`monospace\` | 문자의 너비가 모두 같은 글꼴. 주로 코드를 표시할 때 쓴다 |

### 글꼴 파일을 내려받게 하기

방문자의 기기에 없는 글꼴을 쓰려면 글꼴 파일을 서버에 두고 브라우저가 내려받게 한다. 이런 글꼴을 **웹 글꼴(web font)**이라 한다. \`@font-face\`는 글꼴의 이름과 파일의 위치를 브라우저에 알리는 규칙이다. 다음 코드는 앞의 목록에서 첫 후보로 쓴 Pretendard를 파일로 제공한다.

\`\`\`css
@font-face {
  font-family: Pretendard;
  src: url("/fonts/pretendard.woff2") format("woff2");
  font-weight: 45 920;     /* 이 파일이 지원하는 굵기의 범위 */
  font-display: swap;      /* 내려받는 동안 다음 후보로 먼저 표시 */
}
\`\`\`

- \`font-family\`: 이 글꼴에 붙일 이름이다. 앞의 \`body\` 규칙에 쓴 이름과 같아야 한다.
- \`src\`: \`url(...)\`은 파일의 주소, \`format(...)\`은 파일의 형식이다. WOFF2(Web Open Font Format 2)는 웹에서 전송하기 좋게 글꼴을 압축한 형식이다.
- \`font-weight\`: 글자의 굵기다. 보통 굵기는 400, 굵은 글자는 700이다. 이 파일 하나로 45부터 920까지의 굵기를 표시할 수 있다.
- \`font-display: swap\`: 파일을 내려받는 동안 목록의 다음 후보로 글자를 먼저 표시하고, 내려받기가 끝나면 이 글꼴로 바꾼다.

한글 글꼴은 문자가 1만 개를 넘어 파일의 크기가 수백 KB에서 수 MB에 이른다. 내려받는 시간을 줄이려면 자주 쓰는 문자만 남긴 파일을 만든다. 문자를 여러 파일로 나누어, 페이지에 나온 문자가 들어 있는 파일만 받게 하는 방법도 있다.

### 줄 높이는 단위 없이 지정한다

**줄 높이(line height)**는 글자 한 줄이 차지하는 세로 길이이며 \`line-height\` 속성으로 지정한다. 줄 높이가 글자 크기와 비슷하면 위아래의 줄이 가까워 읽기 어렵다. 한글 본문은 글자 크기의 1.6~1.8배, 제목은 1.2~1.4배가 읽기 좋다.

글자 크기가 16 px인 요소의 줄 높이는 \`1.5\`, \`150%\`, \`1.5em\` 가운데 무엇을 지정해도 24 px이다. 세 값은 모두 글자 크기의 1.5배를 뜻하며, \`1em\`은 그 요소의 글자 크기와 같은 길이다. 그러나 **자식 요소가 상속받는 값**은 다르다. 다음 코드는 부모의 줄 높이를 하나는 \`1.5\`로, 다른 하나는 \`150%\`로 지정한다. 그 안에 있는 32 px 제목의 줄 높이가 각각 몇 px인지 결과에서 확인한다.

\`<script>\` 안의 코드는 아직 배우지 않은 JavaScript이며 여기서는 결과를 출력하는 데만 쓴다. 각 부분의 뜻은 다음과 같다.

- \`document.querySelectorAll("h2")\`는 페이지의 \`h2\` 요소를 모두 찾는다. \`for\`는 찾은 요소마다 중괄호 안의 코드를 실행한다.
- \`h2.parentElement.className\`은 부모 요소의 클래스 이름이다.
- \`getComputedStyle(h2).lineHeight\`는 브라우저가 계산한 그 제목의 줄 높이다.
- \`console.log(...)\`는 괄호 안의 값을 출력한다.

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

- \`.plain\`의 \`1.5\`는 **비율**로 상속된다. 제목은 자신의 글자 크기에 1.5를 곱하므로 줄 높이가 $32 \times 1.5 = 48$ px이다.
- \`.percent\`의 \`150%\`는 부모에서 먼저 $16 \times 1.5 = 24$ px로 계산되고, 제목은 이 24 px을 상속받는다. 32 px 글자가 24 px 높이의 줄에 놓이므로 윗줄과 아랫줄이 겹친다. \`1.5em\`으로 지정해도 결과가 같다.

그래서 줄 높이는 단위 없는 수로 지정한다.

### 한 줄의 길이

줄이 너무 길면 한 줄을 다 읽은 뒤 다음 줄의 시작을 찾기 어렵다. 한글 본문은 한 줄에 30~40자가 알맞다. 한 줄의 길이는 요소의 너비를 제한하는 \`max-width\` 속성으로 정한다. 요소는 지정한 값보다 넓어지지 않으며, 화면이 그보다 좁으면 화면에 맞게 좁아진다.

단위로는 \`em\`을 쓴다. \`1em\`은 그 요소의 글자 크기와 같고, 한글 한 글자의 너비도 \`1em\`과 비슷하다. 따라서 \`max-width: 38em\`이면 한 줄에 38자쯤 들어간다. 다음 표는 글자 크기를 16 px에서 20 px로 키웠을 때의 너비와 글자 수를 비교한 것이다.

| 지정한 값 | 글자 크기 16 px | 글자 크기 20 px |
| --- | --- | --- |
| \`max-width: 38em\` | 608 px, 약 38자 | 760 px, 약 38자 |
| \`max-width: 608px\` | 608 px, 약 38자 | 608 px, 약 30자 |

\`em\`으로 지정하면 글자를 키울 때 너비도 함께 커져 한 줄의 글자 수가 유지된다.

### 한글의 줄바꿈

브라우저는 기본으로 한글을 **어느 문자 사이에서나** 다음 줄로 넘긴다. 그래서 \`도착했습니다\`가 \`도착했습니\`와 \`다\`로 나뉘기도 한다. 단어가 중간에서 나뉘면 뜻을 파악하기 어렵다. 줄을 바꾸는 위치는 다음 선언으로 조정한다.

| 선언 | 하는 일 |
| --- | --- |
| \`word-break: keep-all\` | 한글도 공백에서만 줄을 바꾼다 |
| \`overflow-wrap: anywhere\` | 요소의 너비보다 긴 단어는 중간에서도 줄을 바꾼다 |
| \`text-wrap: balance\` | 여러 줄인 제목에서 줄마다 길이를 비슷하게 맞춘다 |

다음 코드는 너비가 같은 문단 두 개에 같은 문장을 넣고, 둘째 문단에만 \`keep-all\`을 지정한다. 단어의 중간에서 줄이 바뀌는 문단이 어느 쪽인지 확인한다.

\`\`\`html-run
<style>
  p { width: 120px; padding: 8px; background: whitesmoke; }
  .keep { word-break: keep-all; }
</style>

<p>주문하신 상품이 오늘 도착했습니다</p>
<p class="keep">주문하신 상품이 오늘 도착했습니다</p>
\`\`\`

첫째 문단에서는 단어의 중간에서 줄이 바뀌고, 둘째 문단에서는 공백에서만 줄이 바뀐다. 기기의 글꼴에 따라 줄이 바뀌는 위치는 조금 다를 수 있다.

:::warn 흔한 오해: \`keep-all\`만 지정하면 줄바꿈 문제가 모두 해결된다
\`keep-all\`은 공백이 없는 긴 주소나 띄어 쓰지 않은 문장을 나누지 않는다. 그래서 좁은 화면에서는 문장이 요소 밖으로 넘친다. \`overflow-wrap: anywhere\`를 함께 지정하면 평소에는 공백에서 줄을 바꾸고, 단어 하나가 요소의 너비보다 길 때만 그 단어의 중간에서 줄을 바꾼다.
:::

### 넘치는 문장 줄이기

상품 이름처럼 길이가 일정하지 않은 문장을 좁은 카드에 넣으면 카드마다 높이가 달라진다. 넘치는 부분을 가리고 그 자리에 줄임표 \`…\`를 표시하는 것을 **말줄임(ellipsis)**이라 한다. 다음 코드에서 \`.name\`은 한 줄만, \`.summary\`는 두 줄까지만 표시한다.

\`\`\`css
.name {                          /* 한 줄만 표시 */
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.summary {                       /* 두 줄까지 표시 */
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
\`\`\`

한 줄로 줄이려면 세 선언이 모두 필요하다.

- \`white-space: nowrap\`: 문장이 요소의 너비보다 길어도 줄을 바꾸지 않는다.
- \`overflow: hidden\`: 요소 밖으로 넘친 부분을 가린다.
- \`text-overflow: ellipsis\`: 가린 자리에 \`…\`를 표시한다.

\`text-overflow\`는 한 줄에서 옆으로 넘친 부분에만 적용되므로 여러 줄에는 쓸 수 없다. 여러 줄을 줄일 때는 \`-webkit-line-clamp\`에 표시할 줄의 수를 지정한다. 이 속성은 \`display: -webkit-box\`와 \`-webkit-box-orient: vertical\`을 함께 지정해야 동작한다. 셋째 줄부터는 \`overflow: hidden\`이 가린다.

\`-webkit-\`은 일부 브라우저가 표준이 정해지기 전에 도입한 기능에 붙인 접두사다. 지금은 주요 브라우저가 모두 이 방법을 지원한다.

줄인 문장에는 전체를 볼 방법이 있어야 한다. 예를 들어 상세 화면으로 이동하는 링크를 둔다. 가격이나 주의 사항처럼 빠지면 안 되는 내용은 줄이지 않는다.

### 숫자의 자리 맞추기

위아래로 놓인 가격은 자릿수가 맞아야 크기를 비교하기 쉽다. 이때는 두 선언을 함께 쓴다.

- \`text-align: right\`: 텍스트를 요소의 오른쪽 끝에 맞춘다.
- \`font-variant-numeric: tabular-nums\`: 숫자 0~9를 모두 같은 너비로 표시한다. 글꼴에 따라 \`1\`이 \`8\`보다 좁아, 이 선언이 없으면 자릿수가 어긋날 수 있다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`body { font-size: 16px; line-height: 160%; }`를 지정한 페이지에서 글자 크기가 28 px인 제목이 두 줄이 되자 윗줄과 아랫줄이 겹쳤다. 제목의 줄 높이를 계산해 겹치는 이유를 설명하고 CSS를 고쳐라.",
      answer: md`
\`160%\`는 \`body\`에서 $16 \times 1.6 = 25.6$ px로 계산되고, 제목은 계산을 마친 이 값을 상속받는다. 제목은 글자 크기가 28 px인데 줄 높이가 25.6 px이므로 윗줄과 아랫줄이 겹친다.

\`\`\`css
body { font-size: 16px; line-height: 1.6; }
\`\`\`

단위를 빼면 제목이 비율 1.6을 상속받아 줄 높이가 $28 \times 1.6 = 44.8$ px이 된다. 제목의 줄 사이가 너무 넓어 보이면 제목에만 \`line-height: 1.3\`처럼 더 작은 값을 지정한다.
`,
      keyPoints: [
        "줄 높이 25.6 px을 계산하고 제목이 이 값을 상속받는다고 설명했다.",
        "줄 높이가 글자 크기 28 px보다 작아 줄이 겹친다고 설명했다.",
        "`line-height`를 단위 없는 수로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`font-family: Roboto, \"Noto Sans KR\", sans-serif`를 지정한 요소에 `Web 개발`이라는 문구가 있다. 두 글꼴은 모두 기기에 있고, Roboto에는 한글이 없다. 문구는 어떻게 표시되는가?",
      choices: [
        "Web은 Roboto, 개발은 Noto Sans KR로 보인다.",
        "모두 Roboto로 보이고, 한글은 글꼴에 없어 네모로 나온다.",
        "모두 Noto Sans KR로 보인다.",
        "목록의 마지막인 `sans-serif`로 보인다.",
      ],
      answer: 0,
      explanation: "브라우저는 문자마다 목록의 앞에서부터 그 문자가 들어 있는 글꼴을 찾는다. 영어 문자는 첫 후보인 Roboto에 있고, 한글은 다음 후보인 Noto Sans KR에 있다. 한 글꼴에 없는 문자가 있어도 문구 전체의 글꼴이 바뀌지는 않는다. 네모는 어느 글꼴에도 그 문자가 없을 때 나타난다. `sans-serif`는 앞의 두 글꼴에 문자가 없을 때만 쓰인다.",
    },
    {
      key: "c2",
      question: "부모 요소에 `font-size: 20px; line-height: 1.5`를 지정하고, 자식 요소에는 `font-size: 12px`만 지정했다. 자식의 줄 높이는?",
      choices: ["30 px", "12 px", "24 px", "18 px"],
      answer: 3,
      explanation: "단위 없는 1.5는 비율로 상속되므로 자식의 글자 크기에 곱한다. 줄 높이는 $12 \\times 1.5 = 18$ px이다. 30 px은 부모의 줄 높이이며, `150%`나 `1.5em`으로 지정했을 때 상속받는 값이다. 12 px은 비율을 곱하지 않은 글자 크기다. 24 px은 부모도 자식도 아닌 16 px에 1.5를 곱한 값이다.",
    },
    {
      key: "c3",
      question: "좁은 카드에서 한글 단어가 중간에서 나뉘지 않게 하고, 공백이 없는 긴 주소도 카드 밖으로 넘치지 않게 하려고 한다. 알맞은 선언은?",
      choices: [
        "`white-space: nowrap`",
        "`word-break: break-all`",
        "`word-break: keep-all; overflow-wrap: anywhere`",
        "`text-overflow: ellipsis; word-break: normal`",
      ],
      answer: 2,
      explanation: "`keep-all`은 공백에서만 줄을 바꾸게 하고, `anywhere`는 요소의 너비보다 긴 단어만 중간에서 줄을 바꾸게 한다. `nowrap`은 줄을 전혀 바꾸지 않으므로 주소가 넘친다. `break-all`은 한글과 영어를 모두 단어의 중간에서 나눈다. `text-overflow`는 줄바꿈을 정하는 속성이 아니고, `word-break: normal`은 한글 단어를 중간에서 나누는 기본값이다.",
    },
    {
      key: "c4",
      question: "상품 이름에 `text-overflow: ellipsis`만 지정했더니 이름이 두 줄로 표시되고 줄임표가 나타나지 않는다. 한 줄로 줄이고 줄임표를 표시하려면 무엇을 추가해야 하는가?",
      choices: [
        "`font-family`",
        "`white-space: nowrap`과 `overflow: hidden`",
        "한 줄의 높이로 고정한 `height: 1.5em`",
        "`word-break: keep-all`",
      ],
      answer: 1,
      explanation: "`nowrap`으로 줄을 바꾸지 않아야 문장이 옆으로 넘치고, `hidden`으로 넘친 부분을 가려야 그 자리에 줄임표가 표시된다. 높이만 고정하면 문장은 여전히 두 줄이므로 줄임표가 나타나지 않는다. `font-family`는 글꼴을 정하는 속성이다. `keep-all`은 공백에서 줄을 바꾸게 하므로 이름이 한 줄로 줄지 않는다.",
    },
    {
      key: "c5",
      question: "본문의 너비를 px로 지정하지 않고 `max-width: 36em`으로 지정하는 이유는?",
      choices: [
        "글자의 크기와 관계없이 어떤 화면에서도 36 px이 되기 때문이다.",
        "글자를 키워도 한 줄의 글자 수가 비슷하게 유지되기 때문이다.",
        "화면 너비의 36%를 차지하기 때문이다.",
        "내려받을 글꼴 파일이 작아지기 때문이다.",
      ],
      answer: 1,
      explanation: "`em`은 그 요소의 글자 크기를 기준으로 하는 단위다. 글자가 커지면 36em도 함께 커지므로 한 줄의 글자 수가 비슷하게 유지된다. px로 지정하면 글자를 키웠을 때 한 줄의 글자 수가 줄어든다. 1em은 1 px이 아니라 글자 크기이므로 36 px이 되지 않는다. 화면 너비에 대한 비율은 `vw` 단위로 지정하며, 너비는 글꼴 파일의 크기와 관계가 없다.",
    },
  ],
  references: [
    { title: "MDN · font-family", url: "https://developer.mozilla.org/ko/docs/Web/CSS/font-family", note: "글꼴 목록과 총칭 글꼴" },
    { title: "MDN · word-break", url: "https://developer.mozilla.org/ko/docs/Web/CSS/word-break", note: "한글과 영어의 줄바꿈 비교" },
    { title: "MDN · line-height", url: "https://developer.mozilla.org/ko/docs/Web/CSS/line-height", note: "단위 없는 값을 권장하는 이유" },
  ],
});
