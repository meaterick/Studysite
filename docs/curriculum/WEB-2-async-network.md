<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# WEB-2 비동기와 통신

[전체 목차](README.md) · 트랙 WEB 웹 개발 · [모듈 원본](../../src/content/modules/async-network/index.ts)

기다리는 동안에도 멈추지 않는 화면을 만들고, 서버와 JSON을 주고받으며 늦거나 실패한 응답까지 처리한다.

## 목표 문제

검색 칸에 "가방"을 쳤는데 "가"의 결과가 보이고, 서버가 답하지 않으면 화면은 "불러오는 중"에서 멈춘다. 요청 여섯 개를 하나씩 기다려 첫 화면이 2초 늦게 뜬다. 이벤트 루프의 규칙을 바탕으로 요청의 순서, 실패, 취소를 다루어 세 문제를 고친다.

## 학습 목표

- 콜 스택과 두 큐의 규칙으로 비동기 코드의 출력 순서를 구한다.
- 서로 상관없는 요청은 함께 보내고, 앞의 결과가 필요한 요청은 차례로 보낸다.
- 메서드와 상태 코드의 뜻에 맞게 요청을 보내고 응답을 해석한다.
- 불러오는 중·성공·비어 있음·실패를 모두 화면으로 보여 준다.
- 늦게 온 응답이 새 결과를 덮지 않도록 요청을 취소하고 다시 보낸다.

## 완료 점검

서버에서 목록을 받아 네 가지 상태를 보여 주고, 실패하면 다시 시도할 수 있는 화면을 만들어 실습 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [이벤트 루프와 타이머](#lesson-event-loop-timers) | 핵심 | 40분 | — |
| 2 | [Promise와 async/await](#lesson-promises-async-await) | 핵심 | 40분 | — |
| 3 | [HTTP 요청과 JSON](#lesson-http-json-api) | 핵심 | 35분 | — |
| 4 | [불러오는 중과 실패를 보여 주는 화면](#lesson-fetch-loading-errors) | 핵심 | 30분 | — |
| 5 | [요청 줄이기, 취소하기, 다시 보내기](#lesson-request-control) | 보충 | 35분 | — |

## 핵심 레슨

<a id="lesson-event-loop-timers"></a>

### 1. 이벤트 루프와 타이머

핵심 · 40분 · [본문 원본](../../src/content/modules/async-network/event-loop-timers.ts) · [실습 원본](../../src/content/modules/async-network/labs/event-loop-timers.ts)

**학습 목표:** 콜 스택과 두 큐의 규칙으로 출력 순서를 구하고, 오래 걸리는 계산이 화면을 멈추지 않게 나눈다.

**쓰이는 곳:** 버튼을 눌러도 몇 초 동안 아무 반응이 없다가 한꺼번에 움직이는 화면이 있다. JavaScript가 한 번에 한 가지 일만 하기 때문이다.

**본문 절:** 한 번에 하나씩 · 타이머 · 화면이 멈추는 까닭 · 마이크로태스크는 끼어들 틈을 주지 않는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 2

**실습**

- `ex1` 남은 시간을 보여 주는 타이머 (JavaScript)
- `ex2` 긴 일을 나누어 처리하기 (JavaScript)

**브라우저 실험 · 한 줄씩 따라가는 이벤트 루프**

1. "타이머와 약속"을 고르고, 출력 순서를 먼저 적어 본 뒤 "다음 단계"를 눌러 확인합니다.
2. "await"를 고르고, `await`를 만난 순간 함수의 나머지가 어느 큐로 가는지 봅니다.
3. "안쪽에서 또 예약"의 출력 다섯 줄을 예상하고 확인합니다. 타이머 1과 타이머 2 사이에 무엇이 끼어드는지 보십시오.

**서술형**

- `d1` 상품 10만 개를 정렬하는 버튼을 누르면 3초 동안 화면이 멈춘다. 동료가 "`setTimeout(sortAll, 0)`으로 감싸면 된다"고 했다. 해결되는지 판단해 까닭을 쓰고, 실제로 멈추지 않게 하는 방법을 두 가지 설명하라.

**참고 자료**

- [MDN · JavaScript 실행 모델과 이벤트 루프 (영문)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model) — 콜 스택, 태스크, 마이크로태스크(영문)
- [MDN · 마이크로태스크 가이드 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide) — 두 큐의 차이와 주의할 점(영문)
- [web.dev · 긴 작업 최적화하기 (영문)](https://web.dev/articles/optimize-long-tasks) — 화면이 멈추지 않게 일을 나누는 방법(영문)

<a id="lesson-promises-async-await"></a>

### 2. Promise와 async/await

핵심 · 40분 · [본문 원본](../../src/content/modules/async-network/promises-async-await.ts) · [실습 원본](../../src/content/modules/async-network/labs/promises-async-await.ts)

**학습 목표:** Promise의 세 상태를 구별하고 async/await로 순서와 오류를 다루며, 서로 상관없는 일은 함께 시작해 시간을 줄인다.

**쓰이는 곳:** 요청 여섯 개를 하나씩 기다리면 2초, 함께 보내면 0.4초인 화면이 있다. 반대로 순서가 필요한 일을 함께 보내면 결과가 뒤섞인다.

**본문 절:** 아직 없는 값 · await는 이 함수만 멈춘다 · 차례로 할 것과 함께 할 것 · 배열과 await

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 2

**실습**

- `ex1` 함께 받고, 되는 것만이라도 보여 주기 (JavaScript)
- `ex2` 한 번에 몇 개까지만 보내기 (JavaScript)

**브라우저 실험 · 요청 여섯 개를 보내는 네 가지 방법**

1. 응답 시간이 "시간이 비슷함"일 때 "차례로 await"의 전체 시간을 더해서 구하고 그림과 비교합니다.
2. "Promise.all"의 전체 시간은 무엇이 정하는지 확인합니다.
3. "하나만 느림"으로 바꾸고, "한 번에 2개"와 "한 번에 3개"의 전체 시간이 얼마나 줄어드는지 비교합니다.

**서술형**

- `d1` 화면을 열 때 사용자(200ms), 사용자의 팀(사용자의 `teamId`가 필요, 300ms), 공지(400ms), 날씨(500ms, 실패해도 괜찮음)를 받는다. 가장 빨리 끝나는 순서를 정하고 걸리는 시간을 구하라. 날씨가 실패하는 경우의 처리도 쓰라.

**참고 자료**

- [MDN · Promise 사용하기](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Using_promises) — then으로 잇기와 오류 처리
- [MDN · async function](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Statements/async_function) — await의 동작과 돌려주는 값
- [MDN · Promise.all()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Promise/all) — 함께 기다리기와 거부될 때의 규칙

<a id="lesson-http-json-api"></a>

### 3. HTTP 요청과 JSON

핵심 · 35분 · [본문 원본](../../src/content/modules/async-network/http-json-api.ts) · [실습 원본](../../src/content/modules/async-network/labs/http-json-api.ts)

**학습 목표:** 메서드, 헤더, 본문, 상태 코드의 뜻에 맞게 요청을 보내고, 상태 코드를 확인한 뒤 JSON을 읽는다.

**쓰이는 곳:** 같은 버튼을 두 번 눌렀더니 주문이 두 개 들어갔다. 어떤 요청이 다시 보내도 안전한지는 메서드가 정한다.

**본문 절:** 요청과 응답의 모양 · 메서드 · 상태 코드 · fetch로 보내기 · 주소에 값을 넣기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 할 일 서버와 이야기하는 함수들 (JavaScript)
- `ex2` 검색 주소 만들고 읽기 (JavaScript)

**서술형**

- `d1` 결제 요청(`POST /api/orders`)을 보냈는데 10초 동안 답이 없다. 화면이 자동으로 다시 보내면 어떤 일이 생길 수 있는지 쓰고, 같은 주문이 두 번 들어가지 않게 하는 방법을 두 가지 설명하라.

**참고 자료**

- [MDN · HTTP 요청 메서드](https://developer.mozilla.org/ko/docs/Web/HTTP/Reference/Methods) — 메서드마다의 뜻과 안전·멱등 성질
- [MDN · HTTP 상태 코드](https://developer.mozilla.org/ko/docs/Web/HTTP/Reference/Status) — 코드별 의미 찾아보기
- [MDN · Fetch 사용하기](https://developer.mozilla.org/ko/docs/Web/API/Fetch_API/Using_Fetch) — 요청 옵션과 응답 읽기

<a id="lesson-fetch-loading-errors"></a>

### 4. 불러오는 중과 실패를 보여 주는 화면

핵심 · 30분 · [본문 원본](../../src/content/modules/async-network/fetch-loading-errors.ts) · [실습 원본](../../src/content/modules/async-network/labs/fetch-loading-errors.ts)

**학습 목표:** 요청의 상태를 화면의 상태로 바꾸어 불러오는 중·성공·비어 있음·실패를 보여 주고, 실패한 뒤에도 다시 할 수 있게 한다.

**쓰이는 곳:** 지하철에서 연결이 끊기면 어떤 앱은 하얀 화면에서 멈추고, 어떤 앱은 "다시 시도"를 보여 준다. 성공했을 때의 화면만 만들었는지가 차이를 만든다.

**본문 절:** 화면의 상태는 네 가지다 · 실패에는 세 종류가 있다 · 보내는 화면 · 먼저 바꾸고 되돌리기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 네 가지 상태를 보여 주는 목록 (JavaScript)
- `ex2` 두 번 눌러도 하나만 저장되는 폼 (JavaScript)

**서술형**

- `d1` 댓글을 쓰는 화면에서 "등록"을 누르면 아무 변화가 없다가 3초 뒤에 댓글이 나타난다. 사용자가 겪을 문제를 두 가지 쓰고, 화면을 어떻게 바꿀지 성공과 실패로 나누어 설명하라.

**참고 자료**

- [MDN · Response.ok (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok) — 성공으로 치는 상태 코드의 범위(영문)
- [MDN · ARIA live 영역 (영문)](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions) — 바뀐 안내를 낭독기에 알리기(영문)
- [web.dev · 오프라인 사용자 경험 고려사항 (영문)](https://web.dev/articles/offline-ux-design-guidelines) — 연결이 끊겼을 때 화면에 보여 줄 것(영문)

## 보충 레슨

<a id="lesson-request-control"></a>

### 5. 요청 줄이기, 취소하기, 다시 보내기

보충 · 35분 · [본문 원본](../../src/content/modules/async-network/request-control.ts) · [실습 원본](../../src/content/modules/async-network/labs/request-control.ts)

**학습 목표:** 디바운스로 요청의 수를 줄이고, 필요 없어진 요청을 취소하며, 실패의 종류에 따라 간격을 늘려 다시 보낸다.

**쓰이는 곳:** 검색 칸에 "가위"를 쳤는데 "가"의 결과가 보일 때가 있다. 먼저 보낸 요청이 나중에 답했기 때문이다. 내 컴퓨터의 서버는 빨라서 개발할 때는 보이지 않는다.

**본문 절:** 답은 보낸 순서대로 오지 않는다 · 필요 없어진 요청 취소하기 · 디바운스: 멈춘 뒤에 한 번만 · 다시 보내기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 마지막 검색어의 결과만 남기기 (JavaScript)
- `ex2` 간격을 늘려 다시 보내기 (JavaScript)

**서술형**

- `d1` 지도 화면에서 지도를 끌 때마다 그 지역의 가게를 불러온다. 사용자가 지도를 2초 동안 끌면 `move` 이벤트가 120번 일어난다. 디바운스, 취소, 다시 보내기를 각각 어디에 쓸지 설명하라.

**참고 자료**

- [MDN · AbortController](https://developer.mozilla.org/ko/docs/Web/API/AbortController) — 요청을 취소하는 방법
- [MDN · AbortSignal: timeout() (영문)](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static) — 시간 제한 걸기(영문)
- [MDN · Retry-After (영문)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After) — 서버가 알려 주는 기다릴 시간(영문)

## 백지 복습

1. `setTimeout(…, 0)`과 `Promise.resolve().then(…)`이 함께 있을 때의 출력 순서와 그 까닭을 쓰라.
2. `Promise.all`과 `Promise.allSettled`를 각각 언제 쓰는지 예를 들어 쓰라.
3. `fetch`가 404에서 오류를 던지지 않는다는 사실 때문에 필요한 코드를 쓰라.
4. GET·POST·PATCH·DELETE의 쓰임과, 다시 보내도 안전한 것을 구분해 쓰라.
5. 검색 칸에서 늦게 온 응답이 새 결과를 덮는 문제와 막는 방법을 두 가지 쓰라.
