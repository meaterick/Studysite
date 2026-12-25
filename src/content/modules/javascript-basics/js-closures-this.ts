import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-closures-this";

export default defineLesson({
  id: "js-closures-this",
  title: "클로저와 this",
  tier: "supplement",
  requires: ["js-objects-references"],
  goal: "함수가 만들어진 자리의 변수를 기억하는 성질로 상태를 숨기고, 호출하는 모양에 따라 this가 무엇이 되는지 판정한다.",
  why: "이벤트에 넘긴 메서드가 '누를 때마다 undefined의 속성을 읽을 수 없다'며 멈추는 일은 this 때문이다. 버튼을 두 번 눌러도 결제가 한 번만 되게 하는 코드는 클로저로 쓴다.",
  body: md`
### 만들어진 자리를 기억하는 함수

함수가 끝나면 그 안의 변수도 사라질 것 같지만, 안에서 만든 함수가 그 변수를 쓰고 있으면 남는다. **클로저**는 함수가 자기가 만들어진 자리의 변수를 계속 쓸 수 있는 성질이다.

\`\`\`js-run
function makeTicket(start) {
  let number = start;          // 밖에서는 보이지 않는다
  return () => number++;       // 지금 번호를 돌려주고 1을 더한다
}

const window1 = makeTicket(1);
const window2 = makeTicket(100);

console.log(window1(), window1(), window1());
console.log(window2(), window1());
\`\`\`

\`\`\`output
1 2 3
100 4
\`\`\`

- \`makeTicket\`을 부를 때마다 **새 \`number\`가 하나씩** 생긴다. 두 창구의 번호는 서로 영향을 주지 않는다.
- \`number\`를 직접 고칠 방법이 없다. 돌려받은 함수로만 바꿀 수 있으므로 실수로 망가뜨리지 않는다.

기억하는 것은 값의 사본이 아니라 **변수 자체**다. 그래서 나중에 부르면 그때의 값이 보인다.

\`\`\`js-run
let name = "민지";
const hello = () => console.log(name);
name = "준호";
hello();
\`\`\`

\`\`\`output
준호
\`\`\`

### 한 번만 실행하기

기억해 둘 값이 있는 함수를 만들어 돌려주는 방식은 자주 쓴다. 아래 함수는 넘겨받은 일을 세 번까지만 실행한다.

\`\`\`js-run
function limit(times, action) {
  let left = times;
  return (...args) => {          // 받은 인자를 모두 그대로 넘긴다
    if (left === 0) return;
    left--;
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

### this는 부르는 모양이 정한다

객체의 속성에 담긴 함수를 **메서드**라 한다. 메서드 안의 \`this\`는 함수가 적힌 자리가 아니라 **어떻게 불렀는지**에 따라 정해진다.

\`\`\`js-run
const player = {
  title: "봄날",
  play() { return this === undefined ? "this가 없다" : this.title; },
};

console.log(player.play());      // 점 앞의 객체가 this
const play = player.play;
console.log(play());             // 점 없이 부르면 this는 undefined
\`\`\`

\`\`\`output
봄날
this가 없다
\`\`\`

| 부르는 모양 | this |
| --- | --- |
| \`player.play()\` | 점 앞의 \`player\` |
| \`play()\` | \`undefined\`(모듈과 엄격 모드) |
| \`button.addEventListener("click", player.play)\` | 버튼. \`player\`가 아니다 |
| \`play.call(player)\`, \`play.bind(player)\` | 직접 정한 값 |
| 화살표 함수 | 자기 \`this\`가 없다. 바깥쪽의 \`this\`를 그대로 쓴다 |

메서드를 이벤트에 넘길 때는 감싸서 넘긴다. \`() => player.play()\`로 쓰면 누를 때 점을 찍어 부르므로 \`this\`가 맞다.

:::warn 흔한 실수: 객체의 메서드를 화살표 함수로 만든다
\`{ title: "봄날", play: () => this.title }\`의 \`this\`는 이 객체가 아니라 객체를 적은 자리의 \`this\`다. 객체의 메서드는 \`play() { … }\`로 쓰고, **메서드 안의 콜백**을 화살표 함수로 쓴다. 그러면 콜백에서도 메서드의 \`this\`가 보인다.
:::

\`this\`를 쓰지 않고 클로저만으로도 같은 일을 할 수 있다. 상태를 변수에 두고 함수들을 묶어 돌려주면 부르는 모양에 신경 쓰지 않아도 된다. 실습에서 이 방식으로 만든다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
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
      explanation: "`let`으로 만든 `i`는 반복할 때마다 새로 생기므로 함수마다 다른 `i`를 기억한다. `read`는 변수 `n` 자체를 기억하므로 부를 때의 값 7을 돌려준다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`const timer = { sec: 0, start() { setInterval(this.tick, 1000); }, tick() { this.sec++; } };`에서 `timer.start()`를 불러도 `sec`이 늘지 않는다. 까닭을 설명하고 고친 코드를 쓰라.",
      answer: md`
\`start\`에서 \`this.tick\`은 함수를 꺼내 넘긴 것이다. \`setInterval\`이 나중에 이 함수를 부를 때는 \`timer.\`를 찍어 부르지 않으므로 \`tick\` 안의 \`this\`가 \`timer\`가 아니다. 그래서 \`timer.sec\`은 0으로 남는다.

\`setInterval(() => this.tick(), 1000)\`으로 고친다. 화살표 함수는 자기 \`this\`가 없어 \`start\`의 \`this\`인 \`timer\`를 쓰고, 점을 찍어 \`tick\`을 부르므로 \`tick\` 안의 \`this\`도 \`timer\`가 된다. \`this.tick.bind(this)\`를 넘겨도 된다.
`,
      keyPoints: [
        "메서드를 꺼내 넘기면 점 없이 불린다고 설명했다.",
        "`tick` 안의 `this`가 `timer`가 아니라고 설명했다.",
        "화살표 함수로 감싸거나 `bind`를 쓰는 코드로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "본문의 `makeTicket(1)`을 한 번만 부르고 돌려받은 함수를 두 변수에 담았다. `const a = makeTicket(1); const b = a;`일 때 `a(); a(); b();`의 마지막 결과는?",
      choices: ["`1`", "`2`", "`3`", "`undefined`"],
      answer: 2,
      explanation: "`a`와 `b`는 같은 함수를 가리키고, 그 함수가 기억하는 `number`도 하나다. 세 번째로 부른 결과는 3이다. `makeTicket`을 두 번 불렀다면 `number`가 두 개이므로 1이 된다.",
    },
    {
      key: "c2",
      question: "`const run = car.drive; run();`에서 `drive` 안의 `this`는? (엄격 모드)",
      choices: ["`car`", "`run`", "`undefined`", "`window`"],
      answer: 2,
      explanation: "점 없이 부르면 `this`가 정해지지 않아 `undefined`다. `window`가 되는 것은 엄격 모드가 아닌 옛 방식의 스크립트다. 모듈은 언제나 엄격 모드다.",
    },
    {
      key: "c3",
      question: "객체의 메서드 `load()` 안에서 `items.forEach(…)`의 콜백이 `this.count`를 써야 한다. 알맞은 콜백은?",
      choices: [
        "`function (item) { this.count++; }`",
        "`(item) => { this.count++; }`",
        "`this.count++`",
        "`load(item) { this.count++; }`",
      ],
      answer: 1,
      explanation: "화살표 함수는 자기 `this`가 없어 `load`의 `this`를 그대로 쓴다. `function`으로 쓴 콜백은 점 없이 불리므로 `this`가 `undefined`다. 셋째는 함수가 아니라 계산한 값을 넘긴다.",
    },
    {
      key: "c4",
      question: "클로저로 만든 카운터의 값을 밖에서 직접 고칠 수 없는 까닭은?",
      choices: [
        "변수가 함수 안에 있어 밖에서는 그 이름이 보이지 않기 때문이다.",
        "`const`로 만든 변수에는 값을 다시 대입할 수 없기 때문이다.",
        "함수가 돌려준 값은 언제나 사본이라 원래 값과 관계가 없기 때문이다.",
        "함수가 끝나면 변수가 메모리에서 지워지기 때문이다.",
      ],
      answer: 0,
      explanation: "스코프 규칙에 따라 안쪽 변수는 바깥에서 보이지 않는다. 변수는 지워지지 않는다. 돌려받은 함수가 계속 쓰기 때문에 남아 있다.",
    },
  ],
  references: [
    { title: "MDN · 클로저", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Closures", note: "클로저의 규칙과 쓰임" },
    { title: "MDN · this", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/this", note: "부르는 모양마다 this가 정해지는 규칙" },
  ],
});
