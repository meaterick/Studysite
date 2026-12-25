import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-objects-references";

export default defineLesson({
  id: "js-objects-references",
  title: "객체와 참조",
  tier: "core",
  requires: ["js-arrays"],
  goal: "객체를 만들고 꺼내 쓰며, 변수에 담긴 것이 참조임을 이용해 어떤 변경이 다른 변수에도 보이는지 판정하고 원본을 바꾸지 않는 새 값을 만든다.",
  why: "취소 버튼을 눌렀는데 고친 내용이 그대로 남아 있다면, 되돌릴 사본이 사실은 원본과 같은 객체였을 가능성이 크다.",
  body: md`
### 이름으로 꺼내는 묶음

**객체**는 이름(키)과 값을 짝지은 묶음이다. 짝 하나를 **속성**이라 한다.

\`\`\`js-run
const user = { name: "민지", age: 20, address: { city: "부산" } };

console.log(user.name, user.address.city);
user.age = 21;                       // 바꾼다
user.email = "minji@example.com";    // 없던 속성은 새로 생긴다
console.log(user);

const key = "age";
console.log(user[key], user.phone);  // 이름이 변수에 있으면 대괄호, 없는 속성은 undefined
\`\`\`

\`\`\`output
민지 부산
{ name: "민지", age: 21, address: { city: "부산" }, email: "minji@example.com" }
21 undefined
\`\`\`

없는 속성을 읽으면 \`undefined\`지만, **\`undefined\`에서 다시 꺼내려 하면** \`TypeError\`가 난다. 있을지 모르는 값에는 \`?.\`을 쓴다.

\`\`\`js-run
const guest = { name: "손님" };
console.log(guest.address?.city);              // address가 없으면 여기서 멈추고 undefined
console.log(guest.address?.city ?? "주소 없음");
\`\`\`

\`\`\`output
undefined
주소 없음
\`\`\`

### 짧게 쓰는 문법

| 문법 | 뜻 |
| --- | --- |
| \`const { name, age } = user;\` | 속성을 꺼내 같은 이름의 변수에 담는다 |
| \`const point = { x, y };\` | \`{ x: x, y: y }\`와 같다 |
| \`const copy = { ...user };\` | 속성을 풀어 새 객체에 담는다 |
| \`{ ...user, age: 30 }\` | 복사하면서 age만 바꾼다. 뒤에 적은 것이 이긴다 |
| \`Object.entries(user)\` | \`[이름, 값]\`의 배열. 차례로 돌 때 쓴다 |

### 변수에는 참조가 들어 있다

수와 글은 대입하면 값이 복사된다. 객체와 배열은 다르다. 변수에는 객체가 있는 곳을 가리키는 **참조**가 들어 있고, 대입하면 참조만 복사된다. 두 변수가 **같은 객체**를 가리킨다.

\`\`\`js-run
const a = { count: 1 };
const b = a;            // 객체는 하나, 가리키는 변수가 둘
b.count = 99;
console.log(a.count);

const c = { count: 99 };
console.log(a === b, a === c);   // 같은 객체인지 비교한다. 내용을 비교하지 않는다
\`\`\`

\`\`\`output
99
true false
\`\`\`

함수에 넘길 때도 참조가 넘어간다. 함수 안에서 받은 객체의 속성을 바꾸면 부른 쪽의 객체도 바뀐다.

### 얕은 복사와 깊은 복사

\`{ ...a }\`는 새 객체를 만들고 **첫 층의 값만** 옮긴다. 속성 값이 배열이나 객체이면 그 참조가 옮겨지므로 안쪽은 여전히 같은 것을 가리킨다. 이것을 **얕은 복사**라 한다. \`structuredClone(a)\`는 안쪽까지 모두 새로 만드는 **깊은 복사**다.

아래 실험에서 세 방법의 화살표가 어떻게 달라지는지 확인한다.

### 원본을 두고 새 값 만들기

화면을 다루는 코드에서는 객체를 직접 고치는 대신 **바뀐 부분만 새로 만든 값**을 쓴다. 이전 값이 남아 있어야 실행 취소를 할 수 있고, 참조만 비교해도 바뀌었는지 알 수 있기 때문이다.

\`\`\`js-run
const post = { id: 3, title: "참조", tags: ["JS"], author: { name: "민지", team: "웹" } };

const renamed = { ...post, title: "참조와 복사" };
const tagged = { ...post, tags: [...post.tags, "기초"] };
const moved = { ...post, author: { ...post.author, team: "앱" } };   // 안쪽도 한 층씩 푼다

console.log(post.title, post.tags.length, post.author.team);
console.log(renamed.title, tagged.tags.length, moved.author.team, moved.author.name);
console.log(renamed.tags === post.tags);   // 바꾸지 않은 부분은 함께 쓴다
\`\`\`

\`\`\`output
참조 1 웹
참조와 복사 2 앱 민지
true
\`\`\`

목록에서 하나만 바꿀 때는 \`map\`으로 해당 항목만 새 객체로 바꾼다.

\`\`\`js
const next = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
\`\`\`

:::warn 흔한 오해: const 객체는 바뀌지 않는다
\`const\`는 변수에 **다른 값을 다시 대입하는 것**만 막는다. \`const user\`의 속성은 얼마든지 바뀐다. 속성까지 막으려면 \`Object.freeze(user)\`를 쓰는데, 이것도 첫 층만 막는다.
:::
`,
  experiment: {
    title: "사본에서 바꾼 내용이 원본에도 보이는가",
    diagram: "web-reference-copy",
    instructions: md`
1. \`a\`를 고른 채 **다음 단계**를 끝까지 누르고, 화살표가 가리키는 상자의 수를 셉니다.
2. \`{ ...a }\`로 바꾸기 전에, \`name\`과 \`tags\` 가운데 원본에도 바뀐 내용이 보일 것을 예상하십시오. 그다음 끝까지 실행해 확인합니다.
3. \`structuredClone(a)\`에서는 무엇이 달라지는지 확인합니다.
`,
    expected: md`
- \`b = a\`는 객체가 하나뿐이라 두 변경이 모두 a에 보인다.
- \`{ ...a }\`는 객체를 새로 만들므로 \`name\`은 따로 바뀐다. \`tags\`는 배열의 참조가 복사되어 같은 배열을 가리키므로, \`push\`한 내용이 a에도 보인다.
- \`structuredClone(a)\`는 배열까지 새로 만들어 a가 전혀 바뀌지 않는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
const first = { size: 10, colors: ["빨강"] };
const second = { ...first, size: 20 };
second.colors.push("파랑");
second.size = 30;
console.log(first.size, first.colors.length, second.size);
`,
      expected: "10 2 30",
      explanation: "`size`는 수라서 복사된 뒤 따로 바뀐다. `colors`는 배열의 참조가 복사되어 두 객체가 같은 배열을 가리키므로, `second`에서 넣은 값이 `first`에서도 보인다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "프로필 편집 창이 `const draft = profile;`로 시작한다. 사용자가 이름을 고치고 '취소'를 누르면 `draft`를 버린다. 그래도 이름이 바뀌어 있는 까닭을 설명하고, `profile`이 `{ name, links: [...] }` 모양일 때 알맞은 복사 방법과 그 까닭을 쓰라.",
      answer: md`
\`draft\`와 \`profile\`은 같은 객체를 가리키는 두 변수다. \`draft.name\`을 바꾸면 하나뿐인 객체의 속성이 바뀐다. \`draft\`를 버리는 것은 변수를 버리는 것이지 변경을 되돌리는 것이 아니다.

\`{ ...profile }\`로 복사하면 이름은 따로 바뀌지만 \`links\`는 여전히 같은 배열이다. 편집 창에서 링크를 넣거나 지우면 원본도 바뀐다. 안쪽까지 고칠 수 있다면 \`structuredClone(profile)\`로 복사하거나, \`{ ...profile, links: [...profile.links] }\`처럼 고칠 층을 직접 새로 만든다.
`,
      keyPoints: [
        "두 변수가 같은 객체를 가리킨다고 설명했다.",
        "얕은 복사로는 `links` 배열이 여전히 공유된다고 설명했다.",
        "`structuredClone` 또는 안쪽 배열까지 새로 만드는 방법을 제시했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const p = { x: 1 }; const q = { x: 1 };`일 때 `p === q`는?",
      choices: [
        "`true`. 내용이 같다.",
        "`false`. 서로 다른 객체다.",
        "`TypeError`. 객체는 비교할 수 없다.",
        "`undefined`. 비교 결과가 정해지지 않는다.",
      ],
      answer: 1,
      explanation: "`===`는 두 변수가 같은 객체를 가리키는지 비교한다. 중괄호를 두 번 썼으므로 객체도 두 개다. 내용을 비교하려면 속성을 하나씩 비교해야 한다.",
    },
    {
      key: "c2",
      question: "`user.address.city`에서 `Cannot read properties of undefined (reading 'city')` 오류가 났다. `undefined`인 것은?",
      choices: ["`user`", "`user.address.city`", "`city`", "`user.address`"],
      answer: 3,
      explanation: "오류 문장은 `undefined`에서 `city`를 읽으려 했다는 뜻이다. `city`의 바로 앞인 `user.address`가 `undefined`다. `user`가 `undefined`였다면 `(reading 'address')`라고 나온다.",
    },
    {
      key: "c3",
      question: "`const next = { count: 5, ...prev };`에서 `prev`가 `{ count: 1, name: \"가\" }`이면 `next.count`는?",
      choices: ["`1`", "`5`", "`6`", "`undefined`"],
      answer: 0,
      explanation: "뒤에 적은 속성이 앞의 것을 덮는다. `prev`를 뒤에서 풀었으므로 1이 남는다. `count`를 바꾸려면 `{ ...prev, count: 5 }`로 순서를 바꾼다.",
    },
    {
      key: "c4",
      question: "함수 `function add(cart) { cart.items.push(\"컵\"); return cart; }`에 `mine`을 넘겼다. 부른 뒤 `mine.items`는?",
      choices: [
        "그대로다. 함수에는 사본이 넘어간다.",
        "\"컵\"이 들어 있다. 같은 객체를 가리킨다.",
        "`undefined`가 된다. 소유권이 함수로 넘어간다.",
        "`return`한 값을 대입해야만 바뀐다.",
      ],
      answer: 1,
      explanation: "넘어가는 것은 참조의 사본이므로 함수 안의 `cart`와 밖의 `mine`은 같은 객체를 가리킨다. 원본을 지키려면 `return { ...cart, items: [...cart.items, \"컵\"] };`로 새로 만든다.",
    },
    {
      key: "c5",
      question: "`state = { user: { name: \"가\", age: 1 }, theme: \"dark\" }`에서 원본을 바꾸지 않고 `age`만 2로 바꾼 새 값을 만드는 코드는?",
      choices: [
        "`{ ...state, age: 2 }`",
        "`{ ...state, user: { age: 2 } }`",
        "`{ ...state, user: { ...state.user, age: 2 } }`",
        "`state.user.age = 2`",
      ],
      answer: 2,
      explanation: "바꾸려는 층까지 한 층씩 풀어야 한다. 첫째는 바깥에 새 속성을 만들고, 둘째는 `name`이 사라진다. 마지막은 원본을 바꾼다.",
    },
  ],
  references: [
    { title: "MDN · 객체로 작업하기", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Working_with_objects", note: "객체를 만들고 속성을 다루는 문법" },
    { title: "MDN · 옵셔널 체이닝", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Optional_chaining", note: "?.의 규칙과 쓰임" },
    { title: "MDN · Window: structuredClone() (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone", note: "깊은 복사로 옮길 수 있는 값과 없는 값(영문)" },
  ],
});
