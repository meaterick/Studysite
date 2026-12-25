import { defineModule, md } from "../../kit";
import domSelectUpdate from "./dom-select-update";
import eventsListeners from "./events-listeners";
import listRenderingDelegation from "./list-rendering-delegation";
import formsValidation from "./forms-validation";
import browserStorage from "./browser-storage";
import keyboardAccessibility from "./keyboard-accessibility";

export default defineModule({
  slug: "dom-events",
  track: "web",
  order: 1,
  title: "화면 다루기",
  summary: "이미 그려진 페이지를 스크립트로 바꾸고, 클릭·입력·키에 반응하는 목록과 폼을 만든다.",
  anchor: md`
할 일 목록에서 처음부터 있던 항목은 지워지는데 새로 추가한 항목은 삭제 버튼이 듣지 않는다. 가입 폼은 무엇이 틀렸는지 알려 주지 않고, 새로 고치면 쓰던 글이 사라진다. 이벤트가 지나가는 길과 상태를 두는 곳을 정해 세 문제를 고친다.
`,
  objectives: [
    "선택자로 요소를 찾아 글, 속성, 클래스를 바꾸고 새 요소를 알맞은 자리에 넣는다.",
    "이벤트에서 상태를 바꾸고, 상태에 맞게 화면을 고치는 함수를 하나로 모은다.",
    "이벤트 위임으로 나중에 생긴 항목까지 처리한다.",
    "폼의 값을 알맞은 자료형으로 읽고, 잘못된 칸과 고치는 방법을 알린다.",
  ],
  checkpoint: "배열을 목록으로 그리고 이벤트 위임으로 완료와 삭제를 처리하며, 잘못된 칸을 알려 주는 폼을 만들어 실습 항목을 모두 통과했다.",
  lessons: [domSelectUpdate, eventsListeners, listRenderingDelegation, formsValidation, browserStorage, keyboardAccessibility],
  recall: [
    { prompt: "`textContent`와 `innerHTML`의 차이를 쓰고, 사용자가 쓴 글에 어느 것을 쓰는지 까닭과 함께 쓰라." },
    { prompt: "이벤트를 처리하는 세 단계(값 읽기, 상태, 화면)를 수량 단추의 예로 설명하라." },
    { prompt: "이벤트 위임에서 `event.target.closest(…)`와 `null` 확인이 필요한 까닭을 쓰라." },
    { prompt: "`FormData`에서 수, 체크 상자, 여러 개를 고르는 칸을 각각 어떻게 읽는지 쓰라." },
    { prompt: "새로 고쳐도 남겨야 할 값을 저장하고 읽을 때 조심할 것을 세 가지 쓰라." },
  ],
});
