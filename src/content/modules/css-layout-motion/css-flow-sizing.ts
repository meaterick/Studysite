import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-flow-sizing";

export default defineLesson({
  id: "css-flow-sizing",
  title: "크기가 정해지는 규칙",
  tier: "core",
  requires: ["css-box-model", "css-flex-grid"],
  goal: "폭과 높이가 각각 무엇으로 정해지는지 판정하고, 내용이 늘거나 화면이 달라져도 깨지지 않는 크기를 적는다.",
  why: "시안의 글이 세 줄이라고 상자의 높이를 72 px로 적어 두면, 글이 네 줄이 되거나 사용자가 글자를 키우는 순간 아래 내용과 겹친다. 크기를 정하는 쪽이 어디인지 알면 이런 문제를 미리 피한다.",
  body: md`
### 폭은 바깥에서, 높이는 안에서 정해진다

크기를 적지 않은 요소의 값은 \`auto\`다. 블록 요소에서 \`auto\`의 뜻은 가로와 세로가 다르다.

| | \`auto\`의 뜻 | \`%\`의 기준 |
| --- | --- | --- |
| \`width\` | 부모의 안쪽 폭을 채운다 | 부모의 폭 |
| \`height\` | 내용이 차지하는 만큼 | 부모의 높이. 부모의 높이가 \`auto\`면 기준이 없어 \`auto\`로 계산한다 |

폭은 부모에서 자식으로 내려가며 정해지고, 높이는 가장 안쪽의 글에서 바깥으로 올라가며 정해진다. 그래서 \`width: 100%\`는 대개 필요 없다.

\`\`\`html-run
<style>
  .parent { width: 300px; background: whitesmoke; }
  .parent div { padding: 10px; background: lightsteelblue; margin-bottom: 4px; }
  .full { width: 100%; }
</style>

<div class="parent">
  <div class="auto">적지 않음</div>
  <div class="full">width: 100%</div>
</div>

<script>
  for (const el of document.querySelectorAll(".parent div")) {
    console.log(el.className, el.offsetWidth);
  }
</script>
\`\`\`

\`\`\`output
auto 300
full 320
\`\`\`

\`auto\`는 안쪽 여백까지 포함해 300 px을 채우고, \`100%\`는 내용의 폭이 300 px이 되어 여백 20 px만큼 넘친다. \`box-sizing: border-box\`를 주면 넘치지는 않지만, 그럴 때도 적지 않은 것과 결과가 같다.

### 내용에 맞춘 폭

| 값 | 폭 | 쓰는 곳 |
| --- | --- | --- |
| \`max-content\` | 줄을 바꾸지 않았을 때의 폭 | 줄을 바꾸면 안 되는 표의 칸 |
| \`min-content\` | 더 나눌 수 없는 가장 긴 조각의 폭 | 그림의 폭에 맞춘 설명글 |
| \`fit-content\` | 내용만큼. 부모보다 넓어지지는 않는다 | 딱지, 버튼 모양의 블록 |

폭이 부모보다 좁아진 블록은 \`margin-inline: auto\`로 가운데에 놓는다. 남는 폭을 양쪽 여백이 똑같이 나누어 갖는다.

\`\`\`css
.tag  { width: fit-content; }
.main { max-width: 640px; margin-inline: auto; }
\`\`\`

### 높이는 되도록 적지 않는다

\`height: 60px\`인 상자에 네 줄이 들어오면 상자는 60 px 그대로이고 글이 밖으로 흘러나와 아래 내용과 겹친다. 최소한의 높이가 필요하면 \`min-height\`를 쓴다. 적어도 그만큼이고, 내용이 많으면 커진다.

글의 길이는 언어를 바꾸거나 사용자가 글자를 키우면 달라진다. 웹 접근성 지침은 글자를 200%로 키워도 내용이 잘리지 않을 것을 요구한다.

### 화면을 기준으로 한 단위

\`1vw\`는 보이는 영역 폭의 1%, \`1vh\`는 높이의 1%다. 휴대폰에서는 주소창이 나타났다 사라지므로 높이가 하나로 정해지지 않는다.

| 단위 | 100일 때의 높이 |
| --- | --- |
| \`svh\` | 주소창이 보일 때(가장 작은 높이) |
| \`lvh\` | 주소창이 사라졌을 때(가장 큰 높이) |
| \`dvh\` | 지금 보이는 높이. 주소창에 따라 바뀐다 |

휴대폰에서 \`100vh\`는 보통 가장 큰 높이와 같아서, 주소창이 보이는 동안에는 아래가 잘린다. 화면을 채우는 틀은 \`min-height: 100dvh\`로 적는다.

:::warn 흔한 오해: 화면의 폭을 채우려면 width: 100vw를 쓴다
\`100vw\`에는 세로 스크롤 막대의 폭이 들어 있다. 막대가 자리를 차지하는 컴퓨터에서는 페이지가 길어지는 순간 막대의 폭만큼 넘쳐 가로 스크롤이 생긴다. 블록 요소는 아무것도 적지 않아도 부모의 폭을 채운다.
:::

### 글의 방향을 따르는 이름

\`margin-inline\`은 글이 나아가는 방향의 양쪽, \`margin-block\`은 줄이 쌓이는 방향의 양쪽이다. 한국어와 영어에서는 가로와 세로다.

| 방향이 고정된 이름 | 글의 방향을 따르는 이름 |
| --- | --- |
| \`margin-left\` | \`margin-inline-start\` |
| \`padding-top\`과 \`padding-bottom\` | \`padding-block\` |
| \`width\` | \`inline-size\` |

아랍어처럼 오른쪽에서 왼쪽으로 쓰는 글에서는 \`margin-inline-start\`가 오른쪽 여백이 된다. 양쪽을 한 번에 정하는 \`margin-inline: auto\`와 \`padding-block: 8px\`은 한 언어만 쓰는 사이트에서도 짧고 편하다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "로그인 카드를 화면 가운데에 놓으려고 감싸는 `<div>`에 `height: 100%; display: grid; place-items: center;`를 주었는데 카드가 화면 위쪽에 붙어 있다. 까닭과 고치는 방법을 쓰라.",
      answer: md`
\`height\`의 \`%\`는 부모의 높이를 기준으로 한다. 부모인 \`<body>\`의 높이는 \`auto\`, 곧 내용만큼이라 기준이 없고, \`100%\`는 \`auto\`로 계산된다. \`<div>\`의 높이가 카드의 높이와 같아져 세로로 남는 자리가 없으므로 가운데로 옮길 수 없다.

\`min-height: 100dvh\`로 화면의 높이를 기준으로 삼는다. \`height\`가 아니라 \`min-height\`로 적어야 낮은 화면에서 카드가 잘리지 않고 아래로 늘어난다.
`,
      keyPoints: [
        "`%` 높이의 기준이 부모의 높이라고 썼다.",
        "부모의 높이가 내용으로 정해져 기준이 없다고 썼다.",
        "`min-height: 100dvh`로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "폭이 500 px인 부모 안의 `<div>`에 `padding: 20px`만 주었다. 테두리까지 잰 폭은? `box-sizing`은 기본값이다.",
      choices: ["460 px", "500 px", "540 px", "내용의 폭만큼"],
      answer: 1,
      explanation: "`width`를 적지 않으면 여백을 포함해 부모의 폭에 맞춘다. 내용의 폭이 460 px이 된다. `width: 100%`를 함께 적었다면 540 px이 되어 넘친다.",
    },
    {
      key: "c2",
      question: "`<div><p>`에서 `p { height: 50%; }`만 적었고 `<div>`에는 크기를 적지 않았다. `<p>`의 높이는?",
      choices: ["0", "화면 높이의 절반", "`<div>` 높이의 절반", "내용의 높이"],
      answer: 3,
      explanation: "부모의 높이가 `auto`이면 `%`의 기준이 없어 `auto`로 계산하므로 내용의 높이가 된다. 화면을 기준으로 하려면 `50dvh`처럼 화면 단위를 쓴다.",
    },
    {
      key: "c3",
      question: "글이 한 줄일 때도 버튼의 높이가 44 px 이상이고, 글이 두 줄이 되면 함께 커져야 한다. 알맞은 선언은?",
      choices: ["`min-height: 44px`", "`height: 44px`", "`max-height: 44px`", "`height: fit-content`"],
      answer: 0,
      explanation: "`min-height`는 아래쪽 한계만 정하고 내용이 많으면 커지게 둔다. `height`는 두 줄이 되어도 44 px이고, `max-height`는 커지는 것을 막는다. `fit-content`는 한 줄일 때 44 px보다 작아진다.",
    },
    {
      key: "c4",
      question: "내용이 길어져 세로 스크롤이 생기자 가로 스크롤도 함께 생겼다. 가장 의심되는 선언은?",
      choices: ["`max-width: 100%`", "`margin-inline: auto`", "`width: 100vw`", "`min-height: 100dvh`"],
      answer: 2,
      explanation: "100vw는 스크롤 막대의 폭까지 포함한다. 막대가 생기면 내용이 놓일 폭은 줄지만 100vw는 그대로라 그만큼 넘친다. `max-width: 100%`는 부모의 폭을 넘지 않는다.",
    },
    {
      key: "c5",
      question: "블록 요소인 안내 딱지의 배경이 글이 있는 데까지만 칠해지게 하려면?",
      choices: ["`width: auto`", "`width: fit-content`", "`height: auto`", "`width: 100%`"],
      answer: 1,
      explanation: "블록 요소의 `auto`와 100%는 부모의 폭을 채운다. `fit-content`는 내용만큼만 차지하고, 글이 길면 부모의 폭에서 멈춰 줄을 바꾼다.",
    },
  ],
  references: [
    { title: "MDN · CSS의 크기 조절", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Sizing", note: "고유 크기와 외부에서 정하는 크기" },
    { title: "MDN · <length>의 뷰포트 단위", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length", note: "svh, lvh, dvh의 차이 (영문)" },
    { title: "MDN · 논리 속성과 값", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Logical_properties_and_values", note: "방향을 따르는 이름의 전체 목록 (영문)" },
  ],
});
