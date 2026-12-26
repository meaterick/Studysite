import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-objects-references";

export default defineLesson({
  id: "js-objects-references",
  title: "객체와 참조",
  tier: "core",
  requires: ["js-arrays"],
  goal: "객체를 만들어 속성을 읽고 바꾸며, 한 변수로 바꾼 내용이 다른 변수에서도 바뀌는지 판정하고, 원본을 바꾸지 않는 새 객체와 배열을 만든다.",
  why: "프로필 편집 창에서 이름을 고치다가 취소 버튼을 눌렀는데, 고친 이름이 그대로 남아 있는 경우가 있다. 편집하기 전에 사본을 만들었다고 생각했지만, 실제로는 원본 데이터 하나를 두 이름으로 사용한 것이 흔한 원인이다. 사본이 따로 만들어졌는지 판단할 수 있어야 이런 문제를 고칠 수 있다.",
  body: md`
### 여러 값을 하나로 묶는 객체

회원 한 명의 이름, 나이, 주소를 변수 세 개에 나누어 저장하면 회원이 늘어날수록 어떤 값이 누구의 것인지 구분하기 어렵다. **객체(object)**는 이름과 값을 짝지어 여러 개를 하나로 묶은 데이터다. 객체에 들어 있는 이름과 값의 짝을 **속성(property)**이라 하고, 속성의 이름을 **키(key)**라고도 한다.

객체는 중괄호 안에 \`이름: 값\`을 쉼표로 구분해 작성한다. 아래 코드에서 점(\`.\`)으로 어떤 값을 읽는지 확인한다.

\`\`\`js-run
const user = { name: "민지", age: 20, address: { city: "부산" } };

console.log(user.name);
console.log(user.address.city);
\`\`\`

\`\`\`output
민지
부산
\`\`\`

\`user.name\`은 \`user\` 객체에서 \`name\` 속성의 값을 읽는다. \`address\` 속성의 값은 또 다른 객체다. \`user.address.city\`는 왼쪽부터 차례로 읽으므로, 먼저 \`user.address\`로 \`{ city: "부산" }\`을 얻고 그 객체의 \`city\`를 읽는다.

속성에 값을 대입하면 속성이 바뀌거나 추가된다.

\`\`\`js-run
const user = { name: "민지", age: 20 };

user.age = 21;                      // 있는 속성은 값이 바뀐다
user.email = "minji@example.com";   // 없는 속성은 새로 추가된다
console.log(user);

const key = "age";
console.log(user[key]);             // user["age"]와 같다
console.log(user.phone);            // 없는 속성을 읽으면 undefined다
\`\`\`

\`\`\`output
{ name: "민지", age: 21, email: "minji@example.com" }
21
undefined
\`\`\`

읽을 속성의 이름이 변수에 저장되어 있으면 \`user[key]\`처럼 대괄호를 사용한다. \`user.key\`라고 작성하면 변수 \`key\`를 사용하지 않고, 이름이 \`key\`인 속성을 찾는다.

속성의 값으로 함수를 저장할 수도 있다. 객체에 속한 함수를 **메서드(method)**라 하며 \`객체.이름()\`으로 호출한다. 예를 들어 \`const calc = { double: (x) => x * 2 };\`이면 \`calc.double(5)\`는 10이다. \`console.log()\`는 \`console\` 객체의 \`log\` 메서드를 호출하는 코드다. 배열도 객체의 한 종류이므로 \`push\`, \`map\` 같은 메서드가 있다.

### 없을 수도 있는 속성 읽기

없는 속성을 읽으면 \`undefined\`가 나올 뿐 오류는 나지 않는다. 그러나 **\`undefined\`에서 다시 속성을 읽으면** \`TypeError\`가 나고 실행이 멈춘다. \`TypeError\`는 그 값으로 할 수 없는 작업을 했을 때 나는 오류다. 예를 들어 회원 객체 \`guest\`에 \`address\` 속성이 없는데 \`guest.address.city\`를 읽으면 이 오류가 난다.

값이 없을 수도 있으면 점 대신 \`?.\`을 사용한다. 이를 **선택적 연결(optional chaining)**이라 한다. \`?.\` 앞의 값이 \`undefined\`나 \`null\`이면 뒤를 읽지 않고 \`undefined\`를 결과로 한다.

\`\`\`js-run
const guest = { name: "손님" };

console.log(guest.address?.city);
console.log(guest.address?.city ?? "주소 없음");
\`\`\`

\`\`\`output
undefined
주소 없음
\`\`\`

\`guest.address\`가 \`undefined\`이므로 \`city\`를 읽지 않는다. 둘째 줄의 \`??\`는 왼쪽이 \`undefined\`나 \`null\`일 때 오른쪽 값을 사용하는 연산자다.

### 객체를 다루는 짧은 문법

자주 쓰는 문법 네 가지를 한 코드에서 확인한다. 코드 아래에 하나씩 풀이한다.

\`\`\`js-run
const user = { name: "민지", age: 20 };

const { name, age } = user;           // ① 구조 분해
console.log(name, age);

const city = "부산";
const profile = { name, city };       // ② 속성 이름만 작성하기
console.log(profile);

const older = { ...user, age: 30 };   // ③ 전개 구문
console.log(older);

console.log(Object.entries(user));    // ④ 이름과 값의 배열
\`\`\`

\`\`\`output
민지 20
{ name: "민지", city: "부산" }
{ name: "민지", age: 30 }
[["name", "민지"], ["age", 20]]
\`\`\`

1. **구조 분해(destructuring)**는 속성의 값을 읽어 같은 이름의 변수에 저장하는 문법이다. ①은 \`const name = user.name;\`과 \`const age = user.age;\`를 한 줄로 작성한 것이다. 배열은 대괄호를 쓴다. \`const [first, second] = [10, 20];\`이면 \`first\`는 10, \`second\`는 20이다.
2. 속성의 이름이 값을 저장한 변수의 이름과 같으면 한 번만 작성할 수 있다. ②는 \`{ name: name, city: city }\`와 같다.
3. **전개 구문(spread syntax)**은 \`...\`으로 배열의 원소나 객체의 속성을 하나씩 펼쳐 넣는 문법이다. ③은 \`user\`의 속성을 새 객체에 모두 복사한 뒤 \`age\`를 30으로 지정한다. 이름이 같은 속성이 두 번 나오면 **뒤에 작성한 값**이 남는다. 순서를 바꾼 \`{ age: 30, ...user }\`에서는 \`age\`가 20이다.
4. \`Object.entries(user)\`는 속성마다 \`[이름, 값]\` 배열을 만들고, 이를 모은 배열을 반환한다. \`for (const [key, value] of Object.entries(user))\`로 작성하면 모든 속성의 이름과 값을 차례로 처리할 수 있다.

### 변수에는 객체의 참조가 저장된다

수와 문자열은 대입하면 값이 복사된다. \`let x = 1; let y = x; y = 5;\`를 실행해도 \`x\`는 1이다. 객체와 배열은 다르게 동작한다.

객체를 만들면 객체는 메모리에 저장된다. 메모리는 실행 중인 프로그램이 값을 저장하는 공간이다. **참조(reference)**는 객체나 배열이 메모리의 어디에 있는지를 나타내는 값이다. 변수에는 객체 자체가 아니라 참조가 저장되므로, 대입하면 참조만 복사된다. 그 결과 두 변수가 **같은 객체**를 가리킨다.

\`\`\`js-run
const a = { count: 1 };
const b = a;                    // 참조만 복사한다. 객체는 하나다
b.count = 99;
console.log(a.count);

const c = { count: 99 };        // 중괄호로 새 객체를 만든다
console.log(a === b, a === c);
\`\`\`

\`\`\`output
99
true false
\`\`\`

문장을 하나씩 실행할 때의 상태는 다음과 같다.

| 실행한 문장 | 객체의 수 | \`a.count\` | \`b.count\` |
| --- | --- | --- | --- |
| \`const a = { count: 1 };\` | 1개 | 1 | 아직 없음 |
| \`const b = a;\` | 1개 | 1 | 1 |
| \`b.count = 99;\` | 1개 | 99 | 99 |

\`b.count = 99\`는 하나뿐인 객체의 속성을 바꾼다. 그래서 \`a\`로 읽어도 99다. 객체에 \`===\`를 쓰면 내용이 아니라 **두 참조가 같은 객체를 가리키는지** 비교한다. \`a\`와 \`c\`는 내용이 같아도 서로 다른 객체이므로 \`false\`다.

함수에 객체를 전달할 때도 참조가 복사되어 매개변수에 저장된다. 함수 안에서 그 객체의 속성을 바꾸면 함수를 호출한 쪽의 객체도 바뀐다. 같은 객체이기 때문이다.

### 얕은 복사와 깊은 복사

원본을 남겨 두려면 참조가 아니라 객체를 복사해야 한다. \`{ ...a }\`는 새 객체를 만들고 \`a\`의 속성 값을 하나씩 복사한다. 그런데 속성의 값이 배열이나 객체이면 그 값은 참조이므로, 참조만 복사된다.

\`\`\`js-run
const a = { name: "가", tags: ["JS"] };
const b = { ...a };

b.name = "나";
b.tags.push("CSS");
console.log(a.name, a.tags.length);
\`\`\`

\`\`\`output
가 2
\`\`\`

\`a\`와 \`b\`는 다른 객체이므로 \`b.name\`을 바꿔도 \`a.name\`은 \`"가"\`다. 그러나 \`a.tags\`와 \`b.tags\`는 같은 배열을 가리킨다. \`b.tags\`에 추가한 \`"CSS"\`가 \`a.tags\`에도 들어 있어 원소가 2개다.

- **얕은 복사(shallow copy)**: 객체에 직접 속한 속성(첫 단계의 속성)의 값만 새 객체에 복사하는 것이다. 그 값이 객체나 배열이면 참조만 복사된다. \`{ ...a }\`가 얕은 복사다.
- **깊은 복사(deep copy)**: 안에 든 객체와 배열까지 모두 새로 만들어 복사하는 것이다. 브라우저가 제공하는 함수 \`structuredClone(a)\`를 사용한다. 단, 함수가 들어 있는 객체를 전달하면 오류가 난다.

본문 아래의 실험에서 \`a\`, \`{ ...a }\`, \`structuredClone(a)\`의 차이를 단계별로 비교한다.

### 원본을 바꾸지 않고 새 값 만들기

화면을 다루는 코드에서는 원본의 속성을 직접 바꾸지 않고, **바뀐 부분만 새로 만든 객체**를 사용하는 일이 많다. 이전 객체가 그대로 남아 있어야 실행 취소를 할 수 있다. 또 내용을 바꿀 때마다 새 객체를 만들면, 이전 참조와 새 참조를 \`===\`로 비교하기만 해도 내용이 바뀌었는지 알 수 있다.

아래 코드는 게시글 \`post\`에서 제목, 태그, 작성자의 팀을 각각 바꾼 새 객체 세 개를 만든다. 원본의 값이 그대로인지 확인한다.

\`\`\`js-run
const post = { title: "참조", tags: ["JS"], author: { name: "민지", team: "웹" } };

const renamed = { ...post, title: "참조와 복사" };
const tagged = { ...post, tags: [...post.tags, "기초"] };
const moved = { ...post, author: { ...post.author, team: "앱" } };

console.log(post.title, post.tags.length, post.author.team);
console.log(renamed.title, tagged.tags.length, moved.author.team, moved.author.name);
console.log(renamed.tags === post.tags);
\`\`\`

\`\`\`output
참조 1 웹
참조와 복사 2 앱 민지
true
\`\`\`

- \`renamed\`는 첫 단계의 \`title\`만 바꾸므로 한 번만 펼친다.
- \`tagged\`의 \`[...post.tags, "기초"]\`는 기존 태그를 펼쳐 넣고 \`"기초"\`를 추가한 새 배열이다. \`push\`를 쓰면 원본의 배열이 바뀐다.
- \`moved\`는 \`author\` 안의 \`team\`을 바꾼다. 그래서 \`post\`와 \`post.author\`를 각각 펼쳐 **두 단계의 객체를 모두 새로 만든다**.
- 마지막 줄의 \`true\`는 바꾸지 않은 \`tags\`를 원본과 함께 사용한다는 뜻이다. 이 배열을 바꾸지 않는 한 문제가 없다.

배열에 든 객체 하나만 바꿀 때는 \`map\`을 사용한다. 아래 코드는 \`id\`가 2인 할 일만 완료로 바꾼다.

\`\`\`js-run
const todos = [
  { id: 1, text: "빨래", done: false },
  { id: 2, text: "청소", done: false },
];

const next = todos.map((t) => (t.id === 2 ? { ...t, done: true } : t));
console.log(next[1].done, todos[1].done);
\`\`\`

\`\`\`output
true false
\`\`\`

\`map\`은 원소를 하나씩 \`t\`에 전달한다. \`조건 ? 값1 : 값2\`는 조건이 참이면 값1, 거짓이면 값2가 되는 식이다. 따라서 \`id\`가 2이면 \`done\`을 바꾼 새 객체를, 아니면 원래 객체 \`t\`를 새 배열에 저장한다.

:::warn 흔한 오해: const로 선언한 객체는 바뀌지 않는다
\`const\`는 변수에 **다른 값을 다시 대입하는 것**만 막는다. \`const user\`로 선언해도 \`user.age = 21\`처럼 속성을 바꿀 수 있다. 속성을 바꾸지 못하게 하려면 \`Object.freeze(user)\`를 호출한다. 이때도 첫 단계의 속성만 고정되며, 안에 든 객체의 속성은 바꿀 수 있다.
:::
`,
  experiment: {
    title: "사본을 바꾸면 원본도 바뀌는가",
    diagram: "web-reference-copy",
    instructions: md`
1. \`a\`를 선택한 상태에서 **다음 단계**를 끝까지 누릅니다. 화살표가 가리키는 객체가 모두 몇 개인지 셉니다.
2. \`{ ...a }\`를 선택합니다. 실행하기 전에, \`name\`과 \`tags\` 가운데 원본 \`a\`에서도 바뀔 것이 무엇인지 예상합니다. 그다음 **다음 단계**를 끝까지 눌러 확인합니다.
3. \`structuredClone(a)\`를 선택하고 끝까지 실행합니다. \`tags\`의 화살표가 2번과 어떻게 다른지 비교합니다.
`,
    expected: md`
- \`a\`: 참조만 복사하므로 객체가 하나뿐이다. \`name\`과 \`tags\`의 변경이 모두 원본 \`a\`에서도 나타난다.
- \`{ ...a }\`: 새 객체를 만들므로 \`name\`은 원본에서 바뀌지 않는다. \`tags\`는 배열의 참조만 복사되어 같은 배열을 가리킨다. 그래서 \`push\`로 추가한 값이 원본에도 들어 있다.
- \`structuredClone(a)\`: 배열까지 새로 만들므로 원본 \`a\`는 전혀 바뀌지 않는다.
`,
  },
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "다음 코드를 실행하면 한 줄이 출력됩니다. 그 줄을 입력하십시오. `length`는 배열에 든 원소의 개수이며, 값 세 개는 공백으로 구분되어 출력됩니다.",
      code: js`
const first = { size: 10, colors: ["빨강"] };
const second = { ...first, size: 20 };
second.colors.push("파랑");
second.size = 30;
console.log(first.size, first.colors.length, second.size);
`,
      expected: "10 2 30",
      explanation: "`{ ...first, size: 20 }`은 새 객체를 만드는 얕은 복사다. `size`의 값은 수이므로 두 객체에 따로 저장된다. `second.size`를 30으로 바꿔도 `first.size`는 10이다. `colors`의 값은 배열의 참조이므로 두 객체가 같은 배열을 가리킨다. `second.colors`에 추가한 `\"파랑\"`이 `first.colors`에도 들어 있어 원소가 2개다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "프로필 편집 창의 코드가 `const draft = profile;`로 시작한다. 입력한 내용은 `draft`의 속성에 저장하고, 사용자가 '취소'를 누르면 `draft`를 더 사용하지 않고 `profile`을 다시 표시한다. 그런데 이름을 고치고 취소해도 고친 이름이 표시된다. 그 이유를 설명하라. 그리고 `profile`이 `{ name, links: [...] }` 모양이고 편집 창에서 `links`도 고칠 수 있을 때, 알맞은 복사 방법과 그 이유를 쓰라.",
      answer: md`
\`const draft = profile;\`은 객체가 아니라 참조를 복사한다. \`draft\`와 \`profile\`은 같은 객체를 가리키므로 \`draft.name\`을 바꾸면 하나뿐인 객체의 속성이 바뀐다. 취소한 뒤 \`draft\`를 사용하지 않아도 이미 바뀐 속성은 원래 값으로 돌아가지 않는다.

\`{ ...profile }\`로 복사하면 \`name\`은 따로 저장된다. 그러나 얕은 복사이므로 \`links\`는 여전히 같은 배열을 가리킨다. 편집 창에서 링크를 추가하거나 삭제하면 원본도 바뀐다.

따라서 안쪽 배열까지 새로 만들어야 한다. \`structuredClone(profile)\`로 깊은 복사를 한다. 링크가 문자열이면 \`{ ...profile, links: [...profile.links] }\`로 배열만 새로 만들어도 된다.
`,
      keyPoints: [
        "`draft`와 `profile`이 같은 객체를 가리킨다고 설명했다.",
        "얕은 복사를 하면 `links`가 여전히 같은 배열을 가리킨다고 설명했다.",
        "`structuredClone`을 사용하거나 안쪽 배열까지 새로 만드는 방법을 제시했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const p = { x: 1 }; const q = { x: 1 };`을 실행했다. `p === q`의 결과는?",
      choices: [
        "`true`. 내용이 같다.",
        "`false`. 서로 다른 객체다.",
        "`TypeError`. 객체는 비교할 수 없다.",
        "`undefined`. 객체를 비교한 결과는 정해지지 않는다.",
      ],
      answer: 1,
      explanation: "객체에 `===`를 쓰면 두 변수가 같은 객체를 가리키는지 비교한다. 중괄호를 두 번 작성했으므로 객체가 두 개 만들어졌고, 결과는 `false`다. 내용이 같은지는 비교하지 않는다. 내용을 비교하려면 `p.x === q.x`처럼 속성을 하나씩 비교한다. 객체에 `===`를 써도 오류는 나지 않으며, 결과는 언제나 `true` 또는 `false`다.",
    },
    {
      key: "c2",
      question: "`user.address.city`를 읽는 줄에서 `Cannot read properties of undefined (reading 'city')`라는 오류가 났다. `undefined`인 것은?",
      choices: ["`user`", "`user.address.city`", "`city`", "`user.address`"],
      answer: 3,
      explanation: "오류 문장은 \"`undefined`에서 `city` 속성을 읽을 수 없다\"는 뜻이다. `city`는 바로 앞의 `user.address`에서 읽으므로 `user.address`가 `undefined`다. `user`가 `undefined`였다면 그다음에 읽는 이름이 나와 `(reading 'address')`라고 표시된다. `user.address.city`의 값이 `undefined`인 것만으로는 오류가 나지 않는다. `city`는 읽으려는 속성의 이름이다.",
    },
    {
      key: "c3",
      question: "`prev`는 `{ count: 1, name: \"가\" }`이다. `const next = { count: 5, ...prev };`를 실행한 뒤 `next.count`는?",
      choices: ["`1`", "`5`", "`6`", "`undefined`"],
      answer: 0,
      explanation: "이름이 같은 속성이 두 번 나오면 뒤에 작성한 값이 남는다. 먼저 `count`가 5로 정해지고, 뒤에서 `prev`를 펼치면서 1로 바뀐다. 두 값을 더하지는 않으므로 6이 아니다. `count`를 5로 바꾸려면 `{ ...prev, count: 5 }`로 순서를 바꾼다.",
    },
    {
      key: "c4",
      question: "`function add(cart) { cart.items.push(\"컵\"); return cart; }`를 정의했다. `mine`은 `items`가 빈 배열인 객체다. `add(mine);`을 실행한 뒤 `mine.items`는?",
      choices: [
        "비어 있다. 함수에는 객체의 사본이 전달된다.",
        "\"컵\"이 들어 있다. `cart`와 `mine`은 같은 객체를 가리킨다.",
        "`undefined`다. 객체가 함수로 옮겨져 `mine`에는 남지 않는다.",
        "비어 있다. 반환값을 `mine`에 대입해야 바뀐다.",
      ],
      answer: 1,
      explanation: "함수에 객체를 전달하면 참조가 복사되어 매개변수에 저장된다. `cart`와 `mine`은 같은 객체를 가리키므로, `push`로 추가한 \"컵\"이 `mine.items`에도 들어 있다. 객체가 복사되거나 옮겨지는 것이 아니며, 반환값을 대입하지 않아도 이미 바뀌어 있다. 원본을 바꾸지 않으려면 `return { ...cart, items: [...cart.items, \"컵\"] };`으로 새 객체를 반환한다.",
    },
    {
      key: "c5",
      question: "`state`는 `{ user: { name: \"가\", age: 1 }, theme: \"dark\" }`이다. 원본을 바꾸지 않고 `age`만 2로 바꾼 새 객체를 만드는 코드는?",
      choices: [
        "`{ ...state, age: 2 }`",
        "`{ ...state, user: { age: 2 } }`",
        "`{ ...state, user: { ...state.user, age: 2 } }`",
        "`state.user.age = 2`",
      ],
      answer: 2,
      explanation: "`age`는 `state` 안의 `user` 안에 있다. 그래서 `state`와 `state.user`를 각각 펼쳐 두 단계의 객체를 모두 새로 만들어야 한다. `{ ...state, age: 2 }`는 `user` 안이 아니라 바깥쪽에 `age` 속성을 새로 추가한다. `{ ...state, user: { age: 2 } }`는 `user`를 펼치지 않아 `name`이 사라진다. `state.user.age = 2`는 새 객체를 만들지 않고 원본을 바꾼다.",
    },
  ],
  references: [
    { title: "MDN · 객체로 작업하기", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Working_with_objects", note: "객체를 만들고 속성을 다루는 문법" },
    { title: "MDN · 옵셔널 체이닝", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Optional_chaining", note: "`?.`을 사용하는 규칙과 예" },
    { title: "MDN · Window: structuredClone() (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone", note: "깊은 복사를 할 수 있는 값과 할 수 없는 값(영문)" },
  ],
});
