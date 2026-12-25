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
  summary: "웹 주소를 입력한 뒤 화면이 표시되기까지의 과정을 배우고, HTML(내용의 구조를 작성하는 언어)과 CSS(색·크기·배치를 지정하는 언어)로 웹 페이지를 만든다.",
  anchor: md`
상품 페이지를 열면 0.5초 가까이 흰 화면만 보인다. 화면이 표시된 뒤에는 입력 칸의 오른쪽 끝이 카드 밖으로 넘쳐 있고, 파란색으로 지정한 버튼이 회색으로 보인다.

이 모듈에서는 브라우저가 주소를 읽고 화면을 표시하는 단계를 먼저 배워, 첫 화면이 늦게 나오는 원인을 찾는다. 그다음 요소의 너비를 계산하는 방법과, 모양을 지정한 규칙이 겹칠 때 하나를 적용하는 순서를 배워 나머지 두 문제를 고친다.
`,
  objectives: [
    "웹 주소를 부분으로 나누어 각 부분의 뜻을 설명하고, 요청을 보낸 뒤 첫 화면이 표시되기까지 걸리는 시간을 단계별로 계산한다.",
    "내용의 의미에 맞는 태그(내용의 종류를 나타내는 HTML 표기)로 문서를 구성한다. 스크린 리더(화면의 내용을 음성으로 읽는 프로그램)와 키보드로도 사용할 수 있는지 확인한다.",
    "한 요소에 여러 CSS 규칙이 겹칠 때, 우선순위를 계산해 어느 규칙이 적용되는지 판정한다.",
    "박스 모델(내용, 안쪽 여백, 테두리, 바깥 여백으로 크기를 계산하는 방식)로 요소의 크기를 구한다. Flexbox와 Grid(요소를 배치하는 CSS 기능)로 화면 너비에 맞춰 배치한다.",
  ],
  checkpoint: "의미에 맞는 태그로 페이지를 작성하고 카드 목록과 메뉴 막대를 배치했다. 화면 너비가 바뀌어도 내용이 넘치지 않으며, 실습의 채점 항목을 모두 통과했다.",
  lessons: [browserRequestRender, htmlStructureSemantics, cssSelectorsCascade, cssBoxModel, cssFlexGrid, cssResponsive],
  recall: [
    { prompt: "주소를 입력한 뒤 첫 화면이 표시되기까지의 단계를 순서대로 쓰라. JavaScript 파일을 `<script>`로 불러올 때와 `<script defer>`로 불러올 때 첫 화면이 표시되는 시각이 어떻게 달라지는지도 설명하라." },
    { prompt: "클릭하면 동작하는 요소를 `div`로 만들 때와 `button`으로 만들 때의 차이를 세 가지 쓰라. 키보드로 사용할 때와 스크린 리더로 읽을 때의 차이를 포함한다." },
    { prompt: "선택자 `#a .b p`, `.b .c`, `p.c`의 우선순위를 각각 아이디·클래스·태그 선택자의 개수를 나타내는 세 수로 쓰라. 부모에게서 상속받은 값과 요소를 직접 선택한 규칙의 값이 다를 때 어느 쪽이 적용되는지도 쓰라." },
    { prompt: "`box-sizing`이 `content-box`일 때와 `border-box`일 때, 요소의 테두리까지 포함한 너비를 구하는 식을 각각 쓰라." },
    { prompt: "`flex: 1`과 `flex: 1 1 auto`가 자식 요소에 너비를 나누는 방법의 차이를 쓰고, Flexbox 대신 Grid를 선택하는 기준을 쓰라." },
  ],
});
