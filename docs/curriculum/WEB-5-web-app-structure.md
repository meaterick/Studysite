<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# WEB-5 앱 만들기

[전체 목차](README.md) · 트랙 WEB 웹 개발 · [모듈 원본](../../src/content/modules/web-app-structure/index.ts)

상태를 한곳에 모으고 화면을 부품으로 나누어, 기능이 늘어나도 고치기 쉬운 앱을 만든다.

## 목표 문제

기능을 하나 넣을 때마다 다른 곳이 망가진다. "남은 일 3개"인데 목록에는 두 개만 보이고, 지난번에 고친 버그가 돌아온다. 상태와 화면을 나누고, 계산을 순수 함수로 떼어 내고, 규칙의 경계를 테스트로 지켜 고치기 쉬운 앱으로 바꾼다.

## 학습 목표

- 상태에 둘 것과 계산할 것을 나누고, 상태에서 화면 전체를 그린다.
- 시각·저장소·화면에 기대는 코드를 계산과 떼어 순수 함수로 만든다.
- 화면을 컴포넌트로 나누고 자료는 아래로, 이벤트는 위로 전달한다.
- 규칙의 경계를 골라 틀린 구현을 찾아내는 테스트를 쓴다.

## 완료 점검

상태 하나로 목록·필터·합계가 언제나 맞는 화면을 만들고, 틀린 구현 다섯 개를 모두 찾아내는 테스트를 써서 실습 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [상태와 화면 그리기](#lesson-state-driven-render) | 핵심 | 35분 | — |
| 2 | [순수 함수와 모듈](#lesson-pure-functions-modules) | 핵심 | 30분 | — |
| 3 | [화면을 컴포넌트로 나누기](#lesson-ui-components) | 핵심 | 30분 | — |
| 4 | [테스트 작성하기](#lesson-web-unit-tests) | 핵심 | 35분 | — |
| 5 | [리듀서와 실행 취소](#lesson-reducer-undo) | 보충 | 30분 | — |
| 6 | [주소로 화면 나누기](#lesson-client-routing) | 보충 | 30분 | — |
| 7 | [목록 비교와 key](#lesson-list-keys-diffing) | 심화 | 25분 | — |

## 핵심 레슨

<a id="lesson-state-driven-render"></a>

### 1. 상태와 화면 그리기

핵심 · 35분 · [본문 원본](../../src/content/modules/web-app-structure/state-driven-render.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/state-driven-render.ts)

**학습 목표:** 화면에 필요한 최소한의 값을 상태 하나에 모으고, 나머지는 상태에서 계산해 그린다.

**쓰이는 곳:** "남은 일 3개"라고 적혀 있는데 목록에는 두 개만 보인다. 같은 사실을 두 곳에 따로 적어 두고 한쪽만 고쳤기 때문이다.

**본문 절:** 고칠 곳이 늘어날 때 생기는 일 · 상태를 하나로, 그리는 함수를 하나로 · 상태에 넣을 것과 계산할 것 · 상태를 바꾸는 길을 하나로

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 필터가 있는 할 일 목록 (JavaScript)
- `ex2` 상태에서 화면에 쓸 값 계산하기 (JavaScript)

**서술형**

- `d1` 장바구니 화면의 상태를 `{ items, totalPrice, itemCount, isEmpty, selectedItem, couponCode }`로 정했다. 상태에 남길 것과 뺄 것을 나누고 까닭을 쓰라.

**참고 자료**

- [React · 상태 구조 선택하기](https://ko.react.dev/learn/choosing-the-state-structure) — 겹치거나 모순되는 상태를 피하는 원칙. React를 쓰지 않아도 그대로 맞는다
- [React · State를 사용해 Input 다루기](https://ko.react.dev/learn/reacting-to-input-with-state) — 화면의 상태를 먼저 나열하는 방법

<a id="lesson-pure-functions-modules"></a>

### 2. 순수 함수와 모듈

핵심 · 30분 · [본문 원본](../../src/content/modules/web-app-structure/pure-functions-modules.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/pure-functions-modules.ts)

**학습 목표:** 계산하는 코드를 시각·저장소·화면과 떼어 순수 함수로 만들고, 파일마다 공개할 것만 내보낸다.

**쓰이는 곳:** "마감이 지났는지"를 확인하려고 컴퓨터의 날짜를 바꾸어 가며 시험하는 일이 생긴다. 함수가 지금 시각을 스스로 읽기 때문이다.

**본문 절:** 순수 함수 · 바깥과 닿는 일은 가장자리로 · 파일을 나누는 모듈 · 무엇을 기준으로 나누는가

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 순수하지 않은 함수 고치기 (JavaScript)
- `ex2` 상태를 맡는 저장소 만들기 (JavaScript)

**서술형**

- `d1` 함수 `function badge(todo) { return todo.due < Date.now() ? "지남" : localStorage.getItem("lang") === "en" ? "Due" : "예정"; }`를 시험하려면 무엇을 준비해야 하는지 쓰고, 시험하기 쉽게 고친 코드를 쓰라.

**참고 자료**

- [MDN · JavaScript 모듈](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Modules) — export와 import의 모든 형태
- [React · 컴포넌트를 순수하게 유지하기](https://ko.react.dev/learn/keeping-components-pure) — 순수 함수가 화면을 그리는 데 왜 필요한지

<a id="lesson-ui-components"></a>

### 3. 화면을 컴포넌트로 나누기

핵심 · 30분 · [본문 원본](../../src/content/modules/web-app-structure/ui-components.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/ui-components.ts)

**학습 목표:** 화면을 자료와 함수를 받아 요소를 돌려주는 부품으로 나누고, 자료는 아래로 이벤트는 위로 전달한다.

**쓰이는 곳:** 상품 카드가 첫 화면, 검색 결과, 추천 목록에 나온다. 세 곳에 복사해 두면 할인 표시 하나를 넣을 때 세 번 고치고 한 번은 빠뜨린다.

**본문 절:** 컴포넌트는 함수다 · 자료는 아래로, 이벤트는 위로 · 상태를 어디에 두는가 · 언제 나누는가

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 요소를 만드는 함수 h (JavaScript)
- `ex2` 상품 카드와 장바구니 (JavaScript)

**서술형**

- `d1` 별점을 매기는 부품 `Rating`을 만든다. 상품 후기를 쓸 때는 누를 수 있고, 목록에서는 보여 주기만 한다. 이 부품이 받을 속성을 정하고, 고른 별점의 상태를 어디에 둘지 설명하라.

**참고 자료**

- [React · 컴포넌트에 props 전달하기](https://ko.react.dev/learn/passing-props-to-a-component) — 자료를 아래로 넘기는 방법
- [React · 컴포넌트 간 State 공유하기](https://ko.react.dev/learn/sharing-state-between-components) — 상태를 부모로 올리는 과정

<a id="lesson-web-unit-tests"></a>

### 4. 테스트 작성하기

핵심 · 35분 · [본문 원본](../../src/content/modules/web-app-structure/web-unit-tests.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/web-unit-tests.ts)

**학습 목표:** 규칙의 경계를 골라 테스트를 쓰고, 틀린 구현을 넣었을 때 실패하는지로 테스트를 점검한다.

**쓰이는 곳:** 배송비 규칙을 고쳤더니 섬 지역의 추가 요금이 사라졌다. 고친 사람은 자기가 고친 경우만 확인했다. 테스트는 전에 맞던 것이 지금도 맞는지 몇 초 만에 모두 확인한다.

**본문 절:** 테스트는 예와 기대한 값이다 · 어떤 값을 고르는가 · 테스트를 시험하기 · 무엇을 시험하는가 · 도구

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 틀린 코드를 찾아내는 예 고르기 (JavaScript)
- `ex2` 작은 테스트 도구 만들기 (JavaScript)

**서술형**

- `d1` 비밀번호 규칙은 "8자 이상 20자 이하, 숫자를 하나 이상 포함"이다. 테스트할 값을 여섯 개 고르고, 각각 어떤 잘못을 찾기 위한 것인지 쓰라.

**참고 자료**

- [Vitest · 시작하기 (영문)](https://vitest.dev/guide/) — 실제 프로젝트에서 테스트를 실행하는 도구(영문)
- [Testing Library · Guiding Principles (영문)](https://testing-library.com/docs/guiding-principles/) — 사용자가 보는 것으로 확인한다는 원칙(영문)
- [Playwright · Writing tests (영문)](https://playwright.dev/docs/writing-tests) — 브라우저를 띄워 확인하는 테스트(영문)

## 보충 레슨

<a id="lesson-reducer-undo"></a>

### 5. 리듀서와 실행 취소

보충 · 30분 · [본문 원본](../../src/content/modules/web-app-structure/reducer-undo.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/reducer-undo.ts)

**학습 목표:** 상태의 변화를 동작을 받는 순수 함수 하나로 모으고, 지난 상태를 보관해 실행 취소와 다시 실행을 만든다.

**쓰이는 곳:** 할 일을 잘못 지웠을 때 되돌릴 수 있으면 지울 때마다 확인 창을 띄우지 않아도 된다. 상태를 새 값으로 바꾸어 왔다면 되돌리기는 이전 값을 꺼내는 일이다.

**본문 절:** 동작을 자료로 적는다 · 실행 취소 · 무엇을 되돌리는가

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 장바구니 리듀서 (JavaScript)
- `ex2` 어떤 리듀서에도 붙는 실행 취소 (JavaScript)

**서술형**

- `d1` 리듀서 안에서 `id: Date.now()`로 새 할 일의 id를 만들었다. 동작의 기록을 다시 실행해 버그를 재현하려 할 때 생기는 문제를 설명하고 고치는 방법을 쓰라.

**참고 자료**

- [React · state 로직을 리듀서로 작성하기](https://ko.react.dev/learn/extracting-state-logic-into-a-reducer) — setState에서 리듀서로 옮기는 과정
- [Redux · Implementing Undo History (영문)](https://redux.js.org/usage/implementing-undo-history) — past, present, future로 되돌리기(영문)

<a id="lesson-client-routing"></a>

### 6. 주소로 화면 나누기

보충 · 30분 · [본문 원본](../../src/content/modules/web-app-structure/client-routing.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/client-routing.ts)

**학습 목표:** 주소에서 보여 줄 화면을 정하고, 뒤로 가기·새로 고침·링크 복사가 모두 되는 앱을 만든다.

**쓰이는 곳:** 상품을 보다가 뒤로 가기를 눌렀더니 앱이 통째로 닫힌다. 화면은 바뀌었는데 주소가 그대로여서 브라우저가 알지 못했기 때문이다.

**본문 절:** 주소는 상태다 · 두 가지 방법 · 주소를 풀이하기 · 사용자가 알아차리게

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 주소와 맞는 화면 찾기 (JavaScript)
- `ex2` 주소에 따라 바뀌는 상품 화면 (JavaScript)

**서술형**

- `d1` 지도 앱에서 다음 상태를 주소에 넣을 것과 넣지 않을 것으로 나누고 까닭을 쓰라: 지도의 가운데 좌표, 확대 정도, 고른 가게, 검색 칸에 쓰다 만 글, 펼쳐 둔 필터 상자, 적용한 필터.

**참고 자료**

- [MDN · History API로 작업하기](https://developer.mozilla.org/ko/docs/Web/API/History_API/Working_with_the_History_API) — pushState와 popstate
- [MDN · Window: hashchange 이벤트 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Window/hashchange_event) — 해시가 바뀔 때의 이벤트(영문)

## 심화 레슨

<a id="lesson-list-keys-diffing"></a>

### 7. 목록 비교와 key

심화 · 25분 · [본문 원본](../../src/content/modules/web-app-structure/list-keys-diffing.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/list-keys-diffing.ts)

**학습 목표:** 앞뒤의 목록을 key로 비교해 바뀐 요소만 고치고, 순서를 key로 쓸 때 생기는 문제를 설명한다.

**쓰이는 곳:** 목록 맨 앞에 항목을 넣었더니 입력하던 글이 옆 줄로 옮겨 가 있다. React에서 "key를 넣으십시오"라는 경고를 무시했을 때 생기는 일이다.

**본문 절:** 통째로 바꾸면 잃는 것 · 같은 자리끼리, 또는 key가 같은 것끼리 · key로 쓸 것 · 비교하는 순서 · 도구를 쓸 때

**구성:** 확인 문제 3 · 출력 예측 1 · 서술형 1 · 실습 1 · 그림 2

**실습**

- `ex1` key로 비교해 고치는 목록 (JavaScript)

**브라우저 실험 · 바뀐 요소의 수를 두 방법으로 세기**

1. "맨 뒤에 추가"를 고르고 두 방법의 결과를 비교합니다.
2. "맨 앞에 추가"로 바꾸기 전에, 같은 자리끼리 비교하면 몇 줄의 글을 고칠지 예상하십시오.
3. "첫 항목 삭제"와 "마지막을 맨 앞으로"에서 줄마다 적힌 메모가 누구의 것이 되는지 확인합니다.

**서술형**

- `d1` 채팅 화면에서 메시지의 key로 index를 썼다. 새 메시지는 언제나 끝에 붙어 문제가 없었는데, 위로 스크롤하면 이전 메시지를 앞에 불러오는 기능을 넣은 뒤 재생 중이던 음성 메시지가 멈추거나 다른 메시지로 옮겨 간다. 까닭과 고치는 방법을 쓰라.

**참고 자료**

- [React · 리스트 렌더링](https://ko.react.dev/learn/rendering-lists) — key의 규칙과 index를 쓰면 안 되는 경우
- [React · State를 보존하고 초기화하기](https://ko.react.dev/learn/preserving-and-resetting-state) — key를 바꾸어 상태를 처음으로 되돌리는 방법
- [MDN · Node: insertBefore() (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Node/insertBefore) — 문서에 있는 요소를 옮기는 동작(영문)

## 백지 복습

1. 장바구니 화면에서 상태에 둘 것과 계산할 것을 나누고 까닭을 쓰라.
2. 이벤트, 상태, 화면이 이어지는 방향을 그림으로 그리고, 화면에서 값을 읽으면 안 되는 까닭을 쓰라.
3. 순수 함수의 두 조건을 쓰고, 지금 시각에 기대는 함수를 고치는 방법을 쓰라.
4. 컴포넌트가 버튼을 눌렀을 때 상태를 직접 바꾸지 않고 하는 일을 쓰라.
5. "5만 원 이상 무료 배송, 섬 지역은 추가 요금"을 시험할 값을 다섯 개 고르고 까닭을 쓰라.
