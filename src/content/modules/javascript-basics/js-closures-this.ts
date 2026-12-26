import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-closures-this";

export default defineLesson({
  id: "js-closures-this",
  title: "클로저와 this",
  tier: "supplement",
  requires: ["js-objects-references"],
  goal: "함수 안의 변수에 값을 저장해 두고 바깥 코드가 직접 바꾸지 못하게 만들며, 함수를 호출하는 형식을 보고 `this`의 값을 판정한다.",
  why: "결제 버튼을 빠르게 두 번 누르면 결제가 두 번 실행될 수 있다. 이를 막으려면 이미 실행했는지를 저장해 두고, 다른 코드가 그 값을 실수로 바꾸지 못하게 해야 한다. 이 레슨에서는 그런 함수를 만드는 방법을 배운다. 객체에서는 제대로 동작하던 메서드가 다른 곳에 전달되면 오류를 내는 이유와 고치는 방법도 다룬다.",
  body: md`
### 함수가 끝난 뒤에도 유지되는 변수

번호표를 발행하는 프로그램은 현재 번호를 저장해 두고 발행할 때마다 1씩 늘려야 한다. 번호를 함수 밖의 변수에 저장하면 다른 코드가 실수로 바꿀 수 있다. 반대로 함수 안에서 선언하면 호출할 때마다 변수가 새로 만들어져 번호가 늘어나지 않는다.

이 문제는 함수 안에서 다른 함수를 만들어 반환하면 해결된다. 안쪽 함수가 바깥 함수의 변수를 사용하면, 바깥 함수의 실행이 끝난 뒤에도 그 변수는 없어지지 않는다. 이처럼 함수가 자신이 정의된 위치의 변수를 나중에도 계속 사용할 수 있는 성질, 또는 그런 함수를 **클로저(closure)**라 한다.

아래 \`makeTicket\`은 시작 번호를 전달받고, 호출할 때마다 다음 번호를 반환하는 **함수**를 반환한다. \`return number++;\`는 \`number\`의 현재 값을 반환하고 \`number\`를 1 늘린다. 화살표 함수 \`() => number++\`도 같은 일을 한다. 출력에서 두 함수의 번호가 따로 늘어나는지 확인한다.

\`\`\`js-run
function makeTicket(start) {
  let number = start;          // makeTicket 안에서만 사용할 수 있는 변수
  return () => number++;       // 현재 번호를 반환하고 number를 1 늘리는 함수
}

const ticketA = makeTicket(1);
const ticketB = makeTicket(100);

console.log(ticketA(), ticketA(), ticketA());
console.log(ticketB(), ticketA());
\`\`\`

\`\`\`output
1 2 3
100 4
\`\`\`

\`ticketA\`와 \`ticketB\`에는 \`makeTicket\`이 반환한 함수가 저장되어 있다. 호출할 때마다 \`number\`가 어떻게 바뀌는지 순서대로 정리하면 다음과 같다.

| 순서 | 호출 | 반환값 | \`ticketA\`의 \`number\` | \`ticketB\`의 \`number\` |
| --- | --- | --- | --- | --- |
| 0 | 두 함수를 만든 직후 | 없음 | 1 | 100 |
| 1 | \`ticketA()\` | 1 | 2 | 100 |
| 2 | \`ticketA()\` | 2 | 3 | 100 |
| 3 | \`ticketA()\` | 3 | 4 | 100 |
| 4 | \`ticketB()\` | 100 | 4 | 101 |
| 5 | \`ticketA()\` | 4 | 5 | 101 |

이 결과에서 두 가지 규칙을 확인할 수 있다.

- \`makeTicket\`을 호출할 때마다 변수 \`number\`가 새로 만들어진다. 그래서 \`ticketB\`를 호출해도 \`ticketA\`의 번호는 바뀌지 않는다.
- \`makeTicket\` 밖에서는 \`number\`라는 이름을 사용할 수 없다. 번호는 반환받은 함수를 호출할 때만 바뀌므로, 다른 코드가 실수로 바꿀 수 없다.

### 값의 사본이 아니라 변수를 사용한다

함수를 만든 뒤에 변수의 값이 바뀌면 함수는 어느 값을 사용하는가? 클로저는 함수를 만들 때의 값을 복사해 두지 않고 **변수 자체**를 사용한다. 따라서 함수를 호출하는 시점의 값을 읽는다.

\`\`\`js-run
let name = "민지";
const hello = () => console.log(name);
name = "준호";
hello();
\`\`\`
\`\`\`output
준호
\`\`\`

\`hello\`를 만들 때 \`name\`의 값은 \`"민지"\`였다. 그러나 \`console.log(name)\`은 \`hello()\`를 호출할 때 실행되고, 그때 \`name\`의 값은 \`"준호"\`다.

반복문에서는 한 가지를 더 알아야 한다. \`for (let i = …)\`의 \`i\`는 **반복할 때마다 새 변수로 만들어진다.** 그래서 반복문 안에서 만든 함수는 저마다 다른 \`i\`를 사용한다. 아래 코드는 함수 두 개를 배열에 저장한 뒤, 반복이 끝나고 나서 호출한다.

\`\`\`js-run
const printers = [];
for (let i = 1; i <= 2; i++) {
  printers.push(() => console.log("번호", i));
}
printers[0]();                 // 배열의 첫 번째 함수를 호출한다
printers[1]();
\`\`\`

\`\`\`output
번호 1
번호 2
\`\`\`

첫 번째 함수는 첫 반복의 \`i\`를, 두 번째 함수는 두 번째 반복의 \`i\`를 사용하므로 1과 2가 출력된다.

### 실행 횟수를 제한하는 함수

투표처럼 정해진 횟수까지만 실행해야 하는 작업이 있다. 남은 횟수를 클로저의 변수에 저장하면 이런 함수를 만들 수 있다. 아래 \`limit(times, action)\`은 함수 \`action\`을 \`times\`번까지만 호출하는 새 함수를 반환한다.

이 코드에는 \`...args\`가 두 번 나온다. 점 세 개는 같지만 위치에 따라 하는 일이 다르다.

| 코드 | 위치 | 하는 일 |
| --- | --- | --- |
| \`(...args) => { … }\` | 매개변수 | 전달받은 인자를 모두 모아 배열 \`args\`로 만든다. **나머지 매개변수(rest parameter)**라 한다 |
| \`action(...args)\` | 호출할 때의 인자 | 배열 \`args\`의 원소를 나누어 각각 하나의 인자로 전달한다. 앞에서 배운 전개 구문이다 |

예를 들어 인자 2와 3을 전달받으면 \`args\`는 \`[2, 3]\`이고, \`action(...args)\`는 \`action(2, 3)\`과 같다. 인자가 몇 개인지 몰라도 모두 전달할 수 있다.

\`\`\`js-run
function limit(times, action) {
  let left = times;              // 남은 횟수
  return (...args) => {
    if (left === 0) return;      // 남은 횟수가 없으면 여기에서 끝낸다
    left--;                      // 남은 횟수를 1 줄인다
    return action(...args);
  };
}

const vote = limit(3, (who) => console.log(who, "투표"));
vote("가"); vote("나"); vote("다"); vote("라");
\`\`\`

\`\`\`output
가 투표
나 투표
다 투표
\`\`\`

\`left\`는 3에서 시작해 호출할 때마다 2, 1, 0으로 줄어든다. 네 번째 호출 \`vote("라")\`에서는 \`left\`가 0이므로 \`if (left === 0) return;\`에서 함수가 끝난다. 그래서 \`action\`이 호출되지 않고 "라 투표"도 출력되지 않는다.

### this는 호출하는 형식에 따라 정해진다

객체의 속성에 저장한 함수를 메서드라 한다. 메서드는 자신이 들어 있는 객체의 다른 속성을 읽어야 할 때가 많은데, 이때 \`this\`를 쓴다. **this**는 함수가 어느 객체를 대상으로 호출되었는지 나타내는 키워드다. 키워드는 \`const\`나 \`if\`처럼 JavaScript에서 뜻이 정해진 단어다. \`player.play()\`로 호출하면 \`play\` 안의 \`this\`는 점 앞의 객체인 \`player\`다.

\`this\`의 값은 함수를 작성한 위치가 아니라 **호출하는 형식**에 따라 호출할 때마다 정해진다. 아래 코드는 같은 함수를 두 가지 형식으로 호출한다. 객체 안의 \`play() { … }\`는 이름이 \`play\`인 메서드를 정의하는 짧은 형식이다. \`play\`는 \`this\`가 \`undefined\`이면 "this가 없다"를, 아니면 \`this.title\`을 반환한다.

\`\`\`js-run
const player = {
  title: "봄날",
  play() { return this === undefined ? "this가 없다" : this.title; },
};

console.log(player.play());      // 점 앞에 객체를 적어 호출한다
const play = player.play;        // 괄호가 없으므로 호출하지 않고 함수만 저장한다
console.log(play());             // 점과 객체 없이 호출한다
\`\`\`

\`\`\`output
봄날
this가 없다
\`\`\`

두 번째 호출은 같은 함수를 실행하지만 점 앞에 객체가 없다. 그래서 \`this\`가 \`undefined\`다. 이 검사 없이 \`this.title\`을 읽었다면 \`undefined\`의 속성을 읽을 수 없다는 \`TypeError\`가 발생한다.

이 결과는 **엄격 모드(strict mode)**에서 실행한 것이다. 엄격 모드는 실수하기 쉬운 동작 몇 가지를 금지하거나 오류로 처리하는 실행 방식이다. 코드를 여러 파일로 나누어 서로 가져다 쓰는 **모듈(module)**은 언제나 엄격 모드로 실행된다. 엄격 모드가 아니면 \`play()\`의 \`this\`는 \`undefined\`가 아니라 브라우저 창을 나타내는 객체 \`window\`다.

호출하는 형식마다 \`this\`가 무엇인지 비교하면 다음과 같다.

| 형식 | 예 | \`this\`의 값 |
| --- | --- | --- |
| 점 앞에 객체를 적는다 | \`player.play()\` | 점 앞의 \`player\` |
| 점 없이 호출한다 | \`play()\` | \`undefined\`(엄격 모드) |
| \`call\`로 호출한다 | \`play.call(player)\` | 괄호 안에 지정한 \`player\` |
| \`bind\`로 만든 함수를 호출한다 | \`play.bind(player)()\` | 괄호 안에 지정한 \`player\` |
| 화살표 함수를 호출한다 | \`() => this.title\` | 화살표 함수를 작성한 위치의 \`this\` |

함수도 객체의 한 종류여서 메서드가 있다. \`call\`은 \`this\`로 쓸 값을 지정하면서 함수를 바로 호출하는 메서드다. \`bind\`는 함수를 호출하지 않고, \`this\`가 고정된 새 함수를 반환하는 메서드다. 그래서 표의 예에서는 뒤에 \`()\`를 한 번 더 붙여 새 함수를 호출한다. 화살표 함수에는 자신의 \`this\`가 없어서 바깥쪽 함수의 \`this\`를 그대로 사용한다.

### 메서드를 콜백으로 전달할 때

메서드를 다른 함수에 콜백으로 전달하면 \`this\`가 달라진다. 버튼을 클릭할 때 실행할 함수를 등록하는 \`button.addEventListener("click", 함수)\`를 예로 든다. \`button\`은 화면의 버튼을 나타내는 객체다. \`addEventListener\`는 지정한 동작이 일어나면 호출할 함수를 등록하는 메서드다.

- \`button.addEventListener("click", player.play)\`는 \`player\`를 뺀 함수만 전달한다. 클릭하면 브라우저가 \`this\`를 버튼으로 정해 호출하므로 \`this\`는 \`player\`가 아니다.
- \`button.addEventListener("click", () => player.play())\`는 화살표 함수를 전달한다. 클릭하면 그 안의 \`player.play()\`가 점 앞에 객체를 적은 형식으로 실행되므로 \`this\`는 \`player\`다.

두 번째처럼 작성하거나 \`player.play.bind(player)\`를 전달한다.

**메서드 안에서** \`map\` 같은 배열 메서드에 콜백을 전달할 때도 화살표 함수를 쓴다. 아래 코드에서는 화살표 함수 안의 \`this\`가 \`labels\`의 \`this\`인 \`cart\`와 같은지 확인한다.

\`\`\`js-run
const cart = {
  owner: "민지",
  items: ["공책", "연필"],
  labels() {
    return this.items.map((item) => \`\${this.owner}의 \${item}\`);
  },
};
console.log(cart.labels());
\`\`\`

\`\`\`output
["민지의 공책", "민지의 연필"]
\`\`\`

\`cart.labels()\`로 호출했으므로 \`labels\`의 \`this\`는 \`cart\`다. 화살표 함수는 그 \`this\`를 그대로 사용해 \`this.owner\`에서 "민지"를 읽는다. 콜백을 화살표 함수가 아닌 \`function (item) { … }\`으로 작성하면 \`map\`이 이 함수를 점 없이 호출하므로 \`this\`가 \`undefined\`가 되어 오류가 발생한다.

:::warn 흔한 실수: 객체의 메서드를 화살표 함수로 작성한다
\`{ title: "봄날", play: () => this.title }\`에서 \`this\`는 이 객체가 아니다. 화살표 함수는 자신의 \`this\`가 없어 객체를 작성한 위치의 \`this\`를 사용하기 때문이다. 객체의 메서드는 \`play() { … }\` 형식으로 작성하고, 메서드 **안의 콜백**을 화살표 함수로 작성한다.
:::

### this 없이 클로저로 만들기

프로그램이 실행되는 동안 저장해 두고 바꾸는 값을 **상태(state)**라 한다. 번호표의 \`number\`와 투표의 \`left\`가 상태다. 상태를 객체의 속성에 저장하고 \`this\`로 읽을 수도 있지만, 함수 안의 변수에 저장하고 그 변수를 사용하는 함수들을 객체에 담아 반환할 수도 있다. 예를 들어 \`makeTicket\`이 \`{ next: () => number++, now: () => number }\`를 반환하게 한다. \`next\`는 번호를 발행하고, \`now\`는 현재 번호를 확인하는 함수다.

두 번째 방법에는 \`this\`가 없으므로 함수를 어떤 형식으로 호출해도 결과가 같다. 바깥 코드가 상태를 직접 바꿀 수도 없다. 두 번째 실습에서 이 방법으로 지갑을 만든다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "코드를 실행하면 한 줄이 출력됩니다. 출력되는 내용을 입력하십시오.",
      code: js`
const jobs = [];
for (let i = 0; i < 3; i++) {
  jobs.push(() => i * 10);
}

let n = 1;
const read = () => n;
n = 7;

console.log(jobs[0](), jobs[2](), read());
`,
      expected: "0 20 7",
      explanation: "`let`으로 선언한 `i`는 반복할 때마다 새로 만들어지므로 배열의 함수는 저마다 다른 `i`를 사용한다. `jobs[0]`의 `i`는 0이어서 0을, `jobs[2]`의 `i`는 2여서 20을 반환한다.\n\n`read`는 변수 `n` 자체를 사용한다. `read()`를 호출할 때 `n`은 이미 7로 바뀌었으므로 1이 아니라 7을 반환한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "1초마다 `sec`을 1씩 늘리려고 객체 `timer`를 만들었다. 속성은 `sec: 0`이고, 메서드는 `start() { setInterval(this.tick, 1000); }`과 `tick() { this.sec++; }`이다. `setInterval(함수, 1000)`은 1,000밀리초(1초)마다 함수를 호출하는 내장 함수다. 그런데 `timer.start()`를 호출해도 `timer.sec`은 0에서 늘지 않는다. 그 이유를 설명하고, `start`를 고친 코드를 작성하라.",
      answer: md`
\`start\` 안의 \`this.tick\`에는 괄호가 없으므로 \`tick\`을 호출하지 않고 함수만 \`setInterval\`에 전달한다. 1초 뒤 이 함수는 \`timer.tick()\` 형식으로 호출되지 않는다. 점 앞에 \`timer\`가 없으므로 \`tick\` 안의 \`this\`는 \`timer\`가 아니다. 그래서 \`this.sec++\`를 실행해도 \`timer.sec\`은 0으로 남는다.

\`start() { setInterval(() => this.tick(), 1000); }\`으로 고친다. 화살표 함수는 자신의 \`this\`가 없어 \`start\`의 \`this\`인 \`timer\`를 사용한다. 따라서 \`this.tick()\`은 \`timer.tick()\`과 같고, \`tick\` 안의 \`this\`도 \`timer\`가 된다. \`this\`를 고정한 함수 \`this.tick.bind(this)\`를 전달해도 된다.
`,
      keyPoints: [
        "`this.tick`은 함수만 전달하므로 나중에 점 앞의 객체 없이 호출된다고 설명했다.",
        "그 결과 `tick` 안의 `this`가 `timer`가 아니라고 설명했다.",
        "화살표 함수 안에서 `this.tick()`을 호출하거나 `bind`를 쓰는 코드로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "본문의 `makeTicket(1)`은 호출할 때마다 1, 2, 3처럼 다음 번호를 반환하는 함수를 만들어 반환한다. `makeTicket(1)`을 한 번만 호출하고, 반환받은 함수를 두 변수에 저장했다. 코드는 `const a = makeTicket(1); const b = a;`이다. 이어서 `a(); a(); b();`를 실행하면 마지막 `b()`의 반환값은?",
      choices: ["`1`", "`2`", "`3`", "`undefined`"],
      answer: 2,
      explanation: "`const b = a;`는 함수를 새로 만들지 않으므로 `a`와 `b`는 같은 함수를 가리킨다. 이 함수가 사용하는 `number`도 하나다. `a()`가 1과 2를 반환했으므로 세 번째 호출인 `b()`는 3을 반환한다.\n\n`1`은 `makeTicket(1)`을 한 번 더 호출해 `b`에 저장했을 때의 결과다. 그때는 `number`가 따로 만들어진다. `2`는 두 번째 호출의 반환값이다. `makeTicket`이 끝난 뒤에도 `number`는 유지되므로 `undefined`가 되지 않는다.",
    },
    {
      key: "c2",
      question: "객체 `car`에 메서드 `drive`가 있다. 엄격 모드에서 `const run = car.drive; run();`을 실행하면 `drive` 안의 `this`는 무엇인가?",
      choices: ["`car`", "`run`", "`undefined`", "`window`"],
      answer: 2,
      explanation: "`run()`은 점 앞에 객체를 적지 않고 호출한 형식이므로, 엄격 모드에서 `this`는 `undefined`다. `car`는 `car.drive()`로 호출했을 때의 값이다. `run`은 함수를 저장한 변수의 이름이며 `this`와 관계가 없다. `window`는 엄격 모드가 아닌 코드에서 점 없이 호출했을 때의 값이다.",
    },
    {
      key: "c3",
      question: "객체의 메서드 `load()` 안에서 `items.forEach(콜백)`을 실행한다. `forEach`는 배열의 원소마다 콜백 함수를 한 번씩 호출하는 배열 메서드다. 콜백 안에서 이 객체의 `count` 속성을 `this.count`로 늘리려면 어떤 콜백을 전달해야 하는가?",
      choices: [
        "`function (item) { this.count++; }`",
        "`(item) => { this.count++; }`",
        "`this.count++`",
        "`load(item) { this.count++; }`",
      ],
      answer: 1,
      explanation: "화살표 함수는 자신의 `this`가 없어 `load`의 `this`를 그대로 사용한다. 그래서 `this.count`가 객체의 `count`를 가리킨다.\n\n`function`으로 작성한 콜백은 `forEach`가 점 없이 호출하므로 엄격 모드에서 `this`가 `undefined`다. `this.count++`는 함수가 아니라 계산한 값을 전달하므로 `forEach`가 호출할 수 없다. `load(item) { … }`은 객체 안에서 메서드를 정의할 때만 쓰는 형식이어서 인자로 작성하면 문법 오류다.",
    },
    {
      key: "c4",
      question: "어떤 함수가 안에서 변수 `count`를 선언하고, `count`를 1씩 늘리는 함수만 반환한다. 바깥 코드가 `count`의 값을 직접 바꿀 수 없는 이유는?",
      choices: [
        "`count`가 함수 안에 선언되어 있어 함수 밖에서는 그 이름을 사용할 수 없기 때문이다.",
        "`const`로 만든 변수에는 값을 다시 대입할 수 없기 때문이다.",
        "함수가 반환한 값은 언제나 사본이라 원래 값과 관계가 없기 때문이다.",
        "함수의 실행이 끝나면 `count`가 없어지기 때문이다.",
      ],
      answer: 0,
      explanation: "함수 안에서 선언한 변수는 그 함수 안에서만 사용할 수 있다. 이것이 스코프 규칙이다. 그래서 바깥 코드는 반환받은 함수를 호출하는 방법으로만 `count`를 바꿀 수 있다.\n\n값이 1씩 늘어나려면 다시 대입할 수 있어야 하므로 `count`는 `const`가 아니라 `let`으로 선언한다. 반환받은 것은 `count`의 사본이 아니라 `count`를 사용하는 함수다. 그 함수가 계속 사용하므로 바깥 함수의 실행이 끝나도 `count`는 없어지지 않는다.",
    },
  ],
  references: [
    { title: "MDN · 클로저", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Closures", note: "클로저의 규칙과 사용하는 예" },
    { title: "MDN · this", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/this", note: "호출하는 형식마다 this가 정해지는 규칙" },
  ],
});
