import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-property-proxy";

export default defineLesson({
  id: "js-property-proxy",
  title: "속성의 설정값과 Proxy",
  tier: "supplement",
  requires: ["js-recursion-trees"],
  goal: "속성마다 대입·열거·삭제를 허용할지 정하고, Proxy로 속성을 읽거나 쓰는 동작을 가로채 값을 검사하거나 변경을 알린다.",
  why: "장바구니의 수량을 바꾸면 합계와 화면도 함께 바뀌어야 한다. 값을 바꿀 때마다 화면을 고치는 코드를 직접 실행하면, 한 곳만 빠뜨려도 화면에 이전 값이 남는다. 값을 대입하는 순간에 정해 둔 코드가 자동으로 실행되면 이런 문제를 막을 수 있다. Vue처럼 화면을 만드는 도구가 이 방법을 사용한다.",
  body: md`
### 속성마다 저장되는 세 가지 설정값

\`{ 이름: 값 }\`이나 \`객체.이름 = 값\`으로 만든 속성은 값을 바꿀 수 있고, 속성 목록에 나오고, 삭제할 수 있다. 그러나 주문 번호처럼 한 번 정한 뒤 바뀌면 안 되는 속성도 있다. JavaScript는 속성마다 값과 함께 **설정값** 세 개를 저장해 이런 동작을 허용할지 정한다. 각 설정값은 \`true\`이거나 \`false\`이다.

다음 표는 설정값이 \`true\`일 때와 \`false\`일 때의 차이다. **열거(enumeration)**는 객체에 있는 속성을 하나씩 차례로 나열하는 것이다.

| 설정값 | 정하는 것 | \`true\`이면 | \`false\`이면 |
| --- | --- | --- | --- |
| \`writable\` | 대입 | 값을 바꿀 수 있다. | 대입하면 \`TypeError\`가 발생한다. |
| \`enumerable\` | 열거 | \`Object.keys\`, 전개 구문, \`JSON.stringify\`의 결과에 나온다. | 결과에서 빠진다. 이름을 알면 읽을 수 있다. |
| \`configurable\` | 삭제와 설정 변경 | 속성을 삭제하거나 설정값을 바꿀 수 있다. | 삭제하거나 설정값을 다시 바꿀 수 없다. |

대입할 때 오류가 발생하는 것은 엄격 모드에서다. **엄격 모드(strict mode)**는 잘못된 대입 같은 실수를 무시하지 않고 오류로 알리는 실행 방식이다. 모듈과 클래스 안의 코드, 이 레슨의 코드는 엄격 모드로 실행된다. 엄격 모드가 아니면 오류가 발생하지 않고, 대입해도 값이 바뀌지 않는다.

설정값을 직접 정하려면 \`Object.defineProperty(객체, "이름", { … })\`를 호출한다. 셋째 인자에는 값 \`value\`와 설정값을 지정한다. 새 속성을 만들 때 **지정하지 않은 설정값은 \`false\`**가 된다. \`Object.getOwnPropertyDescriptor(객체, "이름")\`은 속성의 값과 설정값을 객체로 반환한다. 다음 코드에서 두 방법으로 만든 속성의 설정값을 비교한다.

\`\`\`js-run
const order = { price: 9000 };
Object.defineProperty(order, "id", { value: 7 });

console.log(Object.getOwnPropertyDescriptor(order, "price"));
console.log(Object.getOwnPropertyDescriptor(order, "id"));
console.log(order.id, Object.keys(order), JSON.stringify(order));
\`\`\`

\`\`\`output
{ value: 9000, writable: true, enumerable: true, configurable: true }
{ value: 7, writable: false, enumerable: false, configurable: false }
7 ["price"] {"price":9000}
\`\`\`

- \`price\`는 \`{ price: 9000 }\`으로 만들었으므로 설정값이 모두 \`true\`이다.
- \`id\`는 \`value\`만 지정했으므로 설정값이 모두 \`false\`이다.
- \`order.id\`로 읽으면 7이 나온다. 그러나 \`enumerable\`이 \`false\`이므로 \`Object.keys\`와 \`JSON.stringify\`의 결과에는 \`price\`만 나온다.

\`Object.freeze(객체)\`는 객체를 고정한다. 곧 모든 속성의 \`writable\`과 \`configurable\`을 \`false\`로 바꾸고, 새 속성도 추가할 수 없게 한다. 속성의 값이 다른 객체이면 그 안쪽 객체는 고정되지 않는다([[lesson:js-objects-references]]). 안쪽까지 고정하려면 재귀로 안쪽 객체마다 \`Object.freeze\`를 호출해야 한다.

### 읽을 때마다 계산하는 속성

장바구니에 상품 목록과 합계를 모두 저장하면, 수량만 바꾸고 합계를 고치지 않았을 때 두 값이 맞지 않게 된다. 합계처럼 다른 값으로 계산할 수 있는 값은 저장하지 않고 읽을 때마다 계산하는 편이 안전하다.

속성을 읽을 때 실행되는 함수를 **게터(getter)**, 속성에 대입할 때 실행되는 함수를 **세터(setter)**라 한다. 객체 안에서 \`get 이름() { … }\`과 \`set 이름(값) { … }\`으로 정의한다. 게터는 함수이지만 \`cart.total\`처럼 괄호 없이 읽는다.

다음 코드는 합계 \`total\`을 게터로 정의한다. 수량을 바꾼 뒤 합계도 바뀌는지, \`total\`에 대입하면 어떻게 되는지 확인한다.

\`\`\`js-run
const cart = {
  items: [{ price: 9000, qty: 2 }, { price: 7000, qty: 1 }],
  get total() {
    return this.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  },
};

console.log(cart.total);
cart.items[1].qty = 3;
console.log(cart.total);          // 읽을 때마다 다시 계산한다
try {
  cart.total = 0;                 // 세터인 set total이 없다
} catch (error) {
  console.log(error.name);
}
\`\`\`

\`\`\`output
25000
39000
TypeError
\`\`\`

처음 읽은 값은 $9000 \times 2 + 7000 \times 1 = 25000$이다. 둘째 상품의 수량을 3으로 바꾸고 다시 읽으면 $9000 \times 2 + 7000 \times 3 = 39000$이다. \`total\`에는 세터가 없으므로 대입하면 \`TypeError\`가 발생한다. 그래서 합계만 잘못 바꾸는 일이 생기지 않는다.

### Proxy: 읽기와 쓰기를 가로챈다

세터는 이름을 정해 둔 속성 하나에만 적용된다. 나중에 추가되는 속성까지 모두 검사하거나, 어떤 속성이 바뀌든 같은 코드를 실행하려면 Proxy를 사용한다.

**Proxy(프록시)**는 객체의 속성을 읽거나 쓰는 동작을 가로채 다른 코드를 실행하게 하는 객체다. \`new Proxy(target, handler)\`로 만든다. \`target\`은 원본 객체이고, \`handler\`는 가로챈 동작마다 실행할 함수를 저장한 객체다. 이렇게 원본을 전달해 Proxy를 만드는 것을 객체를 **감싼다(wrap)**고 한다.

다음 표는 \`handler\`에 정의하는 대표적인 함수다. \`p\`는 Proxy이고, \`key\`는 속성 이름, \`value\`는 대입하는 값이다.

| 함수 | 실행되는 때 | 반환하는 값 |
| --- | --- | --- |
| \`get(target, key, receiver)\` | \`p.이름\`으로 읽을 때 | 읽은 결과로 사용할 값 |
| \`set(target, key, value, receiver)\` | \`p.이름 = 값\`으로 대입할 때 | 성공하면 \`true\` |
| \`deleteProperty(target, key)\` | \`delete p.이름\`으로 삭제할 때 | 성공하면 \`true\` |

\`receiver\`는 \`p.이름\`에서 점 앞에 쓴 객체이며 보통 Proxy 자신이다. 이 함수들 안에서 원래의 동작을 실행하려면 JavaScript가 제공하는 객체 \`Reflect\`를 사용한다. \`Reflect\`에 있는 같은 이름의 함수에 인자를 그대로 전달하면 된다. \`Reflect.get\`은 원본의 값을 읽어 반환한다. \`Reflect.set\`은 원본에 값을 쓰고, \`Reflect.deleteProperty\`는 원본의 속성을 삭제한다. 두 함수는 성공했는지를 \`true\`나 \`false\`로 반환한다.

다음 코드는 속성을 읽거나 쓸 때마다 출력하는 Proxy다. 출력되는 순서와, 원본 \`settings\`도 바뀌는지를 확인한다.

\`\`\`js-run
const settings = { size: 16 };
const watched = new Proxy(settings, {
  get(target, key, receiver) {
    console.log("읽음:", key);
    return Reflect.get(target, key, receiver);
  },
  set(target, key, value, receiver) {
    console.log("씀:", key, value);
    return Reflect.set(target, key, value, receiver);   // 성공하면 true를 반환한다
  },
});

watched.size = watched.size + 4;
console.log(settings);
\`\`\`

\`\`\`output
읽음: size
씀: size 20
{ size: 20 }
\`\`\`

대입문은 오른쪽을 먼저 계산한다. \`watched.size\`를 읽을 때 \`get\`이 실행되어 16을 반환하고, 4를 더한 20을 대입할 때 \`set\`이 실행된다. \`Reflect.set\`이 원본에 값을 썼으므로 \`settings.size\`도 20이다.

\`set\`에서 성공 여부를 반환하지 않으면 실패로 취급되어, 엄격 모드에서 \`TypeError\`가 발생한다. 그래서 \`return Reflect.set(…)\`처럼 결과를 그대로 반환한다.

\`set\`에서는 원본에 쓰기 전에 값을 검사할 수도 있다. 다음 코드는 \`age\`에 0 이상의 정수만 저장한다. \`Number.isInteger(value)\`는 값이 정수인지 확인하고, \`RangeError\`는 허용한 범위를 벗어난 값을 나타내는 오류다.

\`\`\`js-run
const user = new Proxy({}, {
  set(target, key, value) {
    if (key === "age" && !(Number.isInteger(value) && value >= 0)) {
      throw new RangeError("나이는 0 이상의 정수여야 합니다.");
    }
    return Reflect.set(target, key, value);
  },
});

user.age = 20;
try {
  user.age = "스물";
} catch (error) {
  console.log(error.message);
}
console.log(user.age);
\`\`\`

\`\`\`output
나이는 0 이상의 정수여야 합니다.
20
\`\`\`

20은 조건을 통과해 저장된다. \`"스물"\`은 정수가 아니므로 \`set\`이 오류를 던지고, 그 아래의 \`Reflect.set\`은 실행되지 않는다. 그래서 \`user.age\`는 20으로 남는다.

### 안쪽 객체와 배열을 바꿀 때

\`state\`가 Proxy이고 원본이 \`{ user: { name: "하나" } }\`이면, \`state.user.name = "두리"\`는 두 단계로 실행된다.

1. \`state.user\`를 읽는다. \`state\`의 \`get\`이 실행되고 안쪽 객체를 반환한다.
2. 그 안쪽 객체의 \`name\`에 대입한다. 안쪽 객체는 Proxy가 아니므로 \`set\`이 실행되지 않는다.

안쪽 객체의 변경까지 가로채려면 \`get\`에서 읽은 값이 객체인지 확인하고, 객체이면 그 값도 Proxy로 감싸 반환한다.

배열을 감싼 Proxy에서 \`push\`를 호출하면 \`set\`이 두 번 실행된다. 새 원소를 인덱스에 쓸 때 한 번, 배열의 길이 \`length\`를 쓸 때 한 번이다. \`set\`마다 화면을 다시 그리면 원소 하나를 추가할 때 화면을 두 번 그리게 된다. 그래서 Vue 같은 라이브러리는 변경을 모아 두었다가 화면을 한 번만 갱신한다. **라이브러리(library)**는 다른 프로그램에서 가져다 쓰도록 만든 코드의 모음이다.

### 사용하기 전에 확인할 점

- Proxy와 원본은 **서로 다른 객체**이므로 \`===\`로 비교하면 \`false\`이다. 원본을 저장한 Set에서 Proxy를 찾아도 \`false\`가 나온다.
- Map, Set, Date 객체와 비공개 필드(\`#\`)가 있는 인스턴스는 감싼 상태로 메서드를 호출하면 \`TypeError\`가 발생할 수 있다. 메서드가 읽어야 하는 내부 자료는 원본에만 있는데, \`this\`가 원본이 아니라 Proxy이기 때문이다.
- 속성을 읽거나 쓸 때마다 함수가 실행되므로 그만큼 시간이 더 걸린다. 또 대입문만 보고는 다른 코드가 실행된다는 사실을 알기 어렵다.

이런 이유로 Proxy는 주로 라이브러리나 오류를 찾는 도구에서 사용한다. 일반적인 앱에서는 [[lesson:state-driven-render]]처럼 값을 바꾸는 함수를 따로 만들어 호출하는 편이 읽기 쉽다.

:::warn 흔한 오해: Proxy를 만들면 원본을 직접 바꿔도 가로챈다
Proxy가 가로채는 것은 **Proxy로 읽고 쓰는 동작**뿐이다. 위의 예에서 \`settings.size = 30\`으로 원본에 직접 대입하면 \`set\`이 실행되지 않으므로, 아무것도 출력되지 않고 값만 바뀐다. 모든 변경을 가로채야 한다면 Proxy를 만든 뒤에는 원본을 직접 사용하지 않는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "빈 배열을 감싼 Proxy에 `push`를 두 번 호출한다. `set`은 실행될 때마다 속성 이름을 `keys`에 추가한다. 출력되는 한 줄을 입력하십시오.",
      code: js`
const keys = [];
const list = new Proxy([], {
  set(target, key, value) {
    keys.push(key);
    return Reflect.set(target, key, value);
  },
});

list.push("가");
list.push("나");
console.log(keys.length, keys[1], keys[2], list.length);
`,
      expected: "4 length 1 2",
      explanation: "`push`를 한 번 호출하면 `set`이 두 번 실행된다. 먼저 새 원소를 인덱스에 쓰고, 다음에 `length`를 쓴다. 두 번 호출하면 `keys`는 `[\"0\", \"length\", \"1\", \"length\"]`가 되므로 길이는 4, `keys[1]`은 `length`, `keys[2]`는 `1`이다. `Reflect.set`이 원본에도 썼으므로 `list.length`는 2다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`state`는 `{ user: { name: \"하나\" } }`를 감싼 Proxy다. `handler`에는 `set(target, key, value) { render(); return Reflect.set(target, key, value); }`만 있다. `render()`는 `state`를 읽어 화면에 이름을 표시한다. ① `state.user.name = \"두리\"`를 실행하면 `render`가 실행되지 않는다. ② `state.user = { name: \"두리\" }`를 실행하면 화면에 이전 이름이 표시된다. 두 문제의 이유와 고치는 방법을 각각 쓰라.",
      answer: md`
① \`state.user.name = "두리"\`는 \`state.user\`를 읽은 뒤, 반환된 안쪽 객체의 \`name\`에 대입한다. 안쪽 객체는 Proxy로 감싸지 않았으므로 \`set\`이 실행되지 않는다. \`handler\`에 \`get\`을 추가하고, 읽은 값이 객체이면 같은 \`handler\`로 감싼 Proxy를 반환하게 한다.

② \`set\`에서 값을 쓰기 **전에** \`render()\`를 호출한다. 이때 \`state\`에는 아직 이전 값이 있으므로 이전 이름이 표시된다. 값을 먼저 쓰고 나서 \`render()\`를 호출하도록 순서를 바꾼다.

\`\`\`js
set(target, key, value, receiver) {
  const done = Reflect.set(target, key, value, receiver);  // 먼저 값을 쓴다
  render();                                                // 새 값으로 화면을 그린다
  return done;
}
\`\`\`
`,
      keyPoints: [
        "①의 이유로, 안쪽 객체는 Proxy로 감싸지 않아 `set`이 실행되지 않는다고 썼다.",
        "①을 고치는 방법으로, `get`에서 안쪽 객체를 Proxy로 감싸 반환한다고 썼다.",
        "②를 고치는 방법으로, 값을 쓴 뒤에 `render`를 호출하도록 순서를 바꿨다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`Object.defineProperty(o, \"id\", { value: 7 })`로 객체 `o`에 만든 속성 `id`에 대한 설명으로 맞는 것은?",
      choices: [
        "`o.id`가 `undefined`다.",
        "`Object.keys(o)`에 나오지 않는다.",
        "`JSON.stringify(o)`의 결과에 나온다.",
        "`o.id = 8`로 바꿀 수 있다.",
      ],
      answer: 1,
      explanation: "`value`만 지정했으므로 `writable`, `enumerable`, `configurable`은 모두 `false`이다. `enumerable`이 `false`인 속성은 `Object.keys`와 `JSON.stringify`의 결과에서 빠진다. `writable`이 `false`이므로 `o.id = 8`로 바꿀 수 없다. 그러나 이름을 지정해 읽는 것은 가능하므로 `o.id`는 `undefined`가 아니라 7이다.",
    },
    {
      key: "c2",
      question: "장바구니의 합계를 따로 저장하지 않고 게터로 정의하면 좋은 점은?",
      choices: [
        "한 번 계산한 값을 저장해 두므로 여러 번 읽어도 빠르다.",
        "합계에 원하는 값을 직접 대입할 수 있다.",
        "JSON으로 변환한 결과에서 합계가 빠진다.",
        "상품이 바뀌면 합계를 따로 고치지 않아도 맞는 값이 나온다.",
      ],
      answer: 3,
      explanation: "게터는 읽을 때마다 상품 목록으로 합계를 다시 계산하므로 목록과 합계가 항상 맞는다. 계산한 값을 저장하지 않으므로, 상품이 많으면 읽을 때마다 계산 시간이 걸린다. 세터가 없으면 합계에 대입할 수 없다. 객체 안에 `get total()`로 정의한 속성은 `enumerable`이 `true`이므로 JSON으로 변환한 결과에도 나온다.",
    },
    {
      key: "c3",
      question: "`const p = new Proxy(target, handler);`로 Proxy를 만든 뒤, 원본에 직접 `target.x = 1`을 실행하면 어떻게 되는가?",
      choices: [
        "`handler`의 `set`이 실행되지 않고 값만 바뀐다.",
        "`handler`의 `set`이 실행된 다음에 값이 바뀐다.",
        "`TypeError`가 난다.",
        "`p.x`는 `undefined`로 남는다.",
      ],
      answer: 0,
      explanation: "Proxy는 `p`로 읽고 쓰는 동작만 가로챈다. 원본에 직접 대입하면 `handler`의 `set`은 실행되지 않고 `target`의 값만 바뀐다. 원본에 대입하는 것은 막혀 있지 않으므로 `TypeError`도 발생하지 않는다. `p.x`는 원본의 값을 읽으므로 `undefined`가 아니라 1이다.",
    },
    {
      key: "c4",
      question: "Proxy의 `set` 함수가 원본에 값을 썼지만, `return`이 없어 아무 값도 반환하지 않는다. 엄격 모드에서 이 Proxy의 속성에 대입하면 어떻게 되는가?",
      choices: [
        "값이 두 번 저장된다.",
        "오류 없이 정상적으로 끝난다.",
        "`TypeError`가 난다.",
        "저장한 값이 `undefined`로 바뀐다.",
      ],
      answer: 2,
      explanation: "`set`은 대입에 성공했는지를 `true`나 `false`로 반환해야 한다. `return`이 없으면 `undefined`가 반환되고, `undefined`는 거짓으로 취급된다. 그래서 원본에 값을 썼더라도 엄격 모드에서는 실패로 보고 `TypeError`를 발생시킨다. 이미 저장한 값이 다시 저장되거나 `undefined`로 바뀌지는 않는다. `return Reflect.set(…)`으로 결과를 반환하면 해결된다.",
    },
  ],
  references: [
    { title: "MDN · Proxy", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Proxy", note: "Proxy의 사용 방법과 가로챌 수 있는 동작의 목록" },
    { title: "javascript.info · 프로퍼티 플래그와 설명자", url: "https://ko.javascript.info/property-descriptors", note: "속성의 세 가지 설정값과 동작 예제" },
    { title: "Vue.js · Reactivity in Depth", url: "https://vuejs.org/guide/extras/reactivity-in-depth.html", note: "Vue가 Proxy로 값의 변경을 화면에 반영하는 원리 (영문)" },
  ],
});
