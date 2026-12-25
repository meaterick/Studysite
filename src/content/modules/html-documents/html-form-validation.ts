import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-form-validation";

export default defineLesson({
  id: "html-form-validation",
  title: "브라우저가 해 주는 입력 검사",
  tier: "core",
  requires: ["html-form-inputs"],
  goal: "필수 여부와 길이, 범위, 형식을 속성으로 적어 잘못된 값을 제출 전에 막고, 자동 완성과 휴대폰 자판을 값에 맞게 고른다.",
  why: "스크립트를 한 줄도 쓰지 않고 빈칸과 잘못된 형식을 막을 수 있다. 자동 완성을 켜 두면 사용자는 이름과 주소를 다시 적지 않아도 되고, 잘못 적는 일도 줄어든다.",
  body: md`
### 조건을 속성으로 적기

폼을 제출할 때 브라우저는 칸마다 조건을 검사한다. 어긋난 칸이 있으면 제출을 멈추고, 첫 번째 칸에 초점을 옮겨 까닭을 보여 준다.

| 속성 | 조건 | 쓸 수 있는 칸 |
| --- | --- | --- |
| \`required\` | 비워 둘 수 없다 | 대부분의 칸 |
| \`minlength\`, \`maxlength\` | 글자 수의 최소와 최대 | 글을 적는 칸 |
| \`min\`, \`max\` | 값의 최소와 최대 | \`number\`, \`date\`, \`range\` |
| \`step\` | 값의 간격 | \`number\`, \`date\`, \`range\` |
| \`type="email"\`, \`type="url"\` | 형식 | - |
| \`pattern\` | 정규 표현식과 **처음부터 끝까지** 맞는다 | 글을 적는 칸 |

\`\`\`html-run
<form>
  <p><label>아이디 <input name="id" required minlength="4" maxlength="12"></label></p>
  <p><label>인원 <input name="people" type="number" min="1" max="8" required></label></p>
  <p><label>방문일 <input name="day" type="date" min="2026-03-01" max="2026-03-31"></label></p>
  <button>예약</button>
</form>
\`\`\`

빈 채로 "예약"을 누르고, 인원에 9를 적고도 눌러 본다. 두 번 모두 제출되지 않고 다른 안내가 나온다.

### 자주 어긋나는 규칙

| 적은 것 | 값 | 결과 | 까닭 |
| --- | --- | --- | --- |
| \`pattern="[0-9]{5}"\` | 비움 | 통과 | 빈칸은 \`required\`만 막는다 |
| \`pattern="[0-9]{5}"\` | 123456 | 막힘 | 일부가 아니라 전체가 맞아야 한다 |
| \`type="number"\` | 0.5 | 막힘 | \`step\`의 기본값이 1이다. 소수는 \`step="0.1"\`이나 \`step="any"\` |
| \`type="email"\` | a@b | 통과 | 점이 없어도 메일 주소의 형식에는 맞는다 |
| \`type="tel"\` | abc | 통과 | 형식을 검사하지 않는다. \`pattern\`을 함께 쓴다 |

\`pattern\`에는 \`[0-9]{5}\`처럼 간단한 정규 표현식을 적는다. \`[0-9]\`는 숫자 하나, \`{5}\`는 다섯 번이라는 뜻이다. 대괄호 안에서 글자 \`-\`를 뜻할 때는 \`[0-9\-]\`처럼 앞에 \`\\\`를 붙인다. 붙이지 않은 \`[0-9-]\`를 쓰면 규칙 전체가 잘못된 것으로 여겨져 **아무 값이나 통과한다.** 정규 표현식은 [[lesson:js-regex]]에서 자세히 다룬다.

:::warn 흔한 오해: 브라우저가 검사했으니 서버에서는 검사하지 않아도 된다
속성은 누구나 개발자 도구로 지울 수 있고, 브라우저를 거치지 않고 요청을 보낼 수도 있다. 브라우저의 검사는 사용자가 실수를 빨리 고치게 돕는 것이고, 값을 믿을지는 서버가 다시 검사해 정한다.
:::

### 형식을 미리 알려 주기

틀린 뒤에 알려 주는 것보다 적기 전에 알려 주는 편이 낫다. 조건은 칸 옆에 글로 적고 \`aria-describedby\`로 잇는다. 낭독기는 이름표 다음에 이 글을 읽는다.

\`\`\`html
<label for="pw">새 비밀번호</label>
<input id="pw" name="pw" type="password" required minlength="10"
       autocomplete="new-password" aria-describedby="pw-help">
<p id="pw-help">10자 이상으로 적는다.</p>
\`\`\`

잘못된 칸을 CSS로 표시할 때는 \`:invalid\`가 아니라 \`:user-invalid\`를 쓴다. \`:invalid\`는 화면을 연 순간부터 비어 있는 필수 칸에 맞아 아무것도 적지 않았는데 빨갛게 보인다. \`:user-invalid\`는 사용자가 적고 떠났거나 제출한 뒤에만 맞는다.

\`\`\`css
input:user-invalid { border-color: crimson; }
\`\`\`

### 자동 완성과 자판

\`autocomplete\`에 값의 종류를 적으면 브라우저가 저장해 둔 이름, 주소, 비밀번호를 채워 준다.

| 값 | 채우는 것 |
| --- | --- |
| \`name\`, \`email\`, \`tel\` | 이름, 메일 주소, 전화번호 |
| \`postal-code\`, \`street-address\` | 우편번호, 주소 |
| \`username\`, \`current-password\` | 로그인할 때의 아이디와 비밀번호 |
| \`new-password\` | 새로 정하는 비밀번호. 브라우저가 어려운 비밀번호를 제안한다 |
| \`one-time-code\` | 문자로 받은 인증 번호 |

\`inputmode\`는 휴대폰의 자판만 바꾼다. 값의 종류나 검사는 바꾸지 않는다. \`numeric\`은 숫자, \`decimal\`은 소수점이 있는 숫자, \`email\`은 \`@\`가 있는 자판이다.

### 검사를 건너뛰는 버튼

"임시 저장"처럼 다 채우지 않아도 되는 버튼에는 \`formnovalidate\`를 적는다. 폼 전체의 검사를 끄려면 \`<form novalidate>\`를 쓴다. 안내 글을 직접 만들어 보여 주는 방법은 [[lesson:forms-validation]]에서 다룬다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "`<input name=\"zip\" pattern=\"[0-9]{5}\">`에서 우편번호를 비워도 제출된다. 까닭과 고친 HTML을 쓰고, 이 검사가 있어도 서버에서 다시 검사해야 하는 까닭을 쓰라.",
      answer: md`
\`pattern\`은 값이 있을 때만 검사한다. 빈칸은 \`required\`가 막는다.

\`\`\`html
<input name="zip" pattern="[0-9]{5}" inputmode="numeric" autocomplete="postal-code" required>
\`\`\`

HTML의 속성은 사용자의 브라우저에서만 쓰인다. 개발자 도구로 속성을 지우거나, 브라우저 없이 요청을 직접 보내면 검사를 거치지 않는다. 그래서 서버는 받은 값이 다섯 자리 숫자인지 다시 확인해야 한다.
`,
      keyPoints: [
        "`pattern`은 빈 값을 막지 않는다고 썼다.",
        "`required`를 더한 HTML을 썼다.",
        "브라우저의 검사를 거치지 않고 요청할 수 있다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`<input type=\"number\" min=\"0\" max=\"10\">`에 2.5를 적고 제출하면?",
      choices: [
        "0과 10 사이이므로 제출된다.",
        "간격의 기본값이 1이라 막힌다.",
        "3으로 바뀌어 제출된다.",
        "소수점이 지워져 25가 된다.",
      ],
      answer: 1,
      explanation: "`step`을 적지 않으면 간격이 1이므로 정수만 통과한다. 소수를 받으려면 `step=\"0.1\"`이나 `step=\"any\"`를 적는다. 브라우저는 값을 스스로 고치지 않는다.",
    },
    {
      key: "c2",
      question: "`pattern=\"[A-Z]{2}\"`인 칸에서 통과하는 값은?",
      choices: ["`ABC`", "`ab`", "`A1`", "`KR`"],
      answer: 3,
      explanation: "영어 대문자 두 글자와 처음부터 끝까지 맞아야 한다. `ABC`는 앞의 두 글자가 맞아도 전체의 길이가 다르고, `ab`는 소문자다.",
    },
    {
      key: "c3",
      question: "화면을 열자마자 빈 필수 칸이 빨갛게 보인다. CSS에서 고칠 곳은?",
      choices: [
        "`:invalid` 대신 `:user-invalid`를 쓴다.",
        "`required`를 지운다.",
        "빨간색을 `:invalid` 대신 `:required`에 준다.",
        "`input`의 `border`를 지운다.",
      ],
      answer: 0,
      explanation: "`:invalid`는 사용자가 아직 손대지 않은 칸에도 맞는다. `:user-invalid`는 적고 떠났거나 제출한 뒤에만 맞는다. `required`를 지우면 빈칸으로 제출된다.",
    },
    {
      key: "c4",
      question: "가입 화면의 비밀번호 칸에 알맞은 `autocomplete` 값은?",
      choices: ["`current-password`", "`one-time-code`", "`new-password`", "`username`"],
      answer: 2,
      explanation: "`new-password`를 적으면 브라우저가 예전 비밀번호를 채우지 않고 새 비밀번호를 제안한다. `current-password`는 로그인 화면에 쓴다. `one-time-code`는 문자로 받은 인증 번호다.",
    },
    {
      key: "c5",
      question: "`inputmode=\"numeric\"`이 하는 일은?",
      choices: [
        "숫자가 아닌 글자를 지운다.",
        "휴대폰에서 숫자 자판을 띄운다.",
        "제출할 때 숫자인지 검사한다.",
        "값을 수로 바꾸어 보낸다.",
      ],
      answer: 1,
      explanation: "`inputmode`는 어떤 자판을 띄울지만 정한다. 숫자인지 검사하려면 `pattern`이나 `type`을 함께 쓴다. 폼이 보내는 값은 언제나 글이다.",
    },
  ],
  references: [
    { title: "MDN · 클라이언트 측 폼 검증", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/Form_validation", note: "속성으로 하는 검사와 예" },
    { title: "MDN · autocomplete 속성", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete", note: "값의 전체 목록 (영문)" },
    { title: "MDN · :user-invalid", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:user-invalid", note: "언제 맞는지에 대한 설명 (영문)" },
  ],
});
