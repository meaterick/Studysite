import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-classes-prototypes";

export default defineLesson({
  id: "js-classes-prototypes",
  title: "클래스와 프로토타입",
  tier: "advanced",
  requires: ["js-closures-this"],
  goal: "클래스로 값과 메서드를 함께 정의해 객체를 여러 개 만들고, 객체에서 메서드를 찾는 순서를 프로토타입으로 설명하며, 값이 바뀌면 등록된 함수를 호출하는 객체를 만든다.",
  why: "속성과 메서드가 같은 객체가 수십 개 필요할 때 객체를 하나씩 작성하면 코드가 길어지고, 고칠 때도 모두 고쳐야 한다. 클래스를 쓰면 객체의 구성을 한 번만 정의하고 필요한 만큼 만들 수 있다. 배열처럼 JavaScript가 기본으로 제공하는 객체도 같은 방식으로 동작한다. 그래서 이 레슨을 마치면 어떤 배열에서도 `map`을 쓸 수 있는 이유를 설명할 수 있다.",
  body: md`
### 구성이 같은 객체를 여러 개 만들기

공부 시간과 운동 시간을 따로 재는 프로그램에는 타이머 객체가 두 개 필요하다. 두 객체는 저장된 값만 다르고 속성의 종류와 메서드는 같다. 객체마다 같은 메서드를 다시 작성하면 고칠 때도 두 곳을 모두 고쳐야 한다.

**클래스(class)**는 객체의 속성과 메서드를 한 번 정의해 두고, 구성이 같은 객체를 여러 개 만드는 문법이다. 클래스로 만든 객체를 **인스턴스(instance)**라 한다. \`new 클래스이름(인자)\`로 작성하면 새 인스턴스가 만들어지고, **생성자(constructor)**가 자동으로 호출된다. 생성자는 새 객체의 속성에 초깃값을 저장하는 메서드이며, 이름은 언제나 \`constructor\`다.

아래 코드는 클래스 \`Timer\`를 정의하고 인스턴스 두 개를 만든다. 한쪽의 시간을 늘렸을 때 다른 쪽도 바뀌는지 확인한다.

\`\`\`js-run
class Timer {
  constructor(name) {
    this.name = name;            // 새 객체의 name 속성에 저장한다
    this.seconds = 0;
  }

  add(amount) {
    this.seconds += amount;
  }
}

const study = new Timer("공부");
const workout = new Timer("운동");
study.add(60);
console.log(study.name, study.seconds);
console.log(workout.name, workout.seconds);
\`\`\`

\`\`\`output
공부 60
운동 0
\`\`\`

\`new Timer("공부")\`는 다음 순서로 실행된다.

1. 새 객체를 만든다.
2. 새 객체를 \`this\`로 정하고 생성자를 호출한다. 매개변수 \`name\`에는 "공부"가 전달된다.
3. 생성자가 \`this.name\`에 "공부"를, \`this.seconds\`에 0을 저장한다.
4. 완성된 객체를 반환한다. 이 객체가 변수 \`study\`에 저장된다.

\`study\`와 \`workout\`은 서로 다른 객체이므로 \`study.add(60)\`을 호출해도 \`workout.seconds\`는 0이다. 클래스 안에서는 메서드를 \`이름(매개변수) { … }\` 형식으로 작성하고, 메서드 사이에 쉼표를 쓰지 않는다.

### 클래스 안에서만 사용하는 속성

위 코드에서는 클래스 밖에서 \`study.seconds = 9999\`로 시간을 바꿀 수 있다. 이를 차단하려면 속성의 이름을 \`#\`으로 시작한다. 이런 속성을 **비공개 필드(private field)**라 하며, 클래스의 중괄호 안에서만 읽고 바꿀 수 있다.

다음 코드는 시간을 비공개 필드에 저장하고 "분:초" 형식의 문자열로 읽는다. 처음 나오는 코드의 뜻은 다음과 같다.

| 코드 | 뜻 |
| --- | --- |
| \`#seconds = 0;\` | 비공개 필드 \`#seconds\`를 선언하고 초깃값을 0으로 정한다 |
| \`return this;\` | 메서드를 호출한 객체를 반환한다 |
| \`get text() { … }\` | \`text\`를 속성처럼 읽을 때 실행할 함수를 정의한다. **게터(getter)**라 한다 |
| \`Math.floor(1.08)\` | 1.08보다 크지 않은 가장 큰 정수인 1을 반환한다 |
| \`"5".padStart(2, "0")\` | 길이가 2가 될 때까지 앞에 "0"을 붙인 문자열 "05"를 반환한다 |
| \`Object.keys(study)\` | 객체에 저장된 속성의 이름을 배열로 반환한다 |

\`\`\`js-run
class Timer {
  #seconds = 0;                       // 클래스 안에서만 사용할 수 있다

  constructor(name) {
    this.name = name;
  }

  tick(by = 1) {
    this.#seconds += by;
    return this;                      // 같은 객체를 반환해 메서드를 이어서 호출하게 한다
  }

  get text() {                        // study.text로 읽으면 실행된다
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

\`study.tick(60)\`은 60초를 더한 뒤 \`study\`를 반환하므로 바로 뒤에 \`.tick(5)\`를 이어서 호출할 수 있다. 모두 65초다. 65를 60으로 나눈 몫은 1, 나머지는 5이므로 \`study.text\`는 "공부 1:05"다. 게터는 속성처럼 읽으므로 \`study.text\` 뒤에 괄호를 붙이지 않는다.

\`study.seconds\`의 결과가 \`undefined\`인 이유는 \`seconds\`와 \`#seconds\`가 서로 다른 이름이기 때문이다. \`seconds\`라는 속성은 만든 적이 없다. \`Object.keys\`의 결과에도 비공개 필드는 나타나지 않는다. 클래스 밖에서 \`study.#seconds\`로 작성하면 문법 오류인 \`SyntaxError\`이므로 코드가 실행되지 않는다.

### 메서드를 찾는 순서

\`Object.keys(study)\`의 결과에는 메서드 \`tick\`도 없다. 메서드는 인스턴스마다 저장되지 않고 \`Timer.prototype\`이라는 객체에 하나씩만 저장되기 때문이다. \`Timer\`의 모든 인스턴스는 이 객체와 연결되어 있다. 객체 자신에게 없는 속성이나 메서드는 그 객체와 연결된 다른 객체에서 찾는다. 이 연결된 객체를 **프로토타입(prototype)**이라 한다.

\`study.tick\`을 읽으면 다음 순서로 찾고, 찾으면 바로 멈춘다.

1. \`study\` 자신의 속성에서 찾는다.
2. 없으면 \`study\`의 프로토타입인 \`Timer.prototype\`에서 찾는다.
3. 없으면 그 프로토타입의 프로토타입에서 찾는다. 끝까지 없으면 결과는 \`undefined\`다.

이 순서 때문에 한 클래스의 메서드를 다른 클래스에서도 사용할 수 있다. 기존 클래스의 메서드를 그대로 사용하면서 필요한 부분만 추가하거나 바꾼 클래스를 만드는 것을 **상속(inheritance)**이라 한다. 기존 클래스를 상위 클래스, 새 클래스를 하위 클래스라 한다.

아래 코드에서 \`Animal\`은 상위 클래스, \`Cat\`은 하위 클래스다. 클래스에 생성자를 작성하지 않으면 생성자가 자동으로 추가되므로, \`Cat\`에서 \`Animal\`의 생성자를 호출할 수 있다. 처음 나오는 코드의 뜻은 다음과 같다.

| 코드 | 뜻 |
| --- | --- |
| \`class Cat extends Animal\` | \`Animal\`을 상속받는 클래스 \`Cat\`을 정의한다 |
| \`super(…)\` | 상위 클래스의 생성자를 호출한다. 하위 클래스의 생성자에서 \`this\`를 쓰기 전에 호출해야 한다 |
| \`super.sound()\` | 상위 클래스의 메서드 \`sound\`를 호출한다(아래 코드에는 없다) |
| \`nabi instanceof Animal\` | \`nabi\`가 \`Animal\`이나 그 하위 클래스의 인스턴스이면 \`true\`다 |
| \`Object.hasOwn(nabi, "speak")\` | \`nabi\` 자신에게 \`speak\` 속성이 있으면 \`true\`다. 프로토타입에서는 찾지 않는다 |

\`\`\`js-run
class Animal {
  sound() { return "…"; }
  speak() { return \`\${this.name}: \${this.sound()}\`; }
}
class Cat extends Animal {
  constructor(name) {
    super();                          // 상위 클래스의 생성자를 먼저 호출한다
    this.name = name;
  }
  sound() { return "야옹"; }           // 상위 클래스의 sound 대신 실행된다
}

const nabi = new Cat("나비");
console.log(nabi.speak());
console.log(nabi.speak === new Cat("봄이").speak);          // 두 객체의 speak가 같은 함수인가?
console.log(nabi instanceof Animal, Object.hasOwn(nabi, "speak"));
\`\`\`

\`\`\`output
나비: 야옹
true
true false
\`\`\`

첫 줄에서 \`nabi.speak()\`를 호출할 때 찾는 순서는 다음과 같다.

| 찾는 이름 | \`nabi\` 자신 | \`Cat.prototype\` | \`Animal.prototype\` |
| --- | --- | --- | --- |
| \`speak\` | 없다 | 없다 | **있다** |
| \`sound\` | 없다 | **있다** | 찾지 않는다 |

\`speak\`는 \`Animal\`에 있지만 \`nabi.speak()\`로 호출했으므로 그 안의 \`this\`는 \`nabi\`다. 그래서 \`this.sound()\`는 \`nabi\`부터 다시 찾고, \`Cat\`의 \`sound\`를 먼저 찾아 "야옹"을 반환한다. 상위 클래스의 메서드와 같은 이름의 메서드를 하위 클래스에 다시 정의하는 것을 **재정의(overriding)**라 한다.

둘째 줄은 두 인스턴스가 \`Animal.prototype\`에 있는 같은 함수를 사용하므로 \`true\`다. 셋째 줄에서 \`nabi\`는 하위 클래스의 인스턴스이므로 \`instanceof\`의 결과는 \`true\`다. \`speak\`는 \`nabi\` 자신에게 없으므로 \`Object.hasOwn\`의 결과는 \`false\`다.

배열도 같은 규칙을 따른다. \`map\`은 배열마다 저장되지 않고 \`Array.prototype\`에 한 번만 저장되어 있다.

### 값이 바뀌면 등록된 함수를 호출하는 객체

전등을 켜고 끄는 프로그램을 예로 든다. 전등의 상태가 바뀔 때마다 화면의 표시를 바꾸고 기록도 남겨야 한다. 전등 클래스 안에 화면을 바꾸는 코드를 작성하면, 화면이 없는 프로그램에서는 이 클래스를 쓸 수 없다. 할 일이 늘어날 때마다 클래스도 고쳐야 한다.

그래서 클래스는 값이 바뀔 때 호출할 함수를 전달받아 배열에 저장해 둔다. 이를 **등록**이라 하고, 등록된 함수를 **리스너(listener)**라 한다. 값이 바뀌면 배열의 리스너를 차례로 호출하면서 새 값을 전달한다. 버튼의 클릭을 처리하는 \`addEventListener\`도 함수를 등록해 두고 나중에 호출하는 방식이다.

아래 코드에서 \`onChange\`는 리스너를 등록하고, \`toggle\`은 켜짐과 꺼짐을 서로 바꾼 뒤 리스너를 호출한다. \`!this.#on\`의 값은 \`#on\`이 \`true\`이면 \`false\`이고, \`#on\`이 \`false\`이면 \`true\`다.

\`\`\`js-run
class Light {
  #on = false;                        // 켜져 있으면 true
  #listeners = [];                    // 등록된 함수의 목록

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

\`toggle()\`을 호출하면 \`#on\`이 \`false\`에서 \`true\`로 바뀐다. 이어서 \`for\` 문이 리스너 두 개를 등록한 순서대로 호출하면서 \`true\`를 전달한다. \`Light\`에는 화면이나 기록에 관한 코드가 없으므로, 할 일이 늘어나도 리스너만 더 등록하면 된다.

등록한 함수는 배열에서 제거할 때까지 계속 호출된다. 화면을 닫은 뒤에도 그 화면의 함수가 호출되고, 함수가 사용하는 값도 메모리에 남는다. 따라서 필요 없어진 리스너를 배열에서 제거하는 **해제** 기능이 필요하다. 실습에서 등록과 해제를 모두 만든다.

### 클래스를 사용하는 기준

값을 저장하는 방법은 클래스만이 아니다. 상황에 따라 다음과 같이 선택한다.

| 상황 | 알맞은 방법 |
| --- | --- |
| 저장할 값 없이 계산만 한다 | 함수 |
| 저장할 값이 적고 객체를 몇 개만 만든다 | 클로저([[lesson:js-closures-this]]) |
| 구성이 같은 객체를 많이 만든다 | 클래스 |
| 브라우저의 기능이 클래스로 작성하도록 정해져 있다 | 클래스 |

클로저로 객체를 만들면 객체마다 함수가 새로 만들어진다. 생성자에서 \`this.save = () => { … };\`로 함수를 저장할 때도 마찬가지다. 클래스의 메서드는 프로토타입에 하나씩만 저장되므로 객체가 많아져도 함수의 수가 늘지 않는다.

:::warn 흔한 오해: 상속하면 코드가 언제나 줄어든다
상위 클래스를 고치면 하위 클래스의 동작도 모두 바뀔 수 있다. 그래서 상속은 "고양이는 동물의 한 종류다"처럼 **"A는 B의 한 종류다"가 성립할 때만** 사용한다. 다른 클래스의 기능이 필요할 뿐이라면 \`this.timer = new Timer("공부");\`처럼 그 인스턴스를 속성에 저장하고 메서드를 호출한다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "코드를 실행하면 한 줄이 출력됩니다. 출력되는 내용을 입력하십시오.",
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
      explanation: "`new B().show()`에서 `show`는 `A`에 정의되어 있지만, 그 안의 `this`는 `B`의 인스턴스다. 그래서 `this.name()`은 `B`의 `name`을 호출한다. 그 안의 `super.name()`은 `A`의 `name`을 호출해 \"A\"를 반환하므로 결과는 \"BA\"이고, \"!\"를 붙여 \"BA!\"가 된다.\n\n`b`에는 `b.show = …`로 저장한 자신의 속성 `show`가 있다. 자신의 속성을 먼저 찾으므로 프로토타입의 `show`는 실행되지 않고 \"직접\"이 출력된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "인스턴스를 1만 개 만드는 클래스에 함수 세 개가 필요하다. 첫째 방법은 `save() { … }`처럼 클래스의 메서드로 정의하는 것이다. 둘째 방법은 생성자에서 `this.save = () => { … };`처럼 화살표 함수를 속성에 저장하는 것이다. 두 방법에서 함수가 각각 모두 몇 개 만들어지는지 비교하고, 둘째 방법이 더 알맞은 경우를 하나 쓰라.",
      answer: md`
클래스의 메서드는 프로토타입에 하나씩만 저장되므로 인스턴스가 1만 개여도 함수는 3개다. 생성자에서 저장하면 인스턴스를 만들 때마다 새 함수가 세 개씩 만들어져 모두 3만 개가 된다. 메모리를 더 사용하고 객체를 만드는 시간도 길어진다.

둘째 방법은 함수를 콜백으로 전달할 때 알맞다. 생성자에서 만든 화살표 함수의 \`this\`는 언제나 그 인스턴스다. 그래서 \`button.addEventListener("click", item.save)\`처럼 함수만 전달해도 \`this\`가 바뀌지 않는다. 인스턴스가 몇 개뿐이고 콜백으로 자주 전달하는 함수라면 둘째 방법이 더 편리하다.
`,
      keyPoints: [
        "클래스의 메서드는 인스턴스의 수와 관계없이 하나씩만 저장되어 함수가 3개라고 설명했다.",
        "생성자에서 저장하면 인스턴스마다 함수가 만들어져 3만 개가 된다고 설명했다.",
        "함수만 콜백으로 전달해도 `this`가 바뀌지 않아야 하는 경우를 예로 들었다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`class Box { #size = 1; }`로 클래스를 정의했다. 클래스 밖에서 `new Box().size`를 읽은 결과는?",
      choices: ["`1`", "`undefined`", "`SyntaxError`", "`null`"],
      answer: 1,
      explanation: "`#size`와 `size`는 서로 다른 이름이다. `size`라는 속성은 인스턴스에도 프로토타입에도 없으므로 결과는 `undefined`다.\n\n`1`은 비공개 필드 `#size`의 값이며 `size`로는 읽을 수 없다. `SyntaxError`는 클래스 밖에서 `new Box().#size`로 작성했을 때 발생한다. 없는 속성을 읽은 결과는 `null`이 아니라 언제나 `undefined`다.",
    },
    {
      key: "c2",
      question: "`[1, 2].map(…)`과 `[\"가\"].map(…)`처럼 어떤 배열에서도 `map`을 호출할 수 있는 이유는?",
      choices: [
        "배열을 만들 때마다 `map` 함수를 복사해 그 배열에 저장하기 때문이다.",
        "`map`이 어디에서나 이름만으로 호출할 수 있는 함수이기 때문이다.",
        "대괄호로 배열을 작성하는 문법이 `map` 함수를 새로 만들기 때문이다.",
        "배열 자신에게 `map`이 없으면 `Array.prototype`에서 찾기 때문이다.",
      ],
      answer: 3,
      explanation: "속성을 읽을 때 객체 자신에게 없으면 프로토타입에서 찾는다. 배열의 프로토타입은 `Array.prototype`이고, `map`은 여기에 한 번만 저장되어 있다.\n\n그래서 배열마다 `map`을 복사하거나 새로 만들 필요가 없다. `[1].map === [2].map`의 결과가 `true`인 것으로 두 배열이 같은 함수를 사용한다는 사실을 확인할 수 있다. 이름만으로 호출할 수 있는 함수라면 `map(arr)`로도 실행되어야 하지만, 그렇게 작성하면 `map`이라는 이름이 없어 `ReferenceError`가 발생한다.",
    },
    {
      key: "c3",
      question: "본문의 클래스 `Light`에서 `onChange(함수)`는 함수를 등록하고, `toggle()`은 값을 바꾼 뒤 등록된 함수를 호출한다. `Light`로 만든 객체가 하나 있다. 화면을 열 때마다 `onChange(() => { … })`로 새 함수를 등록하고, 화면을 닫을 때는 아무 처리도 하지 않는다. 화면을 다섯 번 열고 닫은 뒤 `toggle()`을 한 번 호출하면?",
      choices: [
        "등록된 함수 다섯 개가 모두 호출된다.",
        "마지막으로 등록한 함수만 호출된다.",
        "닫힌 화면의 함수는 자동으로 제거되어 호출되지 않는다.",
        "같은 함수로 취급되어 한 번만 호출된다.",
      ],
      answer: 0,
      explanation: "등록한 함수는 배열에서 제거할 때까지 남아 있고, `toggle()`은 배열의 함수를 모두 호출한다. 화면을 다섯 번 열면서 함수를 다섯 개 등록했으므로 다섯 개가 모두 호출된다.\n\n`onChange`는 배열의 끝에 추가할 뿐이므로 앞에서 등록한 함수도 남는다. 화면을 닫아도 배열은 바뀌지 않으므로 해제하는 코드를 직접 작성해야 한다. 코드의 내용이 같아도 등록할 때마다 함수를 새로 만들면 서로 다른 함수다.",
    },
  ],
  references: [
    { title: "MDN · Classes", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Classes", note: "클래스의 문법과 비공개 필드" },
    { title: "MDN · 상속과 프로토타입", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain", note: "프로토타입에서 속성을 찾는 순서" },
  ],
});
