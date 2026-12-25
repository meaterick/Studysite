<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# JS-3 함수와 알고리즘

[전체 목차](README.md) · 트랙 JS JavaScript · [모듈 원본](../../src/content/modules/javascript-patterns/index.ts)

재귀로 겹친 자료를 다루고, 함수를 조립하고, 필요한 만큼만 계산하며, 자료가 늘어도 빠른 방법을 고른다.

## 목표 문제

댓글마다 답글이 달리고 답글에도 답글이 달리는 게시판이 있다. 댓글이 200개일 때는 빨랐던 화면이 2만 개가 되자 몇 초씩 멈춘다. 몇 겹인지 모르는 댓글을 빠짐없이 돌면서, 앞의 열 개만 먼저 보여 주고, 사람마다 쓴 댓글의 수를 빠르게 구하려면 무엇을 어떻게 고쳐야 하는가?

## 학습 목표

- 몇 겹인지 모르는 자료를 재귀로 돌며 합치고, 찾고, 새로 만들 수 있다.
- 함수를 받거나 돌려주는 함수로 비교와 검사를 조립할 수 있다.
- 제너레이터로 값을 하나씩 만들어, 끝이 없거나 큰 자료에서 필요한 만큼만 처리할 수 있다.
- 자료가 늘 때 일이 몇 배로 느는지 비교하고, 정렬과 이진 탐색, Map 가운데 알맞은 방법을 고를 수 있다.

## 완료 점검

답글이 여러 겹인 댓글을 재귀로 펼치고, 작성자와 시각의 순서로 정렬하는 비교 함수를 조립하고, 앞의 열 개만 계산하는 제너레이터를 만들고, 작성자별 개수를 한 번만 돌아 구하는 코드를 쓰면서 각 단계의 비용을 설명할 수 있으면 통과다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [재귀와 나무 모양 자료](#lesson-js-recursion-trees) | 핵심 | 45분 | — |
| 2 | [함수를 만드는 함수](#lesson-js-higher-order) | 핵심 | 40분 | — |
| 3 | [반복과 제너레이터](#lesson-js-iterators-generators) | 핵심 | 45분 | — |
| 4 | [찾기와 정렬의 비용](#lesson-js-search-sort-cost) | 핵심 | 40분 | — |
| 5 | [속성의 표시와 Proxy](#lesson-js-property-proxy) | 보충 | 40분 | — |
| 6 | [상속과 합성](#lesson-js-inheritance-composition) | 심화 | 35분 | — |

## 핵심 레슨

<a id="lesson-js-recursion-trees"></a>

### 1. 재귀와 나무 모양 자료

핵심 · 45분 · [본문 원본](../../src/content/modules/javascript-patterns/js-recursion-trees.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-recursion-trees.ts)

**학습 목표:** 몇 겹인지 모르는 자료를 자기 자신을 부르는 함수로 더하고, 찾고, 만든다.

**쓰이는 곳:** 폴더 안의 폴더, 답글의 답글, 메뉴의 하위 메뉴는 몇 겹인지 미리 알 수 없다. 반복문을 겹쳐 쓰면 겹친 수만큼만 처리하고 그 아래는 빠뜨린다.

**본문 절:** 안에 같은 모양이 들어 있는 자료 · 한 층만 생각한다 · 내려보낼 값과 올려보낼 값 · 깊이의 한계

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 댓글 나무 살펴보기 (JavaScript)
- `ex2` 평평한 목록으로 나무 만들기 (JavaScript)

**브라우저 실험 · 재귀가 쌓이고 돌아오는 순서**

1. 다음 단계를 누르며 "쌓인 부름"이 가장 많을 때 몇 겹인지, 그때 기다리는 폴더의 `sum`이 얼마인지 적으십시오.
2. `산.jpg`의 답이 돌아온 뒤 어느 폴더의 `sum`이 바뀌는지 확인하십시오.
3. `totalSize(사진)`이 끝나기 전에 `일정.txt`를 부르는지 확인하십시오.

**서술형**

- `d1` 댓글 나무에서 `id`로 댓글을 찾는 함수가 맨 위의 댓글만 찾고 답글은 `undefined`가 나온다. 원인을 설명하고 고치라. `function find(list, id) { for (const c of list) { if (c.id === id) return c; find(c.replies, id); } }`

**참고 자료**

- [javascript.info · 재귀와 스택](https://ko.javascript.info/recursion) — 실행 과정과 연결된 목록의 예
- [MDN · Recursion](https://developer.mozilla.org/en-US/docs/Glossary/Recursion) — 용어와 짧은 예 (영문)
- [MDN · Array.prototype.flatMap()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/flatMap) — 한 겹을 펴서 잇기

<a id="lesson-js-higher-order"></a>

### 2. 함수를 만드는 함수

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-patterns/js-higher-order.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-higher-order.ts)

**학습 목표:** 함수를 받아 새 함수를 돌려주는 함수로 비교, 검사, 결과 기억을 조립한다.

**쓰이는 곳:** 가격순, 이름순, 최신순에 오름차순과 내림차순까지 있으면 비교 함수가 여섯 개다. 기준과 방향을 따로 만들어 조립하면 새 기준을 한 줄로 더한다.

**본문 절:** 돌려준 함수는 만들 때의 값을 기억한다 · 비교 함수 조립하기 · 차례로 적용하기 · 결과 기억하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 정렬 기준 조립하기 (JavaScript)
- `ex2` 검사 규칙과 결과 기억 (JavaScript)

**서술형**

- `d1` `const now = memoize(() => new Date().toLocaleTimeString());`을 화면의 시계에 썼더니 시각이 멈췄다. 까닭을 설명하고, 결과를 기억해도 되는 함수의 조건을 쓰라.

**참고 자료**

- [Eloquent JavaScript · Higher-Order Functions](https://eloquentjavascript.net/05_higher_order.html) — 함수를 주고받아 되풀이를 줄이는 예 (영문)
- [MDN · 클로저](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Closures) — 돌려준 함수가 변수를 기억하는 규칙
- [MDN · Array.prototype.toSorted()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted) — 비교 함수의 약속

<a id="lesson-js-iterators-generators"></a>

### 3. 반복과 제너레이터

핵심 · 45분 · [본문 원본](../../src/content/modules/javascript-patterns/js-iterators-generators.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-iterators-generators.ts)

**학습 목표:** 값을 하나씩 만드는 제너레이터를 쓰고, 끝이 없거나 큰 자료에서 필요한 만큼만 꺼내 처리한다.

**쓰이는 곳:** 백만 줄의 기록에서 오류 열 줄만 보여 주면 되는데, 모든 줄을 나누고 바꾼 뒤에 고르면 거의 모든 일을 버린다.

**본문 절:** for...of가 하는 일 · 제너레이터: 멈췄다가 이어서 하는 함수 · 끝이 없는 자료도 만들 수 있다 · 나무를 따라가며 하나씩 · 내 객체를 반복할 수 있게 만들기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5 · 그림 1

**실습**

- `ex1` 범위와 묶음 만들기 (JavaScript)
- `ex2` 필요한 쪽만 읽기 (JavaScript)

**브라우저 실험 · 필요한 만큼만 처리하기**

1부터 이어지는 수를 제곱하고 짝수만 골라 앞의 몇 개를 얻습니다.

1. 수 여덟 개에서 짝수 두 개를 얻을 때, 두 방법의 "한 일"을 비교하십시오.
2. 칸에 적힌 순서를 보고, 두 방법이 제곱과 검사를 어떤 차례로 하는지 말하십시오.
3. 수의 개수를 12로 늘리십시오. 두 방법의 한 일은 각각 얼마나 늘어납니까?

**서술형**

- `d1` `const errors = readLines().filter((l) => l.includes("ERROR"));`에서 `readLines`는 제너레이터다. `console.log([...errors].length);` 다음에 `for (const e of errors) show(e);`를 썼더니 화면에 아무것도 나오지 않는다. 까닭과 고치는 방법 두 가지를 쓰라.

**참고 자료**

- [javascript.info · 제너레이터](https://ko.javascript.info/generators) — yield와 yield*의 동작
- [MDN · 반복 프로토콜](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Iteration_protocols) — next와 Symbol.iterator의 약속
- [MDN · Iterator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator) — map, filter, take와 지원하는 브라우저 (영문)

<a id="lesson-js-search-sort-cost"></a>

### 4. 찾기와 정렬의 비용

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-patterns/js-search-sort-cost.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-search-sort-cost.ts)

**학습 목표:** 자료가 늘 때 하는 일이 몇 배가 되는지 세어 보고, 이진 탐색과 Map으로 줄인다.

**쓰이는 곳:** 회원 100명으로 시험할 때는 바로 나오던 화면이, 회원이 2만 명인 실제 사이트에서는 몇 초씩 멈춘다. 코드는 그대로인데 하는 일이 4만 배가 됐기 때문이다.

**본문 절:** 시간 대신 횟수를 센다 · 숨어 있는 반복을 찾는다 · 정렬된 배열에서는 절반씩 버린다 · 정렬은 언제 이득인가

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 2 · 그림 1

**실습**

- `ex1` 정렬된 목록에서 범위 세기 (JavaScript)
- `ex2` 겹친 반복 없애기 (JavaScript)

**브라우저 실험 · 자료가 늘 때의 횟수**

1. 항목이 100개일 때와 1,000개일 때 네 방법의 횟수를 적고, 각각 몇 배가 됐는지 구하십시오.
2. 두 개씩 모두 비교하는 방법이 1초를 넘기 시작하는 크기를 찾으십시오.
3. 10개에서 100,000개로 만 배가 될 때 이진 탐색의 횟수는 얼마나 늘어납니까?

**서술형**

- `d1` 주문 2만 건마다 `products.find((p) => p.id === order.productId)`로 상품 1만 개에서 이름을 찾는 화면이 몇 초씩 멈춘다. 가장 많이 걸릴 때의 비교 횟수를 계산하고, 고친 코드와 그때의 횟수를 쓰라.

**참고 자료**

- [Big-O Cheat Sheet](https://www.bigocheatsheet.com/) — 자료구조별 비용의 표 (영문)
- [MDN · 키 기반 컬렉션](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Keyed_collections) — Map과 Set의 쓰임
- [MDN · Array.prototype.sort()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) — 정렬의 안정성과 비교 함수

## 보충 레슨

<a id="lesson-js-property-proxy"></a>

### 5. 속성의 표시와 Proxy

보충 · 40분 · [본문 원본](../../src/content/modules/javascript-patterns/js-property-proxy.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-property-proxy.ts)

**학습 목표:** 속성마다 쓰기와 열거를 정하고, Proxy로 읽고 쓰는 일을 가로채 검사하거나 알린다.

**쓰이는 곳:** Vue 같은 화면 라이브러리에서는 `state.count++`만 해도 화면이 바뀐다. 함수를 부르지 않은 대입을 알아차리는 방법이 Proxy다.

**본문 절:** 속성에는 값 말고도 표시가 셋 있다 · 읽을 때 계산하는 속성 · Proxy: 읽고 쓰는 일을 가로챈다 · 안쪽 객체의 변화 · 쓰기 전에 알아 둘 것

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4

**실습**

- `ex1` 깊게 고정하기와 읽기 전용으로 보여 주기 (JavaScript)
- `ex2` 바뀐 곳을 알려 주는 상태 (JavaScript)

**서술형**

- `d1` `const state = new Proxy({ user: { name: "하나" } }, { set(t, k, v) { render(); return Reflect.set(t, k, v); } });`에서 `state.user.name = "두리"`로 바꿔도 `render`가 실행되지 않는다. 또 `state.user = { name: "두리" }`로 바꾸면 화면에 옛 이름이 나온다. 두 문제의 까닭과 고치는 방법을 쓰라.

**참고 자료**

- [MDN · Proxy](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Proxy) — 가로챌 수 있는 일의 목록
- [javascript.info · 프로퍼티 플래그와 설명자](https://ko.javascript.info/property-descriptors) — 세 표시의 동작
- [Vue.js · Reactivity in Depth](https://vuejs.org/guide/extras/reactivity-in-depth.html) — Proxy로 화면을 갱신하는 원리 (영문)

## 심화 레슨

<a id="lesson-js-inheritance-composition"></a>

### 6. 상속과 합성

심화 · 35분 · [본문 원본](../../src/content/modules/javascript-patterns/js-inheritance-composition.ts) · [실습 원본](../../src/content/modules/javascript-patterns/labs/js-inheritance-composition.ts)

**학습 목표:** 오류의 종류를 상속으로 나누고, 기능을 더할 때는 같은 메서드를 가진 객체로 감싸 조립한다.

**쓰이는 곳:** 저장소에 만료, 기록, 이름 앞머리를 더할 때마다 자식 클래스를 만들면 세 기능의 조합만 여덟 가지다. 감싸는 방식이면 함수 세 개로 모든 조합을 만든다.

**본문 절:** 상속이 알맞은 곳: 오류의 종류 · 상속이 묶는 것 · 합성: 같은 모양으로 감싸기 · 무엇을 쓸까

**구성:** 확인 문제 4 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 종류를 아는 오류 (JavaScript)
- `ex2` 저장소에 기능 겹치기 (JavaScript)

**서술형**

- `d1` `class LoggedCart extends Cart`, `class SavedCart extends Cart`가 있다. 기록도 하고 저장도 하는 장바구니가 필요해졌다. 상속으로 만들 때의 문제를 설명하고, 감싸는 함수로 바꾼 모양을 쓰라.

**참고 자료**

- [javascript.info · 커스텀 에러와 에러 확장](https://ko.javascript.info/custom-errors) — 오류 클래스와 감싸기
- [MDN · Error: cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause) — 원래 오류를 함께 담기 (영문)
- [Refactoring.Guru · Decorator](https://refactoring.guru/design-patterns/decorator) — 같은 모양으로 감싸는 방식 (영문)

## 백지 복습

1. 재귀 함수에 꼭 있어야 하는 두 부분을 쓰고, 폴더의 크기를 더하는 함수에서 각각 어느 줄인지 설명하라.
2. `by((x) => x.price)`처럼 비교 함수를 만들어 돌려주는 함수를 기억해서 쓰고, 가격이 같을 때 이름으로 비교하게 넓혀 보라.
3. 배열의 `map`과 `filter`를 이어 쓸 때와 제너레이터로 이어 쓸 때, 앞의 세 개만 필요하면 처리하는 항목의 수가 어떻게 다른지 쓰라.
4. 항목이 1,000개에서 10만 개로 늘 때 `includes`를 반복하는 코드와 Set을 쓰는 코드의 일은 각각 몇 배가 되는가?
5. 이진 탐색을 쓰기 위한 조건과, 한 번 비교할 때마다 남은 범위가 어떻게 바뀌는지 쓰라.

## 과제: 마크다운 변환기

저장 키 `js-markdown-converter` · 자기 점검 · [과제 원본](../../src/content/modules/javascript-patterns/assignment.ts)

이 분야에서 배운 것을 묶어 마크다운으로 쓴 글을 HTML로 바꾸는 변환기를 만듭니다. 이 사이트의 본문도 같은 방법으로 화면에 나옵니다. 모든 파일을 합친 화면이 바로 아래에 나타나고, 왼쪽 칸에 글을 적으면 오른쪽에 바뀐 글이 보입니다.

**핵심** 단계 세 개(글 안의 표시, 덩어리 나누기, HTML과 차례)를 차례로 완료하면 쓸 수 있는 변환기가 됩니다. **보충** 단계에서 글의 통계를 더하고 설계를 설명합니다.

화면에 잇는 `index.html`, `style.css`, `app.js`는 완성되어 있으므로 고치지 않습니다. 작성할 것은 글을 받아 결과를 돌려주는 함수들입니다.

### 요구사항

- 제목, 문단, 목록, 코드, 인용과 그 안의 굵게, 기울임, 코드, 링크가 알맞은 HTML로 바뀐다.
- 글에 적은 태그는 글자로 보이고, `javascript:` 같은 주소는 링크가 되지 않는다.
- 제목이 같아도 `id`가 겹치지 않고, 차례는 제목의 깊이대로 겹친다.
- 모든 함수는 입력만 보고 결과를 돌려주며, 화면을 바꾸는 코드는 `app.js`에만 있다.
- 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| 글 안의 표시 | 핵심 | 코드 `page-html`, 코드 `page-css`, 코드 `inline-code` |
| 덩어리 나누기 | 핵심 | 코드 `blocks-code` |
| HTML과 차례 만들기 | 핵심 | 코드 `render-code` |
| 글의 통계와 설계 설명 | 보충 | 코드 `stats-code`, 코드 `app-code`, 답안 `stats-answer`(최소 250자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| 글 안의 표시 | 표시를 노드로 바꾸고, 겹친 표시를 재귀로 처리하며, 표시가 아닌 글은 그대로 둔다. |
| 덩어리 나누기 | 여섯 종류의 블록을 빠짐없이 하나씩 내보내고, 인용을 같은 함수로 다시 읽는다. |
| HTML과 차례 | 글에서 온 값을 모두 안전하게 넣고, 겹치지 않는 이름표와 깊이에 맞는 차례를 만든다. |
| 통계 | 보이는 글자와 낱말을 세고, Map으로 많이 나온 낱말을 구한다. |
| 설계 설명 | 자료로 먼저 바꾼 이점, 막은 자리, 일의 양을 자기 코드에 기대어 구체적으로 쓴다. |

### 자동 테스트

- `inline`: 태그가 되는 글자
- `inline`: 허용한 주소만
- `inline`: 표시를 노드로
- `inline`: 표시가 아닌 글
- `inline`: 노드를 HTML과 글로
- `inline`: 적은 태그가 실행되지 않는다
- `blocks`: 제목과 문단
- `blocks`: 목록
- `blocks`: 코드
- `blocks`: 인용
- `blocks`: 하나씩 내보내기와 빈 글
- `render`: 겹치지 않는 이름표
- `render`: 블록을 HTML로
- `render`: 글에서 온 값을 안전하게
- `render`: 깊이에 맞는 차례
- `render`: 입력하면 화면이 바뀐다
- `stats`: 글자와 낱말

### 선택 심화 문제

- `ch1` 마크다운 표 읽기
- `ch2` 바뀐 줄 찾기
