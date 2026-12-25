import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-higher-order";

export default defineLesson({
  id: "js-higher-order",
  title: "함수를 만드는 함수",
  tier: "core",
  requires: ["js-arrays", "js-map-set"],
  goal: "함수를 받아 새 함수를 돌려주는 함수로 비교, 검사, 결과 기억을 조립한다.",
  why: "가격순, 이름순, 최신순에 오름차순과 내림차순까지 있으면 비교 함수가 여섯 개다. 기준과 방향을 따로 만들어 조립하면 새 기준을 한 줄로 더한다.",
  body: md`
### 돌려준 함수는 만들 때의 값을 기억한다

함수는 값이므로 함수에서 함수를 돌려줄 수 있다. 돌려준 함수는 **만들어질 때 보이던 변수를 계속 쓴다**. 이것을 클로저라 하고, 자세한 규칙은 [[lesson:js-closures-this]]에서 다룬다.

\`\`\`js-run
const atLeast = (min) => (value) => value >= min;

const isAdult = atLeast(19);          // min이 19인 함수
const isExpensive = atLeast(50000);   // min이 50000인 함수

console.log(isAdult(20), isExpensive(20));
console.log([12, 30, 19].filter(atLeast(19)));
\`\`\`

\`\`\`output
true false
[30, 19]
\`\`\`

\`atLeast(19)\`는 아직 비교하지 않는다. **비교할 함수를 만들어** 돌려줄 뿐이다. \`filter\`에는 함수를 넘겨야 하므로 이 결과를 그대로 넘긴다.

### 비교 함수 조립하기

\`toSorted\`에 넘기는 비교 함수는 앞에 올 것이 정해지면 음수나 양수를, 순서가 같으면 0을 돌려준다. 기준, 방향, 다음 기준을 따로 만든다.

\`\`\`js-run
const by = (pick) => (a, b) => {
  const x = pick(a), y = pick(b);
  return x < y ? -1 : x > y ? 1 : 0;
};
const reverse = (compare) => (a, b) => compare(b, a);
const chain = (...compares) => (a, b) => {
  for (const compare of compares) {
    const order = compare(a, b);
    if (order !== 0) return order;     // 정해졌으면 다음 기준을 보지 않는다
  }
  return 0;
};

const items = [
  { name: "컵", price: 9000 },
  { name: "접시", price: 12000 },
  { name: "수저", price: 9000 },
];
const cheapFirst = chain(by((x) => x.price), by((x) => x.name));

console.log(items.toSorted(cheapFirst).map((x) => x.name));
console.log(items.toSorted(reverse(by((x) => x.price))).map((x) => x.name));
\`\`\`

\`\`\`output
["수저", "컵", "접시"]
["접시", "컵", "수저"]
\`\`\`

\`reverse\`는 두 항목의 자리를 바꿔 넘긴다. 어떤 비교 함수에도 쓸 수 있으므로 내림차순 함수를 따로 만들지 않아도 된다.

### 차례로 적용하기

앞의 결과를 다음 함수에 넘기는 일이 이어지면 함수의 배열을 \`reduce\`로 잇는다.

\`\`\`js-run
const pipe = (...steps) => (value) => steps.reduce((v, step) => step(v), value);

const toSlug = pipe(
  (s) => s.trim(),
  (s) => s.toLowerCase(),
  (s) => s.replace(/[^a-z0-9가-힣]+/g, "-"),
);
console.log(toSlug("  Hello World 2027 "));
\`\`\`

\`\`\`output
hello-world-2027
\`\`\`

단계를 빼거나 순서를 바꾸기 쉽다. 단계가 두세 개뿐이고 한 곳에서만 쓴다면 변수에 차례로 담는 편이 읽기 쉽다.

### 결과 기억하기

같은 인자로 여러 번 부르는 느린 함수는 결과를 Map에 담아 두고 다시 쓴다.

\`\`\`js-run
function memoize(fn) {
  const saved = new Map();
  return (key) => {
    if (!saved.has(key)) saved.set(key, fn(key));
    return saved.get(key);
  };
}

let runs = 0;
const slowSquare = memoize((n) => { runs++; return n * n; });
console.log(slowSquare(12), slowSquare(12), slowSquare(5));
console.log("계산한 횟수:", runs);
\`\`\`

\`\`\`output
144 144 25
계산한 횟수: 2
\`\`\`

기억해도 되는 함수에는 조건이 있다.

- **같은 인자에 언제나 같은 답**을 낸다. 지금 시각이나 화면의 상태를 읽는 함수는 옛 답을 돌려주게 된다.
- **부르는 것 말고 하는 일이 없다.** 저장하거나 보내는 함수는 둘째부터 그 일을 하지 않는다.
- 인자가 객체이면 내용이 같아도 다른 키다. 구분할 값을 뽑는 함수를 따로 받는다. 실습에서 만든다.

기억한 답은 저절로 지워지지 않는다. 인자의 종류가 끝없이 늘어나면 메모리도 계속 는다.

:::warn 흔한 실수: 인자를 여러 개 받는 함수를 map에 그대로 넘긴다
\`["1", "2", "3"].map(parseInt)\`의 결과는 \`[1, NaN, NaN]\`이다. \`map\`은 값 다음에 **번호와 배열도** 넘기고, \`parseInt\`는 둘째 인자를 진법으로 읽기 때문이다. \`map((s) => parseInt(s, 10))\`이나 \`map(Number)\`로 쓴다. 다른 곳에서 만든 함수를 넘길 때는 인자를 몇 개 받는지 확인한다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
const add = (n) => (x) => x + n;
const twice = (fn) => (x) => fn(fn(x));

const step = twice(add(3));
console.log(step(10), twice(twice(add(1)))(0), typeof add(1));
`,
      expected: "16 4 function",
      explanation: "`twice(add(3))`은 3을 두 번 더한다. `twice(twice(add(1)))`은 두 번 더하는 일을 두 번 하므로 네 번 더한다. `add(1)`은 아직 더하지 않은 함수다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`const now = memoize(() => new Date().toLocaleTimeString());`을 화면의 시계에 썼더니 시각이 멈췄다. 까닭을 설명하고, 결과를 기억해도 되는 함수의 조건을 쓰라.",
      answer: md`
인자 없이 부르므로 키가 언제나 \`undefined\`다. 처음 부른 때의 시각을 기억한 뒤로는 함수를 다시 실행하지 않고 그 글만 돌려준다.

기억해도 되는 함수는 다음을 지켜야 한다.

- 답이 인자만으로 정해진다. 시각, 난수, 바뀌는 바깥 변수, 화면의 상태를 읽지 않는다.
- 돌려주는 값 말고 다른 일을 하지 않는다. 두 번째부터는 그 일이 생략된다.
`,
      keyPoints: [
        "처음 결과를 계속 돌려준다고 썼다.",
        "인자가 같으면 답이 같아야 한다고 썼다.",
        "저장이나 전송처럼 다른 일을 하는 함수도 안 된다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const atLeast = (min) => (v) => v >= min;`일 때 `atLeast(10)`의 값은?",
      choices: ["10과 비교해 나온 `true`", "`v`가 없어서 나온 `false`", "`v`를 받아 10 이상인지 답하는 함수", "10보다 크거나 같은 수를 모은 배열"],
      answer: 2,
      explanation: "처음 부르면 `min`이 10인 새 함수가 돌아온다. 비교는 그 함수를 `atLeast(10)(25)`처럼 다시 부를 때 일어난다.",
    },
    {
      key: "c2",
      question: "`chain(by((x) => x.price), by((x) => x.name))`에서 이름을 비교하는 때는?",
      choices: [
        "가격이 같을 때",
        "언제나 가격과 함께",
        "가격이 다를 때",
        "가격이 0일 때",
      ],
      answer: 0,
      explanation: "앞의 비교가 0이 아니면 바로 돌려주므로 뒤의 기준을 보지 않는다. 0, 곧 가격이 같을 때만 이름으로 정한다.",
    },
    {
      key: "c3",
      question: "`[\"10\", \"10\", \"10\"].map(parseInt)`의 결과가 `[10, NaN, 2]`인 까닭은?",
      choices: [
        "`parseInt`가 부를 때마다 다른 답을 낸다.",
        "`map`이 넘긴 번호 0, 1, 2를 진법으로 읽는다.",
        "글이 수로 바뀌면서 오차가 생긴다.",
        "`map`은 글의 배열에 쓸 수 없다.",
      ],
      answer: 1,
      explanation: "차례로 `parseInt(\"10\", 0)`, `parseInt(\"10\", 1)`, `parseInt(\"10\", 2)`가 실행된다. 0은 10진법으로 보고, 1진법은 없어 NaN이며, 2진법의 10은 2다. `map(Number)`처럼 인자를 하나만 쓰는 함수를 넘긴다.",
    },
    {
      key: "c4",
      question: "`memoize`로 감싸도 되는 함수는?",
      choices: [
        "장바구니를 서버에 저장하는 함수",
        "1부터 6까지의 수를 무작위로 돌려주는 함수",
        "지금 로그인한 사용자의 이름을 읽는 함수",
        "우편번호의 모양이 맞는지 검사하는 함수",
      ],
      answer: 3,
      explanation: "모양 검사는 인자만으로 답이 정해지고 다른 일을 하지 않는다. 저장은 둘째부터 실행되지 않고, 난수는 같은 수만 나오며, 사용자가 바뀌어도 옛 이름이 나온다.",
    },
    {
      key: "c5",
      question: "`memoize`로 감싼 함수를 `f({ id: 1 })`로 두 번 불렀더니 두 번 모두 계산했다. 까닭은?",
      choices: [
        "Map은 객체를 키로 쓸 수 없다.",
        "부를 때마다 새 객체라 다른 키로 본다.",
        "`id`가 수여서 글로 바뀌었다.",
        "결과가 객체이면 기억하지 않고 다시 계산한다.",
      ],
      answer: 1,
      explanation: "Map은 객체를 키로 쓸 수 있지만 내용이 아니라 같은 객체인지로 비교한다. `(user) => user.id`처럼 구분할 값을 뽑아 키로 쓰면 한 번만 계산한다.",
    },
  ],
  references: [
    { title: "Eloquent JavaScript · Higher-Order Functions", url: "https://eloquentjavascript.net/05_higher_order.html", note: "함수를 주고받아 되풀이를 줄이는 예 (영문)" },
    { title: "MDN · 클로저", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Closures", note: "돌려준 함수가 변수를 기억하는 규칙" },
    { title: "MDN · Array.prototype.toSorted()", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted", note: "비교 함수의 약속" },
  ],
});
