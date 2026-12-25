<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# WEB-1 화면 다루기

[전체 목차](README.md) · 트랙 WEB 웹 개발 · [모듈 원본](../../src/content/modules/dom-events/index.ts)

이미 그려진 페이지를 스크립트로 바꾸고, 클릭·입력·키에 반응하는 목록과 폼을 만든다.

## 목표 문제

할 일 목록에서 처음부터 있던 항목은 지워지는데 새로 추가한 항목은 삭제 버튼이 듣지 않는다. 가입 폼은 무엇이 틀렸는지 알려 주지 않고, 새로 고치면 쓰던 글이 사라진다. 이벤트가 지나가는 길과 상태를 두는 곳을 정해 세 문제를 고친다.

## 학습 목표

- 선택자로 요소를 찾아 글, 속성, 클래스를 바꾸고 새 요소를 알맞은 자리에 넣는다.
- 이벤트에서 상태를 바꾸고, 상태에 맞게 화면을 고치는 함수를 하나로 모은다.
- 이벤트 위임으로 나중에 생긴 항목까지 처리한다.
- 폼의 값을 알맞은 자료형으로 읽고, 잘못된 칸과 고치는 방법을 알린다.

## 완료 점검

배열을 목록으로 그리고 이벤트 위임으로 완료와 삭제를 처리하며, 잘못된 칸을 알려 주는 폼을 만들어 실습 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [DOM에서 요소 찾기와 바꾸기](#lesson-dom-select-update) | 핵심 | 35분 | — |
| 2 | [이벤트 처리](#lesson-events-listeners) | 핵심 | 35분 | — |
| 3 | [목록 그리기와 이벤트 위임](#lesson-list-rendering-delegation) | 핵심 | 40분 | — |
| 4 | [폼 입력과 검증](#lesson-forms-validation) | 핵심 | 35분 | — |
| 5 | [브라우저 저장소](#lesson-browser-storage) | 보충 | 30분 | — |
| 6 | [키보드와 접근성](#lesson-keyboard-accessibility) | 보충 | 30분 | — |

## 핵심 레슨

<a id="lesson-dom-select-update"></a>

### 1. DOM에서 요소 찾기와 바꾸기

핵심 · 35분 · [본문 원본](../../src/content/modules/dom-events/dom-select-update.ts) · [실습 원본](../../src/content/modules/dom-events/labs/dom-select-update.ts)

**학습 목표:** 선택자로 요소를 찾아 글·속성·클래스를 바꾸고, 새 요소를 만들어 알맞은 자리에 넣는다.

**쓰이는 곳:** 좋아요 수, 장바구니의 숫자, 어두운 테마는 모두 이미 그려진 페이지의 일부만 바꾼 결과다. 페이지를 새로 받지 않고 바꾸는 창구가 DOM이다.

**본문 절:** DOM: 스크립트가 만지는 문서 · 찾기 · 바꾸기 · 만들어 넣기 · 화면에서 값을 읽지 않는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 품절 상품 표시하기 (JavaScript)
- `ex2` 후기 목록 만들어 넣기 (JavaScript)

**서술형**

- `d1` 상품 카드 100개에 할인가를 표시한다. 가격은 화면의 글 `"12,000원"`에서 읽을 수도 있고 `data-price="12000"`에서 읽을 수도 있다. 어느 쪽이 나은지 고르고, 다른 쪽에서 생길 수 있는 문제를 두 가지 쓰라.

**참고 자료**

- [MDN · DOM 스크립팅 소개 (영문)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/DOM_scripting) — 요소를 찾고 만들고 바꾸는 입문 글(영문)
- [MDN · Document: querySelector()](https://developer.mozilla.org/ko/docs/Web/API/Document/querySelector) — 찾는 순서와 결과
- [MDN · Element: closest()](https://developer.mozilla.org/ko/docs/Web/API/Element/closest) — 부모 쪽으로 찾기

<a id="lesson-events-listeners"></a>

### 2. 이벤트 처리

핵심 · 35분 · [본문 원본](../../src/content/modules/dom-events/events-listeners.ts) · [실습 원본](../../src/content/modules/dom-events/labs/events-listeners.ts)

**학습 목표:** 클릭·입력·키 이벤트에 함수를 연결하고, 이벤트 객체에서 필요한 값을 읽어 상태와 화면을 함께 바꾼다.

**쓰이는 곳:** 좋아요 버튼은 누를 때마다 숫자가 오르고, 다시 누르면 내려가야 한다. 언제 누를지 모르는 일을 기다렸다가 처리하는 방법이 이벤트다.

**본문 절:** 기다렸다가 부르기 · 이벤트 객체 · 브라우저가 하던 일 막기 · 등록을 되돌리기 · 상태를 바꾸고, 화면을 맞춘다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 수량 단추와 합계 (JavaScript)
- `ex2` 입력하는 동안 걸러지는 목록 (JavaScript)

**서술형**

- `d1` 팝업을 열 때마다 `document.addEventListener("keydown", …)`로 Esc 키 처리를 등록한다. 팝업을 다섯 번 열고 닫은 뒤 Esc를 한 번 누르면 어떤 일이 생기는지 쓰고, 고치는 방법을 두 가지 쓰라.

**참고 자료**

- [MDN · 이벤트 소개](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Events) — 이벤트를 등록하고 이벤트 객체를 쓰는 입문 글
- [MDN · EventTarget: addEventListener()](https://developer.mozilla.org/ko/docs/Web/API/EventTarget/addEventListener) — once 같은 설정과 해제의 규칙
- [MDN · Event: preventDefault()](https://developer.mozilla.org/ko/docs/Web/API/Event/preventDefault) — 브라우저의 기본 동작 막기

<a id="lesson-list-rendering-delegation"></a>

### 3. 목록 그리기와 이벤트 위임

핵심 · 40분 · [본문 원본](../../src/content/modules/dom-events/list-rendering-delegation.ts) · [실습 원본](../../src/content/modules/dom-events/labs/list-rendering-delegation.ts)

**학습 목표:** 배열을 화면의 목록으로 그리고, 부모 하나에 등록한 이벤트로 나중에 생긴 항목의 버튼까지 처리한다.

**쓰이는 곳:** 처음에 있던 할 일의 삭제 버튼은 되는데 새로 넣은 것의 버튼은 눌러도 반응이 없다. 목록을 다루는 화면에서 가장 자주 만나는 문제다.

**본문 절:** 배열에서 목록으로 · 이벤트는 부모로 올라간다 · 부모 하나에 등록하기 · 버블링하지 않는 이벤트

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 완료하고 지울 수 있는 할 일 목록 (JavaScript)
- `ex2` 제목을 누르면 정렬되는 표 (JavaScript)

**브라우저 실험 · 누른 곳에 따라 이벤트가 지나는 길**

1. 누른 요소를 `button`으로 두고, 이벤트를 받는 순서를 확인합니다.
2. 누른 요소를 `span`과 `ul`로 바꾸기 전에 `event.target`과 `closest("li")`의 결과를 예상하십시오.
3. `stopPropagation()`을 부르는 요소를 `li`로 두면, `ul`에 등록한 함수는 어떻게 되는지 확인합니다.

**서술형**

- `d1` 댓글 목록에 이벤트 위임을 쓰면서 `if (event.target.className === "like")`로 좋아요 버튼을 가려냈다. 버튼 안의 하트 그림을 누르면 반응이 없고, 버튼에 `active` 클래스가 붙은 뒤에도 반응이 없다. 두 경우의 까닭을 설명하고 한 줄로 고친 코드를 쓰라.

**참고 자료**

- [MDN · 이벤트 버블링](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Event_bubbling) — 버블링과 이벤트 위임
- [MDN · Element: replaceChildren() (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceChildren) — 자식을 한꺼번에 바꾸기(영문)

<a id="lesson-forms-validation"></a>

### 4. 폼 입력과 검증

핵심 · 35분 · [본문 원본](../../src/content/modules/dom-events/forms-validation.ts) · [실습 원본](../../src/content/modules/dom-events/labs/forms-validation.ts)

**학습 목표:** 폼의 값을 한꺼번에 읽어 알맞은 자료형으로 바꾸고, 잘못된 칸을 바로 옆에서 알리며 첫 번째 잘못된 칸으로 초점을 옮긴다.

**쓰이는 곳:** '입력이 잘못되었습니다'라는 알림 창만 뜨면 어느 칸을 어떻게 고칠지 알 수 없다. 가입과 결제에서 사람들이 떠나는 자리가 폼이다.

**본문 절:** 버튼이 아니라 폼에 등록한다 · 값을 한꺼번에 읽기 · 브라우저가 해 주는 검사 · 검사와 표시를 나눈다 · 잘못을 알리는 방법

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 고치는 방법을 알려 주는 가입 폼 (JavaScript)
- `ex2` 주문 폼의 값을 객체로 모으기 (JavaScript)

**서술형**

- `d1` 가입 폼에서 비밀번호 규칙을 어기면 `alert("비밀번호 오류")`를 띄우고 모든 칸을 비운다. 사용자의 처지에서 불편한 점을 세 가지 쓰고, 각각 어떻게 바꿀지 쓰라.

**참고 자료**

- [MDN · 클라이언트 쪽 폼 유효성 검사 (영문)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation) — 브라우저의 검사와 직접 만드는 검사(영문)
- [MDN · FormData 객체 사용하기 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects) — 폼의 값을 모으고 읽기(영문)
- [W3C WAI · Validating Input (영문)](https://www.w3.org/WAI/tutorials/forms/validation/) — 누구나 알아볼 수 있는 안내의 조건(영문)

## 보충 레슨

<a id="lesson-browser-storage"></a>

### 5. 브라우저 저장소

보충 · 30분 · [본문 원본](../../src/content/modules/dom-events/browser-storage.ts) · [실습 원본](../../src/content/modules/dom-events/labs/browser-storage.ts)

**학습 목표:** 새로 고쳐도 남아야 할 값을 `localStorage`에 저장하고, 비어 있거나 깨진 값에도 화면이 열리게 읽는다.

**쓰이는 곳:** 긴 글을 쓰다가 실수로 새로 고치면 모두 사라진다. 저장소에 임시로 적어 두면 되살릴 수 있다. 같은 저장소에 로그인 정보를 넣으면 사고가 된다.

**본문 절:** 변수는 새로 고치면 사라진다 · 글만 저장된다 · 읽을 때는 믿지 않는다 · 언제 저장하는가

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 새로 고쳐도 남는 테마 (JavaScript)
- `ex2` 쓰던 글 되살리기 (JavaScript)

**서술형**

- `d1` 장바구니를 `localStorage`에 `[{ id, count }]` 모양으로 저장해 왔다. 새 버전에서 상품마다 `size`를 더하기로 했다. 배포한 날 어떤 사용자에게 어떤 문제가 생기는지 쓰고, 막는 방법을 설명하라.

**참고 자료**

- [MDN · Window: localStorage](https://developer.mozilla.org/ko/docs/Web/API/Window/localStorage) — 쓰는 방법과 출처의 규칙
- [MDN · Web Storage API 사용하기 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API) — storage 이벤트와 저장할 수 있는지 확인하기(영문)
- [MDN · 저장 공간의 한도와 삭제 기준 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) — 브라우저마다 다른 크기의 한도(영문)

<a id="lesson-keyboard-accessibility"></a>

### 6. 키보드와 접근성

보충 · 30분 · [본문 원본](../../src/content/modules/dom-events/keyboard-accessibility.ts) · [실습 원본](../../src/content/modules/dom-events/labs/keyboard-accessibility.ts)

**학습 목표:** 마우스 없이도 쓸 수 있도록 초점의 이동과 키 처리를 정하고, 열림과 선택의 상태를 aria 속성으로 알린다.

**쓰이는 곳:** 손목을 다쳐 마우스를 못 쓰는 동안, 화면을 보지 못하는 사람이 낭독기로, 밝은 햇빛 아래에서 — 같은 화면을 쓰는 방법은 여러 가지다. 초점이 사라지는 메뉴는 그 모두를 막는다.

**본문 절:** 초점: 지금 키를 받는 요소 · 열고 닫는 것 · 묶음 안에서는 화살표로 · 바뀐 것 알리기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` Escape로 닫히는 메뉴 (JavaScript)
- `ex2` 화살표로 옮기는 탭 (JavaScript)

**서술형**

- `d1` 마우스를 쓰지 않고 쇼핑몰에서 상품을 골라 결제하려고 한다. 화면을 직접 점검할 때 확인할 것을 네 가지 쓰고, 각각 무엇이 되어야 하는지 쓰라.

**참고 자료**

- [MDN · 접근 가능한 HTML: 좋은 기본기](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Accessibility/HTML) — 알맞은 태그와 키보드 사용
- [W3C · ARIA Authoring Practices Guide (영문)](https://www.w3.org/WAI/ARIA/apg/) — 위젯마다 약속된 키와 속성(영문)
- [MDN · tabindex](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Global_attributes/tabindex) — 0, -1, 양수의 차이

## 백지 복습

1. `textContent`와 `innerHTML`의 차이를 쓰고, 사용자가 쓴 글에 어느 것을 쓰는지 까닭과 함께 쓰라.
2. 이벤트를 처리하는 세 단계(값 읽기, 상태, 화면)를 수량 단추의 예로 설명하라.
3. 이벤트 위임에서 `event.target.closest(…)`와 `null` 확인이 필요한 까닭을 쓰라.
4. `FormData`에서 수, 체크 상자, 여러 개를 고르는 칸을 각각 어떻게 읽는지 쓰라.
5. 새로 고쳐도 남겨야 할 값을 저장하고 읽을 때 조심할 것을 세 가지 쓰라.
