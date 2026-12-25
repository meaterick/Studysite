<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# JS-1 JavaScript 기초

[전체 목차](README.md) · 트랙 JS JavaScript · [모듈 원본](../../src/content/modules/javascript-basics/index.ts)

값과 자료형, 조건과 반복, 함수, 배열과 객체, 오류를 읽는 법을 익혀 데이터를 원하는 모양으로 바꾼다.

## 목표 문제

장바구니 화면을 열면 합계가 240003000원으로 나온다. 정렬 단추를 누르면 다른 화면의 순서까지 바뀌고, 편집을 취소해도 이름이 고쳐져 있다. 문자열과 수, 원본을 바꾸는 메서드, 참조의 세 가지 규칙으로 이 문제들의 원인을 찾아 고친다.

## 학습 목표

- 값의 자료형을 구분하고 입력 칸에서 읽은 글을 수로 바꾸어 계산한다.
- 조건과 반복으로 규칙을 옮기고, 경계의 값에서 맞는지 확인한다.
- 함수를 값으로 넘기는 것과 실행하는 것을 구분하고, 이름이 보이는 범위를 판정한다.
- 배열 메서드를 이어 목록을 거르고 정렬하고 요약한다.
- 참조와 복사를 구분하고, 원본을 바꾸지 않는 새 배열과 객체를 만든다.

## 완료 점검

상품 목록을 거르고 정렬해 이름만 꺼내고, 원본을 바꾸지 않고 장바구니의 수량을 고치는 함수를 작성해 실습 항목을 모두 통과했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [값과 변수](#lesson-js-values-variables) | 핵심 | 45분 | — |
| 2 | [조건문과 반복문](#lesson-js-control-flow) | 핵심 | 40분 | — |
| 3 | [함수와 스코프](#lesson-js-functions-scope) | 핵심 | 40분 | — |
| 4 | [배열과 배열 메서드](#lesson-js-arrays) | 핵심 | 40분 | — |
| 5 | [객체와 참조](#lesson-js-objects-references) | 핵심 | 40분 | — |
| 6 | [오류 처리와 디버깅](#lesson-js-errors-debugging) | 핵심 | 35분 | — |
| 7 | [클로저와 this](#lesson-js-closures-this) | 보충 | 40분 | — |
| 8 | [클래스와 프로토타입](#lesson-js-classes-prototypes) | 심화 | 30분 | — |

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

- `d1` 수량을 입력하는 칸에서 읽은 문자열이 `text`에 들어 있다. 칸을 비워 두면 `Number("")`가 0이 되어 0개를 주문하게 되므로, 비워 둔 경우 1개로 처리하려고 `Number(text) || 1`이라고 작성했다. 이 코드가 의도대로 동작하는 입력과 문제가 되는 입력을 두 가지씩 쓰라.

**참고 자료**

- [MDN · 필요한 정보를 저장하기 - 변수](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/Variables) — 변수와 자료형을 처음 배우는 사람을 위한 설명
- [MDN · Number](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Number) — 수로 나타낼 수 있는 범위와 변환·검사 함수
- [MDN · 널 병합 연산자](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing) — ??와 ||의 차이

<a id="lesson-js-control-flow"></a>

### 2. 조건문과 반복문

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-basics/js-control-flow.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-control-flow.ts)

**학습 목표:** 경곗값이 정확한 조건문을 쓰고, 반복문의 시작·조건·증가를 추적해 원하는 만큼만 되풀이하는 코드를 만든다.

**쓰이는 곳:** 배송비 규칙, 등급, 표의 행과 열처럼 화면에 보이는 규칙은 대부분 조건과 반복이다. '이상'과 '초과'를 하나만 바꿔 써도 경계에 있는 사용자에게 다른 금액이 보인다.

**본문 절:** 조건에 따라 나누기 · 먼저 돌려보내기 · 정해진 횟수만큼 되풀이하기 · 하나씩 꺼내며 되풀이하기 · 반복 안의 반복

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 배송비 규칙 (JavaScript)
- `ex2` 공연장 좌석표 (JavaScript)

**서술형**

- `d1` `if (total > 50000) fee = 0;`이라는 배송비 코드가 있다. 안내문에는 '5만 원 이상 무료 배송'이라고 적혀 있다. 어떤 사용자에게 문제가 생기는지 쓰고, 이런 실수를 찾기 위해 어떤 값들로 확인할지 세 개를 골라 까닭과 함께 쓰라.

**참고 자료**

- [MDN · 제어 흐름과 에러 처리](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Control_flow_and_error_handling) — 조건문과 switch의 문법
- [MDN · 루프와 반복](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Loops_and_iteration) — for, while, for...of의 문법과 예

<a id="lesson-js-functions-scope"></a>

### 3. 함수와 스코프

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-basics/js-functions-scope.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-functions-scope.ts)

**학습 목표:** 함수를 만들어 값을 주고받고, 이름이 보이는 범위를 판정하며, 함수를 다른 함수에 값으로 넘긴다.

**쓰이는 곳:** 버튼을 눌렀을 때 할 일은 '함수'로 적어 브라우저에 넘긴다. 넘기는 것과 실행하는 것을 구분하지 못하면 누르지 않았는데 저장되고, 눌러도 아무 일이 없는 화면이 된다.

**본문 절:** 받는 값과 돌려주는 값 · 화살표 함수 · 함수도 값이다 · 이름이 보이는 범위: 스코프 · 부르는 순서

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 수량 단추의 계산 (JavaScript)
- `ex2` 검사 함수를 넘겨 비밀번호 확인하기 (JavaScript)

**서술형**

- `d1` 저장 버튼의 코드가 `button.addEventListener("click", save(draft))`로 되어 있다. 화면을 열 때와 버튼을 누를 때 어떤 일이 일어나는지 쓰고, `draft`를 넘기면서 바르게 고친 코드를 쓰라.

**참고 자료**

- [MDN · 함수](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Functions) — 선언, 표현식, 매개변수, 스코프
- [MDN · 화살표 함수 표현](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Functions/Arrow_functions) — 중괄호와 반환값의 규칙

<a id="lesson-js-arrays"></a>

### 4. 배열과 배열 메서드

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-basics/js-arrays.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-arrays.ts)

**학습 목표:** map, filter, sort, reduce를 이어 목록을 원하는 모양으로 바꾸고, 원본을 바꾸는 메서드와 새 배열을 만드는 메서드를 구분한다.

**쓰이는 곳:** 상품 목록, 댓글, 할 일은 모두 배열로 온다. 화면에 그리기 전에 거르고 정렬하는 일은 거의 언제나 배열 메서드 몇 개를 이은 한 줄이다.

**본문 절:** 만들고 꺼내기 · 함수를 넘겨 목록을 바꾸기 · 이어 쓰기 · 정렬은 비교 함수와 함께 · 원본을 바꾸는 것과 새로 만드는 것

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 상품 목록 거르고 정렬하기 (JavaScript)
- `ex2` 장바구니의 합계와 가장 비싼 상품 (JavaScript)

**서술형**

- `d1` `items.map((item) => { if (item.stock > 0) return item.name; })`의 결과가 `["머그컵", undefined, "숟가락"]`이다. undefined가 들어가는 까닭을 map의 성질로 설명하고, 재고가 있는 상품의 이름만 담는 코드를 쓰라.

**참고 자료**

- [MDN · Array](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array) — 메서드마다 원본을 바꾸는지 적힌 표가 있다
- [MDN · Array.prototype.reduce()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce) — 시작값이 있을 때와 없을 때의 차이
- [MDN · Array.prototype.toSorted() (영문)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted) — 원본을 두고 정렬하는 메서드와 지원하는 브라우저(영문)

<a id="lesson-js-objects-references"></a>

### 5. 객체와 참조

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-basics/js-objects-references.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-objects-references.ts)

**학습 목표:** 객체를 만들고 꺼내 쓰며, 변수에 담긴 것이 참조임을 이용해 어떤 변경이 다른 변수에도 보이는지 판정하고 원본을 바꾸지 않는 새 값을 만든다.

**쓰이는 곳:** 취소 버튼을 눌렀는데 고친 내용이 그대로 남아 있다면, 되돌릴 사본이 사실은 원본과 같은 객체였을 가능성이 크다.

**본문 절:** 이름으로 꺼내는 묶음 · 짧게 쓰는 문법 · 변수에는 참조가 들어 있다 · 얕은 복사와 깊은 복사 · 원본을 두고 새 값 만들기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4 · 그림 1

**실습**

- `ex1` 원본을 두고 수량 바꾸기 (JavaScript)
- `ex2` 글 목록에서 태그 세기 (JavaScript)

**브라우저 실험 · 사본에서 바꾼 내용이 원본에도 보이는가**

1. `a`를 고른 채 **다음 단계**를 끝까지 누르고, 화살표가 가리키는 상자의 수를 셉니다.
2. `{ ...a }`로 바꾸기 전에, `name`과 `tags` 가운데 원본에도 바뀐 내용이 보일 것을 예상하십시오. 그다음 끝까지 실행해 확인합니다.
3. `structuredClone(a)`에서는 무엇이 달라지는지 확인합니다.

**서술형**

- `d1` 프로필 편집 창이 `const draft = profile;`로 시작한다. 사용자가 이름을 고치고 '취소'를 누르면 `draft`를 버린다. 그래도 이름이 바뀌어 있는 까닭을 설명하고, `profile`이 `{ name, links: [...] }` 모양일 때 알맞은 복사 방법과 그 까닭을 쓰라.

**참고 자료**

- [MDN · 객체로 작업하기](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Working_with_objects) — 객체를 만들고 속성을 다루는 문법
- [MDN · 옵셔널 체이닝](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Optional_chaining) — ?.의 규칙과 쓰임
- [MDN · Window: structuredClone() (영문)](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone) — 깊은 복사로 옮길 수 있는 값과 없는 값(영문)

<a id="lesson-js-errors-debugging"></a>

### 6. 오류 처리와 디버깅

핵심 · 35분 · [본문 원본](../../src/content/modules/javascript-basics/js-errors-debugging.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-errors-debugging.ts)

**학습 목표:** 오류 문장에서 이름·까닭·위치를 읽어 원인을 좁히고, 처리할 수 있는 오류만 try/catch로 잡아 알맞은 값이나 안내로 바꾼다.

**쓰이는 곳:** 화면이 하얗게 멈췄을 때 콘솔에는 거의 언제나 한 줄의 답이 있다. 그 줄을 읽는 사람은 1분 만에 고치고, 읽지 않는 사람은 코드를 처음부터 다시 쓴다.

**본문 절:** 오류 문장 읽기 · 반씩 좁히기 · 잡아서 처리하기 · 직접 알리기: throw · 무엇을 잡고 무엇을 두는가

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 깨진 설정에도 멈추지 않는 화면 (JavaScript)
- `ex2` 영수증 함수의 실수 네 곳 고치기 (JavaScript)

**서술형**

- `d1` 동료가 오류를 없애겠다며 저장 함수 전체를 `try { … } catch { }`로 감쌌다. 이렇게 하면 생기는 문제를 두 가지 쓰고, 통신이 끊긴 경우만 처리하도록 바꾸는 방법을 설명하라.

**참고 자료**

- [MDN · 무엇이 잘못되었을까? JavaScript 문제 해결](https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Scripting/What_went_wrong) — 오류를 읽고 고치는 연습
- [MDN · JavaScript 오류 참고서 (영문)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors) — 오류 문장마다 까닭과 고치는 법(영문)
- [Chrome DevTools · JavaScript 디버깅](https://developer.chrome.com/docs/devtools/javascript?hl=ko) — 중단점으로 멈추고 값을 보는 방법

## 보충 레슨

<a id="lesson-js-closures-this"></a>

### 7. 클로저와 this

보충 · 40분 · [본문 원본](../../src/content/modules/javascript-basics/js-closures-this.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-closures-this.ts)

**학습 목표:** 함수가 만들어진 자리의 변수를 기억하는 성질로 상태를 숨기고, 호출하는 모양에 따라 this가 무엇이 되는지 판정한다.

**쓰이는 곳:** 이벤트에 넘긴 메서드가 '누를 때마다 undefined의 속성을 읽을 수 없다'며 멈추는 일은 this 때문이다. 버튼을 두 번 눌러도 결제가 한 번만 되게 하는 코드는 클로저로 쓴다.

**본문 절:** 만들어진 자리를 기억하는 함수 · 한 번만 실행하기 · this는 부르는 모양이 정한다

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 한 번만 실행되는 결제 함수 (JavaScript)
- `ex2` 안을 고칠 수 없는 지갑 (JavaScript)

**서술형**

- `d1` `const timer = { sec: 0, start() { setInterval(this.tick, 1000); }, tick() { this.sec++; } };`에서 `timer.start()`를 불러도 `sec`이 늘지 않는다. 까닭을 설명하고 고친 코드를 쓰라.

**참고 자료**

- [MDN · 클로저](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Closures) — 클로저의 규칙과 쓰임
- [MDN · this](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/this) — 부르는 모양마다 this가 정해지는 규칙

## 심화 레슨

<a id="lesson-js-classes-prototypes"></a>

### 8. 클래스와 프로토타입

심화 · 30분 · [본문 원본](../../src/content/modules/javascript-basics/js-classes-prototypes.ts) · [실습 원본](../../src/content/modules/javascript-basics/labs/js-classes-prototypes.ts)

**학습 목표:** 클래스로 상태와 동작을 묶고, 메서드를 찾는 순서를 프로토타입으로 설명하며, 바뀌었음을 알리는 객체를 만든다.

**쓰이는 곳:** 브라우저의 모든 요소와 이벤트는 클래스로 만든 객체다. '바뀌면 알려 주는 객체'의 구조를 알면 이벤트와 상태 관리 도구가 하는 일이 같은 모양으로 보인다.

**본문 절:** 같은 모양의 객체를 여러 개 만들기 · 메서드는 어디에 있는가 · 바뀌면 알려 주는 객체 · 클래스가 필요한 때

**구성:** 확인 문제 3 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 3

**실습**

- `ex1` 바뀌면 알려 주는 저장소 (JavaScript)

**서술형**

- `d1` 배열을 쓰는 1만 개의 객체에 메서드 세 개를 만들어야 한다. 클래스의 메서드로 두는 것과 `constructor`에서 `this.save = () => { … }`로 넣는 것의 차이를 함수가 몇 개 생기는지로 설명하고, 뒤의 방법이 나은 경우를 하나 쓰라.

**참고 자료**

- [MDN · Classes](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Classes) — 클래스의 문법과 #으로 시작하는 속성
- [MDN · 상속과 프로토타입](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain) — 속성을 찾는 순서

## 백지 복습

1. `"5" + 1`, `"5" - 1`, `Number("")`, `0 || 7`, `0 ?? 7`의 결과를 쓰고 까닭을 한 줄씩 설명하라.
2. `addEventListener("click", save)`와 `addEventListener("click", save())`의 차이를 쓰라.
3. `map`, `filter`, `find`, `reduce`가 각각 무엇을 돌려주는지 쓰고, `sort`와 `toSorted`의 차이를 설명하라.
4. `const b = a`, `{ ...a }`, `structuredClone(a)`에서 안쪽 배열이 함께 쓰이는지 각각 쓰라.
5. 오류 문장 `Cannot read properties of undefined (reading 'x')`를 만났을 때 원인을 찾는 순서를 쓰라.
