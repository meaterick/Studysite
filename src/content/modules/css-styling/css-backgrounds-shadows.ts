import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-backgrounds-shadows";

export default defineLesson({
  id: "css-backgrounds-shadows",
  title: "배경, 모서리, 그림자",
  tier: "core",
  requires: ["css-colors-contrast", "css-box-model"],
  goal: "배경을 여러 겹으로 쌓고 그림이 상자를 채우는 방식을 계산하며, 자리를 차지하지 않는 테두리와 그림자로 상태를 표시한다.",
  why: "사진 위의 글, 둥근 프로필 사진, 고른 카드의 표시처럼 자주 만드는 모양은 속성 몇 개로 끝난다. 어느 속성이 자리를 차지하는지 모르면 고르는 순간 옆의 카드가 밀린다.",
  body: md`
### 배경은 여러 겹을 쌓는다

\`background\`에 쉼표로 여러 겹을 적는다. **먼저 적은 것이 위**에 놓이고, 색은 마지막 겹에만 적을 수 있다.

\`\`\`css
.hero {
  background:
    linear-gradient(rgb(0 0 0 / 55%), rgb(0 0 0 / 55%)),   /* 맨 위: 어두운 막 */
    url("street.jpg") center / cover no-repeat,            /* 가운데: 사진 */
    #1f2933;                                               /* 맨 아래: 색 */
}
\`\`\`

\`center / cover\`는 위치와 크기다. 크기는 반드시 \`/\` 뒤에 적는다. 맨 아래의 색은 사진을 받기 전이나 받지 못했을 때 보이므로, 흰 글자를 얹었다면 어두운 색을 적는다.

:::warn 흔한 오해: background는 적은 것만 바꾼다
\`background\`는 여러 속성을 한 번에 정하는 줄임 표현이라 **적지 않은 것도 기본값으로 되돌린다.** \`background-color: red;\` 다음에 \`background: no-repeat;\`를 적으면 색이 사라진다. 하나만 바꿀 때는 \`background-repeat\`처럼 그 속성을 적는다.
:::

### 그러데이션도 그림이다

\`linear-gradient(방향, 색 위치, …)\`는 색이 이어지는 그림을 만든다. 같은 자리에 두 색을 적으면 뚜렷한 경계가 생긴다.

\`\`\`html-run
<style>
  div { height: 28px; margin-bottom: 8px; border-radius: 999px; }
  .soft { background: linear-gradient(to right, gold, tomato); }
  .bar  { background: linear-gradient(to right, seagreen 0 62%, gainsboro 62%); }
</style>

<div class="soft"></div>
<div class="bar"></div>
\`\`\`

둘째 막대는 왼쪽에서 62%까지 초록, 그 뒤가 회색이다. 요소를 더 만들지 않고도 비율을 나타낼 수 있다.

### 그림이 상자를 채우는 방식

\`background-size\`와 \`<img>\`에 쓰는 \`object-fit\`은 같은 규칙을 쓴다. 비율을 지키면서 \`contain\`은 **모두 보이게**, \`cover\`는 **빈 곳이 없게** 맞춘다. 가로 1,200, 세로 800인 그림을 가로세로 300 px 상자에 넣어 계산한다.

| 값 | 배율 | 그려지는 크기 | 결과 |
| --- | --- | --- | --- |
| \`contain\` | $300/1200$과 $300/800$ 가운데 **작은** 0.25 | $300 \times 200$ | 위아래가 50 px씩 빈다 |
| \`cover\` | **큰** 0.375 | $450 \times 300$ | 가로 150 px이 잘린다 |
| \`fill\`(\`img\`의 기본값) | 가로와 세로를 따로 | $300 \times 300$ | 그림이 찌그러진다 |

\`cover\`에서 어느 쪽을 남길지는 \`background-position\`이나 \`object-position\`으로 정한다. 얼굴이 위쪽에 있는 사진은 \`object-position: top\`이 알맞다.

상자의 비율은 \`aspect-ratio\`로 정한다. \`width: 200px; aspect-ratio: 16 / 9\`이면 높이는 $200 \times 9 / 16 = 112.5$ px이다.

### 둥근 모서리와 그림자

\`\`\`css
.pill   { border-radius: 999px; }                      /* 양 끝이 반원인 알약 모양 */
.avatar { width: 64px; aspect-ratio: 1; border-radius: 50%; }   /* 정사각형이면 원 */
.card   { box-shadow: 0 2px 8px rgb(0 0 0 / 15%); }    /* 오른쪽 0, 아래 2, 흐림 8 */
\`\`\`

\`box-shadow\`의 네 번째 길이는 그림자를 키우는 양이다. \`0 0 0 3px royalblue\`는 흐리지 않은 3 px짜리 테가 된다.

| 속성 | 자리를 차지하는가 | 알맞은 곳 |
| --- | --- | --- |
| \`border\` | 차지한다 | 언제나 보이는 테두리 |
| \`outline\` | 차지하지 않는다 | 초점 표시 |
| \`box-shadow\` | 차지하지 않는다 | 떠 있는 느낌, 고른 항목의 테 |

고른 카드에만 \`border: 3px solid\`를 더하면 카드가 6 px 커져 옆 카드가 밀린다. \`box-shadow\`나 \`outline\`을 쓰거나, 처음부터 투명한 테두리를 주고 색만 바꾼다.

뜻이 있는 그림은 배경이 아니라 \`<img>\`로 넣는다. 배경에는 대체 글을 적을 수 없고 인쇄할 때 빠지기도 한다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "가로 800, 세로 600인 사진을 가로 200 px, 세로 200 px 상자에 `cover`로 넣는다. 배율과 그려지는 크기, 잘리는 양을 계산하고, `contain`이면 어떻게 달라지는지 쓰라.",
      answer: md`
가로를 맞추는 배율은 $200 / 800 = 0.25$, 세로를 맞추는 배율은 $200 / 600 \approx 0.333$이다.

- \`cover\`는 큰 배율 0.333을 쓴다. 그려지는 크기는 약 $267 \times 200$ px이고 가로 67 px이 잘린다. 가운데에 맞추면 양쪽에서 33 px쯤씩 잘린다.
- \`contain\`은 작은 배율 0.25를 쓴다. $200 \times 150$ px로 모두 보이고 세로로 50 px이 빈다.
`,
      keyPoints: [
        "두 배율을 모두 구해 `cover`는 큰 쪽, `contain`은 작은 쪽을 골랐다.",
        "`cover`에서 잘리는 양을 계산했다.",
        "`contain`에서 비는 양을 계산했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`background: url(a.png), linear-gradient(white, black);`에서 위에 보이는 것은?",
      choices: ["나중에 적은 그러데이션", "두 그림을 섞은 색", "먼저 적은 `a.png`", "둘 다 보이지 않는다"],
      answer: 2,
      explanation: "배경은 먼저 적은 겹이 위에 놓인다. 문서의 요소는 나중에 적은 것이 위에 놓이지만 배경의 겹은 반대다. `a.png`에 투명한 곳이 있으면 그 자리에 그러데이션이 비친다.",
    },
    {
      key: "c2",
      question: "가로 600, 세로 300인 그림을 가로 300 px, 세로 300 px 상자에 `contain`으로 넣으면 그려지는 크기는?",
      choices: ["$300 \\times 150$ px", "$600 \\times 300$ px", "$300 \\times 300$ px", "$150 \\times 300$ px"],
      answer: 0,
      explanation: "배율은 300/600 = 0.5와 300/300 = 1 가운데 작은 0.5다. 그래서 $300 \\times 150$ px이 된다. $600 \\times 300$ px은 `cover`일 때의 크기다.",
    },
    {
      key: "c3",
      question: "고른 카드에 `border: 4px solid blue`를 더했더니 옆 카드가 움직인다. 고치는 방법으로 알맞은 것은?",
      choices: [
        "`border-radius: 4px`을 함께 줘 모서리를 둥글게 한다.",
        "`background: blue`로 바꾼다.",
        "`opacity: 0.9`를 준다.",
        "`box-shadow: 0 0 0 4px blue`로 바꾼다.",
      ],
      answer: 3,
      explanation: "그림자는 자리를 차지하지 않으므로 카드의 크기가 그대로다. `border-radius`는 모양만 바꾸고 테두리의 두께는 그대로 더해진다.",
    },
    {
      key: "c4",
      question: "프로필 사진(가로 400, 세로 600)을 가로세로 80 px인 원으로 보여 주려 한다. 얼굴이 찌그러지지 않으려면 `img`에 무엇이 필요한가?",
      choices: ["`background-size: cover`", "`object-fit: cover`", "`aspect-ratio: 2 / 3`", "`overflow: hidden`"],
      answer: 1,
      explanation: "`img`의 기본값은 가로와 세로를 따로 늘리는 `fill`이라 찌그러진다. `object-fit: cover`는 비율을 지키고 남는 부분을 자른다. `background-size`는 배경 그림에만 쓴다.",
    },
    {
      key: "c5",
      question: "`width: 320px; aspect-ratio: 4 / 3`인 상자의 높이는?",
      choices: ["427 px", "320 px", "240 px", "180 px"],
      answer: 2,
      explanation: "높이는 $320 \\times 3 / 4 = 240$ px이다. 427은 4/3을 곱한 값이고, 180은 16:9일 때의 높이다.",
    },
  ],
  references: [
    { title: "MDN · background", url: "https://developer.mozilla.org/ko/docs/Web/CSS/background", note: "여러 겹과 줄임 표현의 순서" },
    { title: "MDN · object-fit", url: "https://developer.mozilla.org/ko/docs/Web/CSS/object-fit", note: "값마다 달라지는 모습" },
    { title: "MDN · box-shadow", url: "https://developer.mozilla.org/ko/docs/Web/CSS/box-shadow", note: "그림자의 값 네 개" },
  ],
});
