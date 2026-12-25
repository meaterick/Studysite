import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-arrays";

export default defineLesson({
  id: "js-arrays",
  title: "배열과 배열 메서드",
  tier: "core",
  requires: ["js-functions-scope"],
  goal: "map, filter, sort, reduce를 이어 목록을 원하는 모양으로 바꾸고, 원본을 바꾸는 메서드와 새 배열을 만드는 메서드를 구분한다.",
  why: "상품 목록, 댓글, 할 일은 모두 배열로 온다. 화면에 그리기 전에 거르고 정렬하는 일은 거의 언제나 배열 메서드 몇 개를 이은 한 줄이다.",
  body: md`
### 만들고 꺼내기

**배열**은 값을 차례로 담은 묶음이다. 번호는 0부터 센다.

\`\`\`js-run
const tags = ["웹", "CSS", "보안"];
console.log(tags[0], tags.length, tags.at(-1));   // 첫 값, 개수, 마지막 값
console.log(tags[3]);                             // 없는 자리는 오류가 아니라 undefined
tags.push("서버");                                 // 끝에 넣는다
console.log(tags.includes("CSS"), tags.indexOf("서버"), tags.indexOf("디자인"));
console.log(tags);
\`\`\`

\`\`\`output
웹 3 보안
undefined
true 3 -1
["웹", "CSS", "보안", "서버"]
\`\`\`

\`const\`로 만든 배열에도 값을 넣을 수 있다. 변수에 **다른 배열을 다시 대입하는 것**만 막기 때문이다.

### 함수를 넘겨 목록을 바꾸기

목록의 항목은 보통 중괄호로 이름 붙인 값의 묶음이다. \`item.price\`처럼 점을 찍어 꺼낸다. 이 묶음은 [[lesson:js-objects-references]]에서 자세히 다룬다.

\`\`\`js-run
const items = [
  { name: "머그컵", price: 12000, stock: 3 },
  { name: "접시", price: 8000, stock: 0 },
  { name: "숟가락", price: 3000, stock: 12 },
];

const names = items.map((item) => item.name);
const onSale = items.filter((item) => item.stock > 0);
const total = items.reduce((sum, item) => sum + item.price, 0);

console.log(names);
console.log(onSale.length, total);
console.log(items.find((item) => item.price < 10000).name);
\`\`\`

\`\`\`output
["머그컵", "접시", "숟가락"]
2 23000
접시
\`\`\`

| 메서드 | 넘기는 함수의 역할 | 결과 |
| --- | --- | --- |
| \`map\` | 값 하나를 새 값으로 바꾼다 | **길이가 같은** 새 배열 |
| \`filter\` | 남길지 참·거짓으로 답한다 | 참인 값만 담은 새 배열 |
| \`find\` | 찾는 값인지 답한다 | 처음 찾은 값. 없으면 \`undefined\` |
| \`some\` / \`every\` | 조건에 맞는지 답한다 | 하나라도 / 모두 맞으면 \`true\` |
| \`reduce\` | 지금까지의 결과와 값을 받아 새 결과를 만든다 | 마지막 결과 하나 |

\`reduce\`의 둘째 인자 \`0\`은 시작값이다. 값이 차례로 쌓이는 모습은 다음과 같다.

| 차례 | sum | item.price | 돌려준 값 |
| --- | --- | --- | --- |
| 1 | 0 | 12000 | 12000 |
| 2 | 12000 | 8000 | 20000 |
| 3 | 20000 | 3000 | 23000 |

시작값을 빠뜨리면 첫 항목 자체가 \`sum\`이 된다. 위의 예라면 객체와 수를 이어 붙인 글이 나오고, 빈 배열에서는 \`TypeError\`가 난다.

### 이어 쓰기

결과가 배열이면 점을 찍어 계속 이을 수 있다. 거르고, 정렬하고, 필요한 모양으로 바꾸는 순서가 읽기 쉽다.

\`\`\`js-run
const scores = [72, 95, 58, 88];
const top = scores
  .filter((s) => s >= 60)
  .toSorted((a, b) => b - a)
  .map((s) => \`\${s}점\`);

console.log(top);
console.log(top.join(", "));
\`\`\`

\`\`\`output
["95점", "88점", "72점"]
95점, 88점, 72점
\`\`\`

### 정렬은 비교 함수와 함께

\`\`\`js-run
console.log([10, 9, 1].toSorted());
console.log([10, 9, 1].toSorted((a, b) => a - b));
console.log(["나비", "가위", "다리"].toSorted((a, b) => a.localeCompare(b, "ko")));
\`\`\`

\`\`\`output
[1, 10, 9]
[1, 9, 10]
["가위", "나비", "다리"]
\`\`\`

비교 함수가 없으면 값을 **글로 바꾸어** 사전 순서로 늘어놓는다. 비교 함수는 a가 앞에 와야 하면 음수, 뒤에 와야 하면 양수를 돌려준다. \`a - b\`는 작은 수부터, \`b - a\`는 큰 수부터다.

### 원본을 바꾸는 것과 새로 만드는 것

| 하는 일 | 원본을 바꾼다 | 새 배열을 만든다 |
| --- | --- | --- |
| 정렬 | \`sort\` | \`toSorted\` |
| 끝에 넣기 | \`push\` | \`[...list, 값]\` |
| 빼기 | \`splice(i, 1)\` | \`filter\`, \`toSpliced(i, 1)\` |
| 뒤집기 | \`reverse\` | \`toReversed\` |
| 일부 꺼내기 | — | \`slice(시작, 끝)\` |

\`...\`은 배열의 값을 풀어 놓는다. \`[...list, 4]\`는 list의 값들과 4를 담은 새 배열이다.

:::warn 흔한 오해: sort는 정렬된 사본을 돌려준다
\`const sorted = list.sort()\`에서 \`sorted\`와 \`list\`는 **같은 배열**이다. 최근 순으로 보여 주려고 정렬했는데 원래 순서까지 사라진다. 화면에 쓰려고 정렬할 때는 \`toSorted\`를 쓴다. \`toSorted\`가 없는 2023년 이전의 브라우저에서는 \`[...list].sort(…)\`로 쓴다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
const list = [3, 1, 2];
const a = list.sort((x, y) => x - y);
const b = list.filter((x) => x > 1);
a.push(9);
console.log(list.join(""), b.join(""), list.length);
`,
      expected: "1239 23 4",
      explanation: "`sort`는 원본을 정렬하고 같은 배열을 돌려주므로 `a`에 넣은 9가 `list`에도 보인다. `filter`는 새 배열을 만들었기 때문에 `b`에는 9가 없다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`items.map((item) => { if (item.stock > 0) return item.name; })`의 결과가 `[\"머그컵\", undefined, \"숟가락\"]`이다. undefined가 들어가는 까닭을 map의 성질로 설명하고, 재고가 있는 상품의 이름만 담는 코드를 쓰라.",
      answer: md`
\`map\`은 항목마다 함수를 한 번 부르고 그 결과를 같은 자리에 넣는다. 그래서 결과의 길이가 언제나 원본과 같다. 재고가 없으면 \`return\`에 이르지 못해 \`undefined\`가 결과가 되고, 그 자리에 들어간다. \`map\`으로는 항목을 뺄 수 없다.

먼저 거르고 그다음 바꾼다. \`items.filter((item) => item.stock > 0).map((item) => item.name)\`으로 쓴다.
`,
      keyPoints: [
        "`map`의 결과가 원본과 길이가 같다고 설명했다.",
        "`return`하지 않은 함수의 결과가 `undefined`라고 설명했다.",
        "`filter` 다음에 `map`을 쓰는 코드를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`[1, 2, 3, 4].filter((n) => n % 2)`의 결과는?",
      choices: ["`[2, 4]`", "`[1, 0, 1, 0]`", "`[1, 3]`", "`2`"],
      answer: 2,
      explanation: "나머지가 1이면 참으로 치고 0이면 거짓으로 친다. 참인 홀수만 남는다. `[1, 0, 1, 0]`은 `map`을 썼을 때의 결과다.",
    },
    {
      key: "c2",
      question: "주문 목록에서 아이디가 7인 주문 **하나**를 꺼내 고객 이름을 보여 주려고 한다. 알맞은 메서드는?",
      choices: ["`find`", "`filter`", "`map`", "`some`"],
      answer: 0,
      explanation: "`find`는 찾은 값 자체를 돌려준다. `filter`는 하나만 찾아도 배열에 담아 돌려주므로 `[0]`으로 한 번 더 꺼내야 한다. `some`은 있는지 없는지만 알려 준다.",
    },
    {
      key: "c3",
      question: "빈 장바구니에서 `cart.reduce((sum, i) => sum + i.price)`가 `TypeError`를 냈다. 알맞은 수정은?",
      choices: [
        "`cart`가 비었으면 `null`을 넣는다.",
        "`reduce`를 `map`으로 바꾼다.",
        "화살표 함수에 중괄호를 붙인다.",
        "둘째 인자로 시작값 0을 넘긴다.",
      ],
      answer: 3,
      explanation: "빈 배열에서 시작값이 없으면 돌려줄 값이 없어 오류가 난다. 시작값 0을 주면 빈 배열의 합은 0이다. 시작값이 있어야 첫 항목도 다른 항목과 똑같이 더해진다.",
    },
    {
      key: "c4",
      question: "`[100, 25, 3].sort()`의 결과는?",
      choices: ["`[3, 25, 100]`", "`[100, 25, 3]`", "`[100, 3, 25]`", "`[25, 3, 100]`"],
      answer: 1,
      explanation: "비교 함수가 없으면 글로 바꾸어 비교한다. `\"100\"`, `\"25\"`, `\"3\"`은 첫 글자가 1, 2, 3이라 이미 사전 순서다. 수의 크기로 정렬하려면 `(a, b) => a - b`를 넘긴다.",
    },
    {
      key: "c5",
      question: "할 일 목록 `todos`를 바꾸지 않고, 끝에 `todo`를 더한 새 배열을 만드는 코드는?",
      choices: ["`todos.push(todo)`", "`[todos, todo]`", "`[...todos, todo]`", "`todos + todo`"],
      answer: 2,
      explanation: "`...`으로 값을 풀어 놓고 새 값을 더한다. `[todos, todo]`는 배열 안에 배열이 들어간 두 칸짜리 배열이다. `push`는 원본을 바꾸고 새 길이를 돌려준다.",
    },
  ],
  references: [
    { title: "MDN · Array", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array", note: "메서드마다 원본을 바꾸는지 적힌 표가 있다" },
    { title: "MDN · Array.prototype.reduce()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce", note: "시작값이 있을 때와 없을 때의 차이" },
    { title: "MDN · Array.prototype.toSorted() (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted", note: "원본을 두고 정렬하는 메서드와 지원하는 브라우저(영문)" },
  ],
});
