<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# JS-1 JavaScript 기초

[전체 목차](README.md) · 트랙 JS JavaScript · [모듈 원본](../../src/content/modules/javascript-basics/index.ts)

JavaScript는 웹 페이지에서 계산하고 화면의 내용을 바꾸는 데 쓰는 프로그래밍 언어다. 값을 저장해 계산하고, 조건에 따라 다르게 처리하고, 목록을 정리하고, 오류가 났을 때 원인을 찾는 방법을 배운다.

## 목표 문제

장바구니에 24,000원짜리 상품을 담았다. 배송비 3,000원을 더해 27,000원이 나와야 하는데 합계가 240003000원으로 표시된다. 정렬 버튼을 누르면 다른 화면에 있는 목록의 순서까지 바뀐다. 이름을 고치다가 취소해도 고친 이름이 남아 있다. 세 문제는 값의 종류, 목록을 정렬하는 방법, 데이터를 복사하는 방법을 잘못 알고 코드를 작성할 때 생긴다. 이 모듈에서 각각의 규칙을 배워 원인을 찾고 고친다.

## 학습 목표

- 값의 자료형을 구분하고, 입력 칸에서 읽은 문자열을 수로 변환해 계산한다.
- 말로 된 규칙을 조건문과 반복문으로 작성하고, 조건의 결과가 바뀌는 경계의 값에서도 맞는지 확인한다.
- 함수를 전달하는 코드와 호출하는 코드를 구분하고, 변수를 사용할 수 있는 범위를 판정한다.
- 배열 메서드를 이어서 호출해 조건에 맞는 항목만 남기고, 정렬하고, 합계나 개수를 구한다.
- 참조만 복사한 것과 객체를 새로 만든 것을 구분하고, 원본을 바꾸지 않는 새 배열과 객체를 만든다.

## 완료 점검

조건에 맞는 상품만 남겨 정렬한 뒤 이름을 추출하는 함수와, 원본을 바꾸지 않고 장바구니의 수량을 바꾸는 함수를 작성해 실습의 채점 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [값과 변수](#lesson-js-values-variables) | 핵심 | 45분 | — |
| 2 | [조건문과 반복문](#lesson-js-control-flow) | 핵심 | 45분 | — |
| 3 | [함수와 스코프](#lesson-js-functions-scope) | 핵심 | 50분 | — |
| 4 | [배열과 배열 메서드](#lesson-js-arrays) | 핵심 | 50분 | — |
| 5 | [객체와 참조](#lesson-js-objects-references) | 핵심 | 55분 | — |
| 6 | [오류 처리와 디버깅](#lesson-js-errors-debugging) | 핵심 | 45분 | — |
| 7 | [클로저와 this](#lesson-js-closures-this) | 보충 | 50분 | — |
| 8 | [클래스와 프로토타입](#lesson-js-classes-prototypes) | 심화 | 40분 | — |

## 핵심 레슨

<a id="lesson-js-values-variables"></a>

### 1. 값과 변수

핵심 · 45분 · [본문 원본](../../src/content/modules/javascript-basics/js-values-variables.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-values-variables.ts)

**학습 목표:** 값의 자료형을 구분해 필요한 자료형으로 변환하고, `const`와 `let`, `===`, 템플릿 문자열을 사용해 값을 계산하고 문자열로 출력한다.

**쓰이는 곳:** 웹 페이지의 입력 칸에서 읽은 값은 숫자를 입력했더라도 항상 문자로 취급된다. 이 사실을 모르고 계산하면 3과 1을 더한 결과가 4가 아니라 31이 되어 결제 금액이 틀린다.

**본문 절:** 프로그램과 JavaScript · 변수: 값에 이름을 붙여 저장하기 · 자료형: 값의 종류 · 자료형이 다른 값을 계산할 때 · 두 값이 같은지 비교하기 · 값이 없을 때 사용할 기본값 정하기 · 실습 코드의 모양

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 주문 내용을 문자열로 만들기 (JavaScript)
- `ex2` 입력 칸에서 읽은 문자열로 결제 금액 계산하기 (JavaScript)

**서술형**

- `d1` 수량을 입력하는 칸에서 읽은 문자열이 `text`에 들어 있다. 칸을 비워 두면 `Number("")`가 0이 되어 0개를 주문하게 된다. 그래서 비워 두거나 수가 아닌 문자를 입력한 경우 1개로 처리하려고 `Number(text) || 1`이라고 작성했다. 의도대로 1개로 처리되는 입력과 수량이 잘못되는 입력을 두 가지씩 쓰고, 이유를 설명하라.

**참고 자료**

- [MDN · 필요한 정보를 저장하기 - 변수](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Variables) — 변수와 자료형을 처음 배우는 사람을 위한 설명
- [MDN · Number](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Number) — 수로 나타낼 수 있는 범위와 변환·검사 함수
- [MDN · 널 병합 연산자](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing) — ??와 ||의 차이

<a id="lesson-js-control-flow"></a>

### 2. 조건문과 반복문

핵심 · 45분 · [본문 원본](../../src/content/modules/javascript-basics/js-control-flow.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-control-flow.ts)

**학습 목표:** 조건에 따라 실행할 문장을 선택하는 코드를 기준이 되는 값에서도 맞게 작성하고, 반복문의 실행 순서를 표로 추적해 필요한 횟수만큼 반복하는 코드를 작성한다.

**쓰이는 곳:** 쇼핑몰은 주문 금액이 5만 원 이상일 때만 배송비를 받지 않고, 상품이 열 개이면 같은 모양의 줄을 열 번 표시한다. 이렇게 조건에 따라 다르게 처리하는 일과 같은 일을 반복하는 일은 거의 모든 프로그램에 있다. '5만 원 이상'을 '5만 원 초과'로 잘못 작성하면 정확히 5만 원을 주문한 사람에게만 틀린 금액이 표시된다. 그래서 규칙을 코드로 정확하게 작성하고 확인하는 방법을 배운다.

**본문 절:** 조건에 따라 실행할 문장 선택하기 · 조건을 연결하거나 짧게 작성하기 · 계산하지 않을 경우를 먼저 끝내기 · 정해진 횟수만큼 반복하기 · 저장된 값을 하나씩 읽으며 반복하기 · 횟수를 모를 때 반복하기 · 반복문 안의 반복문

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 배송비 규칙 (JavaScript)
- `ex2` 공연장 좌석표 (JavaScript)

**서술형**

- `d1` 쇼핑몰의 안내문에는 '5만 원 이상 무료 배송'이라고 적혀 있고, 배송비를 정하는 코드는 `if (total > 50000) fee = 0;`이다. `total`은 주문 금액, `fee`는 배송비다. 다음 세 가지에 답하라. 1. 얼마를 주문한 사용자에게 어떤 문제가 생기는가? 2. 코드를 어떻게 고쳐야 하는가? 3. 이런 실수를 찾으려면 어떤 주문 금액 세 개로 확인해야 하며, 그 이유는 무엇인가?

**참고 자료**

- [MDN · 제어 흐름과 에러 처리](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Control_flow_and_error_handling) — `if`와 `switch`의 문법
- [MDN · 루프와 반복](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Loops_and_iteration) — `for`, `while`, `for...of`의 문법과 예

<a id="lesson-js-functions-scope"></a>

### 3. 함수와 스코프

핵심 · 50분 · [본문 원본](../../src/content/modules/javascript-basics/js-functions-scope.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-functions-scope.ts)

**학습 목표:** 값을 전달받아 결과를 반환하는 함수를 작성하고, 변수를 사용할 수 있는 범위를 판정하며, 함수를 다른 함수에 전달해 나중에 실행하게 한다.

**쓰이는 곳:** 웹 페이지에서 저장 버튼을 누르면 저장하는 코드가 실행된다. 이렇게 이름을 붙여 묶어 둔 코드를 함수라 한다. 버튼에는 "누르면 이 함수를 실행한다"고 미리 지정해 둔다. 그런데 나중에 실행하도록 지정하는 코드와 지금 바로 실행하는 코드는 괄호 `()`가 있는지만 다르다. 둘을 구분하지 못하면 버튼을 누르지 않았는데 저장되거나, 버튼을 눌러도 아무 일도 일어나지 않는다.

**본문 절:** 함수를 정의하고 호출하기 · 매개변수의 기본값 · 출력과 반환의 차이 · 화살표 함수 · 함수를 다른 함수에 전달하기 · 함수를 전달할 때는 괄호를 붙이지 않는다 · 변수를 사용할 수 있는 범위: 스코프 · 이름이 같은 변수가 여러 개일 때 · 정의한 줄보다 위에서 호출할 때

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 6

**실습**

- `ex1` 수량 버튼의 계산 (JavaScript)
- `ex2` 검사 함수를 전달해 비밀번호 확인하기 (JavaScript)

**서술형**

- `d1` 저장 버튼을 누르면 작성 중인 내용 `draft`를 저장하려고 한다. 그런데 코드가 `button.addEventListener("click", save(draft))`로 되어 있다. `save`는 `return`이 없는 함수다. 화면을 열 때와 버튼을 누를 때 각각 어떤 일이 일어나는지 쓰고, 버튼을 누를 때 `save`에 `draft`를 전달하도록 고친 코드를 쓰라.

**참고 자료**

- [MDN · 함수](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Functions) — 함수를 정의하고 호출하는 방법, 매개변수, 스코프
- [MDN · 화살표 함수 표현](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Functions/Arrow_functions) — 중괄호와 반환값의 규칙

<a id="lesson-js-arrays"></a>

### 4. 배열과 배열 메서드

핵심 · 50분 · [본문 원본](../../src/content/modules/javascript-basics/js-arrays.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-arrays.ts)

**학습 목표:** 배열에서 원하는 원소를 읽고, map·filter·toSorted·reduce를 연결해 목록에서 필요한 결과를 만든다. 원본 배열을 변경하는 메서드와 새 배열을 만드는 메서드를 구분한다.

**쓰이는 곳:** 쇼핑몰의 상품, 게시판의 댓글, 할 일 앱의 할 일은 모두 같은 종류의 값이 여러 개 모인 목록이다. 목록을 화면에 표시하기 전에는 품절된 상품을 빼고, 가격순으로 정렬하고, 합계를 계산하는 작업이 필요하다. 이 레슨에서는 목록을 배열에 저장하고 이런 작업을 짧은 코드로 처리하는 방법을 배운다.

**본문 절:** 배열 만들기와 원소 읽기 · 함수를 전달해 목록 처리하기 · reduce로 합계 구하기 · 비교 함수로 정렬하기 · 메서드 연결하기 · 원본을 변경하는 메서드

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 6

**실습**

- `ex1` 상품 목록 거르고 정렬하기 (JavaScript)
- `ex2` 장바구니의 합계와 가장 비싼 상품 (JavaScript)

**서술형**

- `d1` 상품 배열 `items`에 머그컵(재고 3개), 접시(재고 0개), 숟가락(재고 12개)이 차례로 들어 있다. 재고가 있는 상품의 이름만 모으려고 `items.map((item) => { if (item.stock > 0) return item.name; })`을 실행했다. 그런데 결과는 `["머그컵", undefined, "숟가락"]`이었다. `undefined`가 들어간 이유를 `map`이 결과를 만드는 방법과 함수의 반환값으로 설명하라. 그리고 재고가 있는 상품의 이름만 저장한 배열을 만드는 코드를 작성하라.

**참고 자료**

- [MDN · Array](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array) — 메서드마다 원본을 변경하는지 정리한 표가 있다
- [MDN · Array.prototype.reduce()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce) — 초깃값이 있을 때와 없을 때의 차이
- [MDN · Array.prototype.toSorted() (영문)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted) — 원본을 변경하지 않고 정렬하는 메서드와 지원하는 브라우저(영문)

<a id="lesson-js-objects-references"></a>

### 5. 객체와 참조

핵심 · 55분 · [본문 원본](../../src/content/modules/javascript-basics/js-objects-references.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-objects-references.ts)

**학습 목표:** 객체를 만들어 속성을 읽고 바꾸며, 한 변수로 바꾼 내용이 다른 변수에서도 바뀌는지 판정하고, 원본을 바꾸지 않는 새 객체와 배열을 만든다.

**쓰이는 곳:** 프로필 편집 창에서 이름을 고치다가 취소 버튼을 눌렀는데, 고친 이름이 그대로 남아 있는 경우가 있다. 편집하기 전에 사본을 만들었다고 생각했지만, 실제로는 원본 데이터 하나를 두 이름으로 사용한 것이 흔한 원인이다. 사본이 따로 만들어졌는지 판단할 수 있어야 이런 문제를 고칠 수 있다.

**본문 절:** 여러 값을 하나로 묶는 객체 · 없을 수도 있는 속성 읽기 · 객체를 다루는 짧은 문법 · 변수에는 객체의 참조가 저장된다 · 얕은 복사와 깊은 복사 · 원본을 바꾸지 않고 새 값 만들기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 8 · 그림 1

**실습**

- `ex1` 원본을 바꾸지 않고 수량 바꾸기 (JavaScript)
- `ex2` 게시글 목록에서 태그 세기 (JavaScript)

**브라우저 실험 · 사본을 바꾸면 원본도 바뀌는가**

1. `a`를 선택한 상태에서 **다음 단계**를 끝까지 누릅니다. 화살표가 가리키는 객체가 모두 몇 개인지 셉니다.
2. `{ ...a }`를 선택합니다. 실행하기 전에, `name`과 `tags` 가운데 원본 `a`에서도 바뀔 것이 무엇인지 예상합니다. 그다음 **다음 단계**를 끝까지 눌러 확인합니다.
3. `structuredClone(a)`를 선택하고 끝까지 실행합니다. `tags`의 화살표가 2번과 어떻게 다른지 비교합니다.

**서술형**

- `d1` 프로필 편집 창의 코드가 `const draft = profile;`로 시작한다. 입력한 내용은 `draft`의 속성에 저장하고, 사용자가 '취소'를 누르면 `draft`를 더 사용하지 않고 `profile`을 다시 표시한다. 그런데 이름을 고치고 취소해도 고친 이름이 표시된다. 그 이유를 설명하라. 그리고 `profile`이 `{ name, links: [...] }` 모양이고 편집 창에서 `links`도 고칠 수 있을 때, 알맞은 복사 방법과 그 이유를 쓰라.

**참고 자료**

- [MDN · 객체로 작업하기](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Working_with_objects) — 객체를 만들고 속성을 다루는 문법
- [MDN · 옵셔널 체이닝](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Optional_chaining) — `?.`을 사용하는 규칙과 예
- [MDN · Window: structuredClone() (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone) — 깊은 복사를 할 수 있는 값과 할 수 없는 값(영문)

<a id="lesson-js-errors-debugging"></a>

### 6. 오류 처리와 디버깅

핵심 · 45분 · [본문 원본](../../src/content/modules/javascript-basics/js-errors-debugging.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-errors-debugging.ts)

**학습 목표:** 콘솔에 표시된 오류에서 이름, 메시지, 위치를 읽어 원인이 있는 줄을 찾는다. 결과가 틀리면 중간값을 출력해 확인할 범위를 좁힌다. 대신할 방법이 있는 오류만 try와 catch로 처리해 기본값이나 안내로 바꾼다.

**쓰이는 곳:** 프로그램이 실행 중에 멈추면 화면에 아무것도 나오지 않거나, 버튼을 눌러도 반응이 없다. 이때 콘솔에는 무엇이 잘못되었고 몇 번째 줄에서 멈췄는지가 표시된다. 이 내용을 읽을 수 있으면 코드를 처음부터 다시 작성하지 않고, 원인이 있는 줄을 찾아 고칠 수 있다.

**본문 절:** 콘솔에 표시된 오류 읽기 · 중간값을 출력해 원인 찾기 · 예외 처리하기: try, catch, finally · 예외 발생시키기: throw · 처리할 오류와 처리하지 않을 오류

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 저장된 설정을 안전하게 읽는 함수 (JavaScript)
- `ex2` 영수증 함수의 실수 네 곳 고치기 (JavaScript)

**서술형**

- `d1` 게시글을 인터넷으로 전송해 저장하는 함수가 있다. 동료가 오류를 없애겠다며 함수의 코드 전체를 `try { … } catch { }`로 감쌌고, `catch` 블록은 비워 두었다. 이 방법의 문제를 두 가지 쓰고, 인터넷 연결이 끊긴 경우만 처리하도록 바꾸는 방법을 설명하라.

**참고 자료**

- [MDN · 무엇이 잘못되었을까? JavaScript 문제 해결](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/What_went_wrong) — 오류를 읽고 고치는 연습
- [MDN · JavaScript 오류 참고서 (영문)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors) — 오류 메시지별 원인과 해결 방법(영문)
- [Chrome DevTools · JavaScript 디버깅](https://developer.chrome.com/docs/devtools/javascript?hl=ko) — 중단점으로 실행을 멈추고 변수의 값을 확인하는 방법

## 보충 레슨

<a id="lesson-js-closures-this"></a>

### 7. 클로저와 this

보충 · 50분 · [본문 원본](../../src/content/modules/javascript-basics/js-closures-this.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-closures-this.ts)

**학습 목표:** 함수 안의 변수에 값을 저장해 두고 바깥 코드가 직접 바꾸지 못하게 만들며, 함수를 호출하는 형식을 보고 `this`의 값을 판정한다.

**쓰이는 곳:** 결제 버튼을 빠르게 두 번 누르면 결제가 두 번 실행될 수 있다. 이를 막으려면 이미 실행했는지를 저장해 두고, 다른 코드가 그 값을 실수로 바꾸지 못하게 해야 한다. 이 레슨에서는 그런 함수를 만드는 방법을 배운다. 객체에서는 제대로 동작하던 메서드가 다른 곳에 전달되면 오류를 내는 이유와 고치는 방법도 다룬다.

**본문 절:** 함수가 끝난 뒤에도 유지되는 변수 · 값의 사본이 아니라 변수를 사용한다 · 실행 횟수를 제한하는 함수 · this는 호출하는 형식에 따라 정해진다 · 메서드를 콜백으로 전달할 때 · this 없이 클로저로 만들기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 6

**실습**

- `ex1` 한 번만 실행되는 결제 함수 (JavaScript)
- `ex2` 잔액을 직접 바꿀 수 없는 지갑 (JavaScript)

**서술형**

- `d1` 1초마다 `sec`을 1씩 늘리려고 객체 `timer`를 만들었다. 속성은 `sec: 0`이고, 메서드는 `start() { setInterval(this.tick, 1000); }`과 `tick() { this.sec++; }`이다. `setInterval(함수, 1000)`은 1,000밀리초(1초)마다 함수를 호출하는 내장 함수다. 그런데 `timer.start()`를 호출해도 `timer.sec`은 0에서 늘지 않는다. 그 이유를 설명하고, `start`를 고친 코드를 작성하라.

**참고 자료**

- [MDN · 클로저](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Closures) — 클로저의 규칙과 사용하는 예
- [MDN · this](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/this) — 호출하는 형식마다 this가 정해지는 규칙

## 심화 레슨

<a id="lesson-js-classes-prototypes"></a>

### 8. 클래스와 프로토타입

심화 · 40분 · [본문 원본](../../src/content/modules/javascript-basics/js-classes-prototypes.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-classes-prototypes.ts)

**학습 목표:** 클래스로 값과 메서드를 함께 정의해 객체를 여러 개 만들고, 객체에서 메서드를 찾는 순서를 프로토타입으로 설명하며, 값이 바뀌면 등록된 함수를 호출하는 객체를 만든다.

**쓰이는 곳:** 속성과 메서드가 같은 객체가 수십 개 필요할 때 객체를 하나씩 작성하면 코드가 길어지고, 고칠 때도 모두 고쳐야 한다. 클래스를 쓰면 객체의 구성을 한 번만 정의하고 필요한 만큼 만들 수 있다. 배열처럼 JavaScript가 기본으로 제공하는 객체도 같은 방식으로 동작한다. 그래서 이 레슨을 마치면 어떤 배열에서도 `map`을 쓸 수 있는 이유를 설명할 수 있다.

**본문 절:** 구성이 같은 객체를 여러 개 만들기 · 클래스 안에서만 사용하는 속성 · 메서드를 찾는 순서 · 값이 바뀌면 등록된 함수를 호출하는 객체 · 클래스를 사용하는 기준

**구성:** 확인 문제 3 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 4

**실습**

- `ex1` 값이 바뀌면 등록된 함수를 호출하는 저장소 (JavaScript)

**서술형**

- `d1` 인스턴스를 1만 개 만드는 클래스에 함수 세 개가 필요하다. 첫째 방법은 `save() { … }`처럼 클래스의 메서드로 정의하는 것이다. 둘째 방법은 생성자에서 `this.save = () => { … };`처럼 화살표 함수를 속성에 저장하는 것이다. 두 방법에서 함수가 각각 모두 몇 개 만들어지는지 비교하고, 둘째 방법이 더 알맞은 경우를 하나 쓰라.

**참고 자료**

- [MDN · Classes](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Classes) — 클래스의 문법과 비공개 필드
- [MDN · 상속과 프로토타입](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain) — 프로토타입에서 속성을 찾는 순서

## 백지 복습

1. `"5" + 1`, `"5" - 1`, `Number("")`, `0 || 7`, `0 ?? 7`의 결과를 쓰고 이유를 한 줄씩 설명하라.
2. `button.addEventListener("click", save)`와 `button.addEventListener("click", save())`의 차이를 `save`가 실행되는 시점과 전달되는 값으로 설명하라.
3. `map`, `filter`, `find`, `reduce`가 각각 무엇을 반환하는지 쓰고, `sort`와 `toSorted`의 차이를 설명하라.
4. 배열이 들어 있는 객체 `a`를 `const b = a`, `const b = { ...a }`, `const b = structuredClone(a)`로 각각 복사했다. `b` 안의 배열을 바꾸면 `a` 안의 배열도 바뀌는지 각각 쓰라.
5. 프로그램을 실행하다가 `Cannot read properties of undefined (reading 'x')`라는 오류가 났다. 원인을 찾는 순서를 쓰라.
