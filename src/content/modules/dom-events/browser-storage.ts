import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/browser-storage";

export default defineLesson({
  id: "browser-storage",
  title: "브라우저 저장소",
  tier: "supplement",
  requires: ["events-listeners", "js-errors-debugging"],
  goal: "새로고침한 뒤에도 유지할 값을 `localStorage`에 저장하고, 저장된 값이 없거나 잘못되어도 화면이 열리도록 검사한 뒤에 읽는다.",
  why: "긴 게시글을 쓰다가 실수로 페이지를 새로고침하면 입력한 내용이 모두 사라진다. 입력한 내용을 브라우저에 임시로 저장해 두면 페이지를 다시 열었을 때 이어서 쓸 수 있다. 그러나 이렇게 저장한 값은 비밀이 보장되지 않는다. 로그인 정보까지 같은 방법으로 저장하면 다른 사람에게 유출될 수 있으므로, 저장해도 되는 값과 저장하면 안 되는 값을 구분해야 한다.",
  body: md`
### 변수의 값은 새로고침하면 사라진다

사용자가 화면을 어두운 색으로 바꾸면 코드는 그 선택을 변수에 저장한다. 페이지를 새로고침하면 스크립트가 처음부터 다시 실행되어 변수에는 초깃값이 다시 저장된다. 사용자의 선택은 사라지고 화면은 원래의 밝은 색으로 표시된다.

새로고침한 뒤에도 필요한 값은 \`localStorage\`에 저장한다. **localStorage**는 브라우저에 문자열을 저장해 페이지를 닫은 뒤에도 사용할 수 있게 하는 기능이다. 다음 표는 브라우저가 값을 저장하는 세 가지 방법을 비교한다. 서버는 웹 페이지와 데이터를 보내는 컴퓨터다.

| 저장 방법 | 유지되는 기간 | 서버로 전송되는가 | 용도 |
| --- | --- | --- | --- |
| \`localStorage\` | 지울 때까지 | 전송되지 않는다 | 화면 색, 글꼴 크기, 작성 중인 게시글 |
| \`sessionStorage\` | 탭을 닫을 때까지 | 전송되지 않는다 | 여러 단계로 나뉜 폼의 입력값 |
| 쿠키(cookie) | 정한 날까지 | **요청마다 함께 전송된다** | 로그인 상태. [[lesson:cookies-sessions]]에서 다룬다 |

\`localStorage\`와 \`sessionStorage\`는 출처마다 따로 있다. **출처(origin)**는 주소의 프로토콜, 도메인, 포트를 합한 것이다. 주소 \`https://shop.example:8080/cart\`에서 프로토콜은 \`https\`, 도메인은 \`shop.example\`, 포트는 \`8080\`이다.

세 가지가 모두 같은 페이지는 같은 \`localStorage\`를 쓰고, 하나라도 다르면 서로의 값을 읽을 수 없다. \`sessionStorage\`는 출처가 같아도 탭마다 따로 있다. 저장할 수 있는 크기는 출처마다 보통 5MB 정도다.

### 문자열만 저장된다

\`localStorage\`에는 이름과 값을 짝지어 저장한다. 다음 세 메서드(객체에 속한 함수)를 쓴다.

| 메서드 | 동작 |
| --- | --- |
| \`localStorage.setItem(이름, 값)\` | 값을 문자열로 바꾸어 저장한다. 같은 이름이 있으면 새 값으로 바꾼다 |
| \`localStorage.getItem(이름)\` | 저장된 문자열을 반환한다. 저장된 값이 없으면 \`null\`을 반환한다 |
| \`localStorage.removeItem(이름)\` | 저장된 값을 지운다. 저장된 값이 없으면 아무 일도 하지 않는다 |

다음 코드는 수 30을 저장한 뒤 다시 읽는다. \`typeof\`는 뒤에 쓴 값의 자료형을 문자열로 나타내는 연산자다. 읽은 값의 자료형과, 저장하지 않은 이름을 읽은 결과를 확인한다.

\`\`\`js-run
localStorage.setItem("volume", 30);
const volume = localStorage.getItem("volume");
console.log(volume, typeof volume);
console.log(localStorage.getItem("theme"));   // 저장하지 않은 이름
\`\`\`

\`\`\`output
30 string
null
\`\`\`

첫 줄의 \`string\`은 문자열이라는 뜻이다. \`setItem\`이 수 30을 문자열 \`"30"\`으로 바꾸어 저장했고, \`getItem\`은 그 문자열을 반환했다. 계산에 쓰려면 \`Number(volume)\`으로 다시 수로 바꾼다. 둘째 줄은 \`theme\`에 저장된 값이 없어서 \`null\`이다.

객체와 배열은 JSON 문자열로 바꾸어 저장한다. **JSON(JavaScript object notation)**은 객체와 배열을 문자열로 표현하는 형식이다. \`JSON.stringify(값)\`은 객체나 배열을 JSON 문자열로 바꾸고, \`JSON.parse(문자열)\`은 JSON 문자열을 객체나 배열로 되돌린다. 다음 코드는 객체를 그대로 저장한 결과와 JSON으로 바꾸어 저장한 결과를 비교한다.

\`\`\`js-run
const user = { name: "민지", tags: ["웹", "음악"] };

localStorage.setItem("user", user);                   // 객체를 그대로 저장
console.log(localStorage.getItem("user"));

localStorage.setItem("user", JSON.stringify(user));   // JSON 문자열로 바꾸어 저장
const saved = localStorage.getItem("user");
console.log(saved);
console.log(JSON.parse(saved).tags[0]);               // 객체로 되돌린 뒤 읽기
\`\`\`

\`\`\`output
[object Object]
{"name":"민지","tags":["웹","음악"]}
웹
\`\`\`

첫 줄은 객체를 문자열로 자동 변환한 결과다. 속성이 하나도 남지 않아 원래 객체로 되돌릴 수 없다. 둘째 줄의 JSON 문자열에는 모든 속성이 남아 있다. 셋째 줄은 이 문자열을 객체로 되돌린 뒤 \`tags\`의 첫 원소를 읽은 값이다.

JSON으로 바꿀 때 달라지는 값도 있다. 날짜 객체는 문자열로 바뀌고, 값이 함수나 \`undefined\`인 속성은 빠진다.

### 읽은 값은 검사한 뒤에 쓴다

저장된 값의 모양, 곧 속성의 이름과 자료형이 지금 코드가 쓰는 것과 다를 수 있다. 이전 버전의 코드가 저장했거나, 사용자가 브라우저의 개발자 도구에서 고쳤을 수 있기 때문이다. 그래서 값을 쓰기 전에 세 가지를 검사한다.

1. **값이 있는가.** 없으면 미리 정한 기본값을 쓴다.
2. **JSON으로 읽을 수 있는가.** 읽을 수 없으면 \`JSON.parse\`에서 오류가 발생한다. \`try\`의 코드에서 오류가 발생하면 \`catch\`의 코드가 실행되므로, \`catch\`에서 기본값을 쓴다.
3. **필요한 속성이 있는가.** 모양이 다르면 새 모양으로 바꾸거나 기본값을 쓴다.

다음 \`load\` 함수는 1번과 2번을 검사한다. 이름 \`key\`와 기본값 \`fallback\`을 전달받아, 저장된 값이나 기본값을 반환한다. \`a ?? b\`는 \`a\`가 \`null\`이나 \`undefined\`이면 \`b\`, 아니면 \`a\`가 되는 식이다.

\`\`\`js-run
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

localStorage.setItem("size", "20");
localStorage.setItem("broken", "{ version: 1,");   // 중간에 끊긴 문자열

console.log(load("size", 16), load("none", 16), load("broken", 16));
\`\`\`

\`\`\`output
20 16 16
\`\`\`

- \`size\`에는 \`"20"\`이 저장되어 있어 수 20으로 변환된다.
- \`none\`은 저장된 값이 없다. \`getItem\`이 \`null\`을 반환하고 \`JSON.parse(null)\`의 결과도 \`null\`이므로, \`??\`의 오른쪽 값 16을 반환한다.
- \`broken\`은 JSON 형식이 아니어서 \`JSON.parse\`에서 오류가 발생하고, \`catch\`에서 16을 반환한다.

3번 검사를 쉽게 하려면 \`{ version: 1, title: "여행" }\`처럼 버전 번호를 함께 저장하고, 저장하는 모양을 바꿀 때마다 번호도 바꾼다. 읽은 값 \`saved\`가 지금 코드가 쓰는 모양인지는 \`saved?.version === 1\`로 확인한다. \`?.\`은 왼쪽 값이 \`null\`이나 \`undefined\`일 때 속성을 읽지 않고 \`undefined\`를 결과로 한다.

저장도 실패할 수 있다. 저장 공간이 가득 차면 \`setItem\`에서 \`QuotaExceededError\`라는 오류가 발생한다. 이 오류도 \`try/catch\`로 처리해, 저장하지 못해도 화면은 계속 쓸 수 있게 한다.

### 저장하는 시점

상태(화면에 표시할 내용을 정하는 값)를 바꾸는 코드마다 저장하는 코드를 따로 작성하면 하나를 빠뜨리기 쉽다. **상태를 바꾸고 화면을 고치는 함수 한 곳**에서 저장한다.

\`localStorage\`가 값을 저장하는 동안에는 다음 코드가 실행되지 않고 화면도 바뀌지 않는다. 그래서 문자를 입력할 때마다 큰 데이터를 저장하지 않고, 입력이 잠깐 멈추었을 때 한 번만 저장한다. 이렇게 마지막 입력에서 정한 시간이 지난 뒤 한 번만 실행하는 방법을 **디바운스(debounce)**라 한다. [[lesson:request-control]]에서 다룬다.

같은 사이트를 두 탭에서 열고 한 탭에서 값을 바꾸면, 다른 탭의 \`window\`(페이지 전체를 나타내는 객체)에 \`storage\` 이벤트가 발생한다. 값을 바꾼 탭에는 발생하지 않는다. 이 이벤트에 함수를 등록하면 다른 탭의 화면도 새 값에 맞게 고칠 수 있다.

:::warn 흔한 오해: 내 브라우저에만 있으니 비밀번호를 저장해도 안전하다
같은 페이지에서 실행되는 **모든 스크립트**가 \`localStorage\`를 읽을 수 있다. 공격자의 스크립트가 페이지에서 실행되면 저장된 값을 읽어 외부로 보낼 수 있다. 여러 사람이 쓰는 컴퓨터에서는 다음 사용자도 값을 볼 수 있다. 비밀번호, 주민등록번호, 로그인 토큰(로그인한 사용자임을 증명하는 문자열)은 저장하지 않는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "저장소가 비어 있는 상태에서 다음 코드를 실행합니다. 수와 배열을 저장한 뒤 다시 읽어 출력하는 코드입니다. 출력되는 한 줄을 쓰십시오.",
      code: js`
localStorage.setItem("n", 5);
localStorage.setItem("list", JSON.stringify([1, 2, 3]));
localStorage.removeItem("없는 이름");

const n = localStorage.getItem("n") + 1;
const size = JSON.parse(localStorage.getItem("list")).length;
console.log(n, size, localStorage.getItem("theme") ?? "light");
`,
      expected: "51 3 light",
      explanation: "첫째 값은 `51`이다. 수 5는 문자열 `\"5\"`로 저장되고 `getItem`도 문자열을 반환한다. 문자열에 `+ 1`을 하면 더하지 않고 이어 붙이므로 6이 아니라 `51`이 된다. 둘째 값은 JSON 문자열을 배열로 되돌린 뒤 구한 길이이므로 `3`이다. 셋째 값은 `theme`에 저장된 값이 없어 `getItem`이 `null`을 반환하고, `??`의 오른쪽 값을 쓰므로 `light`다. `removeItem`에 저장하지 않은 이름을 전달해도 오류는 발생하지 않는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "어느 쇼핑몰이 장바구니를 `localStorage`에 `[{ id: 3, count: 2 }]`처럼 상품 번호와 수량의 배열로 저장해 왔다. 새 버전의 코드는 상품마다 크기를 나타내는 `size: { name: \"L\" }`도 저장하고, 상품 객체 `item`에서 `item.size.name`을 읽어 화면에 표시한다. 새 버전을 공개한 날 어떤 사용자에게 어떤 문제가 생기는지 쓰고, 막는 방법을 설명하라.",
      answer: md`
이전 버전에서 장바구니에 상품을 담은 사용자에게 문제가 생긴다. 이 사용자의 브라우저에는 \`size\`가 없는 배열이 남아 있다. 새 코드가 그 배열을 읽으면 \`item.size\`는 \`undefined\`다. \`undefined\`에서 \`name\`을 읽으면 \`TypeError\`가 발생하므로 장바구니 화면이 표시되지 않는다. 저장된 값이 없는 새 사용자에게는 나타나지 않으므로 개발자가 발견하기 어렵다.

막으려면 저장된 값을 읽은 직후에 모양을 확인한다. \`size\`가 없는 상품에는 기본 크기를 추가하고, 새 모양으로 다시 저장한다. 새 모양으로 바꿀 수 없는 값이면 버리고 빈 장바구니로 시작한다. 저장할 때 \`{ version: 2, items: [...] }\`처럼 버전 번호를 함께 저장하면 어느 버전이 저장한 모양인지 바로 구분할 수 있다.
`,
      keyPoints: [
        "이전 버전이 저장한 값이 남아 있는 사용자에게 문제가 생긴다고 썼다.",
        "새 코드가 저장된 값에 없는 속성을 읽다가 오류로 멈춘다고 설명했다.",
        "읽을 때 모양을 확인해 새 모양으로 바꾸거나 버리는 방법을 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`localStorage.setItem(\"on\", false)`로 저장한 뒤 `if (localStorage.getItem(\"on\"))`을 실행했다. 이 조건은 참과 거짓 가운데 어느 것으로 판정되는가?",
      choices: [
        "거짓이다. `false`를 저장했기 때문이다.",
        "거짓이다. 저장되지 않아 `null`이 반환되기 때문이다.",
        "참이다. 비어 있지 않은 문자열 `\"false\"`가 반환되기 때문이다.",
        "`TypeError`가 발생한다. 참·거짓 값은 저장할 수 없기 때문이다.",
      ],
      answer: 2,
      explanation: "`setItem`은 `false`를 문자열 `\"false\"`로 바꾸어 저장하고, `getItem`은 그 문자열을 반환한다. 조건에서 비어 있지 않은 문자열은 내용과 관계없이 참으로 판정된다. 참·거짓 값도 문자열로 바뀌어 저장되므로 `null`이 반환되거나 `TypeError`가 발생하지 않는다. 거짓을 구분하려면 `localStorage.getItem(\"on\") === \"true\"`로 비교하거나, `JSON.parse`로 되돌린 값을 쓴다.",
    },
    {
      key: "c2",
      question: "다음 가운데 `localStorage`에 저장하기에 알맞은 값은?",
      choices: ["로그인한 사용자임을 증명하는 토큰", "사용자가 선택한 화면 색", "신용카드 번호", "다른 사용자의 연락처"],
      answer: 1,
      explanation: "화면 색은 다른 사람이 알아도 피해가 없고, 사라져도 사용자가 다시 선택하면 된다. `localStorage`의 값은 같은 페이지의 모든 스크립트가 읽을 수 있고 지울 때까지 남으므로, 이런 값만 저장한다. 토큰이 유출되면 다른 사람이 그 사용자로 서비스를 쓸 수 있다. 신용카드 번호와 다른 사용자의 연락처도 유출되면 피해가 생기는 정보다.",
    },
    {
      key: "c3",
      question: "글쓰기 화면이 작성 중인 내용을 1초마다 `localStorage`에 임시 저장한다. 저장 공간이 부족해 `setItem`에서 오류가 발생했다. 알맞은 처리는?",
      choices: [
        "오류를 처리하지 않고 그대로 둔다.",
        "`localStorage`의 값을 모두 지우고 다시 저장한다.",
        "입력을 막고 새로고침하라고 안내한다.",
        "오류를 처리해 계속 입력할 수 있게 하고, 임시 저장이 되지 않는다고 알린다.",
      ],
      answer: 3,
      explanation: "임시 저장은 보조 기능이므로 실패해도 글쓰기는 계속할 수 있어야 한다. 저장되지 않는다는 사실을 알리면 사용자가 내용을 따로 복사해 둘 수 있다. 오류를 처리하지 않으면 `setItem` 뒤의 코드가 실행되지 않고, 사용자는 저장에 실패한 것을 알 수 없다. 모두 지우면 다른 기능이 저장한 값까지 사라진다. 새로고침하면 작성 중인 내용을 잃는다.",
    },
    {
      key: "c4",
      question: "`JSON.parse(localStorage.getItem(\"draft\"))`를 실행했다. `draft`라는 이름으로 저장한 값이 없으면 결과는?",
      choices: ["`null`", "`undefined`", "`SyntaxError`가 발생한다.", "빈 객체 `{}`"],
      answer: 0,
      explanation: "저장된 값이 없으면 `getItem`은 `undefined`가 아니라 `null`을 반환한다. `JSON.parse`는 전달받은 `null`을 문자열 `\"null\"`로 바꾸어 읽는데, `null`은 JSON에서 쓸 수 있는 값이므로 오류 없이 `null`이 된다. 빈 객체를 만들지는 않으므로, 기본값이 필요하면 뒤에 `?? 기본값`을 쓴다. 빈 문자열처럼 JSON 형식이 아닌 값이 저장되어 있을 때는 `SyntaxError`가 발생한다.",
    },
  ],
  references: [
    { title: "MDN · Window: localStorage", url: "https://developer.mozilla.org/ko/docs/Web/API/Window/localStorage", note: "localStorage를 쓰는 방법과 출처에 관한 규칙" },
    { title: "MDN · Web Storage API 사용하기 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API", note: "storage 이벤트와, 저장소를 쓸 수 있는지 확인하는 방법(영문)" },
    { title: "MDN · 저장 공간의 한도와 삭제 기준 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria", note: "브라우저마다 다른 저장 공간의 한도(영문)" },
  ],
});
