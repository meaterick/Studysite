<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# JS-2 자료 다루기

[전체 목차](README.md) · 트랙 JS JavaScript · [모듈 원본](../../src/content/modules/javascript-data/index.ts)

서버가 보내거나 사용자가 입력한 문자열·수·날짜의 형식을 검사하고, 필요한 값을 추출해 계산과 표시에 알맞은 자료로 바꾼다.

## 목표 문제

온라인 상점의 서버(요청을 받아 데이터를 보내는 컴퓨터)가 주문 기록을 보냈다. 전화번호는 `010-1234-5678`과 `01012345678`처럼 형식이 서로 다르고, 금액은 수가 아니라 `"12,000원"`이라는 문자열이다. 주소가 없는 주문도 있다. 주문 시각은 세계 공통의 기준 시각인 협정 세계시(UTC)로 기록되어 있어 서울 시각과 9시간 차이가 난다.

이 기록으로 "서울 날짜로 어제 주문한 사람마다 합계 금액이 얼마인가"를 구하려 한다. 이 모듈에서는 형식을 검사하고, 문자열에서 수를 추출하고, 값이 없는 경우를 처리하고, 시각을 서울 날짜로 바꾸는 방법을 배운다.

## 학습 목표

- 문자열을 화면에 보이는 문자를 기준으로 세고 자른다. 정규식(문자열의 형식을 나타내는 표기)으로 형식을 검사하고 필요한 부분을 추출한다.
- 소수와 큰 정수의 계산에서 오차가 생기는 경우를 구분하고, 금액을 정수로 계산하며, 문자열로 입력된 수는 형식을 확인한 뒤 변환한다.
- 객체 안에 객체가 있는 자료에서 값이 없거나 null인 경우까지 처리해 필요한 값을 읽고, 원본을 바꾸지 않으면서 객체를 합친다.
- Map(키와 값을 짝지어 저장하는 자료형)과 Set(중복 없이 값을 저장하는 자료형)으로 개수를 세고, 자료를 묶고, 두 목록을 비교한다.
- 시각(한 순간)과 날짜(달력의 하루)를 구분해 저장하고, 시간대와 나라에 맞는 형식으로 표시한다.

## 완료 점검

주문 기록 한 줄을 정규식으로 읽어 이름, 금액(정수), 주문 시각으로 나누는 함수를 만들었다. 서울 날짜별 합계 금액을 Map으로 구하고, 형식이 맞지 않는 줄은 따로 모았다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [문자열 다루기와 유니코드](#lesson-js-strings-unicode) | 핵심 | 50분 | — |
| 2 | [정규식으로 문자열 찾고 바꾸기](#lesson-js-regex) | 핵심 | 50분 | — |
| 3 | [수의 정확도와 돈 계산](#lesson-js-numbers-precision) | 핵심 | 45분 | — |
| 4 | [구조 분해와 전개](#lesson-js-destructuring-spread) | 핵심 | 50분 | — |
| 5 | [Map과 Set으로 모으고 비교하기](#lesson-js-map-set) | 핵심 | 45분 | — |
| 6 | [날짜와 시간, 나라별 표기](#lesson-js-dates-intl) | 핵심 | 50분 | — |

## 핵심 레슨

<a id="lesson-js-strings-unicode"></a>

### 1. 문자열 다루기와 유니코드

핵심 · 50분 · [본문 원본](../../src/content/modules/javascript-data/js-strings-unicode.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-strings-unicode.ts)

**학습 목표:** 문자열 메서드로 문자열을 검색하고 나누고 이어 붙이며, 이모지가 있는 문자열도 화면에 보이는 문자를 기준으로 세고 자른다.

**쓰이는 곳:** 댓글을 앞에서부터 10자만 잘라 보여 주면 이모지가 깨진 기호로 나타나는 일이 있다. 맥(Mac)에서 올린 파일은 화면에 보이는 이름을 그대로 입력해 검색해도 나오지 않는 일이 있다. 두 문제는 모두 컴퓨터가 문자를 저장하는 방법 때문에 생긴다. 이 방법을 알면 원인을 찾아 고칠 수 있다.

**본문 절:** 문자열은 바뀌지 않는다 · 자주 쓰는 메서드 · 위치를 찾아 자르기 · length는 보이는 문자의 수가 아니다 · 화면에 보이는 문자를 기준으로 자르기 · 똑같이 보이는데 다르다고 나올 때 · 코드 포인트로 한글의 받침 알아내기 · 문자열을 정렬하는 순서

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 6

**실습**

- `ex1` 받침에 맞는 조사 붙이기 (JavaScript)
- `ex2` 이모지가 깨지지 않게 문자열 줄이기 (JavaScript)

**서술형**

- `d1` 회원 가입 화면에서 닉네임의 길이를 `nickname.length <= 10`으로 제한했다. 이모지를 쓴 사용자가 "5자인데 너무 길다고 나온다"고 문의했다. ① 이런 일이 생기는 이유를 설명하고, ② 화면에 보이는 문자의 수로 검사하도록 고친 코드를 쓰고, ③ 닉네임을 저장하기 전에 할 처리를 쓰라.

**참고 자료**

- [MDN · String](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/String) — 문자열 메서드의 목록과 코드 단위로 저장하는 방식(UTF-16)의 설명
- [MDN · Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter) — 문자열을 보이는 문자, 단어, 문장으로 나누는 방법 (영문)
- [MDN · String.prototype.normalize()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/String/normalize) — 같은 문자를 저장하는 여러 방법과 정규화

<a id="lesson-js-regex"></a>

### 2. 정규식으로 문자열 찾고 바꾸기

핵심 · 50분 · [본문 원본](../../src/content/modules/javascript-data/js-regex.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-regex.ts)

**학습 목표:** 전화번호나 날짜의 형식을 정규식으로 검사하고, 문자열에서 필요한 부분만 추출하거나 다른 문자열로 바꿀 수 있다.

**쓰이는 곳:** 사용자는 전화번호를 '010-1234-5678', '010 1234 5678', '01012345678'처럼 서로 다르게 입력한다. 이 값을 한 가지 형식으로 저장하려면 몇 번째 문자가 숫자인지 하나씩 확인해야 하고, `if` 문으로 작성하면 수십 줄이 된다. 찾을 규칙을 기호로 쓰는 표기를 배우면 같은 검사를 한 줄로 작성할 수 있다.

**본문 절:** 찾을 규칙을 기호로 쓴다 · 검사하고 찾기 · 필요한 부분만 추출하기 · 찾은 부분 바꾸기 · 가장 긴 일치와 가장 짧은 일치 · 자주 틀리는 네 가지

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 4 · 그림 1

**실습**

- `ex1` 전화번호의 형식 통일하기 (JavaScript)
- `ex2` 서버의 기록 읽기 (JavaScript)

**브라우저 실험 · 정규식과 일치하는 부분**

1. 문자열을 "302호, 1205호"로 두고 `\d+`와 `\d{3}`이 찾는 부분을 비교하십시오. `g`를 껐을 때 결과가 몇 개로 줄어드는지도 확인하십시오.
2. `^\d+$`가 "302호, 1205호"와 "2027"에서 각각 무엇을 찾는지 확인하십시오.
3. 태그가 있는 문자열에서 `<.+>`, `<.+?>`, `<[^>]+>`가 찾는 부분의 개수를 비교하십시오.

**서술형**

- `d1` 우편번호는 숫자 다섯 자리다. 입력한 값을 `/\d{5}/.test(value)`로 검사했더니 `1234567`도 통과했다. 통과한 이유를 설명하고, 숫자 다섯 자리만 통과하며 앞뒤 공백은 허용하도록 고친 코드를 작성하라.

**참고 자료**

- [MDN · 정규 표현식](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Regular_expressions) — 기호 목록과 메서드
- [javascript.info · 정규 표현식](https://ko.javascript.info/regular-expressions) — 그룹, 전방 탐색, 반복 안의 반복
- [OWASP · ReDoS](https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS) — 처리 시간이 급격히 늘어나는 정규식을 이용한 공격 (영문)

<a id="lesson-js-numbers-precision"></a>

### 3. 수의 정확도와 돈 계산

핵심 · 45분 · [본문 원본](../../src/content/modules/javascript-data/js-numbers-precision.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-numbers-precision.ts)

**학습 목표:** 소수와 큰 정수의 계산에서 오차가 생기는 경우를 구분하고, 금액을 정수로 계산하며, 문자열로 입력된 수는 형식을 확인한 뒤 변환한다.

**쓰이는 곳:** 19.99달러를 센트로 바꾸려고 100을 곱한 뒤 소수점 아래를 버리면 1,999가 아니라 1,998이 된다. 열여섯 자리 주문 번호는 화면에 표시할 때 끝자리가 달라지기도 한다. 이런 문제는 오류 메시지 없이 틀린 값만 남기므로 늦게 발견된다. 수가 저장되는 방식을 알면 이런 문제를 예방할 수 있다.

**본문 절:** 수는 64비트로 저장된다 · 금액은 가장 작은 단위의 정수로 계산한다 · 큰 정수는 끝자리가 달라질 수 있다 · 문자열을 수로 바꾸기 · 나머지와 0으로 나누기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3

**실습**

- `ex1` 합계가 맞도록 금액 나누기 (JavaScript)
- `ex2` 금액의 형식을 확인하고 수로 바꾸기 (JavaScript)

**서술형**

- `d1` 1달러는 100센트다. 달러 가격 `19.99`를 센트로 바꾸려고 `Math.floor(19.99 * 100)`을 썼더니 1999가 아니라 1998이 저장된다. 이유를 설명하고, 문자열 `"19.99"`를 소수 계산 없이 센트로 바꾸는 코드를 쓰라.

**참고 자료**

- [MDN · Number](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Number) — 정확히 저장할 수 있는 정수의 범위와 이를 확인하는 함수
- [0.30000000000000004.com](https://0.30000000000000004.com/) — 여러 프로그래밍 언어에서 같은 결과가 나오는 이유 (영문)
- [MDN · BigInt](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/BigInt) — 큰 정수를 계산하는 방법과 제한

<a id="lesson-js-destructuring-spread"></a>

### 4. 구조 분해와 전개

핵심 · 50분 · [본문 원본](../../src/content/modules/javascript-data/js-destructuring-spread.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-destructuring-spread.ts)

**학습 목표:** 객체와 배열에서 필요한 값을 기본값과 함께 변수에 대입하고, 원본을 바꾸지 않으면서 객체를 합치거나 일부 속성을 제외한 새 객체를 만든다.

**쓰이는 곳:** 회원 정보를 화면에 표시하려면 이름, 지역, 관심 분야처럼 여러 값을 객체에서 읽어야 한다. 값마다 `response.user.address.city`처럼 긴 식을 쓰고, 값이 없는 경우를 `if`로 하나씩 확인하면 코드가 길어진다. 이 레슨의 문법을 쓰면 필요한 값을 한 문장으로 읽고, 빠진 값도 함께 채울 수 있다.

**본문 절:** 객체와 배열의 값을 여러 변수에 대입하기 · 기본값은 undefined일 때만 쓰인다 · 함수의 인자를 객체로 전달하기 · 객체 합치기 · 남은 값 모으기, 맞바꾸기, 빈 값 채우기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 값이 없거나 null인 응답 읽기 (JavaScript)
- `ex2` 설정을 합치고 속성 제외하기 (JavaScript)

**서술형**

- `d1` 지금의 설정 `settings`에 바꿀 설정 `patch`를 `const next = { ...settings, ...patch };`로 합쳤다. 알림 설정은 안쪽 객체 `notify`에 있다. 알림 방법 하나만 바꿔도 다른 알림 설정이 모두 사라지는 이유를 설명하고, 고친 코드를 쓰라.

**참고 자료**

- [MDN · 구조 분해 할당](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Destructuring_assignment) — 중첩된 객체의 구조 분해와 기본값의 규칙
- [MDN · 전개 구문](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Spread_syntax) — 배열, 객체, 함수 호출에서 값을 펼쳐 넣는 방법
- [MDN · 널 병합 할당](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing_assignment) — `??=`의 동작 (영문)

<a id="lesson-js-map-set"></a>

### 5. Map과 Set으로 모으고 비교하기

핵심 · 45분 · [본문 원본](../../src/content/modules/javascript-data/js-map-set.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-map-set.ts)

**학습 목표:** 단어의 수처럼 키로 값을 찾는 자료를 Map으로, 중복 없는 목록을 Set으로 만들고, 항목별로 세고 묶거나 두 목록을 비교할 수 있다.

**쓰이는 곳:** 행사에 5,000명이 신청했고 참석자 명단에도 5,000명이 있다. 신청자마다 참석자 배열을 처음부터 찾으면 최대 2,500만 번을 비교한다. 있는지 바로 확인할 수 있는 형태로 명단을 저장하면 신청자마다 한 번씩만 확인하면 된다. 이 레슨에서는 자료를 빨리 찾고, 항목별로 세고, 두 명단을 비교하는 방법을 배운다.

**본문 절:** 객체로 단어를 셀 때 생기는 문제 · Map: 키와 값을 저장한다 · Set: 중복 없는 값을 저장한다 · 같은 항목끼리 묶기 · 자료에 맞는 형태 선택하기 · JSON으로 저장하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 5

**실습**

- `ex1` 가장 많이 나온 단어 찾기 (JavaScript)
- `ex2` 신청자와 참석자 비교하기 (JavaScript)

**서술형**

- `d1` 주문 기록의 배열 `rows`에는 상품 번호 `id`와 수량 `qty`가 있는 객체가 들어 있다. 다음 코드로 상품 번호마다 수량을 더하고 `Object.keys(total)`을 화면에 보여 준다. ```js const total = {}; for (const { id, qty } of rows) { total[id] = (total[id] ?? 0) + qty; } ``` 상품 번호가 정수일 때 키의 순서와 자료형에 생기는 문제를 설명하고, Map으로 고친 코드를 작성하라.

**참고 자료**

- [MDN · Map](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Map) — 객체와 비교한 표
- [MDN · Set](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Set) — 합집합, 교집합, 차집합 메서드
- [MDN · Map.groupBy()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/groupBy) — 반환값이 같은 원소를 묶는 방법 (영문)

<a id="lesson-js-dates-intl"></a>

### 6. 날짜와 시간, 나라별 표기

핵심 · 50분 · [본문 원본](../../src/content/modules/javascript-data/js-dates-intl.ts) · [실습 원본](../../src/content/modules/javascript-data/labs/js-dates-intl.ts)

**학습 목표:** 시각과 날짜를 구분해 저장하고, 두 날짜 사이의 일수를 계산하며, Intl로 시간대와 나라에 맞게 표시할 수 있다.

**쓰이는 곳:** 서울에서는 맞게 표시되던 생일이 뉴욕의 사용자에게는 하루 전 날짜로 표시된다. '오늘의 할 일' 목록이 아침 9시 전에만 어제 날짜로 나오기도 한다. 두 오류 모두 지역마다 시계가 다르다는 점을 코드에서 고려하지 않아 생긴다.

**본문 절:** 지역마다 다른 시계와 하나의 기준 · 시각을 나타내는 문자열 · 연·월·일을 읽는 메서드 · 비슷해 보이지만 뜻이 다른 날짜 문자열 · 두 날짜 사이의 일수 계산하기 · Intl로 날짜와 시각 표시하기

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 2 · 코드 셀 3 · 그림 1

**실습**

- `ex1` 디데이 계산하기 (JavaScript)
- `ex2` 댓글을 작성한 시각 표시하기 (JavaScript)

**브라우저 실험 · 날짜 문자열과 시간대**

같은 날짜 문자열이 컴퓨터가 있는 지역에 따라 어느 시각을 가리키는지 확인합니다. 주황색 선은 문자열이 가리키는 시각입니다.

1. '날짜 문자열'을 `2027-01-16`으로 두고 '코드 실행 컴퓨터의 시간대'를 서울, 런던, 뉴욕으로 차례로 바꾸십시오. 주황색 선의 위치와 `getDate()`의 값을 확인하십시오.
2. 문자열을 `2027-01-16T00:00`으로 바꾸고 1번을 반복하십시오. 이번에는 무엇이 달라집니까?
3. 끝에 `Z`나 `+09:00`이 있는 문자열을 선택하고 컴퓨터의 시간대를 바꾸십시오. 달라지는 값과 그대로인 값을 구분하십시오.

**서술형**

- `d1` 생일 `"1999-03-02"`를 `new Date("1999-03-02")`로 바꿔 저장하고, `getMonth() + 1`과 `getDate()`로 월과 일을 표시하는 프로그램이 있다. 서울의 사용자에게는 3월 2일로 맞게 표시되지만 미국의 사용자에게는 3월 1일로 표시된다. 이렇게 되는 이유와 고치는 방법을 쓰라.

**참고 자료**

- [MDN · Date](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Date) — 날짜 문자열을 해석하는 규칙과 메서드 목록
- [MDN · Intl.DateTimeFormat](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat) — 시간대와 표기 형식을 정하는 설정
- [MDN · Temporal](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal) — 새 날짜 기능과 지원하는 브라우저 (영문)

## 백지 복습

1. 문자열의 `length`가 화면에 보이는 문자의 개수와 다를 수 있는 이유를 쓰라. 두 값이 다른 문자열의 예를 두 개 들고, 화면에 보이는 문자를 세는 방법도 쓰라.
2. 정규식으로 입력 전체의 형식을 검사할 때 `^`(문자열의 시작)와 `$`(문자열의 끝)를 빠뜨리면 어떤 잘못된 입력이 통과하는지 예를 들어 설명하라.
3. 10,000원을 세 사람이 나누어 낼 때 한 사람이 낼 금액을 정수로 계산하는 과정을 쓰고, 남는 1원을 어떻게 처리할지 설명하라.
4. 값이 `undefined`, `null`, `0`일 때 구조 분해의 기본값, `??`, `||`가 각각 원래 값을 쓰는지 기본값을 쓰는지 표로 정리하라.
5. `"2027-01-16"`과 `"2027-01-16T00:00"`을 `new Date`에 전달하면 각각 어느 시간대의 시각으로 해석되는지 쓰라. 같은 코드를 서울과 뉴욕에서 실행한 결과도 비교하라.
