import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-backgrounds-shadows";

export default defineLesson({
  id: "css-backgrounds-shadows",
  title: "배경, 모서리, 그림자",
  tier: "core",
  requires: ["css-colors-contrast", "css-box-model"],
  goal: "배경색과 배경 이미지를 겹쳐 지정하고, 이미지를 요소에 맞출 때 그려지는 크기를 계산한다. 요소의 크기를 바꾸지 않는 선과 그림자로 선택한 항목을 표시한다.",
  why: "사진 위에 표시한 제목, 원 모양의 프로필 사진, 선택한 카드를 둘러싼 파란 선은 웹 페이지에서 자주 쓰는 모양이다. 모두 CSS 속성 몇 개로 만들 수 있다. 다만 속성을 잘못 선택하면 카드를 선택하는 순간 카드가 커져 옆에 있는 카드의 위치까지 바뀐다.",
  body: md`
### 배경색과 배경 이미지

사진 위에 제목을 표시하려면 사진이 글자의 뒤에 있어야 한다. **배경 이미지(background image)**는 요소의 내용 뒤에 그려지는 이미지이다. \`<img>\`는 HTML에 작성하는 내용이지만, 배경 이미지는 CSS로 지정한다.

배경을 정하는 속성은 다음과 같다. 마지막 열은 속성을 지정하지 않았을 때의 상태이다.

| 속성 | 정하는 것 | 값의 예 | 지정하지 않으면 |
| --- | --- | --- | --- |
| \`background-color\` | 배경색 | \`#1f2933\` | 투명하다 |
| \`background-image\` | 배경 이미지의 주소 | \`url("street.jpg")\` | 이미지가 없다 |
| \`background-repeat\` | 이미지의 반복 여부 | \`no-repeat\`(한 번만 그린다) | 가로와 세로로 반복한다 |
| \`background-position\` | 이미지의 위치 | \`center\`(가운데) | 왼쪽 위에 놓인다 |
| \`background-size\` | 이미지를 그리는 크기 | \`cover\`(뒤에서 설명한다) | 원래 크기로 그린다 |

\`background\`는 이 속성들을 한 번에 지정하는 **단축 속성(shorthand property)**이다. 예를 들어 \`background: url("street.jpg") center no-repeat;\`는 주소, 위치, 반복 여부를 함께 지정한다.

:::warn 흔한 오해: background는 작성한 값만 바꾼다
\`background\`는 **작성하지 않은 속성도 기본값으로 되돌린다.** \`background-color: red;\` 다음 줄에 \`background: no-repeat;\`를 작성하면 배경색이 투명해진다. 속성 하나만 바꿀 때는 \`background-repeat: no-repeat;\`처럼 그 속성의 이름을 쓴다.
:::

### 그러데이션

**그러데이션(gradient)**은 한 색에서 다른 색으로 점점 바뀌는 이미지이다. 이미지 파일이 없어도 \`linear-gradient(방향, 색, 색)\`으로 만들 수 있다. 방향을 생략하면 색이 위에서 아래로 바뀐다. 색이 아니라 이미지이므로 \`url(...)\`을 쓰는 자리에 쓴다.

다음 코드는 그러데이션으로 막대 두 개를 그린다. \`to right\`는 왼쪽에서 오른쪽으로 색을 바꾸라는 뜻이다. \`border-radius\`는 모서리를 둥글게 하는 속성으로, 뒤에서 설명한다. 두 막대에서 색이 바뀌는 모습이 어떻게 다른지 확인한다.

\`\`\`html-run
<style>
  div { height: 28px; margin-bottom: 8px; border-radius: 999px; }
  .soft { background: linear-gradient(to right, gold, tomato); }
  .bar  { background: linear-gradient(to right, seagreen 0 62%, gainsboro 62%); }
</style>

<div class="soft"></div>
<div class="bar"></div>
\`\`\`

첫째 막대는 노란색에서 붉은색으로 서서히 바뀐다. 둘째 막대는 색 뒤에 위치를 함께 지정했다. \`seagreen 0 62%\`는 0%부터 62%까지 초록색이라는 뜻이고, \`gainsboro 62%\`는 62%부터 밝은 회색이라는 뜻이다. 한 위치에서 초록색이 끝나고 회색이 시작되므로 경계가 뚜렷하다. 진행률 막대를 이렇게 만들 수 있다.

### 배경 여러 개를 겹치기

사진 위에 흰 글자를 놓으면 사진의 밝은 부분에서는 글자를 읽기 어렵다. 이때 사진과 글자 사이에 반투명한 검은색을 넣어 사진을 어둡게 한다.

\`background\`에 배경 여러 개를 쉼표로 구분해 작성하면 모두 겹쳐서 그려진다. **먼저 작성한 배경이 위에 그려진다.** 배경색은 한 개만, 맨 마지막 배경에만 지정할 수 있다. 다음 코드는 세 가지 배경을 겹친다.

\`\`\`css
.hero {
  background:
    linear-gradient(rgb(0 0 0 / 55%), rgb(0 0 0 / 55%)),   /* 맨 위: 반투명한 검은색 */
    url("street.jpg") center / cover no-repeat,            /* 가운데: 사진 */
    #1f2933;                                               /* 맨 아래: 배경색 */
}
\`\`\`

- **맨 위**: \`rgb(0 0 0 / 55%)\`는 불투명도가 55%인 검은색이다. 배경색은 맨 아래에만 지정할 수 있으므로, 사진 위에 놓을 색은 이미지로 만들어야 한다. 그러데이션에 같은 색을 두 번 쓰면 전체가 한 색인 이미지가 된다.
- **가운데**: \`center / cover\`는 위치가 \`center\`, 크기가 \`cover\`라는 뜻이다. \`/\`는 나눗셈이 아니라 위치와 크기를 구분하는 기호이다. 단축 속성에서 크기는 반드시 위치 뒤에 \`/\`를 쓰고 지정한다.
- **맨 아래**: 배경색은 사진을 내려받는 중이거나 내려받지 못했을 때 보인다. 흰 글자를 읽을 수 있도록 어두운 색으로 지정한다.

### 이미지를 요소의 크기에 맞추기

가로로 긴 사진을 정사각형 요소에 넣으면 비율이 맞지 않는다. 사진을 자르거나, 빈 공간을 남기거나, 사진의 비율을 바꾸어야 한다. 배경 이미지는 \`background-size\`로, \`<img>\`는 \`object-fit\`으로 그 방식을 정한다.

- \`contain\`: 비율을 유지하고 이미지 **전체가 보이게** 맞춘다. 빈 공간이 남을 수 있다.
- \`cover\`: 비율을 유지하고 **빈 공간이 없게** 맞춘다. 이미지의 일부가 잘릴 수 있다.
- \`fill\`: 비율을 유지하지 않고 요소의 너비와 높이에 맞춘다. \`object-fit\`에만 있는 값이며 \`<img>\`의 기본값이다.

가로 1,200 px, 세로 800 px인 이미지를 너비와 높이가 모두 300 px인 요소에 넣어 계산한다. **배율**은 이미지의 원래 크기에 곱하는 수이다.

1. 너비에 맞추는 배율을 구한다. $300 / 1200 = 0.25$이다.
2. 높이에 맞추는 배율을 구한다. $300 / 800 = 0.375$이다.
3. \`contain\`은 둘 가운데 작은 배율을, \`cover\`는 큰 배율을 이미지의 가로와 세로에 똑같이 곱한다.

다음 표는 값마다 그려지는 크기를 비교한 것이다.

| 값 | 배율 | 그려지는 크기 | 결과 |
| --- | --- | --- | --- |
| \`contain\` | 작은 쪽인 0.25 | $300 \times 200$ px | 세로로 100 px이 빈다. 가운데에 놓으면 위아래가 50 px씩 빈다 |
| \`cover\` | 큰 쪽인 0.375 | $450 \times 300$ px | 가로로 150 px이 요소보다 커서 잘린다 |
| \`fill\` | 가로 0.25, 세로 0.375 | $300 \times 300$ px | 가로와 세로의 배율이 달라 이미지가 찌그러진다 |

\`cover\`에서 어느 부분을 남길지는 \`background-position\`이나 \`object-position\`으로 정한다. 세로로 긴 인물 사진에서 얼굴이 위쪽에 있으면 \`object-position: top\`으로 윗부분을 남긴다.

요소의 너비와 높이의 비율은 \`aspect-ratio\`로 정한다. \`width: 200px; aspect-ratio: 16 / 9\`이면 너비와 높이의 비율이 16 대 9이다. 높이를 지정하지 않아도 $200 \times 9 / 16 = 112.5$ px로 계산된다.

### 둥근 모서리와 그림자

\`border-radius\`는 요소의 모서리를 원의 일부처럼 둥글게 만드는 속성이다. 값은 그 원의 반지름이며 **모서리 반지름(border radius)**이라 한다. 값이 클수록 모서리가 더 둥글다.

**그림자(shadow)**는 요소와 같은 모양을 요소의 뒤에 한 번 더 그린 것으로, \`box-shadow\`로 지정한다. 값은 다음 순서로 작성한다.

| 순서 | 정하는 것 | \`0 2px 8px rgb(0 0 0 / 15%)\`에서 |
| --- | --- | --- |
| 1 | 가로 이동. 양수이면 오른쪽으로 옮긴다 | \`0\` |
| 2 | 세로 이동. 양수이면 아래쪽으로 옮긴다 | \`2px\` |
| 3 | 흐림(blur). 클수록 가장자리가 흐리다 | \`8px\` |
| 4 | 퍼짐(spread). 그림자를 사방으로 넓히는 길이 | 생략해서 \`0\` |
| 5 | 색 | 불투명도가 15%인 검은색 |

다음 코드는 자주 쓰는 세 가지 모양이다.

\`\`\`css
.pill   { border-radius: 999px; }                               /* 왼쪽과 오른쪽 끝이 반원인 버튼 */
.avatar { width: 64px; aspect-ratio: 1; border-radius: 50%; }   /* 원 모양의 프로필 사진 */
.card   { box-shadow: 0 2px 8px rgb(0 0 0 / 15%); }             /* 아래쪽에 흐린 그림자가 있는 카드 */
\`\`\`

- \`999px\`은 버튼의 높이보다 훨씬 크다. 브라우저는 이 값을 요소의 크기에 맞게 줄이므로 양 끝이 반원이 된다.
- \`50%\`는 너비와 높이의 절반이다. \`aspect-ratio: 1\`은 너비와 높이가 같다는 뜻이므로 원이 된다. 너비와 높이가 다르면 타원이 된다.

### 요소의 크기를 바꾸지 않고 표시하기

카드 여러 장 가운데 선택한 카드에만 \`border: 3px solid\`를 추가하면 양쪽에 3 px씩 더해져 카드의 너비가 6 px 커진다. 그만큼 옆 카드의 위치가 바뀐다. 다음 표는 요소의 둘레에 선을 그리는 세 속성을 비교한 것이다.

| 속성 | 요소의 크기에 포함되는가 | 알맞은 용도 |
| --- | --- | --- |
| \`border\`(테두리) | 포함된다 | 항상 보이는 테두리 |
| \`outline\`(외곽선) | 포함되지 않는다 | 초점 표시, 선택한 항목의 표시 |
| \`box-shadow\` | 포함되지 않는다 | 그림자, 선택한 항목의 표시 |

**외곽선(outline)**은 테두리의 바깥에 그리는 선이다. \`outline: 3px solid royalblue\`처럼 \`border\`와 같은 형식으로 두께, 종류, 색을 지정한다. \`box-shadow: 0 0 0 3px royalblue\`도 비슷한 선을 만든다. 이동과 흐림이 0이고 퍼짐이 3 px이므로, 요소의 둘레에 3 px 두께의 파란색만 보인다. 한 요소에 그림자를 여러 개 지정할 때는 선언 하나에 쉼표로 구분해 작성한다.

테두리를 꼭 써야 한다면 처음부터 모든 카드에 \`border: 3px solid transparent\`로 투명한 테두리를 지정한다. 카드를 선택했을 때 색만 바꾸면 크기는 그대로이다.

:::info 의미가 있는 이미지는 img로 넣는다
상품 사진처럼 내용을 전달하는 이미지는 \`<img>\`로 넣는다. 배경 이미지에는 대체 텍스트를 지정할 수 없고, 인쇄할 때 빠지기도 한다. 배경 이미지는 없어도 내용을 이해할 수 있는 장식에 쓴다.
:::
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "가로 800 px, 세로 600 px인 사진을 너비와 높이가 모두 200 px인 요소에 `cover`로 맞춘다. 너비와 높이에 맞추는 배율, 사진이 그려지는 크기, 잘리는 길이를 차례로 계산하라. 이어서 `contain`이면 결과가 어떻게 달라지는지 쓰라.",
      answer: md`
너비에 맞추는 배율은 $200 / 800 = 0.25$이고, 높이에 맞추는 배율은 $200 / 600 \approx 0.333$이다.

- \`cover\`는 빈 공간이 없어야 하므로 큰 배율 0.333을 쓴다. 그려지는 크기는 약 $267 \times 200$ px이다. 요소의 너비가 200 px이므로 가로로 약 67 px이 잘린다. 사진을 가운데에 놓으면 왼쪽과 오른쪽이 약 33 px씩 잘린다.
- \`contain\`은 사진 전체가 보여야 하므로 작은 배율 0.25를 쓴다. 그려지는 크기는 $200 \times 150$ px이다. 잘리는 부분은 없고 세로로 50 px이 빈다.
`,
      keyPoints: [
        "두 배율을 모두 구하고, `cover`에는 큰 배율을, `contain`에는 작은 배율을 썼다.",
        "`cover`에서 그려지는 크기와 잘리는 길이(가로 약 67 px)를 계산했다.",
        "`contain`에서 그려지는 크기와 비는 길이(세로 50 px)를 계산했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "어떤 요소에 `background: url(a.png), linear-gradient(white, black);`을 지정했다. 두 배경이 겹치는 곳에서 위에 그려지는 것은?",
      choices: ["나중에 작성한 그러데이션", "두 이미지의 색을 섞은 색", "먼저 작성한 `a.png`", "둘 다 그려지지 않는다."],
      answer: 2,
      explanation: "`background`에 배경을 여러 개 작성하면 먼저 작성한 것이 위에 그려진다. 나중에 작성한 그러데이션은 `a.png`의 아래에 있다. 두 색을 섞지는 않으며, `a.png`에 투명한 부분이 있을 때만 그 부분에서 그러데이션이 보인다. 쉼표로 구분한 배경은 모두 그려지므로 둘 다 보이지 않는다는 설명도 틀렸다.",
    },
    {
      key: "c2",
      question: "가로 600 px, 세로 300 px인 이미지를 너비와 높이가 모두 300 px인 요소에 `contain`으로 맞춘다. 이미지가 그려지는 크기는 가로와 세로가 각각 몇 px인가?",
      choices: ["$300 \\times 150$ px", "$600 \\times 300$ px", "$300 \\times 300$ px", "$150 \\times 300$ px"],
      answer: 0,
      explanation: "너비에 맞추는 배율은 300/600 = 0.5이고 높이에 맞추는 배율은 300/300 = 1이다. `contain`은 작은 배율 0.5를 쓰므로 $300 \\times 150$ px이 된다. $600 \\times 300$ px은 큰 배율 1을 쓰는 `cover`의 결과이다. $300 \\times 300$ px은 비율을 유지하지 않는 `fill`의 결과이고, $150 \\times 300$ px은 가로와 세로를 바꾸어 계산한 값이다.",
    },
    {
      key: "c3",
      question: "선택한 카드에 `border: 4px solid blue`를 추가했더니 카드가 커져 옆 카드의 위치가 바뀐다. 카드 둘레의 파란 선은 유지하면서 옆 카드의 위치가 바뀌지 않게 하는 방법은?",
      choices: [
        "`border-radius: 4px`을 함께 지정해 모서리를 둥글게 한다.",
        "`border` 대신 `background: blue`를 지정한다.",
        "`opacity: 0.9`를 함께 지정한다.",
        "`border` 대신 `box-shadow: 0 0 0 4px blue`를 지정한다.",
      ],
      answer: 3,
      explanation: "`box-shadow`는 요소의 크기에 포함되지 않으므로 카드의 크기가 그대로이고 옆 카드의 위치도 바뀌지 않는다. 퍼짐이 4 px이고 흐림이 0이어서 4 px 두께의 선으로 보인다. `border-radius`는 모서리의 모양만, `opacity`는 투명도만 바꾸므로 테두리의 두께는 여전히 카드의 크기에 더해진다. `background: blue`는 카드의 크기를 바꾸지 않지만, 둘레의 선 대신 카드 전체의 배경색을 바꾼다.",
    },
    {
      key: "c4",
      question: "가로 400 px, 세로 600 px인 프로필 사진을 원으로 표시하려고 `img`에 `width: 80px; height: 80px; border-radius: 50%`를 지정했다. 얼굴이 찌그러지지 않게 하려면 무엇을 더 지정해야 하는가?",
      choices: ["`background-size: cover`", "`object-fit: cover`", "`aspect-ratio: 2 / 3`", "`overflow: hidden`"],
      answer: 1,
      explanation: "`img`의 `object-fit`은 기본값이 `fill`이다. 가로와 세로를 서로 다른 배율로 맞추므로 얼굴이 찌그러진다. `object-fit: cover`를 지정하면 비율을 유지하면서 요소를 채우고, 요소보다 큰 부분은 자른다. `background-size`는 배경 이미지에만 적용된다. `aspect-ratio`는 너비와 높이를 모두 지정한 요소에는 영향을 주지 않는다. `overflow: hidden`은 요소를 벗어난 내용을 숨길 뿐이고 이미지의 비율은 바꾸지 않는다.",
    },
    {
      key: "c5",
      question: "어떤 요소에 `width: 320px; aspect-ratio: 4 / 3`을 지정하고 높이는 지정하지 않았다. 이 요소의 높이는?",
      choices: ["427 px", "320 px", "240 px", "180 px"],
      answer: 2,
      explanation: "`4 / 3`은 너비와 높이의 비율이 4 대 3이라는 뜻이므로 높이는 $320 \\times 3 / 4 = 240$ px이다. 427 px은 3/4 대신 4/3을 곱한 값이다. 320 px은 비율이 1 대 1일 때, 180 px은 16 대 9일 때의 높이이다.",
    },
  ],
  references: [
    { title: "MDN · background", url: "https://developer.mozilla.org/ko/docs/Web/CSS/background", note: "배경 여러 개를 겹치는 방법과 단축 속성에 값을 쓰는 순서" },
    { title: "MDN · object-fit", url: "https://developer.mozilla.org/ko/docs/Web/CSS/object-fit", note: "값마다 이미지가 그려지는 모습 비교" },
    { title: "MDN · box-shadow", url: "https://developer.mozilla.org/ko/docs/Web/CSS/box-shadow", note: "그림자의 이동, 흐림, 퍼짐, 색을 지정하는 방법" },
  ],
});
