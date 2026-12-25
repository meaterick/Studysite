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
  summary: "JavaScript로 이미 표시된 페이지의 내용을 바꾸고, 클릭과 키보드 입력에 따라 동작하는 목록과 폼(값을 입력해 제출하는 영역)을 만든다.",
  anchor: md`
할 일 목록에서 처음부터 있던 항목은 삭제되지만, 새로 추가한 항목은 삭제 버튼을 눌러도 삭제되지 않는다. 가입 화면은 입력한 값이 잘못되어도 어디가 틀렸는지 표시하지 않는다. 페이지를 새로고침하면 작성하던 내용도 사라진다.

이 모듈에서는 화면의 내용을 바꾸는 방법과 클릭이나 입력이 일어날 때 실행할 함수를 등록하는 방법을 먼저 배운다. 그다음 입력한 값을 검사하는 방법과 브라우저에 저장하는 방법을 배워 세 문제를 해결한다.
`,
  objectives: [
    "CSS 선택자로 요소를 찾아 텍스트, 속성, 클래스를 바꾸고, 새 요소를 만들어 정한 위치에 추가한다.",
    "이벤트(클릭이나 입력처럼 페이지에서 일어난 일)가 발생하면 상태(화면에 표시할 현재 값)를 바꾸고, 상태에 맞게 화면을 고치는 코드를 함수 하나에 모은다.",
    "이벤트 위임(부모 요소에 등록한 함수 하나로 자식 요소의 이벤트를 처리하는 방법)으로 나중에 추가한 항목까지 처리한다.",
    "폼의 값을 알맞은 자료형으로 바꾸어 읽고, 잘못 입력한 칸과 고치는 방법을 화면에 표시한다.",
  ],
  checkpoint: "배열을 화면의 목록으로 표시하고 이벤트 위임으로 완료와 삭제를 처리했다. 잘못 입력한 칸을 표시하는 폼을 만들었고, 실습의 채점 항목을 모두 통과했다.",
  lessons: [domSelectUpdate, eventsListeners, listRenderingDelegation, formsValidation, browserStorage, keyboardAccessibility],
  recall: [
    { prompt: "`textContent`와 `innerHTML`의 차이를 쓰고, 사용자가 입력한 텍스트를 화면에 표시할 때 어느 것을 써야 하는지 이유와 함께 쓰라." },
    { prompt: "수량을 바꾸는 버튼을 예로 들어, 이벤트를 처리하는 세 단계(값 읽기, 상태 바꾸기, 화면 고치기)에서 각각 하는 일을 설명하라." },
    { prompt: "이벤트 위임에서 `event.target.closest(…)`로 요소를 찾는 이유와, 그 결과가 `null`인지 확인하는 이유를 쓰라." },
    { prompt: "`FormData`로 폼의 값을 읽을 때 수를 입력하는 칸, 체크 상자, 여러 개를 선택하는 칸의 값을 각각 어떻게 읽는지 쓰라." },
    { prompt: "새로고침한 뒤에도 유지할 값을 `localStorage`에 저장하고 다시 읽을 때 주의할 점을 세 가지 쓰라." },
  ],
});
