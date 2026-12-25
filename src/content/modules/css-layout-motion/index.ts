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
  summary: "크기가 정해지는 규칙에서 시작해 겹치기, Flexbox와 Grid로 부품과 화면 틀을 만들고, 짧은 움직임을 더한다. 마지막에는 지금까지 배운 것으로 안내 페이지를 완성한다.",
  anchor: md`
행사 안내 페이지의 화면 틀이다. 휴대폰에서는 한 줄로, 넓은 화면에서는 신청 폼이 오른쪽에 붙어 따라 내려온다. 이 모듈을 마치면 이 틀을 HTML을 바꾸지 않고 CSS만으로 만든다.

\`\`\`text
좁은 화면          넓은 화면
┌──────────┐    ┌───────────────────────┐
│ 머리말   │    │ 머리말(붙어 있음)     │
├──────────┤    ├───────────────┬───────┤
│ 소개     │    │ 소개          │ 신청  │
├──────────┤    ├───────────────┤ (붙어 │
│ 시간표   │    │ 시간표        │  있음)│
├──────────┤    ├───────────────┴───────┤
│ 신청     │    │ 꼬리말                │
└──────────┘    └───────────────────────┘
\`\`\`
`,
  objectives: [
    "폭과 높이가 어디에서 정해지는지 판정하고, 내용이 늘어도 깨지지 않는 크기를 적는다.",
    "position과 쌓임 맥락으로 겹친 요소의 자리와 순서를 정한다.",
    "Flexbox와 Grid로 부품과 화면 틀을 만들고 화면의 폭에 맞춰 바꾼다.",
    "전환과 키프레임으로 짧은 움직임을 만들고, 움직임을 줄이려는 사용자에게 맞춘다.",
  ],
  checkpoint: "옆 단이 있는 페이지를 폭 360 px과 1,000 px에서 모두 만들고, 긴 이름과 긴 주소를 넣어도 가로 스크롤이 생기지 않는지 확인할 수 있으면 통과다.",
  lessons: [flowSizing, positionStacking, flexPatterns, gridAreas, transitionsAnimations, containerQueries, debugging],
  assignment,
  recall: [
    { prompt: "`width: auto`와 `height: auto`가 각각 무엇으로 정해지는지 적고, `height: 50%`가 듣지 않는 경우를 설명해 보라." },
    { prompt: "`z-index: 999`인 자식이 `z-index: 2`인 다른 상자에 가려지는 예를 그림으로 그리고 까닭을 적어 보라." },
    { prompt: "Flexbox의 자식이 줄어들지 않아 넘칠 때 무엇을 적는지, Grid의 `1fr`에서는 무엇을 적는지 나란히 적어 보라." },
    { prompt: "폭 860 px, 최소 200 px, 간격 20 px에서 열의 수를 계산하고, 항목이 둘일 때 `auto-fill`과 `auto-fit`의 차이를 적어 보라." },
    { prompt: "`transform`으로 옮길 때와 `margin`으로 옮길 때 이웃한 요소와 브라우저가 하는 일이 어떻게 다른지 적어 보라." },
  ],
});
