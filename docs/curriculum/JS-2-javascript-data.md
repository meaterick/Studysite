<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# JS-2 자료 다루기

[전체 목차](README.md) · 트랙 JS JavaScript · [모듈 원본](../../src/content/modules/javascript-data/index.ts)

글, 정규식, 수, 구조 분해, Map과 Set, 날짜를 다루며 밖에서 들어온 자료를 정확하게 읽고 바꾼다.

## 목표 문제

서버가 보낸 주문 기록이 있다. 전화번호는 적은 모양이 제각각이고, 금액은 `"12,000원"`이라는 글이며, 어떤 주문에는 주소가 없고, 주문한 때는 세계 시각으로 적혀 있다. 이 자료로 "서울에서 어제 주문한 사람마다 합계가 얼마인가"를 구하려면 무엇을 어떤 순서로 확인하고 바꿔야 하는가?

## 학습 목표

- 글을 보이는 글자의 단위로 세고 자르며, 정규식으로 모양을 검사하고 필요한 부분을 꺼낼 수 있다.
- 소수와 큰 정수의 오차를 예측하고, 금액을 정수로 계산하며 글로 들어온 수를 엄격하게 읽을 수 있다.
- 빠지거나 null인 값이 있는 겹친 객체에서 값을 꺼내고, 원본을 바꾸지 않고 합칠 수 있다.
- Map과 Set으로 세고, 묶고, 두 목록을 비교할 수 있다.
- 시각과 날짜를 구분해 저장하고, 시간대와 나라에 맞게 보여 줄 수 있다.

## 완료 점검

주문 기록 한 줄을 정규식으로 읽어 이름, 금액(정수), 주문한 때로 나누고, 서울의 날짜마다 합계를 Map으로 구하고, 읽을 수 없는 줄을 따로 모으는 함수를 만들 수 있으면 통과다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [글 다루기와 유니코드](#lesson-js-strings-unicode) | 핵심 | 40분 | — |
| 2 | [정규식으로 글 찾고 바꾸기](#lesson-js-regex) | 핵심 | 40분 | — |
| 3 | [수의 정확도와 돈 계산](#lesson-js-numbers-precision) | 핵심 | 35분 | — |
| 4 | [구조 분해와 전개](#lesson-js-destructuring-spread) | 핵심 | 40분 | — |
| 5 | [Map과 Set으로 모으고 비교하기](#lesson-js-map-set) | 핵심 | 40분 | — |
| 6 | [날짜와 시간, 나라별 표기](#lesson-js-dates-intl) | 핵심 | 40분 | — |

## 핵심 레슨

<a id="lesson-js-strings-unicode"></a>

### 1. 글 다루기와 유니코드

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-data/js-strings-unicode.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-strings-unicode.ts)

**학습 목표:** 문자열 메서드로 글을 나누고 찾고 이어 붙이며, 여러 칸을 차지하는 글자를 깨뜨리지 않고 세고 자른다.

**쓰이는 곳:** 댓글을 열 글자로 자르면 이모지가 깨져 보이고, 맥에서 올린 파일은 이름으로 검색해도 나오지 않는 일이 있다. 글이 어떤 단위로 저장되는지 알면 원인을 찾고 고칠 수 있다.

**본문 절:** 글은 바뀌지 않는다 · length는 글자의 수가 아니다 · 같은 글자인데 다르다고 나올 때 · 한글의 번호로 받침 알아내기 · 글의 순서

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 받침에 맞는 조사 붙이기 (JavaScript)
- `ex2` 글자를 깨지 않고 줄이기 (JavaScript)

**서술형**

- `d1` 닉네임을 `nickname.length <= 10`으로 제한했더니 이모지를 쓴 사용자가 "다섯 글자인데 길다고 나온다"고 한다. 까닭을 설명하고, 고친 조건과 저장하기 전에 할 일을 쓰라.

**참고 자료**

- [MDN · String](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/String) — 메서드 목록과 UTF-16 설명
- [MDN · Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter) — 글자, 낱말, 문장으로 나누기 (영문)
- [MDN · String.prototype.normalize()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/String/normalize) — 같은 글자의 여러 표현

<a id="lesson-js-regex"></a>

### 2. 정규식으로 글 찾고 바꾸기

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-data/js-regex.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-regex.ts)

**학습 목표:** 글의 모양을 정규식으로 적어 검사하고, 묶음으로 필요한 부분을 꺼내며, 찾은 부분을 함수로 바꾼다.

**쓰이는 곳:** 전화번호를 '010-1234-5678', '010 1234 5678', '01012345678'처럼 제각각 적어도 한 가지 모양으로 저장해야 한다. 자리마다 if로 확인하면 수십 줄이지만 정규식으로는 한 줄이다.

**본문 절:** 글의 모양을 적는다 · 필요한 부분만 꺼내기 · 찾아서 바꾸기 · 가장 긴 것과 가장 짧은 것 · 자주 걸리는 네 곳

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 제각각인 전화번호 맞추기 (JavaScript)
- `ex2` 기록 파일 읽기 (JavaScript)

**브라우저 실험 · 정규식이 찾는 자리**

1. 글을 "302호, 1205호"로 두고 `\d+`와 `\d{3}`이 찾는 부분을 비교하십시오. `g`를 껐을 때도 확인하십시오.
2. `^\d+$`가 "302호, 1205호"와 "2027"에서 무엇을 찾는지 확인하십시오.
3. 태그가 든 글에서 `<.+>`, `<.+?>`, `<[^>]+>`가 찾는 개수를 비교하십시오.

**서술형**

- `d1` 우편번호(숫자 다섯 자리)를 `/\d{5}/.test(value)`로 검사했더니 `1234567`도 통과한다. 까닭을 설명하고, 앞뒤 빈칸은 허용하도록 고친 코드를 쓰라.

**참고 자료**

- [MDN · 정규 표현식](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Regular_expressions) — 조각 목록과 메서드
- [javascript.info · 정규 표현식](https://ko.javascript.info/regular-expressions) — 묶음, 전방 탐색, 겹친 되풀이
- [OWASP · ReDoS](https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS) — 느려지는 정규식의 모양 (영문)

<a id="lesson-js-numbers-precision"></a>

### 3. 수의 정확도와 돈 계산

핵심 · 35분 · [본문 원본](../../src/content/modules/javascript-data/js-numbers-precision.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-numbers-precision.ts)

**학습 목표:** 소수와 큰 정수에서 생기는 오차를 예측하고, 돈은 정수로 계산하며, 글로 들어온 수를 엄격하게 읽는다.

**쓰이는 곳:** 19.99달러짜리를 100배 해서 센트로 바꾸면 1,998이 나오고, 서버가 보낸 긴 주문 번호는 화면에서 끝자리가 달라진다. 오류 문장이 없어 늦게 발견되는 문제다.

**본문 절:** 수는 한 가지 모양으로 저장된다 · 돈은 가장 작은 단위의 정수로 · 큰 정수 · 글을 수로 읽기 · 나머지와 0으로 나누기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 한 푼도 사라지지 않는 나누기 (JavaScript)
- `ex2` 금액 엄격하게 읽기 (JavaScript)

**서술형**

- `d1` 달러 가격 `19.99`를 센트로 바꾸려고 `Math.floor(19.99 * 100)`을 썼더니 1998이 저장된다. 까닭을 설명하고, 글 "19.99"를 소수 계산 없이 센트로 바꾸는 방법을 쓰라.

**참고 자료**

- [MDN · Number](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Number) — 안전한 정수의 범위와 확인하는 함수
- [0.30000000000000004.com](https://0.30000000000000004.com/) — 여러 언어의 같은 결과와 까닭 (영문)
- [MDN · BigInt](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/BigInt) — 큰 정수의 계산과 제한

<a id="lesson-js-destructuring-spread"></a>

### 4. 구조 분해와 전개

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-data/js-destructuring-spread.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-destructuring-spread.ts)

**학습 목표:** 겹친 객체와 배열에서 기본값을 두고 필요한 값만 꺼내며, 원본을 바꾸지 않고 설정을 합치고 뺀다.

**쓰이는 곳:** 서버의 응답에서 값을 꺼낼 때마다 `response.user.address.city`를 길게 적고, 빠진 값마다 if를 쓰면 정작 하려는 일이 보이지 않는다.

**본문 절:** 이름을 바꾸고 기본값을 두며 꺼내기 · 기본값은 undefined일 때만 쓰인다 · 함수의 인자를 객체로 받기 · 합치기: 뒤에 적은 것이 이긴다 · 빼기, 바꾸기, 채우기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 빠진 값이 있는 응답 읽기 (JavaScript)
- `ex2` 설정 합치고 빼기 (JavaScript)

**서술형**

- `d1` `const next = { ...settings, ...patch };`로 설정을 바꿨더니, 알림 방법 하나만 바꿔도 다른 알림 설정이 모두 사라진다. `settings.notify`와 `patch.notify`가 객체일 때 까닭과 고친 코드를 쓰라.

**참고 자료**

- [MDN · 구조 분해 할당](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Destructuring_assignment) — 겹친 구조와 기본값의 규칙
- [MDN · 전개 구문](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Spread_syntax) — 배열, 객체, 함수 호출에서 펴기
- [MDN · 널 병합 할당](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing_assignment) — `??=`의 동작 (영문)

<a id="lesson-js-map-set"></a>

### 5. Map과 Set으로 모으고 비교하기

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-data/js-map-set.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-map-set.ts)

**학습 목표:** 키로 값을 찾는 자료와 겹치지 않는 자료를 Map과 Set으로 만들고, 세기·묶기·두 목록 비교에 쓴다.

**쓰이는 곳:** 신청자 5,000명 가운데 온 사람을 배열의 `includes`로 하나씩 찾으면 최대 2,500만 번을 비교한다. Set에 담으면 사람마다 한 번씩만 찾는다.

**본문 절:** 객체를 사전으로 쓸 때 생기는 일 · Map: 키로 값을 찾는 자료 · Set: 겹치지 않는 자료 · 묶기 · 무엇을 쓸까 · JSON으로 바꾸기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 가장 많이 쓴 단어 (JavaScript)
- `ex2` 신청자와 참석자 비교하기 (JavaScript)

**서술형**

- `d1` `const total = {}; for (const { id, qty } of rows) total[id] = (total[id] ?? 0) + qty;`로 상품 번호마다 수량을 더한 뒤 `Object.keys(total)`을 화면에 보여 준다. 번호가 정수일 때 생기는 일을 설명하고 Map으로 고친 코드를 쓰라.

**참고 자료**

- [MDN · Map](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Map) — 객체와 비교한 표
- [MDN · Set](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Set) — 합집합, 교집합, 차집합
- [MDN · Map.groupBy()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/groupBy) — 묶는 함수의 쓰임 (영문)

<a id="lesson-js-dates-intl"></a>

### 6. 날짜와 시간, 나라별 표기

핵심 · 40분 · [본문 원본](../../src/content/modules/javascript-data/js-dates-intl.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-dates-intl.ts)

**학습 목표:** 시각과 날짜를 구분해 저장하고 계산하며, Intl로 시간대와 나라에 맞게 보여 준다.

**쓰이는 곳:** 서울에서는 맞게 나오던 생일이 뉴욕의 사용자에게는 하루 전으로 보이고, 아침 9시 전에만 '오늘의 할 일'이 어제 것으로 나온다. 둘 다 시간대를 빠뜨린 코드에서 생긴다.

**본문 절:** 시각은 하나의 수다 · 같아 보이는 글의 다른 뜻 · 날짜만 계산하기 · 보여 주기는 Intl에 맡긴다

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 디데이 계산하기 (JavaScript)
- `ex2` 글을 쓴 때 보여 주기 (JavaScript)

**브라우저 실험 · 날짜를 적은 글과 시간대**

1. 글을 `2027-01-16`으로 두고 컴퓨터를 서울, 런던, 뉴욕으로 바꾸십시오. 주황색 선과 `getDate()`를 확인하십시오.
2. `2027-01-16T00:00`으로 바꿔 같은 일을 하십시오. 이번에는 무엇이 움직입니까?
3. 끝에 `Z`나 `+09:00`을 적은 글에서 컴퓨터를 바꾸면 달라지는 것과 그대로인 것을 나누십시오.

**서술형**

- `d1` 생일 `"1999-03-02"`를 `new Date(생일)`로 바꿔 저장하고 `getMonth() + 1`과 `getDate()`로 보여 준다. 서울에서는 맞는데 미국의 사용자에게는 3월 1일로 나온다. 까닭과 고치는 방법을 쓰라.

**참고 자료**

- [MDN · Date](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Date) — 날짜 글을 읽는 규칙
- [MDN · Intl.DateTimeFormat](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat) — 시간대와 모양을 정하는 설정
- [MDN · Temporal](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal) — 새 날짜 API와 지원하는 브라우저 (영문)

## 백지 복습

1. `length`가 세는 것과 사람이 세는 글자는 왜 다른가? 차이가 나는 글을 두 개 적고 보이는 글자를 세는 방법을 쓰라.
2. 정규식으로 입력을 검사할 때 `^`와 `$`를 빠뜨리면 무엇이 통과하는가? 예를 들어 설명하라.
3. 10,000원을 세 사람이 나누는 계산을 적고, 남은 1원을 어떻게 처리했는지 설명하라.
4. 구조 분해의 기본값, `??`, `||`가 `undefined`, `null`, `0`을 다루는 방식을 표로 정리하라.
5. `"2027-01-16"`과 `"2027-01-16T00:00"`을 `new Date`로 읽을 때의 차이를 서울과 뉴욕의 예로 설명하라.
