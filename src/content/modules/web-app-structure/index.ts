import { defineModule, md } from "../../kit";
import stateDrivenRender from "./state-driven-render";
import pureFunctionsModules from "./pure-functions-modules";
import uiComponents from "./ui-components";
import webUnitTests from "./web-unit-tests";
import reducerUndo from "./reducer-undo";
import clientRouting from "./client-routing";
import listKeysDiffing from "./list-keys-diffing";

export default defineModule({
  slug: "web-app-structure",
  track: "web",
  order: 3,
  title: "앱 만들기",
  summary: "상태를 한곳에 모으고 화면을 부품으로 나누어, 기능이 늘어나도 고치기 쉬운 앱을 만든다.",
  anchor: md`
기능을 하나 넣을 때마다 다른 곳이 망가진다. "남은 일 3개"인데 목록에는 두 개만 보이고, 지난번에 고친 버그가 돌아온다. 상태와 화면을 나누고, 계산을 순수 함수로 떼어 내고, 규칙의 경계를 테스트로 지켜 고치기 쉬운 앱으로 바꾼다.
`,
  objectives: [
    "상태에 둘 것과 계산할 것을 나누고, 상태에서 화면 전체를 그린다.",
    "시각·저장소·화면에 기대는 코드를 계산과 떼어 순수 함수로 만든다.",
    "화면을 컴포넌트로 나누고 자료는 아래로, 이벤트는 위로 전달한다.",
    "규칙의 경계를 골라 틀린 구현을 찾아내는 테스트를 쓴다.",
  ],
  checkpoint: "상태 하나로 목록·필터·합계가 언제나 맞는 화면을 만들고, 틀린 구현 다섯 개를 모두 찾아내는 테스트를 써서 실습 항목을 모두 통과했다.",
  lessons: [stateDrivenRender, pureFunctionsModules, uiComponents, webUnitTests, reducerUndo, clientRouting, listKeysDiffing],
  recall: [
    { prompt: "장바구니 화면에서 상태에 둘 것과 계산할 것을 나누고 까닭을 쓰라." },
    { prompt: "이벤트, 상태, 화면이 이어지는 방향을 그림으로 그리고, 화면에서 값을 읽으면 안 되는 까닭을 쓰라." },
    { prompt: "순수 함수의 두 조건을 쓰고, 지금 시각에 기대는 함수를 고치는 방법을 쓰라." },
    { prompt: "컴포넌트가 버튼을 눌렀을 때 상태를 직접 바꾸지 않고 하는 일을 쓰라." },
    { prompt: "\"5만 원 이상 무료 배송, 섬 지역은 추가 요금\"을 시험할 값을 다섯 개 고르고 까닭을 쓰라." },
  ],
});
