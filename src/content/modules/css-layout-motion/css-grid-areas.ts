import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-grid-areas";

export default defineLesson({
  id: "css-grid-areas",
  title: "Grid로 짜는 화면 틀",
  tier: "core",
  requires: ["css-flex-grid", "css-flow-sizing"],
  goal: "이름 붙인 자리로 화면의 틀을 만들어 폭에 따라 바꾸고, 열의 수와 칸의 너비를 계산하며, 카드끼리 줄을 맞춘다.",
  why: "옆 단이 있는 화면을 좁은 화면에서 한 줄로 바꾸는 일은 거의 모든 사이트에 있다. 자리를 그림처럼 적어 두면 HTML을 건드리지 않고 폭마다 틀만 바꿀 수 있다.",
  body: md`
### 자리에 이름을 붙이기

\`grid-template-areas\`에는 화면의 틀을 글로 그린다. 따옴표 하나가 한 행이고 낱말 하나가 한 열이다.

\`\`\`html-run
<style>
  .page {
    display: grid;
    gap: 8px;
    grid-template-columns: 120px 1fr;
    grid-template-areas:
      "head head"
      "nav  main"
      "foot foot";
  }
  header { grid-area: head; }
  nav    { grid-area: nav; }
  main   { grid-area: main; }
  footer { grid-area: foot; }
  .page > * { background: lightsteelblue; padding: 12px; }
</style>

<div class="page">
  <header>머리말</header>
  <main>본문</main>
  <nav>메뉴</nav>
  <footer>꼬리말</footer>
</div>
\`\`\`

HTML에서는 본문이 메뉴보다 먼저 있지만 화면에서는 메뉴가 왼쪽에 놓인다. 자리를 정하는 것은 순서가 아니라 이름이다. 지킬 규칙은 세 가지다.

- 같은 이름은 **직사각형**으로 이어져야 한다. \`"a a" "b a"\`처럼 꺾인 모양은 틀린 값이라 선언 전체가 버려진다.
- 모든 행의 낱말 수가 같아야 한다.
- 비워 둘 칸은 마침표(\`.\`)로 적는다.

폭에 따라 틀을 바꿀 때는 이 그림만 다시 적는다. \`@media (조건) { … }\` 안의 규칙은 조건이 맞을 때만 적용되며, \`(min-width: 700px)\`은 화면의 폭이 700 px 이상이라는 조건이다. 좁은 화면의 틀을 기본으로 적고 넓은 화면에서 덮어쓴다([[lesson:css-responsive]]).

\`\`\`css
.page { display: grid; gap: 16px; grid-template-areas: "head" "main" "nav" "foot"; }

@media (min-width: 700px) {
  .page {
    grid-template-columns: 200px 1fr;
    grid-template-areas: "head head" "nav main" "foot foot";
  }
}
\`\`\`

### 번호로 자리를 정하기

칸을 나누는 선에는 1부터 번호가 붙는다. 열이 셋이면 세로선은 1~4번이다.

| 선언 | 차지하는 열 |
| --- | --- |
| \`grid-column: 1 / 3\` | 1번 선에서 3번 선까지, 곧 두 열 |
| \`grid-column: span 2\` | 놓일 자리부터 두 열 |
| \`grid-column: 1 / -1\` | 처음부터 끝까지. \`-1\`은 마지막 선이다 |

목록 가운데에 폭을 모두 쓰는 배너를 넣을 때 \`1 / -1\`을 쓴다. 열의 수가 바뀌어도 고칠 것이 없다. 행은 적지 않아도 필요한 만큼 저절로 생기고, 그 높이는 \`grid-auto-rows\`로 정한다.

### 열의 수를 저절로 정하기: \`auto-fill\`과 \`auto-fit\`

[[lesson:css-flex-grid]]의 식으로 폭 900 px, 최소 200 px, 간격 20 px을 계산하면 $\lfloor 920 / 220 \rfloor = 4$열이고 한 칸은 $(900 - 60) / 4 = 210$ px이다. 항목이 둘뿐일 때 두 값의 차이가 드러난다.

| 값 | 남은 두 열 | 항목 하나의 너비 |
| --- | --- | --- |
| \`auto-fill\` | 빈 채로 둔다 | 210 px |
| \`auto-fit\` | 접어서 없앤다 | $(900 - 20) / 2 = 440$ px |

검색 결과처럼 개수가 바뀌는 목록은 \`auto-fill\`이 알맞다. 결과가 하나일 때 카드가 화면 전체로 늘어나지 않는다.

부모가 최소 너비보다 좁으면 칸이 넘친다. 부모가 150 px인데 최소가 200 px이면 칸은 200 px이다. 최소를 \`minmax(min(200px, 100%), 1fr)\`로 적으면 부모보다 커지지 않는다.

:::warn 흔한 오해: 1fr 1fr이면 두 열의 너비가 언제나 같다
\`1fr\`은 \`minmax(auto, 1fr)\`의 줄임이라 **내용의 최소 너비보다 좁아지지 않는다.** 폭 400 px에 300 px짜리 그림이 들어오면 두 열은 200 px씩이 아니라 300 px과 100 px이 된다. 내용과 관계없이 똑같이 나누려면 \`minmax(0, 1fr)\`을 쓴다.
:::

### 카드끼리 줄을 맞추기: subgrid

카드마다 이름의 줄 수가 다르면 설명과 가격이 시작하는 높이도 어긋난다. 카드가 바깥 목록의 행을 물려받아 쓰면 같은 줄의 카드끼리 높이가 맞는다.

\`\`\`css
.list { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 16px; }
.card { display: grid; grid-row: span 3; grid-template-rows: subgrid; gap: 4px; }
\`\`\`

\`span 3\`은 카드가 이름, 설명, 가격의 세 행을 차지한다는 뜻이고, \`subgrid\`는 그 세 행의 높이를 바깥에서 정한 대로 쓴다는 뜻이다. 같은 행에 있는 이름 가운데 가장 높은 것에 맞춰 모든 카드의 설명이 같은 높이에서 시작한다.

### 채워지는 순서

항목은 왼쪽 위부터 차례로 놓인다. 넓은 항목이 들어가지 못해 생긴 빈칸은 비워 둔다. \`grid-auto-flow: dense\`는 뒤의 작은 항목으로 빈칸을 메우지만, 화면의 순서가 HTML의 순서와 달라진다. 사진 모음처럼 순서에 뜻이 없을 때만 쓴다.
`,
  experiment: {
    title: "열의 수와 칸의 너비",
    diagram: "css-grid-tracks",
    instructions: md`
1. 부모 900 px, 최소 200 px, 간격 20 px, 항목 2개에서 \`auto-fill\`과 \`auto-fit\`의 칸 너비를 기록하십시오.
2. 부모의 너비를 줄이며 열이 넷에서 셋으로 바뀌는 지점을 찾으십시오. 본문의 식으로 미리 계산하십시오.
3. 부모를 900 px로 되돌리고 항목을 하나씩 늘리십시오. 몇 개부터 두 방법의 결과가 같아지는지 확인하십시오.
4. 부모를 240 px, 최소를 300 px로 바꾸어 무슨 일이 생기는지 보십시오.
`,
    expected: md`
- \`auto-fill\`은 210 px, \`auto-fit\`은 440 px이다.
- 네 열에는 $4 \times 200 + 3 \times 20 = 860$ px이 필요하다. 860 px에서는 넷, 850 px에서는 셋이다.
- 네 개부터 같다. 접을 빈 열이 없기 때문이다.
- 열은 하나이고 너비는 300 px이라 부모를 60 px 넘는다. 최소를 \`min(300px, 100%)\`로 적으면 240 px이 된다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`grid-template-columns: 200px 1fr`인 화면에서 본문에 긴 코드 한 줄이 들어가자 옆 단은 그대로인데 페이지에 가로 스크롤이 생겼다. 코드에는 `overflow: auto`가 있다. 까닭과 고치는 방법을 쓰라.",
      answer: md`
\`1fr\`은 \`minmax(auto, 1fr)\`이라 안에 든 내용의 최소 너비보다 좁아지지 않는다. 줄을 바꾸지 않는 코드의 최소 너비는 한 줄 전체이므로 본문 열이 그만큼 넓어지고 페이지가 넘친다. 코드의 상자도 함께 넓어져 넘친 것이 없으니 \`overflow: auto\`의 스크롤도 생기지 않는다.

열을 \`200px minmax(0, 1fr)\`로 적거나 본문에 \`min-width: 0\`을 준다. 그러면 본문이 남는 너비에 맞춰지고 코드가 제 상자 안에서 스크롤된다.
`,
      keyPoints: [
        "1fr의 최솟값이 내용의 최소 너비라고 썼다.",
        "코드 한 줄 때문에 열이 넓어진다고 썼다.",
        "`minmax(0, 1fr)`이나 `min-width: 0`으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "버려지는 값은?",
      choices: [
        "`\"a a\" \"b c\"`",
        "`\"a b\" \"a c\"`",
        "`\". a\" \"b a\"`",
        "`\"a a\" \"a b\"`",
      ],
      answer: 3,
      explanation: "`a`가 ㄱ자로 꺾여 직사각형이 아니다. 세로로 이어진 `\"a b\" \"a c\"`와 마침표로 비운 칸은 맞는 값이다. 틀리면 그 선언이 통째로 버려진다.",
    },
    {
      key: "c2",
      question: "폭 640 px, 간격 20 px에서 `repeat(auto-fill, minmax(200px, 1fr))`의 열의 수와 한 칸의 너비는?",
      choices: ["3열, 200 px", "3열, 213.3 px", "4열, 145 px", "2열, 310 px"],
      answer: 0,
      explanation: "$\\lfloor 660 / 220 \\rfloor = 3$열이고 $(640 - 40) / 3 = 200$ px이다. 213.3 px은 간격을 빼지 않고 640을 3으로 나눈 값이다.",
    },
    {
      key: "c3",
      question: "상품이 하나만 검색되었을 때 카드가 화면 폭만큼 늘어나지 않게 하려면?",
      choices: ["`auto-fit`", "`1fr`", "`auto-fill`", "`grid-column: 1 / -1`"],
      answer: 2,
      explanation: "`auto-fill`은 빈 열을 남겨 두므로 카드가 한 칸의 너비를 지킨다. `auto-fit`은 빈 열을 접어 카드가 전체로 늘어난다. `1 / -1`은 모든 열을 차지하게 한다.",
    },
    {
      key: "c4",
      question: "폭 600 px, `gap` 없이 `grid-template-columns: 1fr 1fr 1fr`인데 첫 칸에 줄일 수 없는 300 px 그림이 있다. 열의 너비는?",
      choices: ["200, 200, 200", "300, 150, 150", "300, 200, 100", "300, 300, 0"],
      answer: 1,
      explanation: "1fr은 내용의 최소 너비보다 좁아지지 않으므로 첫 열이 300 px을 갖고, 남은 300 px을 나머지 두 열이 똑같이 나눈다. 모두 200 px로 만들려면 `minmax(0, 1fr)`을 쓴다.",
    },
    {
      key: "c5",
      question: "열의 수가 화면마다 달라지는 목록에서 배너가 언제나 한 줄을 모두 차지하게 하려면?",
      choices: ["`grid-column: span 4`", "`width: 100vw`", "`grid-column: 1 / 4`", "`grid-column: 1 / -1`"],
      answer: 3,
      explanation: "-1은 열이 몇 개든 마지막 선이다. `span 4`나 `1 / 4`는 열이 넷이나 셋일 때만 맞고, 열이 그보다 적으면 없는 열을 새로 만들어 넘친다.",
    },
  ],
  references: [
    { title: "MDN · 그리드", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/CSS_layout/Grids", note: "이름 붙인 자리와 번호로 놓기" },
    { title: "MDN · grid-template-areas", url: "https://developer.mozilla.org/ko/docs/Web/CSS/grid-template-areas", note: "직사각형 규칙과 예제" },
    { title: "MDN · 서브그리드", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid", note: "바깥의 행과 열을 물려받기 (영문)" },
  ],
});
