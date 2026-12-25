import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/js-destructuring-spread";

export default defineLesson({
  id: "js-destructuring-spread",
  title: "구조 분해와 전개",
  tier: "core",
  requires: ["js-objects-references"],
  goal: "객체와 배열에서 필요한 값을 기본값과 함께 변수에 대입하고, 원본을 바꾸지 않으면서 객체를 합치거나 일부 속성을 제외한 새 객체를 만든다.",
  why: "회원 정보를 화면에 표시하려면 이름, 지역, 관심 분야처럼 여러 값을 객체에서 읽어야 한다. 값마다 `response.user.address.city`처럼 긴 식을 쓰고, 값이 없는 경우를 `if`로 하나씩 확인하면 코드가 길어진다. 이 레슨의 문법을 쓰면 필요한 값을 한 문장으로 읽고, 빠진 값도 함께 채울 수 있다.",
  body: md`
### 객체와 배열의 값을 여러 변수에 대입하기

객체의 값을 여러 개 쓰려면 \`const name = user.name;\`, \`const age = user.age;\`처럼 비슷한 문장을 반복해야 한다. **구조 분해(destructuring)**는 배열이나 객체의 값을 여러 변수에 나누어 대입하는 문법이다. [[lesson:js-objects-references]]에서 쓴 \`const { name, age } = user;\`는 위의 두 문장과 같은 일을 한 번에 한다.

객체는 중괄호를 쓰고 속성의 **이름**으로 값을 찾는다. 배열은 대괄호를 쓰고 원소의 **순서**대로 대입한다.

- \`const [first, second] = ["가", "나"];\`를 실행하면 \`first\`는 \`"가"\`, \`second\`는 \`"나"\`다.
- \`const [x, , z] = [1, 2, 3];\`처럼 쉼표 사이를 비우면 그 순서의 원소를 건너뛴다. \`x\`는 1, \`z\`는 3이다.

구조 분해에는 다음 표기를 함께 쓸 수 있다. 표에 나오는 **기본값(default value)**은 대입할 값이 없을 때 대신 쓰는 값이다.

| 표기 | 하는 일 |
| --- | --- |
| \`{ name: userName }\` | 속성 \`name\`의 값을 변수 \`userName\`에 대입한다 |
| \`{ level = 1 }\` | 속성 \`level\`의 값을 변수 \`level\`에 대입한다. 속성이 없으면 기본값 1을 쓴다 |
| \`{ address: { city } }\` | 속성 \`address\`에 저장된 객체에서 \`city\`의 값을 변수 \`city\`에 대입한다 |
| \`[first, ...others]\` | 첫 원소는 \`first\`에, 남은 원소는 모두 배열 \`others\`에 대입한다 |

다음 코드는 네 표기를 한 문장에서 모두 쓴다. 각 변수에 어떤 값이 대입되는지 확인한다.

\`\`\`js-run
const user = { name: "하나", address: { city: "부산" }, tags: ["새 회원", "학생", "부산"] };

const {
  name: userName,                 // user.name을 변수 userName에 대입
  level = 1,                      // user.level이 없으므로 1을 대입
  address: { city },              // user.address.city를 변수 city에 대입
  tags: [firstTag, ...otherTags], // 첫 원소와 나머지 원소를 나누어 대입
} = user;

console.log(userName, level, city);
console.log(firstTag, otherTags);
\`\`\`

\`\`\`output
하나 1 부산
새 회원 ["학생", "부산"]
\`\`\`

\`user\`에는 \`level\`이 없으므로 \`level\`은 기본값 1이다. \`address: { city }\`는 변수 \`city\`만 선언하고, \`address\`라는 변수는 선언하지 않는다. \`tags\`의 첫 원소 \`"새 회원"\`은 \`firstTag\`에, 나머지 두 원소는 배열 \`otherTags\`에 저장되었다.

콜론의 왼쪽은 **읽을 속성의 이름**이고, 오른쪽은 **값을 저장할 변수의 이름**이다. 객체를 만드는 \`{ name: "하나" }\`에서는 콜론의 오른쪽이 값이므로 구분해야 한다.

### 기본값은 undefined일 때만 쓰인다

구조 분해의 기본값은 속성이 없거나 값이 \`undefined\`일 때만 쓰인다. \`null\`, \`0\`, 빈 문자열 \`""\`은 이미 값이 있는 것으로 취급한다.

값이 없을 때 대신 쓸 값은 연산자 \`??\`와 \`||\`로도 정할 수 있다. \`a ?? b\`는 \`a\`가 \`null\`이나 \`undefined\`이면 \`b\`가 된다. \`a || b\`는 \`a\`가 0이나 빈 문자열처럼 거짓으로 취급되는 값이면 \`b\`가 된다. 다음 표에서 세 방법의 결과를 비교한다.

| 객체 | \`const { count = 10 } = 객체\` | \`객체.count ?? 10\` | \`객체.count \|\| 10\` |
| --- | --- | --- | --- |
| \`{}\` | 10 | 10 | 10 |
| \`{ count: null }\` | **null** | 10 | 10 |
| \`{ count: 0 }\` | 0 | 0 | **10** |

\`null\`이 10으로 바뀌지 않는 것은 구조 분해의 기본값뿐이다. 0이 10으로 바뀌는 것은 \`||\`뿐이다. 0도 올바른 값인 경우에는 \`||\`를 쓰지 않는다.

요청을 받아 데이터를 보내는 서버는 값이 없다는 뜻으로 \`null\`을 보내는 경우가 많다. 안쪽 객체가 \`null\`이면 구조 분해를 하다가 오류가 발생한다. 다음 코드는 \`address\`가 \`null\`일 때 두 방법의 결과를 비교한다. 첫 방법의 \`address: { city } = {}\`는 \`address\`가 없으면 빈 객체 \`{}\`를 대신 쓰고, 그 객체에서 \`city\`를 읽으라는 뜻이다.

\`\`\`js-run
const response = { address: null };

try {
  const { address: { city } = {} } = response;     // null이므로 = {}가 쓰이지 않는다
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

첫 방법에서 \`address\`는 \`undefined\`가 아니라 \`null\`이므로 \`= {}\`가 쓰이지 않는다. \`null\`에서는 속성을 읽을 수 없어 \`TypeError\`가 발생했다. 둘째 방법은 \`response.address ?? {}\`로 \`null\`을 먼저 빈 객체로 바꾼다. 빈 객체에는 \`city\`가 없으므로 기본값 \`"지역 없음"\`이 대입되었다.

\`??\`는 \`null\`과 \`undefined\`를 모두 처리하므로, 어느 쪽인지 알 수 없는 데이터에는 둘째 방법을 쓴다.

### 함수의 인자를 객체로 전달하기

\`openDialog("알림", 320, true)\`라는 호출만 보고는 320과 \`true\`의 뜻을 알 수 없고, 값의 순서도 지켜야 한다. 인자가 셋을 넘거나 생략할 수 있는 값이 많으면 객체 하나로 전달한다. 속성의 이름이 값의 뜻을 나타내고, 순서는 바뀌어도 된다.

함수를 정의할 때 매개변수 자리에 구조 분해를 쓰면, 전달받은 객체의 속성이 바로 변수에 대입된다. 다음 함수는 대화 상자의 제목 \`title\`, 너비 \`width\`, 닫을 수 있는지를 나타내는 \`closable\`을 전달받는다. 생략한 값에 기본값이 쓰이는지 확인한다.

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

첫 호출은 \`width\`만 전달했으므로 \`title\`과 \`closable\`은 기본값이다. 둘째 호출은 인자를 생략했으므로 매개변수의 값이 \`undefined\`다. 이때 끝에 있는 \`= {}\`에 따라 빈 객체를 대신 구조 분해하므로 세 값이 모두 기본값이 된다. \`= {}\`가 없으면 \`undefined\`에서 속성을 읽으려다 \`TypeError\`가 발생한다.

### 객체 합치기

설정의 일부만 바꿀 때는 기본 설정과 바꿀 설정을 합친 새 객체를 만든다. 이때 전개 구문을 쓴다. **전개 구문(spread syntax)**은 \`...\`으로 배열이나 객체의 값을 하나씩 펼쳐 넣는 문법이다. 예를 들어 \`[...[1, 2], 3]\`은 \`[1, 2, 3]\`이 된다.

\`{ ...a, ...b }\`는 \`a\`의 속성을 모두 넣은 다음 \`b\`의 속성을 모두 넣은 새 객체다. 이름이 같은 속성은 **나중에 쓴 값**으로 바뀐다. 그래서 기본 설정을 앞에, 사용자의 설정을 뒤에 쓴다.

다음 코드는 기본 설정 \`base\`에 바꿀 설정 \`patch\`를 두 방법으로 합친다. 알림 설정을 저장한 안쪽 객체 \`notify\`의 결과를 비교한다.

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

첫째 결과에서는 \`notify\`의 \`email\`이 사라졌다. 전개 구문은 **바깥쪽 속성만** 하나씩 복사하므로 \`base.notify\` 객체 전체가 \`patch.notify\` 객체로 바뀌었기 때문이다. 둘째 결과는 두 \`notify\`를 따로 합쳐 맨 뒤에 썼으므로 \`email\`과 \`sms\`가 모두 있다. 두 방법 모두 새 객체를 만들고 \`base\`는 바꾸지 않는다.

값이 없는 속성이나 객체를 합칠 때는 결과가 다르므로 주의한다.

- 나중에 쓴 속성은 값이 \`undefined\`여도 앞의 값을 바꾼다. \`{ ...{ size: 16 }, ...{ size: undefined } }\`의 \`size\`는 \`undefined\`다.
- 객체 안의 \`...null\`과 \`...undefined\`는 아무 속성도 추가하지 않는다. 배열 안에서 쓰면 \`TypeError\`가 발생한다.

### 남은 값 모으기, 맞바꾸기, 빈 값 채우기

\`...\`은 쓰는 위치에 따라 하는 일이 다르다. 새 배열이나 객체를 만들 때는 값을 펼쳐 넣지만, 구조 분해와 매개변수에서는 남은 값을 모은다. 함수의 마지막 매개변수에 \`...\`을 붙인 것을 **나머지 매개변수(rest parameter)**라 하며, 남은 인자를 모두 배열 하나로 전달받는다.

| 쓰는 위치 | 하는 일 | 예 |
| --- | --- | --- |
| 새 배열이나 객체의 안 | 값을 하나씩 펼쳐 넣는다 | \`[...[1, 2], 3]\`은 \`[1, 2, 3]\` |
| 구조 분해의 마지막 | 남은 원소나 속성을 모은다 | \`const [a, ...rest] = [1, 2, 3];\`에서 \`rest\`는 \`[2, 3]\` |
| 함수의 마지막 매개변수 | 남은 인자를 배열로 모은다 | \`function f(a, ...rest) { … }\`를 \`f(1, 2, 3)\`으로 호출하면 \`rest\`는 \`[2, 3]\` |

다음 코드는 구조 분해와 기본값으로 자주 하는 세 가지 작업이다.

- \`const { password, ...publicInfo } = account;\`는 \`password\`를 따로 대입하고 나머지 속성을 새 객체 \`publicInfo\`에 모은다. 따라서 \`publicInfo\`는 \`password\`를 제외한 객체다.
- \`[left, right] = [right, left];\`는 오른쪽의 새 배열에 저장된 두 값을 왼쪽의 두 변수에 순서대로 대입한다. 두 변수의 값이 서로 바뀐다.
- \`options.retry ??= 3;\`은 \`options.retry\`가 \`null\`이나 \`undefined\`일 때만 3을 대입한다.

\`\`\`js-run
const account = { id: 7, name: "하나", password: "비밀" };
const { password, ...publicInfo } = account;
console.log(publicInfo);

let [left, right] = ["가", "나"];
[left, right] = [right, left];          // 두 변수의 값을 맞바꾼다
console.log(left, right);

const options = { retry: 0 };
options.retry ??= 3;                    // 0은 값이 있는 것이므로 그대로다
options.timeout ??= 5000;               // 없는 속성이므로 5000을 대입한다
console.log(options);
\`\`\`

\`\`\`output
{ id: 7, name: "하나" }
나 가
{ retry: 0, timeout: 5000 }
\`\`\`

첫 줄에는 \`password\`가 없다. 원본 \`account\`에는 \`password\`가 그대로 남아 있다. 마지막 줄에서 \`retry\`는 0 그대로이고, 없던 \`timeout\`에만 5000이 대입되었다.

제외할 속성의 이름이 변수에 저장되어 있으면 대괄호를 쓴다. \`key\`의 값이 \`"id"\`일 때 \`const { [key]: removed, ...others } = object;\`는 \`id\` 속성의 값을 \`removed\`에 대입하고, 나머지 속성을 \`others\`에 모은다.

:::warn 흔한 오해: 화면에 표시하기 전에 구조 분해로 password를 제외하면 안전하다
브라우저가 받은 데이터에 \`password\`가 있으면, 화면에 표시하지 않아도 개발자 도구에서 볼 수 있다. 비밀번호 같은 값은 **서버에서** 제외하고 보내야 한다. 브라우저에서 실행되는 코드로는 이미 받은 값을 숨길 수 없다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "기본값과 나머지를 써서 객체와 배열을 구조 분해하는 코드입니다. 출력되는 한 줄을 입력하십시오.",
      code: js`
const { a = 1, b = 2, ...rest } = { a: 0, b: undefined, c: 3, d: 4 };
const [x, , y = 9] = [5, 6];

console.log(a, b, Object.keys(rest).length, x, y);
`,
      expected: "0 2 2 5 9",
      explanation: "`a`의 0은 값이 있는 것이므로 그대로이고, `b`는 `undefined`이므로 기본값 2가 된다. `rest`에는 남은 속성 `c`와 `d`가 모이므로 `Object.keys(rest)`로 구한 이름은 두 개다. `x`는 첫 원소 5이고, 쉼표 사이를 비웠으므로 둘째 원소 6은 건너뛴다. 셋째 원소는 없으므로 `y`는 기본값 9다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "지금의 설정 `settings`에 바꿀 설정 `patch`를 `const next = { ...settings, ...patch };`로 합쳤다. 알림 설정은 안쪽 객체 `notify`에 있다. 알림 방법 하나만 바꿔도 다른 알림 설정이 모두 사라지는 이유를 설명하고, 고친 코드를 쓰라.",
      answer: md`
전개 구문은 바깥쪽 속성만 하나씩 복사한다. \`notify\`는 두 객체에 모두 있으므로, 나중에 쓴 \`patch.notify\` 객체가 \`settings.notify\` 객체를 대신한다. 그래서 \`patch.notify\`에 없는 알림 설정은 결과에 남지 않는다.

\`\`\`js
const next = {
  ...settings,
  ...patch,
  notify: { ...settings.notify, ...patch.notify },
};
\`\`\`

안쪽 객체를 따로 합친 \`notify\`를 맨 뒤에 써야 \`...patch\`로 넣은 \`notify\`를 바꿀 수 있다. \`patch\`에 \`notify\`가 없으면 \`...undefined\`가 된다. 객체 안의 \`...undefined\`는 속성을 추가하지 않으므로 오류가 발생하지 않는다.
`,
      keyPoints: [
        "전개 구문이 바깥쪽 속성만 복사해 안쪽 객체 전체가 바뀐다고 설명했다.",
        "안쪽 객체 `settings.notify`와 `patch.notify`를 전개 구문으로 따로 합쳤다.",
        "합친 `notify`를 `...settings`와 `...patch`보다 뒤에 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "객체 `post`에 속성 `title`이 있다. `const { title: heading } = post;`를 실행하면 선언되는 변수는?",
      choices: ["`title`", "`title`과 `heading`", "`heading`", "`post.heading`"],
      answer: 2,
      explanation: "콜론의 왼쪽은 읽을 속성의 이름, 오른쪽은 값을 저장할 변수의 이름이므로 `heading`만 선언된다. `title`이라는 변수는 선언되지 않아 사용하면 `ReferenceError`가 발생한다. 구조 분해는 `post`를 바꾸지 않으므로 `post.heading`이라는 속성도 생기지 않는다.",
    },
    {
      key: "c2",
      question: "`const { page = 1 } = { page: null };`을 실행한 뒤 `page`의 값은?",
      choices: ["`null`", "`1`", "`undefined`", "`0`"],
      answer: 0,
      explanation: "구조 분해의 기본값은 속성이 없거나 값이 `undefined`일 때만 쓰인다. `null`은 값이 있는 것으로 취급하므로 1로 바뀌지 않고, `undefined`나 0으로 변환되지도 않는다. 객체의 이름이 `query`일 때 `null`도 1로 바꾸려면 `const page = query.page ?? 1;`로 쓴다.",
    },
    {
      key: "c3",
      question: "`function draw({ color = \"black\" }) { … }`로 정의한 함수를 인자 없이 `draw()`로 호출했다. 결과는?",
      choices: [
        "`color`가 기본값 `\"black\"`인 상태로 함수의 코드가 실행된다.",
        "`color`가 `undefined`인 상태로 함수의 코드가 실행된다.",
        "함수의 코드를 실행하지 않고 오류 없이 다음 문장을 실행한다.",
        "`undefined`에서 속성을 읽을 수 없어 `TypeError`가 발생한다.",
      ],
      answer: 3,
      explanation: "인자를 생략하면 매개변수의 값이 `undefined`이고, `undefined`는 구조 분해할 수 없어 `TypeError`가 발생한다. `color = \"black\"`은 전달받은 객체에 `color`가 없을 때 쓰는 기본값이므로, 객체 자체가 없으면 쓰이지 않는다. 오류가 발생하므로 함수의 코드도, 다음 문장도 실행되지 않는다. 매개변수를 `{ color = \"black\" } = {}`로 정의하면 인자가 없을 때 빈 객체를 대신 쓴다.",
    },
    {
      key: "c4",
      question: "`{ ...{ size: 16, bold: true }, ...{ size: undefined } }`로 만든 객체는?",
      choices: [
        "`{ size: 16, bold: true }`",
        "`{ size: undefined, bold: true }`",
        "`{ bold: true }`",
        "`{ size: undefined }`",
      ],
      answer: 1,
      explanation: "전개 구문은 값이 `undefined`인 속성도 복사하므로 나중에 쓴 `undefined`가 앞의 16을 바꾼다. `bold`는 뒤의 객체에 없으므로 `true`가 그대로 남는다. `undefined`일 때 다른 값을 쓰는 것은 구조 분해의 기본값이다. `size`는 값이 `undefined`일 뿐 속성 자체가 없어지지는 않는다.",
    },
    {
      key: "c5",
      question: "객체 `user`를 바꾸지 않고, 속성 `token`만 제외한 새 객체를 만드는 코드는?",
      choices: [
        "`delete user.token;`",
        "`const rest = { ...user, token };`",
        "`const { token, ...rest } = user;`",
        "`user.token = null;`",
      ],
      answer: 2,
      explanation: "`const { token, ...rest } = user;`는 `token`을 따로 대입하고 나머지 속성을 새 객체 `rest`에 모은다. `delete user.token;`은 원본 `user`에서 속성을 지운다. `{ ...user, token }`은 `user`의 속성을 모두 복사하고 `token`을 다시 추가하므로 제외되지 않는다. `user.token = null;`은 원본의 값을 바꾸고 속성은 그대로 남는다.",
    },
  ],
  references: [
    { title: "MDN · 구조 분해 할당", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Destructuring_assignment", note: "중첩된 객체의 구조 분해와 기본값의 규칙" },
    { title: "MDN · 전개 구문", url: "https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Spread_syntax", note: "배열, 객체, 함수 호출에서 값을 펼쳐 넣는 방법" },
    { title: "MDN · 널 병합 할당", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing_assignment", note: "`??=`의 동작 (영문)" },
  ],
});
