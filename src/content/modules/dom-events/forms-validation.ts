import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/forms-validation";

export default defineLesson({
  id: "forms-validation",
  title: "폼 입력과 검증",
  tier: "core",
  requires: ["events-listeners", "html-structure-semantics"],
  goal: "폼에 입력된 값을 한 번에 읽어 알맞은 자료형으로 변환한다. 규칙에 맞지 않는 입력 칸마다 고치는 방법을 표시하고, 그중 첫 번째 칸에 바로 다시 입력할 수 있게 한다.",
  why: "회원 가입이나 결제 화면에서 '입력이 잘못되었습니다'라는 알림만 나타나면 어느 입력 칸을 어떻게 고쳐야 하는지 알 수 없다. 고치지 못한 사용자는 가입이나 결제를 끝내지 못한다. 잘못된 칸과 고치는 방법을 함께 알려야 사용자가 입력을 마칠 수 있다.",
  body: md`
### 폼의 제출을 처리한다

회원 가입이나 주문 화면은 여러 값을 입력받아 한 번에 서버로 보낸다. **폼(form)**은 이렇게 함께 보낼 입력 칸과 버튼을 묶는 HTML 요소이며 \`<form>\` 태그로 만든다. **폼 제출(form submission)**은 폼에 입력된 값을 모아 서버로 보내는 동작이다.

사용자는 주로 두 가지 방법으로 폼을 제출한다.

- 폼 안의 제출 버튼을 누른다. \`<button>\`에 \`type\` 속성을 지정하지 않으면 제출 버튼이 된다.
- 한 줄 입력 칸에서 Enter 키를 누른다.

어느 방법으로 제출하든 \`<form>\` 요소에서 \`submit\` 이벤트가 일어난다. 그다음 브라우저는 기본 동작으로 입력값을 서버에 보내고 페이지를 새로 불러온다. 페이지를 새로 불러오면 화면에 표시한 안내가 사라진다. 그래서 **폼의 \`submit\`에 함수를 등록하고, 그 함수에서 \`event.preventDefault()\`를 호출해 기본 동작을 취소한다.**

\`\`\`js
form.addEventListener("submit", (event) => {
  event.preventDefault();
  // 이 자리에서 입력값을 읽고 검사한다.
});
\`\`\`

버튼의 \`click\`에만 함수를 등록하면 Enter 키를 처리하지 못할 수 있다. 예를 들어 \`<button type="button">\`은 눌러도 폼을 제출하지 않는 버튼이다. 이 버튼의 \`click\`에만 등록한 함수는 입력 칸에서 Enter를 눌러도 실행되지 않는다. 제출 버튼을 두고 폼의 \`submit\`에 등록하면 두 방법을 모두 같은 함수로 처리한다.

### 입력값을 한 번에 읽는다

입력 칸마다 요소를 찾아 \`value\`를 읽으면 입력 칸이 늘어날 때마다 코드도 늘어난다. **FormData**는 폼에 있는 입력 칸의 이름과 값을 한 번에 모은 객체다. 이름으로는 입력 칸의 \`name\` 속성을 사용한다. \`name\` 속성이 없는 입력 칸의 값은 모으지 않는다.

다음 표는 FormData를 만들고 값을 읽을 때 쓰는 표기다. \`form\`은 \`<form>\` 요소를, \`data\`는 FormData 객체를 저장한 변수다.

| 표기 | 뜻 |
| --- | --- |
| \`new FormData(form)\` | \`form\`의 값을 모은 FormData 객체를 만든다. \`new\`는 뒤에 지정한 종류의 객체를 새로 만든다는 표기다. |
| \`Object.fromEntries(data)\` | 이름과 값의 쌍을 일반 객체의 속성으로 바꾼다. |
| \`data.get("count")\` | 이름이 \`count\`인 값을 반환한다. 없으면 값이 없음을 뜻하는 \`null\`을 반환한다. |
| \`typeof 값\` | 값의 자료형, 곧 문자열이나 수 같은 값의 종류를 문자열로 나타낸다. |

다음 코드는 값이 미리 입력된 주문 폼에서 FormData를 만들고, 모은 값을 \`console.log\`로 출력한다. 체크박스 두 개 가운데 \`checked\`를 지정한 '선물 포장'만 선택된 상태다. 결과에서 수량의 자료형과, 선택하지 않은 체크박스의 값을 확인한다.

\`\`\`html-run
<form id="order">
  <label>이름 <input name="buyer" value="민지"></label>
  <label>수량 <input name="count" type="number" value="2"></label>
  <label><input name="gift" type="checkbox" checked> 선물 포장</label>
  <label><input name="coupon" type="checkbox"> 쿠폰 사용</label>
  <button>주문</button>
</form>

<script>
  const data = new FormData(document.querySelector("#order"));
  console.log(Object.fromEntries(data));
  console.log(typeof data.get("count"), data.get("coupon"));
</script>
\`\`\`
\`\`\`output
{ buyer: "민지", count: "2", gift: "on" }
string null
\`\`\`

- **수량은 문자열이다.** 첫째 줄의 \`count\`는 \`2\`가 아니라 \`"2"\`이고, 둘째 줄의 자료형도 \`string\`이다. \`type="number"\`인 입력 칸의 값도 문자열로 모인다. 계산하기 전에 \`Number(data.get("count"))\`처럼 수로 변환한다.
- **선택한 체크박스의 값은 \`"on"\`이다.** \`value\` 속성을 지정하지 않은 체크박스는 이 값을 사용한다.
- **선택하지 않은 체크박스는 모으지 않는다.** 그래서 첫째 줄에 \`coupon\`이 없고, 둘째 줄의 \`data.get("coupon")\`은 \`null\`이다.

체크박스를 선택했는지 알고 싶으면 \`data.has("gift")\`를 사용한다. 이름이 \`gift\`인 값이 있으면 \`true\`, 없으면 \`false\`를 반환한다.

\`name\`이 같은 체크박스가 여러 개일 때는 \`data.getAll("topping")\`을 사용한다. 이름이 \`topping\`인 값을 모두 배열로 반환하며, 하나도 없으면 빈 배열을 반환한다. \`Object.fromEntries(data)\`는 이름이 같은 값 가운데 마지막 하나만 남기므로 이때는 알맞지 않다.

### 브라우저의 유효성 검사를 사용한다

**유효성 검사(validation)**는 입력값이 정해진 규칙에 맞는지 확인하는 일이다. 입력 칸에 다음 속성을 지정하면 JavaScript 코드가 없어도 브라우저가 제출할 때 검사한다.

| 속성의 예 | 규칙 |
| --- | --- |
| \`required\` | 값을 반드시 입력해야 한다. |
| \`type="email"\` | 이메일 주소의 형식이어야 한다. |
| \`minlength="8"\` | 8자 이상이어야 한다. |
| \`min="1" max="10"\` | 1 이상 10 이하의 수여야 한다. |
| \`pattern="[0-9]{4}"\` | 지정한 형식과 같아야 한다. \`[0-9]{4}\`는 숫자 네 개를 뜻한다. |

빈 입력 칸에는 \`required\`만 적용된다. 예를 들어 \`minlength="8"\`만 지정한 칸은 비워 두고 제출할 수 있다. 규칙에 맞지 않는 값이 있으면 브라우저는 제출을 중단하고 안내를 표시한다. 이때 \`submit\` 이벤트는 일어나지 않는다. 반면 제출 버튼의 \`click\`은 검사보다 먼저 일어나므로, \`click\`에 등록한 함수는 잘못된 값에도 실행된다. 검사를 통과한 값만 처리하려면 \`submit\`에 등록해야 한다.

이 속성만으로 충분하면 검사 코드를 따로 작성하지 않는다. 다음과 같은 경우에는 JavaScript로 직접 검사한다.

- 두 입력 칸의 값을 비교해야 한다. 비밀번호와 비밀번호 확인이 그 예다.
- 안내하는 문장과 표시할 위치를 직접 정해야 한다.

직접 검사할 때는 \`<form novalidate>\`처럼 폼에 \`novalidate\` 속성을 지정한다. 그러면 브라우저가 제출할 때 검사하지 않으므로, 잘못된 값이 있어도 \`submit\` 이벤트가 일어난다.

### 검사하는 코드와 표시하는 코드를 나눈다

검사는 입력값을 전달받아 **잘못된 입력 칸의 이름과 이유**를 반환하는 함수로 만든다. 이 함수는 화면의 요소를 읽거나 바꾸지 않는다. 그래서 폼이 없어도 값만 전달해 결과를 확인할 수 있고, 서버에서도 같은 규칙을 사용할 수 있다.

다음 코드의 \`validate\`는 이메일과 나이를 검사한다. 규칙에 맞지 않는 항목만 \`errors\` 객체에 추가하므로, 모든 값이 규칙에 맞으면 빈 객체 \`{}\`를 반환한다. 첫째 호출에는 잘못된 값 두 개를, 둘째 호출에는 올바른 값 두 개를 전달한다.

- \`function validate({ email, age })\`: 전달받은 객체에서 \`email\`과 \`age\` 속성의 값을 읽어 같은 이름의 변수에 저장한다.
- \`email.includes("@")\`: 문자열에 \`@\`가 있으면 \`true\`를 반환한다. 앞에 붙인 \`!\`는 참과 거짓을 반대로 바꾼다.
- \`else if (조건)\`: 앞의 \`if\` 조건이 거짓일 때만 이 조건을 확인한다.
- \`Number.isInteger(값)\`: 값이 정수이면 \`true\`를 반환한다.
- \`Object.keys(객체)\`: 객체의 속성 이름을 배열로 반환한다. 배열의 \`length\`가 0이면 빈 객체다.

\`\`\`js-run
function validate({ email, age }) {
  const errors = {};
  if (!email.includes("@")) errors.email = "이메일에 @가 필요합니다.";
  if (age === "") errors.age = "나이를 입력해 주세요.";
  else if (!Number.isInteger(Number(age))) errors.age = "나이는 정수로 입력해 주세요.";
  return errors;
}

console.log(validate({ email: "minji", age: "2.5" }));
console.log(Object.keys(validate({ email: "a@b.kr", age: "20" })).length === 0);
\`\`\`

\`\`\`output
{ email: "이메일에 @가 필요합니다.", age: "나이는 정수로 입력해 주세요." }
true
\`\`\`

첫째 호출에서 \`"minji"\`에는 \`@\`가 없고, \`"2.5"\`를 변환한 2.5는 정수가 아니다. 그래서 \`email\`과 \`age\`의 안내가 모두 추가되었다. 둘째 호출은 빈 객체를 반환하므로 속성의 개수가 0이고, 비교한 결과는 \`true\`다.

나이가 빈 문자열인지 먼저 확인하는 이유가 있다. \`Number("")\`는 0이고 0은 정수다. 이 확인이 없으면 나이를 입력하지 않아도 규칙에 맞는 값으로 판정한다.

이메일은 \`@\`가 있는지만 확인했다. 형식을 더 자세히 검사해도 실제로 사용하는 주소인지는 알 수 없다. 사용하는 주소인지는 그 주소로 메일을 보내 확인한다.

### 잘못된 입력 칸을 알린다

**오류 안내(error message)**는 어느 입력 칸이 왜 잘못되었고 어떻게 고치는지 알리는 문장이다. 해당 입력 칸 바로 아래에 표시한다. 테두리 색만 바꾸면 색을 구별하기 어려운 사용자가 알 수 없으므로 반드시 문장으로 알린다.

화면을 보지 않는 사용자에게도 안내를 전달해야 한다. **스크린 리더(screen reader)**는 화면의 내용을 음성으로 읽는 프로그램이다. 이름이 \`aria-\`로 시작하는 HTML 속성은 스크린 리더에 요소의 상태와 관계를 전달한다.

잘못된 입력 칸을 바로 고칠 수 있게 초점도 옮긴다. **초점(focus)**은 키보드 입력을 받을 요소로 지정된 상태다. 입력 칸을 누르면 그 칸에 초점이 놓이고, 이어서 입력한 문자가 그 칸에 나타난다. 스크린 리더는 초점이 놓인 입력 칸의 이름을 읽고, 그 칸에 연결된 안내도 읽는다.

다음 표는 이메일 입력 칸 하나를 처리할 때 할 일과 코드다. \`input\`은 입력 칸 요소를 저장한 변수다. \`setAttribute(이름, 값)\`은 요소에 HTML 속성을 지정하고, \`removeAttribute(이름)\`은 그 속성을 없앤다.

| 할 일 | 코드 |
| --- | --- |
| 안내를 표시할 요소를 입력 칸 아래에 둔다 | \`<p id="email-error"></p>\` |
| 입력 칸에 안내 요소의 \`id\`를 지정해 둘을 연결한다 | \`<input aria-describedby="email-error">\` |
| 잘못된 입력 칸이라는 상태를 지정한다 | \`input.setAttribute("aria-invalid", "true")\` |
| 규칙에 맞으면 그 상태를 없앤다 | \`input.removeAttribute("aria-invalid")\` |
| 입력 칸으로 초점을 옮긴다 | \`input.focus()\` |

다음 코드는 표의 내용을 모두 사용한 구독 폼이다. \`@\`가 없는 값 \`minji\`를 미리 입력해 두었다. 변수 \`guide\`에는 안내를 표시할 요소를 저장한다.

마지막 줄의 \`form.requestSubmit()\`은 제출 버튼을 누른 때와 같은 순서로 폼을 제출한다. 결과에서 표시된 안내와 \`aria-invalid\`의 값을 확인한다. \`getAttribute(이름)\`은 HTML 속성의 값을 반환한다.

\`\`\`html-run
<form id="subscribe" novalidate>
  <label for="email">이메일</label>
  <input id="email" name="email" value="minji" aria-describedby="email-error">
  <p id="email-error"></p>
  <button>구독</button>
</form>

<script>
  const form = document.querySelector("#subscribe");
  const input = document.querySelector("#email");
  const guide = document.querySelector("#email-error");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (input.value.includes("@")) {
      guide.textContent = "";
      input.removeAttribute("aria-invalid");
    } else {
      guide.textContent = "이메일에 @를 넣어 주세요.";
      input.setAttribute("aria-invalid", "true");
      input.focus();
    }
    console.log(guide.textContent);
    console.log(input.getAttribute("aria-invalid"));
  });

  form.requestSubmit();
</script>
\`\`\`

\`\`\`output
이메일에 @를 넣어 주세요.
true
\`\`\`

\`minji\`에는 \`@\`가 없으므로 \`else\` 아래의 세 줄이 실행된다. 첫째 줄은 안내 문장을 표시하고, 둘째 줄은 \`aria-invalid\`를 \`"true"\`로 지정하며, 셋째 줄은 초점을 입력 칸으로 옮긴다. 단, 브라우저는 사용자가 예제 화면을 누르기 전에는 코드가 초점을 옮기는 것을 허용하지 않는다. 초점이 이메일 입력 칸으로 옮겨지는 것은 예제 화면의 구독 버튼을 직접 눌러 확인한다. 값을 고쳐 다시 제출하면 \`if\` 아래의 두 줄이 이전 안내와 상태를 지운다.

잘못된 입력 칸이 여러 개이면 안내는 칸마다 표시하고, 초점은 그 가운데 첫 번째 칸으로 옮긴다. 입력한 값은 지우지 않는다. 값을 지우면 올바르게 입력한 내용까지 다시 입력해야 한다.

### 검사하는 시점을 정한다

첫 문자를 입력하자마자 검사하면 다 입력하지 않은 값에 오류 안내가 표시된다. 검사하는 시점은 다음과 같이 나눈다.

- **제출할 때**: 모든 입력 칸을 검사한다.
- **잘못된 입력 칸을 고치는 동안**: 그 칸에서 \`input\` 이벤트가 일어날 때마다 다시 검사하고, 규칙에 맞으면 바로 안내를 지운다. \`input\`은 입력 칸의 값이 바뀔 때마다 일어나는 이벤트다.

:::warn 흔한 오해: 화면에서 검사했으므로 서버에서는 검사하지 않아도 된다
화면의 검사는 사용자가 잘못된 값을 빨리 고치도록 돕는 기능이다. 개발자 도구로 검사 코드를 바꾸거나, 폼을 사용하지 않고 서버에 요청을 직접 보낼 수 있다. **서버는 받은 값을 반드시 다시 검사한다.**
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "`data`는 폼에서 모은 값을 저장한 객체입니다. `coupon` 체크박스는 선택하지 않아 `data`에 없습니다. `Boolean(값)`은 값을 `true`나 `false`로 변환합니다. 다음 코드가 출력하는 한 줄을 작성하십시오.",
      code: js`
const data = { count: "3", price: "1000", gift: "on" };
const total = data.price * data.count;
const more = data.count + 1;
console.log(total, more, Boolean(data.coupon), Boolean(data.gift));
`,
      expected: "3000 31 false true",
      explanation: "`*`는 두 문자열을 수로 변환해 곱하므로 `total`은 3000이다. `+`는 한쪽이 문자열이면 두 값을 이어 붙이므로 `\"3\" + 1`은 `\"31\"`이다. 객체에 없는 속성 `data.coupon`은 `undefined`이고, 이를 변환하면 `false`다. `data.gift`는 비어 있지 않은 문자열 `\"on\"`이므로 `true`다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "어떤 가입 폼은 비밀번호가 규칙에 맞지 않으면 `alert(\"비밀번호 오류\")`로 알림 창을 띄우고, 모든 입력 칸의 값을 지운다. 사용자가 겪는 불편을 세 가지 쓰고, 각각을 어떻게 고칠지 작성하라.",
      answer: md`
- 무엇이 잘못되었는지 알 수 없다. "비밀번호를 8자 이상으로 입력해 주세요"처럼 고치는 방법을 안내한다.
- 알림 창을 닫으면 안내가 사라지고, 어느 입력 칸을 고쳐야 하는지도 표시되지 않는다. 잘못된 입력 칸 바로 아래에 안내를 표시하고, 첫 번째 잘못된 칸으로 초점을 옮긴다. \`aria-describedby\`로 입력 칸과 안내를 연결하면 스크린 리더도 안내를 읽는다.
- 올바르게 입력한 이메일과 이름까지 다시 입력해야 한다. 입력한 값은 그대로 두고 잘못된 입력 칸만 고치게 한다.
`,
      keyPoints: [
        "안내에 고치는 방법이 있어야 한다고 작성했다.",
        "잘못된 입력 칸 가까이에 안내를 표시하거나 그 칸으로 초점을 옮긴다고 작성했다.",
        "입력한 값을 지우지 않는다고 작성했다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "폼 안에 `<button type=\"button\">가입</button>`을 두고, 이 버튼의 `click`에만 입력값을 처리하는 함수를 등록했다. 이 함수가 실행되지 않는 경우는?",
      choices: [
        "입력 칸에서 Enter를 누르는 경우",
        "버튼에 초점이 있을 때 Space를 누르는 경우",
        "휴대폰에서 버튼을 손가락으로 누르는 경우",
        "마우스로 버튼의 글자 부분을 누르는 경우",
      ],
      answer: 0,
      explanation: "`type=\"button\"`인 버튼은 제출 버튼이 아니다. 그래서 입력 칸에서 Enter를 눌러도 이 버튼의 `click`은 일어나지 않고, 등록한 함수도 실행되지 않는다. 제출 버튼을 두고 폼의 `submit`에 등록하면 버튼과 Enter를 모두 처리한다. 나머지 세 경우는 키보드, 손가락, 마우스로 버튼을 누르는 동작이므로 모두 `click`이 일어난다.",
    },
    {
      key: "c2",
      question: "전화번호를 입력하고 `new FormData(form)`으로 값을 모았는데 전화번호가 없다. 입력 칸의 HTML은 `<input id=\"phone\" type=\"tel\">`이다. 원인은?",
      choices: [
        "`type`이 `tel`이면 모으지 않는다.",
        "`label`이 없으면 모으지 않는다.",
        "`name` 속성이 없다.",
        "값이 문자열이어서 모으지 않는다.",
      ],
      answer: 2,
      explanation: "`FormData`는 `name` 속성을 이름으로 사용해 값을 모으므로, `name`이 없는 입력 칸은 제외한다. `id`는 `label`과 연결하거나 코드에서 요소를 찾을 때 사용하며 `name`을 대신하지 않는다. `type`이 `tel`이거나 `label`이 없어도 `name`이 있으면 값을 모은다. 입력 칸의 값은 원래 문자열로 모이므로 문자열이라는 점도 원인이 아니다.",
    },
    {
      key: "c3",
      question: "폼을 제출했더니 규칙에 맞지 않는 입력 칸이 세 개다. 초점을 어디에 두는 것이 알맞은가?",
      choices: [
        "제출 버튼에 그대로 둔다.",
        "첫 번째 잘못된 입력 칸으로 옮긴다.",
        "마지막 잘못된 입력 칸으로 옮긴다.",
        "페이지 맨 위의 제목으로 옮긴다.",
      ],
      answer: 1,
      explanation: "첫 번째 잘못된 입력 칸으로 옮기면 위에서부터 차례로 고칠 수 있고, 스크린 리더도 그 칸의 안내를 읽는다. 제출 버튼에 그대로 두면 화면 밖에 있는 잘못된 칸을 알아차리기 어렵다. 마지막 칸으로 옮기면 앞의 두 칸으로 되돌아가야 한다. 페이지의 제목으로 옮기면 고칠 칸을 직접 찾아야 한다.",
    },
    {
      key: "c4",
      question: "주문 화면에서 수량이 1 이상 10 이하인지 검사했다. 서버에서도 다시 검사해야 하는 이유는?",
      choices: [
        "서버가 계산을 더 정확하게 하기 때문이다.",
        "화면의 검사가 느려서 검사가 끝나기 전에 값을 보낼 수 있기 때문이다.",
        "`FormData`가 값을 다른 값으로 바꾸어 보내기 때문이다.",
        "화면의 검사를 거치지 않고 서버에 요청을 직접 보낼 수 있기 때문이다.",
      ],
      answer: 3,
      explanation: "폼을 사용하지 않고 서버에 요청을 직접 보내면 화면의 검사 코드는 실행되지 않는다. 서버가 검사하지 않으면 음수인 수량도 그대로 처리되어 금액이 잘못 계산될 수 있다. 계산의 정확도는 검사하는 이유와 관계가 없다. 제출을 처리하는 함수는 검사가 끝난 뒤에 값을 보내므로, 화면의 검사가 느리다는 점도 이유가 아니다. `FormData`는 수를 문자열로 모을 뿐 수량을 다른 값으로 바꾸지 않는다.",
    },
    {
      key: "c5",
      question: "`data`는 `new FormData(form)`으로 만든 객체다. `value`를 지정하지 않은 `gift` 체크박스를 선택했는지 `true`나 `false`로 얻는 코드는?",
      choices: [
        '`data.get("gift") === "true"`',
        '`data.has("gift")`',
        '`data.get("gift") === false`',
        '`Number(data.get("gift"))`',
      ],
      answer: 1,
      explanation: "체크박스의 값은 선택했을 때만 모이므로, 이름이 `gift`인 값이 있는지 `has`로 확인하면 된다. 선택했을 때 `data.get(\"gift\")`는 `\"on\"`이고, 선택하지 않았을 때는 `null`이다. 그래서 `\"true\"`나 `false`와 비교하면 언제나 `false`가 된다. `Number(data.get(\"gift\"))`는 참과 거짓이 아니라 수로 변환하며, 선택했을 때는 `NaN`, 선택하지 않았을 때는 0이다.",
    },
  ],
  references: [
    { title: "MDN · 클라이언트 쪽 폼 유효성 검사 (영문)", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation", note: "브라우저의 유효성 검사와 JavaScript로 직접 작성하는 검사(영문)" },
    { title: "MDN · FormData 객체 사용하기 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects", note: "FormData로 폼의 값을 모으고 읽는 방법(영문)" },
    { title: "W3C WAI · Validating Input (영문)", url: "https://www.w3.org/WAI/tutorials/forms/validation/", note: "모든 사용자가 알 수 있는 오류 안내를 작성하는 방법(영문)" },
  ],
});
