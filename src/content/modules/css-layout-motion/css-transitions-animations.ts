import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-transitions-animations";

export default defineLesson({
  id: "css-transitions-animations",
  title: "전환과 움직임",
  tier: "core",
  requires: ["css-states-pseudo", "css-backgrounds-shadows"],
  goal: "값이 바뀌는 과정을 전환으로 보여 주고, 키프레임으로 되풀이되는 움직임을 만들며, 움직임을 줄이려는 사용자에게 맞춘다.",
  why: "목록에서 항목이 순식간에 사라지면 무엇이 바뀌었는지 놓치기 쉽다. 짧은 움직임은 바뀐 것과 그 까닭을 이어 준다. 반대로 길거나 큰 움직임은 기다리게 하고 어지럽게 만든다.",
  body: md`
### 전환: 두 값 사이를 이어 주기

\`transition\`은 값이 바뀔 때 한 번에 바꾸지 않고 정한 시간 동안 이어 준다. 순서대로 **속성, 시간, 곡선**을 적는다.

\`\`\`html-run
<style>
  .card {
    width: 160px;
    padding: 16px;
    background: white;
    box-shadow: 0 1px 4px rgb(0 0 0 / 30%);
    transition: transform 200ms ease-out, box-shadow 200ms ease-out;
  }
  .card:hover { transform: translateY(-4px); box-shadow: 0 8px 20px rgb(0 0 0 / 30%); }
</style>

<div class="card">마우스를 올린다</div>
\`\`\`

- \`transition\`은 \`:hover\`가 아니라 **평소의 규칙**에 적는다. \`:hover\`에만 적으면 올릴 때만 이어지고 뗄 때는 한 번에 돌아온다.
- 시간에는 단위가 꼭 있어야 한다. \`200\`은 틀린 값이라 선언이 버려진다. \`200ms\`나 \`0.2s\`로 적는다.
- 누르거나 올렸을 때의 반응은 100~300 ms가 알맞다. 더 길면 화면이 느리다고 느낀다.
- 두 값의 사이가 정해지지 않는 것은 이어지지 않는다. \`display: none\`에서 \`block\`으로, 높이 40 px에서 \`auto\`로 바뀔 때는 바로 바뀐다.

### 시간 곡선

곡선은 시간이 지난 만큼 얼마나 움직였는지를 정한다. 다음은 시간이 절반 지났을 때 움직인 거리다.

| 곡선 | 절반 지났을 때 | 움직임 | 쓰는 곳 |
| --- | --- | --- | --- |
| \`linear\` | 50% | 빠르기가 같다 | 돌아가는 표시 |
| \`ease-out\` | 68.5% | 빠르게 시작해 천천히 멈춘다 | 나타나는 것 |
| \`ease-in\` | 31.5% | 천천히 시작해 빨라진다 | 사라지는 것 |
| \`ease\`(기본값) | 80.2% | 짧게 빨라진 뒤 길게 멈춘다 | 색과 그림자 |

### transform: 자리를 밀지 않고 옮기기

\`transform\`은 배치가 끝난 뒤 그려지는 모양만 옮기고 돌리고 키운다. 이웃한 요소는 움직이지 않는다.

| 함수 | 하는 일 |
| --- | --- |
| \`translate(20px, 50%)\` | 옮긴다. \`%\`는 부모가 아니라 **자기 크기**의 비율이다 |
| \`scale(1.5)\` | 가운데를 기준으로 키운다 |
| \`rotate(90deg)\` | 시계 방향으로 돌린다 |

함수를 여럿 적으면 순서에 따라 결과가 다르다. \`translateX(100px) scale(2)\`는 100 px 옮긴 자리에서 두 배로 커지고, \`scale(2) translateX(100px)\`는 옮기는 거리까지 두 배가 되어 200 px 간다.

### 무엇을 움직일까

화면이 1초에 60번 바뀌면 한 장면을 만들 시간은 $1000 / 60 \approx 16.7$ ms다.

| 바꾸는 속성 | 장면마다 하는 일 |
| --- | --- |
| \`width\`, \`height\`, \`margin\`, \`top\` | 배치를 다시 계산하고, 칠하고, 합친다 |
| \`background\`, \`box-shadow\` | 칠하고, 합친다 |
| \`transform\`, \`opacity\` | 이미 칠한 것을 합치기만 한다 |

옮기는 효과는 \`left\`가 아니라 \`transform\`으로, 나타나는 효과는 \`opacity\`로 만들면 느린 기기에서도 끊기지 않는다. \`transition: all\`은 뜻하지 않은 속성까지 움직이므로 속성의 이름을 적는다.

### 키프레임 애니메이션: 되풀이되거나 저절로 시작하는 움직임

상태가 바뀌지 않아도 움직이려면 \`@keyframes\`에 장면을 적고 \`animation\`으로 부른다.

\`\`\`html-run
<style>
  @keyframes spin  { to { transform: rotate(360deg); } }
  @keyframes enter { from { opacity: 0; transform: translateY(12px); } }

  .loading {
    width: 28px; height: 28px; border-radius: 50%;
    border: 4px solid lightgray; border-top-color: royalblue;
    animation: spin 1s linear infinite;
  }
  .toast {
    margin-top: 12px; padding: 12px; background: #dcfce7;
    animation: enter 300ms ease-out both;
  }
</style>

<div class="loading" role="status" aria-label="불러오는 중"></div>
<p class="toast">저장했습니다.</p>
\`\`\`

\`from\`이나 \`to\`를 빼면 요소의 원래 모양을 쓴다. \`infinite\`는 끝없이 되풀이한다. \`both\`는 시작하기 전에 첫 장면을, 끝난 뒤에 마지막 장면을 유지한다. 적지 않으면 끝나는 순간 원래 모양으로 돌아간다.

### 움직임을 줄이기

큰 움직임을 보면 어지러움이나 두통을 느끼는 사람이 있다. 운영체제에서 움직임을 줄이도록 정한 사용자에게는 옮기거나 돌리는 움직임을 없애고, 필요한 알림은 색이나 투명도로 남긴다. 이 설정은 \`@media (prefers-reduced-motion: reduce)\`로 확인한다. 그 안의 규칙은 사용자가 움직임을 줄이도록 정했을 때만 적용된다.

\`\`\`css
@media (prefers-reduced-motion: reduce) {
  .card, .toast { animation: none; transition: none; }
  .card:hover { transform: none; }
}
\`\`\`

:::warn 흔한 오해: 움직임을 줄이는 규칙은 어디에 적어도 된다
미디어 쿼리는 우선순위를 높이지 않는다. 이 규칙보다 **뒤에** \`.toast { animation: … }\`가 있으면 뒤의 것이 이겨 그대로 움직인다. 파일의 끝에 두거나, 움직이는 규칙을 \`@media (prefers-reduced-motion: no-preference)\` 안에 적는다.
:::

저절로 시작해 5초 넘게 움직이는 것에는 멈추는 단추를 두고, 1초에 세 번 넘게 번쩍이는 것은 만들지 않는다. 번쩍임은 발작을 일으킬 수 있다.
`,
  experiment: {
    title: "시간 곡선에 따른 움직임",
    diagram: "css-easing",
    instructions: md`
1. 지난 시간을 50%에 두고 다섯 곡선의 움직인 거리를 기록하십시오. 본문의 표와 비교하십시오.
2. \`ease-out\`과 \`ease-in\`에서 상자의 간격이 넓은 곳이 어디인지 비교하십시오.
3. \`ease\`에서 거리의 절반을 움직이는 데 걸리는 시간이 어느 정도인지 찾으십시오.
`,
    expected: md`
- \`linear\` 50%, \`ease\` 80.2%, \`ease-in\` 31.5%, \`ease-out\` 68.5%, \`ease-in-out\` 50%다.
- \`ease-out\`은 처음의 간격이 넓고 \`ease-in\`은 끝의 간격이 넓다. 나타나는 것이 \`ease-out\`이면 바로 반응한 것처럼 보이고 부드럽게 멈춘다.
- 시간이 30% 지났을 때 이미 절반을 넘는다. 25%에서는 40.9%다. 남은 시간의 대부분은 천천히 멈추는 데 쓰인다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "버튼에 마우스를 올리면 `margin-top`이 0에서 −4px로 바뀌도록 `transition: all 1s`를 적었다. 아래의 글이 함께 움직이고 반응이 느리다. 문제 세 가지를 짚고 고친 CSS를 쓰라.",
      answer: md`
- \`margin\`은 배치를 바꾸므로 아래의 글이 함께 움직이고, 장면마다 배치를 다시 계산한다. \`transform\`으로 옮긴다.
- 1초는 반응으로는 길다. 100~300 ms로 줄인다.
- \`all\`은 색이나 크기처럼 뜻하지 않은 속성까지 이어 준다. 속성의 이름을 적는다.

\`\`\`css
.button       { transition: transform 150ms ease-out; }
.button:hover { transform: translateY(-4px); }

@media (prefers-reduced-motion: reduce) {
  .button { transition: none; }
  .button:hover { transform: none; }
}
\`\`\`
`,
      keyPoints: [
        "`margin`이 배치를 바꾼다고 쓰고 `transform`으로 고쳤다.",
        "시간을 100~300 ms로 줄였다.",
        "`all` 대신 속성의 이름을 적었다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`.box:hover { width: 200px; transition: width 300ms; }`만 적었다. 마우스를 뗄 때의 모양은?",
      choices: [
        "300 ms 동안 줄어든다.",
        "줄어들지 않고 200 px로 남는다.",
        "한 번에 원래 너비로 돌아간다.",
        "600 ms 동안 줄어든다.",
      ],
      answer: 2,
      explanation: "떼는 순간 `:hover` 규칙이 맞지 않게 되고 그 안의 `transition`도 함께 사라진다. 평소의 규칙에 적으면 올릴 때와 뗄 때 모두 이어진다.",
    },
    {
      key: "c2",
      question: "너비 80 px인 요소에 `transform: translateX(50%)`를 주면 얼마나 옮겨지는가? 부모의 너비는 400 px이다.",
      choices: ["40 px", "200 px", "50 px", "80 px"],
      answer: 0,
      explanation: "`translate`의 %는 자기 크기를 기준으로 하므로 80 px의 절반이다. 200 px은 부모를 기준으로 계산한 값으로, `left: 50%`일 때의 거리다.",
    },
    {
      key: "c3",
      question: "느린 휴대폰에서 끊기지 않게 하려면 옆에서 밀려 나오는 메뉴를 어떻게 움직여야 하는가?",
      choices: ["`left`를 −240px에서 0으로", "`width`를 0에서 240px로", "`margin-left`를 −240px에서 0으로", "`transform`을 `translateX(-100%)`에서 `none`으로"],
      answer: 3,
      explanation: "`transform`은 이미 칠한 것을 옮겨 합치기만 한다. `left`, `width`, `margin`은 장면마다 배치를 다시 계산하고 칠해야 한다.",
    },
    {
      key: "c4",
      question: "`animation: enter 300ms ease-out`에서 `both`를 빼도 처음부터 끝까지 똑같아 보이는 경우는?",
      choices: [
        "시작을 500 ms 늦췄을 때",
        "마지막 장면이 원래 모양과 같을 때",
        "마지막 장면이 `opacity: 0`일 때",
        "언제나 다르게 보인다.",
      ],
      answer: 1,
      explanation: "`both`는 시작 전과 끝난 뒤의 모양을 유지한다. 늦춤이 없으면 시작 전이 없고, 마지막 장면이 원래 모양이면 끝난 뒤에도 차이가 없다. 늦추면 그동안 원래 모양이 먼저 보이고, 마지막이 투명이면 끝나는 순간 다시 나타난다.",
    },
    {
      key: "c5",
      question: "`transition: opacity 300`을 적었는데 투명도가 한 번에 바뀐다. 까닭은?",
      choices: [
        "투명도는 이어질 수 없는 값이다.",
        "300초로 읽혀 아직 시작하지 않았다.",
        "시간에 단위가 없어 선언이 버려졌다.",
        "곡선을 적지 않으면 움직이지 않는다.",
      ],
      answer: 2,
      explanation: "단위가 없는 300은 시간이 아니라서 선언 전체가 버려지고 기본값 0초가 쓰인다. 곡선을 적지 않으면 `ease`가 쓰인다.",
    },
  ],
  references: [
    { title: "MDN · CSS 트랜지션 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_transitions/Using_CSS_transitions", note: "속성, 시간, 곡선, 지연" },
    { title: "MDN · CSS 애니메이션 사용하기", url: "https://developer.mozilla.org/ko/docs/Web/CSS/CSS_animations/Using_CSS_animations", note: "키프레임과 되풀이" },
    { title: "web.dev · 애니메이션 가이드", url: "https://web.dev/articles/animations-guide", note: "배치와 칠을 다시 하지 않는 속성 (영문)" },
  ],
});
