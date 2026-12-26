<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# WEB-4 웹 보안

[전체 목차](README.md) · 트랙 WEB 웹 개발 · [모듈 원본](../../src/content/modules/web-security/index.ts)

사용자가 작성한 텍스트나 다른 사이트에서 보낸 요청을 이용한 공격이 이루어지는 과정을 배우고, 화면과 서버에서 공격을 차단하는 코드를 작성한다.

## 목표 문제

게시판의 댓글을 읽었을 뿐인데, 읽은 사람의 브라우저에서 공격자가 작성한 코드가 실행된다. 이벤트 페이지의 버튼을 눌렀더니, 로그인해 둔 다른 사이트의 비밀번호가 바뀐다. 두 공격은 모두 댓글 표시와 로그인 유지라는 정상적인 기능을 악용한다.

이 모듈에서는 두 공격이 이루어지는 과정을 단계별로 확인한다. 그다음 어느 단계에서 무엇을 검사해야 공격을 차단할 수 있는지 정하고, 화면과 서버의 코드에 적용한다.

## 학습 목표

- 사용자가 작성한 텍스트가 코드로 실행되는 위치를 찾고, 위치에 맞는 방법으로 안전하게 표시한다.
- 세션 쿠키(로그인한 사용자를 구분하려고 브라우저가 저장하는 값)의 속성과 유효 기간을 정하고, 로그인·로그아웃할 때 서버가 할 일을 설명한다.
- 두 주소의 출처(프로토콜, 도메인, 포트)가 같은지 판정한다. CORS(다른 출처의 응답을 읽도록 서버가 허용하는 규칙) 오류의 원인을 응답 헤더에서 찾는다.
- 데이터를 바꾸는 요청마다 요청의 출처와 사용자의 권한을 확인하고, 전달받은 값 가운데 허용한 항목만 저장한다.

## 완료 점검

HTML 태그나 위험한 주소가 포함된 댓글을 안전하게 표시했다. 다른 출처에서 보낸 요청과 다른 사용자의 자료를 조회하는 요청을 거절하는 서버 함수를 만들었고, 실습의 채점 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [악성 스크립트 막기(XSS)](#lesson-xss-escaping) | 핵심 | 40분 | — |
| 2 | [쿠키와 로그인](#lesson-cookies-sessions) | 핵심 | 35분 | — |
| 3 | [출처와 CORS](#lesson-same-origin-cors) | 핵심 | 45분 | — |
| 4 | [요청 위조 막기(CSRF)와 권한 확인](#lesson-csrf-safe-requests) | 핵심 | 45분 | — |
| 5 | [보안 헤더와 CSP](#lesson-content-security-policy) | 보충 | 25분 | — |

## 핵심 레슨

<a id="lesson-xss-escaping"></a>

### 1. 악성 스크립트 막기(XSS)

핵심 · 40분 · [본문 원본](../../src/content/modules/web-security/xss-escaping.ts) · [실습 원본](../../src/content/modules/web-security/labs/xss-escaping.ts)

**학습 목표:** 사용자가 입력한 문자열이 코드로 실행되는 위치를 찾아내고, 문자열을 넣는 위치에 맞는 방법으로 안전하게 표시한다.

**쓰이는 곳:** 게시판이나 쇼핑몰은 한 사용자가 입력한 댓글을 다른 사용자의 화면에 표시한다. 댓글에 문장 대신 프로그램 코드를 입력하면, 그 댓글을 읽는 모든 사람의 브라우저에서 코드가 실행될 수 있다. 2005년 소셜 네트워크 서비스 마이스페이스에서는 이 방법으로 하루 만에 백만 개가 넘는 프로필이 바뀌었다. 이런 사고를 막으려면 입력받은 문자열을 화면에 표시하는 방법을 알아야 한다.

**본문 절:** 입력한 문자열이 코드로 실행되는 문제 · 이스케이프 · 넣는 위치마다 방법이 다르다 · 위험한 문자열이 들어오는 경로 · 피해를 줄이는 추가 조치

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 자동으로 이스케이프하는 템플릿 (JavaScript)
- `ex2` 댓글 화면의 XSS 막기 (JavaScript)

**서술형**

- `d1` 검색 사이트가 검색어를 결과 화면의 제목에 표시한다. `query`에는 주소의 `?q=` 뒤에 있는 검색어가, `results`에는 결과를 표시할 요소가 들어 있다. 코드는 `results.innerHTML = "<h2>'" + query + "' 검색 결과</h2>"`이다. 공격자가 이 코드를 이용해 다른 사용자의 브라우저에서 스크립트를 실행하는 과정을 순서대로 쓰고, 안전하게 고친 코드를 쓰라.

**참고 자료**

- [OWASP · Cross Site Scripting Prevention (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) — 문자열을 넣는 위치마다 다른 방법을 정리한 문서(영문)
- [MDN · Cross-site scripting (영문)](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS) — XSS 공격의 종류와 막는 방법(영문)
- [DOMPurify (영문)](https://github.com/cure53/DOMPurify) — 허용한 태그만 남기는 정화 도구(영문)

<a id="lesson-cookies-sessions"></a>

### 2. 쿠키와 로그인

핵심 · 35분 · [본문 원본](../../src/content/modules/web-security/cookies-sessions.ts) · [실습 원본](../../src/content/modules/web-security/labs/cookies-sessions.ts)

**학습 목표:** 쿠키와 세션으로 로그인 상태를 유지하는 과정을 단계별로 설명하고, 쿠키의 속성과 세션의 만료 조건을 정한다.

**쓰이는 곳:** 웹 서버는 요청을 하나씩 따로 처리하며, 앞의 요청을 누가 보냈는지 기억하지 않는다. 그런데도 쇼핑몰에 한 번 로그인하면 다음 화면에서도 로그인 상태가 유지된다. 브라우저가 요청마다 사용자를 확인할 수 있는 값을 함께 보내기 때문이다. 이 값이 유출되면 다른 사람이 비밀번호 없이 그 계정을 사용할 수 있으므로, 안전하게 저장하고 보내는 방법을 알아야 한다.

**본문 절:** 서버는 이전 요청을 기억하지 않는다 · 세션으로 로그인 상태를 유지한다 · 쿠키의 속성 · 세션을 관리하는 규칙 · 비밀번호를 저장하는 방법 · 토큰을 사용하는 방법

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2

**실습**

- `ex1` 쿠키 헤더를 읽고 만드는 함수 (JavaScript)
- `ex2` 세션을 관리하는 서버의 함수 (JavaScript)

**서술형**

- `d1` 어떤 사이트는 로그인에 성공하면 `Set-Cookie: userId=1042; Max-Age=31536000` 헤더를 보내고, 이후 요청에 든 `userId`로 사용자를 확인한다. `1042`는 가입한 순서대로 붙인 회원 번호이고, 31,536,000초는 1년이다. 이 쿠키의 위험한 점을 세 가지 쓰고, 고친 헤더를 쓰라.

**참고 자료**

- [MDN · HTTP 쿠키 사용하기](https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/Cookies) — Set-Cookie의 속성과 브라우저가 쿠키를 보내는 규칙
- [OWASP · Session Management (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) — 세션 번호의 길이, 만료 조건, 번호를 새로 만드는 시점(영문)
- [OWASP · Password Storage (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) — 비밀번호를 저장할 때 사용하는 해시 함수의 선택(영문)

<a id="lesson-same-origin-cors"></a>

### 3. 출처와 CORS

핵심 · 45분 · [본문 원본](../../src/content/modules/web-security/same-origin-cors.ts) · [실습 원본](../../src/content/modules/web-security/labs/same-origin-cors.ts)

**학습 목표:** 두 주소가 같은 출처인지 판정하고, 브라우저가 다른 출처의 응답을 제한하는 과정과 서버가 읽기를 허용하는 방법을 설명한다.

**쓰이는 곳:** 주소창에 입력하면 정상으로 표시되는 데이터를 JavaScript의 fetch로 요청하면 "blocked by CORS policy"라는 오류가 나기도 한다. 서버는 응답을 보냈지만 브라우저가 그 응답을 JavaScript 코드에 전달하지 않은 경우다. 이 규칙을 알아야 오류의 원인을 찾고, 서버를 안전하게 설정할 수 있다.

**본문 절:** 다른 사이트의 응답을 읽을 수 있을 때 생기는 문제 · 출처: 프로토콜, 도메인, 포트 · 제한하는 동작과 제한하지 않는 동작 · 서버가 읽기를 허용하는 방법: CORS · 사전 요청: 서버의 허용 여부를 먼저 확인하는 요청 · 쿠키를 함께 보내는 요청 · CORS 오류의 원인을 찾는 순서

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 서버가 응답할 CORS 헤더 정하기 (JavaScript)
- `ex2` 브라우저의 CORS 판정 구현하기 (JavaScript)

**브라우저 실험 · 요청과 서버의 응답에 따른 브라우저의 판정**

1. 처음 상태(다른 출처, GET, `Access-Control-Allow-Origin` 없음)에서 본 요청이 서버에 도착하는지, 스크립트가 응답을 읽을 수 있는지 각각 확인하십시오.
2. `Access-Control-Allow-Origin`을 `*`로 변경하고, 읽기 결과가 어떻게 달라지는지 확인하십시오.
3. 요청을 `DELETE`로 변경하고, 사전 요청에서 메서드가 허용되지 않을 때 본 요청이 전송되는지 확인하십시오.
4. ‘쿠키를 함께 보내는가’를 ‘예’로 변경한 뒤, 스크립트가 응답을 읽을 수 있을 때까지 서버의 헤더를 변경하십시오.

**서술형**

- `d1` CORS 오류를 해결하려고 서버의 응답에 `Access-Control-Allow-Origin: *`를 추가했다. 이 서버가 제공하는 데이터가 (가) 공개한 날씨 정보인 경우와 (나) 로그인한 사용자의 주문 내역인 경우로 나누어, 이 해결 방법이 적절한지와 그 이유를 쓰라.

**참고 자료**

- [MDN · 교차 출처 리소스 공유 (CORS)](https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/CORS) — 단순 요청과 사전 요청의 조건
- [MDN · 동일 출처 정책](https://developer.mozilla.org/ko/docs/Web/Security/Same-origin_policy) — 출처의 정의와 허용되는 접근

<a id="lesson-csrf-safe-requests"></a>

### 4. 요청 위조 막기(CSRF)와 권한 확인

핵심 · 45분 · [본문 원본](../../src/content/modules/web-security/csrf-safe-requests.ts) · [실습 원본](../../src/content/modules/web-security/labs/csrf-safe-requests.ts)

**학습 목표:** 다른 사이트에서 시작된 요청에 로그인 쿠키가 포함되는 과정을 설명하고, 서버에서 요청의 출처와 사용자의 권한을 확인해 허용할 수 없는 요청을 거절한다.

**쓰이는 곳:** 쇼핑몰에 로그인한 채로 다른 사이트의 이벤트 버튼을 눌렀을 뿐인데 쇼핑몰의 비밀번호가 바뀔 수 있다. 사용자는 비밀번호를 바꿀 생각이 없었지만, 쇼핑몰의 서버는 로그인한 사용자가 보낸 정상 요청으로 판정한다. 이런 사고를 막으려면 요청이 어느 사이트에서 시작되었는지, 그 사용자가 해도 되는 일인지를 서버가 확인해야 한다.

**본문 절:** 다른 사이트에서 시작된 요청에도 쿠키가 포함된다 · 방법 1: 쿠키에 `SameSite`를 지정한다 · 방법 2: 서버가 요청의 출처를 확인한다 · 로그인 여부와 권한은 따로 확인한다 · 거절할 때 사용하는 상태 코드

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 주문 요청의 출처와 권한 확인하기 (JavaScript)
- `ex2` 서버가 확인한 값만 주문에 저장하기 (JavaScript)

**브라우저 실험 · SameSite 값에 따라 쿠키가 포함되는 요청**

1. `Lax`에서 "다른 사이트의 폼 POST"와 "다른 사이트의 링크"를 비교합니다. 어느 요청에 쿠키가 포함되는지 확인합니다.
2. `Strict`로 바꿉니다. 다른 사이트의 링크를 눌러 이동한 사용자에게 로그인한 화면이 보일지 먼저 예상한 뒤 결과를 확인합니다.
3. `None`에서 `Secure`를 없애고 쿠키가 어떻게 되는지 확인합니다.

**서술형**

- `d1` 쇼핑몰의 서버가 `GET /orders/cancel?id=1042` 요청을 받으면 1042번 주문을 취소한다. 취소하기 전에는 로그인했는지만 확인한다. 이 방식의 문제를 두 가지 찾아, 각각 공격하는 방법과 고치는 방법을 쓰라.

**참고 자료**

- [OWASP · Cross-Site Request Forgery Prevention (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) — 출처 확인과 토큰(영문)
- [OWASP Top 10 · Broken Access Control (영문)](https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/) — 권한 확인이 빠진 사고의 유형(영문)
- [MDN · CSRF (영문)](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF) — 공격의 과정과 막는 방법(영문)

## 보충 레슨

<a id="lesson-content-security-policy"></a>

### 5. 보안 헤더와 CSP

보충 · 25분 · [본문 원본](../../src/content/modules/web-security/content-security-policy.ts) · [실습 원본](../../src/content/modules/web-security/labs/content-security-policy.ts)

**학습 목표:** 서버가 보낸 보안 정책을 읽어 어떤 스크립트가 실행되고 어떤 스크립트가 차단되는지 판정하고, 운영 중인 사이트에 정책을 적용하는 순서를 설명한다.

**쓰이는 곳:** 댓글에 섞여 들어온 공격자의 스크립트를 막으려면, 사용자가 입력한 내용을 표시하는 모든 곳에서 이스케이프해야 한다. 페이지가 많은 사이트에서는 한 곳을 빠뜨리기 쉽다. 실행해도 되는 스크립트를 서버가 브라우저에 미리 알려 두면, 빠뜨린 곳이 있어도 공격자의 스크립트가 실행되는 것을 막을 수 있다.

**본문 절:** 실행해도 되는 스크립트를 브라우저에 알린다 · 여러 지시어가 있는 정책을 읽는다 · HTML에 직접 쓴 스크립트는 따로 허용해야 한다 · 함께 사용하는 보안 헤더 · 운영 중인 사이트에 적용하는 순서 · 다른 사이트의 스크립트를 사용할 때

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 1

**실습**

- `ex1` CSP 정책을 읽고 스크립트의 실행 여부 판정하기 (JavaScript)

**서술형**

- `d1` 사이트에 CSP를 적용하자 콘솔에 차단 오류가 많이 표시되었다. 동료가 정책을 `script-src * 'unsafe-inline' 'unsafe-eval'`로 바꾸었더니 오류가 사라졌다. `'unsafe-eval'`은 문자열을 코드로 실행하는 함수 `eval`을 허용하는 값이다. 이 정책의 문제를 설명하고, CSP를 다시 적용하는 순서를 쓰라.

**참고 자료**

- [MDN · 콘텐츠 보안 정책 (CSP)](https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/CSP) — 지시어와 값의 뜻
- [OWASP · Content Security Policy (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html) — nonce를 쓰는 엄격한 정책의 예(영문)
- [MDN · HTTP Observatory (영문)](https://developer.mozilla.org/en-US/observatory) — 사이트의 보안 헤더를 검사하는 도구(영문)

## 백지 복습

1. XSS 공격이 이루어지는 과정을 순서대로 쓰고, 입력에서 `<script>` 태그만 지우는 방법으로는 공격을 막을 수 없는 이유를 쓰라.
2. 로그인에 사용하는 쿠키에 지정할 속성을 세 가지 쓰고, 각 속성이 막는 문제를 쓰라.
3. 출처를 이루는 세 가지를 쓰고, `https://a.example`과 출처가 다른 주소를 세 개 만들어 각각 무엇이 다른지 쓰라.
4. CORS를 허용하는 헤더로 응답하지 않는 다른 출처의 서버에 `fetch`로 GET 요청과 DELETE 요청을 각각 보냈다. 두 경우에 서버에 실제로 도착하는 요청이 무엇인지 쓰라.
5. 인증과 인가의 차이를 쓰고, 주문을 조회하는 API에서 다른 사용자의 주문이 조회되지 않게 하는 방법을 쓰라.

## 과제: 할 일 앱

저장 키 `web-todo-app` · 자기 점검 · [과제 원본](../../src/content/modules/web-security/assignment.ts)

할 일 앱은 해야 할 일을 목록에 추가하고, 끝낸 일을 표시하고, 필요 없는 일을 삭제하는 프로그램입니다. 지금까지 배운 HTML과 CSS, 상태와 이벤트, 입력한 텍스트를 안전하게 표시하는 방법을 함께 사용하여 만듭니다.

파일은 다섯 개이며, 다음 순서로 완성합니다.

1. **핵심 과제** `index.html`, `style.css`: 화면의 구조와 모양을 만듭니다.
2. **핵심 과제** `state.js`: 상태를 변경하는 규칙을 함수로 작성합니다.
3. **핵심 과제** `app.js`: 상태를 화면에 표시하고 이벤트를 처리합니다.
4. **추가 과제** `storage.js`: 새로고침해도 할 일이 남도록 저장하고, 앱의 설계를 설명합니다.

핵심 과제 세 개를 모두 완료하면 할 일을 추가하고, 끝낸 일로 표시하고, 삭제할 수 있습니다. 다섯 파일을 합쳐 실행한 화면은 이 설명의 바로 아래에 나타납니다.

### 요구사항

- 마우스 없이 키보드만으로 할 일을 추가하고, 끝낸 일로 표시하고, 삭제할 수 있다.
- 상태를 변경하는 규칙은 `reducer` 함수에만 있고, 화면은 항상 상태를 읽어 표시한다.
- 할 일에 HTML 태그를 입력하면 태그의 문자가 그대로 표시되고 코드로 실행되지 않는다.
- 화면의 너비가 320px이어도 내용이 옆으로 넘치지 않는다.
- 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| 화면의 구조와 모양 | 핵심 | 코드 `markup-html`, 코드 `markup-css` |
| 상태를 변경하는 규칙 | 핵심 | 코드 `state-code` |
| 화면 표시와 이벤트 처리 | 핵심 | 코드 `view-code` |
| 할 일을 저장하고 설계 설명하기 | 보충 | 코드 `storage-code`, 답안 `storage-answer`(최소 250자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| 화면의 구조와 모양 | 의미에 맞는 요소와 입력 칸의 `<label>`을 사용하고, 너비 320px의 화면과 긴 텍스트에서도 배치가 유지된다. |
| 상태를 변경하는 규칙 | 모든 액션을 순수 함수로 처리하고, 보기에 맞는 목록과 요약을 상태에서 계산한다. |
| 화면 표시와 이벤트 처리 | 화면이 항상 상태와 일치하고, 키보드만으로 모든 기능을 사용할 수 있으며, 입력한 텍스트가 코드로 실행되지 않는다. |
| 할 일의 저장 | 새로고침해도 할 일이 남고, 저장된 데이터가 JSON이 아니거나 형식이 달라도 앱이 실행된다. |
| 설계 설명 | 값을 상태에 저장하지 않고 계산한 이유, 태그의 실행을 막는 줄, 초점이 사라지는 이유와 고치는 방법을 자신의 코드를 근거로 구체적으로 작성한다. |

### 자동 테스트

- `markup`: 제목, 폼, 입력 칸의 label, 역할
- `markup`: 요소의 배치와 너비 320px 화면
- `state`: reducer: 추가, done 변경, 삭제, 보기 변경, 전체 바꾸기
- `state`: visibleTodos와 summaryText
- `view`: 할 일을 이어서 추가하기
- `view`: 끝낸 일로 바꾸기와 삭제하기
- `view`: 보기 바꾸기
- `view`: 입력한 텍스트를 그대로 표시하기
- `view`: 화면이 항상 상태와 일치하기
- `storage`: 새로고침해도 할 일이 남기
- `storage`: 형식이 잘못된 데이터가 있어도 실행되기

### 선택 심화 문제

- `ch1` 검색어와 일치하는 부분을 안전하게 강조하기
- `ch2` 먼저 변경하고 실패하면 되돌리기(낙관적 업데이트)
