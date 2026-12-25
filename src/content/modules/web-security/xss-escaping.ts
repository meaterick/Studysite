import { defineLesson, js, md } from "../../kit";
import exercises from "./labs/xss-escaping";

export default defineLesson({
  id: "xss-escaping",
  title: "악성 스크립트 막기(XSS)",
  tier: "core",
  requires: ["dom-select-update", "forms-validation"],
  goal: "사용자가 쓴 글이 코드로 실행되는 자리를 찾아내고, 넣는 자리에 맞는 방법으로 안전하게 보여 준다.",
  why: "댓글 하나에 적은 태그가 그 글을 읽는 모든 사람의 브라우저에서 실행된 사고가 실제로 있었다. 2005년 마이스페이스에서는 하루 만에 백만 명이 넘는 프로필이 바뀌었다.",
  body: md`
### 글이 코드가 되는 순간

XSS(교차 사이트 스크립팅)는 **다른 사람이 쓴 글이 내 사이트의 코드로 실행되는** 취약점이다. \`innerHTML\`은 받은 글을 HTML로 읽으므로, 글에 태그가 들어 있으면 요소가 만들어진다.

\`\`\`html-run
<p>innerHTML: <span id="danger"></span></p>
<p>textContent: <span id="safe"></span></p>

<script>
  // 누군가 댓글 칸에 적은 글
  const comment = '<img src="없는그림" onerror="document.body.style.background = \'mistyrose\'">안녕하세요';

  document.querySelector("#danger").innerHTML = comment;     // 태그로 읽는다
  document.querySelector("#safe").textContent = comment;     // 글자로 넣는다

  console.log(document.querySelector("#danger").children.length);
  console.log(document.querySelector("#safe").children.length);
</script>
\`\`\`

\`\`\`output
1
0
\`\`\`

그림을 불러오지 못하면 \`onerror\`에 적힌 코드가 실행되어 배경색이 바뀐다. 여기서는 색만 바꾸었지만, 이 코드는 **내 사이트의 스크립트와 똑같은 권한**을 가진다. 로그인한 사람의 이름으로 요청을 보내고, 화면의 개인정보를 읽고, 가짜 로그인 창을 띄울 수 있다.

### 넣는 자리마다 방법이 다르다

| 넣는 자리 | 안전한 방법 | 조심할 것 |
| --- | --- | --- |
| 글 | \`el.textContent = 값\` | \`innerHTML\`, \`insertAdjacentHTML\`에 이어 붙이지 않는다 |
| 정해진 속성 | \`el.setAttribute("title", 값)\` | \`onclick\` 같은 \`on…\` 속성에는 넣지 않는다 |
| 링크의 주소 | \`http:\`, \`https:\`인지 확인한 뒤 넣는다 | \`javascript:\`로 시작하는 주소는 누르면 실행된다 |
| 서버가 만드는 HTML | 템플릿 도구의 자동 이스케이프 | 끄는 기능(\`raw\`, \`safe\`)을 쓰지 않는다 |
| 서식이 있는 글 | 허용한 태그만 남기는 정화 도구 | 정규식으로 직접 지우지 않는다 |

**이스케이프**는 HTML에서 뜻이 있는 글자를 글자 그대로 보이게 바꾸는 일이다. \`<\`는 \`&lt;\`, \`>\`는 \`&gt;\`, \`&\`는 \`&amp;\`, \`"\`는 \`&quot;\`, \`'\`는 \`&#39;\`가 된다. React의 \`{값}\`은 저절로 이스케이프하고, \`dangerouslySetInnerHTML\`은 하지 않는다.

굵은 글씨나 링크처럼 서식을 허용해야 하면 DOMPurify 같은 검증된 정화 도구를 쓴다. 최근 브라우저에는 위험한 태그와 속성을 지우고 넣는 \`el.setHTML(값)\`도 있다.

:::warn 흔한 오해: \`<script>\`만 지우면 막을 수 있다
위의 예에는 \`script\` 태그가 없다. 실행되는 길은 \`onerror\`, \`onmouseover\`, \`javascript:\` 주소, SVG 등 수백 가지이고 대소문자를 섞거나 태그를 겹쳐 규칙을 피한다. \`<scr<script>ipt>\`에서 가운데를 지우면 \`<script>\`가 남는다. **나쁜 것을 찾아 지우지 말고**, 글자로 넣거나 허용한 것만 남긴다.
:::

### 어디에서 들어오는가

- **저장된 글:** 댓글, 닉네임, 상품 후기. 한 번 저장되면 보는 사람마다 실행된다.
- **주소:** \`?q=검색어\`를 화면에 그대로 보여 주는 경우. 공격자가 만든 링크를 누른 사람에게서 실행된다.
- **다른 서버의 답:** 외부 API가 준 글도 믿지 않는다.

들어올 때 걸러도 **보여 줄 때** 처리해야 한다. 같은 글이 웹에서는 위험하지만 앱이나 메일에서는 다른 규칙을 따르기 때문이다. 저장은 쓴 그대로 하고, 내보내는 자리에 맞게 바꾼다.

### 한 겹 더

실수는 언제든 생기므로 막는 층을 겹친다. 로그인 쿠키를 스크립트가 읽지 못하게 하고([[lesson:cookies-sessions]]), 허락하지 않은 스크립트는 브라우저가 실행하지 않게 정책을 둔다([[lesson:content-security-policy]]). 이 층들은 피해를 줄일 뿐, 이스케이프를 대신하지 않는다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "javascript",
      question: "위험한 태그를 지우는 함수에 글을 넣습니다. 출력되는 두 줄을 적으십시오.",
      code: js`
const strip = (text) => text.replace("<script>", "").replace("</script>", "");

console.log(strip("<script>a()</script>"));
console.log(strip("<scr<script>ipt>a()"));
`,
      expected: "a()\n<script>a()",
      explanation: "가운데에 끼운 `<script>`를 지우자 앞뒤가 이어져 새 `<script>`가 만들어졌다. 나쁜 글자를 찾아 지우는 방법은 이렇게 피할 길이 남는다. 지우지 말고 글자로 넣는다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "검색 결과 화면에 `results.innerHTML = \"<h2>'\" + query + \"' 검색 결과</h2>\"`라는 코드가 있다. `query`는 주소의 `?q=`에서 읽는다. 공격이 이루어지는 과정을 순서대로 쓰고, 고친 코드를 쓰라.",
      answer: md`
1. 공격자가 \`?q=\` 뒤에 \`<img src=x onerror=…>\`를 넣은 주소를 만든다.
2. 메일이나 메신저로 보낸다. 도메인이 진짜 사이트라서 의심하기 어렵다.
3. 받은 사람이 누르면 사이트가 검색어를 HTML로 읽어 넣는다.
4. 공격자의 코드가 **받은 사람의 로그인 상태로** 실행된다.

\`\`\`js
const h2 = document.createElement("h2");
h2.textContent = \`'\${query}' 검색 결과\`;
results.replaceChildren(h2);
\`\`\`

\`textContent\`로 넣으면 태그가 글자 그대로 보일 뿐 요소가 되지 않는다.
`,
      keyPoints: [
        "태그가 든 주소를 만들어 보낸다고 썼다.",
        "받은 사람의 권한으로 실행된다고 썼다.",
        "`textContent`로 넣는 코드를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "닉네임 `<b>민지</b>`를 화면에 글자 그대로 보여 주는 코드는?",
      choices: [
        "`el.innerHTML = nickname`",
        "`` el.innerHTML = `<span>${nickname}</span>` ``",
        "`el.textContent = nickname`",
        "`el.insertAdjacentHTML(\"beforeend\", nickname)`",
      ],
      answer: 2,
      explanation: "`textContent`는 글을 해석하지 않고 글자로 넣는다. 나머지 셋은 모두 HTML로 읽는다. 템플릿 문자열로 감싸도 안에 든 태그는 그대로 요소가 된다.",
    },
    {
      key: "c2",
      question: "프로필의 홈페이지 주소를 `<a href>`에 넣는다. `setAttribute`를 썼는데도 위험한 까닭은?",
      choices: [
        "`javascript:`로 시작하는 주소면 눌렀을 때 실행되기 때문이다.",
        "`setAttribute`는 태그를 해석하기 때문이다.",
        "`href`에는 외부 주소를 넣을 수 없기 때문이다.",
        "주소가 길면 화면이 깨지기 때문이다.",
      ],
      answer: 0,
      explanation: "속성값에서 빠져나오지는 못하지만, 주소 자체가 코드일 수 있다. `new URL`로 읽어 http나 https인지 확인한 뒤에만 넣는다. `setAttribute`는 태그를 만들지 않는다.",
    },
    {
      key: "c3",
      question: "저장할 때 `<`를 `&lt;`로 바꾸어 두기로 했다. 문제가 되는 것은?",
      choices: [
        "데이터베이스에 & 글자를 저장할 수 없다.",
        "문자 메시지나 앱에서 `&lt;`가 그대로 보이고, 화면에서 또 바꾸면 두 번 바뀐다.",
        "저장 속도가 두 배로 느려진다.",
        "브라우저가 `&lt;`를 태그로 읽는다.",
      ],
      answer: 1,
      explanation: "바꾸는 방법은 보여 줄 자리마다 다르다. 쓴 그대로 저장하고 내보낼 때 바꾼다. `&lt;`는 태그로 읽히지 않고 `<` 글자로 보인다.",
    },
    {
      key: "c4",
      question: "게시판에서 굵은 글씨와 링크만 허용하려 한다. 알맞은 방법은?",
      choices: [
        "`script` 태그를 정규식으로 지우고 `innerHTML`로 넣는다.",
        "`textContent`로 넣고 CSS로 굵게 만든다.",
        "글쓴이에게 태그를 쓰지 말라고 안내한다.",
        "검증된 정화 도구로 허용한 태그와 속성만 남긴다.",
      ],
      answer: 3,
      explanation: "허용한 것만 남겨야 모르는 방법도 막힌다. 정규식은 피할 길이 남는다. `textContent`는 안전하지만 서식이 모두 사라진다.",
    },
    {
      key: "c5",
      question: "XSS로 실행된 코드가 할 수 있는 일은?",
      choices: [
        "다른 사이트의 쿠키 읽기",
        "사용자의 컴퓨터에 있는 파일 지우기",
        "로그인한 사용자의 이름으로 이 사이트에 요청 보내기",
        "브라우저의 비밀번호 저장소 열기",
      ],
      answer: 2,
      explanation: "내 사이트의 스크립트가 할 수 있는 일을 모두 할 수 있다. 다른 출처의 자료와 컴퓨터의 파일은 브라우저가 막는다. 그래도 이 사이트 안에서는 사용자 자신이 한 것과 구별되지 않는다.",
    },
  ],
  references: [
    { title: "OWASP · Cross Site Scripting Prevention (영문)", url: "https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html", note: "자리마다 다른 방법을 모은 표(영문)" },
    { title: "MDN · Cross-site scripting (영문)", url: "https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS", note: "공격의 종류와 막는 방법(영문)" },
    { title: "DOMPurify (영문)", url: "https://github.com/cure53/DOMPurify", note: "허용한 태그만 남기는 정화 도구(영문)" },
  ],
});
