import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/forms-validation";

export default defineLesson({
  id: "forms-validation",
  title: "폼 입력과 검증",
  tier: "core",
  requires: ["events-listeners", "html-structure-semantics"],
  goal: "폼의 값을 한꺼번에 읽어 알맞은 자료형으로 바꾸고, 잘못된 칸을 바로 옆에서 알리며 첫 번째 잘못된 칸으로 초점을 옮긴다.",
  why: "'입력이 잘못되었습니다'라는 알림 창만 뜨면 어느 칸을 어떻게 고칠지 알 수 없다. 가입과 결제에서 사람들이 떠나는 자리가 폼이다.",
  body: md`
### 버튼이 아니라 폼에 등록한다

\`<form>\` 안의 버튼을 누르거나 입력 칸에서 Enter를 누르면 \`submit\` 이벤트가 일어난다. 버튼의 \`click\`에만 등록하면 Enter로 제출하는 사람을 놓친다. **폼의 \`submit\`에 등록하고 \`preventDefault()\`를 부른다.**

### 값을 한꺼번에 읽기

\`new FormData(form)\`은 \`name\`이 있는 칸의 값을 모은다.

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

- \`type="number"\`여도 값은 **글**이다. 계산하기 전에 \`Number()\`로 바꾼다.
- 체크 상자는 켜져 있을 때만 들어 있고 값은 \`"on"\`이다. 꺼져 있으면 아예 없다. \`data.has("gift")\`로 참과 거짓을 얻는다.
- 같은 \`name\`이 여러 개면 \`data.getAll("topping")\`으로 배열을 얻는다. \`name\`이 없는 칸은 모이지 않는다.

### 브라우저가 해 주는 검사

\`required\`, \`type="email"\`, \`minlength\`, \`min\`과 \`max\`, \`pattern\`을 적으면 브라우저가 제출을 막고 안내한다. 스크립트 없이도 되므로 먼저 이것을 쓴다. 두 칸을 비교하거나 안내의 글과 자리를 정하고 싶으면 폼에 \`novalidate\`를 적고 직접 검사한다.

### 검사와 표시를 나눈다

검사는 값을 받아 **잘못된 칸과 까닭**을 돌려주는 함수로 만든다. 화면을 만지지 않으므로 시험하기 쉽고, 서버에서도 같은 규칙을 쓸 수 있다.

\`\`\`js-run
function validate({ email, age }) {
  const errors = {};
  if (!email.includes("@")) errors.email = "이메일에 @가 필요합니다.";
  if (age === "") errors.age = "나이를 적어 주세요.";
  else if (!Number.isInteger(Number(age))) errors.age = "나이는 정수로 적어 주세요.";
  return errors;
}

console.log(validate({ email: "minji", age: "2.5" }));
console.log(Object.keys(validate({ email: "a@b.kr", age: "20" })).length === 0);
\`\`\`

\`\`\`output
{ email: "이메일에 @가 필요합니다.", age: "나이는 정수로 적어 주세요." }
true
\`\`\`

이메일의 규칙을 정규식으로 완벽하게 검사하려 하지 않는다. 실제로 쓰는 주소인지는 확인 메일을 보내야만 알 수 있다.

### 잘못을 알리는 방법

| 할 일 | 코드 |
| --- | --- |
| 칸 바로 아래에 까닭과 고치는 법을 쓴다 | \`<p id="email-error" class="error"></p>\` |
| 칸과 안내를 잇는다 | \`<input aria-describedby="email-error">\` |
| 잘못된 칸임을 알린다 | \`input.setAttribute("aria-invalid", "true")\` |
| 첫 번째 잘못된 칸으로 옮긴다 | \`input.focus()\` |
| 입력한 값은 그대로 둔다 | 지우지 않는다 |

낭독기는 칸에 초점이 오면 이름과 함께 이어진 안내를 읽는다. 색만으로 잘못을 알리면 구별하지 못하는 사람이 있다.

**언제 검사하는가.** 글자를 치기 시작하자마자 빨간 글이 나오면 다 쓰기도 전에 틀렸다는 말을 듣는다. 제출할 때 모두 검사하고, 한 번 잘못된 칸은 고치는 동안(\`input\`) 다시 검사해 맞으면 바로 안내를 지운다.

:::warn 흔한 오해: 화면에서 검사했으니 서버에서는 믿어도 된다
화면의 검사는 사용자를 돕는 기능이다. 개발자 도구나 다른 프로그램으로 얼마든지 건너뛰고 보낼 수 있다. **서버는 받은 값을 반드시 다시 검사한다.**
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "폼에서 모은 값이라고 생각하고, 출력되는 한 줄을 적으십시오.",
      code: js`
const data = { count: "3", price: "1000", gift: "on" };
const total = data.price * data.count;
const more = data.count + 1;
console.log(total, more, Boolean(data.coupon), Boolean(data.gift));
`,
      expected: "3000 31 false true",
      explanation: "곱셈은 글을 수로 바꾸지만 덧셈은 이어 붙인다. 꺼진 체크 상자는 속성이 아예 없으므로 `undefined`라 거짓이고, 켜진 것은 `\"on\"`이라 참이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "가입 폼에서 비밀번호 규칙을 어기면 `alert(\"비밀번호 오류\")`를 띄우고 모든 칸을 비운다. 사용자의 처지에서 불편한 점을 세 가지 쓰고, 각각 어떻게 바꿀지 쓰라.",
      answer: md`
- 무엇이 잘못인지 알 수 없다. "8자 이상으로 적어 주세요"처럼 고치는 방법을 적는다.
- 알림 창을 닫으면 안내가 사라지고 어느 칸인지도 보이지 않는다. 칸 바로 아래에 안내를 두고, 첫 번째 잘못된 칸으로 초점을 옮긴다. \`aria-describedby\`로 이으면 낭독기도 읽는다.
- 이메일과 이름까지 다시 적어야 한다. 입력한 값은 그대로 두고 잘못된 칸만 고치게 한다.
`,
      keyPoints: [
        "안내에 고치는 방법이 있어야 한다고 썼다.",
        "잘못된 칸의 옆에 표시하거나 초점을 옮긴다고 썼다.",
        "입력한 값을 지우지 않는다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "제출 버튼의 `click`에만 처리를 등록했다. 놓치는 경우는?",
      choices: [
        "입력 칸에서 Enter를 눌러 제출하는 경우",
        "버튼에 초점을 두고 Space를 누르는 경우",
        "휴대폰에서 버튼을 두드리는 경우",
        "버튼의 글자를 정확히 누르는 경우",
      ],
      answer: 0,
      explanation: "폼을 제출하는 방법은 버튼만이 아니다. `submit`에 등록하면 모두 잡힌다. 버튼에서 Space를 누르거나 두드리면 `click`이 일어난다.",
    },
    {
      key: "c2",
      question: "`FormData`로 모았더니 전화번호가 없다. HTML은 `<input id=\"phone\" type=\"tel\">`이다. 원인은?",
      choices: [
        "`type`이 `tel`이면 모으지 않는다.",
        "`label`이 없으면 모으지 않는다.",
        "`name` 속성이 없다.",
        "값이 글이라서 빠졌다.",
      ],
      answer: 2,
      explanation: "`FormData`는 `name`을 열쇠로 쓴다. `id`는 `label`과 잇거나 스크립트에서 찾을 때 쓴다. `label`이 없으면 모으기는 하지만 무엇을 적는 칸인지 알 수 없다.",
    },
    {
      key: "c3",
      question: "제출할 때 잘못된 칸이 세 개다. 초점은 어디로 옮기는 것이 알맞은가?",
      choices: [
        "제출 버튼에 그대로 둔다.",
        "첫 번째 잘못된 칸",
        "마지막 잘못된 칸",
        "페이지의 맨 위 제목",
      ],
      answer: 1,
      explanation: "위에서부터 차례로 고칠 수 있게 첫 번째로 옮긴다. 버튼에 두면 화면 밖에 있는 잘못된 칸을 보지 못하고, 낭독기 사용자는 무엇이 잘못되었는지 듣지 못한다.",
    },
    {
      key: "c4",
      question: "화면에서 수량이 1에서 10 사이인지 검사했다. 서버에서도 검사해야 하는 까닭은?",
      choices: [
        "서버가 계산을 더 정확하게 하기 때문이다.",
        "화면의 검사는 느려서 끝나기 전에 보낼 수 있기 때문이다.",
        "`FormData`가 값을 바꾸어 보내기 때문이다.",
        "화면을 거치지 않고 직접 요청을 보낼 수 있기 때문이다.",
      ],
      answer: 3,
      explanation: "서버는 누가 어떤 프로그램으로 보냈는지 알 수 없다. 음수 수량이 들어와 금액이 줄어드는 사고는 서버의 검사가 없을 때 생긴다.",
    },
    {
      key: "c5",
      question: "`gift` 체크 상자의 값을 참·거짓으로 얻는 코드로 알맞은 것은?",
      choices: [
        '`data.get("gift") === "true"`',
        '`data.has("gift")`',
        '`data.get("gift") === false`',
        '`Number(data.get("gift"))`',
      ],
      answer: 1,
      explanation: "켜져 있을 때만 값이 들어 있으므로 있는지만 확인하면 된다. `value`를 적지 않은 체크 상자의 값은 `\"true\"`가 아니라 `\"on\"`이고, 꺼져 있으면 `null`이다.",
    },
  ],
  references: [
    { title: "MDN · 클라이언트 쪽 폼 유효성 검사 (영문)", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation", note: "브라우저의 검사와 직접 만드는 검사(영문)" },
    { title: "MDN · FormData 객체 사용하기 (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects", note: "폼의 값을 모으고 읽기(영문)" },
    { title: "W3C WAI · Validating Input (영문)", url: "https://www.w3.org/WAI/tutorials/forms/validation/", note: "누구나 알아볼 수 있는 안내의 조건(영문)" },
  ],
});
