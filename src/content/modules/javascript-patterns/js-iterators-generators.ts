import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-iterators-generators";

export default defineLesson({
  id: "js-iterators-generators",
  title: "반복과 제너레이터",
  tier: "core",
  requires: ["js-higher-order", "js-destructuring-spread"],
  goal: "값을 하나씩 만드는 제너레이터를 작성하고, 끝이 없거나 큰 자료에서 필요한 만큼만 처리할 수 있다.",
  why: "기록 백만 줄에서 오류 열 줄만 표시하려고 한다. 백만 줄을 모두 변환한 뒤에 오류를 찾으면 필요하지 않은 줄을 처리하는 데 대부분의 시간을 쓴다. 한 줄씩 처리하다가 열 줄을 찾은 순간 멈추면 이 시간을 줄일 수 있다.",
  body: md`
### for...of가 값을 하나씩 얻는 방법

배열, 문자열, Map, Set은 모두 \`for...of\`로 반복할 수 있고, \`[...x]\`로 펼쳐 배열로 만들 수 있다. 이처럼 값을 하나씩 차례로 얻을 수 있는 객체를 **반복 가능한 객체(iterable)**라 한다.

\`for...of\`는 반복을 시작할 때 이 객체에서 반복자를 얻는다. **반복자(iterator)**는 \`next()\`를 호출할 때마다 다음 값을 하나씩 반환하는 객체다.

다음 코드는 \`for...of\`가 내부에서 하는 일을 직접 실행한다. \`next()\`를 세 번 호출할 때 반환되는 객체가 어떻게 달라지는지 확인한다.

- \`Symbol.iterator\`: 반복자를 만드는 메서드의 이름으로 JavaScript가 정해 둔 값이다. 문자열로 된 속성 이름과 겹치지 않는다.
- \`배열[Symbol.iterator]()\`: 대괄호 안의 값이 이름인 메서드를 호출한다. 그 배열의 반복자가 반환된다.

\`\`\`js-run
const letters = ["가", "나"][Symbol.iterator]();   // 배열의 반복자를 얻는다
console.log(letters.next());
console.log(letters.next());
console.log(letters.next());
\`\`\`

\`\`\`output
{ value: "가", done: false }
{ value: "나", done: false }
{ value: undefined, done: true }
\`\`\`

\`next()\`가 반환하는 객체에는 속성이 두 개 있다. \`value\`는 이번에 얻은 값이고, \`done\`은 반복이 끝났는지를 나타낸다. 원소가 두 개이므로 셋째 호출에서 \`done\`이 \`true\`가 된다. \`for...of\`는 \`done\`이 \`true\`가 될 때까지 \`next()\`를 호출하면서, 얻은 \`value\`로 반복문의 본문을 실행한다.

\`{ a: 1 }\` 같은 일반 객체에는 \`Symbol.iterator\` 메서드가 없다. 그래서 \`for (const x of { a: 1 })\`을 실행하면 \`TypeError\`가 발생한다. 일반 객체는 \`Object.entries(객체)\`로 키와 값의 배열을 만들어 반복한다.

### 제너레이터: 멈췄다가 이어서 실행하는 함수

지금까지 배운 함수는 호출하면 끝까지 한 번에 실행되고 값을 한 번만 반환한다. 값을 여러 개 만들면서 하나씩 전달하려면 다른 종류의 함수가 필요하다.

**제너레이터(generator)**는 \`yield\`에서 실행을 멈추고 값을 전달한 뒤, 다음 요청 때 이어서 실행하는 함수다. \`function\` 뒤에 별표를 붙여 \`function*\`로 정의한다. 이 레슨에서는 \`yield\`로 값을 전달하는 동작을 '값을 내보낸다'고 한다.

제너레이터를 호출하면 본문은 실행되지 않고 반복자가 반환된다. 이 반복자의 \`next()\`를 호출할 때마다 다음 \`yield\`까지 실행된다. 이 반복자는 반복 가능한 객체이기도 하므로 \`for...of\`와 \`[...x]\`에 사용할 수 있다.

다음 코드에서 "아직 실행되지 않았다"가 "시작"보다 먼저 출력되는 것을 확인한다.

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

실행 순서는 다음 표와 같다.

| 단계 | 제너레이터에서 실행되는 부분 | 전달되는 값 |
| --- | --- | --- |
| \`steps()\` 호출 | 없음. 반복자만 만든다 | 없음 |
| 첫째 \`next()\` | "시작" 출력, \`yield 1\`에서 멈춤 | 1 |
| 둘째 \`next()\` | "사이" 출력, \`yield 2\`에서 멈춤 | 2 |
| 셋째 \`next()\` | "끝" 출력, 함수가 끝남 | 없음(\`done: true\`) |

값을 하나 만들고, 그 값을 사용하고, 다음 값을 만드는 순서로 실행된다. 반복문이 값을 더 요청하지 않으면 제너레이터도 더 실행되지 않는다.

### 끝이 없는 값에서 필요한 만큼만 얻기

제너레이터는 요청받은 만큼만 실행되므로 끝이 없는 수열도 나타낼 수 있다. 다음 코드의 \`count\`는 1부터 1씩 늘어나는 수를 끝없이 내보낸다. \`yield from++\`는 \`from\`을 1 늘리고, 늘리기 전의 값을 내보낸다.

첫째 출력은 제곱이 50을 넘는 첫 수를 찾은 결과다. 둘째 출력은 3의 배수를 앞에서부터 세 개 얻어 제곱한 결과이고, 여기에 사용한 \`take\`와 \`toArray\`는 다음 절에서 설명한다.

\`\`\`js-run
function* count(from = 1) {
  while (true) yield from++;
}

for (const n of count()) {
  if (n * n > 50) {
    console.log("제곱이 50을 넘는 첫 수:", n);
    break;                                     // 반복을 끝내면 count도 더 실행되지 않는다
  }
}

console.log(count().filter((n) => n % 3 === 0).map((n) => n * n).take(3).toArray());
\`\`\`

\`\`\`output
제곱이 50을 넘는 첫 수: 8
[9, 36, 81]
\`\`\`

\`while (true)\`는 조건이 언제나 참인 반복문이다. 그래도 \`yield\`마다 실행이 멈추므로 다른 코드가 실행될 수 있다. 7의 제곱은 49, 8의 제곱은 64이므로 \`n\`이 8일 때 \`break\`로 반복이 끝난다.

반면 \`[...count()]\`는 \`done\`이 \`true\`가 될 때까지 값을 모으므로 끝나지 않는다. 실제 페이지에서는 메모리가 부족해져 탭이 종료된다. 이 사이트의 실습에서는 그 전에 실행을 중단하고 알린다.

### 반복자의 메서드와 배열의 메서드

위 코드의 마지막 줄처럼 제너레이터가 반환한 반복자에도 메서드가 있다.

- \`filter(함수)\`, \`map(함수)\`: 배열의 메서드와 같은 조건 검사와 변환을 하지만, 배열이 아니라 새 반복자를 반환한다.
- \`take(개수)\`: 앞에서부터 그 개수만큼만 내보내고 끝나는 반복자를 반환한다.
- \`toArray()\`: 반복자를 끝까지 실행해 모든 값을 담은 배열을 반환한다.

\`filter\`, \`map\`, \`take\`를 호출한 시점에는 아무 값도 처리하지 않는다. \`toArray()\`나 반복문이 값을 요청할 때 **필요한 값만 하나씩** 처리한다. 이 메서드들은 2025년부터 주요 브라우저의 최신 버전이 지원한다.

다음 표는 \`map\`으로 변환한 뒤 \`filter\`로 조건에 맞는 값을 남기는 작업에서 두 방법을 비교한다.

| 비교 항목 | 배열의 메서드 | 반복자의 메서드 |
| --- | --- | --- |
| 처리 순서 | 모두 변환한 뒤 모두 검사한다 | 하나를 변환하고 바로 검사한 뒤 다음 값으로 넘어간다 |
| 중간 결과 | 단계마다 배열을 만든다 | 배열을 만들지 않는다 |
| 앞의 몇 개만 필요할 때 | 전부 처리한다 | 필요한 만큼만 처리한다 |
| 결과를 다시 반복하기 | 여러 번 할 수 있다 | **한 번만** 할 수 있다 |

자료가 크지 않고 모든 값을 사용한다면 배열의 메서드가 간단하고, 보통 더 빠르다.

### 트리의 항목을 차례로 내보내기

\`yield*\`는 다른 반복 가능한 객체의 값을 하나씩 모두 내보낸다. 예를 들어 \`yield* ["나", "다"]\`는 \`yield "나"\`와 \`yield "다"\`를 차례로 실행한 것과 같다.

이 문법은 트리를 처리할 때 유용하다. 트리는 한 항목 아래에 여러 항목이 이어지는 계층 구조의 데이터다. [[lesson:js-recursion-trees]]에서 배운 재귀, 곧 함수가 자기 자신을 호출하는 방법을 함께 사용한다.

다음 코드는 가구 분류의 이름을 위에서부터 차례로 내보낸다. \`node.children ?? []\`는 \`children\`이 없으면 빈 배열을 사용한다는 뜻이다.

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

\`walk(menu)\`는 "가구"를 내보낸 뒤 첫 자식인 \`chair\`로 \`walk\`를 호출한다. \`yield*\`가 그 결과인 "의자"와 "안락의자"를 이어서 내보내고, 그다음 "책상"을 내보낸다. \`yield* walk(child)\` 대신 \`walk(child)\`만 쓰면 반복자를 만들기만 하고 값은 내보내지 않는다.

### 직접 만든 객체를 반복 가능하게 만들기

객체에 \`[Symbol.iterator]\`라는 이름의 메서드가 있으면 그 객체는 반복 가능한 객체가 된다. \`for...of\`와 전개 구문은 반복을 시작할 때마다 이 메서드를 호출해 반복자를 얻는다.

다음 코드는 노래 목록을 번호와 함께 내보내는 객체다. 대괄호 안의 값은 메서드의 이름이 되고, 이름 앞에 별표를 붙이면 그 메서드는 제너레이터가 된다. \`this.songs.entries()\`는 배열의 인덱스와 원소를 \`[0, "봄날"]\`처럼 짝지어 하나씩 반환한다.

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

\`playlist\`를 두 번 전개했는데 두 번 모두 노래가 세 곡이다. 전개할 때마다 \`[Symbol.iterator]\`가 새로 호출되어 처음부터 시작하는 반복자를 만들기 때문이다.

:::warn 흔한 오해: 제너레이터가 반환한 반복자는 배열처럼 여러 번 반복할 수 있다
한 번 끝까지 반복한 반복자는 더 내보낼 값이 없다. \`const s = steps(); [...s]; [...s];\`에서 둘째 전개의 결과는 빈 배열이고, 오류도 발생하지 않는다. 여러 번 반복해야 하면 \`toArray()\`로 배열을 만들어 저장한다. 또는 \`playlist\`처럼 반복할 때마다 반복자를 새로 만드는 객체를 사용한다.
:::
`,
  experiment: {
    title: "필요한 만큼만 처리하기",
    diagram: "js-lazy-pipeline",
    instructions: md`
1부터 1씩 늘어나는 수를 제곱하고, 그 결과가 짝수인 값을 앞에서부터 몇 개 얻는 작업입니다. 배열의 메서드와 제너레이터가 이 작업을 처리하는 순서를 비교합니다.

1. "수의 개수"를 8개, "필요한 짝수"를 2개로 설정하십시오. "방법"을 바꾸면서 두 방법의 "처리 횟수"를 비교하십시오.
2. 셀의 숫자는 그 작업을 처리한 순서입니다. 이 숫자를 보고, 두 방법이 제곱과 검사를 어떤 순서로 하는지 설명하십시오.
3. "수의 개수"를 12개로 늘리십시오. 두 방법의 "처리 횟수"는 각각 얼마나 늘어납니까?
`,
    expected: md`
- 배열의 메서드는 제곱 8번과 검사 8번으로 모두 16번이다. 제너레이터는 1부터 4까지 제곱 4번과 검사 4번으로 모두 8번이다.
- 배열의 메서드는 수를 모두 제곱한 뒤 처음부터 다시 검사한다. 제너레이터는 1을 제곱하고 검사한 뒤 2로 넘어간다. 2와 4에서 짝수 두 개를 얻으므로 4에서 멈춘다.
- 배열의 메서드는 제곱 12번과 검사 12번으로 24번이 된다. 제너레이터는 4에서 멈추므로 그대로 8번이다. 5부터는 수를 만들지도 않는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "다음 코드는 제너레이터 `letters`에서 값을 하나 얻은 뒤, 같은 반복자를 두 번 전개합니다. 출력되는 한 줄을 입력하십시오. 값과 값 사이에는 공백이 하나씩 있습니다.",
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
      explanation: "- `first`: 첫째 `next()`가 내보낸 `가`다.\n- 첫째 `[...it].length`: 남은 값은 `yield*`가 내보내는 \"나\"와 \"다\"이므로 `2`다.\n- 둘째 `[...it].length`: 이미 끝까지 반복한 반복자이므로 더 내보낼 값이 없어 `0`이다.\n- `[...letters()].join(\"\")`: `letters()`를 다시 호출하면 처음부터 시작하는 새 반복자가 만들어진다. 세 값을 연결한 `가나다`가 된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "제너레이터 `readLines`는 기록을 한 줄씩 내보낸다. 오류가 있는 줄의 개수를 출력한 뒤 그 줄들을 화면에 표시하려고 다음 순서로 코드를 작성했다.\n\n1. `const errors = readLines().filter((line) => line.includes(\"ERROR\"));`\n2. `console.log([...errors].length);`\n3. `for (const line of errors) show(line);`\n\n`show`는 전달받은 줄을 화면에 표시하는 함수다. 개수는 맞게 출력되지만 화면에는 아무 줄도 표시되지 않는다. 이렇게 되는 이유와 고치는 방법 두 가지를 쓰라.",
      answer: md`
제너레이터가 반환한 반복자는 한 번만 반복할 수 있고, 그 반복자의 \`filter\`가 반환한 \`errors\`도 마찬가지다. 개수를 구하려고 \`[...errors]\`로 전개할 때 이미 끝까지 반복했다. 그래서 다음 반복문에서는 첫 \`next()\`가 바로 \`done: true\`를 반환하고, 본문이 한 번도 실행되지 않는다.

고치는 방법은 두 가지다.

1. 배열로 만들어 저장한다. \`const errors = readLines().filter(…).toArray();\`로 바꾸면 \`errors.length\`로 개수를 구하고 여러 번 반복할 수 있다. 다만 오류 줄을 모두 메모리에 저장한다.
2. 한 번만 반복하면서 표시와 계산을 함께 한다. \`let n = 0; for (const line of errors) { show(line); n++; }\`를 실행한 뒤 \`n\`을 출력한다.
`,
      keyPoints: [
        "전개할 때 이미 끝까지 반복해 더 내보낼 값이 없다고 썼다.",
        "`toArray()`나 전개 구문으로 배열을 만들어 저장하는 방법을 썼다.",
        "한 번만 반복하면서 개수를 함께 구하거나, `readLines()`를 다시 호출해 반복자를 새로 만드는 방법을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "제너레이터 `function* f() { console.log(\"안\"); yield 1; }`을 정의한 뒤 `const g = f();`까지 실행했다. 이때 콘솔에 출력되는 것은?",
      choices: ["안", "1", "안과 1", "아무것도 출력되지 않는다"],
      answer: 3,
      explanation: "제너레이터를 호출하면 반복자만 만들어지고 본문은 실행되지 않는다. 그래서 아무것도 출력되지 않는다. \"안\"은 `g.next()`를 호출하거나 `for...of`로 반복을 시작할 때 출력된다. `yield 1`은 1을 요청한 쪽에 전달할 뿐이고 콘솔에 출력하지 않는다.",
    },
    {
      key: "c2",
      question: "일반 객체를 `for...of`로 반복하는 `for (const x of { a: 1, b: 2 }) console.log(x);`를 실행한 결과는?",
      choices: [
        "1과 2가 출력된다.",
        "반복 가능한 객체가 아니므로 `TypeError`가 발생한다.",
        "`a`와 `b`가 출력된다.",
        "본문이 한 번도 실행되지 않고 다음 줄로 넘어간다.",
      ],
      answer: 1,
      explanation: "`for...of`는 `Symbol.iterator` 메서드로 반복자를 얻는다. 일반 객체에는 이 메서드가 없으므로 `TypeError`가 발생하고, 다음 줄은 실행되지 않는다. 값 1과 2를 얻으려면 `Object.values(객체)`, 키 `a`와 `b`를 얻으려면 `Object.keys(객체)`로 배열을 만들어 반복한다. 둘 다 필요하면 `Object.entries(객체)`를 사용한다.",
    },
    {
      key: "c3",
      question: "제너레이터 `count`는 1부터 1씩 늘어나는 수를 끝없이 내보낸다. 앞의 세 수를 배열로 얻는 코드로 알맞은 것은?",
      choices: [
        "`count().take(3).toArray()`",
        "`[...count()].slice(0, 3)`",
        "`Array.from(count()).slice(0, 3)`",
        "`count()[3]`",
      ],
      answer: 0,
      explanation: "`take(3)`은 값을 세 개만 내보내고 끝나는 반복자를 반환하므로 `toArray()`의 결과는 `[1, 2, 3]`이다. `[...count()]`와 `Array.from(count())`는 반복자가 끝날 때까지 값을 모은다. `count()`는 끝나지 않으므로 뒤의 `slice`가 실행되지 않는다. 반복자에는 인덱스로 값을 읽는 기능이 없어 `count()[3]`은 `undefined`다.",
    },
    {
      key: "c4",
      question: "기록 10,000줄이 배열 `lines`에 있다. `parse`는 줄 하나를 객체로 변환하고, `isError`는 그 객체가 오류 기록인지 검사한다. 첫 오류 기록 하나만 필요하고, 그 기록은 다섯째 줄에 있다. `parse`와 `isError`를 실행하는 횟수가 가장 적은 방법은?",
      choices: [
        "`lines.map(parse).filter(isError)[0]`",
        "`lines.map(parse).find(isError)`",
        "제너레이터로 한 줄씩 `parse`와 `isError`를 실행하고, 첫 오류 기록에서 멈춘다.",
        "`lines.filter(isError).map(parse)[0]`",
      ],
      answer: 2,
      explanation: "제너레이터를 사용하면 한 줄을 변환하고 바로 검사하므로 다섯째 줄에서 끝난다. `parse` 5번과 `isError` 5번이다. 첫째는 두 함수를 10,000번씩 실행한다. 둘째는 `find`가 다섯째에서 멈추지만 그 전에 `parse`를 10,000번 실행한다. 넷째는 `isError`를 10,000번 실행한다. 또 객체로 변환하지 않은 줄을 검사하므로 결과가 틀릴 수 있다.",
    },
    {
      key: "c5",
      question: "배열의 `values()`는 원소를 하나씩 내보내는 반복자를 반환한다. `const it = [1, 2, 3].values().map((x) => x * 2);`를 실행한 뒤 `[...it]`을 두 번 실행한 결과는?",
      choices: [
        "두 번 모두 `[2, 4, 6]`",
        "`[2, 4, 6]`, 그다음 `TypeError`",
        "`[2, 4, 6]`, 그다음 `[4, 8, 12]`",
        "`[2, 4, 6]`, 그다음 `[]`",
      ],
      answer: 3,
      explanation: "반복자의 `map`은 배열이 아니라 새 반복자를 반환하고, 반복자는 한 번만 반복할 수 있다. 첫째 전개에서 끝까지 반복했으므로 둘째 전개의 결과는 빈 배열이다. 끝난 반복자의 `next()`는 `done: true`를 반환할 뿐이므로 `TypeError`는 발생하지 않는다. `map`의 함수가 다시 적용되어 `[4, 8, 12]`가 되지도 않는다. 두 번 모두 `[2, 4, 6]`을 얻으려면 `toArray()`로 배열을 만들어 저장한다.",
    },
  ],
  references: [
    { title: "javascript.info · 제너레이터", url: "https://ko.javascript.info/generators", note: "yield와 yield*의 동작" },
    { title: "MDN · 반복 프로토콜", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Iteration_protocols", note: "next와 Symbol.iterator가 지켜야 하는 규칙" },
    { title: "MDN · Iterator", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator", note: "map, filter, take와 지원하는 브라우저 (영문)" },
  ],
});
