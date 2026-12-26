<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# WEB-2 비동기와 통신

[전체 목차](README.md) · 트랙 WEB 웹 개발 · [모듈 원본](../../src/content/modules/async-network/index.ts)

서버에서 자료를 받는 동안에도 멈추지 않는 화면을 만들고, 응답이 늦거나 실패하는 경우까지 처리한다.

## 목표 문제

검색창에 "가방"을 입력했는데, 먼저 요청한 "가"의 검색 결과가 늦게 도착해 화면에 표시된다. 서버가 응답하지 않으면 화면에는 "불러오는 중"이라는 안내만 계속 남는다. 자료 여섯 가지를 하나씩 기다려 받으면 첫 화면이 2초 뒤에야 나타난다. 이 모듈에서는 JavaScript가 코드를 실행하는 순서를 먼저 배운다. 그다음 요청을 보내는 순서, 실패, 취소를 처리해 세 문제를 해결한다.

## 학습 목표

- 호출 스택과 두 큐(마이크로태스크 큐, 작업 큐)의 규칙으로 비동기 코드의 출력 순서를 구한다.
- 서로 관계없는 요청은 함께 보내고, 앞의 결과가 필요한 요청은 순서대로 보낸다.
- HTTP 메서드(요청의 종류)와 상태 코드(처리 결과를 나타내는 번호)의 뜻에 맞게 요청을 보내고 응답을 해석한다.
- 불러오는 중·성공·비어 있음·실패의 네 가지 상태를 모두 화면에 표시한다.
- 늦게 도착한 이전 응답이 새 결과를 덮어쓰지 않도록 요청을 취소하고, 실패한 요청을 다시 보낸다.

## 완료 점검

서버에서 목록을 받아 불러오는 중·성공·비어 있음·실패를 표시하고, 실패하면 다시 시도할 수 있는 화면을 만들었다. 실습의 채점 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [이벤트 루프와 타이머](#lesson-event-loop-timers) | 핵심 | 50분 | — |
| 2 | [Promise와 async/await](#lesson-promises-async-await) | 핵심 | 50분 | — |
| 3 | [HTTP 요청과 JSON](#lesson-http-json-api) | 핵심 | 45분 | — |
| 4 | [불러오는 중과 실패를 보여 주는 화면](#lesson-fetch-loading-errors) | 핵심 | 40분 | — |
| 5 | [요청 줄이기, 취소하기, 다시 보내기](#lesson-request-control) | 보충 | 40분 | — |

## 핵심 레슨

<a id="lesson-event-loop-timers"></a>

### 1. 이벤트 루프와 타이머

핵심 · 50분 · [본문 원본](../../src/content/modules/async-network/event-loop-timers.ts) · [실습 원본](../../src/content/modules/async-network/labs/event-loop-timers.ts)

**학습 목표:** 호출 스택과 두 큐의 규칙으로 출력 순서를 구하고, 시각의 차이로 남은 시간을 계산하며, 오래 걸리는 계산을 나누어 화면이 멈추지 않게 한다.

**쓰이는 곳:** 버튼을 눌러도 몇 초 동안 반응이 없다가, 그동안 누른 것이 한꺼번에 처리되는 웹 페이지가 있다. 페이지의 JavaScript는 한 번에 한 가지 일만 하므로, 오래 걸리는 계산이 끝날 때까지 클릭을 처리하지 못한다. 코드가 실행되는 순서의 규칙을 알면 이런 문제의 원인을 찾아 고칠 수 있다.

**본문 절:** 한 번에 하나씩 실행되는 코드 · 작업 큐와 마이크로태스크 큐 · 타이머 · 화면이 멈추는 이유 · 마이크로태스크로는 나눌 수 없다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 2

**실습**

- `ex1` 남은 시간을 보여 주는 타이머 (JavaScript)
- `ex2` 오래 걸리는 계산을 나누어 처리하기 (JavaScript)

**브라우저 실험 · 한 단계씩 확인하는 이벤트 루프**

1. "타이머와 then"을 선택합니다. 출력 순서를 먼저 예상한 뒤 "다음 단계"를 눌러 한 줄씩 확인합니다.
2. "await"를 선택합니다. 함수가 `await`를 만나 멈춘 뒤, 함수의 나머지 코드가 어느 큐에 추가되는지 확인합니다.
3. "콜백 안에서 예약"을 선택합니다. 출력 다섯 줄을 예상한 뒤, 타이머 1과 타이머 2 사이에 무엇이 실행되는지 확인합니다.

**서술형**

- `d1` 상품 10만 개를 정렬하는 버튼을 누르면 함수 `sortAll`이 3초 동안 실행되고, 그동안 화면이 멈춘다. 동료는 `sortAll()` 대신 `setTimeout(sortAll, 0)`을 쓰면 해결된다고 말했다. 이 방법으로 해결되는지 판단해 이유를 쓰라. 그리고 화면이 멈추지 않게 하는 방법을 두 가지, 곧 계산을 다른 곳에서 실행하는 방법과 계산을 줄이거나 나누는 방법으로 설명하라.

**참고 자료**

- [MDN · JavaScript 실행 모델과 이벤트 루프 (영문)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model) — 호출 스택, 작업, 마이크로태스크의 실행 규칙(영문)
- [MDN · 마이크로태스크 가이드 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide) — 두 큐의 차이와 주의할 점(영문)
- [web.dev · 긴 작업 최적화하기 (영문)](https://web.dev/articles/optimize-long-tasks) — 화면이 멈추지 않게 계산을 나누는 방법(영문)

<a id="lesson-promises-async-await"></a>

### 2. Promise와 async/await

핵심 · 50분 · [본문 원본](../../src/content/modules/async-network/promises-async-await.ts) · [실습 원본](../../src/content/modules/async-network/labs/promises-async-await.ts)

**학습 목표:** Promise의 세 상태를 구별하고, async 함수와 await로 실행 순서와 오류를 처리하며, 서로 관계없는 작업은 함께 시작해 전체 시간을 줄인다.

**쓰이는 곳:** 화면 하나를 표시하려고 서버에서 자료 여섯 가지를 받을 때가 있다. 하나를 받은 뒤 다음 것을 요청하면 2초가 걸리지만, 여섯 가지를 함께 요청하면 0.4초에 끝날 수 있다. 반대로 앞의 결과가 있어야 보낼 수 있는 요청을 먼저 보내면 잘못된 결과를 받는다. 그래서 무엇을 기다리고 무엇을 함께 시작할지 코드로 정해야 한다.

**본문 절:** 결과가 나중에 준비되는 작업 · async 함수와 await · 순차 실행과 동시 실행 · 여러 Promise를 함께 기다리는 메서드 · 배열의 항목마다 await 쓰기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 2

**실습**

- `ex1` 네 가지 자료를 함께 요청하기 (JavaScript)
- `ex2` 동시에 진행하는 작업의 수 제한하기 (JavaScript)

**브라우저 실험 · 요청 여섯 개를 보내는 네 가지 방법**

1. 응답 시간을 "시간이 비슷함"으로 두고 "차례로 await"를 선택합니다. 여섯 요청의 시간을 더해 전체 시간을 구하고 그림과 비교합니다.
2. "Promise.all"을 선택하고, 전체 시간이 여섯 요청 가운데 어느 요청의 시간과 같은지 확인합니다.
3. 응답 시간을 "하나만 느림"으로 바꿉니다. "한 번에 2개"와 "한 번에 3개"의 전체 시간이 얼마나 줄어드는지 비교합니다.

**서술형**

- `d1` 화면을 열 때 서버에서 네 가지 자료를 받는다. 사용자는 200밀리초, 사용자의 팀은 300밀리초, 공지는 400밀리초, 날씨는 500밀리초가 걸린다. 팀은 사용자의 `teamId`가 있어야 요청할 수 있고, 날씨는 실패해도 나머지를 표시해야 한다. 가장 빨리 끝나도록 요청을 시작하는 순서를 정하고, 전체 시간을 구하고, 날씨 요청이 실패할 때의 처리 방법을 설명하라.

**참고 자료**

- [MDN · Promise 사용하기](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Using_promises) — `then`을 이어 쓰는 방법과 오류 처리
- [MDN · async function](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Statements/async_function) — `await`의 동작과 async 함수가 반환하는 값
- [MDN · Promise.all()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Promise/all) — 여러 Promise를 함께 기다리는 방법과 거부될 때의 규칙

<a id="lesson-http-json-api"></a>

### 3. HTTP 요청과 JSON

핵심 · 45분 · [본문 원본](../../src/content/modules/async-network/http-json-api.ts) · [실습 원본](../../src/content/modules/async-network/labs/http-json-api.ts)

**학습 목표:** 하려는 작업에 맞는 메서드를 선택해 서버에 요청을 보내고, 상태 코드로 성공 여부를 확인한 뒤, 응답의 JSON 데이터를 읽는다.

**쓰이는 곳:** 주문 버튼을 두 번 눌렀더니 같은 주문이 두 개 접수되었다. 반면 상품 목록은 몇 번을 다시 열어도 아무것도 바뀌지 않는다. 페이지가 서버에 보내는 요청에는 종류가 있고, 여러 번 보내도 안전한지는 종류에 따라 다르다. 이 차이를 모르면 주문이 중복되거나, 실패한 요청을 성공으로 처리하는 페이지를 만들 수 있다.

**본문 절:** 요청과 응답의 구성 · 메서드: 요청의 종류 · 상태 코드: 처리한 결과 · fetch로 요청 보내기 · 주소에 값 넣기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 할 일 서버에 요청을 보내는 함수 (JavaScript)
- `ex2` 검색 조건을 주소로 바꾸고 다시 읽기 (JavaScript)

**서술형**

- `d1` 온라인 상점의 페이지가 주문을 추가하는 요청 `POST /api/orders`를 보냈는데 10초 동안 응답이 없다. 페이지가 같은 요청을 자동으로 다시 보내면 어떤 문제가 생길 수 있는지 이유와 함께 쓰고, 같은 주문이 두 번 추가되지 않게 하는 방법을 두 가지 설명하라.

**참고 자료**

- [MDN · HTTP 요청 메서드](https://developer.mozilla.org/ko/docs/Web/HTTP/Reference/Methods) — 메서드의 뜻과 멱등성 여부
- [MDN · HTTP 상태 코드](https://developer.mozilla.org/ko/docs/Web/HTTP/Reference/Status) — 상태 코드마다의 뜻
- [MDN · Fetch 사용하기](https://developer.mozilla.org/ko/docs/Web/API/Fetch_API/Using_Fetch) — 요청 옵션을 지정하고 응답을 읽는 방법

<a id="lesson-fetch-loading-errors"></a>

### 4. 불러오는 중과 실패를 보여 주는 화면

핵심 · 40분 · [본문 원본](../../src/content/modules/async-network/fetch-loading-errors.ts) · [실습 원본](../../src/content/modules/async-network/labs/fetch-loading-errors.ts)

**학습 목표:** 요청의 진행과 결과에 따라 불러오는 중, 성공, 비어 있음, 실패의 네 가지 화면을 표시하고, 실패한 뒤에도 사용자가 다시 시도할 수 있게 만든다.

**쓰이는 곳:** 지하철에서 인터넷 연결이 끊겼을 때 어떤 앱은 빈 화면만 계속 표시하고, 어떤 앱은 안내 문장과 "다시 시도" 버튼을 표시한다. 빈 화면만 나오는 앱은 데이터를 받는 데 성공한 경우의 화면만 만든 것이다. 사용자는 기다려야 하는지, 다시 시도해야 하는지 알 수 없다.

**본문 절:** 화면에 표시할 네 가지 상태 · 실패의 세 종류 · 데이터를 보내는 화면 · 화면을 먼저 바꾸고 실패하면 되돌리기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 네 가지 상태를 표시하는 할 일 목록 (JavaScript)
- `ex2` 여러 번 눌러도 한 번만 저장하는 폼 (JavaScript)

**서술형**

- `d1` 댓글을 작성하는 화면에서 "등록" 버튼을 누르면 아무 변화가 없다가 3초 뒤에 댓글이 나타난다. 요청이 실패해도 안내는 표시되지 않는다. 사용자가 겪을 문제를 두 가지 쓰고, 화면을 어떻게 바꿀지 요청을 보내는 동안, 성공한 경우, 실패한 경우로 나누어 설명하라.

**참고 자료**

- [MDN · Response.ok (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok) — `ok`가 참이 되는 상태 코드의 범위(영문)
- [MDN · ARIA live 영역 (영문)](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions) — 바뀐 내용을 스크린 리더가 읽게 하는 방법(영문)
- [web.dev · 오프라인 사용자 경험 고려사항 (영문)](https://web.dev/articles/offline-ux-design-guidelines) — 연결이 끊겼을 때 화면에 표시할 내용(영문)

## 보충 레슨

<a id="lesson-request-control"></a>

### 5. 요청 줄이기, 취소하기, 다시 보내기

보충 · 40분 · [본문 원본](../../src/content/modules/async-network/request-control.ts) · [실습 원본](../../src/content/modules/async-network/labs/request-control.ts)

**학습 목표:** 입력이 멈춘 뒤 한 번만 요청을 보내고(디바운스), 필요 없어진 요청을 취소하며, 다시 보낼 실패를 구분해 간격을 늘려 가며 다시 보내는 코드를 작성한다.

**쓰이는 곳:** 검색 칸에 "가위"를 입력했는데 앞서 입력한 "가"의 결과가 화면에 남을 때가 있다. 먼저 보낸 요청의 응답이 나중에 도착했기 때문이다. 개발할 때는 서버가 같은 컴퓨터에 있어 응답이 빠르므로 이 문제가 잘 드러나지 않는다. 입력할 때마다 요청을 보내거나 실패한 요청을 곧바로 반복해서 보내면 서버가 처리할 요청도 크게 늘어난다.

**본문 절:** 응답은 보낸 순서대로 도착하지 않는다 · 필요 없어진 요청 취소하기 · 디바운스: 입력이 멈춘 뒤 한 번만 실행하기 · 실패한 요청 다시 보내기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 마지막 검색어의 결과만 남기기 (JavaScript)
- `ex2` 간격을 늘려 다시 보내기 (JavaScript)

**서술형**

- `d1` 지도를 움직일 때마다 화면에 보이는 지역의 가게 목록을 서버에 요청하는 지도 화면이 있다. 사용자가 마우스로 지도를 2초 동안 끌면 `move` 이벤트가 120번 발생한다. 디바운스, 요청 취소, 다시 보내기를 각각 어느 때에 쓰고 어떤 문제를 해결하는지 설명하라.

**참고 자료**

- [MDN · AbortController](https://developer.mozilla.org/ko/docs/Web/API/AbortController) — 요청을 취소하는 방법
- [MDN · AbortSignal: timeout() (영문)](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static) — 요청의 시간 제한을 지정하는 방법(영문)
- [MDN · Retry-After (영문)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After) — 다시 보내기 전에 기다릴 시간을 알려 주는 응답 헤더(영문)

## 백지 복습

1. `setTimeout(…, 0)`과 `Promise.resolve().then(…)`으로 콜백을 하나씩 예약했을 때, 두 콜백이 실행되는 순서와 그 이유를 쓰라.
2. `Promise.all`과 `Promise.allSettled`를 각각 어떤 경우에 쓰는지 예를 들어 설명하라.
3. `fetch`는 서버가 404(요청한 자료가 없음)로 응답해도 오류를 발생시키지 않는다. 이 때문에 추가로 작성해야 하는 코드를 쓰라.
4. HTTP 메서드 GET·POST·PATCH·DELETE를 각각 언제 쓰는지 쓰고, 다시 보내도 안전한 것과 그렇지 않은 것을 구분하라.
5. 검색창에서 먼저 보낸 요청의 응답이 늦게 도착해 새 검색 결과를 덮어쓰는 문제를 설명하고, 이를 막는 방법을 두 가지 쓰라.
