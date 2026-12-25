import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-destructuring-spread";

export default defineLesson({
  id: "js-destructuring-spread",
  title: "구조 분해와 전개",
  tier: "core",
  requires: ["js-objects-references"],
  goal: "겹친 객체와 배열에서 기본값을 두고 필요한 값만 꺼내며, 원본을 바꾸지 않고 설정을 합치고 뺀다.",
  why: "서버의 응답에서 값을 꺼낼 때마다 `response.user.address.city`를 길게 적고, 빠진 값마다 if를 쓰면 정작 하려는 일이 보이지 않는다.",
  body: md`
### 이름을 바꾸고 기본값을 두며 꺼내기

[[lesson:js-objects-references]]에서 \`const { name, age } = user\`로 속성을 꺼냈다. 같은 자리에서 이름을 바꾸고, 기본값을 두고, 안쪽 객체까지 꺼낼 수 있다.

\`\`\`js-run
const user = { name: "하나", address: { city: "부산" }, tags: ["새 회원", "학생", "부산"] };

const {
  name: userName,                 // name을 userName이라는 변수로 받는다
  level = 1,                      // 없으면 1
  address: { city },              // 안쪽의 city만 받는다. address라는 변수는 생기지 않는다
  tags: [firstTag, ...otherTags], // 첫 항목과 나머지
} = user;

console.log(userName, level, city);
console.log(firstTag, otherTags);
\`\`\`

\`\`\`output
하나 1 부산
새 회원 ["학생", "부산"]
\`\`\`

콜론의 왼쪽은 **꺼낼 속성의 이름**, 오른쪽은 **받을 변수**다. 객체를 만들 때의 콜론과 방향이 반대로 보이므로 주의한다.

### 기본값은 undefined일 때만 쓰인다

속성이 없거나 값이 \`undefined\`이면 기본값을 쓴다. \`null\`, \`0\`, \`""\`은 이미 값이 있는 것으로 본다.

| 받은 객체 | \`const { count = 10 } = 객체\` | \`객체.count ?? 10\` | \`객체.count \|\| 10\` |
| --- | --- | --- | --- |
| \`{}\` | 10 | 10 | 10 |
| \`{ count: null }\` | **null** | 10 | 10 |
| \`{ count: 0 }\` | 0 | 0 | **10** |

서버는 빈 값을 \`null\`로 보내는 경우가 많다. 안쪽 객체가 \`null\`이면 기본값이 쓰이지 않아 오류가 난다.

\`\`\`js-run
const response = { address: null };

try {
  const { address: { city } = {} } = response;     // null이라 = {}를 쓰지 않는다
  console.log(city);
} catch (error) {
  console.log(error.name);
}

const { city = "지역 없음" } = response.address ?? {};
console.log(city);
\`\`\`

\`\`\`output
TypeError
지역 없음
\`\`\`

\`??\`로 먼저 빈 객체로 바꾸고 꺼내면 \`null\`과 \`undefined\`를 모두 처리한다.

### 함수의 인자를 객체로 받기

인자가 셋을 넘거나 생략할 수 있는 값이 많으면 객체 하나로 받는다. 부르는 쪽에서 값의 뜻이 보이고 순서를 외우지 않아도 된다.

\`\`\`js-run
function openDialog({ title = "알림", width = 320, closable = true } = {}) {
  return \`\${title} / \${width} / \${closable}\`;
}

console.log(openDialog({ width: 480 }));
console.log(openDialog());
\`\`\`

\`\`\`output
알림 / 480 / true
알림 / 320 / true
\`\`\`

끝의 \`= {}\`가 없으면 \`openDialog()\`가 \`undefined\`에서 값을 꺼내려다 \`TypeError\`로 멈춘다.

### 합치기: 뒤에 적은 것이 이긴다

전개로 객체를 합치면 같은 이름은 **나중에 적은 값**으로 바뀐다. 기본 설정을 앞에, 사용자의 설정을 뒤에 둔다.

\`\`\`js-run
const base = { theme: "light", size: 16, notify: { email: true, sms: false } };
const patch = { size: 20, notify: { sms: true } };

console.log({ ...base, ...patch });
console.log({ ...base, ...patch, notify: { ...base.notify, ...patch.notify } });
\`\`\`

\`\`\`output
{ theme: "light", size: 20, notify: { sms: true } }
{ theme: "light", size: 20, notify: { email: true, sms: true } }
\`\`\`

첫째 결과에서는 \`email\`이 사라졌다. 전개는 **한 겹만** 합치므로 \`notify\`가 통째로 바뀐다. 안쪽도 합치려면 안쪽을 따로 편다. \`base\`는 두 번 모두 그대로다.

뒤에 적은 값이 \`undefined\`여도 앞의 값을 덮는다. \`{ ...{ size: 16 }, ...{ size: undefined } }\`의 \`size\`는 \`undefined\`다. 반면 \`...null\`과 \`...undefined\`는 객체 안에서 아무것도 하지 않는다.

### 빼기, 바꾸기, 채우기

나머지(\`...rest\`)로 받으면 특정한 속성을 뺀 새 객체가 된다.

\`\`\`js-run
const account = { id: 7, name: "하나", password: "비밀" };
const { password, ...publicInfo } = account;
console.log(publicInfo);

let [left, right] = ["가", "나"];
[left, right] = [right, left];          // 두 변수를 맞바꾼다
console.log(left, right);

const options = { retry: 0 };
options.retry ??= 3;                    // null이나 undefined일 때만 넣는다
options.timeout ??= 5000;
console.log(options);
\`\`\`

\`\`\`output
{ id: 7, name: "하나" }
나 가
{ retry: 0, timeout: 5000 }
\`\`\`

이름이 변수에 들어 있으면 대괄호를 쓴다: \`const { [key]: removed, ...others } = object;\`

:::warn 흔한 오해: 화면에 보내기 전에 구조 분해로 password를 빼면 안전하다
브라우저가 이미 받은 응답에는 \`password\`가 들어 있어 개발자 도구에서 볼 수 있다. 비밀 값은 **서버에서** 빼고 보내야 한다. 화면의 코드는 필요한 값을 고르는 일만 한다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "출력되는 한 줄을 적으십시오.",
      code: js`
const { a = 1, b = 2, ...rest } = { a: 0, b: undefined, c: 3, d: 4 };
const [x, , y = 9] = [5, 6];

console.log(a, b, Object.keys(rest).length, x, y);
`,
      expected: "0 2 2 5 9",
      explanation: "0은 값이 있으므로 기본값을 쓰지 않고, `undefined`인 `b`는 2가 된다. `rest`에는 `c`와 `d`가 남는다. 배열에서 빈 자리는 6을 건너뛰고, 셋째 항목이 없어 `y`는 9다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`const next = { ...settings, ...patch };`로 설정을 바꿨더니, 알림 방법 하나만 바꿔도 다른 알림 설정이 모두 사라진다. `settings.notify`와 `patch.notify`가 객체일 때 까닭과 고친 코드를 쓰라.",
      answer: md`
전개는 바깥의 속성만 하나씩 옮긴다. \`notify\`라는 이름이 양쪽에 있으므로 \`patch.notify\` 객체가 \`settings.notify\`를 통째로 대신한다.

\`\`\`js
const next = {
  ...settings,
  ...patch,
  notify: { ...settings.notify, ...patch.notify },
};
\`\`\`

안쪽을 합친 \`notify\`를 마지막에 적어야 앞의 값을 덮는다. \`patch.notify\`가 없어도 \`...undefined\`는 아무것도 하지 않으므로 오류가 나지 않는다.
`,
      keyPoints: [
        "전개가 한 겹만 합친다고 썼다.",
        "안쪽 객체를 따로 펴서 합쳤다.",
        "합친 `notify`를 전개보다 뒤에 두었다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`const { title: heading } = post;`를 실행하면 생기는 변수는?",
      choices: ["`title`", "`title`과 `heading`", "`heading`", "`post.heading`"],
      answer: 2,
      explanation: "콜론의 왼쪽은 꺼낼 속성, 오른쪽은 받을 변수다. `title`이라는 변수는 생기지 않으므로 쓰면 `ReferenceError`가 난다.",
    },
    {
      key: "c2",
      question: "`const { page = 1 } = { page: null };`을 실행한 뒤 `page`의 값은?",
      choices: ["`null`", "`1`", "`undefined`", "`0`"],
      answer: 0,
      explanation: "기본값은 `undefined`일 때만 쓰인다. `null`도 1로 바꾸려면 `const page = query.page ?? 1`로 쓴다.",
    },
    {
      key: "c3",
      question: "`function draw({ color = \"black\" }) { … }`를 `draw()`로 불렀다. 결과는?",
      choices: [
        "`color`가 `\"black\"`인 채로 실행된다.",
        "`color`가 `undefined`인 채로 실행된다.",
        "아무 일도 하지 않고 넘어간다.",
        "`undefined`에서 값을 꺼낼 수 없어 `TypeError`가 난다.",
      ],
      answer: 3,
      explanation: "인자가 없으면 `undefined`를 구조 분해하게 된다. 속성의 기본값은 객체가 있을 때의 이야기다. `{ color = \"black\" } = {}`로 인자 자체의 기본값을 함께 둔다.",
    },
    {
      key: "c4",
      question: "`{ ...{ size: 16, bold: true }, ...{ size: undefined } }`의 결과는?",
      choices: [
        "`{ size: 16, bold: true }`",
        "`{ size: undefined, bold: true }`",
        "`{ bold: true }`",
        "`{ size: undefined }`",
      ],
      answer: 1,
      explanation: "전개는 값이 `undefined`인 속성도 옮기므로 앞의 16을 덮는다. 구조 분해의 기본값과 달리 `undefined`를 건너뛰지 않는다. `bold`는 뒤에 없으므로 남는다.",
    },
    {
      key: "c5",
      question: "`user`에서 `token`만 뺀 새 객체를 만들고 원본은 그대로 두는 코드는?",
      choices: [
        "`delete user.token;`",
        "`const rest = { ...user, token };`",
        "`const { token, ...rest } = user;`",
        "`user.token = null;`",
      ],
      answer: 2,
      explanation: "`token`을 따로 꺼내면 나머지가 `rest`에 새 객체로 모인다. `delete`와 대입은 원본을 바꾸고, 전개 뒤에 `token`을 적으면 빠지지 않고 다시 들어간다.",
    },
  ],
  references: [
    { title: "MDN · 구조 분해 할당", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Destructuring_assignment", note: "겹친 구조와 기본값의 규칙" },
    { title: "MDN · 전개 구문", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Spread_syntax", note: "배열, 객체, 함수 호출에서 펴기" },
    { title: "MDN · 널 병합 할당", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing_assignment", note: "`??=`의 동작 (영문)" },
  ],
});
