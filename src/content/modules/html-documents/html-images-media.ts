import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-images-media";

export default defineLesson({
  id: "html-images-media",
  title: "이미지와 영상 넣기",
  tier: "core",
  requires: ["html-links-paths"],
  goal: "그림이 늦게 와도 글이 밀리지 않게 크기를 적고, 화면의 폭과 배율에 맞는 파일을 브라우저가 고르게 하며, 그림의 설명과 영상의 자막을 붙인다.",
  why: "페이지가 내려받는 양에서 가장 큰 몫은 대개 이미지다. 크기와 후보 파일을 알려 주는 속성 몇 개로 휴대폰 사용자의 데이터와 기다리는 시간을 줄이고, 읽던 글이 갑자기 밀려나는 일을 막는다.",
  body: md`
### 크기를 미리 적는 까닭

브라우저는 그림 파일을 받기 전에는 크기를 모른다. \`width\`와 \`height\`가 없으면 자리를 비워 두지 않다가, 그림이 도착한 순간 아래의 글을 밀어낸다. 읽던 줄을 놓치거나 다른 버튼을 누르게 된다.

\`\`\`html
<img src="cup.jpg" alt="손잡이가 파란 머그컵" width="800" height="600">
\`\`\`

속성에는 단위 없이 **파일의 가로와 세로 픽셀 수**를 적는다. 브라우저는 이 두 수로 비율(800 : 600 = 4 : 3)을 계산해 두고, CSS로 너비를 바꾸어도 그 비율만큼 자리를 비운다.

\`\`\`css
img { max-width: 100%; height: auto; }
\`\`\`

부모의 너비가 400 px이면 그림은 $400 \times 600 / 800 = 300$ px 높이의 자리를 미리 차지한다. \`height: auto\`가 없으면 높이가 600 px로 남아 그림이 세로로 늘어난다.

### 화면에 맞는 파일 고르기

같은 그림도 휴대폰에는 작은 파일이면 충분하다. 폭이 다른 파일을 여러 개 만들어 두고 후보를 알려 준다.

\`\`\`html
<img
  src="cup-800.jpg"
  srcset="cup-400.jpg 400w, cup-800.jpg 800w, cup-1200.jpg 1200w"
  sizes="(min-width: 700px) 340px, 100vw"
  width="800" height="600"
  alt="손잡이가 파란 머그컵">
\`\`\`

- \`srcset\`: 후보 파일과 그 파일의 **가로 픽셀 수**. \`400w\`는 가로가 400 px인 파일이라는 뜻이다.
- \`sizes\`: 화면에 **보일 너비**. 앞에서부터 처음 맞는 조건의 값을 쓰고, 마지막에는 조건 없이 적는다.
- \`src\`: \`srcset\`을 모르는 브라우저가 쓸 파일.

브라우저는 CSS를 읽기 전에 파일을 고르므로 보일 너비를 \`sizes\`로 따로 알려야 한다. 고르는 데는 화면의 **배율(DPR)**도 쓴다. 배율이 3인 휴대폰은 CSS의 1 px을 실제 점 3개로 그린다.

| 화면 폭 | 배율 | 보일 너비 | 필요한 픽셀 | 고르는 파일 |
| --- | --- | --- | --- | --- |
| 1,280 px | 1 | 340 px | $340 \times 1 = 340$ | cup-400.jpg |
| 1,280 px | 2 | 340 px | $340 \times 2 = 680$ | cup-800.jpg |
| 390 px | 3 | 390 px | $390 \times 3 = 1170$ | cup-1200.jpg |

표는 필요한 픽셀을 채우는 가장 작은 파일로 구했다. 정확한 규칙은 브라우저가 정한다. 조금 모자라는 파일을 고르기도 하고, 이미 받아 둔 큰 파일이 있으면 그것을 쓰기도 한다.

:::warn 흔한 오해: srcset에는 화면의 폭을 적는다
\`400w\`는 "화면이 400 px일 때"가 아니라 **파일의 가로가 400 px**이라는 뜻이다. 화면의 조건은 \`sizes\`에 적는다. \`sizes\`를 빼면 \`100vw\`로 여기므로, 넓은 화면에서 작게 보이는 그림도 큰 파일을 받는다.
:::

### 폭에 따라 다른 그림: picture

넓은 화면에는 가로로 긴 사진, 좁은 화면에는 인물만 크게 자른 사진처럼 **그림 자체**가 달라야 하면 \`<picture>\`를 쓴다. 새 파일 형식을 먼저 내놓을 때도 쓴다.

\`\`\`html
<picture>
  <source media="(max-width: 600px)" srcset="team-tall.jpg" width="600" height="800">
  <source type="image/avif" srcset="team-wide.avif">
  <img src="team-wide.jpg" alt="무대에 선 다섯 사람" width="1200" height="500">
</picture>
\`\`\`

브라우저는 위에서부터 읽어 처음 맞는 \`<source>\`를 쓰고, 맞는 것이 없으면 \`<img>\`의 파일을 쓴다. 화면에 그리는 것은 언제나 \`<img>\`이므로 빠뜨리면 아무것도 보이지 않는다. \`alt\`도 \`<img>\`에만 적는다.

### 먼저 받을 그림과 나중에 받을 그림

| 그림 | 적는 속성 | 까닭 |
| --- | --- | --- |
| 스크롤해야 보이는 그림 | \`loading="lazy"\` | 가까이 왔을 때 받는다. 끝까지 읽지 않으면 받지 않는다 |
| 첫 화면의 큰 그림 | \`fetchpriority="high"\` | 다른 파일보다 먼저 받는다 |

첫 화면의 그림에 \`loading="lazy"\`를 적으면 오히려 늦게 나온다. 배치를 끝낸 뒤에야 보이는 그림인지 알 수 있기 때문이다.

### 설명이 붙는 그림과 영상

\`<figure>\`는 그림과 설명을 한 묶음으로 만든다. \`<figcaption>\`은 모두에게 보이는 설명이고, \`alt\`는 그림을 보지 못할 때 대신 전하는 내용이다. 둘에 같은 글을 적으면 낭독기가 두 번 읽는다.

\`\`\`html
<figure>
  <img src="chart.png" width="640" height="360"
       alt="1월 20건에서 6월 95건으로 꾸준히 늘어나는 선 그래프">
  <figcaption>그림 1. 상반기 월별 주문 수</figcaption>
</figure>

<video controls width="640" height="360" poster="intro.jpg" preload="metadata">
  <source src="intro.webm" type="video/webm">
  <source src="intro.mp4" type="video/mp4">
  <track kind="captions" src="intro.ko.vtt" srclang="ko" label="한국어" default>
</video>
\`\`\`

- \`controls\`가 없으면 재생 단추가 없다. \`poster\`는 재생하기 전에 보일 그림이다.
- \`<track kind="captions">\`은 소리를 듣지 못하는 사람과 소리를 켤 수 없는 곳에 필요한 자막이다.
- 소리가 나는 영상은 저절로 재생되지 않는다. 대부분의 브라우저는 \`muted\`가 있을 때만 \`autoplay\`를 허락한다.
- 다른 사이트의 지도나 영상은 \`<iframe src="…" title="매장 위치 지도" loading="lazy">\`로 넣는다. \`title\`은 낭독기가 읽을 이름이다.
`,
  experiment: {
    title: "브라우저가 고르는 이미지",
    diagram: "html-srcset",
    instructions: md`
1. 화면 폭 1,280 px에서 배율을 1, 2, 3으로 바꾸며 필요한 픽셀과 고른 파일을 기록하십시오.
2. 배율 2에서 \`sizes\`를 "적지 않음"으로 바꾸십시오. 필요한 픽셀이 몇 배가 되고 받는 양이 얼마나 늘어나는지 확인하십시오.
3. 화면 폭을 390 px로 줄이고 배율을 3으로 두십시오. \`sizes\`를 적은 경우와 적지 않은 경우의 결과를 비교하십시오.
`,
    expected: md`
- 보일 너비는 340 px이다. 필요한 픽셀은 340, 680, 1,020이고 고른 파일은 400w, 800w, 1200w다.
- \`100vw\`로 여겨 $1280 \times 2 = 2560$ 픽셀이 필요하다고 계산한다. 후보 가운데 가장 큰 1200w(180 KB)를 받으므로 800w(90 KB)의 두 배다.
- 화면 폭이 700 px보다 좁으면 \`sizes\`도 \`100vw\`이므로 결과가 같다. 둘 다 1,170 픽셀이 필요해 1200w를 고른다. \`sizes\`의 효과는 그림이 화면보다 작게 보일 때 나타난다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "기사 페이지에서 그림이 나타날 때마다 글이 아래로 밀리고, 휴대폰에서도 가로 2,400 px인 파일을 받는다. 두 문제의 원인과 고치는 속성을 각각 쓰라.",
      answer: md`
- **글이 밀리는 문제**: 파일이 오기 전에는 그림의 크기를 몰라 자리를 비워 두지 않았다. \`<img>\`에 파일의 \`width\`와 \`height\`를 적고, CSS에 \`max-width: 100%; height: auto;\`를 두면 비율만큼 자리를 미리 비운다.
- **큰 파일을 받는 문제**: 후보가 하나뿐이라 고를 수 없다. 폭이 다른 파일을 만들어 \`srcset\`에 \`400w\`, \`800w\`처럼 적고, 화면에 보일 너비를 \`sizes\`로 알려 준다. 브라우저가 폭과 배율에 맞는 파일을 고른다.
`,
      keyPoints: [
        "크기를 몰라 자리를 비우지 못한다는 원인과 `width`·`height`를 썼다.",
        "`srcset`으로 후보를, `sizes`로 보일 너비를 알려 준다고 썼다.",
        "두 속성의 뜻(파일의 폭, 보일 너비)을 구분했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`<img width=\"1200\" height=\"800\">`에 `max-width: 100%; height: auto;`를 주었다. 부모의 너비가 300 px이면 그림의 높이는?",
      choices: ["800 px", "300 px", "200 px", "450 px"],
      answer: 2,
      explanation: "너비가 300 px로 줄고 높이는 비율에 맞춰 $300 \\times 800 / 1200 = 200$ px이 된다. `height: auto`가 없으면 속성에 적은 800 px이 그대로 남는다.",
    },
    {
      key: "c2",
      question: "`srcset=\"a.jpg 500w\"`에서 `500w`의 뜻은?",
      choices: [
        "파일의 가로 픽셀 수가 500이다.",
        "화면 폭이 500 px 이상일 때 쓴다.",
        "그림을 500 px 너비로 보여 준다.",
        "파일의 크기가 500 KB이다.",
      ],
      answer: 0,
      explanation: "`w`는 파일의 실제 가로 픽셀 수다. 화면의 조건과 보일 너비는 `sizes`에 적는다. 파일의 용량은 적지 않는다.",
    },
    {
      key: "c3",
      question: "화면에 200 px 너비로 보이는 그림을 배율이 2인 기기에서 연다. 후보가 300w, 450w, 900w일 때 필요한 픽셀을 채우는 가장 작은 파일은?",
      choices: ["300w", "450w", "900w", "세 개를 모두 받는다."],
      answer: 1,
      explanation: "$200 \\times 2 = 400$ 픽셀이 필요하므로 450w다. 300w는 보일 너비보다 크지만 배율을 곱한 400에는 모자란다. 브라우저는 후보 가운데 하나만 받는다.",
    },
    {
      key: "c4",
      question: "`<picture>` 안의 `<img>`를 지우면 어떻게 되는가?",
      choices: [
        "첫 번째 `<source>`가 화면에 나온다.",
        "그림은 나오고 대체 글만 사라진다.",
        "옛 브라우저에서만 보이지 않는다.",
        "어느 브라우저에서도 그림이 나오지 않는다.",
      ],
      answer: 3,
      explanation: "`<source>`는 후보를 알려 줄 뿐이고 그림을 그리는 것은 `<img>`다. 그래서 새 브라우저에서도 `<img>`가 없으면 아무것도 보이지 않는다.",
    },
    {
      key: "c5",
      question: "첫 화면 맨 위의 큰 사진에 `loading=\"lazy\"`를 적었다. 결과는?",
      choices: [
        "배치를 마친 뒤에야 받기 시작해 더 늦게 보인다.",
        "브라우저가 다른 그림보다 먼저 받아 더 빨리 보인다.",
        "받는 양이 줄어 흐리게 보인다.",
        "아무 차이가 없다.",
      ],
      answer: 0,
      explanation: "`lazy`는 보일 때가 가까워진 그림만 받게 한다. 첫 화면의 그림도 배치가 끝나야 보이는 그림인지 알 수 있어 시작이 늦어진다. 먼저 받게 하려면 `fetchpriority=\"high\"`를 쓴다. 화질은 바뀌지 않는다.",
    },
  ],
  references: [
    { title: "MDN · 반응형 이미지", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Guides/Responsive_images", note: "srcset, sizes, picture의 예" },
    { title: "web.dev · Cumulative Layout Shift", url: "https://web.dev/articles/optimize-cls", note: "크기를 적지 않은 이미지가 화면을 밀어내는 까닭 (영문)" },
    { title: "MDN · <video> 요소", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/video", note: "재생 단추와 자막" },
  ],
});
