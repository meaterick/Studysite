import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-arrays";

export default defineLesson({
  id: "js-arrays",
  title: "배열과 배열 메서드",
  tier: "core",
  requires: ["js-functions-scope"],
  goal: "배열에서 원하는 원소를 읽고, map·filter·toSorted·reduce를 연결해 목록에서 필요한 결과를 만든다. 원본 배열을 변경하는 메서드와 새 배열을 만드는 메서드를 구분한다.",
  why: "쇼핑몰의 상품, 게시판의 댓글, 할 일 앱의 할 일은 모두 같은 종류의 값이 여러 개 모인 목록이다. 목록을 화면에 표시하기 전에는 품절된 상품을 빼고, 가격순으로 정렬하고, 합계를 계산하는 작업이 필요하다. 이 레슨에서는 목록을 배열에 저장하고 이런 작업을 짧은 코드로 처리하는 방법을 배운다.",
  body: md`
### 배열 만들기와 원소 읽기

상품 이름을 변수 하나에 하나씩 저장하면, 상품이 늘 때마다 변수를 추가하고 코드를 고쳐야 한다. 개수가 달라지는 여러 값은 배열에 저장한다.

**배열(array)**은 여러 값을 순서대로 저장한 데이터다. 저장된 값 하나를 **원소(element)**라 하고, 원소의 위치를 나타내는 번호를 **인덱스(index)**라 한다. 인덱스는 1이 아니라 **0부터** 시작한다. 그래서 원소가 3개이면 마지막 인덱스는 2다.

배열에는 원소를 추가하거나 찾는 함수가 속해 있다. 이렇게 어떤 값에 속한 함수를 **메서드(method)**라 하며, \`배열.메서드(인자)\`로 호출한다. 아래 코드의 \`at\`, \`push\`, \`includes\`, \`indexOf\`가 메서드다. 주석의 설명과 출력을 한 줄씩 비교한다.

\`\`\`js-run
const tags = ["웹", "디자인", "보안"];   // 대괄호 안에 값을 쉼표로 구분해 만든다
console.log(tags[0]);                  // 인덱스 0의 원소, 곧 첫 원소
console.log(tags.length);              // 원소의 개수. 메서드가 아니므로 괄호가 없다
console.log(tags.at(-1));              // 뒤에서 첫 번째 원소, 곧 마지막 원소
console.log(tags[3]);                  // 없는 원소를 읽으면 오류가 아니라 undefined

tags.push("서버");                      // 배열의 끝에 값을 추가한다
console.log(tags);
console.log(tags.includes("서버"));     // 같은 값이 있으면 true, 없으면 false
console.log(tags.indexOf("서버"));      // 같은 값이 처음 나오는 인덱스
console.log(tags.indexOf("게임"));      // 같은 값이 없으면 -1
\`\`\`

\`\`\`output
웹
3
보안
undefined
["웹", "디자인", "보안", "서버"]
true
3
-1
\`\`\`

\`const\`로 선언한 배열에도 원소를 추가할 수 있다. \`const\`는 변수에 **다른 값을 다시 대입하는 것**만 금지하고, 배열에 든 원소의 변경은 금지하지 않는다.

### 함수를 전달해 목록 처리하기

상품 목록에서 이름만 모으거나 품절된 상품을 빼는 일은 반복문으로도 할 수 있다. 배열에는 이런 반복을 대신 실행하는 메서드가 있다. 콜백 함수(인자로 전달하는 함수)를 전달하면, 메서드가 원소마다 그 함수를 호출하고 반환값으로 결과를 만든다.

| 메서드 | 콜백 함수의 반환값 | 메서드의 결과 |
| --- | --- | --- |
| \`map\` | 원소를 바꾼 값 | 반환값을 모은 새 배열. **원본과 길이가 같다** |
| \`filter\` | 남길 원소이면 참 | 남은 원소를 모은 새 배열 |
| \`find\` | 찾는 원소이면 참 | 처음 찾은 원소 하나. 없으면 \`undefined\` |
| \`some\` | 조건에 맞으면 참 | 하나라도 맞으면 \`true\` |
| \`every\` | 조건에 맞으면 참 | 모두 맞으면 \`true\`. 빈 배열에서도 \`true\` |

아래 코드의 원소처럼 이름과 값을 짝지어 하나로 묶은 데이터를 **객체(object)**라 한다. 상품마다 \`name\`(상품 이름), \`price\`(가격), \`stock\`(재고 수량)이라는 이름에 값이 하나씩 저장되어 있고, \`item.price\`처럼 점 뒤에 이름을 작성해 값을 읽는다. 객체는 [[lesson:js-objects-references]]에서 자세히 다룬다.

\`\`\`js-run
const items = [
  { name: "머그컵", price: 12000, stock: 3 },
  { name: "접시", price: 8000, stock: 0 },
  { name: "숟가락", price: 3000, stock: 12 },
];

// 상품 하나를 item으로 전달받아 이름을 반환한다
const names = items.map((item) => item.name);
console.log(names);

// 재고가 0보다 크면 true, 아니면 false를 반환한다
const onSale = items.filter((item) => item.stock > 0);
console.log(onSale.length);

// 가격이 10000보다 작으면 true, 아니면 false를 반환한다
const cheap = items.find((item) => item.price < 10000);
console.log(cheap.name);
\`\`\`

\`\`\`output
["머그컵", "접시", "숟가락"]
2
접시
\`\`\`

\`filter\`는 재고가 0인 접시를 빼고 상품 두 개를 남겼다. 가격이 10000보다 작은 상품은 접시와 숟가락이지만, \`find\`는 먼저 나온 접시 하나만 반환한다.

### reduce로 합계 구하기

\`reduce\`는 모든 원소로 값 하나를 계산하는 메서드다. 콜백 함수에 지금까지의 결과와 원소 하나를 전달하고, 반환값을 다음 호출에서 '지금까지의 결과'로 전달한다. 첫 호출에 쓸 값은 둘째 인자로 지정하며 **초깃값(initial value)**이라 한다.

\`\`\`js-run
const prices = [12000, 8000, 3000];
// sum은 지금까지의 합계, price는 원소, 끝의 0은 초깃값이다
const total = prices.reduce((sum, price) => sum + price, 0);
console.log(total);
\`\`\`

\`\`\`output
23000
\`\`\`

콜백 함수는 세 번 호출되고, 마지막 반환값이 \`total\`에 저장된다.

| 호출 | \`sum\` | \`price\` | 반환값 |
| --- | --- | --- | --- |
| 1 | 0 | 12000 | 12000 |
| 2 | 12000 | 8000 | 20000 |
| 3 | 20000 | 3000 | 23000 |

원소가 객체이면 \`sum + item.price\`처럼 가격을 읽어 더한다. 초깃값을 빠뜨리면 첫 원소가 \`sum\`이 되므로, 객체의 배열에서는 합계가 나오지 않는다. 빈 배열에는 첫 원소도 없어 \`TypeError\`라는 오류가 난다.

### 비교 함수로 정렬하기

\`toSorted\`는 원소를 정렬한 새 배열을 반환한다. 인자가 없으면 원소를 **문자열로 바꾸어** 첫 문자부터 비교한다. 그래서 첫 문자가 1인 10이 9보다 앞에 놓인다.

수의 크기로 정렬하려면 **비교 함수(compare function)**를 전달한다. 비교 함수는 두 원소 \`a\`, \`b\`를 전달받아 순서를 수로 반환하는 함수다. 음수이면 \`a\`가 앞에, 양수이면 \`a\`가 뒤에 놓이고, 0이면 원래 순서를 유지한다. \`a\`가 9, \`b\`가 10이면 \`a - b\`는 -1이므로 9가 앞이다.

\`\`\`js-run
console.log([10, 9, 1].toSorted());                  // 문자열로 비교한다
console.log([10, 9, 1].toSorted((a, b) => a - b));   // 작은 수부터
console.log([10, 9, 1].toSorted((a, b) => b - a));   // 큰 수부터
console.log(["나비", "가위", "다리"].toSorted((a, b) => a.localeCompare(b, "ko")));
\`\`\`

\`\`\`output
[1, 10, 9]
[1, 9, 10]
[10, 9, 1]
["가위", "나비", "다리"]
\`\`\`

문자열은 뺄 수 없으므로 \`localeCompare\`를 쓴다. 한국어(\`"ko"\`) 사전 순서에서 \`a\`가 앞이면 음수, 뒤이면 양수를 반환하는 메서드다.

### 메서드 연결하기

메서드의 결과가 배열이면 그 뒤에 다음 메서드를 이어 호출할 수 있다. 이를 **메서드 연결(method chaining)**이라 한다. 아래 코드는 60점 이상인 점수를 높은 것부터 정렬하고 "점"을 붙인다. 주석은 단계마다 만들어진 배열이다.

\`\`\`js-run
const scores = [72, 95, 58, 88];
const top = scores
  .filter((s) => s >= 60)       // [72, 95, 88]
  .toSorted((a, b) => b - a)    // [95, 88, 72]
  .map((s) => \`\${s}점\`);        // ["95점", "88점", "72점"]

console.log(top);
console.log(top.join(", "));    // 원소 사이에 ", "를 넣어 문자열 하나로 만든다
\`\`\`

\`\`\`output
["95점", "88점", "72점"]
95점, 88점, 72점
\`\`\`

\`map\`을 먼저 호출하면 원소가 \`"95점"\` 같은 문자열이 되어 뺄셈으로 비교할 수 없다. 그래서 정렬을 먼저 한다.

### 원본을 변경하는 메서드

여러 곳에서 쓰는 배열의 원본을 변경하면 다른 곳의 결과도 달라진다. 그래서 원본을 변경하는 메서드와 새 배열을 만드는 방법을 구분한다. 표에서 \`list\`는 배열, \`i\`는 삭제할 원소의 인덱스, \`1\`은 삭제할 원소의 개수다.

| 하는 일 | 원본을 변경한다 | 새 배열을 만든다 |
| --- | --- | --- |
| 정렬 | \`sort\` | \`toSorted\` |
| 끝에 추가 | \`push\` | \`[...list, 값]\` |
| 원소 하나 삭제 | \`splice(i, 1)\` | \`toSpliced(i, 1)\`, \`filter\` |
| 순서 뒤집기 | \`reverse\` | \`toReversed\` |
| 일부 복사 | — | \`slice(시작, 끝)\` |

\`...\`은 배열의 원소를 하나씩 펼쳐 넣는 **전개 구문(spread syntax)**이다. 아래 코드에서 \`list\`의 순서가 언제 바뀌는지 확인한다. 마지막 줄의 \`===\`는 두 변수가 같은 배열인지 검사한다. 원소가 모두 같아도 따로 만든 배열이면 \`false\`다.

\`\`\`js-run
const list = [3, 1, 2];
console.log([...list, 9]);                     // 원소 3, 1, 2를 펼치고 9를 추가한 새 배열
console.log(list.slice(0, 2));                 // 인덱스 0부터 2 바로 앞까지 복사한 새 배열
console.log(list.toSorted((a, b) => a - b));   // 정렬한 새 배열
console.log(list);                             // 원본은 그대로다

const sorted = list.sort((a, b) => a - b);     // 원본을 정렬한다
console.log(list);                             // 원본의 순서가 바뀌었다
console.log(sorted === list);                  // 두 변수가 같은 배열이면 true
\`\`\`

\`\`\`output
[3, 1, 2, 9]
[3, 1]
[1, 2, 3]
[3, 1, 2]
[1, 2, 3]
true
\`\`\`

:::warn 흔한 오해: sort는 정렬한 사본을 반환한다
\`sort\`는 원본을 정렬하고 **같은 배열**을 반환하므로 원래 순서가 없어진다. 화면에 표시하려고 정렬할 때는 \`toSorted\`를 쓴다. \`toSorted\`가 없는 2023년 이전의 브라우저에서는 \`[...list].sort(…)\`로 사본을 정렬한다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "배열 `list`를 정렬하고, 1보다 큰 원소로 `b`를 만든 뒤, `a`에 9를 추가합니다. 콘솔에 출력되는 한 줄을 입력하십시오. `join(\"\")`은 원소를 사이에 아무것도 넣지 않고 이어 붙인 문자열을 반환합니다.",
      code: js`
const list = [3, 1, 2];
const a = list.sort((x, y) => x - y);
const b = list.filter((x) => x > 1);
a.push(9);
console.log(list.join(""), b.join(""), list.length);
`,
      expected: "1239 23 4",
      explanation: "`sort`는 `list`를 `[1, 2, 3]`으로 정렬하고 **같은 배열**을 반환한다. `a`와 `list`가 같은 배열이므로 `a`에 추가한 9가 `list`에도 있고 `list.length`는 4다. `filter`는 2와 3을 저장한 새 배열을 만들었다. `b`는 `list`와 다른 배열이므로 9가 추가되지 않는다. `sort`가 사본을 반환한다고 잘못 알면 `312 32 3`이라고 답하게 된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "상품 배열 `items`에 머그컵(재고 3개), 접시(재고 0개), 숟가락(재고 12개)이 차례로 들어 있다. 재고가 있는 상품의 이름만 모으려고 `items.map((item) => { if (item.stock > 0) return item.name; })`을 실행했다. 그런데 결과는 `[\"머그컵\", undefined, \"숟가락\"]`이었다. `undefined`가 들어간 이유를 `map`이 결과를 만드는 방법과 함수의 반환값으로 설명하라. 그리고 재고가 있는 상품의 이름만 저장한 배열을 만드는 코드를 작성하라.",
      answer: md`
\`map\`은 원소마다 함수를 한 번 호출하고, 그 반환값을 새 배열의 같은 위치에 저장한다. 그래서 결과의 길이는 언제나 원본과 같고, \`map\`으로는 원소를 뺄 수 없다. 접시는 재고가 0이므로 \`if\`의 조건이 거짓이 되어 \`return\`이 실행되지 않는다. \`return\`을 실행하지 않고 끝난 함수의 반환값은 \`undefined\`이므로, 접시의 위치에 \`undefined\`가 저장된다.

재고가 있는 상품만 \`filter\`로 먼저 남기고, 남은 상품을 \`map\`으로 이름으로 바꾼다. \`items.filter((item) => item.stock > 0).map((item) => item.name)\`의 결과는 \`["머그컵", "숟가락"]\`이다.
`,
      keyPoints: [
        "`map`의 결과가 원본과 길이가 같다고 설명했다.",
        "`return`을 실행하지 않은 함수의 반환값이 `undefined`라고 설명했다.",
        "`filter`로 상품을 먼저 남긴 다음 `map`으로 이름을 모으는 코드를 작성했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`%`는 나눗셈의 나머지를 구하는 연산자다. `[1, 2, 3, 4].filter((n) => n % 2)`의 결과는?",
      choices: ["`[2, 4]`", "`[1, 0, 1, 0]`", "`[1, 3]`", "`2`"],
      answer: 2,
      explanation: "`n % 2`의 값은 차례로 1, 0, 1, 0이다. `filter`는 반환값이 참으로 취급되는 원소만 남기는데, 1은 참으로, 0은 거짓으로 취급된다. 그래서 홀수인 1과 3이 남는다. `[2, 4]`는 짝수를 남기는 `n % 2 === 0`의 결과이고, `[1, 0, 1, 0]`은 `filter` 대신 `map`을 썼을 때의 결과다. `2`는 남은 원소의 개수인데, `filter`는 개수가 아니라 배열을 반환한다.",
    },
    {
      key: "c2",
      question: "배열 `orders`에 주문이 여러 개 저장되어 있고, 아이디(`id`)는 주문마다 다르다. 아이디가 7인 주문 **하나**를 찾아 고객 이름을 표시하려고 한다. 가장 알맞은 메서드는?",
      choices: ["`find`", "`filter`", "`map`", "`some`"],
      answer: 0,
      explanation: "`find`는 조건에 맞는 첫 원소를 그대로 반환하므로, 결과에서 고객 이름을 바로 읽을 수 있다. `filter`는 조건에 맞는 원소가 하나여도 배열로 반환하므로 `[0]`으로 원소를 한 번 더 읽어야 한다. `map`은 주문 하나를 찾지 않고 모든 주문을 새 값으로 바꾼다. `some`은 조건에 맞는 주문이 있는지를 `true`나 `false`로만 반환하므로 고객 이름을 읽을 수 없다.",
    },
    {
      key: "c3",
      question: "장바구니 배열 `cart`의 가격 합계를 `cart.reduce((sum, i) => sum + i.price)`로 구했다. `cart`가 빈 배열일 때 `TypeError`라는 오류가 났다. 빈 장바구니의 합계가 0이 되도록 고치는 방법은?",
      choices: [
        "`cart`가 비어 있으면 `cart`에 `null`을 대입한다.",
        "`reduce`를 `map`으로 바꾼다.",
        "화살표 함수에 중괄호를 붙인다.",
        "`reduce`의 둘째 인자로 초깃값 0을 전달한다.",
      ],
      answer: 3,
      explanation: "초깃값이 없으면 `reduce`는 첫 원소를 초깃값으로 쓴다. 빈 배열에는 첫 원소가 없으므로 오류가 난다. 초깃값 0을 전달하면 빈 배열의 합계는 0이 되고, 첫 상품의 가격도 다른 상품과 똑같이 더해진다. `null`에는 `reduce`가 없어 역시 오류가 난다. `map`은 합계가 아니라 배열을 반환한다. 중괄호는 함수의 본문을 묶는 표기일 뿐이므로, 붙여도 초깃값이 없는 문제는 그대로다.",
    },
    {
      key: "c4",
      question: "비교 함수를 전달하지 않고 `[100, 25, 3].sort()`를 실행했다. 결과는?",
      choices: ["`[3, 25, 100]`", "`[100, 25, 3]`", "`[100, 3, 25]`", "`[25, 3, 100]`"],
      answer: 1,
      explanation: "비교 함수가 없으면 원소를 문자열로 바꾸어 첫 문자부터 비교한다. `\"100\"`, `\"25\"`, `\"3\"`의 첫 문자는 1, 2, 3이므로 이미 사전 순서이고, 결과의 순서도 그대로다. `[3, 25, 100]`은 `(a, b) => a - b`를 전달해 수의 크기로 정렬했을 때의 결과다. `[100, 3, 25]`와 `[25, 3, 100]`은 첫 문자가 1, 2, 3 순서가 아니므로 문자열로 정렬한 결과가 아니다.",
    },
    {
      key: "c5",
      question: "`todos`는 할 일을 여러 개 저장한 배열이고 `todo`는 새 할 일 하나다. `todos`를 변경하지 않고, `todos`의 원소들 뒤에 `todo`를 추가한 새 배열을 만드는 코드는?",
      choices: ["`todos.push(todo)`", "`[todos, todo]`", "`[...todos, todo]`", "`todos + todo`"],
      answer: 2,
      explanation: "`[...todos, todo]`는 `todos`의 원소를 새 배열에 하나씩 펼쳐 넣고 그 뒤에 `todo`를 추가한다. `push`는 원본을 변경하며, 새 배열이 아니라 추가한 뒤의 길이를 반환한다. `[todos, todo]`는 `todos` 배열 전체가 원소 하나가 되므로 원소가 두 개뿐인 배열이다. `+`는 배열을 합치지 않고 문자열로 바꾸어 이어 붙인다.",
    },
  ],
  references: [
    { title: "MDN · Array", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array", note: "메서드마다 원본을 변경하는지 정리한 표가 있다" },
    { title: "MDN · Array.prototype.reduce()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce", note: "초깃값이 있을 때와 없을 때의 차이" },
    { title: "MDN · Array.prototype.toSorted() (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted", note: "원본을 변경하지 않고 정렬하는 메서드와 지원하는 브라우저(영문)" },
  ],
});
