<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# WEB-4 웹 보안

[전체 목차](README.md) · 트랙 WEB 웹 개발 · [모듈 원본](../../src/content/modules/web-security/index.ts)

사용자가 쓴 글, 쿠키, 다른 출처의 요청에서 생기는 구멍을 이해하고 화면과 서버에서 막는다.

## 목표 문제

댓글 하나 때문에 읽은 사람의 화면에서 코드가 실행되고, 이벤트 버튼을 눌렀더니 다른 사이트의 비밀번호가 바뀐다. 공격은 정상적인 기능이 뜻하지 않게 쓰이면서 일어난다. 공격이 이루어지는 과정을 따라가며 어느 곳에서 막아야 하는지 정한다.

## 학습 목표

- 사용자가 쓴 글이 코드로 실행되는 자리를 찾고, 넣는 자리에 맞는 방법으로 보여 준다.
- 세션 쿠키의 속성과 기한을 정하고, 로그인·로그아웃할 때 서버가 할 일을 설명한다.
- 두 주소가 같은 출처인지 판정하고, CORS 오류의 원인을 응답 헤더에서 찾는다.
- 바꾸는 요청마다 출처와 권한을 확인하고, 받은 값에서 필요한 칸만 골라 저장한다.

## 완료 점검

태그와 위험한 주소가 든 댓글을 안전하게 보여 주고, 다른 출처의 요청과 남의 자료를 막는 서버 함수를 만들어 실습 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [악성 스크립트 막기(XSS)](#lesson-xss-escaping) | 핵심 | 35분 | — |
| 2 | [쿠키와 로그인](#lesson-cookies-sessions) | 핵심 | 30분 | — |
| 3 | [출처와 CORS](#lesson-same-origin-cors) | 핵심 | 45분 | — |
| 4 | [요청 위조 막기(CSRF)와 권한 확인](#lesson-csrf-safe-requests) | 핵심 | 40분 | — |
| 5 | [보안 헤더와 CSP](#lesson-content-security-policy) | 보충 | 20분 | — |

## 핵심 레슨

<a id="lesson-xss-escaping"></a>

### 1. 악성 스크립트 막기(XSS)

핵심 · 35분 · [본문 원본](../../src/content/modules/web-security/xss-escaping.ts) · [실습 원본](../../src/content/modules/web-security/labs/xss-escaping.ts)

**학습 목표:** 사용자가 쓴 글이 코드로 실행되는 자리를 찾아내고, 넣는 자리에 맞는 방법으로 안전하게 보여 준다.

**쓰이는 곳:** 댓글 하나에 적은 태그가 그 글을 읽는 모든 사람의 브라우저에서 실행된 사고가 실제로 있었다. 2005년 마이스페이스에서는 하루 만에 백만 명이 넘는 프로필이 바뀌었다.

**본문 절:** 글이 코드가 되는 순간 · 넣는 자리마다 방법이 다르다 · 어디에서 들어오는가 · 한 겹 더

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 저절로 이스케이프하는 템플릿 (JavaScript)
- `ex2` 댓글 화면의 구멍 막기 (JavaScript)

**서술형**

- `d1` 검색 결과 화면에 `results.innerHTML = "<h2>'" + query + "' 검색 결과</h2>"`라는 코드가 있다. `query`는 주소의 `?q=`에서 읽는다. 공격이 이루어지는 과정을 순서대로 쓰고, 고친 코드를 쓰라.

**참고 자료**

- [OWASP · Cross Site Scripting Prevention (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) — 자리마다 다른 방법을 모은 표(영문)
- [MDN · Cross-site scripting (영문)](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS) — 공격의 종류와 막는 방법(영문)
- [DOMPurify (영문)](https://github.com/cure53/DOMPurify) — 허용한 태그만 남기는 정화 도구(영문)

<a id="lesson-cookies-sessions"></a>

### 2. 쿠키와 로그인

핵심 · 30분 · [본문 원본](../../src/content/modules/web-security/cookies-sessions.ts) · [실습 원본](../../src/content/modules/web-security/labs/cookies-sessions.ts)

**학습 목표:** 세션 쿠키로 로그인 상태를 이어 가는 과정을 설명하고, 쿠키의 속성과 세션의 만료를 알맞게 정한다.

**쓰이는 곳:** HTTP는 요청마다 처음 보는 사람을 대한다. 방금 로그인한 사람인지 아는 방법이 쿠키다. 그래서 쿠키 하나를 훔치면 비밀번호 없이도 그 사람이 된다.

**본문 절:** 요청마다 처음 만난다 · 쿠키의 속성 · 세션을 다루는 규칙 · 토큰을 쓰는 방법

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2

**실습**

- `ex1` 쿠키 헤더 읽고 쓰기 (JavaScript)
- `ex2` 세션을 관리하는 서버 (JavaScript)

**서술형**

- `d1` 어떤 사이트가 로그인하면 `Set-Cookie: userId=1042; Max-Age=31536000`을 보낸다. 위험한 점을 세 가지 쓰고 고친 헤더를 쓰라.

**참고 자료**

- [MDN · HTTP 쿠키 사용하기](https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/Cookies) — Set-Cookie의 속성과 보내는 규칙
- [OWASP · Session Management (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) — 세션 id의 길이, 기한, 새로 만들 때(영문)
- [OWASP · Password Storage (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) — 비밀번호를 저장하는 해시의 선택(영문)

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
3. 요청을 `DELETE`로 변경하고, 사전 요청이 메서드를 허용하지 않을 때 본 요청이 전송되는지 확인하십시오.
4. ‘쿠키를 함께 보내는가’를 ‘예’로 변경한 뒤, 스크립트가 응답을 읽을 수 있을 때까지 서버의 헤더를 변경하십시오.

**서술형**

- `d1` CORS 오류를 해결하려고 서버의 응답에 `Access-Control-Allow-Origin: *`를 추가했다. 이 서버가 제공하는 데이터가 (가) 공개한 날씨 정보인 경우와 (나) 로그인한 사용자의 주문 내역인 경우로 나누어, 이 해결 방법이 적절한지와 그 이유를 쓰라.

**참고 자료**

- [MDN · 교차 출처 리소스 공유 (CORS)](https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/CORS) — 단순 요청과 사전 요청의 조건
- [MDN · 동일 출처 정책](https://developer.mozilla.org/ko/docs/Web/Security/Same-origin_policy) — 출처의 정의와 허용되는 접근

<a id="lesson-csrf-safe-requests"></a>

### 4. 요청 위조 막기(CSRF)와 권한 확인

핵심 · 40분 · [본문 원본](../../src/content/modules/web-security/csrf-safe-requests.ts) · [실습 원본](../../src/content/modules/web-security/labs/csrf-safe-requests.ts)

**학습 목표:** 다른 사이트가 사용자의 쿠키를 빌려 요청을 보내는 과정을 설명하고, 서버에서 출처와 권한을 확인해 막는다.

**쓰이는 곳:** 이벤트 페이지의 버튼을 눌렀을 뿐인데 로그인해 둔 다른 사이트에서 비밀번호가 바뀐다. 서버가 보기에는 로그인한 사용자가 보낸 요청이기 때문이다.

**본문 절:** 쿠키는 누가 시킨 요청인지 말해 주지 않는다 · 첫째 층: `SameSite` · 둘째 층: 출처 확인 · 셋째: 이 사람이 해도 되는 일인가 · 답할 때

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 주문 API의 문지기 (JavaScript)
- `ex2` 믿을 수 있는 값만 저장하기 (JavaScript)

**브라우저 실험 · SameSite에 따라 쿠키가 실리는 요청**

1. `Lax`에서 "다른 사이트의 폼 POST"와 "다른 사이트의 링크"를 비교합니다.
2. `Strict`로 바꾸고 링크로 들어온 사용자에게 어떤 화면이 보일지 예상하십시오.
3. `None`에서 `Secure`를 없애 봅니다.

**서술형**

- `d1` 쇼핑몰의 주문 취소가 `GET /orders/cancel?id=1042`로 만들어져 있고, 서버는 로그인했는지만 확인한다. 문제를 두 가지 찾아 각각 공격 방법과 고치는 방법을 쓰라.

**참고 자료**

- [OWASP · Cross-Site Request Forgery Prevention (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) — 출처 확인과 토큰(영문)
- [OWASP Top 10 · Broken Access Control (영문)](https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/) — 권한 확인이 빠진 사고의 유형(영문)
- [MDN · CSRF (영문)](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF) — 공격의 과정과 막는 방법(영문)

## 보충 레슨

<a id="lesson-content-security-policy"></a>

### 5. 보안 헤더와 CSP

보충 · 20분 · [본문 원본](../../src/content/modules/web-security/content-security-policy.ts) · [실습 원본](../../src/content/modules/web-security/labs/content-security-policy.ts)

**학습 목표:** 응답 헤더로 브라우저가 실행하고 불러올 것을 제한하고, 정책을 읽어 어떤 스크립트가 막히는지 판정한다.

**쓰이는 곳:** 이스케이프를 한 곳에서 빠뜨려도, 브라우저가 허락하지 않은 스크립트를 실행하지 않으면 사고로 이어지지 않는다.

**본문 절:** 브라우저에게 규칙을 알린다 · 직접 쓴 스크립트가 필요할 때 · 함께 쓰는 헤더 · 운영 중인 사이트에 넣기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 1

**실습**

- `ex1` 정책 읽고 스크립트 판정하기 (JavaScript)

**서술형**

- `d1` CSP를 넣었더니 콘솔에 오류가 쏟아져 동료가 `script-src * 'unsafe-inline' 'unsafe-eval'`로 바꾸어 조용하게 만들었다. 이 정책의 문제와 다시 도입하는 순서를 쓰라.

**참고 자료**

- [MDN · 콘텐츠 보안 정책 (CSP)](https://developer.mozilla.org/ko/docs/Web/HTTP/Guides/CSP) — 지시어와 값의 뜻
- [OWASP · Content Security Policy (영문)](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html) — nonce를 쓰는 엄격한 정책의 예(영문)
- [MDN · HTTP Observatory (영문)](https://developer.mozilla.org/en-US/observatory) — 사이트의 보안 헤더를 검사하는 도구(영문)

## 백지 복습

1. XSS가 이루어지는 과정을 순서대로 쓰고, script 태그만 지우는 방법이 부족한 까닭을 쓰라.
2. 로그인 쿠키에 적을 속성 세 가지와 각각이 막는 것을 쓰라.
3. 출처를 이루는 세 가지를 쓰고, https://a.example과 다른 출처인 주소를 세 개 만들어 보라.
4. 허락하는 헤더가 없는 다른 출처에 GET과 DELETE를 보냈을 때 서버에 도착하는 것이 무엇인지 쓰라.
5. 인증과 인가의 차이를 쓰고, 주문 조회 API에서 남의 주문이 보이지 않게 하는 방법을 쓰라.

## 과제: 할 일 앱

저장 키 `web-todo-app` · 자기 점검 · [과제 원본](../../src/content/modules/web-security/assignment.ts)

이 트랙에서 배운 HTML, CSS, 상태와 이벤트, 안전한 출력을 묶어 할 일 앱을 만듭니다. 파일은 다섯 개이고, 모든 파일을 합친 화면이 바로 아래에 나타납니다.

**핵심** 단계 세 개(화면의 뼈대, 상태의 규칙, 그리기와 이벤트)를 차례로 완료하면 쓸 수 있는 앱이 됩니다. **보충** 단계에서 새로 고쳐도 남게 저장하고 설계를 설명합니다.

### 요구사항

- 마우스 없이 키보드만으로 할 일을 추가하고, 끝내고, 지울 수 있다.
- 상태를 바꾸는 규칙은 `reducer` 하나에 있고, 화면은 언제나 상태에서 그린다.
- 할 일에 태그를 적으면 태그의 글자가 그대로 보이고 코드로 실행되지 않는다.
- 너비 320px에서도 옆으로 넘치지 않는다.
- 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| 화면의 뼈대와 모양 | 핵심 | 코드 `markup-html`, 코드 `markup-css` |
| 상태를 바꾸는 규칙 | 핵심 | 코드 `state-code` |
| 상태에서 그리고 이벤트로 바꾸기 | 핵심 | 코드 `view-code` |
| 저장하고 설계 설명하기 | 보충 | 코드 `storage-code`, 답안 `storage-answer`(최소 250자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| 화면의 뼈대와 모양 | 뜻에 맞는 요소와 이름표를 쓰고, 좁은 화면과 긴 글에서도 배치가 유지된다. |
| 상태의 규칙 | 모든 액션을 순수 함수로 처리하고, 보기와 요약을 상태에서 계산한다. |
| 그리기와 이벤트 | 화면이 언제나 상태와 같고, 키보드로 모든 일을 할 수 있으며, 적은 글이 코드로 실행되지 않는다. |
| 저장 | 새로 고쳐도 할 일이 남고, 깨지거나 모양이 다른 자료가 있어도 앱이 열린다. |
| 설계 설명 | 계산한 값의 까닭, 태그를 막은 자리, 초점이 사라지는 까닭과 고치는 방법을 자기 코드에 기대어 구체적으로 쓴다. |

### 자동 테스트

- `markup`: 제목, 폼, 이름표, 역할
- `markup`: 배치와 좁은 화면
- `state`: reducer: 추가, 끝냄, 삭제, 보기, 불러오기
- `state`: visibleTodos와 summaryText
- `view`: 추가하고 이어서 쓰기
- `view`: 끝내기와 지우기
- `view`: 보기 바꾸기
- `view`: 적은 글을 그대로 보여 주기
- `view`: 화면은 언제나 상태와 같다
- `storage`: 새로 고쳐도 남는다
- `storage`: 깨진 자료가 있어도 열린다

### 선택 심화 문제

- `ch1` 찾은 글자를 안전하게 강조하기
- `ch2` 먼저 바꾸고 실패하면 되돌리기
