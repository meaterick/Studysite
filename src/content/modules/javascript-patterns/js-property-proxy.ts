import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-property-proxy";

export default defineLesson({
  id: "js-property-proxy",
  title: "속성의 표시와 Proxy",
  tier: "supplement",
  requires: ["js-recursion-trees"],
  goal: "속성마다 쓰기와 열거를 정하고, Proxy로 읽고 쓰는 일을 가로채 검사하거나 알린다.",
  why: "Vue 같은 화면 라이브러리에서는 `state.count++`만 해도 화면이 바뀐다. 함수를 부르지 않은 대입을 알아차리는 방법이 Proxy다.",
  body: md`
### 속성에는 값 말고도 표시가 셋 있다

\`객체.이름 = 값\`으로 만든 속성은 바꾸고, 목록에 나오고, 지울 수 있다. \`Object.defineProperty\`로 만들면 셋을 따로 정하며, 적지 않은 표시는 \`false\`다.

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

| 표시 | \`false\`이면 |
| --- | --- |
| \`writable\` | 대입하면 \`TypeError\`가 난다(엄격 모드). |
| \`enumerable\` | \`Object.keys\`, 전개, \`JSON.stringify\`, \`for...in\`에서 빠진다. 이름을 알면 읽을 수 있다. |
| \`configurable\` | 지우거나 표시를 다시 바꿀 수 없다. |

\`Object.freeze\`는 모든 속성의 \`writable\`과 \`configurable\`을 끄고 새 속성도 막는다. 안쪽 객체는 그대로이므로([[lesson:js-objects-references]]) 깊게 고정하려면 재귀로 하나씩 고정한다.

### 읽을 때 계산하는 속성

값 대신 함수를 두면 읽을 때마다 실행된다. 다른 값에서 계산할 수 있는 것은 따로 저장하지 않아야 어긋나지 않는다.

\`\`\`js-run
const cart = {
  items: [{ price: 9000, qty: 2 }, { price: 7000, qty: 1 }],
  get total() {
    return this.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  },
};

console.log(cart.total);
cart.items[1].qty = 3;
console.log(cart.total);          // 다시 계산한다
try {
  cart.total = 0;                 // 쓰는 함수(set total)가 없다
} catch (error) {
  console.log(error.name);
}
\`\`\`

\`\`\`output
25000
39000
TypeError
\`\`\`

### Proxy: 읽고 쓰는 일을 가로챈다

**Proxy**는 객체를 감싼 새 객체다. 감싼 객체를 읽거나 쓰면 미리 정한 함수가 먼저 실행된다. \`Reflect\`의 같은 이름 함수는 원래 하던 일을 그대로 한다.

\`\`\`js-run
const settings = { size: 16 };
const watched = new Proxy(settings, {
  get(target, key, receiver) {
    console.log("읽음:", key);
    return Reflect.get(target, key, receiver);
  },
  set(target, key, value, receiver) {
    console.log("씀:", key, value);
    return Reflect.set(target, key, value, receiver);   // 성공하면 true를 돌려준다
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

쓰기 전에 검사해서 틀린 값을 막을 수도 있다.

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

### 안쪽 객체의 변화

\`state.user.name = "두리"\`는 \`state\`에서 \`user\`를 **읽은 다음** 그 안쪽 객체에 쓴다. \`state\`의 \`set\`은 실행되지 않는다. 그래서 \`get\`에서 안쪽 객체를 다시 Proxy로 감싸 돌려준다.

배열의 \`push\`는 두 번 쓴다. 번호에 값을 넣고 \`length\`를 바꾼다. 화면을 다시 그리는 일을 알림마다 하면 두 번 그리게 되므로, 라이브러리는 알림을 모았다가 한 번에 처리한다.

### 쓰기 전에 알아 둘 것

- Proxy와 원본은 **다른 객체**다. 원본을 담은 Set에서 Proxy를 찾으면 없다고 나온다.
- Map, Set, Date와 \`#\`으로 시작하는 비공개 속성이 있는 객체는 감싼 채로 쓰면 메서드가 \`TypeError\`를 낸다. 메서드가 감싼 객체가 아니라 진짜 객체를 요구하기 때문이다.
- 읽을 때마다 함수가 실행되고, 대입처럼 보이는 코드에서 다른 일이 일어난다. 라이브러리나 오류를 찾는 도구에 알맞다. 보통의 앱에서는 [[lesson:state-driven-render]]처럼 상태를 바꾸는 함수를 두는 편이 읽기 쉽다.

:::warn 흔한 오해: Proxy로 감싸면 원본을 직접 바꿔도 알아차린다
가로채는 것은 **Proxy를 거친 일**뿐이다. 위의 예에서 \`settings.size = 30\`으로 원본에 바로 쓰면 아무것도 출력되지 않고 값만 바뀐다. 감싼 뒤에는 원본을 다른 곳에 넘기지 않는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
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
      explanation: "`push` 한 번에 번호와 `length`를 차례로 쓴다. 두 번 부르면 `\"0\"`, `\"length\"`, `\"1\"`, `\"length\"`로 네 번 기록된다. 목록의 길이는 2다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`const state = new Proxy({ user: { name: \"하나\" } }, { set(t, k, v) { render(); return Reflect.set(t, k, v); } });`에서 `state.user.name = \"두리\"`로 바꿔도 `render`가 실행되지 않는다. 또 `state.user = { name: \"두리\" }`로 바꾸면 화면에 옛 이름이 나온다. 두 문제의 까닭과 고치는 방법을 쓰라.",
      answer: md`
첫째, \`state.user.name = …\`은 \`state.user\`를 읽은 뒤 안쪽 객체에 쓴다. 안쪽 객체는 감싸지 않았으므로 \`set\`이 실행되지 않는다. \`get\`에서 값이 객체이면 같은 방법으로 감싼 Proxy를 돌려준다.

둘째, \`render()\`를 값을 쓰기 **전에** 부른다. 그때 상태는 아직 옛 값이다. 먼저 쓰고 나서 그린다.

\`\`\`js
set(target, key, value, receiver) {
  const done = Reflect.set(target, key, value, receiver);
  render();
  return done;
}
\`\`\`
`,
      keyPoints: [
        "안쪽 객체는 감싸지 않았다고 썼다.",
        "`get`에서 안쪽 객체를 감싼다고 썼다.",
        "값을 쓴 뒤에 `render`를 부르게 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`Object.defineProperty(o, \"id\", { value: 7 })`로 만든 속성에 대한 설명으로 맞는 것은?",
      choices: [
        "`o.id`가 `undefined`다.",
        "`Object.keys(o)`에 나오지 않는다.",
        "`JSON.stringify(o)`의 결과에 나온다.",
        "`o.id = 8`로 바꿀 수 있다.",
      ],
      answer: 1,
      explanation: "적지 않은 표시는 모두 `false`이므로 목록과 JSON에서 빠지고 바꿀 수 없다. 이름을 알면 7을 읽을 수 있다.",
    },
    {
      key: "c2",
      question: "장바구니의 합계를 getter로 두면 좋은 점은?",
      choices: [
        "한 번 계산한 값을 기억해 두므로 여러 번 읽어도 빠르다.",
        "합계를 직접 고칠 수 있다.",
        "JSON으로 저장되지 않는다.",
        "항목이 바뀌면 따로 고치지 않아도 맞는 합계가 나온다.",
      ],
      answer: 3,
      explanation: "읽을 때마다 항목에서 다시 계산하므로 어긋날 수 없다. 기억하지 않으므로 항목이 많으면 오히려 매번 계산하고, `set`이 없으면 고칠 수 없다. 열거되는 getter의 값은 JSON에도 들어간다.",
    },
    {
      key: "c3",
      question: "`const p = new Proxy(target, handler);`를 만든 뒤 `target.x = 1`을 실행하면?",
      choices: [
        "`handler`의 `set`이 실행되지 않고 값만 바뀐다.",
        "`handler`의 `set`이 실행된 다음에 값이 바뀐다.",
        "`TypeError`가 난다.",
        "`p.x`는 `undefined`로 남는다.",
      ],
      answer: 0,
      explanation: "가로채는 것은 `p`를 거친 일뿐이다. `p`는 `target`을 감싼 것이므로 `p.x`로 읽으면 바뀐 1이 보인다.",
    },
    {
      key: "c4",
      question: "Proxy의 `set` 함수에서 값을 쓰고 아무것도 돌려주지 않았다. 엄격 모드에서 대입하면?",
      choices: [
        "값이 두 번 써진다.",
        "아무 문제가 없다.",
        "`TypeError`가 난다.",
        "넣은 값이 `undefined`로 바뀐다.",
      ],
      answer: 2,
      explanation: "`set`은 성공했는지를 참과 거짓으로 답해야 한다. `return`이 없으면 `undefined`, 곧 거짓이라 값을 썼어도 오류가 난다. `return Reflect.set(…)`으로 결과를 그대로 돌려준다.",
    },
  ],
  references: [
    { title: "MDN · Proxy", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Proxy", note: "가로챌 수 있는 일의 목록" },
    { title: "javascript.info · 프로퍼티 플래그와 설명자", url: "https://ko.javascript.info/property-descriptors", note: "세 표시의 동작" },
    { title: "Vue.js · Reactivity in Depth", url: "https://vuejs.org/guide/extras/reactivity-in-depth.html", note: "Proxy로 화면을 갱신하는 원리 (영문)" },
  ],
});
