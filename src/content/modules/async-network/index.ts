import { defineModule, md } from "../../kit";
import eventLoopTimers from "./event-loop-timers";
import promisesAsyncAwait from "./promises-async-await";
import httpJsonApi from "./http-json-api";
import fetchLoadingErrors from "./fetch-loading-errors";
import requestControl from "./request-control";

export default defineModule({
  slug: "async-network",
  track: "web",
  order: 2,
  title: "비동기와 통신",
  summary: "서버에서 자료를 받는 동안에도 멈추지 않는 화면을 만들고, 응답이 늦거나 실패하는 경우까지 처리한다.",
  anchor: md`
검색창에 "가방"을 입력했는데, 먼저 요청한 "가"의 검색 결과가 늦게 도착해 화면에 표시된다. 서버가 응답하지 않으면 화면에는 "불러오는 중"이라는 안내만 계속 남는다. 자료 여섯 가지를 하나씩 기다려 받으면 첫 화면이 2초 뒤에야 나타난다. 이 모듈에서는 JavaScript가 코드를 실행하는 순서를 먼저 배운다. 그다음 요청을 보내는 순서, 실패, 취소를 처리해 세 문제를 해결한다.
`,
  objectives: [
    "호출 스택과 두 큐(마이크로태스크 큐, 작업 큐)의 규칙으로 비동기 코드의 출력 순서를 구한다.",
    "서로 관계없는 요청은 함께 보내고, 앞의 결과가 필요한 요청은 순서대로 보낸다.",
    "HTTP 메서드(요청의 종류)와 상태 코드(처리 결과를 나타내는 번호)의 뜻에 맞게 요청을 보내고 응답을 해석한다.",
    "불러오는 중·성공·비어 있음·실패의 네 가지 상태를 모두 화면에 표시한다.",
    "늦게 도착한 이전 응답이 새 결과를 덮어쓰지 않도록 요청을 취소하고, 실패한 요청을 다시 보낸다.",
  ],
  checkpoint: "서버에서 목록을 받아 불러오는 중·성공·비어 있음·실패를 표시하고, 실패하면 다시 시도할 수 있는 화면을 만들었다. 실습의 채점 항목을 모두 통과했다.",
  lessons: [eventLoopTimers, promisesAsyncAwait, httpJsonApi, fetchLoadingErrors, requestControl],
  recall: [
    { prompt: "`setTimeout(…, 0)`과 `Promise.resolve().then(…)`으로 콜백을 하나씩 예약했을 때, 두 콜백이 실행되는 순서와 그 이유를 쓰라." },
    { prompt: "`Promise.all`과 `Promise.allSettled`를 각각 어떤 경우에 쓰는지 예를 들어 설명하라." },
    { prompt: "`fetch`는 서버가 404(요청한 자료가 없음)로 응답해도 오류를 발생시키지 않는다. 이 때문에 추가로 작성해야 하는 코드를 쓰라." },
    { prompt: "HTTP 메서드 GET·POST·PATCH·DELETE를 각각 언제 쓰는지 쓰고, 다시 보내도 안전한 것과 그렇지 않은 것을 구분하라." },
    { prompt: "검색창에서 먼저 보낸 요청의 응답이 늦게 도착해 새 검색 결과를 덮어쓰는 문제를 설명하고, 이를 막는 방법을 두 가지 쓰라." },
  ],
});
