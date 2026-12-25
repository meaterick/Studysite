import { defineModule, md } from "../../kit";
import backgroundsShadows from "./css-backgrounds-shadows";
import colorsContrast from "./css-colors-contrast";
import formsTables from "./css-forms-tables";
import layersNesting from "./css-layers-nesting";
import statesPseudo from "./css-states-pseudo";
import textFonts from "./css-text-fonts";
import variablesCalc from "./css-variables-calc";

export default defineModule({
  slug: "css-styling",
  track: "html",
  order: 3,
  title: "CSS로 꾸미기",
  summary: "읽기 쉬운 색과 글꼴을 고르고, 배경과 그림자, 상태에 따른 모양을 만든다. 값을 변수로 모으고 레이어로 묶어 나중에 고치기 쉬운 CSS를 쓴다.",
  anchor: md`
다음은 상품 카드 하나에 필요한 모양이다. 이 모듈을 마치면 줄마다 어떤 속성을 쓸지, 왜 그 값을 골랐는지 말할 수 있다.

\`\`\`text
사진은 원래 비율을 지키며 4:3 상자를 꽉 채운다.
이름이 길면 두 줄까지만 보인다.
가격은 흰 바탕에서 대비 4.5 이상인 붉은색이다.
마우스를 올리면 그림자가 짙어지지만 옆 카드는 움직이지 않는다.
작은 화면용 카드는 간격만 절반이다.
\`\`\`
`,
  objectives: [
    "글자와 바탕의 명도 대비를 계산해 기준에 맞는 색을 고른다.",
    "한글 본문의 줄 높이, 줄 길이, 줄바꿈을 정하고 넘치는 글을 줄인다.",
    "마우스, 키보드, 폼의 상태와 형제의 순서로 요소를 골라 모양을 바꾼다.",
    "CSS 변수와 calc로 값 하나만 바꾸면 되는 변형을 만든다.",
  ],
  checkpoint: "브랜드 색 하나에서 버튼의 평소, 올림, 누름, 초점, 비활성 모양을 만들고, 각 상태의 글자와 바탕이 대비 4.5를 넘는지 확인할 수 있으면 통과다.",
  lessons: [colorsContrast, textFonts, backgroundsShadows, statesPseudo, variablesCalc, layersNesting, formsTables],
  recall: [
    { prompt: "흰 바탕에 `rgb(0 0 0 / 40%)`를 칠하면 어떤 색으로 보이는지 계산하고, `opacity: 40%`와 무엇이 다른지 적어 보라." },
    { prompt: "`line-height: 1.5`와 `line-height: 150%`가 자식에게 물려주는 값을 비교해 보라." },
    { prompt: "`contain`과 `cover`가 배율을 고르는 규칙을 적고, $600 \\times 300$ 그림을 $200 \\times 200$ 상자에 넣어 계산해 보라." },
    { prompt: "`border`, `outline`, `box-shadow` 가운데 자리를 차지하는 것은 무엇이며, 고른 카드의 표시에는 무엇을 써야 하는지 적어 보라." },
    { prompt: "`:root`와 `.compact`에서 같은 변수를 정했을 때 어느 값이 쓰이는지, 값이 맞지 않으면 무엇이 쓰이는지 적어 보라." },
  ],
});
