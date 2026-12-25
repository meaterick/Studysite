import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-form-validation";

export default defineLesson({
  id: "html-form-validation",
  title: "브라우저가 해 주는 입력 검사",
  tier: "core",
  requires: ["html-form-inputs"],
  goal: "필수 여부, 문자 수, 범위, 형식을 HTML 속성으로 지정해 잘못된 값이 제출되지 않게 하고, 받을 값에 맞는 자동 완성과 휴대폰 자판을 지정한다.",
  why: "회원 가입이나 예약 화면에서는 필수 항목을 비우거나 이메일 주소를 잘못 입력하는 일이 흔하다. HTML에 조건을 지정하면 브라우저가 서버로 보내기 전에 잘못된 입력을 찾아 알려 준다. 브라우저에 저장된 이름과 주소를 자동으로 입력하게 하면 같은 정보를 다시 입력하지 않아도 되고 오타도 줄어든다.",
  body: md`
### 입력 조건을 속성으로 지정하기

예약 화면에서 이름을 비우거나 인원에 0을 입력하면 예약을 처리할 수 없다. 입력한 값이 정해진 조건에 맞는지 확인하는 것을 **유효성 검사(validation)**라 한다. HTML의 입력 칸에 조건을 속성으로 지정하면 브라우저가 유효성 검사를 실행한다. 이런 속성을 **검사 속성(validation attribute)**이라 한다.

다음 표는 검사 속성마다 어떤 조건을 정하는지 정리한 것이다.

| 검사 속성 | 조건 | 쓸 수 있는 입력 칸 |
| --- | --- | --- |
| \`required\` | 비워 둘 수 없다 | 대부분의 입력 칸 |
| \`minlength\`, \`maxlength\` | 문자 수의 최솟값과 최댓값 | 텍스트를 입력하는 칸 |
| \`min\`, \`max\` | 값의 최솟값과 최댓값 | \`number\`, \`date\`, \`range\` |
| \`step\` | 값의 간격. \`min="0" step="2"\`이면 0, 2, 4처럼 2씩 커지는 값만 받는다 | \`number\`, \`date\`, \`range\` |
| \`type="email"\`, \`type="url"\` | 이메일 주소나 웹 주소의 형식에 맞아야 한다 | - |
| \`pattern\` | 값 **전체**가 지정한 형식에 맞아야 한다 | 텍스트를 입력하는 칸 |

검사는 폼을 제출할 때 실행된다. 조건에 맞지 않는 입력 칸이 있으면 브라우저는 제출을 중단한다. 그리고 조건에 맞지 않는 첫 번째 입력 칸에 초점을 옮기고 이유를 표시한다.

다음 예약 폼은 아이디를 4~12자, 인원을 1~8명, 방문일을 2026년 3월로 제한한다. 두 가지 경우를 차례로 실행하고, 어느 입력 칸에 안내가 나타나는지 확인한다.

1. 아무것도 입력하지 않고 "예약"을 누른다.
2. 아이디에 \`mug2026\`, 인원에 \`9\`를 입력하고 "예약"을 누른다.

\`\`\`html-run
<form>
  <p><label>아이디 <input name="id" required minlength="4" maxlength="12"></label></p>
  <p><label>인원 <input name="people" type="number" min="1" max="8" required></label></p>
  <p><label>방문일 <input name="day" type="date" min="2026-03-01" max="2026-03-31"></label></p>
  <button>예약</button>
</form>
\`\`\`

1번에서는 \`required\`를 지정한 아이디 입력 칸에 안내가 나타난다. 인원도 비어 있지만 첫 번째 입력 칸부터 안내한다. 2번에서는 9가 \`max="8"\`보다 크므로 인원 입력 칸에 안내가 나타난다. 두 경우 모두 폼은 제출되지 않는다.

방문일에는 \`required\`가 없으므로 비워도 된다. 날짜를 입력했을 때만 \`min\`과 \`max\`의 범위를 검사한다. 안내 문장은 브라우저가 정하므로 브라우저마다 다르다.

### 정규 표현식으로 형식 지정하기

우편번호는 숫자 다섯 자리여야 한다. 이런 형식은 \`pattern\` 속성에 정규 표현식으로 지정한다. **정규 표현식(regular expression)**은 텍스트의 형식을 기호로 나타낸 규칙이다. 예를 들어 \`pattern="[0-9]{5}"\`는 숫자 다섯 개를 뜻하며, 각 기호는 다음과 같이 읽는다.

| 기호 | 뜻 |
| --- | --- |
| \`[0-9]\` | 0부터 9까지의 숫자 가운데 하나 |
| \`[A-Z]\` | 영어 대문자 A부터 Z까지 가운데 하나 |
| \`{5}\` | 바로 앞의 기호를 다섯 번 반복한다 |
| \`010-\` | 특별한 뜻이 없는 문자는 그 문자 자체를 뜻한다 |

\`04524\`는 숫자가 다섯 개이므로 이 형식에 맞고, \`4524\`는 네 개이므로 맞지 않는다.

대괄호 안의 \`-\`는 "0부터 9까지"처럼 범위를 나타낸다. 대괄호 안에서 문자 \`-\` 자체를 뜻하려면 앞에 역슬래시를 붙여 \`[0-9\-]\`로 작성한다. 붙이지 않고 \`[0-9-]\`로 작성하면 규칙 전체가 잘못된 것으로 처리되어 **모든 값이 통과한다.** 반대로 대괄호 밖에서는 역슬래시 없이 \`-\`만 작성한다.

정규 표현식의 다른 기호는 [[lesson:js-regex]]에서 자세히 다룬다.

### 예상과 다르게 동작하는 조건

조건을 지정했는데도 잘못된 값이 통과하거나, 올바른 값이 막히는 경우가 있다. 다음 표는 입력한 값이 검사를 통과하는지와 그 이유를 정리한 것이다.

| 지정한 속성 | 입력한 값 | 결과 | 이유 |
| --- | --- | --- | --- |
| \`pattern="[0-9]{5}"\` | 비워 둠 | 통과 | 비어 있는 값은 \`required\`만 막는다 |
| \`pattern="[0-9]{5}"\` | \`123456\` | 막힘 | 일부가 아니라 전체가 형식에 맞아야 한다 |
| \`type="number"\` | \`0.5\` | 막힘 | \`step\`의 기본값이 1이다. 소수를 받으려면 \`step="0.1"\`이나, 간격을 제한하지 않는 \`step="any"\`를 지정한다 |
| \`type="email"\` | \`a@b\` | 통과 | \`@\` 뒤에 점이 없어도 이메일 주소의 형식에 맞는 것으로 처리한다 |
| \`type="tel"\` | \`abc\` | 통과 | \`tel\`은 형식을 검사하지 않는다. \`pattern\`을 함께 지정한다 |

:::warn 흔한 오해: 브라우저가 검사했으니 서버에서는 검사하지 않아도 된다
검사 속성은 사용자의 브라우저에서만 동작한다. 사용자는 브라우저에 포함된 개발자 도구로 속성을 지울 수 있고, 브라우저를 쓰지 않고 서버에 직접 요청을 보낼 수도 있다. 브라우저의 검사는 사용자가 실수를 빨리 고치도록 돕는 기능이다. 저장해도 되는 값인지는 서버가 다시 검사해야 한다.
:::

### 입력하기 전에 조건 알리기

"비밀번호는 10자 이상" 같은 조건은 오류가 난 뒤가 아니라 입력하기 전에 알리는 편이 낫다. 조건을 입력 칸 옆에 텍스트로 표시하고 \`aria-describedby\` 속성으로 입력 칸과 연결한다. 이 속성의 값은 설명이 들어 있는 요소의 \`id\`다. 연결하면 스크린 리더가 레이블 다음에 설명도 읽는다.

다음 코드에서는 입력 칸의 \`aria-describedby\`와 \`<p>\`의 \`id\`가 모두 \`pw-help\`다. \`autocomplete\`는 아래에서 설명한다.

\`\`\`html
<label for="pw">새 비밀번호</label>
<input id="pw" name="pw" type="password" required minlength="10"
       autocomplete="new-password" aria-describedby="pw-help">
<p id="pw-help">10자 이상 입력하십시오.</p>
\`\`\`

### 잘못된 입력 칸을 CSS로 표시하기

CSS에서는 입력 칸의 검사 결과에 따라 요소를 선택할 수 있다. \`:invalid\`처럼 콜론(\`:\`)으로 시작하고 요소의 상태를 나타내는 선택자를 **의사 클래스(pseudo-class)**라 한다. 조건에 맞지 않는 입력 칸을 선택하는 의사 클래스는 두 개이며, 선택하는 시점이 다르다.

| 의사 클래스 | 입력 칸이 선택되는 시점 |
| --- | --- |
| \`:invalid\` | 조건에 맞지 않는 동안 항상 선택된다. 페이지를 연 직후 비어 있는 필수 입력 칸도 포함된다 |
| \`:user-invalid\` | 사용자가 값을 바꾸고 다른 곳으로 이동했거나 제출을 시도한 뒤부터 선택된다 |

\`:invalid\`를 쓰면 사용자가 아무것도 입력하지 않았는데 필수 입력 칸이 오류로 표시된다. 그래서 오류 표시에는 \`:user-invalid\`를 쓴다. 다음 CSS는 잘못 입력한 \`<input>\`의 테두리 색(\`border-color\`)을 진한 빨간색(\`crimson\`)으로 바꾼다.

\`\`\`css
input:user-invalid { border-color: crimson; }
\`\`\`

### 자동 완성과 휴대폰 자판

**자동 완성(autocomplete)**은 브라우저가 저장해 둔 이름, 주소, 비밀번호를 입력 칸에 대신 입력하는 기능이다. \`autocomplete\` 속성에 받을 값의 종류를 지정하면 브라우저가 알맞은 정보를 입력한다. 지정할 수 있는 값은 다음과 같다.

| 값 | 자동으로 입력하는 정보 |
| --- | --- |
| \`name\`, \`email\`, \`tel\` | 이름, 이메일 주소, 전화번호 |
| \`postal-code\`, \`street-address\` | 우편번호, 주소 |
| \`username\`, \`current-password\` | 로그인할 때 쓰는 아이디와 비밀번호 |
| \`new-password\` | 새로 정하는 비밀번호. 브라우저가 추측하기 어려운 비밀번호를 제안한다 |
| \`one-time-code\` | 문자 메시지로 받은 인증 번호 |

[[lesson:html-form-inputs]]에서 배운 \`inputmode\`는 휴대폰에 표시할 자판만 정한다. 값을 검사하거나 바꾸지는 않는다. \`numeric\`은 숫자 자판, \`decimal\`은 소수점이 있는 숫자 자판, \`email\`은 \`@\`가 있는 자판이다.

### 검사하지 않고 제출하는 버튼

작성하던 내용을 저장하는 "임시 저장" 버튼은 필수 입력 칸이 비어 있어도 제출되어야 한다. 제출 버튼에 \`formnovalidate\`를 지정하면 그 버튼을 눌렀을 때만 검사하지 않는다. \`<form>\`에 \`novalidate\`를 지정하면 어느 버튼을 눌러도 검사하지 않는다.

안내 문장을 직접 만들어 표시하는 방법은 [[lesson:forms-validation]]에서 다룬다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "우편번호를 받는 `<input name=\"zip\" pattern=\"[0-9]{5}\">`이 있는 폼은 우편번호를 비워도 제출된다. 비워도 제출되는 이유와, 비우면 제출되지 않도록 고친 HTML을 쓰라. 이렇게 고쳐도 서버에서 다시 검사해야 하는 이유도 쓰라.",
      answer: md`
\`pattern\`은 값을 입력했을 때만 형식을 검사하므로 비어 있는 값은 통과한다. 비어 있는 값을 막으려면 \`required\`를 추가한다.

\`\`\`html
<input name="zip" pattern="[0-9]{5}" inputmode="numeric" autocomplete="postal-code" required>
\`\`\`

함께 추가한 \`inputmode\`와 \`autocomplete\`는 휴대폰 자판과 자동 완성을 정하는 속성이며, 검사에는 영향을 주지 않는다.

HTML의 검사 속성은 사용자의 브라우저에서만 동작한다. 개발자 도구로 속성을 지우거나, 브라우저를 쓰지 않고 서버에 직접 요청을 보내면 검사를 거치지 않는다. 그래서 서버는 받은 값이 숫자 다섯 자리인지 다시 검사해야 한다.
`,
      keyPoints: [
        "`pattern`은 비어 있는 값을 막지 않는다고 썼다.",
        "`required`를 추가한 HTML을 썼다.",
        "브라우저의 검사를 거치지 않고 서버에 요청을 보낼 수 있다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`<input type=\"number\" min=\"0\" max=\"10\">`에 2.5를 입력하고 폼을 제출하면 어떻게 되는가?",
      choices: [
        "0과 10 사이이므로 제출된다.",
        "`step`의 기본값이 1이므로 제출되지 않는다.",
        "값이 3으로 바뀌어 제출된다.",
        "소수점이 지워져 25로 제출된다.",
      ],
      answer: 1,
      explanation: "`step`을 지정하지 않으면 값의 간격이 1이므로 0, 1, 2 같은 정수만 통과한다. 2.5는 0과 10 사이에 있지만 간격에 맞지 않아 제출되지 않는다. 소수를 받으려면 `step=\"0.1\"`이나 `step=\"any\"`를 지정한다. 브라우저는 잘못된 값을 알리기만 하며 3이나 25로 바꾸지 않는다.",
    },
    {
      key: "c2",
      question: "영어 대문자 두 개로 된 나라 코드를 받으려고 입력 칸에 `pattern=\"[A-Z]{2}\"`를 지정했다. 검사를 통과하는 값은?",
      choices: ["`ABC`", "`ab`", "`A1`", "`KR`"],
      answer: 3,
      explanation: "`[A-Z]{2}`는 영어 대문자 두 개를 뜻하며, 값 전체가 이 형식에 맞아야 한다. `KR`은 대문자 두 개이므로 통과한다. `ABC`는 앞의 두 문자가 맞아도 전체가 세 문자이므로 통과하지 못한다. `ab`는 소문자이고, `A1`의 `1`은 영어 대문자가 아니다.",
    },
    {
      key: "c3",
      question: "CSS에 `input:invalid { border-color: crimson; }`을 작성했더니, 페이지를 열자마자 비어 있는 필수 입력 칸의 테두리가 빨갛게 표시된다. 사용자가 잘못 입력한 뒤에만 표시하려면 어떻게 고쳐야 하는가?",
      choices: [
        "`:invalid` 대신 `:user-invalid`를 쓴다.",
        "HTML에서 `required`를 지운다.",
        "`:invalid` 대신 `:required`를 쓴다.",
        "`input`의 테두리(`border`)를 없앤다.",
      ],
      answer: 0,
      explanation: "`:user-invalid`는 사용자가 값을 바꾸고 다른 곳으로 이동했거나 제출을 시도한 뒤에만 입력 칸을 선택한다. `:invalid`는 사용자가 아직 입력하지 않은 필수 입력 칸도 선택한다. `required`를 지우면 비워 둔 채로 제출할 수 있게 된다. `:required`는 `required`를 지정한 입력 칸을 모두 선택하므로 올바르게 입력해도 빨갛게 표시된다. 테두리를 없애면 잘못 입력한 칸도 표시할 수 없다.",
    },
    {
      key: "c4",
      question: "회원 가입 화면에 앞으로 사용할 비밀번호를 정하는 입력 칸이 있다. 알맞은 `autocomplete` 값은?",
      choices: ["`current-password`", "`one-time-code`", "`new-password`", "`username`"],
      answer: 2,
      explanation: "`new-password`를 지정하면 브라우저가 저장해 둔 비밀번호를 입력하지 않고 새 비밀번호를 제안한다. `current-password`는 이미 정한 비밀번호를 입력하는 로그인 화면에 쓴다. `one-time-code`는 문자 메시지로 받은 인증 번호, `username`은 아이디를 받는 입력 칸에 쓴다.",
    },
    {
      key: "c5",
      question: "입력 칸에 `inputmode=\"numeric\"`을 지정하면 어떻게 되는가?",
      choices: [
        "숫자가 아닌 문자가 자동으로 지워진다.",
        "휴대폰에서 숫자 자판이 표시된다.",
        "제출할 때 값이 숫자인지 검사한다.",
        "값이 수로 바뀌어 전송된다.",
      ],
      answer: 1,
      explanation: "`inputmode`는 휴대폰에 표시할 자판만 정하며, `numeric`은 숫자 자판을 뜻한다. 입력한 문자를 지우거나 검사하는 기능은 없다. 숫자인지 검사하려면 `pattern`이나 `type`을 함께 지정한다. 폼은 숫자도 텍스트로 전송하므로 값이 수로 바뀌지 않는다.",
    },
  ],
  references: [
    { title: "MDN · 클라이언트 측 폼 검증", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/Form_validation", note: "검사 속성을 사용하는 방법과 예" },
    { title: "MDN · autocomplete 속성", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete", note: "autocomplete에 지정할 수 있는 값의 전체 목록 (영문)" },
    { title: "MDN · :user-invalid", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:user-invalid", note: ":user-invalid가 입력 칸을 선택하는 시점 (영문)" },
  ],
});
