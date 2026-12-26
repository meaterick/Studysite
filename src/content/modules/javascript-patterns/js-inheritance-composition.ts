import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-inheritance-composition";

export default defineLesson({
  id: "js-inheritance-composition",
  title: "상속과 합성",
  tier: "advanced",
  requires: ["js-classes-prototypes", "js-errors-debugging"],
  goal: "클래스를 상속해 오류의 종류를 구분하고, 객체의 메서드를 유지하면서 기능을 추가하는 함수를 작성할 수 있다. 상속과 합성 가운데 알맞은 방법을 선택하고 그 이유를 설명할 수 있다.",
  why: "데이터를 저장하는 코드에 사용 기록 남기기, 오래된 데이터 지우기, 데이터 이름 구분하기를 추가하는 경우가 있다. 세 기능을 각각 사용하거나 사용하지 않는 조합은 모두 8가지다. 조합마다 코드를 따로 만들면 비슷한 코드 여덟 개를 관리해야 한다. 기능마다 코드를 하나씩 만들고 필요한 것을 함께 사용하면 세 개로 충분하다.\n\n이 레슨에서는 이미 만든 코드를 다시 사용하는 두 가지 방법과 선택 기준을 배운다.",
  body: md`
### 상속: 이미 있는 클래스로 새 클래스를 정의하기

게시판 프로그램에 회원 클래스 \`Member\`가 있다. 여기에 담당 게시판 정보를 더한 관리자 클래스도 필요하다. \`Member\`의 코드를 복사해 고치면, 나중에 회원의 기능을 변경할 때 두 곳을 모두 수정해야 한다.

이럴 때 [[lesson:js-classes-prototypes]]에서 배운 **상속(inheritance)**을 사용한다. 상속은 이미 있는 클래스의 속성과 메서드를 새 클래스에서 사용하도록 정의하는 것이다. 이미 있는 클래스를 **부모 클래스(parent class)**, 새로 정의하는 클래스를 **자식 클래스(child class)**라 한다.

다음 코드는 \`Member\`를 상속한 \`Admin\`을 정의한다. **생성자(constructor)**는 \`new\`로 인스턴스를 만들 때 실행되는 메서드이다. 코드에서 사용하는 문법의 뜻은 다음과 같다.

| 문법 | 뜻 |
| --- | --- |
| \`class Admin extends Member\` | \`Member\`의 자식 클래스 \`Admin\`을 정의한다. |
| \`super(name)\` | 부모 클래스의 생성자를 호출한다. |
| \`super.greet()\` | 부모 클래스의 \`greet\` 메서드를 호출한다. |
| \`admin instanceof Member\` | \`admin\`이 \`Member\`나 그 자식 클래스의 인스턴스이면 \`true\`이다. |

결과의 첫째 줄에서 두 클래스의 \`greet\`이 만든 문장이 모두 나타나는지 확인한다.

\`\`\`js-run
class Member {
  constructor(name) { this.name = name; }
  greet() { return \`\${this.name} 회원입니다.\`; }
}
class Admin extends Member {
  constructor(name, area) {
    super(name);                  // Member의 생성자가 name을 저장한다
    this.area = area;
  }
  greet() { return \`\${super.greet()} 담당: \${this.area}\`; }
}

const admin = new Admin("민지", "질문 게시판");
console.log(admin.greet());
console.log(admin instanceof Admin, admin instanceof Member);
\`\`\`

\`\`\`output
민지 회원입니다. 담당: 질문 게시판
true true
\`\`\`

\`Admin\`의 생성자는 \`super(name)\`으로 \`Member\`의 생성자를 호출해 \`name\`을 저장한 다음 \`area\`를 저장한다. \`Admin\`의 \`greet\`은 \`super.greet()\`이 반환한 문장 뒤에 담당 게시판을 이어 붙인다. 둘째 줄에서 \`admin\`은 부모 클래스인 \`Member\`의 인스턴스로도 판정된다.

상속에는 다음 규칙이 있다.

- 자식 클래스의 생성자에서는 \`this\`를 사용하기 전에 \`super(…)\`를 호출해야 한다. 그러지 않으면 \`ReferenceError\`가 발생한다.
- 자식 클래스에 생성자를 작성하지 않으면, \`new\`에 전달한 인자로 부모 클래스의 생성자가 호출된다.
- 부모 클래스에 있는 메서드를 자식 클래스에 같은 이름으로 다시 작성하는 것을 **재정의(overriding)**라 한다.
- 메서드를 호출하면 인스턴스를 만든 클래스에서 먼저 찾고, 없으면 부모 클래스에서 찾는다. 부모 클래스의 메서드 안에서 \`this.greet()\`을 호출할 때도 순서가 같으므로, 재정의한 메서드가 실행된다.

### 상속이 알맞은 경우: 오류의 종류 구분

오류는 종류에 따라 다르게 처리해야 한다. 예를 들어 게시글을 찾지 못하면 안내 문구를 표시하고, 설정을 읽지 못하면 실행을 중단한다. 오류의 종류마다 클래스를 정의하면 \`catch\`에서 \`instanceof\`로 종류를 확인할 수 있다.

다음 코드의 \`AppError\`는 JavaScript가 제공하는 \`Error\`를 상속한 클래스로, 이 프로그램에서 정의한 모든 오류의 부모이다. \`NotFoundError\`는 \`AppError\`를 상속한 클래스로, 대상을 찾지 못한 오류를 나타낸다. 처음 나오는 문법은 다음과 같다.

- \`new.target\`은 \`new\`와 함께 호출한 클래스이다. \`new NotFoundError(…)\`를 실행하면 부모인 \`AppError\`의 생성자 안에서도 \`NotFoundError\`이다. \`new.target.name\`은 그 클래스의 이름이다.
- \`cause\`(원인)는 새 오류를 던지게 한 원래 오류를 저장하는 속성이다. \`Error\`의 생성자에 둘째 인자로 \`{ cause: 원래 오류 }\`를 전달하면 저장된다. \`{ cause }\`는 \`{ cause: cause }\`를 줄인 표기이다.
- \`String(error)\`는 오류의 \`name\`과 \`message\`를 \`이름: 메시지\` 형식의 문자열로 만든다.

\`\`\`js-run
class AppError extends Error {
  constructor(message, options) {
    super(message, options);          // options에 cause가 있으면 함께 저장된다
    this.name = new.target.name;      // new와 함께 호출한 클래스의 이름
  }
}
class NotFoundError extends AppError {
  constructor(what) {
    super(\`\${what}을(를) 찾을 수 없습니다.\`);
    this.what = what;
  }
}

const error = new NotFoundError("3번 글");
console.log(String(error));
console.log(
  error instanceof NotFoundError,
  error instanceof AppError,
  error instanceof TypeError,
);

try {
  try {
    JSON.parse("{");
  } catch (cause) {
    throw new AppError("설정을 읽지 못했습니다.", { cause });
  }
} catch (e) {
  console.log(e.message, "/ 원인:", e.cause.name);
}
\`\`\`

\`\`\`output
NotFoundError: 3번 글을(를) 찾을 수 없습니다.
true true false
설정을 읽지 못했습니다. / 원인: SyntaxError
\`\`\`

- 첫째 줄: \`name\`은 \`AppError\`의 생성자가 저장했고, \`message\`는 \`NotFoundError\`가 \`super(…)\`에 전달한 문장이다.
- 둘째 줄: \`error\`는 \`NotFoundError\`의 인스턴스이면서 부모인 \`AppError\`의 인스턴스이다. \`TypeError\`는 상속하지 않았으므로 \`false\`이다.
- 셋째 줄: \`"{"\`는 닫는 중괄호가 없어 \`JSON.parse\`가 \`SyntaxError\`를 던진다. 안쪽 \`catch\`는 이 오류를 \`cause\`에 저장한 \`AppError\`를 던지고, 바깥쪽 \`catch\`가 그 오류를 처리한다.

오류를 처리할 때는 두 가지 규칙을 따른다. 첫째, \`message\`의 문장을 비교해 종류를 구분하지 않는다. 안내 문구를 고치면 비교 결과가 달라지기 때문이다. 클래스나 \`name\`으로 구분한다.

둘째, 처리할 수 없는 오류는 \`catch\`에서 다시 던진다. 모든 오류를 "찾을 수 없음"으로 처리하면 변수 이름을 잘못 쓴 것 같은 코드의 잘못도 같은 문구로 표시되어 원인을 알 수 없다.

\`\`\`js
try {
  showPost(3);                                              // 3번 게시글을 표시하는 함수
} catch (e) {
  if (e instanceof NotFoundError) showMessage(e.message);   // 처리할 수 있는 오류이므로 안내 문구를 표시한다
  else throw e;                                             // 나머지는 다시 던진다
}
\`\`\`

### 상속의 문제 1: 부모 클래스의 실행 순서에 영향을 받는다

다음 코드의 \`Panel\`은 화면의 한 영역을 나타내고, \`Chart\`는 그래프를 표시하는 영역이다. \`render\`는 표시할 문장을 \`text\`에 저장하는 메서드로, \`Chart\`가 재정의했다. \`color = "파랑"\`은 인스턴스를 만들 때 \`color\` 속성에 값을 저장하는 필드이다. 결과에 \`파랑\`이 나타나는지 확인한다.

\`\`\`js-run
class Panel {
  constructor() { this.render(); }                 // 부모의 생성자가 먼저 실행된다
  render() { this.text = "빈 화면"; }
}
class Chart extends Panel {
  color = "파랑";                                   // 부모의 생성자가 끝난 뒤에 저장된다
  render() { this.text = \`\${this.color} 그래프\`; }
}

console.log(new Chart().text);
\`\`\`

\`\`\`output
undefined 그래프
\`\`\`

\`파랑\`이 나타나지 않은 이유는 실행 순서에 있다. 다음 표는 \`new Chart()\`를 실행하는 동안 두 속성의 값이 바뀌는 과정이다.

| 순서 | 실행되는 코드 | \`color\` | \`text\` |
| --- | --- | --- | --- |
| 1 | \`Panel\`의 생성자가 \`this.render()\`를 호출한다. | 없음 | 없음 |
| 2 | \`Chart\`가 재정의한 \`render\`가 실행된다. | 없음 | \`undefined 그래프\` |
| 3 | \`Panel\`의 생성자가 끝나고 \`Chart\`의 필드가 저장된다. | \`파랑\` | \`undefined 그래프\` |

없는 속성을 읽으면 오류 없이 \`undefined\`가 되므로, 부모 클래스의 코드를 읽지 않으면 원인을 찾기 어렵다. 이 문제를 피하려면 생성자에서 재정의될 수 있는 메서드를 호출하지 않는다. 인스턴스를 만든 뒤 \`render()\`를 따로 호출하면 \`파랑 그래프\`가 저장된다.

### 상속의 문제 2: 필요 없는 메서드도 상속받는다

배열이나 Map처럼 자료를 저장하고 사용하는 방법을 **자료구조(data structure)**라 한다. **스택(stack)**은 마지막에 추가한 원소를 가장 먼저 제거하는 자료구조이다. 원소를 추가하고 제거하는 쪽의 끝을 맨 위라 한다. 배열에는 맨 끝에 추가하는 \`push\`와 맨 끝에서 제거하는 \`pop\`이 있으므로, \`class Stack extends Array\`로 스택을 정의할 수 있다.

그러나 이 \`Stack\`은 배열의 다른 메서드도 모두 상속받는다. \`unshift\`는 맨 앞에 원소를 추가하고, \`splice\`는 중간의 원소를 제거하거나 추가한다. 이 메서드로 맨 위가 아닌 위치도 변경할 수 있으므로 스택의 규칙이 보장되지 않는다.

### 합성: 필요한 객체를 저장해 사용하기

배열을 상속하지 않고 \`Stack\` 안에 저장하면 이 문제가 해결된다. 이처럼 필요한 기능을 가진 객체를 속성이나 변수에 저장해 함께 사용하는 설계 방법을 **합성(composition)**이라 한다. 다음 코드는 배열을 비공개 필드 \`#items\`에 저장하고, 외부에는 \`push\`와 \`pop\`만 제공한다.

\`\`\`js-run
class Stack {
  #items = [];                              // 클래스 밖에서 읽을 수 없는 비공개 필드
  push(item) { this.#items.push(item); }
  pop() { return this.#items.pop(); }
}

const stack = new Stack();
stack.push("첫째");
stack.push("둘째");
console.log(stack.pop(), stack.unshift);
\`\`\`

\`\`\`output
둘째 undefined
\`\`\`

마지막에 추가한 \`"둘째"\`가 먼저 제거되었다. \`Stack\`에는 \`unshift\`를 정의하지 않았으므로 \`stack.unshift\`는 \`undefined\`이다. 원소는 배열에 저장되지만, \`Stack\`을 사용하는 코드는 \`push\`와 \`pop\`만 호출할 수 있다.

### 같은 메서드를 가진 객체로 감싸기

합성은 한 객체에 여러 기능을 추가할 때도 사용한다. 객체를 전달받아, 그 객체의 메서드를 호출하면서 기능을 추가한 새 객체를 만드는 것을 **감싸기(wrapping)**라 한다. 새 객체에 원래 객체와 **같은 메서드**가 있으면, 새 객체를 다시 감싸 다른 기능을 추가할 수 있다.

다음 코드의 저장소는 키와 값을 저장하는 객체이다. 세 함수는 모두 \`get\`과 \`set\` 메서드를 가진 객체를 반환한다.

| 함수 | 반환하는 객체의 동작 |
| --- | --- |
| \`memoryStore()\` | \`Map\`에 값을 저장하고 읽는다. |
| \`withLog(store, write)\` | \`write\` 함수로 기록을 출력한 다음 \`store\`의 메서드를 호출한다. |
| \`withDefault(store, fallback)\` | 없는 키를 읽으면 \`undefined\` 대신 \`fallback\`을 반환한다. |

\`{ ...store, get: … }\`은 \`store\`의 메서드를 복사한 다음 \`get\`만 새 함수로 바꾼 객체이다. 클래스의 인스턴스는 메서드가 \`prototype\`에 있어 \`...\`으로 복사되지 않으므로, 이때는 메서드를 하나씩 작성한다. \`a ?? b\`의 값은 \`a\`가 \`null\`이나 \`undefined\`이면 \`b\`이고, 그 밖에는 \`a\`이다.

\`\`\`js-run
function memoryStore() {
  const data = new Map();
  return {
    get: (key) => data.get(key),
    set: (key, value) => { data.set(key, value); },
  };
}

function withLog(store, write) {
  return {
    get(key) { write("읽음 " + key); return store.get(key); },
    set(key, value) { write("씀 " + key); store.set(key, value); },
  };
}

function withDefault(store, fallback) {
  return { ...store, get: (key) => store.get(key) ?? fallback };
}

const store = withDefault(withLog(memoryStore(), console.log), 0);
store.set("하트", 3);
console.log(store.get("하트") + store.get("별"));
\`\`\`
\`\`\`output
씀 하트
읽음 하트
읽음 별
3
\`\`\`

\`withDefault(withLog(memoryStore(), console.log), 0)\`은 안쪽 괄호부터 실행된다. 저장소를 만들고, 기록 기능을 추가한 다음, 기본값 기능을 추가한다. 각 호출의 실행 과정은 다음 표와 같다.

| 호출 | 실행 과정 | 반환값 |
| --- | --- | --- |
| \`store.set("하트", 3)\` | \`withLog\`의 \`set\`이 \`씀 하트\`를 출력하고, \`memoryStore\`의 \`set\`이 3을 저장한다. | 없음 |
| \`store.get("하트")\` | \`withDefault\`의 \`get\`이 \`withLog\`의 \`get\`을 호출한다. \`읽음 하트\`가 출력되고 저장된 3을 읽는다. | 3 |
| \`store.get("별")\` | 같은 순서로 \`읽음 별\`이 출력된다. 저장된 값이 없으므로 \`fallback\`인 0을 반환한다. | 0 |

마지막 줄은 3과 0을 더한 3이다.

기능이 세 개이면 각각 사용하거나 사용하지 않는 조합은 $2 \times 2 \times 2 = 8$가지다. 클래스는 부모 클래스를 하나만 지정할 수 있으므로, 상속으로 만들면 조합마다 클래스를 작성해야 한다. 감싸는 방식은 함수 세 개로 모든 조합을 만든다. 테스트할 때는 실제 저장소 대신 \`memoryStore()\`를 전달할 수 있다.

### 상속과 합성 가운데 선택하기

다음 표는 두 방법을 선택하는 기준이다. 첫째 질문의 답이 확실하지 않으면 합성을 선택한다.

| 질문 | 상속 | 합성 |
| --- | --- | --- |
| 부모 클래스의 인스턴스를 사용하는 모든 곳에 자식 클래스의 인스턴스를 사용할 수 있는가 | 그렇다 | 아니거나 확실하지 않다 |
| 무엇이 필요한가 | 종류의 구분 | 기능의 재사용과 조합 |
| 재사용하는 코드를 변경하면 어떻게 되는가 | 자식 클래스가 모두 영향을 받는다 | 메서드의 이름과 결과가 같으면 영향이 없다 |
| 실행 중에 바꿀 수 있는가 | 부모 클래스는 정의할 때 정해진다 | 저장한 객체를 다른 객체로 바꿀 수 있다 |

\`NotFoundError\`는 언제나 \`AppError\`로 처리해도 되므로 상속이 알맞다. \`Stack\`은 배열처럼 중간의 원소를 변경하면 안 되므로 합성이 알맞다. 상속을 여러 단계로 이어서 하면 메서드가 어느 클래스에 있는지 찾기 어려우므로, 두 단계를 넘기지 않는 것이 좋다.

:::warn 흔한 오해: 코드를 다시 사용하려면 상속해야 한다
같은 코드가 필요하면 함수로 분리하거나, 그 기능을 가진 객체를 전달받아 사용하면 된다. 상속은 코드의 재사용에 더해 "자식 클래스는 부모 클래스의 한 종류이다"라는 관계까지 정한다. 코드가 비슷하다는 이유만으로 상속하면, 한쪽의 동작만 변경하려고 할 때 다른 쪽도 영향을 받는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "`Circle`은 `Shape`를 상속하고, `BigCircle`은 `Circle`을 상속합니다. `Object.hasOwn(객체, \"이름\")`은 그 이름의 속성이 객체 자신에 저장되어 있으면 `true`를 반환합니다. 출력되는 한 줄을 작성하십시오.",
      code: js`
class Shape {
  name() { return "도형"; }
  label() { return "[" + this.name() + "]"; }
}
class Circle extends Shape {
  name() { return "원"; }
}
class BigCircle extends Circle {
  name() { return "큰 " + super.name(); }
}

const c = new BigCircle();
console.log(c.label(), c instanceof Shape, Object.hasOwn(c, "name"));
`,
      expected: "[큰 원] true false",
      explanation: "`label`은 `Shape`에만 있으므로 `Shape`의 `label`이 실행된다. 그 안의 `this`는 인스턴스 `c`이므로 `this.name()`은 `BigCircle`의 `name`을 실행한다. `super.name()`은 바로 위의 부모인 `Circle`의 `name`을 호출해 `\"원\"`을 반환하므로 결과는 `[큰 원]`이다.\n\n`BigCircle`은 `Circle`을 거쳐 `Shape`를 상속하므로 `c instanceof Shape`는 `true`이다. 메서드는 인스턴스가 아니라 클래스의 `prototype`에 저장되므로 `Object.hasOwn(c, \"name\")`은 `false`이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "장바구니 클래스 `Cart`에는 상품을 추가하는 `add(item)`과 상품 목록을 반환하는 `items()`가 있다. `Cart`를 상속해, 추가할 때 기록을 출력하는 `LoggedCart`와 추가할 때 목록을 저장하는 `SavedCart`를 만들었다. 이제 기록과 저장을 모두 하는 장바구니가 필요하다. 기능을 추가하지 않은 장바구니 객체는 `createCart()`가 반환한다고 가정한다.\n\n(1) 상속으로 만들 때 생기는 문제를 설명하라. (2) 두 기능을 각각 장바구니 객체를 감싸는 함수로 바꾸어 작성하라. (3) 두 함수를 함께 적용해 장바구니를 만드는 코드를 작성하라.",
      answer: md`
(1) JavaScript의 클래스는 부모 클래스를 하나만 지정할 수 있으므로 \`LoggedCart\`와 \`SavedCart\`를 동시에 상속할 수 없다. 한쪽의 코드를 다른 쪽에 복사하거나 \`LoggedSavedCart\`를 새로 작성해야 한다. 기능마다 사용하는 경우와 사용하지 않는 경우가 있으므로, 기능이 하나 늘 때마다 조합의 수는 두 배가 된다.

(2) 장바구니 객체를 전달받아 같은 메서드를 가진 새 객체를 반환하는 함수로 바꾼다. \`add\`에는 기능을 추가하고, \`items\`는 \`cart.items()\`의 결과를 그대로 반환한다. 클래스의 메서드는 \`prototype\`에 있어 \`...cart\`로 복사되지 않으므로 두 메서드를 모두 작성한다. \`write\`는 기록을 출력하는 함수, \`save\`는 목록을 저장하는 함수이다.

\`\`\`js
function withLog(cart, write) {
  return {
    add(item) { write("추가 " + item.name); cart.add(item); },
    items() { return cart.items(); },
  };
}

function withSave(cart, save) {
  return {
    add(item) { cart.add(item); save(cart.items()); },
    items() { return cart.items(); },
  };
}
\`\`\`

(3) 한 함수의 반환값을 다른 함수에 전달한다. \`saveToDisk\`는 목록을 저장 장치에 저장하는 함수이다.

\`\`\`js
const cart = withLog(withSave(createCart(), saveToDisk), console.log);
\`\`\`

두 함수는 \`add\`와 \`items\`를 가진 객체를 전달받아 같은 메서드를 가진 객체를 반환하므로 어떤 순서로든 적용할 수 있다.
`,
      keyPoints: [
        "부모 클래스를 하나만 지정할 수 있다는 점이나 기능이 늘 때 조합의 수가 늘어난다는 점을 설명했다.",
        "장바구니 객체를 전달받아 같은 메서드를 가진 객체를 반환하는 함수로 바꾸었다.",
        "한 함수의 반환값을 다른 함수에 전달해 두 기능을 함께 적용했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`show`는 문장을 화면에 표시하는 함수이다. 다음 코드는 `AppError`가 아닌 오류를 받으면 아무 작업도 하지 않는다. `catch (e) { if (e instanceof AppError) show(e.message); }` 여기에 추가해야 하는 것은?",
      choices: [
        "`e.name`이 `\"AppError\"`인지 한 번 더 비교하는 코드",
        "`AppError`가 아닐 때 `throw e`로 다시 던지는 코드",
        "`finally` 블록",
        "`e.stack`을 화면에 표시해 사용자에게 원인을 알리는 코드",
      ],
      answer: 1,
      explanation: "처리할 수 없는 오류를 `catch`에서 다시 던지지 않으면, 코드에 잘못이 있어도 아무 표시 없이 실행이 계속된다. 그래서 `AppError`가 아니면 `throw e`로 다시 던져 바깥쪽의 `catch`가 처리하게 한다.\n\n`e.name`을 비교하는 것은 이미 `instanceof`로 확인한 내용을 반복할 뿐이다. `finally`는 오류의 발생 여부와 관계없이 실행되는 블록이므로 오류를 종류별로 처리하지 못한다. `e.stack`은 오류가 발생하기까지의 함수 호출 기록이다. 프로그램의 내부 정보이므로 사용자 화면에 표시하지 않는다.",
    },
    {
      key: "c2",
      question: "부모 클래스의 생성자가 `this.render()`를 호출하고, 자식 클래스는 `render`를 재정의했다. 재정의한 `render`는 자식 클래스의 필드를 읽는다. 자식 클래스의 인스턴스를 만들 때 생기는 문제는?",
      choices: [
        "부모 클래스의 `render`와 자식 클래스의 `render`가 차례로 모두 실행된다.",
        "자식 클래스의 `render`는 실행되지 않고 부모 클래스의 `render`가 실행된다.",
        "언제나 `TypeError`가 발생한다.",
        "자식 클래스의 필드에 값이 저장되기 전에 자식 클래스의 `render`가 실행된다.",
      ],
      answer: 3,
      explanation: "자식 클래스의 필드에는 부모 클래스의 생성자가 끝난 뒤에 값이 저장된다. 부모 클래스의 생성자가 `render`를 호출하는 시점에는 필드가 없으므로 `undefined`를 읽는다.\n\n메서드는 인스턴스를 만든 클래스에서 먼저 찾으므로 자식 클래스의 `render`만 실행된다. 부모 클래스의 `render`는 `super.render()`로 호출해야 실행된다. 없는 속성을 읽어도 오류가 발생하지 않으므로, `TypeError` 없이 잘못된 값이 저장되는 경우가 많다.",
    },
    {
      key: "c3",
      question: "스택은 맨 위에서만 원소를 추가하고 제거하는 자료구조이다. 스택을 `class Stack extends Array`로 정의할 때 생기는 문제는?",
      choices: [
        "맨 위가 아닌 위치의 원소를 변경하는 메서드까지 상속받는다.",
        "배열보다 메모리를 두 배로 사용한다.",
        "`push`와 `pop`을 상속받지 못해 직접 작성해야 한다.",
        "`length`로 원소의 개수를 읽을 수 없다.",
      ],
      answer: 0,
      explanation: "`Stack`은 배열의 메서드를 모두 상속받는다. 중간의 원소를 변경하는 `splice`와 맨 앞에 추가하는 `unshift`도 호출할 수 있으므로 스택의 규칙이 보장되지 않는다. 배열을 비공개 필드에 저장하고 필요한 메서드만 제공하면 해결된다.\n\n`push`, `pop`, `length`도 상속받으므로 그대로 사용할 수 있다. 상속한다고 원소를 한 번 더 저장하는 것은 아니므로 메모리 사용량이 두 배가 되지도 않는다.",
    },
    {
      key: "c4",
      question: "`withLog(store)`는 저장소 객체에 기록 기능을, `withExpiry(store)`는 일정한 시간이 지난 값을 삭제하는 기능을 추가한 객체를 반환한다. 두 함수를 어떤 순서로든 함께 적용할 수 있으려면 어떤 조건이 필요한가?",
      choices: [
        "둘 다 같은 클래스를 상속해야 한다.",
        "둘 다 `store` 내부의 데이터를 직접 변경해야 한다.",
        "둘 다 전달받은 객체와 같은 메서드를 가진 객체를 반환해야 한다.",
        "둘 다 인자를 하나만 받아야 한다.",
      ],
      answer: 2,
      explanation: "반환한 객체에 원래 저장소와 같은 메서드가 있으면, 그 객체를 다른 함수에 저장소로 전달할 수 있다. 그래서 `withLog(withExpiry(store))`와 `withExpiry(withLog(store))`가 모두 동작한다.\n\n메서드만 같으면 되므로 같은 클래스를 상속할 필요가 없다. `store` 내부의 데이터를 직접 변경하면 다른 함수가 추가한 기능이 실행되지 않는다. 저장소 외에 다른 인자를 더 전달받아도 반환하는 객체의 메서드는 같으므로 인자의 개수는 관계없다.",
    },
  ],
  references: [
    { title: "javascript.info · 커스텀 에러와 에러 확장", url: "https://ko.javascript.info/custom-errors", note: "오류 클래스를 상속해 정의하는 방법과 원래 오류를 함께 저장하는 방법" },
    { title: "MDN · Error: cause", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause", note: "원래 오류를 `cause`에 저장하는 방법 (영문)" },
    { title: "Refactoring.Guru · Decorator", url: "https://refactoring.guru/design-patterns/decorator", note: "같은 메서드를 가진 객체로 감싸 기능을 추가하는 설계 방법 (영문)" },
  ],
});
