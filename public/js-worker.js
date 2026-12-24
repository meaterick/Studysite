// 브라우저 Web Worker에서 콘솔용 JavaScript 실습을 실행하는 스크립트. 요청마다 워커를 새로 만들고 끝나면 버린다.
// 실행과 채점은 화면이 메시지로 보내는 코드(src/lib/jsHarness.ts)가 맡고, 여기서는 바깥으로 나가는 통로를 먼저 없앤다.
//
// 응답 헤더의 Content-Security-Policy(next.config.ts)가 네트워크 연결과 다른 스크립트 로드를 모두 막는다.
// 그래도 이 사이트의 저장소에 닿는 기능은 남으므로 이름을 지운다. 로그인 쿠키는 HttpOnly라 처음부터 읽을 수 없다.
"use strict";
{
  const post = self.postMessage.bind(self);
  const blocked = [
    "indexedDB", "caches", "cookieStore", "BroadcastChannel", "Worker", "SharedWorker", "importScripts", "postMessage", "close",
    "XMLHttpRequest", "WebSocket", "WebSocketStream", "WebTransport", "EventSource", "Notification",
  ];
  for (const name of blocked) {
    for (let owner = self; owner; owner = Object.getPrototypeOf(owner)) delete owner[name];
  }
  self.addEventListener(
    "message",
    ({ data }) => {
      // 간접 eval이라 전역 범위에서 실행된다. CSP는 이 워커에만 eval을 허용한다.
      const harness = (0, eval)(data.harness)({ post });
      harness[data.job.mode](data.job);
    },
    { once: true },
  );
}
