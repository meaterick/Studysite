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
  summary: "기다리는 동안에도 멈추지 않는 화면을 만들고, 서버와 JSON을 주고받으며 늦거나 실패한 응답까지 처리한다.",
  anchor: md`
검색 칸에 "가방"을 쳤는데 "가"의 결과가 보이고, 서버가 답하지 않으면 화면은 "불러오는 중"에서 멈춘다. 요청 여섯 개를 하나씩 기다려 첫 화면이 2초 늦게 뜬다. 이벤트 루프의 규칙을 바탕으로 요청의 순서, 실패, 취소를 다루어 세 문제를 고친다.
`,
  objectives: [
    "콜 스택과 두 큐의 규칙으로 비동기 코드의 출력 순서를 구한다.",
    "서로 상관없는 요청은 함께 보내고, 앞의 결과가 필요한 요청은 차례로 보낸다.",
    "메서드와 상태 코드의 뜻에 맞게 요청을 보내고 응답을 해석한다.",
    "불러오는 중·성공·비어 있음·실패를 모두 화면으로 보여 준다.",
    "늦게 온 응답이 새 결과를 덮지 않도록 요청을 취소하고 다시 보낸다.",
  ],
  checkpoint: "서버에서 목록을 받아 네 가지 상태를 보여 주고, 실패하면 다시 시도할 수 있는 화면을 만들어 실습 항목을 모두 통과했다.",
  lessons: [eventLoopTimers, promisesAsyncAwait, httpJsonApi, fetchLoadingErrors, requestControl],
  recall: [
    { prompt: "`setTimeout(…, 0)`과 `Promise.resolve().then(…)`이 함께 있을 때의 출력 순서와 그 까닭을 쓰라." },
    { prompt: "`Promise.all`과 `Promise.allSettled`를 각각 언제 쓰는지 예를 들어 쓰라." },
    { prompt: "`fetch`가 404에서 오류를 던지지 않는다는 사실 때문에 필요한 코드를 쓰라." },
    { prompt: "GET·POST·PATCH·DELETE의 쓰임과, 다시 보내도 안전한 것을 구분해 쓰라." },
    { prompt: "검색 칸에서 늦게 온 응답이 새 결과를 덮는 문제와 막는 방법을 두 가지 쓰라." },
  ],
});
