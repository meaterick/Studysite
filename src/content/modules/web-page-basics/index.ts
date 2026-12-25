import { defineModule, md } from "../../kit";
import browserRequestRender from "./browser-request-render";
import htmlStructureSemantics from "./html-structure-semantics";
import cssSelectorsCascade from "./css-selectors-cascade";
import cssBoxModel from "./css-box-model";
import cssFlexGrid from "./css-flex-grid";
import cssResponsive from "./css-responsive";

export default defineModule({
  slug: "web-page-basics",
  track: "html",
  order: 1,
  title: "웹 페이지의 구조와 모양",
  summary: "주소를 입력하고 화면이 나오기까지의 순서에서 출발해, HTML로 뜻을 적고 CSS로 크기와 배치를 정하는 방법을 익힌다.",
  anchor: md`
상품 페이지를 열면 흰 화면이 0.5초 가까이 보인다. 화면이 나온 뒤에는 입력 칸이 옆으로 삐져나와 있고, 파란색이어야 할 버튼이 회색이다. 스크립트의 위치를 바꿔 첫 화면을 앞당기고, 상자의 너비와 규칙의 우선순위를 셈해 나머지 두 문제를 고친다.
`,
  objectives: [
    "주소를 부분으로 나누어 읽고, 요청에서 첫 화면까지 걸리는 시간을 단계별로 계산한다.",
    "내용의 뜻에 맞는 태그로 문서를 구성하고, 낭독기와 키보드로도 쓸 수 있는지 확인한다.",
    "겹치는 CSS 규칙 가운데 적용되는 것을 우선순위로 판정한다.",
    "박스 모델로 요소의 크기를 계산하고, Flexbox와 Grid로 폭에 맞춰 배치한다.",
  ],
  checkpoint: "뜻에 맞는 태그로 만든 페이지에 카드 목록과 메뉴 막대를 배치하고, 폭이 바뀌어도 넘치지 않게 만들어 실습 항목을 모두 통과했다.",
  lessons: [browserRequestRender, htmlStructureSemantics, cssSelectorsCascade, cssBoxModel, cssFlexGrid, cssResponsive],
  recall: [
    { prompt: "주소를 입력하고 첫 화면이 나오기까지의 단계를 순서대로 쓰고, `<script>`와 `<script defer>`가 첫 화면의 시각을 어떻게 바꾸는지 설명하라." },
    { prompt: "`div`에 클릭 동작을 붙인 것과 `button`의 차이를 세 가지 쓰라." },
    { prompt: "`#a .b p`, `.b .c`, `p.c`의 우선순위를 세 칸으로 쓰고, 상속받은 값과 직접 고른 규칙 가운데 어느 쪽이 이기는지 쓰라." },
    { prompt: "`content-box`와 `border-box`에서 테두리까지의 너비를 구하는 식을 각각 쓰라." },
    { prompt: "`flex: 1`과 `flex: 1 1 auto`가 너비를 나누는 방법의 차이를 쓰고, Grid를 고르는 기준을 쓰라." },
  ],
});
