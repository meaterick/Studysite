<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# JS-3 함수와 알고리즘

[전체 목차](README.md) · 트랙 JS JavaScript · [모듈 원본](../../src/content/modules/javascript-patterns/index.ts)

몇 단계까지 이어지는지 모르는 자료를 처리하고, 작은 함수를 조합해 필요한 함수를 만들며, 자료가 늘어도 처리 시간이 크게 늘지 않는 방법을 선택한다.

## 목표 문제

댓글마다 답글을 달 수 있고, 그 답글에도 다시 답글을 달 수 있는 게시판이 있다. 댓글이 200개일 때는 바로 표시되던 화면이 2만 개가 되자 몇 초씩 멈춘다.

이 모듈에서는 답글이 몇 단계까지 이어지는지 몰라도 모든 댓글을 빠짐없이 처리하는 방법을 먼저 배운다. 그다음 앞의 열 개만 먼저 처리하는 방법과 작성자별 댓글 수를 빠르게 구하는 방법을 배워, 화면이 멈추는 문제를 해결한다.

## 학습 목표

- 몇 단계까지 이어지는지 모르는 자료를 재귀(함수가 자기 자신을 호출하는 방식)로 처리해 합계를 구하고, 항목을 찾고, 새 자료를 만든다.
- 함수를 전달받거나 반환하는 함수로 정렬 기준과 입력 검사 규칙을 조합한다.
- 제너레이터(값을 요청할 때마다 하나씩 만드는 함수)로 끝이 없거나 큰 자료에서 필요한 만큼만 처리한다.
- 자료가 늘어날 때 연산 횟수가 몇 배로 늘어나는지 계산한다. 정렬, 이진 탐색(정렬된 자료에서 찾을 범위를 절반씩 줄이는 방법), Map 가운데 알맞은 방법을 선택한다.

## 완료 점검

답글이 여러 단계로 이어진 댓글을 재귀로 처리해 하나의 목록으로 만들고, 작성자와 시각을 차례로 비교하는 함수로 정렬했다. 앞의 열 개만 계산하는 제너레이터를 만들고, 목록을 한 번만 반복해 작성자별 댓글 수를 구했다. 댓글이 늘어날 때 각 단계의 연산 횟수가 어떻게 늘어나는지 설명할 수 있다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [재귀와 트리 구조의 데이터](#lesson-js-recursion-trees) | 핵심 | 50분 | — |
| 2 | [고차 함수: 함수를 반환하는 함수](#lesson-js-higher-order) | 핵심 | 45분 | — |
| 3 | [반복과 제너레이터](#lesson-js-iterators-generators) | 핵심 | 55분 | — |
| 4 | [찾기와 정렬의 비용](#lesson-js-search-sort-cost) | 핵심 | 50분 | — |
| 5 | [속성의 설정값과 Proxy](#lesson-js-property-proxy) | 보충 | 45분 | — |
| 6 | [상속과 합성](#lesson-js-inheritance-composition) | 심화 | 55분 | — |

## 핵심 레슨

<a id="lesson-js-recursion-trees"></a>

### 1. 재귀와 트리 구조의 데이터

핵심 · 50분 · [본문 원본](../../src/content/modules/javascript-patterns/js-recursion-trees.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-recursion-trees.ts)

**학습 목표:** 폴더 안의 폴더처럼 몇 단계까지 이어지는지 모르는 데이터를 자기 자신을 호출하는 함수로 처리해, 합계를 구하고 항목을 찾고 새 구조를 만든다.

**쓰이는 곳:** 폴더 안의 폴더, 답글의 답글, 메뉴의 하위 메뉴는 몇 단계까지 이어지는지 미리 알 수 없다. 반복문을 두 번 중첩하면 두 단계까지만 처리하고 그 아래의 항목은 처리하지 못한다. 단계가 몇 개이든 같은 코드로 모든 항목을 처리하는 방법이 필요하다.

**본문 절:** 여러 단계로 이어진 데이터 · 자기 자신을 호출하는 함수 · 호출 하나가 할 일과 실행 순서 · 인자로 전달할 값과 반환할 값 · 호출 깊이의 한계

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 댓글 트리의 답글 수, 깊이, 검색 (JavaScript)
- `ex2` 부모의 id가 저장된 목록을 트리로 바꾸기 (JavaScript)

**브라우저 실험 · 재귀 함수의 호출과 반환 순서**

1. 다음 단계를 누르면서 "호출 스택(맨 위가 현재 실행 중)"을 확인하십시오. 아직 끝나지 않은 함수 호출의 목록입니다. 호출이 가장 많을 때 몇 개인지, 그때 대기하는 폴더의 `sum`이 얼마인지 기록하십시오.
2. `산.jpg`의 호출이 200을 반환한 뒤 어느 폴더의 `sum`이 바뀌는지 확인하십시오.
3. `totalSize(사진)`이 끝나기 전에 `일정.txt`의 호출이 시작되는지 확인하십시오.

**서술형**

- `d1` 게시판의 댓글은 `id`와 답글의 배열 `replies`가 있는 객체이고, 답글도 같은 구조다. 다음 함수 `find`는 댓글의 배열 `list`에서 `id`가 같은 댓글을 찾으려고 작성했다. 그런데 맨 위의 댓글은 찾지만, 답글의 `id`로 찾으면 `undefined`를 반환한다. 원인을 설명하고 코드를 고치라. `function find(list, id) { for (const c of list) { if (c.id === id) return c; find(c.replies, id); } }`

**참고 자료**

- [javascript.info · 재귀와 스택](https://ko.javascript.info/recursion) — 재귀 함수의 실행 과정과 재귀로 처리하는 데이터의 예
- [MDN · Recursion](https://developer.mozilla.org/en-US/docs/Glossary/Recursion) — 재귀의 정의와 짧은 예 (영문)
- [MDN · Array.prototype.flatMap()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/flatMap) — 함수가 반환한 배열들의 원소를 하나의 배열로 이어 붙이는 메서드

<a id="lesson-js-higher-order"></a>

### 2. 고차 함수: 함수를 반환하는 함수

핵심 · 45분 · [본문 원본](../../src/content/modules/javascript-patterns/js-higher-order.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-higher-order.ts)

**학습 목표:** 함수를 반환하는 함수를 작성해 정렬 기준과 입력 검사 규칙을 조합하고, 계산한 결과를 저장해 다시 사용하는 함수를 만든다.

**쓰이는 곳:** 상품 목록을 가격순, 이름순, 최신순으로 정렬하고 오름차순과 내림차순을 모두 지원하려면, 두 상품의 순서를 정하는 함수가 여섯 개 필요하다. 여섯 함수의 코드는 대부분 같다. 무엇을 비교할지와 어느 방향으로 정렬할지를 별도의 함수로 나누어 조합하면, 새 기준을 한 줄로 추가할 수 있다.

**본문 절:** 함수를 반환하는 함수 · 비교 함수 조합하기 · 여러 함수를 차례로 적용하기 · 계산한 결과를 저장해 다시 사용하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 정렬 기준을 조합하는 비교 함수 (JavaScript)
- `ex2` 입력 검사 규칙과 메모이제이션 (JavaScript)

**서술형**

- `d1` 화면의 시계에 현재 시각을 표시하려고 본문의 `memoize`로 함수 `now`를 만들고, 1초마다 `now()`를 호출했다. 코드는 `const now = memoize(() => new Date().toLocaleTimeString());`이다. `toLocaleTimeString()`은 시각을 문자열로 반환하는 메서드다. 그런데 처음 표시한 시각이 바뀌지 않는다. 이유를 설명하고, 메모이제이션을 적용해도 되는 함수의 조건 두 가지를 쓰라.

**참고 자료**

- [Eloquent JavaScript · Higher-Order Functions](https://eloquentjavascript.net/05_higher_order.html) — 고차 함수로 반복되는 코드를 줄이는 예 (영문)
- [MDN · 클로저](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Closures) — 반환된 함수가 바깥 함수의 변수를 계속 사용하는 규칙
- [MDN · Array.prototype.toSorted()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted) — 비교 함수가 반환하는 값의 규칙

<a id="lesson-js-iterators-generators"></a>

### 3. 반복과 제너레이터

핵심 · 55분 · [본문 원본](../../src/content/modules/javascript-patterns/js-iterators-generators.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-iterators-generators.ts)

**학습 목표:** 값을 하나씩 만드는 제너레이터를 작성하고, 끝이 없거나 큰 자료에서 필요한 만큼만 처리할 수 있다.

**쓰이는 곳:** 기록 백만 줄에서 오류 열 줄만 표시하려고 한다. 백만 줄을 모두 변환한 뒤에 오류를 찾으면 필요하지 않은 줄을 처리하는 데 대부분의 시간을 쓴다. 한 줄씩 처리하다가 열 줄을 찾은 순간 멈추면 이 시간을 줄일 수 있다.

**본문 절:** for...of가 값을 하나씩 얻는 방법 · 제너레이터: 멈췄다가 이어서 실행하는 함수 · 끝이 없는 값에서 필요한 만큼만 얻기 · 반복자의 메서드와 배열의 메서드 · 트리의 항목을 차례로 내보내기 · 직접 만든 객체를 반복 가능하게 만들기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5 · 그림 1

**실습**

- `ex1` 수의 범위와 묶음 만들기 (JavaScript)
- `ex2` 필요한 쪽만 읽기 (JavaScript)

**브라우저 실험 · 필요한 만큼만 처리하기**

1부터 1씩 늘어나는 수를 제곱하고, 그 결과가 짝수인 값을 앞에서부터 몇 개 얻는 작업입니다. 배열의 메서드와 제너레이터가 이 작업을 처리하는 순서를 비교합니다.

1. "수의 개수"를 8개, "필요한 짝수"를 2개로 설정하십시오. "방법"을 바꾸면서 두 방법의 "처리 횟수"를 비교하십시오.
2. 셀의 숫자는 그 작업을 처리한 순서입니다. 이 숫자를 보고, 두 방법이 제곱과 검사를 어떤 순서로 하는지 설명하십시오.
3. "수의 개수"를 12개로 늘리십시오. 두 방법의 "처리 횟수"는 각각 얼마나 늘어납니까?

**서술형**

- `d1` 제너레이터 `readLines`는 기록을 한 줄씩 내보낸다. 오류가 있는 줄의 개수를 출력한 뒤 그 줄들을 화면에 표시하려고 다음 순서로 코드를 작성했다. 1. `const errors = readLines().filter((line) => line.includes("ERROR"));` 2. `console.log([...errors].length);` 3. `for (const line of errors) show(line);` `show`는 전달받은 줄을 화면에 표시하는 함수다. 개수는 맞게 출력되지만 화면에는 아무 줄도 표시되지 않는다. 이렇게 되는 이유와 고치는 방법 두 가지를 쓰라.

**참고 자료**

- [javascript.info · 제너레이터](https://ko.javascript.info/generators) — yield와 yield*의 동작
- [MDN · 반복 프로토콜](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Iteration_protocols) — next와 Symbol.iterator가 지켜야 하는 규칙
- [MDN · Iterator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator) — map, filter, take와 지원하는 브라우저 (영문)

<a id="lesson-js-search-sort-cost"></a>

### 4. 찾기와 정렬의 비용

핵심 · 50분 · [본문 원본](../../src/content/modules/javascript-patterns/js-search-sort-cost.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-search-sort-cost.ts)

**학습 목표:** 자료의 수에 따라 연산 횟수가 몇 배로 늘어나는지 계산하고, 이진 탐색과 Map·Set으로 횟수를 줄인다.

**쓰이는 곳:** 회원 100명으로 시험할 때는 바로 표시되던 화면이, 회원이 2만 명인 실제 사이트에서는 몇 초씩 멈춘다. 코드는 같지만 회원을 두 명씩 모두 비교하고 있었다. 회원이 200배가 되면 비교 횟수는 200배가 아니라 $200 \times 200$, 곧 약 4만 배가 된다. 이런 문제를 미리 찾으려면 자료의 수에 따라 횟수가 어떻게 늘어나는지 계산할 수 있어야 한다.

**본문 절:** 시간 대신 연산 횟수를 센다 · 시간 복잡도와 O 표기 · 메서드 안에서 일어나는 반복 · 이진 탐색: 찾을 범위를 절반씩 줄인다 · 찾는 방법을 선택하는 기준

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 정렬된 배열에서 범위에 속한 값 세기 (JavaScript)
- `ex2` 중첩 반복을 반복 한 번으로 바꾸기 (JavaScript)

**브라우저 실험 · 자료의 수에 따른 연산 횟수**

1. 항목이 100개일 때와 1,000개일 때 네 방법의 횟수를 기록하고, 각각 몇 배가 됐는지 계산하십시오.
2. '두 개씩 모두 비교하기'가 1초를 넘기 시작하는 항목의 수를 찾으십시오.
3. 항목이 10개에서 100,000개로 1만 배가 될 때 이진 탐색의 횟수는 몇 번에서 몇 번으로 늘어납니까?

**서술형**

- `d1` 주문 2만 건을 표시하는 화면이 몇 초씩 멈춘다. 이 화면은 주문마다 `products.find((p) => p.id === order.productId)`를 호출해 상품 1만 개 가운데 하나를 찾고 그 이름을 표시한다. ① 비교가 가장 많을 때의 횟수를 계산하고, ② 횟수를 줄인 코드를 쓰고, ③ 고친 뒤의 횟수를 쓰라.

**참고 자료**

- [Big-O Cheat Sheet](https://www.bigocheatsheet.com/) — 자료 구조별 시간 복잡도를 정리한 표 (영문)
- [MDN · 키 기반 컬렉션](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Keyed_collections) — Map과 Set의 용도와 사용 방법
- [MDN · Array.prototype.sort()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) — 배열을 정렬하는 메서드와 비교 함수의 작성 방법

## 보충 레슨

<a id="lesson-js-property-proxy"></a>

### 5. 속성의 설정값과 Proxy

보충 · 45분 · [본문 원본](../../src/content/modules/javascript-patterns/js-property-proxy.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-property-proxy.ts)

**학습 목표:** 속성마다 대입·열거·삭제를 허용할지 정하고, Proxy로 속성을 읽거나 쓰는 동작을 가로채 값을 검사하거나 변경을 알린다.

**쓰이는 곳:** 장바구니의 수량을 바꾸면 합계와 화면도 함께 바뀌어야 한다. 값을 바꿀 때마다 화면을 고치는 코드를 직접 실행하면, 한 곳만 빠뜨려도 화면에 이전 값이 남는다. 값을 대입하는 순간에 정해 둔 코드가 자동으로 실행되면 이런 문제를 막을 수 있다. Vue처럼 화면을 만드는 도구가 이 방법을 사용한다.

**본문 절:** 속성마다 저장되는 세 가지 설정값 · 읽을 때마다 계산하는 속성 · Proxy: 읽기와 쓰기를 가로챈다 · 안쪽 객체와 배열을 바꿀 때 · 사용하기 전에 확인할 점

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 안쪽까지 고정하기와 읽기 전용 Proxy (JavaScript)
- `ex2` 변경된 속성의 경로를 알리는 Proxy (JavaScript)

**서술형**

- `d1` `state`는 `{ user: { name: "하나" } }`를 감싼 Proxy다. `handler`에는 `set(target, key, value) { render(); return Reflect.set(target, key, value); }`만 있다. `render()`는 `state`를 읽어 화면에 이름을 표시한다. ① `state.user.name = "두리"`를 실행하면 `render`가 실행되지 않는다. ② `state.user = { name: "두리" }`를 실행하면 화면에 이전 이름이 표시된다. 두 문제의 이유와 고치는 방법을 각각 쓰라.

**참고 자료**

- [MDN · Proxy](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Proxy) — Proxy의 사용 방법과 가로챌 수 있는 동작의 목록
- [javascript.info · 프로퍼티 플래그와 설명자](https://ko.javascript.info/property-descriptors) — 속성의 세 가지 설정값과 동작 예제
- [Vue.js · Reactivity in Depth](https://vuejs.org/guide/extras/reactivity-in-depth.html) — Vue가 Proxy로 값의 변경을 화면에 반영하는 원리 (영문)

## 심화 레슨

<a id="lesson-js-inheritance-composition"></a>

### 6. 상속과 합성

심화 · 55분 · [본문 원본](../../src/content/modules/javascript-patterns/js-inheritance-composition.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-inheritance-composition.ts)

**학습 목표:** 클래스를 상속해 오류의 종류를 구분하고, 객체의 메서드를 유지하면서 기능을 추가하는 함수를 작성할 수 있다. 상속과 합성 가운데 알맞은 방법을 선택하고 그 이유를 설명할 수 있다.

**쓰이는 곳:** 데이터를 저장하는 코드에 사용 기록 남기기, 오래된 데이터 지우기, 데이터 이름 구분하기를 추가하는 경우가 있다. 세 기능을 각각 사용하거나 사용하지 않는 조합은 모두 8가지다. 조합마다 코드를 따로 만들면 비슷한 코드 여덟 개를 관리해야 한다. 기능마다 코드를 하나씩 만들고 필요한 것을 함께 사용하면 세 개로 충분하다.

이 레슨에서는 이미 만든 코드를 다시 사용하는 두 가지 방법과 선택 기준을 배운다.

**본문 절:** 상속: 이미 있는 클래스로 새 클래스를 정의하기 · 상속이 알맞은 경우: 오류의 종류 구분 · 상속의 문제 1: 부모 클래스의 실행 순서에 영향을 받는다 · 상속의 문제 2: 필요 없는 메서드도 상속받는다 · 합성: 필요한 객체를 저장해 사용하기 · 같은 메서드를 가진 객체로 감싸기 · 상속과 합성 가운데 선택하기

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 오류의 종류를 구분하는 클래스 (JavaScript)
- `ex2` 저장소에 기능 추가하기 (JavaScript)

**서술형**

- `d1` 장바구니 클래스 `Cart`에는 상품을 추가하는 `add(item)`과 상품 목록을 반환하는 `items()`가 있다. `Cart`를 상속해, 추가할 때 기록을 출력하는 `LoggedCart`와 추가할 때 목록을 저장하는 `SavedCart`를 만들었다. 이제 기록과 저장을 모두 하는 장바구니가 필요하다. 기능을 추가하지 않은 장바구니 객체는 `createCart()`가 반환한다고 가정한다. (1) 상속으로 만들 때 생기는 문제를 설명하라. (2) 두 기능을 각각 장바구니 객체를 감싸는 함수로 바꾸어 작성하라. (3) 두 함수를 함께 적용해 장바구니를 만드는 코드를 작성하라.

**참고 자료**

- [javascript.info · 커스텀 에러와 에러 확장](https://ko.javascript.info/custom-errors) — 오류 클래스를 상속해 정의하는 방법과 원래 오류를 함께 저장하는 방법
- [MDN · Error: cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause) — 원래 오류를 `cause`에 저장하는 방법 (영문)
- [Refactoring.Guru · Decorator](https://refactoring.guru/design-patterns/decorator) — 같은 메서드를 가진 객체로 감싸 기능을 추가하는 설계 방법 (영문)

## 백지 복습

1. 재귀 함수에 반드시 있어야 하는 두 부분을 쓰고, 폴더의 전체 크기를 구하는 함수에서 각각 어느 줄에 해당하는지 설명하라.
2. `by((x) => x.price)`로 호출하면 가격을 비교하는 함수를 반환하는 함수 `by`를 작성하라. 가격이 같을 때 이름을 비교하도록 확장한 코드도 쓰라.
3. 큰 배열에서 조건에 맞는 결과를 앞의 세 개만 구하려 한다. 배열의 `map`과 `filter`를 이어서 호출할 때와 제너레이터를 이어서 사용할 때, 처리하는 항목의 수가 어떻게 다른지 쓰라.
4. 중복된 항목을 찾을 때, 항목마다 배열의 `includes`로 확인하는 코드와 `Set`으로 확인하는 코드가 있다. 항목이 1,000개에서 10만 개로 늘어나면 두 코드의 연산 횟수가 각각 몇 배가 되는지 계산하라.
5. 이진 탐색을 사용할 수 있는 조건을 쓰고, 한 번 비교할 때마다 찾을 범위가 어떻게 바뀌는지 쓰라.

## 과제: 마크다운 변환기

저장 키 `js-markdown-converter` · 자기 점검 · [과제 원본](../../src/content/modules/javascript-patterns/assignment.ts)

**마크다운(Markdown)**은 `#`, `*`, `-` 같은 기호로 제목, 강조, 목록을 나타내는 문서 작성 형식입니다. 웹 브라우저는 마크다운을 해석하지 못합니다. 그래서 마크다운 문서를 웹 페이지로 보여 주려면, 웹 페이지의 내용과 구조를 나타내는 언어인 **HTML(HyperText Markup Language)**로 바꾸어야 합니다. 이 프로젝트에서는 JavaScript 분야에서 배운 내용으로 마크다운을 HTML로 바꾸는 변환기를 만듭니다.

변환은 다음 순서로 진행됩니다. 이 사이트의 본문도 같은 방법으로 화면에 나타납니다.

1. 문서 전체를 제목, 문단, 목록처럼 한 줄 이상으로 이루어진 단위로 나눕니다(`blocks.js`).
2. 각 단위의 텍스트에서 굵게, 기울임, 코드, 링크를 찾습니다(`inline.js`).
3. 두 결과로 HTML과 차례를 만듭니다(`render.js`). 차례는 문서의 제목을 모은 목록입니다.

과제는 가장 작은 단위를 처리하는 `inline.js`부터 시작해 `blocks.js`, `render.js` 순서로 진행합니다. **핵심 과제** 세 개를 완료하면 변환기가 동작합니다. **추가 과제**에서는 문서의 통계를 계산하고, 코드의 설계를 글로 설명합니다.

모든 파일을 합친 화면이 바로 아래에 나타납니다. 왼쪽 입력 칸에 마크다운을 입력하면 오른쪽에 변환한 결과가 보입니다. 결과를 만드는 `convert` 함수는 세 번째 과제에서 작성하므로, 그전까지 오른쪽은 비어 있습니다.

화면의 구조를 작성한 `index.html`, 모양을 지정한 `style.css`, 결과를 화면에 넣는 `app.js`는 완성된 파일이므로 고치지 않습니다. 작성할 파일은 `inline.js`, `blocks.js`, `render.js`, `stats.js`입니다. 모든 파일은 한 페이지에서 함께 실행되므로, 다른 파일에 만든 함수도 이름으로 바로 호출할 수 있습니다. 함수 밖에 선언하는 변수의 이름은 파일끼리 겹치지 않게 합니다.

### 요구사항

- 제목, 문단, 목록, 코드 블록, 인용을 정해진 HTML로 바꾸고, 문장 안의 굵게, 기울임, 코드, 링크도 바꾼다.
- 문서에 입력한 `<b>` 같은 HTML 태그는 태그로 해석되지 않고 문자 그대로 보이며, `javascript:`로 시작하는 주소는 링크가 되지 않는다.
- 제목의 내용이 같아도 제목을 구별하는 이름인 `id`는 겹치지 않고, 차례는 제목의 깊이(`#`의 개수)에 맞는 하위 목록으로 만든다.
- 작성하는 함수는 전달받은 값만 사용해 결과를 반환하고, 화면을 바꾸는 코드는 `app.js`에만 둔다.
- 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| 문장 안의 표시 바꾸기 | 핵심 | 코드 `page-html`, 코드 `page-css`, 코드 `inline-code` |
| 블록으로 나누기 | 핵심 | 코드 `blocks-code` |
| HTML과 차례 만들기 | 핵심 | 코드 `render-code` |
| 문서의 통계와 설계 설명 | 보충 | 코드 `stats-code`, 코드 `app-code`, 답안 `stats-answer`(최소 250자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| 문장 안의 표시 | 표시를 노드로 바꾸고, 표시 안에 있는 다른 표시를 재귀로 처리하며, 표시가 아닌 텍스트는 그대로 둔다. |
| 블록으로 나누기 | 제목, 문단, 두 종류의 목록, 코드, 인용을 빠짐없이 하나씩 내보내고, 인용의 내용을 같은 함수로 다시 읽는다. |
| HTML과 차례 | 문서에 입력한 값을 모두 안전하게 바꾸어 넣고, 겹치지 않는 id와 제목의 깊이에 맞는 차례를 만든다. |
| 통계 | 화면에 보이는 문자와 단어의 수를 세고, Map으로 자주 나온 단어를 구한다. |
| 설계 설명 | 노드와 블록을 먼저 만드는 이점, 태그와 주소의 실행을 막는 줄, 일의 양을 자신이 작성한 코드를 근거로 구체적으로 설명한다. |

### 자동 테스트

- `inline`: 태그로 해석되는 문자 바꾸기
- `inline`: 허용한 종류의 주소만 통과시키기
- `inline`: 표시를 노드로 바꾸기
- `inline`: 표시가 아닌 텍스트 구별하기
- `inline`: 노드를 HTML과 텍스트로 바꾸기
- `inline`: 입력한 태그가 실행되지 않는다
- `blocks`: 제목과 문단
- `blocks`: 목록
- `blocks`: 코드 블록
- `blocks`: 인용
- `blocks`: 하나씩 내보내기와 빈 문서
- `render`: 겹치지 않는 제목의 id
- `render`: 블록을 HTML로 바꾸기
- `render`: 입력한 값을 안전하게 넣기
- `render`: 제목의 깊이에 맞는 차례
- `render`: 입력하면 화면이 바뀐다
- `stats`: 문자와 단어 세기

### 선택 심화 문제

- `ch1` 마크다운 표 읽기
- `ch2` 바뀐 줄 찾기
