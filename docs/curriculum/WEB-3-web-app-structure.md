<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# WEB-3 앱 만들기

[전체 목차](README.md) · 트랙 WEB 웹 개발 · [모듈 원본](../../src/content/modules/web-app-structure/index.ts)

화면에 필요한 값을 한곳에 저장하고 화면을 작은 단위로 나누어, 기능이 늘어나도 고치기 쉬운 앱을 만든다.

## 목표 문제

할 일 앱에 기능을 하나 추가할 때마다 다른 기능이 잘못 동작한다. 화면 위쪽에는 "남은 일 3개"라고 표시되는데 목록에는 두 개만 있고, 지난번에 고친 오류가 다시 나타난다.

이 모듈에서는 화면에 필요한 값을 한곳에 저장하고, 저장한 값만 읽어 화면을 다시 그리는 방법을 먼저 배운다. 그다음 계산하는 코드를 화면을 바꾸는 코드에서 분리하고, 계산 결과가 맞는지 자동으로 확인하는 테스트를 작성해 두 문제를 해결한다.

## 학습 목표

- 화면에 필요한 값을 상태(앱이 저장하는 현재 값)에 저장할 것과 계산할 것으로 구분하고, 상태만 읽어 화면 전체를 그린다.
- 현재 시각·저장소·화면을 사용하는 코드와 계산하는 코드를 분리한다. 계산은 순수 함수(같은 값을 전달하면 항상 같은 결과를 반환하고, 함수 밖의 값을 바꾸지 않는 함수)로 작성한다.
- 화면을 컴포넌트(데이터를 전달받아 화면의 한 부분을 만드는 함수)로 나누고, 데이터는 부모에서 자식으로, 이벤트는 자식에서 부모로 전달한다.
- 규칙의 결과가 달라지는 경계의 값을 선택해, 틀린 코드를 찾아내는 테스트를 작성한다.

## 완료 점검

상태 하나로 목록·필터·합계가 항상 일치하는 화면을 만들었다. 일부러 틀리게 작성한 코드 다섯 개를 모두 찾아내는 테스트를 작성했고, 실습의 채점 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [상태와 화면 그리기](#lesson-state-driven-render) | 핵심 | 40분 | — |
| 2 | [순수 함수와 모듈](#lesson-pure-functions-modules) | 핵심 | 40분 | — |
| 3 | [화면을 컴포넌트로 나누기](#lesson-ui-components) | 핵심 | 35분 | — |
| 4 | [테스트 작성하기](#lesson-web-unit-tests) | 핵심 | 45분 | — |
| 5 | [리듀서와 실행 취소](#lesson-reducer-undo) | 보충 | 35분 | — |
| 6 | [주소로 화면 나누기](#lesson-client-routing) | 보충 | 40분 | — |
| 7 | [목록 비교와 key](#lesson-list-keys-diffing) | 심화 | 35분 | — |

## 핵심 레슨

<a id="lesson-state-driven-render"></a>

### 1. 상태와 화면 그리기

핵심 · 40분 · [본문 원본](../../src/content/modules/web-app-structure/state-driven-render.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/state-driven-render.ts)

**학습 목표:** 화면에 필요한 값을 상태에 저장할 것과 계산할 것으로 구분하고, 상태만 읽어 화면을 다시 그리는 함수를 작성한다.

**쓰이는 곳:** 할 일 앱에 "남은 일 3개"라고 표시되는데 목록에는 두 개만 보일 때가 있다. 목록과 남은 일의 수를 따로 저장하고, 할 일을 지울 때 한쪽만 바꾸었기 때문이다. 화면에 필요한 데이터를 한곳에 모으고 항상 그 데이터로 화면을 만들면 이런 차이가 생기지 않는다.

**본문 절:** 화면의 여러 곳을 따로 고칠 때 생기는 문제 · 상태와 렌더링 함수 · 상태에 저장할 값과 계산할 값 · 상태를 바꾸는 함수 하나 만들기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1 · 그림 1

**실습**

- `ex1` 필터가 있는 할 일 목록 (JavaScript)
- `ex2` 상태에서 화면에 쓸 값 계산하기 (JavaScript)

**서술형**

- `d1` 장바구니 화면의 상태를 `{ items, totalPrice, itemCount, isEmpty, selectedItem, couponCode }`로 정했다. `items`는 담은 상품의 배열이고, 상품마다 id·가격·수량이 있다. `totalPrice`는 합계 금액, `itemCount`는 담은 개수, `isEmpty`는 비어 있는지 여부다. `selectedItem`은 선택한 상품의 객체를 복사한 것이고, `couponCode`는 사용자가 입력한 쿠폰 번호다. 상태에 남길 것과 뺄 것을 나누고 이유를 쓰라.

**참고 자료**

- [React · 상태 구조 선택하기](https://ko.react.dev/learn/choosing-the-state-structure) — 중복되거나 모순되는 상태를 피하는 원칙. React를 쓰지 않아도 똑같이 적용된다
- [React · State를 사용해 Input 다루기](https://ko.react.dev/learn/reacting-to-input-with-state) — 화면에 나타날 수 있는 상태를 먼저 나열하는 방법

<a id="lesson-pure-functions-modules"></a>

### 2. 순수 함수와 모듈

핵심 · 40분 · [본문 원본](../../src/content/modules/web-app-structure/pure-functions-modules.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/pure-functions-modules.ts)

**학습 목표:** 현재 시각·저장소·화면을 사용하는 코드와 계산하는 코드를 분리해 계산을 순수 함수로 작성하고, 다른 파일에서 쓸 것만 `export`로 공개한다.

**쓰이는 곳:** 할 일의 마감이 지났는지 알려 주는 기능을 만들었다. 이 기능이 맞게 동작하는지 확인하려면 컴퓨터의 날짜를 바꾸어 가며 실행해야 한다. 마감을 판정하는 코드가 현재 시각을 직접 읽기 때문이다. 시각을 전달받도록 고치면 원하는 시각을 넣어 바로 확인할 수 있다.

**본문 절:** 순수 함수 · 부수 효과를 계산에서 분리하기 · 파일을 나누는 모듈 · 파일을 나누는 기준

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 순수하지 않은 함수 고치기 (JavaScript)
- `ex2` 상태를 관리하는 저장소 만들기 (JavaScript)

**서술형**

- `d1` 함수 `badge(todo)`는 할 일 옆에 표시할 문구를 반환한다. `todo.due < Date.now()`이면 `"지남"`이다. 아니면 `localStorage.getItem("lang")`이 `"en"`일 때 `"Due"`, 그 밖에는 `"예정"`이다. 이 함수가 맞게 동작하는지 확인하려면 무엇을 준비해야 하는지 쓰고, 확인하기 쉽게 고친 코드를 쓰라.

**참고 자료**

- [MDN · JavaScript 모듈](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Modules) — `export`와 `import`를 쓰는 여러 형식
- [React · 컴포넌트를 순수하게 유지하기](https://ko.react.dev/learn/keeping-components-pure) — 화면을 그리는 함수도 순수 함수여야 하는 이유

<a id="lesson-ui-components"></a>

### 3. 화면을 컴포넌트로 나누기

핵심 · 35분 · [본문 원본](../../src/content/modules/web-app-structure/ui-components.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/ui-components.ts)

**학습 목표:** 데이터와 함수를 전달받아 요소를 반환하는 컴포넌트로 화면을 나누고, 부모는 데이터를 자식에 전달하고 자식은 이벤트를 부모에 알리게 한다.

**쓰이는 곳:** 상품의 이름과 가격을 보여 주는 카드가 첫 화면, 검색 결과, 추천 목록에 나온다. 카드를 만드는 코드를 세 곳에 복사해 두면, 할인 표시 하나를 추가할 때도 세 곳을 모두 고쳐야 한다. 한 곳이라도 빠뜨리면 화면마다 카드의 모양이 달라진다. 카드를 만드는 코드를 한 번만 작성하고 세 화면에서 함께 사용하면 한 곳만 고치면 된다.

**본문 절:** 컴포넌트는 함수다 · 데이터는 자식으로, 이벤트는 부모로 전달하기 · 상태를 둘 위치 · 컴포넌트로 나누는 기준

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 요소를 만드는 함수 h (JavaScript)
- `ex2` 상품 카드와 장바구니 (JavaScript)

**서술형**

- `d1` 별점을 표시하는 컴포넌트 `Rating`을 만든다. 상품 후기를 작성하는 화면에서는 별을 눌러 별점을 정하고, 후기 목록에서는 별점을 보여 주기만 한다. `Rating`이 전달받을 속성을 정하고, 사용자가 선택한 별점의 상태를 어디에 저장할지 이유와 함께 설명하라.

**참고 자료**

- [React · 컴포넌트에 props 전달하기](https://ko.react.dev/learn/passing-props-to-a-component) — 부모가 자식에 데이터를 전달하는 방법
- [React · 컴포넌트 간 State 공유하기](https://ko.react.dev/learn/sharing-state-between-components) — 상태를 공통 부모로 옮기는 과정

<a id="lesson-web-unit-tests"></a>

### 4. 테스트 작성하기

핵심 · 45분 · [본문 원본](../../src/content/modules/web-app-structure/web-unit-tests.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/web-unit-tests.ts)

**학습 목표:** 조건의 결과가 바뀌는 값을 선택해 함수의 테스트를 작성하고, 함수를 일부러 틀리게 바꾸었을 때 테스트가 실패하는지 확인한다.

**쓰이는 곳:** 쇼핑몰의 배송비 계산을 고쳤더니, 맞게 계산되던 섬 지역의 추가 요금이 사라졌다. 고친 사람이 방금 고친 경우만 확인하고 나머지는 확인하지 않았기 때문이다. 고칠 때마다 모든 경우를 사람이 직접 확인하기는 어렵다. 확인하는 작업을 코드로 작성해 두면 몇 초 만에 모든 경우를 다시 확인할 수 있다.

**본문 절:** 단위 테스트: 결과를 자동으로 확인하는 코드 · 테스트할 값 선택하기 · 테스트가 잘못을 찾는지 확인하기 · 테스트할 대상 정하기 · 시각과 서버는 대역 함수로 바꾸기 · 결과가 나중에 나오는 함수 테스트하기 · 테스트 도구

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 틀린 코드를 찾는 예 선택하기 (JavaScript)
- `ex2` 작은 테스트 도구 만들기 (JavaScript)

**서술형**

- `d1` 회원 가입에 쓰는 비밀번호의 규칙은 "8자 이상 20자 이하이고 숫자를 하나 이상 포함"이다. 이 규칙을 확인하는 함수를 테스트하려고 한다. 테스트할 값을 여섯 개 선택하고, 값마다 어떤 잘못을 찾기 위한 것인지 쓰라.

**참고 자료**

- [Vitest · 시작하기 (영문)](https://vitest.dev/guide/) — 실제 프로젝트에서 테스트를 실행하는 도구(영문)
- [Testing Library · Guiding Principles (영문)](https://testing-library.com/docs/guiding-principles/) — 사용자가 보는 것으로 확인한다는 원칙(영문)
- [Playwright · Writing tests (영문)](https://playwright.dev/docs/writing-tests) — 브라우저를 실제로 실행해 확인하는 테스트(영문)

## 보충 레슨

<a id="lesson-reducer-undo"></a>

### 5. 리듀서와 실행 취소

보충 · 35분 · [본문 원본](../../src/content/modules/web-app-structure/reducer-undo.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/reducer-undo.ts)

**학습 목표:** 현재 상태와 일어난 동작을 전달받아 다음 상태를 반환하는 함수를 작성하고, 지난 상태를 보관해 실행 취소와 다시 실행을 구현한다.

**쓰이는 곳:** 할 일을 잘못 삭제했을 때 바로 되돌릴 수 있으면 삭제할 때마다 확인 창을 표시하지 않아도 된다. 되돌리려면 변경하기 전의 목록이 남아 있어야 한다. 이 레슨에서는 목록을 변경하는 규칙을 함수 하나에 모으고, 변경하기 전의 목록을 보관해 되돌리는 방법을 배운다.

**본문 절:** 상태를 변경하는 규칙을 함수 하나에 모은다 · 리듀서를 작성하는 규칙 · 실행 취소: 지난 상태를 보관한다 · 되돌릴 대상을 정한다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 장바구니 리듀서 (JavaScript)
- `ex2` 리듀서에 실행 취소 추가하기 (JavaScript)

**서술형**

- `d1` 리듀서 안에서 `id: Date.now()`로 새 할 일의 id를 만들었다. `Date.now()`는 현재 시각을 밀리초 단위의 수로 반환한다. 저장해 둔 액션의 기록을 처음부터 다시 처리해 오류를 재현하려 한다. 이때 생기는 문제를 설명하고 고치는 방법을 쓰라.

**참고 자료**

- [React · state 로직을 리듀서로 작성하기](https://ko.react.dev/learn/extracting-state-logic-into-a-reducer) — 이벤트 처리 함수의 setState를 리듀서로 옮기는 과정
- [Redux · Implementing Undo History (영문)](https://redux.js.org/usage/implementing-undo-history) — past, present, future로 실행 취소를 구현하는 방법(영문)

<a id="lesson-client-routing"></a>

### 6. 주소로 화면 나누기

보충 · 40분 · [본문 원본](../../src/content/modules/web-app-structure/client-routing.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/client-routing.ts)

**학습 목표:** 주소에서 표시할 화면을 찾는 함수를 작성하고, 뒤로 가기·새로고침·주소 복사가 모두 동작하는 앱을 만든다.

**쓰이는 곳:** 상품 화면을 보다가 뒤로 가기를 눌렀는데, 앱의 이전 화면이 아니라 앱을 열기 전에 보던 페이지로 이동하는 경우가 있다. 앱이 화면의 내용만 바꾸고 주소를 바꾸지 않으면 브라우저는 화면이 바뀐 것을 기록하지 않기 때문이다. 이 레슨에서는 화면마다 주소를 정해 이 문제를 해결한다.

**본문 절:** 화면이 바뀌면 주소도 바꾼다 · 주소를 바꾸는 두 가지 방식 · 주소에서 화면을 찾는다 · 화면이 바뀐 것을 사용자에게 알린다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 주소에 맞는 화면 찾기 (JavaScript)
- `ex2` 주소에 따라 상품 화면 표시하기 (JavaScript)

**서술형**

- `d1` 지도 앱에 여섯 가지 상태가 있다. 지도의 가운데 좌표, 확대 정도, 선택한 가게, 검색 칸에 입력 중인 검색어, 펼친 필터 메뉴, 적용한 필터다. 주소에 저장할 것과 저장하지 않을 것으로 나누고 이유를 쓰라.

**참고 자료**

- [MDN · History API로 작업하기](https://developer.mozilla.org/ko/docs/Web/API/History_API/Working_with_the_History_API) — pushState와 popstate로 주소와 화면을 함께 바꾸는 방법
- [MDN · Window: hashchange 이벤트 (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Window/hashchange_event) — 해시가 바뀔 때 발생하는 이벤트(영문)

## 심화 레슨

<a id="lesson-list-keys-diffing"></a>

### 7. 목록 비교와 key

심화 · 35분 · [본문 원본](../../src/content/modules/web-app-structure/list-keys-diffing.ts) · [실습 원본](../../src/content/modules/web-app-structure/labs/list-keys-diffing.ts)

**학습 목표:** 이전 목록과 새 목록을 key로 비교해 필요한 요소만 만들고 옮기고 제거하는 함수를 작성한다. 배열의 순서를 key로 쓸 때 생기는 문제를 설명한다.

**쓰이는 곳:** 줄마다 메모 입력 칸이 있는 목록에서 첫 줄에 메모를 입력하다가 맨 위에 새 항목을 추가했다. 그런데 입력하던 메모가 원래 항목이 아니라 새 항목의 줄에 남아 있다. 화면을 고치는 코드가 이전 줄과 새 줄을 잘못 연결했기 때문이다. 같은 항목의 줄을 정확히 찾아야 사용자가 입력한 내용을 유지하면서 목록을 고칠 수 있다.

**본문 절:** 목록을 모두 새로 만들면 사라지는 정보 · 같은 자리끼리 비교하기와 key로 비교하기 · key로 쓸 수 있는 값 · key로 비교해 요소를 고치는 순서 · React에서 key를 지정하는 방법

**구성:** 확인 문제 3 · 출력 예측 1 · 서술형 1 · 실습 1 · 그림 2

**실습**

- `ex1` key로 비교해 필요한 요소만 고치는 목록 (JavaScript)

**브라우저 실험 · 두 비교 방법에서 바뀌는 요소의 수 확인하기**

1. "맨 뒤에 추가"를 선택합니다. "비교하는 방법"에서 "같은 자리끼리"와 "key가 같은 것끼리"를 차례로 선택하며, 새로 만든 요소와 텍스트를 고친 요소의 수를 비교합니다.
2. "맨 앞에 추가"를 선택하기 전에, 같은 자리끼리 비교하면 몇 줄의 텍스트를 고칠지 예상하십시오.
3. "첫 항목 삭제"와 "마지막을 맨 앞으로"를 차례로 선택하고, 비교하는 방법에 따라 줄마다 있는 메모가 어느 항목의 줄에 남는지 확인합니다.

**서술형**

- `d1` 채팅 화면에서 메시지 목록의 key로 배열의 순서(index)를 썼다. 새 메시지는 항상 목록의 끝에 추가되어 문제가 없었다. 그런데 위로 스크롤하면 이전 메시지를 서버에서 받아 목록의 맨 앞에 추가하는 기능을 만들었다. 그 뒤로 이전 메시지가 추가될 때마다 재생 중이던 음성 메시지가 멈추거나, 재생 중이라는 표시가 다른 메시지에 나타난다. 이런 문제가 생기는 이유와 고치는 방법을 쓰라.

**참고 자료**

- [React · 리스트 렌더링](https://ko.react.dev/learn/rendering-lists) — key의 규칙과 index를 쓰면 안 되는 경우
- [React · State를 보존하고 초기화하기](https://ko.react.dev/learn/preserving-and-resetting-state) — key를 바꾸어 컴포넌트의 상태를 초깃값으로 되돌리는 방법
- [MDN · Node: insertBefore() (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Node/insertBefore) — 문서에 있는 요소를 전달하면 새 자리로 옮기는 동작(영문)

## 백지 복습

1. 장바구니 화면에 표시하는 값을 상태에 저장할 것과 상태에서 계산할 것으로 나누고, 그렇게 나눈 이유를 쓰라.
2. 이벤트가 발생한 뒤 상태와 화면이 바뀌는 순서를 그림으로 그리고, 현재 값을 화면에서 읽으면 안 되는 이유를 쓰라.
3. 순수 함수의 두 조건을 쓰고, 함수 안에서 현재 시각을 읽는 함수를 순수 함수로 고치는 방법을 쓰라.
4. 사용자가 컴포넌트 안의 버튼을 눌렀을 때, 컴포넌트가 상태를 직접 바꾸지 않고 대신 하는 일을 쓰라.
5. "5만 원 이상 무료 배송, 섬 지역은 추가 요금"이라는 규칙을 테스트할 입력값을 다섯 개 선택하고, 각각을 선택한 이유를 쓰라.
