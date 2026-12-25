import { defineLesson, md } from "../../kit";
import exercises from "./labs/css-states-pseudo";

export default defineLesson({
  id: "css-states-pseudo",
  title: "상태와 순서로 고르기",
  tier: "core",
  requires: ["css-selectors-cascade", "css-colors-contrast"],
  goal: "마우스와 키보드, 폼의 상태에 따라 모양을 바꾸고, 순서나 자식의 상태로 요소를 고르며, HTML을 늘리지 않고 장식을 더한다.",
  why: "버튼을 눌렀는지, 지금 어디에 초점이 있는지 보이지 않으면 사용자는 같은 버튼을 여러 번 누른다. 상태를 CSS로 표시하면 스크립트로 클래스를 붙였다 떼는 코드가 줄어든다.",
  body: md`
### 상태를 고르는 선택자

| 선택자 | 맞는 때 |
| --- | --- |
| \`:hover\` | 마우스를 올렸을 때 |
| \`:focus-visible\` | 초점이 있고, 표시해야 할 때(주로 키보드로 옮겼을 때) |
| \`:active\` | 누르고 있는 동안 |
| \`:disabled\` | \`disabled\`인 버튼과 입력 칸 |
| \`:checked\` | 켜진 체크박스와 라디오 단추 |
| \`:user-invalid\` | 사용자가 적은 값이 조건에 맞지 않을 때 |

\`\`\`html-run
<style>
  button { padding: 10px 16px; border: 0; background: #1d4ed8; color: white; }
  button:not(:disabled):hover { background: #1e40af; }
  button:not(:disabled):active { background: #172554; }
  button:focus-visible { outline: 3px solid orange; outline-offset: 2px; }
  button:disabled { background: lightgray; color: dimgray; cursor: not-allowed; }
</style>

<button>주문하기</button>
<button disabled>품절</button>
\`\`\`

\`:hover\`와 \`:active\`는 우선순위가 같다. 누르는 동안에는 두 상태가 모두 맞으므로 **\`:active\`를 뒤에** 적어야 눌린 모양이 보인다. \`:not(:disabled)\`가 없으면 누를 수 없는 버튼도 마우스를 올릴 때 색이 바뀐다.

손가락으로 누르는 화면에는 마우스가 없다. 한 번 누른 요소에 \`:hover\`가 남아 있기도 하므로, 마우스를 올렸을 때의 모양은 \`@media (hover: hover)\` 안에 적기도 한다. 마우스를 올려야만 나타나는 버튼은 만들지 않는다.

:::warn 흔한 오해: 초점 테두리는 보기 싫으니 outline: none으로 지운다
키보드로 움직이는 사람은 지금 어디에 있는지 알 수 없게 된다. 마우스로 눌렀을 때 테두리가 보이는 것이 문제라면 \`:focus-visible\`에만 테두리를 준다. 브라우저가 키보드로 옮겼을 때 주로 표시한다.
:::

### 순서로 고르기

\`:nth-child(식)\`은 형제 가운데 몇 번째인지로 고른다. \`n\`에 0, 1, 2, …를 넣어 나온 순서가 모두 맞는다.

| 식 | 고르는 순서 | 쓰는 곳 |
| --- | --- | --- |
| \`odd\`(\`2n+1\`) | 1, 3, 5, … | 줄무늬 |
| \`3n\` | 3, 6, 9, … | 세 칸마다 줄의 끝 |
| \`n+4\` | 4, 5, 6, … | 네 번째부터 |
| \`-n+3\` | 3, 2, 1 | 앞의 세 개 |
| \`:last-child\` | 마지막 | 마지막 선 지우기 |

\`.item:nth-child(2)\`는 "두 번째 item"이 아니다. **모든 형제 가운데 두 번째이면서** item인 요소다. 앞에 제목이 하나 있으면 첫 번째 item이 맞는다. item끼리 세려면 \`:nth-child(2 of .item)\`으로 적는다.

### 묶고, 빼고, 자식을 보고 고르기

- \`:is(h1, h2, h3) a\`: 세 제목 안의 링크. 괄호 안에서 가장 높은 우선순위를 갖는다.
- \`:where(h1, h2, h3) a\`: 고르는 것은 같지만 괄호 안의 우선순위를 0으로 센다. 나중에 바꾸기 쉬운 기본 모양에 쓴다.
- \`li:not(:last-child)\`: 마지막이 아닌 항목.
- \`label:has(:checked)\`: **안에** 켜진 체크박스가 있는 이름표. 자식의 상태로 부모를 고른다.

\`\`\`css
.option:has(:checked) { border-color: royalblue; }     /* 고른 항목의 상자 */
.field:has(:user-invalid) .error { display: block; }   /* 잘못 적은 칸의 안내 글 */
\`\`\`

### HTML에 없는 상자: \`::before\`와 \`::after\`

\`::before\`와 \`::after\`는 요소의 내용 앞과 뒤에 상자를 하나씩 만든다. **\`content\`가 없으면 만들어지지 않는다.** 글이 필요 없으면 \`content: ""\`로 적는다.

\`\`\`html-run
<style>
  ol { list-style: none; padding: 0; counter-reset: step; }
  ol li { counter-increment: step; }
  ol li::before { content: counter(step) "단계 "; font-weight: 700; color: seagreen; }
  a[target="_blank"]::after { content: " ↗"; }
</style>

<ol>
  <li>회원증을 만든다.</li>
  <li>책을 고른다. <a href="https://lib.example" target="_blank">목록 보기</a></li>
</ol>
\`\`\`

\`counter-reset\`은 세는 수를 0으로 두고, \`counter-increment\`는 항목마다 1을 더하며, \`counter()\`가 그 수를 글로 보여 준다. 목록의 번호 모양만 바꿀 때는 \`li::marker { color: seagreen; }\`로 충분하다.

여기에 적은 글은 HTML에 없으므로 복사하거나 검색할 수 없고, 낭독기에 따라 읽기도 하고 읽지 않기도 한다. **없어도 뜻이 통하는 장식**에만 쓴다.
`,
  exercises,
  descriptive: [
    {
      key: "d1",
      question: "상품 목록의 첫 자식은 `<h2>`이고 그 뒤에 `.item`이 네 개 있다. `.item:nth-child(1)`에 준 모양이 아무 데도 나오지 않는다. 까닭을 쓰고, 첫 번째 상품을 고르는 선택자를 쓰라.",
      answer: md`
\`:nth-child(1)\`은 형제 전체에서 첫 번째인 요소를 뜻한다. 첫 번째 자식은 \`<h2>\`이고 \`item\` 클래스가 없으므로 두 조건을 모두 만족하는 요소가 없다. 첫 상품은 형제 가운데 두 번째다.

\`:nth-child(1 of .item)\`으로 적으면 \`.item\`인 것만 세어 첫 번째를 고른다. \`h2 + .item\`(제목 바로 다음 상품)으로도 고를 수 있다. \`.item:nth-child(2)\`는 지금은 맞지만 앞에 요소가 하나 더 생기면 어긋난다.
`,
      keyPoints: [
        "`nth-child`가 모든 형제를 센다고 썼다.",
        "첫 자식이 `h2`라 맞는 요소가 없다고 썼다.",
        "`:nth-child(1 of .item)`이나 `h2 + .item`처럼 맞는 선택자를 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`:nth-child(3n+1)`이 고르는 순서는?",
      choices: ["3, 6, 9, …", "1, 4, 7, …", "1, 3, 5, …", "4, 5, 6, …"],
      answer: 1,
      explanation: "`n`에 0, 1, 2를 넣으면 1, 4, 7이다. `3n`만 적으면 3, 6, 9가 된다. `n`은 0부터 시작한다.",
    },
    {
      key: "c2",
      question: "`.tip::before { width: 8px; height: 8px; background: red; }`를 적었는데 점이 보이지 않는다. 까닭은?",
      choices: [
        "`.tip`에 글이 있기 때문이다.",
        "`::before`에는 너비와 배경색을 줄 수 없기 때문이다.",
        "콜론을 하나만 적어야 하기 때문이다.",
        "`content`가 없어 상자가 만들어지지 않았기 때문이다.",
      ],
      answer: 3,
      explanation: "`content`를 적어야 상자가 생긴다. 게다가 기본값이 `inline`이라 크기를 정하려면 `display: inline-block`도 필요하다. 배경색은 줄 수 있다.",
    },
    {
      key: "c3",
      question: "켜진 체크박스가 든 `<label class=\"option\">`의 테두리를 바꾸는 선택자는?",
      choices: ["`.option:has(:checked)`", "`.option:checked`", "`.option > :checked`", "`:checked .option`"],
      answer: 0,
      explanation: "`label` 자체는 켜지지 않으므로 `.option:checked`는 맞는 요소가 없다. `.option > :checked`는 `label`이 아니라 안의 체크박스를 고른다. `:has()`가 안쪽의 상태로 바깥을 고른다.",
    },
    {
      key: "c4",
      question: "`button:active`의 색이 마우스로 누르는 동안 보이지 않는다. `button:hover`는 그 뒤에 적혀 있다. 까닭은?",
      choices: [
        "`:active`는 키보드로 누를 때만 맞는다.",
        "`:hover`의 우선순위가 `:active`의 우선순위보다 높다.",
        "누르는 동안 두 상태가 모두 맞고, 뒤에 적은 `:hover`가 이긴다.",
        "버튼에는 `:active`를 쓸 수 없다.",
      ],
      answer: 2,
      explanation: "두 선택자의 우선순위는 같으므로 나중에 적은 쪽이 이긴다. `:active`를 `:hover` 뒤로 옮긴다.",
    },
    {
      key: "c5",
      question: "`::after`의 `content`로 넣기에 알맞은 것은?",
      choices: [
        "상품의 가격",
        "입력이 틀렸다고 알리는 오류 안내 글",
        "새 창으로 열리는 링크 뒤의 작은 화살표",
        "필수 항목이라는 설명",
      ],
      answer: 2,
      explanation: "`content`의 글은 HTML에 없어 복사와 검색이 되지 않고 낭독되지 않을 수 있다. 가격, 오류, 설명처럼 빠지면 안 되는 글은 HTML에 적는다.",
    },
  ],
  references: [
    { title: "MDN · 의사 클래스와 의사 요소", url: "https://developer.mozilla.org/ko/docs/Learn_web_development/Core/Styling_basics/Pseudo_classes_and_elements", note: "상태와 가상 요소의 목록" },
    { title: "MDN · :has()", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:has", note: "자식과 형제의 상태로 고르기 (영문)" },
    { title: "MDN · :nth-child()", url: "https://developer.mozilla.org/ko/docs/Web/CSS/:nth-child", note: "식을 읽는 방법" },
  ],
});
