import { defineModule, md } from "../../kit";
import assignment from "./assignment";
import containerQueries from "./css-container-queries";
import debugging from "./css-debugging";
import flexPatterns from "./css-flex-patterns";
import flowSizing from "./css-flow-sizing";
import gridAreas from "./css-grid-areas";
import positionStacking from "./css-position-stacking";
import transitionsAnimations from "./css-transitions-animations";

export default defineModule({
  slug: "css-layout-motion",
  track: "html",
  order: 4,
  title: "CSS 배치와 움직임",
  summary: "요소의 크기가 정해지는 규칙을 배우고, 화면 너비에 따라 바뀌는 배치와 짧은 움직임을 CSS로 작성해 행사 안내 페이지를 완성한다.",
  anchor: md`
다음은 행사 안내 페이지의 배치를 나타낸 그림이다. 휴대폰처럼 좁은 화면에서는 모든 부분이 위에서 아래로 한 열에 놓인다. 넓은 화면에서는 신청 폼이 소개와 시간표의 오른쪽에 놓인다. \`*\`로 표시한 부분은 페이지를 스크롤해도 화면에 계속 표시된다.

\`\`\`text
좁은 화면       넓은 화면
┌──────────┐    ┌───────────────────────┐
│ 머리말   │    │ 머리말*               │
├──────────┤    ├───────────────┬───────┤
│ 소개     │    │ 소개          │ 신청* │
├──────────┤    ├───────────────┤       │
│ 시간표   │    │ 시간표        │       │
├──────────┤    ├───────────────┴───────┤
│ 신청     │    │ 꼬리말                │
├──────────┤    └───────────────────────┘
│ 꼬리말   │
└──────────┘
\`\`\`

이 모듈을 마치면 HTML은 바꾸지 않고 CSS만으로 두 배치를 만들 수 있다.
`,
  objectives: [
    "너비와 높이가 각각 무엇을 기준으로 계산되는지 판정하고, 내용이 늘어도 넘치거나 겹치지 않도록 크기를 지정한다.",
    "position(요소의 위치를 정하는 속성)과 쌓임 맥락(앞뒤 순서를 함께 비교하는 요소의 묶음)으로 겹친 요소의 위치와 순서를 정한다.",
    "Flexbox와 Grid로 카드나 목록 같은 부품과 페이지 전체의 배치를 만들고, 화면 너비에 맞춰 바꾼다.",
    "전환(값이 일정한 시간 동안 단계적으로 바뀌게 하는 기능)과 키프레임(시점마다 지정한 모양)으로 짧은 움직임을 만든다. 움직임을 줄이도록 설정한 사용자에게는 움직임을 없앤다.",
  ],
  checkpoint: "본문 옆에 보조 영역이 있는 페이지를 화면 너비 360 px과 1,000 px에 맞게 배치했다. 긴 이름과 긴 웹 주소를 넣어도 가로 스크롤이 생기지 않는지 확인했다.",
  lessons: [flowSizing, positionStacking, flexPatterns, gridAreas, transitionsAnimations, containerQueries, debugging],
  assignment,
  recall: [
    { prompt: "블록 요소의 `width: auto`와 `height: auto`가 각각 무엇을 기준으로 정해지는지 쓰고, `height: 50%`를 지정해도 적용되지 않는 경우를 설명하라." },
    { prompt: "`z-index: 999`인 자식 요소가 `z-index: 2`인 다른 요소에 가려지는 예를 그림으로 그리고, 그 이유를 쌓임 맥락으로 설명하라." },
    { prompt: "자식 요소가 내용의 너비보다 줄어들지 않아 부모를 넘칠 때, Flexbox에서는 자식에 어떤 속성을 지정하는지 쓰라. Grid에서는 열의 크기 `1fr`을 어떤 값으로 바꾸는지도 쓰라." },
    { prompt: "너비가 860 px인 Grid에서 열의 최소 너비가 200 px이고 간격이 20 px일 때 들어가는 열의 수를 계산하라. 항목이 두 개뿐이면 `auto-fill`과 `auto-fit`의 결과가 어떻게 다른지도 쓰라." },
    { prompt: "요소를 `transform`으로 옮길 때와 `margin`으로 옮길 때, 주변 요소의 위치와 브라우저가 다시 하는 작업이 각각 어떻게 다른지 쓰라." },
  ],
});
