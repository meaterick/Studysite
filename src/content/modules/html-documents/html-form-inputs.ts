import { defineLesson, md } from "../../kit";
import exercises from "./labs/html-form-inputs";

export default defineLesson({
  id: "html-form-inputs",
  title: "폼과 입력 칸",
  tier: "core",
  requires: ["html-links-paths"],
  goal: "받을 값에 맞는 입력 요소와 종류를 골라 이름표를 잇고, 폼을 보낼 때 어떤 이름과 값이 가는지 판정한다.",
  why: "가입, 주문, 검색, 문의는 모두 폼이다. 이름표가 빠지면 누를 곳이 작아지고 무엇을 적는 칸인지 알 수 없으며, `name`이 빠지면 적은 값이 서버에 가지 않는다.",
  body: md`
### 폼이 보내는 것은 이름과 값의 짝이다

폼을 제출하면 브라우저는 안에 있는 입력 칸의 \`name\`과 값을 \`이름=값\`으로 이어 \`action\`에 적은 주소로 보낸다.

\`\`\`html
<form action="/search" method="get">
  <label>찾는 말 <input name="q" value="머그 컵"></label>
  <input type="hidden" name="sort" value="new">
  <button>검색</button>
</form>
\`\`\`

이 폼은 \`/search?q=%EB%A8%B8%EA%B7%B8+%EC%BB%B5&sort=new\`를 연다. 주소에 쓸 수 없는 글자는 \`%\`와 16진수로, 빈칸은 \`+\`로 바뀐다. 서버는 이것을 다시 "머그 컵"으로 되돌려 읽는다.

| \`method\` | 값이 실리는 곳 | 알맞은 일 |
| --- | --- | --- |
| \`get\`(기본값) | 주소의 \`?\` 뒤 | 검색처럼 읽기만 하는 일. 주소를 저장하거나 보낼 수 있다 |
| \`post\` | 요청의 본문 | 가입, 주문처럼 무언가를 바꾸는 일. 비밀번호가 주소에 남지 않는다 |

어떤 값이 가는지는 다음 규칙이 정한다.

| 입력 칸 | 보내는 것 |
| --- | --- |
| \`name\`이 없는 칸 | 보내지 않는다 |
| \`disabled\`인 칸 | 보내지 않는다 |
| \`readonly\`인 칸 | 보낸다 |
| 체크하지 않은 체크박스 | 보내지 않는다. "아니오"도 가지 않는다 |
| 체크한 체크박스 | \`value\`를 보낸다. \`value\`가 없으면 \`on\` |
| \`name\`이 같은 라디오 단추 | 고른 하나만 보낸다 |
| 제출 버튼 | 누른 버튼만 보낸다 |

### 이름표를 잇는 두 가지 방법

\`\`\`html-run
<p>
  <label for="email">이메일</label>
  <input id="email" name="email" type="email">
</p>
<p>
  <label><input type="checkbox" name="news"> 소식 받기</label>
</p>
<p>
  전화번호 <input name="phone">
</p>
\`\`\`

- \`for\`와 \`id\`를 같게 적거나, \`<label>\`로 칸을 감싼다.
- 이어진 이름표를 누르면 칸에 초점이 가고 체크가 바뀐다. "소식 받기"라는 글을 눌러 확인한다. 이어지지 않은 "전화번호"는 눌러도 반응이 없다.
- 낭독기는 칸에 초점이 갈 때 이름표를 읽는다. 셋째 칸에서는 "편집창"이라고만 읽는다.

:::warn 흔한 오해: placeholder가 있으면 이름표는 없어도 된다
\`placeholder\`는 글자를 적는 순간 사라진다. 무엇을 적던 칸인지 확인하려면 적은 것을 지워야 한다. 기본 색이 연해 읽기도 어렵다. 이름은 \`<label>\`로 적고 \`placeholder\`에는 \`예: 04524\`처럼 형식의 예만 적는다.
:::

### 받을 값에 맞는 종류 고르기

| \`type\` | 받는 값 | 브라우저가 해 주는 일 |
| --- | --- | --- |
| \`text\` | 짧은 글 | - |
| \`email\`, \`url\` | 메일 주소, 웹 주소 | 형식을 검사하고 휴대폰에서 알맞은 자판을 띄운다 |
| \`tel\` | 전화번호 | 숫자 자판을 띄운다. 형식은 검사하지 않는다 |
| \`number\` | **크기를 비교하거나 더하는** 수 | 숫자가 아닌 글을 막고 위아래 화살표를 보인다 |
| \`date\` | 날짜 | 달력을 띄우고 \`2026-03-05\` 형식으로 보낸다 |
| \`password\` | 비밀번호 | 글자를 가린다. 주고받을 때 암호화하는 것은 아니다 |
| \`checkbox\` | 켜고 끄는 것, 여러 개 고르기 | - |
| \`radio\` | 여러 개 가운데 하나 | 같은 \`name\`끼리 하나만 고르게 한다 |
| \`file\` | 파일 | 폼에 \`enctype="multipart/form-data"\`가 있어야 내용이 간다 |

우편번호, 카드 번호, 인증 번호는 숫자로 되어 있지만 수가 아니다. \`type="number"\`로 받으면 \`04524\`의 앞자리 0이 사라질 수 있고, 브라우저에 따라 휠을 굴리다가 값이 바뀌기도 한다. \`type="text" inputmode="numeric"\`을 쓰면 글로 받으면서 숫자 자판을 띄운다.

### 고르는 칸과 묶음

\`\`\`html-run
<form>
  <fieldset>
    <legend>크기</legend>
    <label><input type="radio" name="size" value="s"> 작은 컵</label>
    <label><input type="radio" name="size" value="m" checked> 보통 컵</label>
  </fieldset>

  <p>
    <label for="area">받을 곳</label>
    <select id="area" name="area">
      <option value="">고르세요</option>
      <optgroup label="수도권">
        <option value="seoul">서울</option>
        <option value="incheon">인천</option>
      </optgroup>
      <option value="jeju">제주</option>
    </select>
  </p>

  <p>
    <label for="memo">남길 말</label><br>
    <textarea id="memo" name="memo" rows="3" cols="30"></textarea>
  </p>
</form>
\`\`\`

- \`<fieldset>\`과 \`<legend>\`는 묶음과 묶음의 이름이다. 라디오 단추 하나하나의 이름표("보통 컵")만으로는 무엇을 고르는지 알 수 없다.
- \`<select>\`는 화면에 보이는 글이 아니라 고른 \`<option>\`의 **\`value\`**를 보낸다. \`value\`가 없으면 글을 보낸다.
- 여러 줄 글은 \`<textarea>\`로 받는다. 처음 값은 \`value\` 속성이 아니라 태그 사이에 적는다.
- 고를 것이 다섯 개 이하이면 라디오 단추가 한눈에 보여 낫고, 많으면 \`<select>\`가 낫다.

### 버튼의 종류

\`<button>\`의 \`type\`은 적지 않으면 \`submit\`이다. 폼 안에서 "주소 찾기"나 "칸 더하기"처럼 제출하지 않는 버튼에는 \`type="button"\`을 적는다. 적지 않으면 누를 때마다 폼이 제출되어 화면이 새로 열린다.
`,
  experiment: {
    title: "폼이 보내는 값",
    diagram: "html-form-data",
    instructions: md`
1. 처음 상태에서 보내는 값을 기록하십시오. 화면에는 칸이 여섯 개인데 몇 개가 가는지 세어 보십시오.
2. "선물 포장"을 켰다가 끄며 보내는 글이 어떻게 바뀌는지 확인하십시오. \`value\`가 없을 때 가는 값도 확인하십시오.
3. "회원 등급" 칸을 \`disabled\`와 \`readonly\`로 바꾸어 비교하십시오.
4. 이름에 빈칸이 든 글을 고르고, 빈칸과 한글이 어떻게 바뀌는지 확인하십시오.
`,
    expected: md`
- \`name\`이 없는 "쿠폰 번호"와 체크하지 않은 "선물 포장"은 가지 않는다. 나머지 네 개가 간다. 비워 둔 "남길 말"도 \`memo=\`로 이름이 간다.
- 켜면 \`gift=on\`이 더해지고, 끄면 \`gift\`라는 이름 자체가 사라진다. \`value="yes"\`를 적으면 \`gift=yes\`가 된다. 서버는 "값이 없으면 끈 것"으로 처리해야 한다.
- \`disabled\`이면 빠지고 \`readonly\`이면 간다. 고칠 수 없지만 보내야 하는 값에는 \`readonly\`를 쓴다.
- 빈칸은 \`+\`, 한글 한 글자는 \`%\`가 붙은 두 자리 16진수 세 개로 바뀐다. UTF-8에서 한글 한 글자가 3바이트이기 때문이다. 영어 글자는 그대로 간다.
`,
  },
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "설문 폼에 `<input type=\"checkbox\" name=\"agree\">`가 있다. 서버에서 `agree`가 `false`인지 확인하는 코드를 썼는데 동의하지 않은 사람이 걸러지지 않았다. 까닭과 고치는 방법을 쓰라.",
      answer: md`
체크하지 않은 체크박스는 \`agree=false\`를 보내는 것이 아니라 \`agree\`라는 이름 자체를 보내지 않는다. 체크하면 \`value\`가 없으므로 \`agree=on\`이 간다. 그래서 서버에는 \`false\`라는 값이 오는 일이 없다.

서버에서는 \`agree\`가 **있는지**를 확인해야 한다. \`value="yes"\`를 적어 두었다면 값이 \`yes\`인지 확인한다. 반드시 동의해야 하는 항목이면 HTML에 \`required\`를 더해 체크하지 않고는 제출할 수 없게 하고, 서버에서도 다시 검사한다.
`,
      keyPoints: [
        "체크하지 않으면 이름 자체가 가지 않는다고 썼다.",
        "체크하면 `on`(또는 `value`)이 간다고 썼다.",
        "이름이 있는지 확인하는 방법으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`<input type=\"text\" id=\"city\" value=\"서울\">`이 든 폼을 제출했는데 도시가 서버에 가지 않았다. 까닭은?",
      choices: ["`name`이 없다.", "`id`가 있으면 보내지 않는다.", "한글은 보낼 수 없다.", "`value`를 HTML에 적었다."],
      answer: 0,
      explanation: "폼은 `name`과 값을 짝지어 보내므로 `name`이 없는 칸은 빠진다. `id`는 이름표를 잇거나 스크립트에서 찾을 때 쓴다. 한글은 `%EC%84%9C…`처럼 바뀌어 전달된다.",
    },
    {
      key: "c2",
      question: "앞자리가 0일 수 있는 다섯 자리 우편번호를 받는 칸으로 알맞은 것은?",
      choices: [
        "`<input type=\"number\">`",
        "`<input type=\"range\">`",
        "`<input type=\"text\" inputmode=\"numeric\">`",
        "`<input type=\"tel\" step=\"1\">`",
      ],
      answer: 2,
      explanation: "우편번호는 더하거나 크기를 비교하는 수가 아니라 숫자로 된 글이다. `text`로 받아야 앞자리 0이 남고, `inputmode`가 숫자 자판을 띄운다. `number`는 `04524`를 수로 다루어 0이 사라질 수 있다.",
    },
    {
      key: "c3",
      question: "라디오 단추 세 개가 모두 함께 선택된다. 원인은?",
      choices: ["`value`가 같다.", "`name`이 서로 다르다.", "`checked`가 없다.", "`fieldset`으로 감쌌다."],
      answer: 1,
      explanation: "브라우저는 `name`이 같은 라디오 단추 가운데 하나만 고르게 한다. 이름이 다르면 서로 다른 질문으로 여긴다. `value`가 같으면 함께 선택되지는 않지만 무엇을 골랐는지 서버가 구분하지 못한다.",
    },
    {
      key: "c4",
      question: "주문 폼 안의 \"주소 찾기\" 버튼을 누르면 주문이 제출된다. 고치는 방법은?",
      choices: [
        "버튼에 `disabled`를 적는다.",
        "버튼의 `name`을 지운다.",
        "버튼을 `<label>`로 감싼다.",
        "버튼에 `type=\"button\"`을 적는다.",
      ],
      answer: 3,
      explanation: "`type`을 적지 않은 버튼은 제출 버튼이다. `disabled`로 막으면 주소도 찾을 수 없고, `name`은 제출되는지와 관계가 없다.",
    },
    {
      key: "c5",
      question: "비밀번호를 바꾸는 폼에 `method=\"get\"`을 쓰면 생기는 문제는?",
      choices: [
        "비밀번호가 주소에 실려 방문 기록과 서버 기록에 남는다.",
        "입력하는 동안 비밀번호의 글자가 화면에 그대로 보인다.",
        "한글 비밀번호를 쓸 수 없다.",
        "입력 칸을 두 개까지만 쓸 수 있다.",
      ],
      answer: 0,
      explanation: "`get`은 값을 주소의 물음표 뒤에 싣는다. 주소는 방문 기록, 서버의 기록에 남으므로 비밀 값에는 `post`를 쓴다. 화면에 가려 보이는 것은 `type=\"password\"`가 정한다.",
    },
  ],
  references: [
    { title: "MDN · 웹 폼 구성 방법", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Extensions/Forms/How_to_structure_a_web_form", note: "fieldset, label과 입력 칸의 구성" },
    { title: "MDN · <input>: 입력 요소", url: "https://developer.mozilla.org/ko/docs/Web/HTML/Reference/Elements/input", note: "type마다 받는 값과 속성" },
    { title: "HTML Standard · Constructing the entry list", url: "https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constructing-the-form-data-set", note: "폼이 보낼 값을 모으는 정확한 순서 (영문)" },
  ],
});
