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
  summary: "화면에 필요한 값을 한곳에 저장하고 화면을 작은 단위로 나누어, 기능이 늘어나도 고치기 쉬운 앱을 만든다.",
  anchor: md`
할 일 앱에 기능을 하나 추가할 때마다 다른 기능이 잘못 동작한다. 화면 위쪽에는 "남은 일 3개"라고 표시되는데 목록에는 두 개만 있고, 지난번에 고친 오류가 다시 나타난다.

이 모듈에서는 화면에 필요한 값을 한곳에 저장하고, 저장한 값만 읽어 화면을 다시 그리는 방법을 먼저 배운다. 그다음 계산하는 코드를 화면을 바꾸는 코드에서 분리하고, 계산 결과가 맞는지 자동으로 확인하는 테스트를 작성해 두 문제를 해결한다.
`,
  objectives: [
    "화면에 필요한 값을 상태(앱이 저장하는 현재 값)에 저장할 것과 계산할 것으로 구분하고, 상태만 읽어 화면 전체를 그린다.",
    "현재 시각·저장소·화면을 사용하는 코드와 계산하는 코드를 분리한다. 계산은 순수 함수(같은 값을 전달하면 항상 같은 결과를 반환하고, 함수 밖의 값을 바꾸지 않는 함수)로 작성한다.",
    "화면을 컴포넌트(데이터를 전달받아 화면의 한 부분을 만드는 함수)로 나누고, 데이터는 부모에서 자식으로, 이벤트는 자식에서 부모로 전달한다.",
    "규칙의 결과가 달라지는 경계의 값을 선택해, 틀린 코드를 찾아내는 테스트를 작성한다.",
  ],
  checkpoint: "상태 하나로 목록·필터·합계가 항상 일치하는 화면을 만들었다. 일부러 틀리게 작성한 코드 다섯 개를 모두 찾아내는 테스트를 작성했고, 실습의 채점 항목을 모두 통과했다.",
  lessons: [stateDrivenRender, pureFunctionsModules, uiComponents, webUnitTests, reducerUndo, clientRouting, listKeysDiffing],
  recall: [
    { prompt: "장바구니 화면에 표시하는 값을 상태에 저장할 것과 상태에서 계산할 것으로 나누고, 그렇게 나눈 이유를 쓰라." },
    { prompt: "이벤트가 발생한 뒤 상태와 화면이 바뀌는 순서를 그림으로 그리고, 현재 값을 화면에서 읽으면 안 되는 이유를 쓰라." },
    { prompt: "순수 함수의 두 조건을 쓰고, 함수 안에서 현재 시각을 읽는 함수를 순수 함수로 고치는 방법을 쓰라." },
    { prompt: "사용자가 컴포넌트 안의 버튼을 눌렀을 때, 컴포넌트가 상태를 직접 바꾸지 않고 대신 하는 일을 쓰라." },
    { prompt: "\"5만 원 이상 무료 배송, 섬 지역은 추가 요금\"이라는 규칙을 테스트할 입력값을 다섯 개 선택하고, 각각을 선택한 이유를 쓰라." },
  ],
});
