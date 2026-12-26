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
  summary: "읽기 쉬운 색과 글꼴, 배경과 그림자를 지정하고, 마우스나 키보드를 사용할 때 달라지는 모양을 만들며, 나중에 고치기 쉽게 CSS를 정리한다.",
  anchor: md`
다음은 온라인 상점의 상품 카드 하나가 지켜야 할 조건이다. 명도 대비는 글자와 배경의 밝기 차이를 나타내는 비율이며, 값이 클수록 글자를 읽기 쉽다.

\`\`\`text
1. 사진은 가로세로 비율을 유지하면서 4:3 영역을 빈 곳 없이 채운다.
2. 상품 이름이 길면 두 줄까지만 표시한다.
3. 가격은 붉은색이고, 흰 배경과의 명도 대비가 4.5 이상이다.
4. 마우스를 올리면 그림자가 짙어지지만 옆 카드는 움직이지 않는다.
5. 작은 화면에 쓰는 카드는 여백만 절반이고 나머지는 같다.
\`\`\`

이 모듈을 마치면 조건마다 어떤 CSS 속성과 값을 쓸지 정하고, 그 값을 선택한 이유를 설명할 수 있다.
`,
  objectives: [
    "글자와 배경의 명도 대비(밝기 차이의 비율)를 계산해 기준에 맞는 색을 선택한다.",
    "한글 본문의 줄 높이, 한 줄의 길이, 줄바꿈 규칙을 지정하고, 영역보다 긴 문장은 한 줄이나 두 줄로 줄여 표시한다.",
    "마우스·키보드·폼의 상태나 형제 요소 사이의 순서로 요소를 선택해 모양을 바꾼다.",
    "CSS 변수(이름을 붙여 저장한 값)와 calc(길이를 계산하는 함수)를 사용해, 값 하나만 바꾸어 여백이나 색이 다른 요소를 만든다.",
  ],
  checkpoint: "브랜드 색 하나를 기준으로 버튼의 다섯 상태(기본, 마우스를 올림, 누름, 키보드 초점, 비활성)의 모양을 만들었다. 상태마다 글자와 배경의 명도 대비가 4.5 이상인지 확인했다.",
  lessons: [colorsContrast, textFonts, backgroundsShadows, statesPseudo, variablesCalc, layersNesting, formsTables],
  recall: [
    { prompt: "흰 배경 위에 불투명도가 40%인 검은색 `rgb(0 0 0 / 40%)`를 칠하면 어떤 색으로 보이는지 계산하라. 요소에 `opacity: 40%`를 지정할 때와 무엇이 다른지도 쓰라." },
    { prompt: "부모 요소에 `line-height: 1.5`를 지정할 때와 `line-height: 150%`를 지정할 때, 글자 크기가 다른 자식 요소가 상속받는 값을 비교하라." },
    { prompt: "이미지를 요소에 맞추는 값 `contain`과 `cover`가 배율을 정하는 규칙을 각각 쓰라. $600 \\times 300$ 크기의 이미지를 $200 \\times 200$ 크기의 요소에 맞출 때 그려지는 크기도 각각 계산하라." },
    { prompt: "`border`, `outline`, `box-shadow` 가운데 배치할 때 공간을 차지하는 것은 무엇인지 쓰라. 선택한 카드를 표시할 때 어느 것을 써야 하는지도 이유와 함께 쓰라." },
    { prompt: "같은 이름의 CSS 변수를 `:root`와 `.compact`에 각각 지정했을 때 `.compact` 안의 요소에는 어느 값이 적용되는지 쓰라. 변수의 값이 그 속성에 쓸 수 없는 값이면 무엇이 적용되는지도 쓰라." },
  ],
});
