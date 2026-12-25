import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-classes-prototypes";

export default defineLesson({
  id: "js-classes-prototypes",
  title: "클래스와 프로토타입",
  tier: "advanced",
  requires: ["js-closures-this"],
  goal: "클래스로 상태와 동작을 묶고, 메서드를 찾는 순서를 프로토타입으로 설명하며, 바뀌었음을 알리는 객체를 만든다.",
  why: "브라우저의 모든 요소와 이벤트는 클래스로 만든 객체다. '바뀌면 알려 주는 객체'의 구조를 알면 이벤트와 상태 관리 도구가 하는 일이 같은 모양으로 보인다.",
  body: md`
### 같은 모양의 객체를 여러 개 만들기

**클래스**는 객체를 만드는 틀이다. \`new\`로 부르면 새 객체가 생기고 \`constructor\`가 처음 값을 채운다.

\`\`\`js-run
class Timer {
  #seconds = 0;                       // #으로 시작하면 클래스 밖에서 볼 수 없다

  constructor(name) {
    this.name = name;
  }

  tick(by = 1) {
    this.#seconds += by;
    return this;                      // 자신을 돌려주면 이어서 부를 수 있다
  }

  get text() {                        // 괄호 없이 속성처럼 읽는다
    const m = Math.floor(this.#seconds / 60);
    const s = String(this.#seconds % 60).padStart(2, "0");
    return \`\${this.name} \${m}:\${s}\`;
  }
}

const study = new Timer("공부");
study.tick(60).tick(5);
console.log(study.text);
console.log(study.seconds, Object.keys(study));
\`\`\`

\`\`\`output
공부 1:05
undefined ["name"]
\`\`\`

클래스 밖에서 \`study.#seconds\`라고 적으면 \`SyntaxError\`다. 실행하기 전에 막히므로 실수로 고칠 수 없다.

### 메서드는 어디에 있는가

\`Object.keys(study)\`에는 \`tick\`이 없다. 메서드는 객체마다 복사되지 않고 **프로토타입**이라는 객체 하나에 있다. 속성을 읽을 때는 다음 순서로 찾는다.

1. 객체 자신의 속성을 본다.
2. 없으면 객체의 프로토타입을 본다.
3. 없으면 프로토타입의 프로토타입으로 올라간다. 끝까지 없으면 \`undefined\`다.

\`\`\`js-run
class Animal {
  sound() { return "…"; }
  speak() { return \`\${this.name}: \${this.sound()}\`; }
}
class Cat extends Animal {
  constructor(name) {
    super();                          // 위 클래스의 constructor를 먼저 부른다
    this.name = name;
  }
  sound() { return "야옹"; }           // 같은 이름이면 아래 클래스의 것을 쓴다
}

const nabi = new Cat("나비");
console.log(nabi.speak());
console.log(nabi.speak === new Cat("봄이").speak);          // 함수는 하나를 함께 쓴다
console.log(nabi instanceof Animal, Object.hasOwn(nabi, "speak"));
\`\`\`

\`\`\`output
나비: 야옹
true
true false
\`\`\`

\`speak\`는 \`nabi\` → \`Cat.prototype\` → \`Animal.prototype\` 순서로 찾아 마지막에서 나온다. 그 안의 \`this\`는 여전히 \`nabi\`이므로 \`this.sound()\`는 다시 \`nabi\`부터 찾아 \`Cat\`의 것을 쓴다. 배열의 \`map\`도 \`Array.prototype\`에 있는 함수다.

### 바뀌면 알려 주는 객체

값을 가진 쪽이 화면을 직접 고치면 둘이 얽혀 따로 쓸 수 없다. 대신 **바뀌면 부를 함수를 등록**받아 두고, 바뀔 때 차례로 부른다. 이벤트와 상태 관리 도구가 모두 이 구조다.

\`\`\`js-run
class Light {
  #on = false;
  #listeners = [];

  onChange(listener) {
    this.#listeners.push(listener);
  }
  toggle() {
    this.#on = !this.#on;
    for (const listener of this.#listeners) listener(this.#on);
  }
}

const light = new Light();
light.onChange((on) => console.log("화면:", on ? "밝게" : "어둡게"));
light.onChange((on) => console.log("기록:", on));
light.toggle();
\`\`\`

\`\`\`output
화면: 밝게
기록: true
\`\`\`

\`Light\`는 화면이 있는지 모른다. 화면을 바꾸는 코드가 스스로 등록했을 뿐이다. 등록만 있고 **해제가 없으면** 사라진 화면의 함수가 계속 불리고 메모리에도 남는다. 실습에서 해제까지 만든다.

### 클래스가 필요한 때

상태 없이 계산만 한다면 함수로 충분하다. 상태가 하나이고 다루는 함수가 두세 개면 [[lesson:js-closures-this]]처럼 클로저로 묶는 편이 짧다. 같은 모양의 객체를 많이 만들거나, 브라우저가 클래스를 요구하는 기능(사용자 정의 요소)을 쓸 때 클래스가 알맞다.

:::warn 흔한 오해: 상속하면 코드가 언제나 줄어든다
\`extends\`는 두 클래스를 단단히 묶는다. 위 클래스를 고치면 아래 클래스가 모두 영향을 받는다. "A는 B의 한 종류다"가 분명할 때만 쓰고, 기능을 빌려 쓰려는 것이라면 그 객체를 속성으로 담아 부른다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
class A {
  name() { return "A"; }
  show() { return this.name() + "!"; }
}
class B extends A {
  name() { return "B" + super.name(); }
}

const b = new B();
b.show = () => "직접";
console.log(new B().show(), b.show());
`,
      expected: "BA! 직접",
      explanation: "`show`는 A의 것이지만 `this`는 B로 만든 객체이므로 B의 `name`을 부른다. `super.name()`은 A의 `name`이라 BA가 된다. `b`에는 자신의 속성으로 `show`가 있으므로 프로토타입까지 올라가지 않는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "배열을 쓰는 1만 개의 객체에 메서드 세 개를 만들어야 한다. 클래스의 메서드로 두는 것과 `constructor`에서 `this.save = () => { … }`로 넣는 것의 차이를 함수가 몇 개 생기는지로 설명하고, 뒤의 방법이 나은 경우를 하나 쓰라.",
      answer: md`
클래스의 메서드는 프로토타입에 하나씩만 있으므로 객체가 1만 개여도 함수는 3개다. \`constructor\`에서 넣으면 객체를 만들 때마다 새 함수가 생겨 3만 개가 된다. 메모리를 더 쓰고 객체를 만드는 시간도 길어진다.

뒤의 방법은 화살표 함수가 만들어질 때의 \`this\`를 기억하므로, 메서드를 꺼내 이벤트에 그대로 넘길 때 편하다. 객체가 몇 개뿐이고 콜백으로 자주 넘기는 함수라면 이쪽이 나을 수 있다.
`,
      keyPoints: [
        "프로토타입의 메서드는 객체 수와 관계없이 하나씩이라고 설명했다.",
        "`constructor`에서 넣으면 객체마다 함수가 생긴다고 설명했다.",
        "`this`를 잃지 않아 콜백으로 넘기기 편한 경우를 들었다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`class Box { #size = 1; }`에서 `new Box().size`의 결과는?",
      choices: ["`1`", "`undefined`", "`SyntaxError`", "`null`"],
      answer: 1,
      explanation: "`#size`와 `size`는 다른 이름이다. `size`라는 속성이 없으므로 `undefined`다. 클래스 밖에서 `.#size`라고 적었다면 `SyntaxError`가 난다.",
    },
    {
      key: "c2",
      question: "`arr.map`이 배열마다 따로 저장되지 않는데도 쓸 수 있는 까닭은?",
      choices: [
        "배열을 만들 때 `map`을 복사해 넣기 때문이다.",
        "`map`이 전역 함수이기 때문이다.",
        "대괄호 문법이 `map`을 만들어 주기 때문이다.",
        "배열에 없으면 `Array.prototype`에서 찾기 때문이다.",
      ],
      answer: 3,
      explanation: "속성을 찾을 때 자신에게 없으면 프로토타입으로 올라간다. 전역 함수라면 `map(arr)`처럼 부를 수 있어야 하지만 그런 함수는 없다.",
    },
    {
      key: "c3",
      question: "본문의 `Light`에 화면을 열 때마다 `onChange`로 함수를 등록하고, 화면을 닫을 때 아무것도 하지 않는다. 화면을 열고 닫기를 다섯 번 한 뒤 `toggle()`을 부르면?",
      choices: [
        "등록된 함수가 다섯 번 불린다.",
        "마지막으로 등록한 함수만 불린다.",
        "닫힌 화면의 함수는 저절로 빠져 불리지 않는다.",
        "같은 함수라서 한 번만 불린다.",
      ],
      answer: 0,
      explanation: "배열에 넣은 함수는 빼기 전까지 남는다. 화면을 닫을 때 해제해야 한다. 등록할 때마다 새 함수를 만들어 넣었으므로 서로 다른 함수로 취급한다.",
    },
  ],
  references: [
    { title: "MDN · Classes", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Classes", note: "클래스의 문법과 #으로 시작하는 속성" },
    { title: "MDN · 상속과 프로토타입", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain", note: "속성을 찾는 순서" },
  ],
});
