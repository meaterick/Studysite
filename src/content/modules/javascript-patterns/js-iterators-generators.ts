import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-iterators-generators";

export default defineLesson({
  id: "js-iterators-generators",
  title: "반복과 제너레이터",
  tier: "core",
  requires: ["js-higher-order", "js-destructuring-spread"],
  goal: "값을 하나씩 만드는 제너레이터를 쓰고, 끝이 없거나 큰 자료에서 필요한 만큼만 꺼내 처리한다.",
  why: "백만 줄의 기록에서 오류 열 줄만 보여 주면 되는데, 모든 줄을 나누고 바꾼 뒤에 고르면 거의 모든 일을 버린다.",
  body: md`
### for...of가 하는 일

배열, 문자열, Map, Set은 모두 \`for...of\`로 돌고 \`[...x]\`로 펼 수 있다. 이런 값을 **반복할 수 있는 값**이라 한다. \`for...of\`는 값에게 "다음 것"을 계속 달라고 한다.

\`\`\`js-run
const letters = ["가", "나"][Symbol.iterator]();   // 다음 것을 주는 객체를 얻는다
console.log(letters.next());
console.log(letters.next());
console.log(letters.next());
\`\`\`

\`\`\`output
{ value: "가", done: false }
{ value: "나", done: false }
{ value: undefined, done: true }
\`\`\`

\`next()\`가 \`done: true\`를 돌려주면 반복이 끝난다. 보통의 객체에는 이 약속이 없어 \`for (const x of { a: 1 })\`은 \`TypeError\`가 난다. \`Object.entries(객체)\`로 배열을 만들어 돈다.

### 제너레이터: 멈췄다가 이어서 하는 함수

\`function*\`로 만든 함수를 **제너레이터**라 한다. 부르면 바로 실행되지 않고, \`next()\`를 받을 때마다 다음 \`yield\`까지 실행한 뒤 멈춘다.

\`\`\`js-run
function* steps() {
  console.log("시작");
  yield 1;
  console.log("사이");
  yield 2;
  console.log("끝");
}

const s = steps();
console.log("아직 실행되지 않았다");
for (const value of s) console.log("받은 값", value);
\`\`\`

\`\`\`output
아직 실행되지 않았다
시작
받은 값 1
사이
받은 값 2
끝
\`\`\`

값을 만드는 쪽과 쓰는 쪽이 한 번씩 번갈아 실행된다. 쓰는 쪽이 그만두면 만드는 쪽도 더 만들지 않는다.

### 끝이 없는 자료도 만들 수 있다

\`\`\`js-run
function* count(from = 1) {
  while (true) yield from++;
}

for (const n of count()) {
  if (n * n > 50) {
    console.log("제곱이 50을 넘는 첫 수:", n);
    break;                                     // 반복을 멈추면 count도 멈춘다
  }
}

console.log(count().filter((n) => n % 3 === 0).map((n) => n * n).take(3).toArray());
\`\`\`

\`\`\`output
제곱이 50을 넘는 첫 수: 8
[9, 36, 81]
\`\`\`

\`while (true)\`인데 멈추지 않는 이유는 \`yield\`마다 쉬기 때문이다. \`[...count()]\`는 끝까지 받으려 하므로 끝나지 않는다. 실제 페이지에서는 메모리가 바닥나 탭이 꺼지고, 이 사이트의 실습은 그 전에 멈추고 알려 준다.

제너레이터가 돌려준 값에도 \`map\`, \`filter\`, \`take\` 같은 메서드가 있다. 배열의 메서드와 달리 **필요한 값만 하나씩** 지나가고, \`toArray()\`나 반복문이 값을 받을 때 실행된다. 2025년부터 주요 브라우저의 최신 판이 지원한다.

| | 배열의 \`map\`·\`filter\` | 제너레이터의 \`map\`·\`filter\` |
| --- | --- | --- |
| 하는 순서 | 모두 바꾼 뒤 모두 고른다 | 하나를 바꾸고 바로 고른다 |
| 중간 결과 | 단계마다 배열을 만든다 | 만들지 않는다 |
| 앞의 몇 개만 필요할 때 | 전부 처리한다 | 필요한 만큼만 처리한다 |
| 다시 돌기 | 몇 번이든 된다 | **한 번만** 된다 |

모두 쓸 자료이고 크지 않다면 배열이 간단하고, 보통 더 빠르다.

### 나무를 따라가며 하나씩

\`yield*\`는 다른 반복할 수 있는 값의 항목을 그대로 이어서 내보낸다. 재귀([[lesson:js-recursion-trees]])와 함께 쓰면 나무를 평평하게 돌 수 있다.

\`\`\`js-run
function* walk(node) {
  yield node.name;
  for (const child of node.children ?? []) yield* walk(child);
}

const chair = { name: "의자", children: [{ name: "안락의자" }] };
const menu = { name: "가구", children: [chair, { name: "책상" }] };
console.log([...walk(menu)]);
\`\`\`

\`\`\`output
["가구", "의자", "안락의자", "책상"]
\`\`\`

### 내 객체를 반복할 수 있게 만들기

\`[Symbol.iterator]\`라는 이름의 메서드를 두면 \`for...of\`와 전개가 그 메서드를 부른다. 별표를 붙이면 제너레이터로 쓸 수 있다.

\`\`\`js-run
const playlist = {
  songs: ["봄날", "소나기", "첫눈"],
  *[Symbol.iterator]() {
    for (const [i, title] of this.songs.entries()) yield \`\${i + 1}. \${title}\`;
  },
};

console.log([...playlist]);
console.log([...playlist].length);
\`\`\`

\`\`\`output
["1. 봄날", "2. 소나기", "3. 첫눈"]
3
\`\`\`

:::warn 흔한 오해: 제너레이터가 돌려준 값은 배열처럼 여러 번 돌 수 있다
한 번 끝까지 돌면 비어 있다. \`const s = steps(); [...s]; [...s];\`에서 둘째는 빈 배열이고 오류도 나지 않는다. 여러 번 돌아야 하면 \`toArray()\`로 배열을 만들어 두거나, 위의 \`playlist\`처럼 돌 때마다 새로 만드는 객체를 쓴다.
:::
`,
  experiment: {
    title: "필요한 만큼만 처리하기",
    diagram: "js-lazy-pipeline",
    instructions: md`
1부터 이어지는 수를 제곱하고 짝수만 골라 앞의 몇 개를 얻습니다.

1. 수 여덟 개에서 짝수 두 개를 얻을 때, 두 방법의 "한 일"을 비교하십시오.
2. 칸에 적힌 순서를 보고, 두 방법이 제곱과 검사를 어떤 차례로 하는지 말하십시오.
3. 수의 개수를 12로 늘리십시오. 두 방법의 한 일은 각각 얼마나 늘어납니까?
`,
    expected: md`
- 배열 메서드는 16번, 제너레이터는 8번이다.
- 배열 메서드는 모두 제곱한 뒤 처음부터 다시 검사한다. 제너레이터는 1을 제곱하고 검사한 뒤 2로 넘어가고, 짝수 두 개를 얻은 4에서 멈춘다.
- 배열 메서드는 24번으로 늘어난다. 제너레이터는 그대로 8번이다. 뒤의 수는 만들지도 않는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
function* letters() {
  yield "가";
  yield* ["나", "다"];
}

const it = letters();
const first = it.next().value;
console.log(first, [...it].length, [...it].length, [...letters()].join(""));
`,
      expected: "가 2 0 가나다",
      explanation: "하나를 꺼냈으므로 남은 것은 둘이다. 끝까지 돈 뒤에는 비어 있어 0이다. `letters()`를 다시 부르면 새로 시작한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`const errors = readLines().filter((l) => l.includes(\"ERROR\"));`에서 `readLines`는 제너레이터다. `console.log([...errors].length);` 다음에 `for (const e of errors) show(e);`를 썼더니 화면에 아무것도 나오지 않는다. 까닭과 고치는 방법 두 가지를 쓰라.",
      answer: md`
제너레이터에서 만든 값은 한 번만 돌 수 있다. 개수를 세려고 전개할 때 이미 끝까지 돌았으므로, 다음 반복문에서는 바로 \`done: true\`가 나와 한 번도 실행되지 않는다.

1. 배열로 만들어 둔다: \`const errors = readLines().filter(…).toArray();\` 개수도 세고 여러 번 돌 수 있지만 모두 메모리에 담는다.
2. 한 번만 돈다: 보여 주면서 센다. \`let n = 0; for (const e of errors) { show(e); n++; }\`
`,
      keyPoints: [
        "이미 끝까지 돌아 비어 있다고 썼다.",
        "배열로 바꿔 두는 방법을 썼다.",
        "한 번만 돌거나 다시 만드는 방법을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`function* f() { console.log(\"안\"); yield 1; }`일 때 `const g = f();`까지 실행하면 출력되는 것은?",
      choices: ["안", "1", "안과 1", "아무것도 출력되지 않는다"],
      answer: 3,
      explanation: "제너레이터 함수를 부르면 객체만 만들어지고 안의 코드는 실행되지 않는다. `g.next()`를 부르거나 반복문으로 돌 때 첫 `yield`까지 실행된다.",
    },
    {
      key: "c2",
      question: "`for (const x of { a: 1, b: 2 })`를 실행하면?",
      choices: [
        "`x`가 1, 2가 된다.",
        "반복할 수 없는 값이라 `TypeError`가 난다.",
        "`x`가 `\"a\"`, `\"b\"`가 된다.",
        "안의 코드가 한 번도 실행되지 않고 다음 줄로 넘어간다.",
      ],
      answer: 1,
      explanation: "보통의 객체에는 `Symbol.iterator` 메서드가 없다. 키는 `Object.keys`, 값은 `Object.values`, 둘 다는 `Object.entries`로 배열을 만들어 돈다.",
    },
    {
      key: "c3",
      question: "끝이 없는 `count()`에서 앞의 세 수를 배열로 얻는 코드로 맞는 것은?",
      choices: [
        "`count().take(3).toArray()`",
        "`[...count()].slice(0, 3)`",
        "`Array.from(count()).slice(0, 3)`",
        "`count()[3]`",
      ],
      answer: 0,
      explanation: "`take`는 세 개를 받으면 멈춘다. 전개와 `Array.from`은 끝까지 받으려 하므로 `slice`까지 가지 못하고 페이지가 멈춘다. 제너레이터에는 번호로 꺼내는 기능이 없다.",
    },
    {
      key: "c4",
      question: "만 줄 가운데 앞에서 처음 나오는 오류 한 줄만 필요하고, 오류는 다섯째 줄에 있다. 줄마다 하는 일이 가장 적은 것은?",
      choices: [
        "`lines.map(parse).filter(isError)[0]`",
        "`lines.map(parse).find(isError)`",
        "제너레이터로 한 줄씩 `parse`하고 첫 오류에서 멈춘다.",
        "`lines.filter(isError).map(parse)[0]`",
      ],
      answer: 2,
      explanation: "하나를 바꾸고 바로 확인하면 다섯 줄에서 끝난다. 첫째와 둘째는 만 줄을 모두 `parse`한 뒤에 찾는다. 넷째는 만 줄을 모두 검사하고, 바꾸기 전의 줄을 검사하므로 결과도 다를 수 있다.",
    },
    {
      key: "c5",
      question: "`const it = [1, 2, 3].values().map((x) => x * 2);`를 만든 뒤 `[...it]`을 두 번 실행한다. 결과는?",
      choices: [
        "두 번 모두 `[2, 4, 6]`",
        "`[2, 4, 6]`, 그다음 `TypeError`",
        "`[2, 4, 6]`, 그다음 `[4, 8, 12]`",
        "`[2, 4, 6]`, 그다음 `[]`",
      ],
      answer: 3,
      explanation: "`values()`가 돌려준 것은 배열이 아니라 한 번만 도는 값이다. 끝까지 돈 뒤에는 오류 없이 빈 결과가 나온다. 여러 번 쓰려면 `toArray()`로 배열을 만든다.",
    },
  ],
  references: [
    { title: "javascript.info · 제너레이터", url: "https://ko.javascript.info/generators", note: "yield와 yield*의 동작" },
    { title: "MDN · 반복 프로토콜", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Iteration_protocols", note: "next와 Symbol.iterator의 약속" },
    { title: "MDN · Iterator", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator", note: "map, filter, take와 지원하는 브라우저 (영문)" },
  ],
});
