import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-inheritance-composition";

export default defineLesson({
  id: "js-inheritance-composition",
  title: "상속과 합성",
  tier: "advanced",
  requires: ["js-classes-prototypes", "js-errors-debugging"],
  goal: "오류의 종류를 상속으로 나누고, 기능을 더할 때는 같은 메서드를 가진 객체로 감싸 조립한다.",
  why: "저장소에 만료, 기록, 이름 앞머리를 더할 때마다 자식 클래스를 만들면 세 기능의 조합만 여덟 가지다. 감싸는 방식이면 함수 세 개로 모든 조합을 만든다.",
  body: md`
### 상속이 알맞은 곳: 오류의 종류

받는 쪽에서 "어떤 종류인가"에 따라 다르게 처리해야 할 때 상속을 쓴다. 대표가 오류다. \`instanceof\`는 부모의 이름으로도 참이므로, 종류를 좁게도 넓게도 물을 수 있다.

\`\`\`js-run
class AppError extends Error {
  constructor(message, options) {
    super(message, options);          // options의 cause에 원래 오류를 담는다
    this.name = new.target.name;      // 실제로 만든 클래스의 이름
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

- \`error.message\`의 글을 비교해 종류를 나누면 안내 문구를 고칠 때 처리도 깨진다. 클래스나 \`name\`으로 나눈다.
- 모르는 오류는 **다시 던진다**. 모두 삼키면 코드의 잘못까지 "찾을 수 없음"으로 보인다.

### 상속이 묶는 것

자식은 부모의 메서드뿐 아니라 **부모가 일하는 순서**에도 묶인다.

\`\`\`js-run
class Panel {
  constructor() { this.render(); }                 // 부모가 먼저 실행된다
  render() { this.text = "빈 화면"; }
}
class Chart extends Panel {
  color = "파랑";                                   // 부모의 생성자가 끝난 뒤에 정해진다
  render() { this.text = \`\${this.color} 그래프\`; }
}

console.log(new Chart().text);
\`\`\`

\`\`\`output
undefined 그래프
\`\`\`

부모의 생성자가 자식의 \`render\`를 부르는데, 그때 자식의 \`color\`는 아직 없다. 부모의 코드를 읽지 않으면 원인을 알 수 없다.

물려받고 싶지 않은 것도 모두 물려받는다. \`class Stack extends Array\`로 만든 스택에는 가운데를 바꾸는 \`splice\`와 앞에 넣는 \`unshift\`도 있어, 맨 위에서만 넣고 뺀다는 규칙을 지킬 수 없다. 배열을 안에 숨기고 \`push\`, \`pop\`만 내보내면 된다.

### 합성: 같은 모양으로 감싸기

**합성**은 다른 객체를 안에 두고 필요한 일만 맡기는 것이다. 감싼 객체가 원래와 **같은 메서드**를 가지면 여러 겹으로 감쌀 수 있고, 쓰는 쪽은 몇 겹인지 몰라도 된다.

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

기능이 셋이면 상속으로는 조합마다 클래스가 필요하다. 감싸는 방식은 함수 셋으로 모든 조합을 만들고, 시험할 때는 진짜 저장소 대신 \`memoryStore()\`를 넣는다.

### 무엇을 쓸까

| 물음 | 상속 | 합성 |
| --- | --- | --- |
| 자식을 부모 자리에 언제나 넣어도 되는가 | 그렇다 | 아니거나 모르겠다 |
| 필요한 것 | 종류의 구분 | 기능의 재사용, 조합 |
| 부모를 고치면 | 자식이 모두 영향을 받는다 | 약속한 메서드만 지키면 된다 |
| 실행하면서 바꾸기 | 할 수 없다 | 다른 객체를 넣으면 된다 |

확실하지 않으면 합성으로 시작한다. 상속은 두 겹을 넘기지 않는 편이 읽기 쉽다.

:::warn 흔한 오해: 코드를 다시 쓰려면 상속해야 한다
같은 코드가 필요하다면 함수로 빼거나 그 일을 하는 객체를 넘겨받으면 된다. 상속은 "이것은 저것의 한 종류다"라는 뜻까지 함께 정한다. 코드가 조금 비슷하다는 이유로 상속하면, 한쪽만 바꾸고 싶을 때 풀기 어렵다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
class Shape { name() { return "도형"; } label() { return "[" + this.name() + "]"; } }
class Circle extends Shape { name() { return "원"; } }
class BigCircle extends Circle { name() { return "큰 " + super.name(); } }

const c = new BigCircle();
console.log(c.label(), c instanceof Shape, Object.hasOwn(c, "name"));
`,
      expected: "[큰 원] true false",
      explanation: "`label`은 부모에 있지만 `this`는 만든 객체이므로 가장 가까운 `name`이 실행된다. `super.name()`은 바로 위 Circle의 것이다. 메서드는 객체가 아니라 클래스의 `prototype`에 있어 `hasOwn`은 거짓이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`class LoggedCart extends Cart`, `class SavedCart extends Cart`가 있다. 기록도 하고 저장도 하는 장바구니가 필요해졌다. 상속으로 만들 때의 문제를 설명하고, 감싸는 함수로 바꾼 모양을 쓰라.",
      answer: md`
JavaScript의 클래스는 부모를 하나만 둘 수 있다. 둘을 모두 하려면 한쪽의 코드를 다른 쪽에 베끼거나 \`LoggedSavedCart\`를 새로 만들어야 하고, 기능이 하나 늘 때마다 조합이 두 배가 된다.

\`\`\`js
const withLog = (cart, write) => ({ ...cart, add(item) { write("담음 " + item.name); cart.add(item); } });
const withSave = (cart, save) => ({ ...cart, add(item) { cart.add(item); save(cart.items()); } });

const cart = withLog(withSave(createCart(), saveToDisk), console.log);
\`\`\`

두 함수 모두 \`add\`와 \`items\`를 가진 객체를 받아 같은 모양의 객체를 돌려주므로 어떤 순서로든 겹칠 수 있다.
`,
      keyPoints: [
        "부모를 하나만 둘 수 있거나 조합이 늘어난다고 썼다.",
        "같은 메서드를 가진 객체를 돌려주는 함수로 바꿨다.",
        "두 함수를 겹쳐 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`catch (e) { if (e instanceof AppError) show(e.message); }`에 빠진 것은?",
      choices: [
        "`e.name`을 비교하는 코드",
        "`AppError`가 아닐 때 `throw e`로 다시 던지는 코드",
        "`finally` 블록",
        "`e.stack`을 화면에 보여 줘 원인을 알게 하는 코드",
      ],
      answer: 1,
      explanation: "모르는 오류를 그냥 두면 코드의 잘못이 조용히 사라진다. 처리할 수 있는 종류만 처리하고 나머지는 위로 넘긴다. 자세한 실행 과정은 사용자에게 보여 주지 않는다.",
    },
    {
      key: "c2",
      question: "부모의 생성자가 자식이 다시 만든 메서드를 부를 때 생기는 문제는?",
      choices: [
        "부모의 메서드와 자식의 메서드가 차례로 모두 실행된다.",
        "자식의 메서드가 무시된다.",
        "언제나 `TypeError`가 난다.",
        "자식의 필드가 아직 정해지지 않은 상태로 실행된다.",
      ],
      answer: 3,
      explanation: "자식의 필드는 `super()`가 끝난 뒤에 정해진다. 그 전에 실행된 메서드에서는 `undefined`다. 메서드는 자식의 것이 실행되고, 오류 없이 틀린 값이 되는 경우가 많다.",
    },
    {
      key: "c3",
      question: "`class Stack extends Array`의 문제로 알맞은 것은?",
      choices: [
        "맨 위가 아닌 곳을 바꾸는 메서드까지 물려받는다.",
        "배열보다 메모리를 두 배 쓴다.",
        "`push`와 `pop`이 없어 직접 다시 만들어야 한다.",
        "`length`를 읽을 수 없다.",
      ],
      answer: 0,
      explanation: "`splice`, `unshift`, 번호로 쓰기가 모두 열려 있어 규칙을 지킬 수 없다. `push`, `pop`, `length`는 그대로 쓸 수 있으며 메모리가 두 배가 되지도 않는다. 배열을 안에 숨기고 필요한 메서드만 내보낸다.",
    },
    {
      key: "c4",
      question: "`withLog(store)`와 `withExpiry(store)`를 어떤 순서로든 겹쳐 쓸 수 있으려면?",
      choices: [
        "둘 다 같은 클래스를 상속해야 한다.",
        "둘 다 `store`의 안쪽 자료를 직접 바꿔야 한다.",
        "받는 객체와 같은 메서드를 가진 객체를 돌려줘야 한다.",
        "둘 다 인자를 하나만 받아야 한다.",
      ],
      answer: 2,
      explanation: "감싼 결과가 원래와 같은 약속을 지키면 그것을 다시 감쌀 수 있다. 클래스가 없어도 되고, 안쪽 자료를 직접 바꾸면 다른 겹의 일을 건너뛴다. 인자의 수는 관계없다.",
    },
  ],
  references: [
    { title: "javascript.info · 커스텀 에러와 에러 확장", url: "https://ko.javascript.info/custom-errors", note: "오류 클래스와 감싸기" },
    { title: "MDN · Error: cause", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause", note: "원래 오류를 함께 담기 (영문)" },
    { title: "Refactoring.Guru · Decorator", url: "https://refactoring.guru/design-patterns/decorator", note: "같은 모양으로 감싸는 방식 (영문)" },
  ],
});
