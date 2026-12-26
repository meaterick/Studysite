<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# WEB-1 화면 다루기

[전체 목차](README.md) · 트랙 WEB 웹 개발 · [모듈 원본](../../src/content/modules/dom-events/index.ts)

JavaScript로 이미 표시된 페이지의 내용을 바꾸고, 클릭과 키보드 입력에 따라 동작하는 목록과 폼(값을 입력해 제출하는 영역)을 만든다.

## 목표 문제

할 일 목록에서 처음부터 있던 항목은 삭제되지만, 새로 추가한 항목은 삭제 버튼을 눌러도 삭제되지 않는다. 가입 화면은 입력한 값이 잘못되어도 어디가 틀렸는지 표시하지 않는다. 페이지를 새로고침하면 작성하던 내용도 사라진다.

이 모듈에서는 화면의 내용을 바꾸는 방법과 클릭이나 입력이 일어날 때 실행할 함수를 등록하는 방법을 먼저 배운다. 그다음 입력한 값을 검사하는 방법과 브라우저에 저장하는 방법을 배워 세 문제를 해결한다.

## 학습 목표

- CSS 선택자로 요소를 찾아 텍스트, 속성, 클래스를 바꾸고, 새 요소를 만들어 정한 위치에 추가한다.
- 이벤트(클릭이나 입력처럼 페이지에서 일어난 일)가 발생하면 상태(화면에 표시할 현재 값)를 바꾸고, 상태에 맞게 화면을 고치는 코드를 함수 하나에 모은다.
- 이벤트 위임(부모 요소에 등록한 함수 하나로 자식 요소의 이벤트를 처리하는 방법)으로 나중에 추가한 항목까지 처리한다.
- 폼의 값을 알맞은 자료형으로 바꾸어 읽고, 잘못 입력한 칸과 고치는 방법을 화면에 표시한다.

## 완료 점검

배열을 화면의 목록으로 표시하고 이벤트 위임으로 완료와 삭제를 처리했다. 잘못 입력한 칸을 표시하는 폼을 만들었고, 실습의 채점 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [DOM에서 요소 찾기와 바꾸기](#lesson-dom-select-update) | 핵심 | 45분 | — |
| 2 | [이벤트 처리](#lesson-events-listeners) | 핵심 | 45분 | — |
| 3 | [목록 그리기와 이벤트 위임](#lesson-list-rendering-delegation) | 핵심 | 40분 | — |
| 4 | [폼 입력과 검증](#lesson-forms-validation) | 핵심 | 50분 | — |
| 5 | [브라우저 저장소](#lesson-browser-storage) | 보충 | 40분 | — |
| 6 | [키보드와 접근성](#lesson-keyboard-accessibility) | 보충 | 40분 | — |

## 핵심 레슨

<a id="lesson-dom-select-update"></a>

### 1. DOM에서 요소 찾기와 바꾸기

핵심 · 45분 · [본문 원본](../../src/content/modules/dom-events/dom-select-update.ts) · [실습 원본](../../src/content/modules/dom-events/labs/dom-select-update.ts)

**학습 목표:** CSS 선택자로 요소를 찾아 텍스트·속성·클래스를 바꾸고, 새 요소를 만들어 정한 위치에 추가한다.

**쓰이는 곳:** 장바구니에 상품을 담으면 페이지의 나머지는 그대로 있고 상품의 수만 바뀐다. 페이지 전체를 다시 받지 않고 화면의 일부만 바꾸기 때문이다. 이렇게 하려면 JavaScript 코드로 화면에서 바꿀 부분을 찾아 내용을 고치고, 필요하면 새 항목을 추가할 수 있어야 한다.

**본문 절:** DOM: 스크립트가 변경하는 문서 · 요소 찾기 · 찾은 요소 바꾸기 · 새 요소를 만들어 추가하기 · 계산할 값은 화면에서 읽지 않는다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 품절 상품 표시하기 (JavaScript)
- `ex2` 후기 목록 만들어 추가하기 (JavaScript)

**서술형**

- `d1` 상품 카드 100개에 할인한 가격을 표시하려고 한다. 원래 가격은 화면에 표시된 문자열 `"12,000원"`에서 읽을 수도 있고, 카드의 속성 `data-price="12000"`에서 읽을 수도 있다. 어느 쪽에서 읽는 것이 나은지 선택하고, 다른 쪽에서 읽을 때 생길 수 있는 문제를 두 가지 쓰라.

**참고 자료**

- [MDN · DOM 스크립팅 소개 (영문)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/DOM_scripting) — 요소를 찾고, 만들고, 바꾸는 방법을 설명하는 입문 문서(영문)
- [MDN · Document: querySelector()](https://developer.mozilla.org/ko/docs/Web/API/Document/querySelector) — 요소를 찾는 순서와 반환값
- [MDN · Element: closest()](https://developer.mozilla.org/ko/docs/Web/API/Element/closest) — 자신부터 부모 방향으로 요소를 찾는 함수

<a id="lesson-events-listeners"></a>

### 2. 이벤트 처리

핵심 · 45분 · [본문 원본](../../src/content/modules/dom-events/events-listeners.ts) · [실습 원본](../../src/content/modules/dom-events/labs/events-listeners.ts)

**학습 목표:** 버튼 누르기, 글자 입력, 키 누르기가 일어날 때 실행할 함수를 등록한다. 이벤트 객체에서 필요한 값을 읽어 변수와 화면을 함께 바꾼다.

**쓰이는 곳:** 좋아요 버튼은 한 번 누르면 숫자가 1 늘고, 다시 누르면 1 줄어야 한다. 그런데 사용자가 버튼을 언제 누를지는 코드를 작성할 때 알 수 없다. 이 레슨에서는 버튼을 누르거나 글자를 입력한 순간에 미리 정해 둔 코드가 실행되게 하는 방법을 배운다.

**본문 절:** 이벤트가 발생하면 함수를 실행한다 · 이벤트 객체에서 값을 읽는다 · 브라우저의 기본 동작을 취소한다 · 등록을 해제한다 · 상태를 바꾼 뒤 화면을 고친다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 수량 버튼과 합계 (JavaScript)
- `ex2` 검색어가 들어 있는 이름만 표시하기 (JavaScript)

**서술형**

- `d1` 팝업은 페이지 위에 겹쳐 표시하는 작은 창이다. 어떤 페이지는 팝업을 열 때마다 `document.addEventListener("keydown", (event) => { … })`로 함수를 새로 등록하고, 해제하지 않는다. 이 함수는 Esc 키를 누르면 팝업을 닫는다. `document`에 등록했으므로 페이지의 어느 요소에서 키를 눌러도 실행된다. 팝업을 다섯 번 열고 닫은 뒤 Esc를 한 번 누르면 어떤 일이 생기는지 쓰고, 고치는 방법을 두 가지 쓰라.

**참고 자료**

- [MDN · 이벤트 소개](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Events) — 이벤트 리스너를 등록하고 이벤트 객체를 사용하는 방법의 입문 설명
- [MDN · EventTarget: addEventListener()](https://developer.mozilla.org/ko/docs/Web/API/EventTarget/addEventListener) — `once` 같은 설정과 등록 해제의 규칙
- [MDN · Event: preventDefault()](https://developer.mozilla.org/ko/docs/Web/API/Event/preventDefault) — 브라우저의 기본 동작을 취소하는 방법

<a id="lesson-list-rendering-delegation"></a>

### 3. 목록 그리기와 이벤트 위임

핵심 · 40분 · [본문 원본](../../src/content/modules/dom-events/list-rendering-delegation.ts) · [실습 원본](../../src/content/modules/dom-events/labs/list-rendering-delegation.ts)

**학습 목표:** 배열의 내용을 화면의 목록으로 표시하고, 부모 요소 하나에 등록한 이벤트 리스너로 나중에 추가한 항목의 버튼까지 처리한다.

**쓰이는 곳:** 할 일 목록에서 처음부터 있던 항목의 삭제 버튼은 동작하는데, 새로 추가한 항목의 삭제 버튼은 눌러도 반응하지 않을 때가 있다. 페이지를 열 때 있던 버튼에만 삭제 기능을 연결했기 때문이다. 이 레슨에서는 나중에 추가한 버튼도 함께 처리하는 방법을 배운다.

**본문 절:** 배열에서 목록으로 · 버블링: 부모 요소로 전달되는 이벤트 · 이벤트 위임: 부모 하나에 등록하기 · 버블링하지 않는 이벤트

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 2

**실습**

- `ex1` 완료하고 지울 수 있는 할 일 목록 (JavaScript)
- `ex2` 열 제목을 누르면 정렬되는 표 (JavaScript)

**브라우저 실험 · 누른 요소에 따라 이벤트가 전달되는 순서**

1. 누른 요소를 `button`으로 두고, 이벤트를 받는 요소의 순서를 확인합니다.
2. 누른 요소를 `span`과 `ul`로 바꾸면 `event.target`과 `closest("li")`가 각각 무엇이 될지 먼저 예상합니다. 그다음 실제로 바꾸어 예상과 비교합니다.
3. 누른 요소를 다시 `button`으로 바꾸고, `stopPropagation()`을 호출하는 요소를 `li`로 둡니다. `ul`에 등록한 함수가 실행되는지 확인합니다.

**서술형**

- `d1` 댓글 목록에 이벤트 위임을 쓰면서, 좋아요 버튼을 눌렀는지를 `if (event.target.className === "like")`로 확인했다. `className`은 요소의 `class` 속성값을 읽는 속성이다. 그런데 버튼 안의 하트 그림을 누르면 반응이 없고, 버튼에 `active` 클래스를 추가한 뒤에도 반응이 없다. 두 경우의 이유를 각각 설명하고, 버튼을 올바르게 찾도록 고친 코드를 쓰라.

**참고 자료**

- [MDN · 이벤트 버블링](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Event_bubbling) — 버블링과 이벤트 위임
- [MDN · Element: replaceChildren() (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceChildren) — 자식 요소를 한 번에 모두 바꾸는 방법(영문)

<a id="lesson-forms-validation"></a>

### 4. 폼 입력과 검증

핵심 · 50분 · [본문 원본](../../src/content/modules/dom-events/forms-validation.ts) · [실습 원본](../../src/content/modules/dom-events/labs/forms-validation.ts)

**학습 목표:** 폼에 입력된 값을 한 번에 읽어 알맞은 자료형으로 변환한다. 규칙에 맞지 않는 입력 칸마다 고치는 방법을 표시하고, 그중 첫 번째 칸에 바로 다시 입력할 수 있게 한다.

**쓰이는 곳:** 회원 가입이나 결제 화면에서 '입력이 잘못되었습니다'라는 알림만 나타나면 어느 입력 칸을 어떻게 고쳐야 하는지 알 수 없다. 고치지 못한 사용자는 가입이나 결제를 끝내지 못한다. 잘못된 칸과 고치는 방법을 함께 알려야 사용자가 입력을 마칠 수 있다.

**본문 절:** 폼의 제출을 처리한다 · 입력값을 한 번에 읽는다 · 브라우저의 유효성 검사를 사용한다 · 검사하는 코드와 표시하는 코드를 나눈다 · 잘못된 입력 칸을 알린다 · 검사하는 시점을 정한다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 고치는 방법을 알려 주는 가입 폼 (JavaScript)
- `ex2` 주문 폼의 값을 객체로 모으기 (JavaScript)

**서술형**

- `d1` 어떤 가입 폼은 비밀번호가 규칙에 맞지 않으면 `alert("비밀번호 오류")`로 알림 창을 띄우고, 모든 입력 칸의 값을 지운다. 사용자가 겪는 불편을 세 가지 쓰고, 각각을 어떻게 고칠지 작성하라.

**참고 자료**

- [MDN · 클라이언트 쪽 폼 유효성 검사 (영문)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation) — 브라우저의 유효성 검사와 JavaScript로 직접 작성하는 검사(영문)
- [MDN · FormData 객체 사용하기 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects) — FormData로 폼의 값을 모으고 읽는 방법(영문)
- [W3C WAI · Validating Input (영문)](https://www.w3.org/WAI/tutorials/forms/validation/) — 모든 사용자가 알 수 있는 오류 안내를 작성하는 방법(영문)

## 보충 레슨

<a id="lesson-browser-storage"></a>

### 5. 브라우저 저장소

보충 · 40분 · [본문 원본](../../src/content/modules/dom-events/browser-storage.ts) · [실습 원본](../../src/content/modules/dom-events/labs/browser-storage.ts)

**학습 목표:** 새로고침한 뒤에도 유지할 값을 `localStorage`에 저장하고, 저장된 값이 없거나 잘못되어도 화면이 열리도록 검사한 뒤에 읽는다.

**쓰이는 곳:** 긴 게시글을 쓰다가 실수로 페이지를 새로고침하면 입력한 내용이 모두 사라진다. 입력한 내용을 브라우저에 임시로 저장해 두면 페이지를 다시 열었을 때 이어서 쓸 수 있다. 그러나 이렇게 저장한 값은 비밀이 보장되지 않는다. 로그인 정보까지 같은 방법으로 저장하면 다른 사람에게 유출될 수 있으므로, 저장해도 되는 값과 저장하면 안 되는 값을 구분해야 한다.

**본문 절:** 변수의 값은 새로고침하면 사라진다 · 문자열만 저장된다 · 읽은 값은 검사한 뒤에 쓴다 · 저장하는 시점

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 새로고침해도 유지되는 테마 (JavaScript)
- `ex2` 작성 중인 게시글 임시 저장 (JavaScript)

**서술형**

- `d1` 어느 쇼핑몰이 장바구니를 `localStorage`에 `[{ id: 3, count: 2 }]`처럼 상품 번호와 수량의 배열로 저장해 왔다. 새 버전의 코드는 상품마다 크기를 나타내는 `size: { name: "L" }`도 저장하고, 상품 객체 `item`에서 `item.size.name`을 읽어 화면에 표시한다. 새 버전을 공개한 날 어떤 사용자에게 어떤 문제가 생기는지 쓰고, 막는 방법을 설명하라.

**참고 자료**

- [MDN · Window: localStorage](https://developer.mozilla.org/ko/docs/Web/API/Window/localStorage) — localStorage를 쓰는 방법과 출처에 관한 규칙
- [MDN · Web Storage API 사용하기 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API) — storage 이벤트와, 저장소를 쓸 수 있는지 확인하는 방법(영문)
- [MDN · 저장 공간의 한도와 삭제 기준 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) — 브라우저마다 다른 저장 공간의 한도(영문)

<a id="lesson-keyboard-accessibility"></a>

### 6. 키보드와 접근성

보충 · 40분 · [본문 원본](../../src/content/modules/dom-events/keyboard-accessibility.ts) · [실습 원본](../../src/content/modules/dom-events/labs/keyboard-accessibility.ts)

**학습 목표:** 키보드만으로 메뉴와 탭을 쓸 수 있도록 키 처리와 초점 이동을 작성하고, 열림·선택 상태를 스크린 리더가 읽을 수 있게 ARIA 속성으로 지정한다.

**쓰이는 곳:** 손목을 다쳐 마우스를 쓰지 못하는 사람은 키보드로 웹 페이지를 사용한다. 화면을 보지 못하는 사람은 화면의 내용을 음성으로 읽어 주는 프로그램과 키보드를 함께 사용한다. 마우스로만 열리는 메뉴가 있으면 이런 사람은 그 메뉴의 기능을 쓸 수 없다. 이 레슨에서는 키보드만으로도 쓸 수 있는 화면을 만든다.

**본문 절:** 접근성과 스크린 리더 · 초점: 키보드 입력을 받는 요소 · 초점의 위치 표시하기 · 열림 상태를 ARIA로 전달하기 · 탭 목록은 화살표 키로 이동하기 · 변경 내용 알리기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` Escape로 닫히는 메뉴 (JavaScript)
- `ex2` 화살표 키로 이동하는 탭 목록 (JavaScript)

**서술형**

- `d1` 쇼핑몰에서 상품을 선택해 결제하는 과정을 마우스 없이 키보드만으로 점검하려고 한다. 확인할 항목 네 가지를 쓰고, 항목마다 어떻게 동작해야 하는지 쓰라.

**참고 자료**

- [MDN · 접근 가능한 HTML: 좋은 기본기](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Accessibility/HTML) — 용도에 맞는 태그와 키보드 사용
- [W3C · ARIA Authoring Practices Guide (영문)](https://www.w3.org/WAI/ARIA/apg/) — 메뉴, 탭 목록 등 화면 요소마다 권장하는 키와 속성(영문)
- [MDN · tabindex](https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Global_attributes/tabindex) — 0, -1, 양수의 차이

## 백지 복습

1. `textContent`와 `innerHTML`의 차이를 쓰고, 사용자가 입력한 텍스트를 화면에 표시할 때 어느 것을 써야 하는지 이유와 함께 쓰라.
2. 수량을 바꾸는 버튼을 예로 들어, 이벤트를 처리하는 세 단계(값 읽기, 상태 바꾸기, 화면 고치기)에서 각각 하는 일을 설명하라.
3. 이벤트 위임에서 `event.target.closest(…)`로 요소를 찾는 이유와, 그 결과가 `null`인지 확인하는 이유를 쓰라.
4. `FormData`로 폼의 값을 읽을 때 수를 입력하는 칸, 체크박스, 여러 개를 선택하는 칸의 값을 각각 어떻게 읽는지 쓰라.
5. 새로고침한 뒤에도 유지할 값을 `localStorage`에 저장하고 다시 읽을 때 주의할 점을 세 가지 쓰라.
